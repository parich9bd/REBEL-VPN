import { ConnectionProfileError, parseConnectionProfile } from './profiles.js';

const blocked = (host) => host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || /^(127\.|0\.|10\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/.test(host);
export const validateSubscriptionUrl = (input) => {
  let url; try { url = new URL(input); } catch { throw new ConnectionProfileError('invalid subscription URL'); }
  if (url.protocol !== 'https:' || url.username || url.password || !url.hostname || blocked(url.hostname.toLowerCase())) throw new ConnectionProfileError('subscription URL is not permitted');
  return url.toString();
};
export const parseSubscriptionContent = (content, maxBytes = 1_048_576) => {
  if (typeof content !== 'string' || Buffer.byteLength(content) > maxBytes) throw new ConnectionProfileError('subscription content is invalid or too large');
  const profiles = content.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map(parseConnectionProfile);
  const deduped = new Map(profiles.map((profile) => [`${profile.protocol}:${profile.endpoint}:${profile.port}:${profile.transport}`, profile]));
  return [...deduped.values()];
};
