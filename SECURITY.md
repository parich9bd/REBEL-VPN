# Security

## Threat model

Protect device private keys, VPN configurations, management sessions, and server access from network observers, unauthorised users, compromised browsers, and accidental repository exposure. REBEL does not log browsing activity.

## Current controls

- WireGuard keys are generated only on the server with `umask 077` and stored mode `0600`.
- Secret-bearing file patterns and `.env` are ignored by Git.
- Provisioning validates operator-controlled interface, port, network, address, and DNS inputs before placing them in `wg-quick` hook commands; firewall hooks are idempotent.
- No management HTTP API exists yet; consequently no privileged network operation is internet-exposed.

## Required before a control plane ships

- Argon2id password hashing or external identity provider; secure, rotating server-side sessions; CSRF protection; rate limits; audit events.
- Per-device keypairs generated device-side where the client platform supports it; revocation and configuration expiry.
- Firewall rules, OS patching, non-root administration, backup/restore and incident response runbooks.
- IPv6 and DNS behaviour must be explicitly configured and tested; do not claim leak protection beforehand.

## Known network policy

The generated initial client profile is IPv4-only (`0.0.0.0/0`). This avoids pretending to provide IPv6 protection; an IPv6-capable client can still use its normal IPv6 path. IPv6 traffic policy and leak testing remain required work before a full-tunnel privacy claim.

## Reporting

Do not post credentials or proof-of-concept details publicly. Report vulnerabilities privately to the project owner with reproduction steps and impact.

