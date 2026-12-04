# iOS architecture

`apps/ios` is an iOS 17+ SwiftPM/Xcode-compatible source workspace using `RebelAppleCore`. It provides SwiftUI Connection, Profiles, Import, Diagnostics and Settings source screens. The Connection screen has no Connect control because no signed packet-processing engine exists.

The iOS target must never use desktop `Process`, embed a macOS Xray executable or expose a localhost command API. Profile import is explicit and validates the same VLESS TLS/REALITY subset as macOS. Clipboard contents are not read automatically.

The source is **not built or visually verified**: this host lacks full Xcode and an iOS SDK/simulator verification path.
