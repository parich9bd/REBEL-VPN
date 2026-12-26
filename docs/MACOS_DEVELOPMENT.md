# macOS development

Prerequisites: macOS 14+, Swift 6 and full Xcode for the SwiftUI executable target. On the verified development Mac, Xcode 27.3, Swift 6.4.4, macOS 27.2.1, arm64 and the macOS 27.3 SDK are available. `xcodebuild -checkFirstLaunchStatus` exits 0. This does not install a signing identity or permit Network Extension development: Packet Tunnel testing still requires an enrolled Apple Developer Program team and matching entitlements/profiles.

Run the portable core tests:

```sh
cd apps/macos
swift test
```

Build the SwiftUI app with `swift build --product REBEL`, or make and launch the local development bundle with `./scripts/build-macos-app.sh && open apps/macos/.build/REBEL.app`. See `MACOS_USER_GUIDE.md` for the development runtime-path workflow. Do not interpret a successful build as distribution signing, VPN traffic, NetworkExtension or remote-connectivity verification.

For concurrent local development, REBEL uses web port `3000` and API port `3002`; keep Vybern on `3001`.
