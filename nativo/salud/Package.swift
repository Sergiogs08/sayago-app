// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "SayagoSalud",
    platforms: [.iOS(.v16)],
    products: [.library(name: "SayagoSalud", targets: ["SaludPlugin"])],
    dependencies: [.package(name: "capacitor-ios", path: "../../ios/App/CapApp-SPM/symlinks/capacitor-ios")],
    targets: [
        .target(name: "SaludNucleo", path: "ios/Sources/SaludNucleo"),
        .target(name: "SaludPlugin", dependencies: ["SaludNucleo", .product(name: "Capacitor", package: "capacitor-ios")], path: "ios/Sources/SaludPlugin"),
        .testTarget(name: "SaludNucleoTests", dependencies: ["SaludNucleo"], path: "ios/Tests/SaludNucleoTests")
    ]
)
