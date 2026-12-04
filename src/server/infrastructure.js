import { spawn } from 'node:child_process';
import { access, stat } from 'node:fs/promises';
import { constants } from 'node:fs';
import { assertWireGuardKey, parseWireGuardDump, WireGuardValidationError } from '../core/wireguard.js';

export class InfrastructureUnavailableError extends Error {}
export class InfrastructureSecurityError extends Error {}
const hostPattern = /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9.-]{0,251}[a-zA-Z0-9])?|(?:\d{1,3}\.){3}\d{1,3})$/;
const userPattern = /^[a-z_][a-z0-9_-]{0,31}$/;
const interfacePattern = /^[a-zA-Z0-9_.-]{1,15}$/;
const fingerprintPattern = /^SHA256:[A-Za-z0-9+/]{43}=?$/;
const portPattern = /^(?:[1-9][0-9]{0,3}|[1-5][0-9]{4}|6[0-4][0-9]{3}|65[0-4][0-9]{2}|655[0-2][0-9]|6553[0-5])$/;
const assert = (value, message) => { if (!value) throw new InfrastructureSecurityError(message); };
const run = (command, args, { input = '', timeout = 10_000 } = {}) => new Promise((resolve, reject) => {
  const child = spawn(command, args, { stdio: ['pipe', 'pipe', 'pipe'], timeout }); let stdout = ''; let stderr = '';
  child.stdout.on('data', (chunk) => { stdout += chunk; if (stdout.length > 65_536) child.kill(); }); child.stderr.on('data', (chunk) => { stderr += chunk; });
  child.once('error', reject);
  child.once('close', (code, signal) => {
    if (code === 0) resolve(stdout);
    else reject(new InfrastructureUnavailableError(`Remote management command failed (${signal ?? code}). ${stderr.slice(0, 120)}`));
  });
  child.stdin.end(input);
});
export const validateManagementServer = (server) => {
  assert(server && hostPattern.test(server.management_host ?? ''), 'management host is invalid');
  assert(portPattern.test(String(server.ssh_port ?? '22')), 'SSH port is invalid');
  assert(userPattern.test(server.management_user ?? ''), 'management user is invalid');
  assert(interfacePattern.test(server.wireguard_interface ?? 'wg0'), 'WireGuard interface is invalid');
  assert(fingerprintPattern.test(server.host_key_fingerprint ?? ''), 'trusted host fingerprint is invalid');
  return { host: server.management_host, port: String(server.ssh_port ?? 22), user: server.management_user, interface: server.wireguard_interface ?? 'wg0' };
};
export class SshWireGuardAdapter {
  constructor({ identityFile, knownHostsFile, execute = run } = {}) { this.identityFile = identityFile; this.knownHostsFile = knownHostsFile; this.execute = execute; }
  async #assertKeyMaterial() { assert(this.identityFile && this.knownHostsFile, 'SSH infrastructure is not configured'); await access(this.identityFile, constants.R_OK); const mode = (await stat(this.identityFile)).mode & 0o777; assert((mode & 0o077) === 0, 'SSH identity file permissions must be 0600'); await access(this.knownHostsFile, constants.R_OK); }
  async #assertKnownHost(target, fingerprint) { const lookup = target.port === '22' ? target.host : `[${target.host}]:${target.port}`; const match = await this.execute('ssh-keygen', ['-F', lookup, '-f', this.knownHostsFile], { timeout: 3_000 }); const rendered = await this.execute('ssh-keygen', ['-lf', '-'], { input: match, timeout: 3_000 }); assert(rendered.includes(fingerprint), 'trusted host fingerprint does not match known_hosts'); }
  async #call(server, operation, input = '') { const target = validateManagementServer(server); await this.#assertKeyMaterial(); await this.#assertKnownHost(target, server.host_key_fingerprint); const args = ['-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=yes', '-o', `UserKnownHostsFile=${this.knownHostsFile}`, '-o', 'GlobalKnownHostsFile=/dev/null', '-o', 'ConnectTimeout=8', '-o', 'ConnectionAttempts=1', '-i', this.identityFile, '-p', target.port, `${target.user}@${target.host}`, 'sudo', '-n', '/usr/local/libexec/rebel-wg-agent', target.interface, operation]; return this.execute('ssh', args, { input, timeout: 12_000 }); }
  async #json(server, operation, input) { const output = await this.#call(server, operation, input); try { return JSON.parse(output); } catch { throw new InfrastructureUnavailableError('Remote agent returned an invalid response.'); } }
  async provisionPeer({ server, peer }) { assertWireGuardKey(peer.publicKey, 'peer public key'); assert(/^10\.(?:\d{1,3}\.){2}\d{1,3}\/32$/.test(peer.address), 'peer address is invalid'); const result = await this.#json(server, 'add-peer', JSON.stringify({ publicKey: peer.publicKey, address: peer.address })); if (result.status !== 'OK') throw new InfrastructureUnavailableError('Remote peer provisioning was not confirmed.'); }
  async revokePeer({ server, serverId, publicKey }) { assertWireGuardKey(publicKey, 'peer public key'); if (!server && !serverId) throw new InfrastructureUnavailableError('Server metadata is required for remote revocation.'); const result = await this.#json(server, 'remove-peer', JSON.stringify({ publicKey })); if (result.status !== 'OK') throw new InfrastructureUnavailableError('Remote peer revocation was not confirmed.'); }
  async inspectServer(server) { return this.#json(server, 'health'); }
  async peerStatistics({ server, publicKey }) { const inventory = await this.#json(server, 'inventory'); const peer = inventory.peers?.find((item) => item.publicKey === publicKey); return peer ? { state: 'AVAILABLE', measuredAt: inventory.measuredAt, ...peer } : { state: 'UNKNOWN', measuredAt: inventory.measuredAt }; }
  async inventory(server) { return this.#json(server, 'inventory'); }
  async reconcile(server, expectedPeers) { const inventory = await this.inventory(server); if (inventory.state !== 'AVAILABLE') return { state: inventory.state, discrepancies: [], measuredAt: inventory.measuredAt }; const remote = new Map(inventory.peers.map((peer) => [peer.publicKey, peer])); const expected = new Map(expectedPeers.filter((peer) => peer.status === 'ACTIVE').map((peer) => [peer.public_key, peer])); const missing = [...expected.keys()].filter((key) => !remote.has(key)); const unexpected = [...remote.keys()].filter((key) => !expected.has(key)); const addressMismatch = [...expected.entries()].filter(([key, peer]) => remote.has(key) && remote.get(key).allowedIps !== peer.assigned_ip).map(([key]) => key); return { state: missing.length || unexpected.length || addressMismatch.length ? 'DRIFT' : 'CONSISTENT', measuredAt: inventory.measuredAt, discrepancies: { missing, unexpected, addressMismatch } }; }
}
export class UnavailableWireGuardAdapter {
  async provisionPeer() { throw new InfrastructureUnavailableError('WireGuard infrastructure is not configured'); }
  async revokePeer() { throw new InfrastructureUnavailableError('WireGuard infrastructure is not configured'); }
  async inspectServer() { return { state: 'UNAVAILABLE', checkedAt: new Date().toISOString(), error: 'WireGuard infrastructure is not configured' }; }
  async peerStatistics() { return { state: 'UNAVAILABLE', measuredAt: new Date().toISOString() }; }
  async reconcile() { return { state: 'UNAVAILABLE', discrepancies: [], measuredAt: new Date().toISOString() }; }
}
// Test-only adapter. The application refuses it outside test mode.
export class ControlledTestAdapter {
  constructor({ failProvision = false, failRevocation = false } = {}) { this.failProvision = failProvision; this.failRevocation = failRevocation; }
  async provisionPeer() { if (this.failProvision) throw new Error('controlled provisioning failure'); }
  async revokePeer() { if (this.failRevocation) throw new Error('controlled revocation failure'); }
  async inspectServer() { return { state: 'TEST_ONLY', checkedAt: new Date().toISOString() }; }
  async peerStatistics() { return { state: 'TEST_ONLY', measuredAt: new Date().toISOString() }; }
  async reconcile() { return { state: 'TEST_ONLY', discrepancies: [], measuredAt: new Date().toISOString() }; }
}
