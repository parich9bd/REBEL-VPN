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

Create a tested, authenticated control-plane foundation only after a server registration model and secret-storage boundary are designed.

