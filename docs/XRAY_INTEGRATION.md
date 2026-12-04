# Xray integration

The compiler accepts only parsed VLESS profiles with TLS or REALITY. It preserves endpoint, port, UUID, flow, SNI, fingerprint, REALITY public key/short ID, and TCP/WebSocket/gRPC settings. It rejects public plaintext VLESS and cannot disable certificate verification (`allowInsecure` is always false).

The generated configuration is for application-level local SOCKS mode bound to `127.0.0.1`; it is not a VPN tunnel. Before enabling a real engine, obtain a release asset from the official project, verify the release provenance and published digest/signature, record the exact binary hash and architecture, then run `xray run -test -c <private-config>` through the runtime manager.
