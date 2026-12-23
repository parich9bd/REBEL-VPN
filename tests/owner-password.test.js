import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase } from '../src/server/database.js';
import { resetOwnerPassword } from '../src/server/owner-password.js';
import { verifyPassword } from '../src/server/auth.js';

test('resets the sole owner password, preserves records, and expires sessions', async () => {
  const db = openDatabase(':memory:');
  const created = new Date().toISOString();
  db.prepare('INSERT INTO users VALUES (?, ?, ?, ?, ?, ?)').run('owner-id', 'owner@rebel.test', 'scrypt$invalid$invalid', 'OWNER', created, created);
  db.prepare('INSERT INTO sessions VALUES (?, ?, ?, ?, ?)').run('session', 'owner-id', 'csrf', created, created);
  db.prepare('INSERT INTO servers (id,name,country_code,region,endpoint,public_key,vpn_subnet,protocol,enabled,last_health_check,created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run('server-id', 'London', 'GB', 'London', 'vpn.example.test:51820', 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=', '10.8.0.0/24', 'WIREGUARD', 1, null, created);
  const result = await resetOwnerPassword(db, { password: 'a-new-unique-password' });
  const owner = db.prepare('SELECT password_hash FROM users WHERE id=?').get('owner-id');
  assert.deepEqual(result, { action: 'reset', email: 'owner@rebel.test' });
  assert.equal(await verifyPassword('a-new-unique-password', owner.password_hash), true);
  const session = db.prepare('SELECT expires_at FROM sessions WHERE user_id=?').get('owner-id');
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM sessions').get().count, 1);
  assert.ok(Date.parse(session.expires_at) <= Date.now());
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM servers').get().count, 1);
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM audit_events WHERE action='AUTH_PASSWORD_RESET'").get().count, 1);
  db.close();
});

test('bootstraps only an empty users table', async () => {
  const db = openDatabase(':memory:');
  const result = await resetOwnerPassword(db, { email: 'Owner@Rebel.Test', password: 'a-new-unique-password' });
  assert.deepEqual(result, { action: 'bootstrapped', email: 'owner@rebel.test' });
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM users').get().count, 1);
  db.close();
});
