# Subscription verification

| Boundary | Status | Evidence |
| --- | --- | --- |
| URL preflight policy | VERIFIED | Unit coverage rejects HTTPS violations and private IPv4/IPv6 targets. |
| Base64/plain-list decoding | VERIFIED | Unit coverage checks valid, malformed and bounded input paths. |
| Preview and duplicate accounting | VERIFIED | Unit coverage checks redaction and lifecycle accounting. |
| Destination-pinned HTTPS transport | NOT IMPLEMENTED | No safe platform transport is selected yet. |
| DNS rebinding defence during fetch | NOT IMPLEMENTED | Requires the transport above. |
| Real subscription refresh | BLOCKED | No authorised source or verified transport exists. |
