import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { fetchPinnedSubscription } from '../src/engine/subscription-transport.js';

const resolver = async () => [{ address: '8.8.8.8', family: 4 }];
const requestFor = ({ status = 200, remote = '8.8.8.8', body = 'profile', timeout = false }) => (options, callback) => {
  const handle = new EventEmitter(); handle.destroy = () => {}; handle.setTimeout = (_ms, fn) => { if (timeout) queueMicrotask(fn); }; handle.end = () => { if (timeout) return; const response = new PassThrough(); response.statusCode = status; response.socket = { remoteAddress: remote }; callback(response); queueMicrotask(() => response.end(body)); }; return handle;
};

test('pinned transport fixes DNS address and validates its remote socket', async () => {
  let observed; const request = (options, callback) => { observed = options; return requestFor({})(options, callback); };
  assert.equal(await fetchPinnedSubscription('https://profiles.example/list', { resolver, request }), 'profile');
  assert.equal(observed.servername, 'profiles.example'); assert.equal(observed.rejectUnauthorized, true); assert.equal(observed.agent, false);
  await assert.rejects(fetchPinnedSubscription('https://profiles.example/list', { resolver, request: requestFor({ remote: '8.8.4.4' }) }), /changed during connection/);
});

test('pinned transport rejects redirects, oversized responses and timeouts', async () => {
  await assert.rejects(fetchPinnedSubscription('https://profiles.example/list', { resolver, request: requestFor({ status: 302 }) }), /redirects/);
  await assert.rejects(fetchPinnedSubscription('https://profiles.example/list', { resolver, request: requestFor({ body: 'too-large' }), maxBytes: 2 }), /exceeds size/);
  await assert.rejects(fetchPinnedSubscription('https://profiles.example/list', { resolver, request: requestFor({ timeout: true }) }), /timed out/);
});
