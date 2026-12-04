# Engine verification

| Milestone | Status | Evidence |
| --- | --- | --- |
| Unit runtime lifecycle | VERIFIED | Synthetic executable test starts a loopback listener, validates config and shuts down. |
| Trusted Xray executable | BLOCKED | None is installed or provenance-verified on this Mac. |
| Native validation with actual Xray | BLOCKED | Requires the trusted executable. |
| Controlled protocol traffic | BLOCKED | Requires a locally managed VLESS endpoint and actual Xray. |
| Remote proxy connection | BLOCKED | No authorised external profile exists. |
| System-wide VPN | NOT IMPLEMENTED | Requires supported native networking implementation. |
