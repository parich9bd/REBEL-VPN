// swift-tools-version: 6.0
import PackageDescription
let package = Package(name: "REBELiOS", platforms: [.iOS(.v17)], products: [.library(name: "REBELiOS", targets: ["REBELiOS"])], dependencies: [.package(path: "../../packages/apple-core")], targets: [.target(name: "REBELiOS", dependencies: [.product(name: "RebelAppleCore", package: "apple-core")])])
