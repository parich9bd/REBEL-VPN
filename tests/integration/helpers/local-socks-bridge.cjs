#!/usr/bin/env node
'use strict';

const fs = require('fs');
const net = require('net');

const [originPortRaw, portFile] = process.argv.slice(2);
const originPort = Number(originPortRaw);

if (!Number.isInteger(originPort) || originPort < 1 || originPort > 65535 || !portFile) {
  throw new Error('usage: local-socks-bridge.cjs <origin-port> <port-file>');
}

const reply = Buffer.from([5, 0, 0, 1, 0, 0, 0, 0, 0, 0]);

const bridge = net.createServer((client) => {
  const id = Math.random().toString(36).slice(2, 10);
  const trace = (event, extra = '') => console.error(`bridge:${id} ${event} ${extra}`.trim());
  let buffer = Buffer.alloc(0);
  let stage = 'greeting';
  let origin;

  for (const event of ['end', 'close', 'error', 'timeout']) {
    client.on(event, (error) => trace(`client-${event}`, error?.code ?? `read=${client.bytesRead} written=${client.bytesWritten}`));
  }

  client.on('data', (chunk) => {
    if (stage === 'streaming') return;
    buffer = Buffer.concat([buffer, chunk]);

    if (stage === 'greeting') {
      if (buffer.length < 2) return;
      const methodsLength = buffer[1];
      if (buffer.length < methodsLength + 2) return;
      if (buffer[0] !== 5 || !buffer.subarray(2, methodsLength + 2).includes(0)) return client.destroy();
      buffer = buffer.subarray(methodsLength + 2);
      client.write(Buffer.from([5, 0]));
      stage = 'request';
    }

    if (stage !== 'request' || buffer.length < 5 || buffer[3] !== 3) return;
    const requestEnd = 5 + buffer[4] + 2;
    if (buffer.length < requestEnd) return;
    const host = buffer.subarray(5, 5 + buffer[4]).toString('utf8');
    const port = buffer.readUInt16BE(requestEnd - 2);
    if (buffer[1] !== 1 || host !== 'example.test' || port !== 80) return client.destroy();

    const trailing = buffer.subarray(requestEnd);
    stage = 'streaming';
    trace('allowed-request');
    origin = net.connect(originPort, '127.0.0.1', () => {
      trace('origin-connected');
      client.pipe(origin);
      origin.pipe(client);
      if (trailing.length) origin.write(trailing);
      client.write(reply);
    });
    for (const event of ['end', 'close', 'error', 'timeout']) {
      origin.on(event, (error) => trace(`origin-${event}`, error?.code ?? `read=${origin.bytesRead} written=${origin.bytesWritten}`));
    }
    origin.on('error', (error) => {
      trace('origin-error', error.code ?? 'UNKNOWN');
      client.destroy();
    });
  });
});

bridge.listen(0, '127.0.0.1', () => fs.writeFileSync(portFile, String(bridge.address().port)));
