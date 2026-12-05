import { ConnectionProfileError } from './profiles.js';

const fail = (message) => { throw new ConnectionProfileError(message); };
export const compileXrayVless = (profile, { socksPort, trustedCertificateFile } = {}) => {
  if (profile.protocol !== 'VLESS') fail('Xray compiler accepts VLESS profiles only');
  if (!Number.isInteger(socksPort) || socksPort < 1024 || socksPort > 65535) fail('invalid local SOCKS port');
  if (profile.security === 'none') fail('public VLESS profile requires TLS or REALITY');
  const streamSettings = { network: profile.transport, security: profile.security };
  if (profile.security === 'reality') streamSettings.realitySettings = { show: false, serverName: profile.serverName || profile.endpoint, fingerprint: profile.fingerprint || 'chrome', publicKey: profile.secret.realityPublicKey, shortId: profile.secret.realityShortId || '', spiderX: '/' };
  else streamSettings.tlsSettings = { serverName: profile.serverName || profile.endpoint, allowInsecure: false, fingerprint: profile.fingerprint || undefined, certificates: trustedCertificateFile ? [{ usage: 'verify', certificateFile: trustedCertificateFile }] : undefined };
  if (profile.transport === 'ws') streamSettings.wsSettings = { path: profile.metadata.path, headers: profile.metadata.host ? { Host: profile.metadata.host } : undefined };
  if (profile.transport === 'grpc') streamSettings.grpcSettings = { serviceName: profile.metadata.serviceName || '' };
  return { log: { loglevel: 'warning' }, inbounds: [{ tag: 'rebel-socks', listen: '127.0.0.1', port: socksPort, protocol: 'socks', settings: { auth: 'noauth', udp: false } }], outbounds: [{ tag: 'rebel-proxy', protocol: 'vless', settings: { vnext: [{ address: profile.endpoint, port: profile.port, users: [{ id: profile.secret.uuid, encryption: 'none', flow: profile.metadata.flow || undefined }] }] }, streamSettings }, { tag: 'direct', protocol: 'freedom' }], routing: { rules: [{ type: 'field', inboundTag: ['rebel-socks'], outboundTag: 'rebel-proxy' }] } };
};
