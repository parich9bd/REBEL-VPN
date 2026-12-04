import { open, readFile, stat } from 'node:fs/promises';
import { buildClientConfig } from '../src/core/wireguard.js';

const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, value, index, values) => value.startsWith('--') ? [...pairs, [value.slice(2), values[index + 1]]] : pairs, []));
if (!args['private-key-file'] || !args.metadata || !args.output) throw new Error('Usage: --private-key-file FILE --metadata FILE --output FILE');
const privateStat = await stat(args['private-key-file']);
if ((privateStat.mode & 0o077) !== 0) throw new Error('Private key file must not be group/world-readable.');
const privateKey = (await readFile(args['private-key-file'], 'utf8')).trim();
const metadata = JSON.parse(await readFile(args.metadata, 'utf8'));
const config = buildClientConfig({ privateKey, ...metadata });
const handle = await open(args.output, 'wx', 0o600);
try { await handle.writeFile(config, 'utf8'); } finally { await handle.close(); }
console.log(`Wrote client configuration with mode 0600: ${args.output}`);
