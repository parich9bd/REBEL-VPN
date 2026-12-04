# Connectivity verification matrix

| Claim | Evidence required | Status |
| --- | --- | --- |
| Local encrypted peer tunnel | Current handshake, encrypted ping, non-zero transfer counters | BLOCKED — container package/registry access |
| Remote peer provisioning | Restricted agent `add-peer` confirmation and inventory match | IMPLEMENTED in code; BLOCKED on an authorised server |
| Remote encrypted tunnel | Real client handshake and counters | BLOCKED |
| IPv4 internet routing | Direct/public IP before and after plus routed traffic test | BLOCKED |
| DNS resolution over intended path | Controlled resolution evidence while tunneled | BLOCKED |
| Public exit IP | Independent external IP observation | BLOCKED |
| IPv6/DNS leak protection | Platform-specific leak test | NOT IMPLEMENTED / BLOCKED |
| Kill Switch | Platform-specific enforced-routing test | NOT IMPLEMENTED / BLOCKED |

No row is promoted to VERIFIED without recorded command output from an authorised controlled environment.
