import test from 'node:test';
import assert from 'node:assert/strict';
import { PeerRegistry, WireGuardValidationError, allocatePeerAddress, buildClientConfig, generateKeyPair, parseEndpoint, parseWireGuardDump, redactSecrets } from '../src/core/wireguard.js';

const key = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
const otherKey = 'EAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';

test('allocates unique, sequential peer addresses', () => {
  assert.equal(allocatePeerAddress('10.8.0.0/24', []), '10.8.0.2/32');
  assert.equal(allocatePeerAddress('10.8.0.0/24', ['10.8.0.2']), '10.8.0.3/32');
});
test('rejects invalid network and endpoint inputs', () => {
  assert.throws(() => allocatePeerAddress('192.168.1.0/24', []), WireGuardValidationError);
  assert.throws(() => parseEndpoint('vpn.example.test;rm -rf /:51820'), WireGuardValidationError);
  assert.throws(() => parseEndpoint('localhost:51820'), WireGuardValidationError);
});
test('generates a pair through the trusted wg executable adapter', async () => {
  const calls = [];
  const execute = async (command, args) => {
    calls.push([command, args]);
    return { stdout: args[0] === 'genkey' ? `${key}\n` : `${otherKey}\n` };
  };
  assert.deepEqual(await generateKeyPair({ execute }), { privateKey: key, publicKey: otherKey });
  assert.deepEqual(calls.map(([command, args]) => [command, args[0]]), [['wg', 'genkey'], ['wg', 'pubkey']]);
});
test('builds a full-tunnel client configuration without IPv6 claims', () => {
  const config = buildClientConfig({ privateKey: key, serverPublicKey: otherKey, address: '10.8.0.2/32', endpoint: 'vpn.example.test:51820' });
  assert.match(config, /AllowedIPs = 0\.0\.0\.0\/0/);
  assert.doesNotMatch(config, /::\/0/);
});
test('registers and revokes peers without retaining private keys', () => {
  const registry = new PeerRegistry();
  const peer = registry.register({ publicKey: key, label: 'Pari iPhone' });
  assert.equal(peer.address, '10.8.0.2/32');
  assert.throws(() => registry.register({ publicKey: key, label: 'Duplicate' }), WireGuardValidationError);
  assert.ok(registry.revoke(key).revokedAt);
  assert.throws(() => registry.revoke(key), WireGuardValidationError);
});
test('redacts configuration private keys and dump parser never returns one', () => {
  assert.doesNotMatch(redactSecrets(`PrivateKey = ${key}`), new RegExp(key));
  const dump = `${key}\t${otherKey}\t51820\t0\n${key}\t(none)\t198.51.100.5:51820\t10.8.0.2/32\t1700000000\t42\t84`;
  const result = parseWireGuardDump(dump);
  assert.deepEqual(Object.keys(result).sort(), ['listenPort', 'peers', 'privateKeyPresent', 'publicKey']);
  assert.equal(result.peers[0].receivedBytes, 42);
});
