import test from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { InfrastructureSecurityError, SshWireGuardAdapter, validateManagementServer } from '../src/server/infrastructure.js';

const key = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
const fingerprint = 'SHA256:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
const server = { management_host: 'vpn.example.test', ssh_port: 2222, management_user: 'rebelagent', host_key_fingerprint: fingerprint, wireguard_interface: 'wg0' };
const files = () => { const dir = mkdtempSync(join(tmpdir(), 'rebel-ssh-')); const identity = join(dir, 'identity'); const knownHosts = join(dir, 'known_hosts'); writeFileSync(identity, 'not-a-real-key'); chmodSync(identity, 0o600); writeFileSync(knownHosts, '[vpn.example.test]:2222 ssh-ed25519 AAAA'); return { identity, knownHosts }; };
const adapter = (responses = {}) => { const paths = files(); const calls = []; const execute = async (command, args) => { calls.push([command, args]); if (command === 'ssh-keygen' && args[0] === '-F') return '[vpn.example.test]:2222 ssh-ed25519 AAAA\n'; if (command === 'ssh-keygen') return `256 ${fingerprint} vpn.example.test (ED25519)\n`; return responses[args.at(-1)] ?? '{"status":"OK"}\n'; }; return { value: new SshWireGuardAdapter({ identityFile: paths.identity, knownHostsFile: paths.knownHosts, execute }), calls }; };
test('validates explicit management server metadata and rejects injection-shaped host values', () => {
  assert.equal(validateManagementServer(server).host, 'vpn.example.test');
  assert.throws(() => validateManagementServer({ ...server, management_host: 'vpn.example.test;id' }), InfrastructureSecurityError);
  assert.throws(() => validateManagementServer({ ...server, host_key_fingerprint: 'untrusted' }), InfrastructureSecurityError);
});
test('uses strict host checks and a fixed remote agent command', async () => {
  const { value, calls } = adapter(); await value.provisionPeer({ server, peer: { publicKey: key, address: '10.8.0.2/32' } });
  const ssh = calls.find(([command]) => command === 'ssh')[1]; assert.deepEqual(ssh.slice(-5), ['sudo', '-n', '/usr/local/libexec/rebel-wg-agent', 'wg0', 'add-peer']); assert.ok(ssh.includes('StrictHostKeyChecking=yes'));
});
test('rejects a changed trusted host fingerprint before connecting', async () => {
  const { value, calls } = adapter(); await assert.rejects(value.inspectServer({ ...server, host_key_fingerprint: 'SHA256:EAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=' }), InfrastructureSecurityError); assert.equal(calls.some(([command]) => command === 'ssh'), false);
});
test('reconciliation reports drift but never changes remote peers', async () => {
  const inventory = { state: 'AVAILABLE', measuredAt: '2026-01-01T00:00:00Z', peers: [{ publicKey: key, allowedIps: '10.8.0.9/32' }, { publicKey: 'EAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=', allowedIps: '10.8.0.3/32' }] };
  const { value } = adapter({ inventory: `${JSON.stringify(inventory)}\n` }); const result = await value.reconcile(server, [{ public_key: key, assigned_ip: '10.8.0.2/32', status: 'ACTIVE' }]); assert.deepEqual(result.discrepancies.addressMismatch, [key]); assert.equal(result.discrepancies.unexpected.length, 1);
});
