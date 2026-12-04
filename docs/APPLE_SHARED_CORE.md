# Shared Apple core

`packages/apple-core` is the single Swift implementation of VLESS TLS/REALITY validation, profile metadata, evidence-based state, Keychain storage interfaces, profile repository and redaction. The macOS package consumes it through a local SwiftPM dependency; the iOS package declares the same dependency.

The shared core deliberately contains no desktop process APIs, engine binaries, NetworkExtension control or routing mutations. Those belong to platform-specific, entitlement-gated layers.

`ProfileRepository` stores raw secret material through an injected `SecretStore` before metadata admission. It checks duplicates first and removes the newly written secret if metadata persistence fails. Profile deletion removes the associated credential before metadata. Production metadata persistence remains intentionally unconfigured rather than silently using a plaintext store.

Subscription parsing is not duplicated into Swift because network refresh remains disabled. Native clients must use the same bounded import/preview contract before a platform-specific, destination-pinned transport is approved.
