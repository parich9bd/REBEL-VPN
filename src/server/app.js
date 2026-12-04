import { createServer } from 'node:http';
import { openDatabase, id, now } from './database.js';
import { hashPassword, parseCookies, randomToken, tokenHash, verifyPassword } from './auth.js';
import { randomBytes } from 'node:crypto';
import { ControlledTestAdapter, InfrastructureUnavailableError, UnavailableWireGuardAdapter, validateManagementServer } from './infrastructure.js';
import { allocatePeerAddress, assertWireGuardKey, parseEndpoint, parseTunnelNetwork, WireGuardValidationError } from '../core/wireguard.js';

const json = (response, status, body, headers = {}) => { response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers }); response.end(JSON.stringify(body)); };
const error = (response, status, code) => json(response, status, { error: { code } });
const validText = (value, max = 64) => typeof value === 'string' && value.length > 0 && value.length <= max && /^[\p{L}\p{N} ._-]+$/u.test(value);
const readJson = async (request) => new Promise((resolve, reject) => { let body = ''; request.on('data', (chunk) => { body += chunk; if (body.length > 32_768) request.destroy(); }); request.on('end', () => { try { resolve(body ? JSON.parse(body) : {}); } catch { reject(new Error('invalid json')); } }); request.on('error', reject); });

export const createApp = ({ databasePath = ':memory:', owner, production = false, sessionSecret = randomBytes(32), adapter = new UnavailableWireGuardAdapter(), clock = () => Date.now() } = {}) => {
  if (adapter instanceof ControlledTestAdapter && process.env.NODE_ENV !== 'test') throw new Error('test infrastructure adapter is forbidden outside test mode');
  const db = openDatabase(databasePath);
  const loginAttempts = new Map();
  const bootstrap = async () => {
    const existing = db.prepare('SELECT id FROM users LIMIT 1').get();
    if (!existing && owner?.email && owner?.password) {
      if (!/^\S+@\S+\.\S+$/.test(owner.email) || owner.password.length < 15) throw new Error('owner bootstrap credentials are invalid');
      const created = now(); db.prepare('INSERT INTO users VALUES (?, ?, ?, ?, ?, ?)').run(id(), owner.email.toLowerCase(), await hashPassword(owner.password), 'OWNER', created, created);
    }
  };
  const sessionFor = (request) => {
    const token = parseCookies(request.headers.cookie).rebel_session;
    if (!token) return null;
    const session = db.prepare('SELECT s.*, u.email, u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE token_hash=?').get(tokenHash(token, sessionSecret));
    if (!session || Date.parse(session.expires_at) <= clock()) { if (session) db.prepare('DELETE FROM sessions WHERE token_hash=?').run(tokenHash(token, sessionSecret)); return null; }
    return { ...session, token };
  };
  const requireAuth = (request, response, mutation = false) => {
    const session = sessionFor(request);
    if (!session) { error(response, 401, 'UNAUTHENTICATED'); return null; }
    if (mutation && request.headers['x-csrf-token'] !== session.csrf_token) { error(response, 403, 'CSRF_INVALID'); return null; }
    return session;
  };
  const audit = (actorId, action, targetType, targetId, metadata = {}) => db.prepare('INSERT INTO audit_events VALUES (?, ?, ?, ?, ?, ?, ?)').run(id(), actorId, action, targetType, targetId, JSON.stringify(metadata), now());
  const listener = async (request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    try {
      if (request.method === 'GET' && pathname === '/api/v1/health') return json(response, 200, { status: 'ok', time: now() });
      if (request.method === 'GET' && pathname === '/api/v1/readiness') return json(response, 200, { status: 'ready', database: 'ready', infrastructure: adapter instanceof UnavailableWireGuardAdapter ? 'unconfigured' : 'configured' });
      if (request.method === 'POST' && pathname === '/api/v1/auth/login') {
        const ip = request.socket.remoteAddress ?? 'unknown'; const entry = loginAttempts.get(ip) ?? { count: 0, reset: clock() + 900_000 };
        if (entry.reset < clock()) { entry.count = 0; entry.reset = clock() + 900_000; } if (entry.count >= 5) return error(response, 429, 'RATE_LIMITED');
        const body = await readJson(request); const user = typeof body.email === 'string' ? db.prepare('SELECT * FROM users WHERE email=?').get(body.email.toLowerCase()) : null;
        if (!user || typeof body.password !== 'string' || !(await verifyPassword(body.password, user.password_hash))) { entry.count += 1; loginAttempts.set(ip, entry); return error(response, 401, 'INVALID_CREDENTIALS'); }
        loginAttempts.delete(ip); const token = randomToken(); const csrf = randomToken(); const expires = new Date(clock() + 8 * 60 * 60 * 1000).toISOString(); db.prepare('INSERT INTO sessions VALUES (?, ?, ?, ?, ?)').run(tokenHash(token, sessionSecret), user.id, csrf, expires, now()); audit(user.id, 'AUTH_LOGIN', 'USER', user.id);
        return json(response, 200, { data: { user: { id: user.id, email: user.email, role: user.role }, csrfToken: csrf, expiresAt: expires } }, { 'set-cookie': `rebel_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800${production ? '; Secure' : ''}` });
      }
      if (request.method === 'POST' && pathname === '/api/v1/auth/logout') { const session = requireAuth(request, response, true); if (!session) return; db.prepare('DELETE FROM sessions WHERE token_hash=?').run(tokenHash(session.token, sessionSecret)); audit(session.user_id, 'AUTH_LOGOUT', 'USER', session.user_id); return json(response, 200, { data: { loggedOut: true } }, { 'set-cookie': 'rebel_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0' }); }
      if (request.method === 'GET' && pathname === '/api/v1/auth/me') { const session = requireAuth(request, response); if (!session) return; return json(response, 200, { data: { id: session.user_id, email: session.email, role: session.role, csrfToken: session.csrf_token } }); }
      const session = requireAuth(request, response, request.method !== 'GET'); if (!session) return;
      if (request.method === 'GET' && pathname === '/api/v1/servers') return json(response, 200, { data: db.prepare('SELECT id,name,country_code,region,endpoint,public_key,vpn_subnet,protocol,enabled,last_health_check,created_at,management_host,ssh_port,management_user,host_key_fingerprint,wireguard_interface FROM servers').all() });
      if (request.method === 'POST' && pathname === '/api/v1/servers') { const body = await readJson(request); if (!validText(body.name) || !/^[A-Z]{2}$/.test(body.countryCode ?? '') || !validText(body.region) || !/^10\.(?:\d{1,3}\.){2}0\/24$/.test(body.vpnSubnet ?? '')) return error(response, 400, 'VALIDATION_ERROR'); assertWireGuardKey(body.publicKey); parseEndpoint(body.endpoint); parseTunnelNetwork(body.vpnSubnet); const managementValues = [body.managementHost, body.sshPort, body.managementUser, body.hostKeyFingerprint, body.wireguardInterface]; if (managementValues.some((value) => value !== undefined) && managementValues.some((value) => value === undefined)) return error(response, 400, 'VALIDATION_ERROR'); if (managementValues.every((value) => value !== undefined)) validateManagementServer({ management_host: body.managementHost, ssh_port: body.sshPort, management_user: body.managementUser, host_key_fingerprint: body.hostKeyFingerprint, wireguard_interface: body.wireguardInterface }); const serverId = id(); db.prepare('INSERT INTO servers (id,name,country_code,region,endpoint,public_key,vpn_subnet,protocol,enabled,last_health_check,created_at,management_host,ssh_port,management_user,host_key_fingerprint,wireguard_interface) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, NULL, ?, ?, ?, ?, ?, ?)').run(serverId, body.name, body.countryCode, body.region, body.endpoint, body.publicKey, body.vpnSubnet, 'WIREGUARD', now(), body.managementHost ?? null, body.sshPort ?? null, body.managementUser ?? null, body.hostKeyFingerprint ?? null, body.wireguardInterface ?? null); audit(session.user_id, 'SERVER_CREATED', 'SERVER', serverId); return json(response, 201, { data: { id: serverId } }); }
      const serverMatch = pathname.match(/^\/api\/v1\/servers\/([\w-]+)\/health$/);
      if (request.method === 'GET' && serverMatch) { const server = db.prepare('SELECT * FROM servers WHERE id=?').get(serverMatch[1]); if (!server) return error(response, 404, 'NOT_FOUND'); const health = await adapter.inspectServer(server); db.prepare('UPDATE servers SET last_health_check=? WHERE id=?').run(health.checkedAt, server.id); return json(response, 200, { data: health }); }
      const peersMatch = pathname.match(/^\/api\/v1\/servers\/([\w-]+)\/peers$/);
      if (request.method === 'GET' && peersMatch) { const server = db.prepare('SELECT id FROM servers WHERE id=?').get(peersMatch[1]); if (!server) return error(response, 404, 'NOT_FOUND'); return json(response, 200, { data: db.prepare('SELECT id,name,platform,public_key,assigned_ip,status,created_at,revoked_at FROM devices WHERE server_id=?').all(server.id) }); }
      const reconciliation = pathname.match(/^\/api\/v1\/servers\/([\w-]+)\/reconciliation$/);
      if (request.method === 'GET' && reconciliation) { const server = db.prepare('SELECT * FROM servers WHERE id=?').get(reconciliation[1]); if (!server) return error(response, 404, 'NOT_FOUND'); const expectedPeers = db.prepare('SELECT public_key,assigned_ip,status FROM devices WHERE server_id=?').all(server.id); return json(response, 200, { data: await adapter.reconcile(server, expectedPeers) }); }
      const serverById = pathname.match(/^\/api\/v1\/servers\/([\w-]+)$/);
      if (request.method === 'GET' && serverById) { const server = db.prepare('SELECT id,name,country_code,region,endpoint,public_key,vpn_subnet,protocol,enabled,last_health_check,created_at,management_host,ssh_port,management_user,host_key_fingerprint,wireguard_interface FROM servers WHERE id=?').get(serverById[1]); return server ? json(response, 200, { data: server }) : error(response, 404, 'NOT_FOUND'); }
      if (request.method === 'PATCH' && serverById) { const body = await readJson(request); if (typeof body.enabled !== 'boolean') return error(response, 400, 'VALIDATION_ERROR'); const changed = db.prepare('UPDATE servers SET enabled=? WHERE id=?').run(Number(body.enabled), serverById[1]); if (!changed.changes) return error(response, 404, 'NOT_FOUND'); audit(session.user_id, 'SERVER_UPDATED', 'SERVER', serverById[1], { enabled: body.enabled }); return json(response, 200, { data: { id: serverById[1], enabled: body.enabled } }); }
      if (request.method === 'GET' && pathname === '/api/v1/devices') return json(response, 200, { data: db.prepare('SELECT id,owner_id,name,platform,public_key,assigned_ip,server_id,status,created_at,revoked_at FROM devices').all() });
      if (request.method === 'POST' && pathname === '/api/v1/devices') { const body = await readJson(request); if (!validText(body.name) || !['IOS','MACOS','OTHER'].includes(body.platform)) return error(response, 400, 'VALIDATION_ERROR'); assertWireGuardKey(body.publicKey); const server = db.prepare('SELECT * FROM servers WHERE id=? AND enabled=1').get(body.serverId); if (!server) return error(response, 400, 'SERVER_UNAVAILABLE'); const existing = db.prepare('SELECT id,status FROM devices WHERE public_key=?').get(body.publicKey); if (existing) return json(response, 200, { data: existing, idempotent: true }); const active = db.prepare("SELECT assigned_ip FROM devices WHERE server_id=? AND status != 'REVOKED'").all(server.id).map((row) => row.assigned_ip.split('/')[0]); const address = allocatePeerAddress(server.vpn_subnet, active); const deviceId = id(); db.prepare('INSERT INTO devices VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL)').run(deviceId, session.user_id, body.name, body.platform, body.publicKey, address, server.id, 'PENDING', now());
        try { await adapter.provisionPeer({ server, peer: { publicKey: body.publicKey, address } }); db.prepare("UPDATE devices SET status='ACTIVE' WHERE id=?").run(deviceId); audit(session.user_id, 'DEVICE_PROVISIONED', 'DEVICE', deviceId); return json(response, 201, { data: { id: deviceId, address, status: 'ACTIVE' } }); }
        catch (cause) { db.prepare("UPDATE devices SET status='FAILED', failure_reason=? WHERE id=?").run(cause instanceof InfrastructureUnavailableError ? 'INFRASTRUCTURE_UNAVAILABLE' : 'PROVISIONING_FAILED', deviceId); audit(session.user_id, 'DEVICE_PROVISION_FAILED', 'DEVICE', deviceId); return error(response, 503, 'INFRASTRUCTURE_UNAVAILABLE'); }
      }
      const revoke = pathname.match(/^\/api\/v1\/devices\/([\w-]+)\/revoke$/);
      if (request.method === 'POST' && revoke) { const device = db.prepare('SELECT * FROM devices WHERE id=?').get(revoke[1]); if (!device) return error(response, 404, 'NOT_FOUND'); const server = db.prepare('SELECT * FROM servers WHERE id=?').get(device.server_id); if (!server) return error(response, 503, 'SERVER_UNAVAILABLE'); if (device.status === 'REVOKED') return json(response, 200, { data: { id: device.id, status: 'REVOKED' }, idempotent: true }); db.prepare("UPDATE devices SET status='REVOCATION_PENDING' WHERE id=?").run(device.id); try { await adapter.revokePeer({ server, publicKey: device.public_key }); db.prepare("UPDATE devices SET status='REVOKED', revoked_at=? WHERE id=?").run(now(), device.id); audit(session.user_id, 'DEVICE_REVOKED', 'DEVICE', device.id); return json(response, 200, { data: { id: device.id, status: 'REVOKED' } }); } catch { audit(session.user_id, 'DEVICE_REVOKE_PENDING', 'DEVICE', device.id); return error(response, 503, 'REVOCATION_PENDING'); } }
      const statistics = pathname.match(/^\/api\/v1\/devices\/([\w-]+)\/statistics$/);
      if (request.method === 'GET' && statistics) { const device = db.prepare('SELECT * FROM devices WHERE id=?').get(statistics[1]); if (!device) return error(response, 404, 'NOT_FOUND'); const server = db.prepare('SELECT * FROM servers WHERE id=?').get(device.server_id); if (!server) return error(response, 503, 'SERVER_UNAVAILABLE'); return json(response, 200, { data: { deviceId: device.id, status: device.status, ...(await adapter.peerStatistics({ server, publicKey: device.public_key })) } }); }
      const deviceById = pathname.match(/^\/api\/v1\/devices\/([\w-]+)$/);
      if (request.method === 'GET' && deviceById) { const device = db.prepare('SELECT id,owner_id,name,platform,public_key,assigned_ip,server_id,status,created_at,revoked_at FROM devices WHERE id=?').get(deviceById[1]); return device ? json(response, 200, { data: device }) : error(response, 404, 'NOT_FOUND'); }
      if (request.method === 'GET' && pathname === '/api/v1/audit-events') return json(response, 200, { data: db.prepare('SELECT id,actor_id,action,target_type,target_id,metadata,created_at FROM audit_events ORDER BY created_at DESC LIMIT 100').all() });
      return error(response, 404, 'NOT_FOUND');
    } catch (cause) { if (cause instanceof WireGuardValidationError || (cause?.code === 'ERR_SQLITE_ERROR' && [787, 1555, 2067].includes(cause.errcode))) return error(response, 400, 'VALIDATION_ERROR'); return error(response, 500, 'INTERNAL_ERROR'); }
  };
  return { db, bootstrap, server: createServer(listener), close: () => db.close() };
};
