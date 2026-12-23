import { NextRequest, NextResponse } from 'next/server';

const backend = process.env.REBEL_BACKEND_URL ?? 'http://127.0.0.1:3002';
const allowed = new Set([
  'health', 'readiness', 'auth/login', 'auth/logout', 'auth/me', 'servers', 'devices', 'audit-events',
]);
const isAllowed = (path: string[], method: string) => allowed.has(path.join('/'))
  || (path.length === 2 && path[0] === 'servers' && method === 'GET')
  || (path.length === 3 && path[0] === 'servers' && ['health', 'peers', 'reconciliation'].includes(path[2]) && method === 'GET')
  || (path.length === 2 && path[0] === 'devices' && method === 'GET')
  || (path.length === 3 && path[0] === 'devices' && ['revoke', 'statistics'].includes(path[2]));
async function proxy(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  if (!isAllowed(path, request.method)) return NextResponse.json({ error: { code: 'NOT_FOUND' } }, { status: 404 });
  const headers = new Headers();
  for (const name of ['content-type', 'cookie', 'x-csrf-token']) { const value = request.headers.get(name); if (value) headers.set(name, value); }
  const body = ['GET', 'HEAD'].includes(request.method) ? undefined : await request.text();
  try {
    const upstream = await fetch(`${backend}/api/v1/${path.join('/')}`, { method: request.method, headers, body, cache: 'no-store', signal: AbortSignal.timeout(8_000) });
    const responseHeaders = new Headers({ 'content-type': upstream.headers.get('content-type') ?? 'application/json', 'cache-control': 'no-store' });
    const cookie = upstream.headers.get('set-cookie'); if (cookie) responseHeaders.set('set-cookie', cookie);
    return new NextResponse(await upstream.text(), { status: upstream.status, headers: responseHeaders });
  } catch { return NextResponse.json({ error: { code: 'BACKEND_UNAVAILABLE' } }, { status: 503, headers: { 'cache-control': 'no-store' } }); }
}
export { proxy as GET, proxy as POST, proxy as PATCH };
