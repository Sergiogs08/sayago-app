#!/bin/sh
# Prueba la lógica de iOS en Linux, con el compilador oficial de Swift en Docker. En un Mac basta con `swift test`.
set -e; D=$(cd "$(dirname "$0")" && pwd); T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
mkdir -p "$T/Sources" "$T/Tests"; cp -r "$D/ios/Sources/SaludNucleo" "$T/Sources/"; cp -r "$D/ios/Tests/SaludNucleoTests" "$T/Tests/"; cp -r "$D/casos" "$T/"
printf '// swift-tools-version: 5.9\nimport PackageDescription\nlet package = Package(name: "Nucleo", targets: [.target(name: "SaludNucleo"), .testTarget(name: "SaludNucleoTests", dependencies: ["SaludNucleo"])])\n' > "$T/Package.swift"
docker run --rm --network none -v "$T:/p" -w /p -e CASOS=/p/casos "${SWIFT:-swift:6.2}" swift test 2>&1
