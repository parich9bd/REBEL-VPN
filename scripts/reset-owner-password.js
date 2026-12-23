#!/usr/bin/env node
import { existsSync, lstatSync } from 'node:fs';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { openDatabase } from '../src/server/database.js';
import { resetOwnerPassword } from '../src/server/owner-password.js';

const databasePath = resolve(process.env.REBEL_DATABASE_PATH ?? './data/rebel.sqlite');

const readSecret = (prompt) => new Promise((resolveSecret, reject) => {
  if (!stdin.isTTY) return reject(new Error('Password input requires an interactive terminal.'));
  let value = '';
  const onData = (chunk) => {
    for (const character of chunk) {
      if (character === '\u0003') { cleanup(); stdout.write('\n'); reject(new Error('Cancelled.')); return; }
      if (character === '\r' || character === '\n') { cleanup(); stdout.write('\n'); resolveSecret(value); return; }
      if (character === '\u007f' || character === '\b') { value = value.slice(0, -1); }
      else if (!character.startsWith('\u001b')) value += character;
    }
  };
  const cleanup = () => { stdin.off('data', onData); stdin.setRawMode(false); stdin.pause(); };
  stdout.write(prompt);
  stdin.setEncoding('utf8'); stdin.resume(); stdin.setRawMode(true); stdin.on('data', onData);
});

if (!existsSync(databasePath) || !lstatSync(databasePath).isFile()) {
  console.error('Refusing to create or reset a missing database. Set REBEL_DATABASE_PATH to the existing SQLite file.');
  process.exitCode = 1;
} else if (!stdin.isTTY || !stdout.isTTY) {
  console.error('Refusing to read credentials without an interactive terminal.');
  process.exitCode = 1;
} else {
  const db = openDatabase(databasePath);
  try {
    const owners = db.prepare("SELECT email FROM users WHERE role = 'OWNER' ORDER BY created_at").all();
    let email;
    if (owners.length === 1) {
      stdout.write(`Resetting password for ${owners[0].email}. Existing sessions will be revoked.\n`);
    } else if (owners.length === 0) {
      const prompt = createInterface({ input: stdin, output: stdout });
      email = await prompt.question('Owner email (new first owner): ');
      prompt.close();
    }
    const password = await readSecret('New owner password (15+ characters): ');
    const confirmation = await readSecret('Confirm new owner password: ');
    if (password !== confirmation) throw new Error('Passwords do not match.');
    const result = await resetOwnerPassword(db, { email, password });
    stdout.write(`Owner password ${result.action === 'reset' ? 'reset' : 'set'} for ${result.email}.\n`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Owner password reset failed.');
    process.exitCode = 1;
  } finally {
    db.close();
  }
}
