<p align="center">
  <img src="branding/master.png" alt="REBEL VPN logo" width="170">
</p>

<h1 align="center">REBEL VPN</h1>
<p align="center"><strong>Freedom Without Borders.</strong></p>
<p align="center">A native macOS VPN companion and an evolving, security-conscious networking platform.</p>

REBEL brings connection controls, profile management and live tunnel statistics together in a focused macOS interface. The current development app works with **OpenVPN Connect** for OpenVPN connections; an independent VPN engine and iOS tunnel are future goals. Alongside the client, the repository contains a single-owner management API, a web workspace and WireGuard infrastructure tooling.

> **Development status:** REBEL is not yet a standalone VPN product. A reported connection or interface counter does not independently verify public exit IP, routing, DNS or leak protection.

## The macOS experience

### Connection and live traffic

The dashboard reports macOS connection status and, when the active service can be unambiguously matched to a tunnel interface, shows observed download and upload rates in a rolling chart. Totals cover traffic observed by REBEL; metrics are unavailable when attribution is uncertain.

![REBEL connection dashboard with a real live tunnel traffic chart](docs/screenshots/connection.png)

### Profiles and server locations

Select registered OpenVPN Connect profiles, assign local display names and favourites, and keep the selection in sync throughout the app. Geographic labels describe approximate endpoint locations; custom names are explicitly marked unverified and neither represents a verified VPN exit.

![REBEL Profiles screen showing server locations and custom aliases](docs/screenshots/profiles.png)

### Menu bar

REBEL’s monochrome menu-bar mark provides access to shared server selection, connection controls and available traffic statistics.

<img src="docs/screenshots/menu-bar.png" alt="REBEL’s monochrome macOS menu-bar icon" width="72">

### Settings and diagnostics

Manage provider controls and inspect available runtime evidence without mistaking a listener or profile record for a verified tunnel.

![REBEL Settings screen with OpenVPN Connect controls](docs/screenshots/settings.png)

![REBEL Diagnostics screen showing runtime and traffic verification status](docs/screenshots/diagnostics.png)

Screenshots are from the development app. The chart shows a real, temporary OpenVPN session; connection and traffic state will depend on your own environment.

## What is implemented

- **OpenVPN Connect integration:** Select registered macOS VPN services, request connect or disconnect, and view macOS-reported status. OpenVPN Connect owns its profiles and credentials.
- **Profiles:** Import compatible `.ovpn` files into REBEL, hand files off to OpenVPN Connect for confirmation, and use local aliases and favourites. Experimental VLESS profiles are kept separate.
- **Live statistics:** A native Swift Charts view samples service-associated tunnel-interface counters when attribution is available. Counter resets, interface changes and disconnections clear the observed history.
- **macOS interface:** Connection, Profiles, Import, Diagnostics and Settings screens, plus a compact menu-bar control. The selected OpenVPN service persists across restarts.
- **Experimental application proxy:** An external Xray-based VLESS TLS/REALITY workflow and controlled local tests; this is distinct from a system-wide VPN.
- **Management foundation:** A single-owner Node.js API, a Next.js web workspace and WireGuard provisioning and validation tooling.

## Architecture and stack

| Area | Technology | Responsibility |
| --- | --- | --- |
| macOS client | Swift, SwiftUI, Swift Charts, SystemConfiguration | Native interface, service selection and attributable tunnel counters |
| OpenVPN data plane | OpenVPN Connect | Third-party profile, credential and VPN connection management |
| Apple shared core | Swift packages, Keychain | Profile validation, metadata and local secret storage |
| Web control plane | Next.js, React, TypeScript, Node.js, SQLite | Single-owner management workspace and API |
| Infrastructure | WireGuard, shell and Node.js tooling | Configuration validation and reviewed server provisioning |
| Experimental proxy | Xray, VLESS TLS/REALITY | Separately managed loopback application-proxy experiments |

The web control plane and VPN data-plane operations remain separate. See [macOS architecture](docs/MACOS_ARCHITECTURE.md), [API documentation](docs/API.md), and [engine runtime](docs/ENGINE_RUNTIME.md) for implementation details.

## Build and develop

### macOS app

Requirements: macOS 14 or later, Swift 6 and full Xcode for the SwiftUI app. Install [OpenVPN Connect](https://openvpn.net/client/macos/) separately and import a provider-issued profile there to use its connection controls.

```sh
git clone https://github.com/parich9bd/REBEL-VPN.git
cd REBEL-VPN
swift test --package-path packages/apple-core
swift test --package-path apps/macos
./scripts/build-macos-app.sh
open apps/macos/.build/REBEL.app
```

The script creates an **ad-hoc-signed development bundle**, not a notarised distribution. Apple Network Extension development and physical-device testing require the appropriate Apple Developer membership, signing and entitlements. Some older guides describe the experimental application-proxy workflow; see [progress](REBEL_PROGRESS.md) for the current integration status.

### API and web workspace

Node.js 22 or later is required. Install dependencies and run the test suite:

```sh
npm ci
npm test
npm run typecheck:web
```

For local API configuration, authentication and the web workspace, follow [API setup](docs/API.md) and [web development](docs/WEB.md). For reviewed infrastructure setup, see [WireGuard deployment](docs/WIREGUARD_DEPLOYMENT.md). Never commit production environment files, private keys or generated client configurations.

## Security and privacy

- REBEL does not implement its own cryptography or expose privileged network commands through the web API.
- Locally imported profile secrets belong in macOS Keychain; OpenVPN Connect manages its own credentials. Profile configurations and tokens should stay out of Git and logs.
- Tunnel-interface counters are only shown when the active service can be associated with an interface. They are not proof of encrypted traffic, DNS safety or a particular exit location.
- Endpoint locations are approximate and cached locally. Custom aliases are user-provided labels, not location evidence.
- Infrastructure provisioning is privileged work: review changes, use least privilege and maintain an explicit rollback plan.

Read [SECURITY.md](SECURITY.md) for the threat model, current security decisions and private reporting guidance.

## Current limitations

- OpenVPN connectivity currently depends on **OpenVPN Connect** and its macOS VPN services; REBEL does not yet provide its own OpenVPN data plane.
- Independent public-exit, routing, DNS, IPv6 leak and kill-switch guarantees are not established. macOS service status and interface counters are narrower evidence.
- Observed traffic totals and duration do not reconstruct an earlier session after REBEL starts or counters reset.
- The iOS workspace is a development foundation, not a released or verified Packet Tunnel client. Subscription network refresh remains disabled pending the documented transport and credential checks.
- The development app is not notarised or App Store ready. Some existing technical guides describe earlier stages of the project; the [progress log](REBEL_PROGRESS.md) records newer work.

## Roadmap

1. Establish an independently managed VPN engine with a reviewed lifecycle, real tunnel tests and clear control-plane boundaries.
2. Verify routing, DNS, IPv6 and public-exit behaviour in authorised environments before making protection claims.
3. Develop an iOS Packet Tunnel using shared platform-neutral code, valid Apple entitlements and physical-device evidence.
4. Continue hardening profile management, diagnostics, deployment and distribution.

The detailed plan and evidence status live in [REBEL_ROADMAP.md](REBEL_ROADMAP.md) and [REBEL_PROGRESS.md](REBEL_PROGRESS.md).
