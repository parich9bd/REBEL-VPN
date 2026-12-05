import net from 'node:net';
import { ConnectionProfileError, parseConnectionProfile, redactProfile } from './profiles.js';
import { compileXrayVless } from './xray.js';
import { LocalEngineRuntime, EngineRuntimeError } from './runtime.js';

export class ProxySessionError extends Error {}

const fail = (message) => { throw new ProxySessionError(message); };

export const prepareProxyProfile = (input, socksPort, trustedCertificateFile) => {
  let profile;
  try { profile = parseConnectionProfile(input); } catch (error) { throw new ProxySessionError(error instanceof ConnectionProfileError ? error.message : 'profile validation failed'); }
  if (profile.protocol !== 'VLESS') fail('only VLESS profiles are supported by the local proxy');
  return { profile, config: compileXrayVless(profile, { socksPort, trustedCertificateFile }) };
};

const readExactly = (socket, size) => new Promise((resolve, reject) => {
  let value = Buffer.alloc(0);
  const finish = () => { socket.off('data', onData); socket.off('error', onError); socket.off('end', onEnd); };
  const onData = (chunk) => { value = Buffer.concat([value, chunk]); if (value.length >= size) { finish(); resolve(value); } };
  const onError = () => { finish(); reject(new ProxySessionError('SOCKS proxy connection failed')); };
  const onEnd = () => { finish(); reject(new ProxySessionError('SOCKS proxy closed unexpectedly')); };
  socket.on('data', onData); socket.once('error', onError); socket.once('end', onEnd);
});

// This deliberately supports HTTP only: it is an explicit proxy-path check, not a general client.
export const verifyHttpThroughSocks = async ({ host = '127.0.0.1', port, url, timeoutMs = 5_000 }) => {
  let target;
  try { target = new URL(url); } catch { fail('verification URL is invalid'); }
  if (target.protocol !== 'http:' || target.username || target.password || target.port && target.port !== '80') fail('verification accepts only an http URL on port 80');
  if (!Number.isInteger(port) || port < 1 || port > 65535) fail('invalid SOCKS port');
  if (Buffer.byteLength(target.hostname) > 253) fail('verification host is too long');
  const socket = net.connect({ host, port });
  const timeout = setTimeout(() => socket.destroy(new ProxySessionError('proxy verification timed out')), timeoutMs);
  try {
    await new Promise((resolve, reject) => { socket.once('connect', resolve); socket.once('error', () => reject(new ProxySessionError('SOCKS proxy is unavailable'))); });
    socket.write(Buffer.from([5, 1, 0]));
    const greeting = await readExactly(socket, 2);
    if (greeting[0] !== 5 || greeting[1] !== 0) fail('SOCKS proxy rejected no-authentication negotiation');
    const name = Buffer.from(target.hostname); const request = Buffer.alloc(7 + name.length);
    request.set([5, 1, 0, 3, name.length], 0); name.copy(request, 5); request.writeUInt16BE(80, 5 + name.length); socket.write(request);
    const reply = await readExactly(socket, 10);
    if (reply[0] !== 5 || reply[1] !== 0) fail('SOCKS proxy could not reach verification origin');
    socket.write(`GET ${target.pathname || '/'}${target.search} HTTP/1.1\r\nHost: ${target.host}\r\nConnection: close\r\n\r\n`);
    const chunks = []; await new Promise((resolve, reject) => { socket.on('data', (chunk) => chunks.push(chunk)); socket.once('end', resolve); socket.once('error', () => reject(new ProxySessionError('proxy verification request failed'))); });
    const response = Buffer.concat(chunks).toString('utf8'); const status = /^HTTP\/1\.[01]\s+(\d{3})\b/.exec(response)?.[1];
    if (!status || Number(status) < 200 || Number(status) >= 300) fail('verification origin returned a non-success response');
    return { status: Number(status), bytes: Buffer.byteLength(response) };
  } finally { clearTimeout(timeout); socket.destroy(); }
};

export const startProxySession = async ({ executable, profileInput, socksPort, trustedCertificateFile }) => {
  const prepared = prepareProxyProfile(profileInput, socksPort, trustedCertificateFile); const runtime = new LocalEngineRuntime({ executable });
  const validation = await runtime.validate(prepared.config);
  if (!validation.valid) throw new EngineRuntimeError('engine-native profile validation failed');
  const state = await runtime.start(prepared.config, { port: socksPort });
  return { runtime, state, profile: redactProfile(prepared.profile) };
};
