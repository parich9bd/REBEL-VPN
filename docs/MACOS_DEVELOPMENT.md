# macOS development

Prerequisites: macOS 14+, Swift 6 and full Xcode for the SwiftUI executable target. On this development Mac, Command Line Tools and Swift 6.4.2 are available, but `/Applications/Xcode.app`, `xcodebuild`, signing identities and iOS SDK verification are unavailable.

With the currently available CLT toolchain, run the portable core tests:

```sh
cd apps/macos
swift test
```

After installing full Xcode and selecting it with `xcode-select`, run `swift build --product REBEL` to build the SwiftUI app. See `MACOS_USER_GUIDE.md` for the development-only explicit runtime-path workflow. Do not interpret a successful core test as a visual app verification, signed build, VPN test or NetworkExtension verification.
