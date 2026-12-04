# REBEL progress

## 2026-12-04 — Phase 00 and 01

**Status:** IMPLEMENTED

### Completed

- Created the Git workspace and durable engineering/security/project documentation.
- Inspected the Apple Silicon environment: macOS 27.2.1, Node 24.12.0/npm 11.6.2, Docker 29.9.3, Homebrew 7.0.16, Swift 6.4.2, 63 GiB free disk.
- Found Command Line Tools only; full Xcode is absent. No WireGuard or sing-box executable is installed locally.
- Researched Oracle Always Free and Apple NetworkExtension official documentation.
- Selected WireGuard-first design and implemented a hardened Ubuntu bootstrap script plus structural client-config validation and tests.

### Commands/tests

- `npm test` — PASSED: 3/3 tests. It initially exposed a section-parser defect, which was corrected.
- `npm run validate:wg -- path/to/client.conf` — covered by the automated fixture tests; no secret configuration used.

### Known limitations and external blockers

- A genuine public exit requires an external account, provider capacity, and human account verification; none exists in this workspace.
- No remote tunnel, DNS path, public-exit IP, or restricted-network behaviour is verified.
- Apple app work is blocked by missing full Xcode and signing/capability provisioning.

### Next task

Complete Phase 02 peer lifecycle, diagnostics, and a Docker-isolated genuine tunnel test. Then create a tested, authenticated control-plane foundation only after a server registration model and secret-storage boundary are designed.

## 2026-12-04 — Phase 02 core

**Status:** IN PROGRESS

### Completed

- Audited and hardened provisioning input validation and firewall hook idempotency.
- Added a dependency-free WireGuard core: trusted CLI key-generation adapter, strict endpoint/network/key checks, peer address allocation, registration/revocation, safe client config creation, secret redaction, and `wg show … dump` parsing.
- Added an isolated Linux Docker integration test that requires a genuine WireGuard handshake and encrypted transfer counter.

### Verification

- `npm test` — PASSED: 9/9 unit tests.
- `bash -n infrastructure/wireguard/provision-ubuntu.sh` — PASSED.
- Docker Desktop Linux daemon is available. The first integration attempt was blocked before setup because Docker Hub denied the Ubuntu manifest request with HTTP 403. An already-local Alpine fallback began package setup but exceeded the controlled test window before a tunnel was established; its exact temporary container/network were removed. No integration result is claimed.

### Remaining limitations

- The core is in-memory until Phase 03; it deliberately cannot make server changes itself.
- Client profiles are IPv4-only; IPv6 leak protection is neither implemented nor claimed.
- Remote server, exit routing, DNS, public exit IP, Apple client, and restricted-network verification remain unverified.

