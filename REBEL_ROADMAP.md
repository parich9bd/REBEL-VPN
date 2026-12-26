# REBEL roadmap

OpenVPN Connect: macOS service selection and start/stop requests use the documented `scutil --nc` interface. v0.1.0 acceptance verified profile 95's connect/disconnect, `utun4` default routing, VPN DNS and restoration to the local route/DNS; continued leak protection and other profiles remain outside this evidence.

Tunnelblick: Settings provides selection and control of Tunnelblick-managed profiles through AppleScript. A real tunnel and independent traffic, routing and DNS verification require owner approval and an authorised endpoint.

OpenVPN: Keychain-backed username/password credential handling, private credential-file cleanup and synthetic owned-process recovery fixtures are implemented. OpenVPN dispatch remains disabled pending owner-approved `SMAppService.daemon` + bounded XPC packaging/signing and an authorised endpoint. A controlled tunnel test requires explicit owner approval before system networking changes.

Phase 16C: packet framing safety regressions are covered offline. A reproducible Xray TUN/packetFlow fixture, authorised remote HTTPS evidence and menu-bar lifecycle verification remain outstanding; no paid membership is authorised.

Phase 16A: Xcode first-launch is complete. Signed Packet Tunnel entitlement, a reviewed packetFlow-compatible engine and controlled device evidence remain outstanding.

Phase 16B: direct Xray gVisor TUN processing behind a `packetFlow` bridge is selected as the technical direction. The only candidate bridge (`SwiftyXrayKit`) remains unapproved pending source/XCFramework, licence, ARM64 and Xray-version review; tun2socks is rejected for this use. An enrolled Apple Developer Program team, entitlement provisioning and explicit approval for route/DNS tests remain required. Application proxy remains the available fallback.

Phase 15E menu bar controls are implemented for v0.1.0; connection controls and status share the OpenVPN Connect controller across the Connection screen, sidebar and Menu Bar. Visual icon verification remains outstanding.

| Phase | Status | Acceptance criteria |
| --- | --- | --- |
| 00 — Repository and environment | IMPLEMENTED | Repository, safeguards, docs, and local tests exist. |
| 01 — Feasibility | IMPLEMENTED | Current official-source decisions and explicit blockers documented. |
| 02 — VPN core | IN PROGRESS | Core peer lifecycle, config generation, validation and local Linux tunnel integration are implemented; remote exit verification remains blocked. |
| 03 — Control plane | IN PROGRESS | Local single-owner API, versioned SQLite migration, TTY-only owner password reset, authentication, lifecycle persistence, and SSH-restricted infrastructure mode are implemented. Remote agent installation and connectivity evidence remain blocked. |
| 05 — Infrastructure engine | IMPLEMENTED | Strict SSH adapter, restricted remote WireGuard agent, persistent peer store, reconciliation, and onboarding documentation are implemented and tested. Real-server deployment is BLOCKED pending an authorised host. |
| 06 — First connection | IN PROGRESS | Linux netns integration harness, CI workflow, doctor, secure client-config assembly, and zero-cost decision matrix are implemented. Local/remote tunnel verification is BLOCKED pending a Linux WireGuard environment or authorised server. |
| 04 — Web application | IMPLEMENTED | Next.js management workspace, secure same-origin API integration, EN/FA direction support, server/device lifecycle UI, diagnostics and audit views are implemented and locally verified. Remote VPN functionality remains separate. |
| 05/06 — Apple clients | BLOCKED | Full Xcode, valid signing/capabilities, and physical device evidence are required. |
| 07 — Hybrid protocols | IMPLEMENTED (foundation) | Strict WireGuard/VLESS import, evidence lifecycle and subscription input guards exist; no engine execution is claimed. |
| 08 — Engine runtime | IN PROGRESS | Xray registry/compiler and a secure loopback runtime manager are implemented and synthetic-tested; trusted binary, actual validation and traffic remain blocked. |
| 09 — Native macOS foundation | IMPLEMENTED (controlled development evidence) | Xcode 27.3 built and launched the SwiftUI app; native screens, Keychain lifecycle and temporary loopback VLESS/TLS traffic through the native adapter were verified. Distribution signing/notarisation, remote traffic and system VPN remain unverified. |
| 10 — Shared Apple foundation | IMPLEMENTED (shared core/iOS source) / BLOCKED (Apple builds) | Shared Swift package is consumed by macOS and declared by iOS. iOS source and Packet Tunnel architecture exist; Xcode, iOS SDK, signing, engine and entitlement verification remain blocked. |
| 11 — Subscription hardening | IMPLEMENTED (offline pipeline) / BLOCKED (network fetch) | Strict URL preflight, bounded decoder, redacted preview, duplicate identity and refresh lifecycle exist. Destination-pinned HTTPS transport and authorised refresh are intentionally disabled. |
| 12 — Operational verification | IN PROGRESS | Destination-pinned HTTPS transport is implemented and unit-tested; genuine Xray, controlled proxy traffic, native builds and remote connectivity remain blocked. |
| 13 — Operational local proxy | IMPLEMENTED (controlled local evidence) | Foreground Xray CLI accepts VLESS only through stdin, validates natively, uses loopback SOCKS, can verify a controlled HTTP path and cleans up on shutdown. Controlled VLESS/TLS evidence includes invalid trust, stopped-server, invalid-credential and unavailable-origin negative controls. Remote exit and system VPN remain unverified. |
| 14 — First remote connection | IN PROGRESS | Secure remote-profile workflow, bounded public-exit diagnostic and transport failure tests exist. Remote TLS/REALITY traffic, public exit and application DNS evidence are blocked pending an authorised profile. |
| 15 — Native macOS application | IMPLEMENTED (controlled development evidence) | A premium native SwiftUI client now provides lifecycle-driven connection, profile, import, diagnostics and settings experiences with English/Persian RTL support. The ad-hoc-signed development app launches, cleans up on disconnect/app termination, and passed controlled loopback adapter traffic; distribution signing and remote connectivity require separate evidence. |
| 09–10 — Hardening, production | NOT STARTED | Add only after runtime and threat-model verification. |

OpenVPN Connect service selection and local aliases are available in the macOS development app. Import hand-off remains user-confirmed; Connect owns its profiles and credentials. End-to-end traffic and DNS verification remain separate work.

Endpoint location labels are cached locally after an authorised lookup; refreshing and lifecycle management of changing DNS locations remain future work.
Custom aliases remain distinct from location metadata and are labelled unverified.
The macOS traffic view reports only service-associated tunnel-interface counters and observed duration; full-session totals across app restarts and independent exit/DNS verification remain future work.

