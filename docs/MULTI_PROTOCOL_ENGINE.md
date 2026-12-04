# Multi-protocol engine

REBEL separates the Cloud control plane from a local connection engine. Cloud-managed WireGuard servers remain the only supported REBEL Cloud data plane. User-authorised external profiles are local inputs and never become server inventory.

The implemented profile core recognises WireGuard configurations and a deliberately narrow VLESS subset: TCP, WebSocket and gRPC transports with `none`, TLS or REALITY security. Parsing is not execution. No engine binary is bundled, installed, downloaded or started by REBEL yet, so the engine capability is **UNAVAILABLE** and a profile cannot claim to be connected.

`sing-box` is the leading evaluation target because its documented VLESS outbound supports the required family. Its upstream licensing is GPL-3.0-or-later, which must be approved before redistribution or static linking. Xray-core is an alternative under MPL-2.0; selection needs an explicit product and legal review, a pinned release, checksum/signature verification and native configuration validation.

Connection state is evidence-driven: `UNCONFIGURED`, `UNAVAILABLE`, `DISCONNECTED`, `VALIDATING`, `CONNECTING`, `CONNECTED`, `DISCONNECTING`, `FAILED`. A process launch is never connection evidence. `CONNECTED` requires engine connection, WireGuard handshake, tunnel-interface, or route-and-DNS evidence recorded with an observation timestamp.

Protocol candidates are not advertised as support until they have a parser, strict validator, compiler, engine integration and integration test. P0 is WireGuard and VLESS/REALITY; Trojan, Shadowsocks, Hysteria2, TUIC and VMess remain unimplemented.

Phase 08 adds an Xray candidate registry, strict VLESS compiler and loopback-only process manager. This does not alter the selected protocol status: actual runtime support requires a provenance-verified executable and an engine-native test with controlled traffic.
