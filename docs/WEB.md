# REBEL web application

The web application lives in `apps/web` and uses Next.js App Router, React, TypeScript, and purpose-built CSS. It intentionally does not include a browser VPN connector: a website cannot establish a system-wide VPN tunnel.

## Local development

In one terminal, start the management API with an existing persistent session secret:

```sh
REBEL_OWNER_EMAIL=owner@example.com \
REBEL_OWNER_PASSWORD='a-unique-password-with-15-or-more-characters' \
REBEL_SESSION_SECRET='persist-this-in-your-secret-manager' \
npm run start:api
```

In another terminal:

```sh
npm run dev:web
```

Open `http://localhost:3000`. The frontend uses a same-origin, allow-listed Route Handler for documented `/api/v1` endpoints. `REBEL_BACKEND_URL` is server-only and defaults to `http://127.0.0.1:3001`; never make it a `NEXT_PUBLIC_*` variable.

## Current capability boundary

- Server/device records, lifecycle states, audit events, health and readiness are displayed from the actual API.
- The frontend forwards HttpOnly cookies and CSRF headers; it never stores session tokens or private keys in browser storage.
- The dashboard treats `ACTIVE` as a provisioned device record, not a live tunnel. Unavailable diagnostics remain unavailable rather than becoming zero or connected.
- Persian UI mode switches direction to RTL. It does not alter backend data or session policy.

## Validation

```sh
npm test
npm run typecheck:web
npm run build:web
```
