// swift-tools-version: 6.0
import PackageDescription
import Foundation

var products: [Product] = [.library(name: "RebelCore", targets: ["RebelCore"])]
var targets: [Target] = [
  .target(name: "RebelCore", dependencies: [.product(name: "RebelAppleCore", package: "apple-core")]),
  .testTarget(name: "RebelCoreTests", dependencies: ["RebelCore"])
]
// SwiftUI macro plug-ins are supplied by full Xcode, not this host's CLT-only toolchain.
if FileManager.default.fileExists(atPath: "/Applications/Xcode.app") {
  products.append(.executable(name: "REBEL", targets: ["RebelApp"]))
  targets.append(.executableTarget(name: "RebelApp", dependencies: ["RebelCore"]))
}

let package = Package(
  name: "REBELMacOS",
  platforms: [.macOS(.v14)],
  products: products,
  dependencies: [.package(path: "../../packages/apple-core")],
  targets: targets
)
