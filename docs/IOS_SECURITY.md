# iOS security

iOS reuses the shared Keychain interface and does not permit a fallback to UserDefaults, plaintext files or logs for credentials. Raw profile URI material is treated as a secret and must be discarded after Keychain storage and typed configuration generation.

Subscription fetching remains disabled. No iOS code creates routes, DNS changes, packet tunnel settings, or a local proxy listener. These controls require a reviewed entitlement-gated runtime layer.
