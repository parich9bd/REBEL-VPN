# Connection profiles

The profile parser returns public metadata separately from secrets. Metadata may be persisted by a future profile repository; credentials, WireGuard private keys and subscription tokens must only enter a platform secret store. They must not be placed in the control-plane SQLite database, audit events, browser storage, telemetry or diagnostics.

For the current web application, import and connect controls remain intentionally absent: a browser is not an acceptable secret boundary or tunnel host. Native macOS/iOS clients should use Keychain access groups, user authorisation and a `NEPacketTunnelProvider` bridge. Profile displays must use `redactProfile` and never reconstruct a URI.

The current parser rejects unknown VLESS parameters rather than silently downgrading the user’s intent. REALITY requires `pbk`; WebSocket requires a path. Imported WireGuard text must contain both Interface and Peer material. This is a compatibility floor, not a claim that all provider-generated profiles work.

An Xray configuration may be compiled in memory only after this validation. Compilation does not persist a raw URI, does not activate the profile and does not make an engine available.

Subscription previews pass through the same parser and show only redacted material. A successful preview never activates a profile or changes connection state.
