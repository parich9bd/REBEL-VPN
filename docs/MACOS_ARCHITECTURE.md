# macOS architecture

`apps/macos` is a dependency-free Swift Package workspace. `RebelCore` contains profile validation, Keychain secret storage contracts and evidence-based connection state. `RebelApp` is a SwiftUI shell with Connection, Profiles, Import, Diagnostics and Settings screens, enabled only when full Xcode is installed.

Since Phase 10, `RebelCore` is a compatibility re-export of `packages/apple-core`, so macOS and iOS no longer carry independent profile/security implementations.

The app does not duplicate the JavaScript server control plane and does not expose a localhost command API. A future native runtime will invoke a reviewed explicit engine path directly with typed configuration, retaining the existing process boundary.

Metadata is held separately from imported raw credentials. The SwiftUI import workflow writes the raw source only to `KeychainSecretStore` before adding metadata; it has no insecure fallback. `PreferencesMetadataStore` persists only Codable profile metadata (name, endpoint, transport, compatibility and favourite state) in UserDefaults, never the URI or secret. The shared `ProfileRepository` handles duplicate detection, rollback, rename, favourite and deletion lifecycle.

The native adapter invokes the already-reviewed Node CLI through `Process` with absolute paths and structured arguments. It sends the Keychain URI only through child stdin, so it does not duplicate Xray compilation, temporary-config or process-ownership logic in Swift. This is a development integration boundary; App Sandbox, bundling and signing require a separate Xcode distribution review.
