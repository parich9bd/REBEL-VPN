# REBEL engineering rules

- Build a genuine VPN product; never fabricate connection, traffic, location, or test results.
- Use WireGuard for the first protocol. Do not implement cryptography or expose privileged network commands via an HTTP API.
- Keep private keys, generated configurations, tokens, and production environment files out of Git and logs.
- Treat infrastructure provisioning as privileged, reviewed work. Use least privilege, firewall allow-lists, and explicit rollback notes.
- Keep the web control plane separate from VPN data-plane operations. Start single-owner and avoid enterprise abstractions.
- Native Apple networking uses NetworkExtension; test only with valid signing and physical-device evidence.
- Validate untrusted input, rate-limit authentication endpoints, use secure server-side sessions and CSRF protection for browser mutations.
- Run relevant tests before each commit. Use Conventional Commits and do not overwrite unrelated work.
- Update `REBEL_PROGRESS.md`, `REBEL_ROADMAP.md`, and `SECURITY.md` whenever implementation status or a security decision changes.
- The web UI must use only documented management endpoints through the allow-listed same-origin route boundary. Never store sessions or private keys in browser storage, and never infer live VPN connectivity from a device record.
- Real connectivity status requires current handshake, encrypted traffic, routing, and DNS evidence from an authorised environment. Never use CI runners as exit nodes or change a user's system VPN/routes without explicit approval.
- Native macOS secrets belong in Keychain with no insecure fallback; keep profile metadata separate and never log raw imported URIs.
- Treat a local proxy listener, process start, protocol traffic and system-wide NetworkExtension tunnel as distinct evidence levels. Full Xcode, valid entitlement, signing and device evidence are required before claiming Apple VPN capability.
- Keep shared Apple code platform-neutral: iOS must not inherit desktop process execution. A Packet Tunnel Provider must process packets with a compatible engine; do not add a success-reporting stub.
- Keep subscription refresh disabled unless the selected transport validates and pins every resolved destination while preserving TLS hostname verification across redirects.
- Treat unit-tested transport controls and controlled TLS traffic as separate evidence; do not enable user refresh or claim rebinding protection from preflight checks alone.

