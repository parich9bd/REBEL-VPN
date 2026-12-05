import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

const profile = 'vless://123e4567-e89b-42d3-a456-426614174000@edge.example.com:443?security=tls&sni=edge.example.com';

const run = (args, input = '') => new Promise((resolve) => {
  const child = spawn(process.execPath, ['scripts/rebel-proxy.js', ...args], { cwd: process.cwd(), stdio: ['pipe', 'pipe', 'pipe'] }); let stdout = ''; let stderr = '';
  child.stdout.on('data', (chunk) => { stdout += chunk; }); child.stderr.on('data', (chunk) => { stderr += chunk; }); child.on('close', (code) => resolve({ code, stdout, stderr })); child.stdin.end(input);
});

test('CLI validates a stdin-only VLESS profile and redacts its credential', async () => {
  const result = await run(['validate'], profile);
  assert.equal(result.code, 0); assert.match(result.stdout, /"valid": true/); assert.match(result.stdout, /\[redacted\]/); assert.doesNotMatch(result.stdout, /123e4567-e89b-42d3-a456-426614174000/);
});

test('CLI rejects a profile supplied as a command-line argument', async () => {
  const result = await run(['validate', profile]);
  assert.equal(result.code, 1); assert.doesNotMatch(result.stderr, /123e4567-e89b-42d3-a456-426614174000/);
});
