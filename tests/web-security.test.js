import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
test('frontend keeps the API boundary same-origin and allow-listed', () => {
  const proxy = read('apps/web/app/api/v1/[...path]/route.ts');
  assert.match(proxy, /const allowed = new Set/);
  assert.match(proxy, /if \(!isAllowed\(path, request.method\)\)/);
  assert.doesNotMatch(proxy, /NEXT_PUBLIC/);
  assert.match(read('apps/web/proxy.ts'), /rebel_session/);
});
test('frontend does not persist session material or invent connectivity', () => {
  const source = read('apps/web/components/dashboard.tsx');
  assert.doesNotMatch(source, /localStorage|sessionStorage|connected state|public IP/i);
  assert.match(source, /Web browsers cannot create a system-wide VPN tunnel/);
  assert.match(source, /UNAVAILABLE/);
  const login = read('apps/web/components/login-screen.tsx');
  assert.match(login, /status === 401/);
  assert.match(login, /management service is unavailable/i);
});
