import { access, stat } from 'node:fs/promises';
import { constants } from 'node:fs';
import { spawnSync } from 'node:child_process';

const checks = [];
const command = (name) => spawnSync('sh', ['-c', `command -v ${name}`], { encoding: 'utf8' }).status === 0;
const add = (label, state, detail) => checks.push({ label, state, detail });
add('Node.js', process.versions.node.startsWith('24.') ? 'READY' : 'WARN', process.versions.node);
add('Management database path', process.env.REBEL_DATABASE_PATH ? 'READY' : 'WARN', process.env.REBEL_DATABASE_PATH ?? 'defaults to ./data/rebel.sqlite');
add('WireGuard CLI', command('wg') ? 'READY' : 'BLOCKED', command('wg') ? 'installed' : 'not installed on this Mac');
add('OpenSSH client', command('ssh') ? 'READY' : 'BLOCKED', command('ssh') ? 'installed' : 'missing');
const sshEnabled = process.env.REBEL_INFRA_MODE === 'ssh';
if (!sshEnabled) add('Remote infrastructure', 'UNCONFIGURED', 'REBEL_INFRA_MODE is not ssh');
else {
  const identity = process.env.REBEL_SSH_IDENTITY_FILE; const knownHosts = process.env.REBEL_SSH_KNOWN_HOSTS_FILE;
  try { await access(identity, constants.R_OK); const mode = (await stat(identity)).mode & 0o777; add('SSH identity permissions', (mode & 0o077) === 0 ? 'READY' : 'BLOCKED', identity); } catch { add('SSH identity permissions', 'BLOCKED', 'identity file unavailable'); }
  try { await access(knownHosts, constants.R_OK); add('Known hosts', 'READY', knownHosts); } catch { add('Known hosts', 'BLOCKED', 'known_hosts file unavailable'); }
}
for (const item of checks) console.log(`${item.state.padEnd(12)} ${item.label}: ${item.detail}`);
const blocked = checks.some((item) => item.state === 'BLOCKED');
console.log(blocked ? 'VPN verification is not ready; application readiness is separate.' : 'Prerequisites checked. A real tunnel still requires evidence.');
process.exitCode = blocked ? 1 : 0;
