# Apple readiness

macOS and iOS clients should use `NEPacketTunnelProvider`, not direct route-table manipulation. The extension configures virtual addresses, DNS, IPv4/IPv6 included and excluded routes, MTU and lifecycle through NetworkExtension. It requires the Network Extension entitlement and a real Apple signing/provisioning workflow.

The native bridge owns secrets in Keychain, starts the selected engine only after native validation, applies DNS/routes atomically and returns evidence-based status to the UI. A web app may manage redacted metadata but cannot create a system tunnel or prove a connection.

The Phase 08 desktop runtime is local-proxy-only and cannot be embedded in an iOS app by implication. Full Xcode, signing identities and NetworkExtension entitlement evidence remain absent.

Phase 09 confirms Swift 6.4.2 and Command Line Tools on arm64 macOS, with no full Xcode application, no `xcodebuild` availability and zero valid signing identities. SwiftPM core tests are possible; SwiftUI executable, entitlement and physical-device verification remain blocked.

Phase 10 shares the portable core between macOS and iOS source. Apple’s Packet Tunnel APIs require the Network Extension entitlement and a Provider extension that actually moves packets. A free Apple Account’s Personal Team does not support Network Extensions; an enrolled Apple Developer Program team, matching development certificates and provider/app provisioning profiles are the minimum owner prerequisites. No entitlement, app group, provider target, route/DNS configuration or simulated VPN capability is present here.
