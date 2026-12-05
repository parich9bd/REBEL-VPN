import { mkdtemp, rm, writeFile, chmod } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import net from 'node:net';

export class EngineRuntimeError extends Error {}
const clean = (text = '') => String(text).replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/gi, '[redacted]').replace(/(?:vless|trojan|ss):\/\/\S+/gi, '[redacted]').slice(0, 1024);
const waitForPort = (port, timeoutMs) => new Promise((resolve) => {
  const until = Date.now() + timeoutMs; const attempt = () => { const socket = net.connect({ host: '127.0.0.1', port }); socket.once('connect', () => { socket.destroy(); resolve(true); }); socket.once('error', () => { socket.destroy(); if (Date.now() >= until) resolve(false); else setTimeout(attempt, 40); }); }; attempt();
});
export class LocalEngineRuntime {
  #child; #directory; #configPath; #port; #exitPromise; #resolveExit; #lastExit;
  constructor({ executable, startupTimeoutMs = 4_000, shutdownTimeoutMs = 2_000 } = {}) { if (!executable?.startsWith('/')) throw new EngineRuntimeError('an absolute engine path is required'); this.executable = executable; this.startupTimeoutMs = startupTimeoutMs; this.shutdownTimeoutMs = shutdownTimeoutMs; }
  get status() { return this.#child && this.#child.exitCode === null ? 'RUNNING' : 'STOPPED'; }
  get lastExit() { return this.#lastExit; }
  async waitForExit() { return this.#exitPromise ?? this.#lastExit ?? { code: null, signal: null }; }
  async start(config, { port }) {
    if (this.status === 'RUNNING') throw new EngineRuntimeError('runtime is already running');
    if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new EngineRuntimeError('invalid loopback port');
    this.#lastExit = undefined; this.#directory = await mkdtemp(join(tmpdir(), 'rebel-xray-')); this.#configPath = join(this.#directory, 'config.json'); this.#port = port;
    await writeFile(this.#configPath, JSON.stringify(config), { mode: 0o600 }); await chmod(this.#configPath, 0o600);
    const child = spawn(this.executable, ['run', '-c', this.#configPath], { shell: false, cwd: this.#directory, stdio: ['ignore', 'ignore', 'pipe'], env: { PATH: process.env.PATH ?? '' } });
    this.#child = child; let stderr = ''; child.stderr.on('data', (chunk) => { stderr += chunk; });
    this.#exitPromise = new Promise((resolve) => { this.#resolveExit = resolve; });
    const finished = (result) => { if (!this.#lastExit) { this.#lastExit = result; this.#resolveExit?.(result); } };
    child.once('exit', (code, signal) => finished({ code, signal })); child.once('error', () => finished({ code: null, signal: null, error: 'ENGINE_START_FAILED' }));
    const ready = await Promise.race([waitForPort(port, this.startupTimeoutMs), this.#exitPromise.then(() => false)]);
    if (!ready) { await this.stop(); throw new EngineRuntimeError(`engine did not expose its loopback listener: ${clean(stderr)}`); }
    return { mode: 'LOCAL_PROXY', listener: `127.0.0.1:${port}`, verifiedProxy: false, verifiedSystemVpn: false };
  }
  async validate(config) {
    const directory = await mkdtemp(join(tmpdir(), 'rebel-xray-')); const path = join(directory, 'config.json');
    try { await writeFile(path, JSON.stringify(config), { mode: 0o600 }); await chmod(path, 0o600); return await new Promise((resolve) => { const child = spawn(this.executable, ['run', '-test', '-c', path], { shell: false, stdio: ['ignore', 'pipe', 'pipe'], env: { PATH: process.env.PATH ?? '' } }); let output = ''; child.stdout.on('data', (d) => { output += d; }); child.stderr.on('data', (d) => { output += d; }); child.on('error', () => resolve({ valid: false, message: 'engine could not start validation' })); child.on('close', (code) => resolve({ valid: code === 0, message: code === 0 ? 'engine-native validation passed' : clean(output) })); }); } finally { await rm(directory, { recursive: true, force: true }); }
  }
  async stop() { const child = this.#child; if (!child) return; if (child.exitCode === null) { child.kill('SIGTERM'); await Promise.race([this.waitForExit(), new Promise((resolve) => setTimeout(resolve, this.shutdownTimeoutMs))]); if (child.exitCode === null) child.kill('SIGKILL'); } this.#child = undefined; if (this.#directory) await rm(this.#directory, { recursive: true, force: true }); this.#directory = undefined; }
}
