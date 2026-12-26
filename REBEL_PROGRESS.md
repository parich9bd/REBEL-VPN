# REBEL progress

- macOS MVP v0.1.0 acceptance passed on 2026-12-26. REBEL's Connection screen, sidebar badge and Menu Bar now share the same OpenVPN Connect service controller. The authorised profile 95 (`@vasl_bashim[95]`) was connected, disconnected, and reconnected using the same documented `scutil --nc` start/stop path. While connected, macOS reported only that profile connected, the default route was `utun4`, DNS used `10.0.0.243` on `utun4`, and the observed public exit was `31.171.155.14`; on disconnect, the default route and primary DNS returned to `en0` / `192.168.1.1`. The owner confirmed YouTube playback. These checks establish the observed test state, not ongoing leak protection or a geographic claim.

- Tunnelblick 10.0.3 build 6610 was already present in Applications; its Developer ID signature and notarisation passed verification. The downloaded DMG checksum matched the official release. Settings now controls Tunnelblick-managed profiles via AppleScript and displays its reported state. Real tunnel operation and Automation permission remain untested; no network changes were made. Native OpenVPN remains disabled.

## OpenVPN foundation

- Implemented independent username/password handling: credentials have their own Keychain namespace, are rejected if they cannot be represented safely in OpenVPN's two-line auth-file format, and are never passed through process arguments. A mode-0600 file is materialised only in an owned private runtime directory and removed on cleanup; profile deletion removes its associated credential item. Swift synthetic fixtures cover the Keychain contract, argv exclusion, permissions and deletion.
- Implemented a process-ownership primitive, independently tested using `/bin/sh` fixtures only. It retains exactly the child it created, sends SIGTERM only to that child, bounds escalation to the still-owned PID, handles launch failure and process exit once, and cleans the owned fixture directory. It does not launch OpenVPN or change networking.
- Official Apple documentation was checked once: the supported macOS 13+ route is `SMAppService.daemon(plistName:)` plus a narrow XPC interface; `SMJobBless` is deprecated. The required signing/owner approval and prohibited shortcuts are recorded in `docs/MACOS_PRIVILEGED_EXECUTION.md`. No helper was installed or registered.
- Correction after review of `1ccfbce`: its OpenVPN process path lacked explicit system-networking authorisation, privileged execution, credential support, and reliable process ownership on error. OpenVPN dispatch is now disabled pending those controls. The prior launch-plan tests and crypto self-test do not establish connection lifecycle or authentication correctness.
- Selected Homebrew OpenVPN Community Edition rather than embedding or driving Tunnelblick's privileged helper. Homebrew installed the official `openvpn` 2.7.9 arm64 bottle (`/opt/homebrew/Cellar/openvpn/2.7.9`); its receipt records `homebrew/core`, the official OpenVPN source release, and the bottle installation. Runtime reports OpenVPN 2.7.9/OpenSSL 4.1.0; the executable SHA-256 is `3cc21a63882d520e168dc7587f0f665a34d70cf7e7a680ac4b7df3bed453de7c`. Licensing is GPL-2.0-only with the OpenVPN OpenSSL exception. The offline OpenVPN crypto self-test succeeded; it neither opened a TUN device nor contacted a server.
- Native runtime now starts only that resolved Homebrew Cellar binary, verifies OpenVPN 2.6+, reads the profile from Keychain, writes it to a private 0700 directory as a 0600 temporary configuration, disables profile scripts, uses `auth-nocache`, and removes the directory at child termination. Shutdown targets only the owned PID (SIGTERM, then bounded SIGKILL). Certificate verification remains required. Synthetic tests cover launch-plan version gating, script suppression and rejecting an interactive username/password profile before a process is started.
- A real tunnel was deliberately not started: it would create a system `utun` interface and can alter routes/DNS. Explicit owner approval and an authorised, certificate-authenticated test endpoint are required. Username/password OpenVPN profiles remain rejected at launch because REBEL has no secure credential-entry contract yet; no credentials are copied out of Keychain or passed on a command line.
- Native macOS can now choose a bounded `.ovpn` file, perform preliminary offline inspection and store the complete profile in Keychain through the existing repository. The runtime dispatches OpenVPN profiles away from Xray; actual file-picker interaction and a real network workflow remain unverified.
- OpenVPN Connect has an official Apple Silicon build and uses its own Network Extension; its installation requires owner authorisation. It is an independent client, not a verified REBEL runtime API. No trusted OpenVPN executable was available locally and no binary provenance or integrity has been verified. A secure REBEL-compatible execution and privilege design remains open.

- Added an offline, fail-closed synthetic profile inspector covering a narrow subset of TCP/UDP profiles, inline material, server certificate verification and detection of interactive credentials. Scripts, plugins, external references and unknown directives are rejected. This is not a full parser or permission to execute a profile; it does not validate certificate contents, cipher availability, or server compatibility.
- Native file import and Keychain integration are implemented; privileged network configuration, username/password authentication and real connectivity remain unverified. Existing application-proxy functionality remains separate.
- OpenVPN's community page lists Tunnelblick as an open-source macOS client; OpenVPN 2 is GPL-2.0 with exceptions, while OpenVPN 3 source has MPL-2.0/AGPL alternatives. Distribution and privileges need review before selecting a binary. No network settings were changed.

## Phase 16C — independent packet safety

- Normalised sliced Foundation `Data` before indexed packet parsing and avoided identifying non-initial IPv4 fragment payload as UDP ports. Synthetic regression fixtures cover both cases; this is not packet transport or engine compatibility evidence.
- Paid Apple membership remains unapproved. The existing Keychain-backed application proxy and authorised-profile stdin workflow remain available. Remote HTTPS and exit diagnostics still require an authorised profile; packetFlow/Xray compatibility and menu-bar lifecycle remain unverified.

## Phase 16A — Menu bar identity and Xcode readiness

- Replaced the menu-bar mark with a monochrome template shield/R and runtime-derived status indicators. The native app builds and three macOS core tests pass; live menu interaction and active-connection lifecycle remain unverified.
- Ran Apple's `xcodebuild -runFirstLaunch`; installation succeeded and `-checkFirstLaunchStatus` now exits 0. No valid code-signing identity is installed. No tunnel, system routes or DNS were changed.

## Phase 16B — Packet processing boundary and signing decision

- Verified current Apple requirements: `NEPacketTunnelProvider` needs the Network Extensions `packet-tunnel-provider` entitlement, an embedded provider extension, and matching signing/provisioning for the containing app and extension. A free Personal Team cannot provision Network Extensions; an enrolled Apple Developer Program team is the smallest owner prerequisite.
- Selected direct Xray gVisor TUN processing behind a future `packetFlow` bridge. SwiftyXrayKit is an unapproved evaluation candidate because its patched Xray/XCFramework provenance and version compatibility need review; tun2socks is rejected for this path because its macOS design creates/configures a privileged TUN interface.
- Added transport-neutral, offline Swift packet inspection/pump components. Tests verify malformed-frame rejection, UDP/DNS classification, lifecycle rejection and exactly-once writer cleanup. No provider target, engine dependency, system networking configuration or connectivity claim was added.

## Phase 16 — Packet tunnel assessment and icon correction

- Corrected icon rasterisation: Quick Look had flattened transparent corners to opaque white; the SVG is now rendered with alpha and the rounded-square background is black. The iOS icon is separately flattened to black.
- The development app rebuilt and launched. Dock inspection timed out; Dock, Finder, App Switcher and menu-bar active-session verification remain unverified.
- Full Xcode is selected but first-launch status returns 69. A real Packet Tunnel requires an entitled and signed extension and an engine that actually processes packetFlow packets; no success-reporting stub was added.

## Phase 15E — Menu bar quick controls

- Added a SwiftUI MenuBarExtra with shared application-level proxy state, profile selection, connect/disconnect and window/quit actions. English and Persian menu labels are available.
- The native executable and macOS package tests build successfully. Active-connection window-close and quit behaviour, menu interaction and icon rendering in Dock/Finder/App Switcher require further direct verification before release.

## 2026-12-23 — Phase 15C premium native client experience

**Status:** VERIFIED DEVELOPMENT UI / CONTROLLED RUNTIME EVIDENCE PRESERVED

- Rebuilt the macOS SwiftUI presentation around a central lifecycle-driven connection control, evidence cards and an explicit Application Proxy boundary; no connection is inferred from process start.
- Added a reusable dark REBEL visual system, accessible status treatment, polished profile search/favourites/selection states, secure import preview, technical diagnostics and categorised settings.
- Inspected actual rendered Connection, Profiles, Import, Diagnostics and Settings screens. Persian navigation and RTL layout were exercised, then restored to English.
- Re-ran Node/web/Swift regressions and the controlled loopback VLESS/TLS harness successfully. No remote endpoint or system network setting was used.

## 2026-12-23 — Phase 15B native macOS build verification

**Status:** DEVELOPMENT BUILD VERIFIED / RUNTIME EVIDENCE IN PROGRESS

### Completed

- Verified Full Xcode 27.3, Swift 6.4.4, macOS 27.2.1, arm64 and the macOS 27.3 SDK. `xcodebuild -checkFirstLaunchStatus` returned exit 69, but SwiftPM builds and tests completed with the selected Xcode toolchain.
- Fixed a Foundation API compile error in native duration formatting; `swift test --package-path packages/apple-core`, `swift test --package-path apps/macos` and `swift build --package-path apps/macos --product REBEL` pass.
- Built and launched an ad-hoc-signed local `REBEL.app` development bundle. Actual SwiftUI accessibility inspection confirmed Connection, Profiles, Import, Diagnostics and Settings screens render without a crash.
- Added safe development-checkout runtime-path discovery. The launched app found the local Node executable, REBEL CLI and checksum-verified Xray binary without manual entry.
- Imported a synthetic TLS VLESS profile through the actual SwiftUI screen, observed Keychain-backed import success, duplicate rejection, rename, favourite state and explicit deletion. The associated synthetic Keychain item was absent after deletion. A real Keychain round-trip test stored, read and removed synthetic data successfully.
- Ran a temporary loopback-only VLESS/TLS fixture through the actual native adapter. The app reached `LISTENER_READY`, a controlled HTTP marker traversed its SOCKS listener, disconnect removed the listener and children, an owned-child termination reported `FAILED`, and terminating the active app also removed its owned listener and children.

### Remaining limitations

- Remote native-adapter traffic remains unverified; the verified native path uses only a temporary loopback server, synthetic credential and local CA.
- The local bundle is ad-hoc signed only; App Sandbox, Developer ID signing, notarisation, NetworkExtension and system-VPN capability remain unverified.
- No remote endpoint, public exit, DNS, route, system proxy or VPN setting was changed.

## 2026-12-05 — Phase 15 native macOS proxy application

**Status:** IMPLEMENTED (development source and core) / **BLOCKED** (Full Xcode app build and authorised remote profile)

- Added functional SwiftUI source screens for Connection, Profiles, Import, Diagnostics and Settings, including English/Persian layout direction, application-proxy labelling and no fabricated traffic/location claims.
- Profiles now use shared Keychain credential storage plus non-secret Codable metadata in UserDefaults; duplicate, rollback, rename, favourite and deletion lifecycle are covered in the shared repository.
- Added a development-only `Process` adapter that reuses the audited Node CLI with absolute paths and structured arguments. It sends the profile only by stdin, observes unexpected child termination and never represents listener readiness as verified connectivity.
- This host has macOS 27.2 ARM64, Swift 6.4.2, CLT and 61GiB free disk, but no Full Xcode or `xcodebuild`. SwiftUI executable build, visual inspection, signing, sandbox entitlement verification and native runtime execution are therefore not claimed.

## 2026-12-05 — Phase 14 remote readiness

**Status:** IMPLEMENTED (independent engineering) / **BLOCKED** (authorised remote profile)

- Added an explicitly initiated, bounded public-exit diagnostic using fixed HTTPS `api.ipify.org?format=json`. It validates direct and SOCKS-proxied IP responses independently, reports proxy-side hostname resolution separately from direct local DNS, and never claims system VPN or DNS-leak protection.
- Added focused tests for invalid endpoint policy, bounded response parsing, certificate/timeout classification, pinned destination socket comparison, redirects, response limits and timeouts. Subscription refresh remains disabled.
- Foreground runtime now observes an owned Xray exit, removes private runtime resources and returns an explicit termination error rather than hanging or claiming connectivity. Automatic reconnect remains disabled.
- No remote URI, endpoint, credential, external account or paid resource was created or used. Remote TLS and REALITY traffic, public exit observation and remote DNS evidence remain blocked until an owner supplies an authorised profile through the documented local stdin workflow.

## 2026-12-05 — Phase 13 operational local proxy

**Status:** IMPLEMENTED / VERIFIED (controlled local proxy only)

- Added `npm run proxy -- validate` and foreground `npm run proxy -- run`. Profiles are accepted only from stdin, are structurally validated before compilation, and are redacted in CLI output. The run command requires an absolute Xray path and loopback SOCKS port; it performs native Xray validation, reports `RUNNING`, optionally verifies a controlled HTTP request through SOCKS, and stops its owned child and private temporary configuration on `SIGINT`/`SIGTERM`.
- Added optional explicit CA-file support for controlled TLS verification without weakening certificate checks; generated Xray configuration still has `allowInsecure: false`.
- Ran the genuine loopback VLESS/TLS workflow through the CLI: SOCKS -> Xray VLESS/TLS client -> Xray server -> restricted local SOCKS bridge -> HTTP origin returned status 200 and the response marker. The foreground CLI then reported `STOPPED` after SIGTERM.
- Added and passed negative controls for an invalid TLS trust anchor, stopped Xray server, invalid VLESS credential and unavailable HTTP origin. All failed closed as required.
- `npm test` passed 38/38 tests. No system proxy, route, DNS, NetworkExtension, remote endpoint or public-exit assertion was made.

## 2026-12-05 — First Real Connection Verification

**Status:** VERIFIED (archive integrity and architecture) / **BLOCKED** (macOS execution policy)

- Independently confirmed official GitHub release metadata and verified the owner-supplied `v26.11.9` archive: exact 15,319,055-byte size and SHA-256 match, safe flat paths and arm64 Mach-O executable.
- Preserved quarantine and ran read-only Gatekeeper assessment. `spctl` rejected the ad-hoc-signed binary with no TeamIdentifier; `xray version` exited 137 without output. No security control was bypassed.
- Removed the exact temporary extraction. Engine-native validation, Xray registration, VLESS server/client, SOCKS traffic, invalid-auth negative control and controlled TLS transport integration did not run because Xray cannot execute under the current policy.

### 2026-12-05 — controlled VLESS/TLS protocol traffic

**Status:** VERIFIED (local proxy evidence only)

- After explicit owner approval, genuine Xray `26.11.9` ran and accepted the temporary VLESS/TLS server and client configurations through `xray run -test`.
- Verified actual loopback traffic: curl -> Xray SOCKS inbound -> VLESS/TLS client -> VLESS/TLS server -> restricted SOCKS5 bridge -> local HTTP origin. Curl received the complete `REBEL_VLESS_OK` response marker.
- Isolated the prior defect: HTTP outbound waits for a first payload before CONNECT, which deadlocked with SOCKS client request timing. Replaced only the fixture bridge topology with SOCKS outbound. The later `Empty reply` was caused by literal `\\r\\n` bytes in the fixture response rather than CRLF; byte counters proved all bytes were otherwise forwarded.
- Three consecutive fresh executions passed. The bridge accepts only `example.test:80`; TLS verification stayed enabled; synthetic UUIDs, certificates, configs and owned processes were removed on exit. Invalid UUID and stopped-client controls failed as expected.
- Remote connectivity, system DNS/routes, system proxy/VPN, NetworkExtension and public-exit claims remain out of scope and unverified.

### 2026-12-05 — persistent approval preparation

- Reverified archive size/hash and extracted it into `.local/engines/xray/v26.11.9/`, which remains ignored by Git.
- Recorded executable SHA-256 `1b2d5ebe3a4c332203db24b81a052c6d6688a7f80705090f031b7416013ee1b2`; architecture is arm64 Mach-O.
- Preserved quarantine. Normal version execution remained blocked (`137`) and Gatekeeper assessment remained `rejected` (`spctl` exit `3`). Awaiting explicit owner approval before any further runtime work.

## 2026-12-04 — Operational Recovery Sprint

**Status:** BLOCKED (trusted runtime acquisition)

- Queried the official GitHub release API and identified Xray `v26.11.9` macOS arm64 asset, expected size `15,319,055`, plus published SHA-256.
- Bounded official HTTPS download produced incomplete content; a resume attempt showed unsafe Range behaviour, and a header probe timed out on the GitHub release-assets redirect target. No artifact was extracted or executed and both exact temporary directories were removed.
- Therefore engine-native validation, local VLESS traffic, SOCKS verification and runtime cleanup remain unverified. Subscription TLS integration remains unverified because production policy deliberately blocks loopback fixtures.

## 2026-12-04 — Phase 12 operational verification

**Status:** IMPLEMENTED (subscription transport unit boundary) / **BLOCKED** (connection MVP)

- Added a Node HTTPS transport that resolves all DNS answers, rejects private/mixed answers, pins a validated address via custom lookup, preserves TLS hostname/SNI, checks remote socket address, disables implicit redirects and caps identity-encoded responses.
- Added unit coverage for mixed/private DNS rejection. No external request or controlled TLS integration test was made.
- Recorded exact operational blockers and the real local-proxy verification sequence. Genuine Xray execution and traffic remain unavailable.

## 2026-12-04 — Phase 11 subscription hardening

**Status:** IMPLEMENTED (offline import pipeline) / **BLOCKED** (real fetching)

- Added bounded plaintext/Base64 subscription decoding, strict preview parsing, internal duplicate identity, sanitised profile preview and explicit refresh state accounting.
- Hardened URL preflight against credentialed HTTP URLs and local/private IPv4/IPv6 destination forms.
- Kept HTTP fetching disabled: URL checks alone cannot prevent DNS rebinding or pin the connection destination while retaining TLS hostname checks.

## 2026-12-04 — Phase 10 shared Apple foundation

**Status:** IMPLEMENTED (shared core and iOS source) / **BLOCKED** (iOS build and Packet Tunnel)

### Completed

- Extracted profile parsing, capability state, Keychain interfaces, profile repository and secret redaction into `packages/apple-core`; macOS now consumes the package instead of maintaining a duplicate parser.
- Added repository-level credential lifecycle protection: duplicate detection happens before Keychain write; a metadata failure compensates by deleting the newly written secret; deletion removes the credential with its profile metadata.
- Added a native iOS SwiftUI source workspace consuming the shared core. It shows only unavailable/validation states and includes no desktop process execution, VPN control, system settings change or auto-clipboard access.
- Added four shared-core security tests. Shared tests and the existing macOS consumer tests pass.

### Blockers

- No actual Xray executable, verified release asset, iOS SDK, full Xcode, simulator, signing identity, NetworkExtension entitlement or packet-processing engine is available.
- No iOS/macOS UI build, Packet Tunnel, VPN traffic, DNS/routing, public exit or remote profile test is claimed.

## 2026-12-04 — Phase 09 native macOS foundation

**Status:** IMPLEMENTED (native core) / **BLOCKED** (Xray and full Apple tooling)

### Completed

- Added `apps/macos`, a SwiftPM workspace with an evidence-based connection controller, strict VLESS TLS/REALITY import, profile metadata model and `KeychainSecretStore` using device-only accessibility.
- Added a SwiftUI macOS source application with Connection, Profiles, Import, Diagnostics and Settings screens. Import stores secrets in Keychain before admitting metadata and has no insecure fallback.
- Added three native Swift Testing tests. `swift test` passes with the local Command Line Tools toolchain.

### Environment evidence

- macOS 27.2.1 arm64, Swift 6.4.2 and CLT are present.
- Full Xcode, `xcodebuild`, signing identities and a locally cached/installed Xray executable are absent. The SwiftUI target is therefore intentionally excluded from CLT builds and is not visually verified.
- No actual Xray-native validation, protocol traffic, system proxy, route/DNS changes, NetworkExtension execution or remote connection occurred.

## 2026-12-04 — Phase 08 engine runtime

**Status:** IMPLEMENTED (runtime foundation) / **BLOCKED** (trusted engine and traffic evidence)

### Completed

- Added an Xray executable registry with explicit capability states and no protocol support claim when the binary is absent.
- Added a strict Xray VLESS TLS/REALITY compiler for loopback SOCKS proxy mode; insecure plaintext public VLESS and disabled certificate validation are rejected.
- Added an owned-process runtime manager: no shell, private temporary config, loopback listener check, bounded shutdown, redacted failure output and cleanup.
- Added synthetic executable tests that prove native-validation invocation, listener readiness and process shutdown without contacting any third-party server.

### Verification and blockers

- The local Mac has no provenance-verified Xray executable. A synthetic test executable is not Xray and proves process-management behaviour only.
- No actual Xray configuration validation, VLESS traffic, remote connection, public exit, DNS/routing, system VPN, kill switch or Apple device integration is claimed.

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
- Docker Desktop Linux daemon is available. The first integration attempt was blocked before setup because Docker Hub denied the Ubuntu manifest request with HTTP 403. Read-only probes to Docker's official registry `/v2/` and token service also returned HTTP 403 while DNS and HTTPS completed, indicating a registry policy/proxy restriction rather than DNS/TLS failure. An already-local Alpine fallback began package setup but exceeded the controlled test window before a tunnel was established; its exact temporary container/network were removed. No integration result is claimed.

### Remaining limitations

- The core is in-memory until Phase 03; it deliberately cannot make server changes itself.
- Client profiles are IPv4-only; IPv6 leak protection is neither implemented nor claimed.
- Remote server, exit routing, DNS, public exit IP, Apple client, and restricted-network verification remain unverified.

## 2026-12-04 — Phase 03 management backend

**Status:** IN PROGRESS

### Completed

- Added versioned SQLite migration storage for owners, sessions, servers, devices, and sanitised audit events.
- Implemented a loopback-only single-owner management API with password hashing, opaque HMAC-indexed sessions, HttpOnly/SameSite cookies, CSRF protection, expiry, logout, and bounded login failure rate limiting.
- Added an interactive, TTY-only owner-password reset/bootstrap utility. It preserves all existing records, expires the owner's existing sessions in place, and refuses ambiguous owner states.
- Implemented server/device API contracts, database uniqueness constraints, explicit peer lifecycle states, and a default unavailable infrastructure adapter.
- Added a test-only adapter that is rejected outside `NODE_ENV=test`; it never represents real VPN connectivity.
- Fixed Core key generation: the previous `execFile` approach could not reliably pipe the generated private key to `wg pubkey`; the adapter now uses argument-only `spawn` with a five-second timeout.

### Verification

- `npm test` — PASSED: 16 tests when loopback networking is enabled outside the workspace sandbox.
- The ordinary sandbox rejects temporary localhost listeners with `EPERM`; this is an execution-environment limitation.

### Remaining limitations

- No actual privileged WireGuard server adapter is configured; API monitoring returns explicit `UNAVAILABLE` state.
- Node 24 marks its bundled SQLite API experimental; reassess before production release.
- Remote VPN, Docker tunnel integration, IPv6 safety, DNS leakage, and Apple-client verification remain unverified.

## 2026-12-04 — Phase 04 web application

**Status:** IMPLEMENTED

### Completed

- Added a strict TypeScript Next.js App Router workspace with a custom REBEL dark design system, responsive navigation, login, overview, server/device management, diagnostics, audit activity and settings views.
- Integrated only actual backend contract paths through an allow-listed same-origin Route Handler. Added a lightweight cookie-presence redirect and backend-authoritative expiry handling.
- Added English and Persian/RTL UI mode, loading/error/empty states, responsive tables, lifecycle-accurate status badges and revocation confirmation.
- Updated `/auth/me` to return the session CSRF token after reload, allowing safe mutations without browser token persistence.
- Added frontend security regression checks for the proxy boundary, secret storage and non-fabricated connectivity claims.

### Verification

- `npm test` — PASSED: 18/18.
- `npm run typecheck:web` — PASSED.
- `npm run build:web` — PASSED with Next.js 16.4.5.
- Local smoke test: backend readiness was `ready` with `infrastructure: unconfigured`; frontend login page and same-origin proxy returned expected results; unknown proxy route returned 404; unauthenticated dashboard redirects to login.
- Visual check: login layout rendered at 390px and 1280px without observed horizontal overflow. Authenticated dashboard visual testing was not performed because entering the temporary owner password through browser automation would transmit a credential.

### Remaining limitations

- The UI accurately shows the unconfigured adapter and cannot create a VPN connection. No real tunnel, remote server, DNS route, exit IP, handshake, traffic measurement, IPv6 leak protection or kill switch is verified.
- End-to-end browser automation for authenticated workflows is not included; API integration covers those backend workflows.

## 2026-12-04 — Phase 05 infrastructure engine

**Status:** IMPLEMENTED (code) / **BLOCKED** (real deployment)

### Completed

- Added a native OpenSSH adapter with strict host-key checking, fingerprint verification against dedicated `known_hosts`, fixed remote command arguments, bounded connection/command timeouts, and identity permission checks.
- Added a root-owned restricted WireGuard agent, narrow sudoers installation, persistent peer state, restart restore unit, health/inventory operations, and non-destructive reconciliation.
- Added SSH management metadata migration and an explicit reconciliation API endpoint.
- Added security tests for invalid hosts, host-key mismatch, fixed remote operation arguments, and drift reporting.

### Verification

- `npm test` — PASSED: 22/22 after the initial syntax defect in the new subprocess failure path was fixed.
- `bash -n infrastructure/wireguard/rebel-wg-agent infrastructure/wireguard/install-rebel-agent.sh` — PASSED.

### Remaining limitations

- No authorised remote server, SSH identity, verified host key, or remote agent installation exists in this workspace. No SSH session, peer provisioning, handshake, routing, DNS, public exit IP, or traffic counter is verified.
- Docker registry policy/proxy restriction continues to block the existing Linux WireGuard integration attempt.

## 2026-12-04 — Phase 06 first real connection

**Status:** IMPLEMENTED (verification tooling) / **BLOCKED** (network evidence)

### Completed

- Added a Linux network-namespace WireGuard harness that verifies a real handshake, encrypted ping, counters, and peer revocation without Docker.
- Prepared an unexecuted GitHub Actions Ubuntu workflow for that harness. It is an ephemeral test only, never a VPN exit node.
- Added `npm run doctor` for local readiness distinctions and `npm run assemble:client-config` for mode-0600 local config assembly from a device-side private key plus real server metadata.
- Refreshed official zero-cost infrastructure research and documented the first-connection evidence checklist.
- Added an agent-wide lock to serialise remote peer mutations.

### Verification

- `npm test` — PASSED: 25/25.
- `npm run typecheck:web` and `npm run build:web` — PASSED.
- Shell syntax checks for remote scripts and the Linux netns harness — PASSED.
- `npm run doctor` — correctly reports no local `wg`, OpenSSH ready, and remote infrastructure unconfigured.
- Local Docker recovery attempt: cached Alpine package installation for `wireguard-tools` did not complete in the bounded window and was terminated; no tunnel result is claimed.

### Current evidence state

- Local encrypted tunnel: BLOCKED.
- macOS OpenVPN Connect management: registered macOS services are selectable from Profiles, Connection, Settings and the menu bar; profile names and favourites are local to REBEL. Service status does not establish traffic or DNS evidence. Desktop profiles 91–96 and 98 are registered in OpenVPN Connect; REBEL does not require a second copy for these services.
- Endpoint labels use locally cached, approximate IP geolocation and stable per-service numbers. Unknown or inconsistent results remain unknown; endpoint location does not establish the VPN exit location. No automatic location refresh is enabled.
- User-provided custom server names are labelled as unverified and remain separate from cached endpoint metadata.
- macOS v0.2 development adds a rolling traffic chart and compact menu using service-associated utun counters when macOS exposes an unambiguous interface. Traffic totals and duration cover observation by REBEL; reconnects, counter resets and missing attribution clear the sample history. Interface counters alone do not verify VPN exit or DNS.
- Remote encrypted tunnel: BLOCKED.
- SSH management to an authorised host: BLOCKED.
- Public exit IP, DNS routing, IPv6 safety, kill switch, restricted-network success, and Apple device connection: BLOCKED.

