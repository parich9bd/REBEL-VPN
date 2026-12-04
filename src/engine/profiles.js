import { parseEndpoint } from '../core/wireguard.js';

export class ConnectionProfileError extends Error {}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const HOST = /^(?=.{1,253}$)(?!-)[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;
const transportValues = new Set(['tcp', 'ws', 'grpc']);
const securityValues = new Set(['none', 'tls', 'reality']);

const fail = (message) => { throw new ConnectionProfileError(message); };
const string = (value, label, max = 255) => {
  if (typeof value !== 'string' || !value || value.length > max) fail(`invalid ${label}`);
  return value;
};
const host = (value) => {
  if (!HOST.test(value) && !/^\d{1,3}(?:\.\d{1,3}){3}$/.test(value) && !value.includes(':')) fail('invalid host');
  return value;
};

export const parseVlessUri = (input) => {
  let url;
  try { url = new URL(string(input, 'VLESS URI', 4096)); } catch { fail('invalid VLESS URI'); }
  if (url.protocol !== 'vless:' || !UUID.test(url.username) || url.password || !url.hostname || !url.port) fail('invalid VLESS authority');
  const port = Number(url.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535) fail('invalid VLESS port');
  const allowed = new Set(['type', 'security', 'sni', 'fp', 'pbk', 'sid', 'flow', 'path', 'host', 'serviceName']);
  for (const key of url.searchParams.keys()) if (!allowed.has(key)) fail(`unsupported VLESS parameter: ${key}`);
  const security = url.searchParams.get('security') || 'none';
  const transport = url.searchParams.get('type') || 'tcp';
  if (!securityValues.has(security) || !transportValues.has(transport)) fail('unsupported VLESS transport or security');
  if (security === 'reality' && !url.searchParams.get('pbk')) fail('REALITY requires a public key');
  if (transport === 'ws' && !url.searchParams.get('path')) fail('WebSocket requires a path');
  return {
    protocol: 'VLESS', engine: 'SING_BOX', endpoint: host(url.hostname), port, transport, security,
    serverName: url.searchParams.get('sni') || null, fingerprint: url.searchParams.get('fp') || null,
    metadata: { flow: url.searchParams.get('flow') || null, path: url.searchParams.get('path') || null, host: url.searchParams.get('host') || null, serviceName: url.searchParams.get('serviceName') || null },
    secret: { uuid: url.username, realityPublicKey: url.searchParams.get('pbk') || null, realityShortId: url.searchParams.get('sid') || null },
  };
};

export const parseWireGuardProfile = (input) => {
  const sections = Object.fromEntries([...String(input).matchAll(/^\s*\[([^\]]+)]\s*\n([\s\S]*?)(?=^\s*\[|$)/gm)].map(([, name, body]) => [name.toLowerCase(), Object.fromEntries([...body.matchAll(/^\s*([^#;=\s]+)\s*=\s*(.+?)\s*$/gm)].map(([, key, value]) => [key.toLowerCase(), value]))]));
  const iface = sections.interface; const peer = sections.peer;
  if (!iface || !peer || !iface.privatekey || !peer.publickey || !peer.endpoint || !iface.address) fail('incomplete WireGuard profile');
  const endpoint = parseEndpoint(peer.endpoint);
  const address = iface.address.split(',')[0].trim();
  if (!/^\d{1,3}(?:\.\d{1,3}){3}\/\d{1,2}$/.test(address)) fail('invalid WireGuard address');
  return { protocol: 'WIREGUARD', engine: 'SYSTEM_WIREGUARD', endpoint: endpoint.host, port: endpoint.port, transport: 'udp', security: 'wireguard', serverName: null, metadata: { address, allowedIps: peer.allowedips || '0.0.0.0/0' }, secret: { privateKey: iface.privatekey, publicKey: peer.publickey, presharedKey: peer.presharedkey || null } };
};

export const parseConnectionProfile = (input) => {
  const source = string(input, 'profile', 32_768).trim();
  if (/^vless:\/\//i.test(source)) return parseVlessUri(source);
  if (/^\s*\[Interface]/mi.test(source)) return parseWireGuardProfile(source);
  fail('unsupported profile format');
};

export const redactProfile = (profile) => ({ ...profile, secret: Object.fromEntries(Object.keys(profile.secret).map((key) => [key, '[redacted]'])) });

export const compileSingBoxVlessOutbound = (profile) => {
  if (profile.protocol !== 'VLESS' || profile.engine !== 'SING_BOX') fail('profile is not a sing-box VLESS profile');
  const tls = profile.security === 'none' ? undefined : { enabled: true, server_name: profile.serverName || profile.endpoint, utls: profile.fingerprint ? { enabled: true, fingerprint: profile.fingerprint } : undefined, reality: profile.security === 'reality' ? { enabled: true, public_key: profile.secret.realityPublicKey, short_id: profile.secret.realityShortId || undefined } : undefined };
  return { type: 'vless', tag: 'rebel-profile', server: profile.endpoint, server_port: profile.port, uuid: profile.secret.uuid, flow: profile.metadata.flow || undefined, tls, transport: profile.transport === 'tcp' ? undefined : profile.transport === 'ws' ? { type: 'ws', path: profile.metadata.path, headers: profile.metadata.host ? { Host: profile.metadata.host } : undefined } : { type: 'grpc', service_name: profile.metadata.serviceName } };
};
