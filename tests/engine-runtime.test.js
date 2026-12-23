import test from 'node:test';
import assert from 'node:assert/strict';
import { chmod, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inspectXray, EngineStatus } from '../src/engine/registry.js';
import { compileXrayVless } from '../src/engine/xray.js';
import { parseConnectionProfile, ConnectionProfileError } from '../src/engine/profiles.js';
import { LocalEngineRuntime } from '../src/engine/runtime.js';

const vless = 'vless://123e4567-e89b-42d3-a456-426614174000@edge.example.com:443?security=reality&type=grpc&pbk=public-key&sni=cdn.example.com&serviceName=grpc';
const fakeXray = async () => {
  const dir = await mkdtemp(join(tmpdir(), 'rebel-engine-test-')); const file = join(dir, 'xray');
  await writeFile(file, `#!/usr/bin/env node\nconst net=require('net'); const a=process.argv.slice(2); if(a[0]==='version'){console.log('Xray 26.9.9');process.exit(0)} if(a.includes('-test'))process.exit(0); const c=JSON.parse(require('fs').readFileSync(a[a.indexOf('-c')+1])); net.createServer(()=>{}).listen(c.inbounds[0].port,'127.0.0.1');`, { mode: 0o700 }); await chmod(file, 0o700); return file;
};

test('reports an absent engine accurately', async () => {
  const engine = await inspectXray('/private/tmp/rebel-missing-xray');
  assert.equal(engine.status, EngineStatus.NOT_INSTALLED);
  assert.equal(engine.protocols.length, 0);
});

test('discovers an explicit executable and validates an Xray config', async () => {
  const executable = await fakeXray(); const engine = await inspectXray(executable);
  assert.equal(engine.status, EngineStatus.AVAILABLE); assert.equal(engine.version, '26.9.9');
  const profile = parseConnectionProfile(vless); const config = compileXrayVless(profile, { socksPort: 18108 });
  assert.equal(config.inbounds[0].listen, '127.0.0.1'); assert.equal(config.outbounds[0].streamSettings.realitySettings.publicKey, 'public-key');
  const runtime = new LocalEngineRuntime({ executable }); assert.deepEqual(await runtime.validate(config), { valid: true, message: 'engine-native validation passed' });
  const state = await runtime.start(config, { port: 18108 }); assert.equal(state.verifiedProxy, false); assert.equal(runtime.status, 'RUNNING'); await runtime.stop(); assert.equal(runtime.status, 'STOPPED');
});

test('records an owned engine exit for foreground callers', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'rebel-engine-exit-')); const executable = join(dir, 'xray');
  await writeFile(executable, `#!/usr/bin/env node\nconst net=require('net');const a=process.argv.slice(2);if(a.includes('-test'))process.exit(0);const c=JSON.parse(require('fs').readFileSync(a[a.indexOf('-c')+1]));net.createServer(()=>{}).listen(c.inbounds[0].port,'127.0.0.1',()=>setTimeout(()=>process.exit(9),200));`, { mode: 0o700 }); await chmod(executable, 0o700);
  const runtime = new LocalEngineRuntime({ executable, startupTimeoutMs: 1_000 }); await runtime.start({ inbounds: [{ port: 18110 }] }, { port: 18110 }); assert.equal((await runtime.waitForExit()).code, 9); await runtime.stop();
});

test('uses an explicitly supplied trust anchor without allowing insecure TLS', () => {
  const profile = parseConnectionProfile('vless://123e4567-e89b-42d3-a456-426614174000@edge.example.com:443?security=tls&sni=edge.example.com');
  const config = compileXrayVless(profile, { socksPort: 18109, trustedCertificateFile: '/private/tmp/rebel-test-ca.pem' });
  assert.equal(config.outbounds[0].streamSettings.tlsSettings.allowInsecure, false);
  assert.deepEqual(config.outbounds[0].streamSettings.tlsSettings.certificates, [{ usage: 'verify', certificateFile: '/private/tmp/rebel-test-ca.pem' }]);
});

test('rejects insecure Xray compilation and invalid listener ports', async () => {
  const profile = parseConnectionProfile('vless://123e4567-e89b-42d3-a456-426614174000@edge.example.com:443?security=none');
  assert.throws(() => compileXrayVless(profile, { socksPort: 1080 }), ConnectionProfileError);
  const executable = await fakeXray(); const runtime = new LocalEngineRuntime({ executable });
  await assert.rejects(runtime.start({}, { port: 80 }), /invalid loopback port/);
});
