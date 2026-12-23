# REBEL VPN

**Freedom Without Borders.** A security-first VPN engineering project for a web control plane and Apple clients.

REBEL does not claim a working public VPN until a remote WireGuard server has been provisioned and routing, DNS, and public-exit-IP tests have passed. The browser dashboard is deliberately deferred until the VPN core has evidence.

## Current state

- A hardened, idempotent Ubuntu WireGuard bootstrap script is implemented.
- Configuration validation is implemented and tested locally.
- A local SQLite-backed management API supports single-owner authentication and auditable server/device lifecycle records.
- A Next.js management workspace integrates with that API through a same-origin, allow-listed route boundary.
- The external-engine foundation can discover an explicit Xray path, compile strict VLESS TLS/REALITY loopback-proxy configuration, and supervise only its own local process; no engine is installed or trusted on this Mac.
- A native macOS SwiftPM core and SwiftUI source workspace exist under `apps/macos`; core tests pass with Command Line Tools, while a signed/visual application build requires full Xcode.
- Shared Apple security/profile code lives in `packages/apple-core`; iOS SwiftUI source is under `apps/ios`, but neither an iOS build nor Packet Tunnel capability is claimed.
- Subscription content can be validated locally with strict size, format and duplicate controls. Network subscription refresh remains disabled pending a destination-pinned HTTPS transport.
- A destination-pinned HTTPS transport foundation is present and unit-tested; application refresh remains disabled until controlled TLS and credential-storage verification complete.
- Controlled local VLESS/TLS traffic and the foreground Xray local-proxy CLI are verified. No authorised remote VLESS profile, remote exit, system-wide DNS protection or system VPN has been verified.

## Quick start

```sh
npm test
npm run validate:wg -- path/to/client.conf
bash tests/integration/wireguard-tunnel.sh
REBEL_OWNER_EMAIL=owner@example.com REBEL_OWNER_PASSWORD='15-or-more-unique-characters' npm run start:api
npm run dev:web
```

The REBEL web workspace uses port `3000` and its API uses port `3002` by default, keeping port `3001` available for the local Vybern project. Override only with `PORT` and `REBEL_BACKEND_URL` together.

To reset the existing owner password (or bootstrap the first owner for an existing database with no users), run `npm run reset:owner-password` from an interactive terminal. The utility does not accept a password argument, expires that owner's existing sessions, and does not reset or delete database records.

For the server bootstrap procedure and required human actions, see [docs/WIREGUARD_DEPLOYMENT.md](docs/WIREGUARD_DEPLOYMENT.md).
The isolated Linux integration test is documented in [docs/LOCAL_INTEGRATION.md](docs/LOCAL_INTEGRATION.md).
See [docs/API.md](docs/API.md) for secure local API setup and contract details.
See [docs/WEB.md](docs/WEB.md) for the frontend architecture and local workflow.
See [docs/ZERO_COST_INFRASTRUCTURE.md](docs/ZERO_COST_INFRASTRUCTURE.md) and [docs/FIRST_CONNECTION.md](docs/FIRST_CONNECTION.md) for the evidence-based path to the first real tunnel.
See [docs/ENGINE_RUNTIME.md](docs/ENGINE_RUNTIME.md) and [docs/ENGINE_VERIFICATION.md](docs/ENGINE_VERIFICATION.md) for engine safety and current evidence.
See [docs/REMOTE_CONNECTION_GUIDE.md](docs/REMOTE_CONNECTION_GUIDE.md) for the secure owner-only remote-profile workflow.
The native macOS application development workflow is documented in [docs/MACOS_USER_GUIDE.md](docs/MACOS_USER_GUIDE.md); it is an application proxy, not a system VPN.

