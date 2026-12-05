# Subscription verification

| Boundary | Status | Evidence |
| --- | --- | --- |
| URL preflight policy | VERIFIED | Unit coverage rejects HTTPS violations and private IPv4/IPv6 targets. |
| Base64/plain-list decoding | VERIFIED | Unit coverage checks valid, malformed and bounded input paths. |
| Preview and duplicate accounting | VERIFIED | Unit coverage checks redaction and lifecycle accounting. |
| Destination-pinned HTTPS transport | VERIFIED (controlled test doubles) | Resolver rejects mixed/private answers; fixed lookup, TLS hostname setting, `rejectUnauthorized`, no pooled agent and remote-socket comparison are unit-tested. |
| DNS rebinding defence during fetch | VERIFIED (controlled test doubles) | Connection uses the selected validated address and rejects a different remote socket. |
| Redirect, response cap and timeout | VERIFIED (controlled test doubles) | Focused tests reject redirect, oversized response and timeout conditions. |
| Real subscription refresh | BLOCKED | No authorised source, persistent credential store or controlled TLS fixture exists. |

The production transport rejects loopback/private destinations by design. Controlled tests exercise the request boundary without loosening that policy. They are not evidence of an authorised external refresh; refresh remains disabled.
