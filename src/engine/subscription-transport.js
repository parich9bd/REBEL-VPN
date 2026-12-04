import https from 'node:https';
import { lookup } from 'node:dns/promises';
import { ConnectionProfileError } from './profiles.js';
import { isPublicSubscriptionAddress, validateSubscriptionUrl } from './subscriptions.js';

const MAX_BYTES = 1_048_576;
export const resolvePublicDestination = async (hostname, resolver = lookup) => {
  const results = await resolver(hostname, { all: true, verbatim: true });
  if (!Array.isArray(results) || results.length === 0 || results.some(({ address }) => !isPublicSubscriptionAddress(address))) throw new ConnectionProfileError('subscription destination is not permitted');
  return results[0].address;
};
const sanitise = (message) => String(message).replace(/https:\/\/[^\s]+/g, '[redacted]').slice(0, 512);
export const fetchPinnedSubscription = async (input, { resolver = lookup, request = https.request, timeoutMs = 8_000, maxBytes = MAX_BYTES, signal } = {}) => {
  const url = new URL(validateSubscriptionUrl(input)); const pinnedAddress = await resolvePublicDestination(url.hostname, resolver);
  if (signal?.aborted) throw new ConnectionProfileError('subscription request cancelled');
  return new Promise((resolve, reject) => {
    let settled = false; const fail = (cause) => { if (!settled) { settled = true; reject(cause instanceof ConnectionProfileError ? cause : new ConnectionProfileError(sanitise(cause?.message ?? 'subscription request failed'))); } };
    const options = { protocol: 'https:', hostname: url.hostname, port: url.port || 443, path: `${url.pathname}${url.search}`, method: 'GET', headers: { accept: 'text/plain, application/json;q=0.8', 'accept-encoding': 'identity', 'user-agent': 'REBEL-Subscription/1' }, servername: url.hostname, rejectUnauthorized: true, agent: false, lookup: (_host, _options, callback) => callback(null, pinnedAddress, pinnedAddress.includes(':') ? 6 : 4) };
    const requestHandle = request(options, (response) => {
      const remote = response.socket?.remoteAddress; if (remote !== pinnedAddress) { response.resume(); return fail(new ConnectionProfileError('subscription destination changed during connection')); }
      if (response.statusCode >= 300 && response.statusCode < 400) { response.resume(); return fail(new ConnectionProfileError('subscription redirects require explicit re-authorisation')); }
      if (response.statusCode !== 200) { response.resume(); return fail(new ConnectionProfileError('subscription request failed')); }
      const chunks = []; let size = 0; response.on('data', (chunk) => { size += chunk.length; if (size > maxBytes) { requestHandle.destroy(); fail(new ConnectionProfileError('subscription response exceeds size limit')); } else chunks.push(chunk); }); response.once('error', fail); response.once('end', () => { if (!settled) { settled = true; resolve(Buffer.concat(chunks).toString('utf8')); } });
    });
    requestHandle.setTimeout(timeoutMs, () => { requestHandle.destroy(); fail(new ConnectionProfileError('subscription request timed out')); }); requestHandle.once('error', fail); if (signal) signal.addEventListener('abort', () => { requestHandle.destroy(); fail(new ConnectionProfileError('subscription request cancelled')); }, { once: true }); requestHandle.end();
  });
};
