import https from 'node:https';
import net from 'node:net';
import tls from 'node:tls';
import { isIP } from 'node:net';

export class RemoteDiagnosticError extends Error { constructor(code, message) { super(message); this.code = code; } }
const MAX_BYTES = 8_192;
export const DEFAULT_IP_ENDPOINT = 'https://api.ipify.org?format=json';
const fail = (code, message) => { throw new RemoteDiagnosticError(code, message); };
const safeError = (error) => error instanceof RemoteDiagnosticError ? { code: error.code, message: error.message } : { code: 'REQUEST_FAILED', message: 'diagnostic request failed' };

export const validateDiagnosticEndpoint = (input = DEFAULT_IP_ENDPOINT) => {
  let url; try { url = new URL(input); } catch { fail('INVALID_ENDPOINT', 'diagnostic endpoint is invalid'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hostname !== 'api.ipify.org' || url.pathname !== '/' || url.search !== '?format=json') fail('INVALID_ENDPOINT', 'diagnostic endpoint is not permitted');
  return url;
};
const parseIp = (body) => {
  let parsed; try { parsed = JSON.parse(body); } catch { fail('INVALID_RESPONSE', 'diagnostic endpoint returned invalid JSON'); }
  if (!parsed || typeof parsed.ip !== 'string' || !isIP(parsed.ip)) fail('INVALID_RESPONSE', 'diagnostic endpoint returned an invalid IP address');
  return parsed.ip;
};
const boundedBody = (stream, maxBytes = MAX_BYTES) => new Promise((resolve, reject) => {
  const chunks = []; let size = 0;
  stream.on('data', (chunk) => { size += chunk.length; if (size > maxBytes) { stream.destroy(); reject(new RemoteDiagnosticError('RESPONSE_TOO_LARGE', 'diagnostic response exceeds size limit')); } else chunks.push(chunk); });
  stream.once('error', () => reject(new RemoteDiagnosticError('REQUEST_FAILED', 'diagnostic response failed'))); stream.once('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
});
export const fetchDirectPublicIp = async ({ endpoint = DEFAULT_IP_ENDPOINT, request = https.request, timeoutMs = 5_000 } = {}) => {
  const url = validateDiagnosticEndpoint(endpoint);
  return new Promise((resolve, reject) => {
    const handle = request({ protocol: 'https:', hostname: url.hostname, path: `${url.pathname}${url.search}`, method: 'GET', headers: { accept: 'application/json', 'user-agent': 'REBEL-Diagnostic/1' }, servername: url.hostname, rejectUnauthorized: true, agent: false }, async (response) => {
      try { if (response.statusCode !== 200) fail('HTTP_STATUS', 'diagnostic endpoint returned a non-success status'); resolve(parseIp(await boundedBody(response))); } catch (error) { reject(error); }
    });
    handle.setTimeout(timeoutMs, () => { handle.destroy(); reject(new RemoteDiagnosticError('TIMEOUT', 'direct diagnostic timed out')); });
    handle.once('error', (error) => reject(new RemoteDiagnosticError(error?.code === 'CERT_HAS_EXPIRED' || error?.code === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' ? 'TLS_FAILED' : 'REQUEST_FAILED', 'direct diagnostic request failed'))); handle.end();
  });
};
const connect = (socket) => new Promise((resolve, reject) => { socket.once('connect', resolve); socket.once('error', () => reject(new RemoteDiagnosticError('SOCKS_UNAVAILABLE', 'SOCKS listener is unavailable'))); });
const read = (socket, count) => new Promise((resolve, reject) => { let value = Buffer.alloc(0); const done = () => { socket.off('data', data); socket.off('error', error); socket.off('end', end); }; const data = (chunk) => { value = Buffer.concat([value, chunk]); if (value.length >= count) { done(); resolve(value); } }; const error = () => { done(); reject(new RemoteDiagnosticError('SOCKS_FAILED', 'SOCKS proxy connection failed')); }; const end = () => { done(); reject(new RemoteDiagnosticError('SOCKS_FAILED', 'SOCKS proxy closed unexpectedly')); }; socket.on('data', data); socket.once('error', error); socket.once('end', end); });
export const fetchProxiedPublicIp = async ({ socksPort, endpoint = DEFAULT_IP_ENDPOINT, timeoutMs = 5_000, socketFactory = net.connect, tlsConnect = tls.connect } = {}) => {
  const url = validateDiagnosticEndpoint(endpoint); if (!Number.isInteger(socksPort) || socksPort < 1 || socksPort > 65535) fail('INVALID_SOCKS_PORT', 'SOCKS port is invalid');
  const socket = socketFactory({ host: '127.0.0.1', port: socksPort }); const timer = setTimeout(() => socket.destroy(), timeoutMs);
  try {
    await connect(socket); socket.write(Buffer.from([5, 1, 0])); const greeting = await read(socket, 2); if (greeting[0] !== 5 || greeting[1] !== 0) fail('SOCKS_AUTH', 'SOCKS proxy rejected authentication negotiation');
    const hostname = Buffer.from(url.hostname); const request = Buffer.alloc(7 + hostname.length); request.set([5, 1, 0, 3, hostname.length], 0); hostname.copy(request, 5); request.writeUInt16BE(443, 5 + hostname.length); socket.write(request);
    const reply = await read(socket, 10); if (reply[0] !== 5 || reply[1] !== 0) fail('PROXY_CONNECT_FAILED', 'proxy could not reach diagnostic endpoint');
    const secure = tlsConnect({ socket, servername: url.hostname, rejectUnauthorized: true }); await new Promise((resolve, reject) => { secure.once('secureConnect', resolve); secure.once('error', (error) => reject(new RemoteDiagnosticError(error?.code?.includes('CERT') ? 'TLS_FAILED' : 'REQUEST_FAILED', 'proxied TLS request failed'))); });
    secure.write(`GET ${url.pathname}${url.search} HTTP/1.1\r\nHost: ${url.host}\r\nAccept: application/json\r\nConnection: close\r\n\r\n`); const body = await boundedBody(secure); const [head, payload = ''] = body.split('\r\n\r\n', 2); if (!/^HTTP\/1\.[01] 200\b/.test(head)) fail('HTTP_STATUS', 'diagnostic endpoint returned a non-success status'); return parseIp(payload);
  } finally { clearTimeout(timer); socket.destroy(); }
};
export const verifyPublicExit = async ({ socksPort, endpoint = DEFAULT_IP_ENDPOINT, timeoutMs } = {}) => {
  const [direct, proxied] = await Promise.allSettled([fetchDirectPublicIp({ endpoint, timeoutMs }), fetchProxiedPublicIp({ socksPort, endpoint, timeoutMs })]);
  const directResult = direct.status === 'fulfilled' ? { ok: true, ip: direct.value } : { ok: false, error: safeError(direct.reason) };
  const proxiedResult = proxied.status === 'fulfilled' ? { ok: true, ip: proxied.value, dnsMode: 'PROXY_SIDE_HOSTNAME' } : { ok: false, error: safeError(proxied.reason), dnsMode: 'PROXY_SIDE_HOSTNAME' };
  return { observedAt: new Date().toISOString(), direct: directResult, proxied: proxiedResult, exitAddressesDiffer: directResult.ok && proxiedResult.ok ? directResult.ip !== proxiedResult.ip : null, systemWideVpn: false };
};
