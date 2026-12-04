import { spawn } from 'node:child_process';
const keyPattern = /^[A-Za-z0-9+/]{42}[AEIMQUYcgkosw048]=$/;
const portPattern = /^(?:[1-9][0-9]{0,3}|[1-5][0-9]{4}|6[0-4][0-9]{3}|65[0-4][0-9]{2}|655[0-2][0-9]|6553[0-5])$/;
const ipv4 = /^(?:25[0-5]|2[0-4][0-9]|1?[0-9]{1,2})(?:\.(?:25[0-5]|2[0-4][0-9]|1?[0-9]{1,2})){3}$/;

export class WireGuardValidationError extends Error {}

const assert = (condition, message) => {
  if (!condition) throw new WireGuardValidationError(message);
};

export const assertWireGuardKey = (key, name = 'key') => {
  assert(typeof key === 'string' && keyPattern.test(key), `${name} must be a WireGuard base64 key`);
  return key;
};

export const parseEndpoint = (endpoint) => {
  assert(typeof endpoint === 'string' && endpoint.length <= 255, 'endpoint must be a short string');
  const match = endpoint.match(/^(?:\[([0-9a-fA-F:]+)]|([a-zA-Z0-9.-]+)):([0-9]+)$/);
  assert(match && portPattern.test(match[3]), 'endpoint must be a valid host:port or [IPv6]:port');
  const host = match[1] ?? match[2];
  assert(host !== 'localhost' && !host.endsWith('.local'), 'endpoint must not be localhost or mDNS');
  return { host, port: Number(match[3]) };
};

export const parseTunnelNetwork = (cidr) => {
  assert(typeof cidr === 'string', 'tunnel network must be a CIDR string');
  const match = cidr.match(/^((?:\d{1,3}\.){3}\d{1,3})\/(24)$/);
  assert(match && ipv4.test(match[1]), 'tunnel network must be an IPv4 /24 CIDR');
  const octets = match[1].split('.').map(Number);
  assert(octets[0] === 10 && octets[3] === 0, 'tunnel network must be an aligned RFC1918 10/8 /24');
  return { cidr, octets, prefix: 24 };
};

export const allocatePeerAddress = (network, occupiedAddresses) => {
  const { octets } = parseTunnelNetwork(network);
  const occupied = new Set(occupiedAddresses);
  for (let host = 2; host < 255; host += 1) {
    const address = `${octets[0]}.${octets[1]}.${octets[2]}.${host}`;
    if (!occupied.has(address)) return `${address}/32`;
  }
  throw new WireGuardValidationError('tunnel network has no free peer addresses');
};

const runWireGuard = (args, input = '') => new Promise((resolve, reject) => {
  const child = spawn('wg', args, { stdio: ['pipe', 'pipe', 'pipe'], timeout: 5_000 });
  let stdout = ''; let stderr = '';
  child.stdout.on('data', (chunk) => { stdout += chunk; });
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  child.once('error', reject);
  child.once('close', (code, signal) => {
    if (code === 0) resolve({ stdout });
    else reject(new Error(`wg ${args[0]} failed (${signal ?? code}): ${redactSecrets(stderr).slice(0, 200)}`));
  });
  child.stdin.end(input);
});

export const generateKeyPair = async ({ execute = runWireGuard } = {}) => {
  const { stdout: privateOutput } = await execute(['genkey']);
  const privateKey = privateOutput.trim();
  assertWireGuardKey(privateKey, 'generated private key');
  const { stdout: publicOutput } = await execute(['pubkey'], `${privateKey}\n`);
  const publicKey = publicOutput.trim();
  assertWireGuardKey(publicKey, 'generated public key');
  return { privateKey, publicKey };
};

export const buildClientConfig = ({ privateKey, address, serverPublicKey, endpoint, dns = '1.1.1.1', persistentKeepalive = 25 }) => {
  assertWireGuardKey(privateKey, 'client private key');
  assertWireGuardKey(serverPublicKey, 'server public key');
  assert(typeof address === 'string' && /^10\.(?:\d{1,3}\.){2}\d{1,3}\/32$/.test(address), 'client address must be an RFC1918 IPv4 /32');
  assert(typeof dns === 'string' && ipv4.test(dns), 'DNS must be an IPv4 address');
  assert(Number.isInteger(persistentKeepalive) && persistentKeepalive >= 0 && persistentKeepalive <= 65535, 'persistent keepalive is invalid');
  parseEndpoint(endpoint);
  return `[Interface]\nPrivateKey = ${privateKey}\nAddress = ${address}\nDNS = ${dns}\n\n[Peer]\nPublicKey = ${serverPublicKey}\nEndpoint = ${endpoint}\nAllowedIPs = 0.0.0.0/0\nPersistentKeepalive = ${persistentKeepalive}\n`;
};

export class PeerRegistry {
  #network;
  #peers = new Map();

  constructor({ network = '10.8.0.0/24' } = {}) {
    this.#network = parseTunnelNetwork(network).cidr;
  }

  register({ publicKey, label }) {
    assertWireGuardKey(publicKey, 'peer public key');
    assert(typeof label === 'string' && /^[\p{L}\p{N} ._-]{1,64}$/u.test(label), 'peer label contains unsupported characters');
    assert(!this.#peers.has(publicKey), 'peer public key is already registered');
    const address = allocatePeerAddress(this.#network, [...this.#peers.values()].map((peer) => peer.address.split('/')[0]));
    const peer = { publicKey, label, address, createdAt: new Date().toISOString(), revokedAt: null };
    this.#peers.set(publicKey, peer);
    return { ...peer };
  }

  revoke(publicKey) {
    const peer = this.#peers.get(publicKey);
    assert(peer, 'peer is not registered');
    assert(!peer.revokedAt, 'peer is already revoked');
    peer.revokedAt = new Date().toISOString();
    return { ...peer };
  }

  list() { return [...this.#peers.values()].map((peer) => ({ ...peer })); }
}

export const redactSecrets = (value) => String(value)
  .replace(/(PrivateKey\s*=\s*)[^\s\r\n]+/gi, '$1[REDACTED]')
  .replace(/\b[A-Za-z0-9+/]{42}[AEIMQUYcgkosw048]=\b/g, '[REDACTED_KEY]');

export const parseWireGuardDump = (dump) => {
  const lines = String(dump).trim().split(/\r?\n/).filter(Boolean);
  assert(lines.length > 0, 'wg dump output is empty');
  const [privateKey, publicKey, listenPort] = lines.shift().split('\t');
  assertWireGuardKey(publicKey, 'interface public key');
  assert(portPattern.test(listenPort), 'interface listen port is invalid');
  const peers = lines.map((line) => {
    const [peerPublicKey, presharedKey, endpoint, allowedIps, handshakeEpoch, receivedBytes, transmittedBytes] = line.split('\t');
    assertWireGuardKey(peerPublicKey, 'peer public key');
    assert(presharedKey === '(none)' || keyPattern.test(presharedKey), 'peer preshared key is invalid');
    return { publicKey: peerPublicKey, endpoint, allowedIps, latestHandshakeAt: Number(handshakeEpoch) ? new Date(Number(handshakeEpoch) * 1000).toISOString() : null, receivedBytes: Number(receivedBytes), transmittedBytes: Number(transmittedBytes) };
  });
  return { publicKey, listenPort: Number(listenPort), peers, privateKeyPresent: privateKey !== '(none)' };
};
