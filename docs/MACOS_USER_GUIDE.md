# REBEL for macOS — development guide

REBEL for macOS is an **application-level proxy**. It does not configure a system VPN, system proxy, route, DNS, firewall or NetworkExtension tunnel.

The native client presents Connection, Profiles, Import, Diagnostics and Settings as focused consumer VPN screens. Its central control reflects only the real local lifecycle: disconnected, starting, listener ready or failed. A listener-ready state is not a claim of verified remote traffic or system VPN protection.

## Development-only runtime setup

Full Xcode is required to build and launch the SwiftUI application. In a repository checkout, the app safely discovers the installed `node`, this repository's `scripts/rebel-proxy.js`, and the pinned Xray path. These paths remain visible and editable in Settings as non-secret metadata. The app never sends a profile URI as a process argument: it reads the credential from Keychain and writes it only to the CLI child's stdin.

1. Build a locally launchable development bundle: `./scripts/build-macos-app.sh`.
2. Launch it: `open apps/macos/.build/REBEL.app`.
3. In **Settings**, confirm the auto-discovered paths; correct only an unavailable development dependency.
   For the controlled local TLS fixture only, provide its explicit absolute CA file in **Optional trusted CA file**. REBEL accepts only a regular absolute file and keeps TLS hostname verification enabled; do not set it for an untrusted source.
4. In **Import**, paste a supported VLESS TLS or REALITY URI, give it a name, and choose **Validate and import**. The URI is stored in Keychain; UserDefaults contains only non-secret metadata.
5. In **Profiles**, select, rename, favourite or delete a profile. Deletion removes its associated Keychain credential before metadata.
6. In **Connection**, press **Connect**. `LISTENER_READY` means only that the owned loopback SOCKS process started. It does not mean remote internet traffic is verified.
7. Press **Disconnect** before closing the app. An unexpected child exit is reported as failed, never as connected.

For a genuine remote verification, an authorised profile and the separate explicit CLI diagnostic workflow are still required. Do not copy profiles into source control, crash reports, browser storage or chat.

The generated `.app` is an ad-hoc-signed development bundle only. It is not notarised, sandboxed, App Store ready or a system VPN.
