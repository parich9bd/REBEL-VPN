# Apple readiness

macOS and iOS clients should use `NEPacketTunnelProvider`, not direct route-table manipulation. The extension configures virtual addresses, DNS, IPv4/IPv6 included and excluded routes, MTU and lifecycle through NetworkExtension. It requires the Network Extension entitlement and a real Apple signing/provisioning workflow.

The native bridge owns secrets in Keychain, starts the selected engine only after native validation, applies DNS/routes atomically and returns evidence-based status to the UI. A web app may manage redacted metadata but cannot create a system tunnel or prove a connection.
