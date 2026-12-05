#!/usr/bin/env node
import process from 'node:process';
import { stat } from 'node:fs/promises';
import { startProxySession, verifyHttpThroughSocks } from '../src/engine/proxy-session.js';
import { verifyPublicExit } from '../src/engine/remote-diagnostics.js';

const usage = 'Usage: rebel-proxy run --xray /absolute/path --socks-port 1080 [--verify-url http://host/path] [--ca-file /absolute/path] < profile-uri-on-stdin\n       rebel-proxy validate < profile-uri-on-stdin\n       rebel-proxy diagnose --socks-port 1080 [--endpoint https://api.ipify.org?format=json]';
const fail = (message) => { process.stderr.write(`rebel-proxy: ${message}\n`); process.exitCode = 1; };
const readProfile = async () => {
  if (process.stdin.isTTY) throw new Error('profile input must be piped on standard input');
  const chunks = []; let size = 0;
  for await (const chunk of process.stdin) { size += chunk.length; if (size > 32_768) throw new Error('profile input is too large'); chunks.push(chunk); }
  if (!size) throw new Error('profile input is required'); return Buffer.concat(chunks).toString('utf8');
};
const option = (args, name) => { const index = args.indexOf(name); if (index < 0 || !args[index + 1] || args[index + 1].startsWith('--')) throw new Error(`missing ${name}`); return args[index + 1]; };

try {
  const [command, ...args] = process.argv.slice(2);
  if (!command || command === '--help' || command === '-h') { process.stdout.write(`${usage}\n`); }
  else if (command === 'validate') { if (args.length) throw new Error(usage); const { prepareProxyProfile } = await import('../src/engine/proxy-session.js'); const { redactProfile } = await import('../src/engine/profiles.js'); const profile = prepareProxyProfile(await readProfile(), 1080).profile; process.stdout.write(`${JSON.stringify({ valid: true, profile: redactProfile(profile) }, null, 2)}\n`); }
  else if (command === 'diagnose') { const socksPort = Number(option(args, '--socks-port')); const endpoint = args.includes('--endpoint') ? option(args, '--endpoint') : undefined; const permitted = new Set(['--socks-port', String(socksPort), ...(endpoint ? ['--endpoint', endpoint] : [])]); if (!Number.isInteger(socksPort) || args.some((arg) => !permitted.has(arg))) throw new Error(usage); process.stdout.write(`${JSON.stringify(await verifyPublicExit({ socksPort, endpoint }))}\n`); }
  else if (command === 'run') {
    const executable = option(args, '--xray'); if (!executable.startsWith('/')) throw new Error('--xray must be an absolute path');
    const socksPort = Number(option(args, '--socks-port')); if (!Number.isInteger(socksPort) || socksPort < 1024 || socksPort > 65535) throw new Error('--socks-port must be between 1024 and 65535');
    const verifyUrl = args.includes('--verify-url') ? option(args, '--verify-url') : null;
    const trustedCertificateFile = args.includes('--ca-file') ? option(args, '--ca-file') : null;
    if (trustedCertificateFile && (!trustedCertificateFile.startsWith('/') || !(await stat(trustedCertificateFile)).isFile())) throw new Error('--ca-file must name an absolute regular file');
    const permitted = new Set(['--xray', executable, '--socks-port', String(socksPort), ...(verifyUrl ? ['--verify-url', verifyUrl] : []), ...(trustedCertificateFile ? ['--ca-file', trustedCertificateFile] : [])]); if (args.some((arg) => !permitted.has(arg))) throw new Error(usage);
    const session = await startProxySession({ executable, profileInput: await readProfile(), socksPort, trustedCertificateFile });
    process.stdout.write(`${JSON.stringify({ status: 'RUNNING', listener: session.state.listener, profile: session.profile })}\n`);
    if (verifyUrl) process.stdout.write(`${JSON.stringify({ verification: await verifyHttpThroughSocks({ port: socksPort, url: verifyUrl }) })}\n`);
    let stopping = false; const stop = async () => { stopping = true; await session.runtime.stop(); process.stdout.write('{"status":"STOPPED"}\n'); };
    process.once('SIGINT', () => { stop().finally(() => process.exit(0)); }); process.once('SIGTERM', () => { stop().finally(() => process.exit(0)); });
    const exit = await session.runtime.waitForExit(); if (!stopping) { await session.runtime.stop(); throw new Error(`engine terminated unexpectedly (${exit.error || exit.signal || exit.code || 'unknown'})`); }
  } else throw new Error(usage);
} catch (error) { fail(error instanceof Error ? error.message : 'unexpected failure'); }
