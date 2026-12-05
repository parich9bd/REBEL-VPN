# REBEL for macOS — development guide

REBEL for macOS is an **application-level proxy**. It does not configure a system VPN, system proxy, route, DNS, firewall or NetworkExtension tunnel.

## Development-only runtime setup

Full Xcode is required to build and launch the SwiftUI application. The app expects three explicit absolute paths in Settings: an owner-reviewed `node` executable, this repository's `scripts/rebel-proxy.js`, and the verified Xray executable. These paths are non-secret metadata. The app never sends a profile URI as a process argument: it reads the credential from Keychain and writes it only to the CLI child's stdin.

1. Build with full Xcode selected: `cd apps/macos && swift build --product REBEL`.
2. Launch the built development product from Xcode or SwiftPM.
3. In **Settings**, enter the three absolute development paths.
4. In **Import**, paste a supported VLESS TLS or REALITY URI, give it a name, and choose **Validate and import**. The URI is stored in Keychain; UserDefaults contains only non-secret metadata.
5. In **Profiles**, select, rename or favourite a profile.
6. In **Connection**, press **Connect**. `LISTENER_READY` means only that the owned loopback SOCKS process started. It does not mean remote internet traffic is verified.
7. Press **Disconnect** before closing the app. An unexpected child exit is reported as failed, never as connected.

For a genuine remote verification, an authorised profile and the separate explicit CLI diagnostic workflow are still required. Do not copy profiles into source control, crash reports, browser storage or chat.
