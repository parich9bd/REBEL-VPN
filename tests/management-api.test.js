import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/server/app.js';
import { ControlledTestAdapter, UnavailableWireGuardAdapter } from '../src/server/infrastructure.js';

const key = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
const peerKey = 'EAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
const start = async (adapter = new ControlledTestAdapter(), clock) => {
  const app = createApp({ owner: { email: 'owner@rebel.test', password: 'a-long-unique-password' }, adapter, clock });
  await app.bootstrap(); await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  return { app, base, async close() { await new Promise((resolve) => app.server.close(resolve)); app.close(); } };
};
const request = (base, path, options = {}) => fetch(`${base}${path}`, { ...options, headers: { ...(options.body ? { 'content-type': 'application/json' } : {}), ...options.headers } });
const login = async (base) => {
  const response = await request(base, '/api/v1/auth/login', { method: 'POST', body: JSON.stringify({ email: 'owner@rebel.test', password: 'a-long-unique-password' }) });
  const data = await response.json(); return { cookie: response.headers.getSetCookie()[0].split(';')[0], csrf: data.data.csrfToken };
};

test('keeps health public and all management data private', async (t) => {
  const ctx = await start(); t.after(() => ctx.close());
  assert.equal((await request(ctx.base, '/api/v1/health')).status, 200);
  assert.equal((await request(ctx.base, '/api/v1/servers')).status, 401);
});
test('uses generic login errors, rate limits, and expires sessions', async (t) => {
  const ctx = await start(); t.after(() => ctx.close());
  for (let attempt = 0; attempt < 5; attempt += 1) assert.equal((await request(ctx.base, '/api/v1/auth/login', { method: 'POST', body: JSON.stringify({ email: 'owner@rebel.test', password: 'wrong' }) })).status, 401);
  assert.equal((await request(ctx.base, '/api/v1/auth/login', { method: 'POST', body: JSON.stringify({ email: 'owner@rebel.test', password: 'wrong' }) })).status, 429);
});
test('requires CSRF and invalidates the session on logout', async (t) => {
  const ctx = await start(); t.after(() => ctx.close()); const auth = await login(ctx.base);
  const me = await request(ctx.base, '/api/v1/auth/me', { headers: { cookie: auth.cookie } });
  assert.equal((await me.json()).data.csrfToken, auth.csrf);
  assert.equal((await request(ctx.base, '/api/v1/auth/logout', { method: 'POST', headers: { cookie: auth.cookie } })).status, 403);
  assert.equal((await request(ctx.base, '/api/v1/auth/logout', { method: 'POST', headers: { cookie: auth.cookie, 'x-csrf-token': auth.csrf } })).status, 200);
  assert.equal((await request(ctx.base, '/api/v1/auth/me', { headers: { cookie: auth.cookie } })).status, 401);
});
test('rejects an expired session', async (t) => {
  let time = Date.now(); const ctx = await start(new ControlledTestAdapter(), () => time); t.after(() => ctx.close()); const auth = await login(ctx.base);
  time += 8 * 60 * 60 * 1000 + 1;
  assert.equal((await request(ctx.base, '/api/v1/auth/me', { headers: { cookie: auth.cookie } })).status, 401);
});
test('provisions an active device only after controlled infrastructure success', async (t) => {
  const ctx = await start(); t.after(() => ctx.close()); const auth = await login(ctx.base); const headers = { cookie: auth.cookie, 'x-csrf-token': auth.csrf };
  const server = await request(ctx.base, '/api/v1/servers', { method: 'POST', headers, body: JSON.stringify({ name: 'Tehran 1', countryCode: 'IR', region: 'Tehran', endpoint: 'vpn.example.test:51820', publicKey: key, vpnSubnet: '10.8.0.0/24' }) });
  assert.equal(server.status, 201); const { data: { id: serverId } } = await server.json();
  const device = await request(ctx.base, '/api/v1/devices', { method: 'POST', headers, body: JSON.stringify({ name: 'Pari iPhone', platform: 'IOS', publicKey: peerKey, serverId }) });
  assert.equal(device.status, 201); const result = await device.json();
  assert.equal(result.data.address, '10.8.0.2/32'); assert.equal(result.data.status, 'ACTIVE'); assert.match(result.data.id, /^[\w-]+$/);
});
test('reports unavailable infrastructure honestly and persists failed lifecycle state', async (t) => {
  const ctx = await start(new UnavailableWireGuardAdapter()); t.after(() => ctx.close()); const auth = await login(ctx.base); const headers = { cookie: auth.cookie, 'x-csrf-token': auth.csrf };
  const server = await request(ctx.base, '/api/v1/servers', { method: 'POST', headers, body: JSON.stringify({ name: 'London 1', countryCode: 'GB', region: 'London', endpoint: 'vpn.example.test:51820', publicKey: key, vpnSubnet: '10.9.0.0/24' }) }); const { data: { id: serverId } } = await server.json();
  const device = await request(ctx.base, '/api/v1/devices', { method: 'POST', headers, body: JSON.stringify({ name: 'Pari Mac', platform: 'MACOS', publicKey: peerKey, serverId }) }); assert.equal(device.status, 503);
  const list = await request(ctx.base, '/api/v1/devices', { headers }); assert.equal((await list.json()).data[0].status, 'FAILED');
});
test('rejects duplicate public keys at the database boundary', async (t) => {
  const ctx = await start(); t.after(() => ctx.close()); const auth = await login(ctx.base); const headers = { cookie: auth.cookie, 'x-csrf-token': auth.csrf };
  const body = { name: 'Paris 1', countryCode: 'FR', region: 'Paris', endpoint: 'vpn.example.test:51820', publicKey: key, vpnSubnet: '10.10.0.0/24' };
  assert.equal((await request(ctx.base, '/api/v1/servers', { method: 'POST', headers, body: JSON.stringify(body) })).status, 201);
  assert.equal((await request(ctx.base, '/api/v1/servers', { method: 'POST', headers, body: JSON.stringify({ ...body, name: 'Paris 2', endpoint: 'vpn2.example.test:51820', vpnSubnet: '10.11.0.0/24' }) })).status, 400);
});
test('requires complete validated SSH management metadata', async (t) => {
  const ctx = await start(); t.after(() => ctx.close()); const auth = await login(ctx.base); const headers = { cookie: auth.cookie, 'x-csrf-token': auth.csrf };
  const base = { name: 'Managed 1', countryCode: 'DE', region: 'Frankfurt', endpoint: 'vpn.example.test:51820', publicKey: key, vpnSubnet: '10.12.0.0/24' };
  assert.equal((await request(ctx.base, '/api/v1/servers', { method: 'POST', headers, body: JSON.stringify({ ...base, managementHost: 'vpn.example.test' }) })).status, 400);
  const full = { ...base, managementHost: 'vpn.example.test', sshPort: 22, managementUser: 'rebelagent', hostKeyFingerprint: 'SHA256:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=', wireguardInterface: 'wg0' };
  assert.equal((await request(ctx.base, '/api/v1/servers', { method: 'POST', headers, body: JSON.stringify(full) })).status, 201);
});
