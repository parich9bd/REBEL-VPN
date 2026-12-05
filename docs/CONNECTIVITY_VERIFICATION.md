# Connectivity verification matrix

| Claim | Evidence required | Status |
| --- | --- | --- |
| Local encrypted peer tunnel | Current handshake, encrypted ping, non-zero transfer counters | BLOCKED — container package/registry access |
| Remote peer provisioning | Restricted agent `add-peer` confirmation and inventory match | IMPLEMENTED in code; BLOCKED on an authorised server |
| Remote encrypted tunnel | Real client handshake and counters | BLOCKED |
| IPv4 internet routing | HTTPS request through authorised remote SOCKS plus complete response | BLOCKED — no authorised profile |
| DNS resolution over intended path | SOCKS hostname request plus diagnostic response | IMPLEMENTED diagnostic / BLOCKED evidence |
| Public exit IP | Explicit direct/proxied `api.ipify.org` observations | IMPLEMENTED diagnostic / BLOCKED evidence |
| IPv6/DNS leak protection | Platform-specific leak test | NOT IMPLEMENTED / BLOCKED |
| Kill Switch | Platform-specific enforced-routing test | NOT IMPLEMENTED / BLOCKED |

No row is promoted to VERIFIED without recorded command output from an authorised controlled environment.

The diagnostic keeps direct local-DNS and proxied hostname-resolution evidence separate. It does not modify DNS and cannot establish system-wide DNS protection.
