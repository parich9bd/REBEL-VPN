// swift-tools-version: 6.0
import PackageDescription
let package = Package(name: "RebelAppleCore", platforms: [.macOS(.v14), .iOS(.v17)], products: [.library(name: "RebelAppleCore", targets: ["RebelAppleCore"])], targets: [.target(name: "RebelAppleCore"), .testTarget(name: "RebelAppleCoreTests", dependencies: ["RebelAppleCore"])])
