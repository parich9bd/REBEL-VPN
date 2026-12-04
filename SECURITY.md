# Security

## Threat model

Protect device private keys, VPN configurations, management sessions, and server access from network observers, unauthorised users, compromised browsers, and accidental repository exposure. REBEL does not log browsing activity.

## Current controls

- WireGuard keys are generated only on the server with `umask 077` and stored mode `0600`.
- Secret-bearing file patterns and `.env` are ignored by Git.
- Provisioning validates operator-controlled interface/port inputs and uses a minimal package set.
- No management HTTP API exists yet; consequently no privileged network operation is internet-exposed.

## Required before a control plane ships

- Argon2id password hashing or external identity provider; secure, rotating server-side sessions; CSRF protection; rate limits; audit events.
- Per-device keypairs generated device-side where the client platform supports it; revocation and configuration expiry.
- Firewall rules, OS patching, non-root administration, backup/restore and incident response runbooks.
- IPv6 and DNS behaviour must be explicitly configured and tested; do not claim leak protection beforehand.

## Reporting

Do not post credentials or proof-of-concept details publicly. Report vulnerabilities privately to the project owner with reproduction steps and impact.

