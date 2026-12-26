# Security

- OpenVPN Connect controls select only macOS services reported with its provider identifier and pass the service UUID to `scutil`; REBEL does not read profile secrets. The same controller powers the Connection screen, sidebar and Menu Bar. Profile 95 was live-tested for connect/disconnect, route and DNS restoration; this is bounded operational evidence, not a claim of continuous traffic, routing, DNS or leak safety.

- Tunnelblick integration uses its public AppleScript interface and requires macOS Automation permission. Tunnelblick owns its profiles and credentials; its reported state does not establish traffic, routing or DNS evidence. Network changes require explicit owner approval.

## Threat model

Protect device private keys, VPN configurations, management sessions, and server access from network observers, unauthorised users, compromised browsers, and accidental repository exposure. REBEL does not log browsing activity.

## Current controls

- WireGuard keys are generated only on the server with `umask 077` and stored mode `0600`.
- Secret-bearing file patterns and `.env` are ignored by Git.
- Provisioning validates operator-controlled interface, port, network, address, and DNS inputs before placing them in `wg-quick` hook commands; firewall hooks are idempotent.
- The management API is loopback-only by default, uses HMAC-indexed opaque HttpOnly sessions, `SameSite=Strict` cookies, CSRF tokens, generic login errors, a bounded login rate limit, and sanitised audit metadata.
- The API has no arbitrary command route and defaults to an explicitly unavailable infrastructure adapter.
- The Next.js web app proxies only explicit `/api/v1` contract paths, forwards only the cookie/content-type/CSRF headers needed by the backend, and blocks unknown proxy targets. It contains no backend secret in client-visible configuration.
- SSH infrastructure mode requires an identity file outside the repository with restrictive permissions and a dedicated verified `known_hosts` file. OpenSSH uses strict host-key verification and the adapter sends only fixed agent operations with validated inputs.
- The external-engine runtime requires an explicit absolute executable path, never invokes a shell, writes temporary JSON configuration mode `0600`, binds proxy listeners only to loopback, terminates only its owned child process, and removes temporary resources. It never changes host routes, DNS or system proxy settings.
- The operational proxy CLI accepts a VLESS profile only on standard input, never as an argument or in output. It reports a redacted profile, runs only in the foreground and performs engine-native configuration validation before binding its loopback SOCKS listener. A supplied local CA file is an explicit absolute regular file used for TLS verification only; `allowInsecure` remains false.
- External profile secrets remain outside the management SQLite database and API. The prototype has no browser secret import or engine execution endpoint.
- The native macOS core uses Keychain items with `WhenUnlockedThisDeviceOnly`; failure prevents import rather than falling back to plain storage. The SwiftUI app persists only non-secret profile metadata in UserDefaults.
- The native adapter accepts a development TLS trust anchor only as an explicit absolute regular file and forwards it only to the reviewed CLI; it never enables insecure TLS. This supports controlled loopback verification without weakening production trust checks.
- Apple profile lifecycle is now shared: duplicate detection precedes secret write, metadata-save failures roll back the new secret, and explicit deletion removes the linked credential. Shared code has no desktop process or NetworkExtension control path.
- Packet inspection is transport-neutral and fail-closed for malformed IPv4/IPv6 frames. Its pump has an explicit lifecycle and closes its injected writer once; it creates no TUN interface, socket, route, DNS resolver or Xray process. Future `packetFlow` bridging remains entitlement-gated and must preserve these boundaries.
- Packet input is copied to zero-based `Data` before indexed parsing, and non-initial IPv4 fragments are not classified as DNS by payload bytes. This is structural inspection, not full packet or checksum validation.
- The offline OpenVPN inspector rejects unknown directives, scripts, plugins and external credential/certificate references; it requires an inline CA and `remote-cert-tls server`. It is not a complete OpenVPN parser, certificate validator, or execution authorisation boundary.
- OpenVPN file import reads at most 262145 bytes, stores accepted contents in Keychain, and records only non-secret metadata. OpenVPN username/password credentials use a separate Keychain account, reject line breaks/NULs, are never passed in argv, and are materialised only as an owned 0600 temporary file. Profile deletion removes both secrets. Execution remains disabled: no authorised privileged daemon/XPC lifecycle exists yet.
- The only evaluated privileged mechanism is macOS 13+ `SMAppService.daemon` with a bounded XPC contract. `SMJobBless`, setuid tools, `sudo` launch paths and arbitrary privileged command execution are out of scope. See `docs/MACOS_PRIVILEGED_EXECUTION.md`.
- Subscription import is offline-only. It applies strict size/format limits, redacts previews and rejects local/private URL forms, but cannot be treated as DNS-rebinding-safe fetching. No subscription URL is stored by the management backend or forwarded through its API.
- The transport foundation resolves all answers, rejects mixed/private results, pins one public address for the request and compares the remote socket address. It retains TLS hostname verification and rejects redirects. It is not exposed through the backend and has no authorised external integration evidence yet.

## Required before a control plane ships

- Argon2id password hashing or external identity provider; secure, rotating server-side sessions; CSRF protection; rate limits; audit events.
- Per-device keypairs generated device-side where the client platform supports it; revocation and configuration expiry.
- Firewall rules, OS patching, non-root administration, backup/restore and incident response runbooks.
- IPv6 and DNS behaviour must be explicitly configured and tested; do not claim leak protection beforehand.

## Known network policy

The generated initial client profile is IPv4-only (`0.0.0.0/0`). This avoids pretending to provide IPv6 protection; an IPv6-capable client can still use its normal IPv6 path. IPv6 traffic policy and leak testing remain required work before a full-tunnel privacy claim.

## Database and authentication limits

The macOS menu bar uses the same local proxy runtime and Keychain-backed profile selection as the main window. An active listener is not evidence of a system VPN or verified traffic.

SQLite migrations are versioned and never reset an existing database. Node's bundled SQLite module is currently labelled experimental by Node 24; it is used to avoid an unreviewed native dependency for this single-owner MVP. Treat a Node SQLite stability change as a release blocker and reassess before production deployment.

The interactive owner-password utility accepts the new password only through a TTY, requires at least 15 characters, uses the existing scrypt password hashing parameters, updates only the single owner record, and expires that owner's sessions in place. It can bootstrap an owner only when the users table is empty; it refuses ambiguous or inconsistent owner states.

## Infrastructure limits

The restricted agent is designed for an explicitly authorised server only. It is not installed or reachable in this workspace. Agent health is management-path evidence, not VPN-client connectivity evidence. Unexpected remote peers are reported by reconciliation and are never auto-deleted.

## Reporting

OpenVPN Connect remains the owner of its registered profiles and credentials. REBEL stores service selection, local display aliases and favourites as non-secret preferences; removing a Connect profile is performed in Connect. macOS service status alone is not evidence of protected traffic or DNS.

Endpoint geolocation can disclose a server IP and the requesting network address to the geolocation provider. The authorised one-time lookup sent only resolved public IPs over HTTPS to IPWHOIS; REBEL retains only approximate locations and does not automatically query the provider. Location is not a verified VPN exit.
Custom aliases are user-supplied names, not evidence of endpoint or exit location; they do not overwrite cached location metadata.
Traffic statistics require an unambiguous macOS service-to-utun mapping. They do not use aggregate system traffic and do not establish exit, routing or DNS protection. Counter resets or missing attribution clear observed totals.

Do not post credentials or proof-of-concept details publicly. Report vulnerabilities privately to the project owner with reproduction steps and impact.

