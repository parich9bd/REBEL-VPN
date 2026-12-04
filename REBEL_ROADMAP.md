# REBEL roadmap

| Phase | Status | Acceptance criteria |
| --- | --- | --- |
| 00 — Repository and environment | IMPLEMENTED | Repository, safeguards, docs, and local tests exist. |
| 01 — Feasibility | IMPLEMENTED | Current official-source decisions and explicit blockers documented. |
| 02 — VPN core | IN PROGRESS | Core peer lifecycle, config generation, validation and local Linux tunnel integration are implemented; remote exit verification remains blocked. |
| 03 — Control plane | IN PROGRESS | Local single-owner API, versioned SQLite migration, authentication, lifecycle persistence, and unconfigured-infrastructure handling are implemented and tested. A real least-privilege server agent is still required. |
| 04 — Web application | IMPLEMENTED | Next.js management workspace, secure same-origin API integration, EN/FA direction support, server/device lifecycle UI, diagnostics and audit views are implemented and locally verified. Remote VPN functionality remains separate. |
| 05/06 — Apple clients | BLOCKED | Full Xcode, valid signing/capabilities, and physical device evidence are required. |
| 07–10 — Protocols, hardening, production | NOT STARTED | Add only after WireGuard evidence and threat-model review. |

