export const ConnectionState = Object.freeze({ UNCONFIGURED: 'UNCONFIGURED', UNAVAILABLE: 'UNAVAILABLE', DISCONNECTED: 'DISCONNECTED', VALIDATING: 'VALIDATING', CONNECTING: 'CONNECTING', CONNECTED: 'CONNECTED', DISCONNECTING: 'DISCONNECTING', FAILED: 'FAILED' });

export const nextConnectionState = (current, event) => {
  const transition = { UNCONFIGURED: { configure: 'DISCONNECTED' }, UNAVAILABLE: { engineReady: 'DISCONNECTED' }, DISCONNECTED: { validate: 'VALIDATING', unavailable: 'UNAVAILABLE' }, VALIDATING: { valid: 'CONNECTING', invalid: 'FAILED' }, CONNECTING: { evidence: 'CONNECTED', fail: 'FAILED', disconnect: 'DISCONNECTING' }, CONNECTED: { disconnect: 'DISCONNECTING', fail: 'FAILED' }, DISCONNECTING: { stopped: 'DISCONNECTED', fail: 'FAILED' }, FAILED: { reset: 'DISCONNECTED', unavailable: 'UNAVAILABLE' } };
  const next = transition[current]?.[event];
  if (!next) throw new Error(`invalid connection transition: ${current} -> ${event}`);
  return next;
};

export const isConnectionEvidence = (evidence) => Boolean(evidence && ['WIREGUARD_HANDSHAKE', 'ENGINE_CONNECTION', 'TUNNEL_INTERFACE', 'ROUTE_AND_DNS'].includes(evidence.kind) && typeof evidence.observedAt === 'string');
