# macOS architecture

`apps/macos` is a dependency-free Swift Package workspace. `RebelCore` contains profile validation, Keychain secret storage contracts and evidence-based connection state. `RebelApp` is a SwiftUI shell with Connection, Profiles, Import, Diagnostics and Settings screens, enabled only when full Xcode is installed.

The app does not duplicate the JavaScript server control plane and does not expose a localhost command API. A future native runtime will invoke a reviewed explicit engine path directly with typed configuration, retaining the existing process boundary.

Metadata is held separately from imported raw credentials. The SwiftUI import workflow writes the raw source only to `KeychainSecretStore` before adding metadata; it has no insecure fallback. Current metadata persistence is intentionally not enabled, so imported profiles disappear when the prototype exits rather than being written to an unreviewed file.
