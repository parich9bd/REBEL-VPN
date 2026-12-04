import { access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { spawn } from 'node:child_process';

export const EngineStatus = Object.freeze({ NOT_INSTALLED: 'NOT_INSTALLED', AVAILABLE: 'AVAILABLE', INCOMPATIBLE: 'INCOMPATIBLE', BLOCKED: 'BLOCKED', UNAVAILABLE: 'UNAVAILABLE' });

const run = (executable, args, timeoutMs = 5_000) => new Promise((resolve) => {
  const child = spawn(executable, args, { shell: false, stdio: ['ignore', 'pipe', 'pipe'], env: { PATH: process.env.PATH ?? '' } });
  let output = ''; let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; child.kill('SIGTERM'); }, timeoutMs);
  child.stdout.on('data', (chunk) => { output += chunk; }); child.stderr.on('data', (chunk) => { output += chunk; });
  child.on('error', () => resolve({ ok: false, output: '', timedOut: false }));
  child.on('close', (code) => { clearTimeout(timer); resolve({ ok: code === 0 && !timedOut, output: output.slice(0, 4096), timedOut }); });
});

export const inspectXray = async (executable) => {
  if (!executable || !executable.startsWith('/')) return { id: 'XRAY', status: EngineStatus.NOT_INSTALLED, reason: 'an absolute executable path is required', protocols: [], capabilities: {} };
  try { await access(executable, constants.X_OK); } catch { return { id: 'XRAY', status: EngineStatus.NOT_INSTALLED, reason: 'executable is unavailable', protocols: [], capabilities: {} }; }
  const version = await run(executable, ['version']);
  if (!version.ok || !/Xray\s+/i.test(version.output)) return { id: 'XRAY', status: EngineStatus.INCOMPATIBLE, reason: 'executable did not identify as Xray', protocols: [], capabilities: {} };
  const match = version.output.match(/Xray\s+([\w.-]+)/i);
  return { id: 'XRAY', status: EngineStatus.AVAILABLE, executable, version: match?.[1] ?? 'unknown', protocols: ['VLESS'], capabilities: { import: ['VLESS'], compile: ['VLESS'], nativeValidation: true, runtime: true, proxyMode: true, systemTunnel: false, verifiedConnectivity: false }, licence: 'MPL-2.0' };
};
