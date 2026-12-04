# Management API

The API binds to loopback by default and has no public registration route. Every response is JSON and uses `cache-control: no-store`.

## Startup

```sh
REBEL_OWNER_EMAIL=owner@example.com \
REBEL_OWNER_PASSWORD='a-unique-password-with-15-or-more-characters' \
REBEL_SESSION_SECRET="$(openssl rand -base64 32)" \
npm run start:api
```

The owner variables are only used if the database contains no users. In production, `REBEL_SESSION_SECRET` is mandatory. Keep these values out of shell history and never commit them.

## Endpoints

- `GET /api/v1/health`, `GET /api/v1/readiness`
- `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me`
- `GET|POST /api/v1/servers`, `GET|PATCH /api/v1/servers/:id`
- `GET /api/v1/servers/:id/health`, `GET /api/v1/servers/:id/peers`
- `GET /api/v1/servers/:id/reconciliation`
- `GET|POST /api/v1/devices`, `GET /api/v1/devices/:id`
- `POST /api/v1/devices/:id/revoke`, `GET /api/v1/devices/:id/statistics`
- `GET /api/v1/audit-events`

After login, send the session cookie and `x-csrf-token` returned by login for every mutating endpoint. `GET /auth/me` returns the current CSRF token after a page reload. Login failures are deliberately generic. The rate limit is five failed attempts per source address over 15 minutes.

## Infrastructure states

The default adapter is deliberately unconfigured. Device creation then records `FAILED` and returns `503 INFRASTRUCTURE_UNAVAILABLE`; it never claims a peer was provisioned. `ControlledTestAdapter` exists solely for automated tests and application startup rejects it outside `NODE_ENV=test`.

No endpoint accepts commands, private keys, or raw WireGuard configuration. Production server agents remain a future, least-privilege integration.

When `REBEL_INFRA_MODE=ssh` is configured, the adapter calls only the fixed server-agent operations over strict OpenSSH host-key verification. See [INFRASTRUCTURE.md](INFRASTRUCTURE.md).
