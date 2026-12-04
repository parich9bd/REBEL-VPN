# Subscription verification

| Boundary | Status | Evidence |
| --- | --- | --- |
| URL preflight policy | VERIFIED | Unit coverage rejects HTTPS violations and private IPv4/IPv6 targets. |
| Base64/plain-list decoding | VERIFIED | Unit coverage checks valid, malformed and bounded input paths. |
| Preview and duplicate accounting | VERIFIED | Unit coverage checks redaction and lifecycle accounting. |
| Destination-pinned HTTPS transport | IMPLEMENTED / unit-tested | Resolver rejects mixed/private answers; fixed lookup and remote-socket comparison are implemented. |
| DNS rebinding defence during fetch | IMPLEMENTED / unit-tested | Connection uses the selected validated address; actual external TLS fixture remains unverified. |
| Real subscription refresh | BLOCKED | No authorised source, persistent credential store or controlled TLS fixture exists. |

The production transport rejects loopback/private destinations by design, so a local TLS fixture cannot demonstrate its full public-destination policy without a test-only injection boundary. That fixture is not implemented in this sprint; no TLS integration claim is made.
