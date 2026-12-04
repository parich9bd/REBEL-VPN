import { readFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) {
  console.error('Usage: npm run validate:wg -- path/to/client.conf');
  process.exit(2);
}

const content = readFileSync(file, 'utf8');
const blocks = {};
let section;
for (const rawLine of content.split(/\r?\n/)) {
  const line = rawLine.replace(/#.*/, '').trim();
  const header = line.match(/^\[([^\]]+)]$/);
  if (header) {
    section = header[1].toLowerCase();
    blocks[section] ??= {};
    continue;
  }
  if (!line || !section) continue;
  const separator = line.indexOf('=');
  if (separator > 0) blocks[section][line.slice(0, separator).trim()] = line.slice(separator + 1).trim();
}

const fail = (message) => {
  console.error(`Invalid WireGuard configuration: ${message}`);
  process.exit(1);
};
const key = /^[A-Za-z0-9+/]{42}[AEIMQUYcgkosw048]=$/;
if (!blocks.interface || !blocks.peer) fail('requires [Interface] and [Peer] sections');
if (!key.test(blocks.interface.PrivateKey ?? '')) fail('Interface.PrivateKey is not a valid WireGuard key');
if (!key.test(blocks.peer.PublicKey ?? '')) fail('Peer.PublicKey is not a valid WireGuard key');
if (!/^\[[^\]]+\]:\d+$|^[^\s:]+:\d+$/.test(blocks.peer.Endpoint ?? '')) fail('Peer.Endpoint must be host:port');
if (!blocks.peer.AllowedIPs?.split(',').map((v) => v.trim()).includes('0.0.0.0/0')) fail('Peer.AllowedIPs must include 0.0.0.0/0 for a full tunnel');
if (!blocks.interface.DNS) fail('Interface.DNS is required to reduce DNS-leak risk');
console.log('WireGuard client configuration is structurally valid.');

