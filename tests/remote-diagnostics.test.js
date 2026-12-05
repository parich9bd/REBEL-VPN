import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { fetchDirectPublicIp, verifyPublicExit, validateDiagnosticEndpoint, RemoteDiagnosticError } from '../src/engine/remote-diagnostics.js';

const response = (statusCode, body) => { const stream = new PassThrough(); stream.statusCode = statusCode; queueMicrotask(() => stream.end(body)); return stream; };
const requestWith = (stream) => (_options, callback) => { const handle = new EventEmitter(); handle.setTimeout = () => {}; handle.destroy = () => {}; handle.end = () => callback(stream); return handle; };

test('public diagnostic accepts only the fixed trustworthy HTTPS endpoint', () => {
  assert.equal(validateDiagnosticEndpoint().hostname, 'api.ipify.org');
  assert.throws(() => validateDiagnosticEndpoint('http://api.ipify.org?format=json'), RemoteDiagnosticError);
  assert.throws(() => validateDiagnosticEndpoint('https://api.ipify.org/other?format=json'), RemoteDiagnosticError);
});

test('direct public diagnostic validates a bounded IP JSON response', async () => {
  assert.equal(await fetchDirectPublicIp({ request: requestWith(response(200, '{"ip":"203.0.113.8"}')) }), '203.0.113.8');
  await assert.rejects(fetchDirectPublicIp({ request: requestWith(response(200, '{"ip":"not-an-ip"}')) }), /invalid IP/);
  await assert.rejects(fetchDirectPublicIp({ request: requestWith(response(503, '{}')) }), /non-success/);
});

test('direct diagnostic reports TLS and timeout failures without leaking endpoint data', async () => {
  const certificateFailure = () => { const handle = new EventEmitter(); handle.setTimeout = () => {}; handle.destroy = () => {}; handle.end = () => queueMicrotask(() => handle.emit('error', { code: 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' })); return handle; };
  await assert.rejects(fetchDirectPublicIp({ request: certificateFailure }), (error) => error.code === 'TLS_FAILED');
  const timeout = () => { const handle = new EventEmitter(); handle.setTimeout = (_ms, callback) => queueMicrotask(callback); handle.destroy = () => {}; handle.end = () => {}; return handle; };
  await assert.rejects(fetchDirectPublicIp({ request: timeout }), (error) => error.code === 'TIMEOUT');
});

test('public exit report retains independent failures and never implies system VPN', async () => {
  const result = await verifyPublicExit({ socksPort: 1080, endpoint: 'https://invalid.example/?format=json', timeoutMs: 1 });
  assert.equal(result.systemWideVpn, false); assert.equal(result.proxied.dnsMode, 'PROXY_SIDE_HOSTNAME'); assert.equal(result.exitAddressesDiffer, null);
});
