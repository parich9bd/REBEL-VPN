# REBEL VPN

**Freedom Without Borders.** A security-first VPN engineering project for a web control plane and Apple clients.

REBEL does not claim a working public VPN until a remote WireGuard server has been provisioned and routing, DNS, and public-exit-IP tests have passed. The browser dashboard is deliberately deferred until the VPN core has evidence.

## Current state

- A hardened, idempotent Ubuntu WireGuard bootstrap script is implemented.
- Configuration validation is implemented and tested locally.
- No remote server, tunnel, Apple app, or restricted-network connectivity has been verified.

## Quick start

```sh
npm test
npm run validate:wg -- path/to/client.conf
bash tests/integration/wireguard-tunnel.sh
```

For the server bootstrap procedure and required human actions, see [docs/WIREGUARD_DEPLOYMENT.md](docs/WIREGUARD_DEPLOYMENT.md).
The isolated Linux integration test is documented in [docs/LOCAL_INTEGRATION.md](docs/LOCAL_INTEGRATION.md).

