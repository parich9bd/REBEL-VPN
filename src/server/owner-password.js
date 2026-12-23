import { randomUUID } from 'node:crypto';
import { hashPassword } from './auth.js';
import { now } from './database.js';

const emailPattern = /^\S+@\S+\.\S+$/;

export const resetOwnerPassword = async (db, { email, password }) => {
  if (typeof password !== 'string' || password.length < 15) throw new Error('Password must be at least 15 characters.');

  const owners = db.prepare("SELECT id, email FROM users WHERE role = 'OWNER' ORDER BY created_at").all();
  if (owners.length > 1) throw new Error('Database has more than one owner; refusing to choose a reset target.');

  const timestamp = now();
  const passwordHash = await hashPassword(password);
  db.exec('BEGIN IMMEDIATE;');
  try {
    if (owners.length === 1) {
      const owner = owners[0];
      db.prepare('UPDATE users SET password_hash=?, updated_at=? WHERE id=?').run(passwordHash, timestamp, owner.id);
      db.prepare('UPDATE sessions SET expires_at=? WHERE user_id=?').run(timestamp, owner.id);
      db.prepare('INSERT INTO audit_events VALUES (?, ?, ?, ?, ?, ?, ?)').run(randomUUID(), owner.id, 'AUTH_PASSWORD_RESET', 'USER', owner.id, '{}', timestamp);
      db.exec('COMMIT;');
      return { action: 'reset', email: owner.email };
    }

    const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
    if (userCount !== 0) throw new Error('Database has users but no owner; refusing to create a replacement owner.');
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!emailPattern.test(normalizedEmail)) throw new Error('A valid owner email is required to bootstrap the database.');
    const ownerId = randomUUID();
    db.prepare('INSERT INTO users VALUES (?, ?, ?, ?, ?, ?)').run(ownerId, normalizedEmail, passwordHash, 'OWNER', timestamp, timestamp);
    db.prepare('INSERT INTO audit_events VALUES (?, ?, ?, ?, ?, ?, ?)').run(randomUUID(), ownerId, 'AUTH_OWNER_BOOTSTRAPPED', 'USER', ownerId, '{}', timestamp);
    db.exec('COMMIT;');
    return { action: 'bootstrapped', email: normalizedEmail };
  } catch (error) {
    db.exec('ROLLBACK;');
    throw error;
  }
};
