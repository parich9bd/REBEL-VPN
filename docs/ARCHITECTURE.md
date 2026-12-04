# Architecture decision record

## ADR-001: WireGuard first

**Decision:** Use WireGuard on an Ubuntu exit node for the initial data plane.

**Why:** It is maintained, auditable, natively supported by established Apple clients, and has a small operational surface. VLESS/Trojan/sing-box are deferred until a real constrained-network evaluation defines a justified need. Neither obfuscation nor restricted-network reachability is promised.

## ADR-002: Control plane is separate

The future Next.js application manages authenticated metadata and distributes short-lived, authorised device configuration. It must not execute arbitrary shell commands or hold server private keys in browser-accessible state. Server actions will be a constrained, audited agent API.

## ADR-003: Native Apple clients are a later milestone

Apple supports packet-tunnel providers through NetworkExtension. A production custom client requires the appropriate capability, signing, and deployment path; the current machine has Command Line Tools but not full Xcode. Until then, use an established WireGuard client for real-tunnel validation.

## Infrastructure decision

Oracle Cloud Always Free is the preferred candidate: Oracle documents up to 2 Ampere A1 OCPUs and 12 GB RAM across Always Free instances in the home region. It can have capacity and account-verification blockers, so it is not treated as guaranteed infrastructure. Tailscale Personal is useful for private device-to-device access or an existing-device exit node, not a public multi-user REBEL exit service. Cloudflare free web products do not supply a general-purpose VPN exit VM.

## ADR-004: Core uses the WireGuard CLI boundary

`src/core/wireguard.js` delegates key generation to the installed, maintained `wg` executable rather than reimplementing Curve25519. Client private keys are inputs to config creation and are never registered in the peer registry. The registry holds public keys, assigned tunnel addresses, labels, timestamps, and revocation state only. A future server-side agent can persist this model behind authenticated, audited actions.

## ADR-005: Single-process local management backend

The initial control plane is a dependency-minimal Node HTTP service with versioned routes and SQLite. It is intentionally loopback-bound, single-owner, and default-deny for infrastructure work. The SQLite schema enforces unique public keys and `(server_id, assigned_ip)` pairs. Provisioning records `PENDING` before adapter execution, reaches `ACTIVE` only after success, and records `FAILED` or `REVOCATION_PENDING` on a truthful failure path. A future privileged server agent must expose a narrow authenticated protocol, not generic shell execution.

## ADR-006: Same-origin frontend boundary

The Next.js application exposes an allow-listed Route Handler for actual management API paths, forwarding the opaque HttpOnly cookie and CSRF header while keeping the loopback backend address server-side. A lightweight Next proxy performs an optimistic missing-cookie redirect only; it is not an authorisation authority. The backend's `/auth/me` remains authoritative for invalid or expired sessions.

## ADR-007: SSH-restricted infrastructure agent

The API remains unprivileged and talks to an authorised WireGuard host through native OpenSSH. Strict host-key checking and an explicit per-server fingerprint prevent trust-on-first-use. The remote command is a fixed root-owned agent exposed through a narrow sudoers rule; it validates public keys and addresses and has no command-execution operation. Peer state is persisted on the remote host and reapplied through a systemd restore unit. Reconciliation reports drift but cannot auto-delete remote peers.

