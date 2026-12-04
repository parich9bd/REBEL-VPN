import test from 'node:test';
import assert from 'node:assert/strict';
import { compileSingBoxVlessOutbound, ConnectionProfileError, parseConnectionProfile, redactProfile } from '../src/engine/profiles.js';
import { ConnectionState, isConnectionEvidence, nextConnectionState } from '../src/engine/lifecycle.js';
import { parseSubscriptionContent, validateSubscriptionUrl } from '../src/engine/subscriptions.js';

const vless = 'vless://123e4567-e89b-42d3-a456-426614174000@edge.example.com:443?security=reality&type=grpc&pbk=public-key&sni=cdn.example.com&serviceName=grpc#ignored';

test('parses VLESS REALITY without exposing the URI as metadata', () => {
  const profile = parseConnectionProfile(vless);
  assert.equal(profile.protocol, 'VLESS');
  assert.equal(profile.secret.uuid, '123e4567-e89b-42d3-a456-426614174000');
  assert.equal(redactProfile(profile).secret.uuid, '[redacted]');
  assert.equal(compileSingBoxVlessOutbound(profile).tls.reality.public_key, 'public-key');
});

test('rejects incomplete or silently unsupported profile options', () => {
  assert.throws(() => parseConnectionProfile('vless://123e4567-e89b-42d3-a456-426614174000@example.com:443?security=reality'), ConnectionProfileError);
  assert.throws(() => parseConnectionProfile('vless://123e4567-e89b-42d3-a456-426614174000@example.com:443?evil=1'), ConnectionProfileError);
});

test('does not mark a process start as a connection', () => {
  let state = ConnectionState.DISCONNECTED;
  state = nextConnectionState(state, 'validate');
  state = nextConnectionState(state, 'valid');
  assert.equal(state, ConnectionState.CONNECTING);
  assert.equal(isConnectionEvidence({ kind: 'PROCESS_STARTED', observedAt: new Date().toISOString() }), false);
  assert.equal(isConnectionEvidence({ kind: 'ENGINE_CONNECTION', observedAt: new Date().toISOString() }), true);
  assert.equal(nextConnectionState(state, 'evidence'), ConnectionState.CONNECTED);
});

test('subscription URLs and content are bounded, HTTPS-only, and deduplicated', () => {
  assert.equal(validateSubscriptionUrl('https://profiles.example.com/list'), 'https://profiles.example.com/list');
  assert.throws(() => validateSubscriptionUrl('http://profiles.example.com/list'), ConnectionProfileError);
  assert.throws(() => validateSubscriptionUrl('https://127.0.0.1/list'), ConnectionProfileError);
  assert.equal(parseSubscriptionContent(`${vless}\n${vless}`).length, 1);
  assert.throws(() => parseSubscriptionContent('x'.repeat(64), 32), ConnectionProfileError);
});
