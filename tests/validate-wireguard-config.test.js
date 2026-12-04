import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../infrastructure/scripts/validate-wireguard-config.js', import.meta.url));
const valid = `[Interface]\nPrivateKey = AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=\nAddress = 10.8.0.2/32\nDNS = 1.1.1.1\n\n[Peer]\nPublicKey = AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=\nEndpoint = vpn.example.test:51820\nAllowedIPs = 0.0.0.0/0, ::/0\n`;
const run = (config) => {
  const dir = mkdtempSync(join(tmpdir(), 'rebel-wg-'));
  const path = join(dir, 'client.conf');
  writeFileSync(path, config, { mode: 0o600 });
  return spawnSync(process.execPath, [script, path], { encoding: 'utf8' });
};

test('accepts a structurally valid full-tunnel configuration', () => assert.equal(run(valid).status, 0));
test('rejects a configuration without DNS', () => assert.equal(run(valid.replace('DNS = 1.1.1.1\n', '')).status, 1));
test('rejects a configuration without an IPv4 full-tunnel route', () => assert.equal(run(valid.replace('0.0.0.0/0, ', '')).status, 1));

