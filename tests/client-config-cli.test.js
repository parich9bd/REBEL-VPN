import test from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const key = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
const otherKey = 'EAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
test('assembles a mode-0600 client configuration without printing its private key', () => {
  const dir = mkdtempSync(join(tmpdir(), 'rebel-config-')); const privateFile = join(dir, 'private'); const metadata = join(dir, 'metadata.json'); const output = join(dir, 'client.conf');
  writeFileSync(privateFile, `${key}\n`, { mode: 0o600 }); chmodSync(privateFile, 0o600); writeFileSync(metadata, JSON.stringify({ address: '10.8.0.2/32', serverPublicKey: otherKey, endpoint: 'vpn.example.test:51820' }));
  const result = spawnSync(process.execPath, ['scripts/assemble-client-config.js', '--private-key-file', privateFile, '--metadata', metadata, '--output', output], { encoding: 'utf8' });
  assert.equal(result.status, 0); assert.doesNotMatch(result.stdout, new RegExp(key)); assert.match(readFileSync(output, 'utf8'), /AllowedIPs = 0\.0\.0\.0\/0/);
});
test('refuses a private key file with unsafe permissions', () => {
  const dir = mkdtempSync(join(tmpdir(), 'rebel-config-')); const privateFile = join(dir, 'private'); const metadata = join(dir, 'metadata.json'); writeFileSync(privateFile, `${key}\n`, { mode: 0o644 }); chmodSync(privateFile, 0o644); writeFileSync(metadata, '{}');
  const result = spawnSync(process.execPath, ['scripts/assemble-client-config.js', '--private-key-file', privateFile, '--metadata', metadata, '--output', join(dir, 'client.conf')], { encoding: 'utf8' });
  assert.notEqual(result.status, 0); assert.match(result.stderr, /must not be group\/world-readable/);
});
