import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const migrations = [{
  version: 1,
  sql: `
    CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('OWNER')), created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), csrf_token TEXT NOT NULL, expires_at TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE servers (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, country_code TEXT NOT NULL, region TEXT NOT NULL, endpoint TEXT NOT NULL UNIQUE, public_key TEXT NOT NULL UNIQUE, vpn_subnet TEXT NOT NULL UNIQUE, protocol TEXT NOT NULL CHECK(protocol = 'WIREGUARD'), enabled INTEGER NOT NULL DEFAULT 1, last_health_check TEXT, created_at TEXT NOT NULL);
    CREATE TABLE devices (id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id), name TEXT NOT NULL, platform TEXT NOT NULL, public_key TEXT NOT NULL UNIQUE, assigned_ip TEXT NOT NULL, server_id TEXT NOT NULL REFERENCES servers(id), status TEXT NOT NULL CHECK(status IN ('PENDING','ACTIVE','REVOCATION_PENDING','REVOKED','FAILED')), created_at TEXT NOT NULL, revoked_at TEXT, failure_reason TEXT, UNIQUE(server_id, assigned_ip));
    CREATE TABLE audit_events (id TEXT PRIMARY KEY, actor_id TEXT REFERENCES users(id), action TEXT NOT NULL, target_type TEXT NOT NULL, target_id TEXT NOT NULL, metadata TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE INDEX devices_server_status ON devices(server_id, status);
    CREATE INDEX audit_events_created_at ON audit_events(created_at);
  `,
}, {
  version: 2,
  sql: `
    ALTER TABLE servers ADD COLUMN management_host TEXT;
    ALTER TABLE servers ADD COLUMN ssh_port INTEGER;
    ALTER TABLE servers ADD COLUMN management_user TEXT;
    ALTER TABLE servers ADD COLUMN host_key_fingerprint TEXT;
    ALTER TABLE servers ADD COLUMN wireguard_interface TEXT;
  `,
}];

export const openDatabase = (path) => {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000; CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);');
  for (const migration of migrations) {
    if (!db.prepare('SELECT 1 FROM schema_migrations WHERE version = ?').get(migration.version)) {
      db.exec('BEGIN IMMEDIATE;');
      try { db.exec(migration.sql); db.prepare('INSERT INTO schema_migrations VALUES (?, ?)').run(migration.version, new Date().toISOString()); db.exec('COMMIT;'); }
      catch (error) { db.exec('ROLLBACK;'); throw error; }
    }
  }
  return db;
};

export const now = () => new Date().toISOString();
export const id = () => crypto.randomUUID();
