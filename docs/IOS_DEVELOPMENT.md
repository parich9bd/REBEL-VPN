# iOS development

Required owner-provided prerequisites: full Xcode compatible with the target OS, an iOS SDK, an Apple signing team/profile, and a device or simulator. After selecting full Xcode, open or generate an Xcode project that includes `apps/ios` and `packages/apple-core`; build for an iOS simulator before attempting device signing.

Do not install Xcode automatically in this project. The current host has Swift 6.4.2 and Command Line Tools only; `xcodebuild` reports that full Xcode is required and no signing identity is available.
