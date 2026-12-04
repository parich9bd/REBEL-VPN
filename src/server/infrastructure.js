export class InfrastructureUnavailableError extends Error {}
export class UnavailableWireGuardAdapter {
  async provisionPeer() { throw new InfrastructureUnavailableError('WireGuard infrastructure is not configured'); }
  async revokePeer() { throw new InfrastructureUnavailableError('WireGuard infrastructure is not configured'); }
  async inspectServer() { return { state: 'UNAVAILABLE', checkedAt: new Date().toISOString(), error: 'WireGuard infrastructure is not configured' }; }
  async peerStatistics() { return { state: 'UNAVAILABLE', measuredAt: new Date().toISOString() }; }
}
// Test-only adapter. The application refuses it outside test mode.
export class ControlledTestAdapter {
  constructor({ failProvision = false, failRevocation = false } = {}) { this.failProvision = failProvision; this.failRevocation = failRevocation; }
  async provisionPeer() { if (this.failProvision) throw new Error('controlled provisioning failure'); }
  async revokePeer() { if (this.failRevocation) throw new Error('controlled revocation failure'); }
  async inspectServer() { return { state: 'TEST_ONLY', checkedAt: new Date().toISOString() }; }
  async peerStatistics() { return { state: 'TEST_ONLY', measuredAt: new Date().toISOString() }; }
}
