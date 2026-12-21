// swift-tools-version: 5.9
//
//  Package.swift
//  RIVA
//
//  WHY THIS EXISTS
//  ---------------
//  The Xcode project (`RIVA.xcodeproj`) is the shipping artifact. This package
//  exists so the foundation — tokens, currency formatting, date decoding,
//  networking, keychain, refresh coordination — can be compiled and TESTED from
//  the command line with `swift test`.
//
//  That matters on this machine: Xcode is not installed, only the Command Line
//  Tools. Without this manifest the tests would be unverifiable claims. With it,
//  they are real.
//
//  The package builds for macOS so the test host can run. The app target in the
//  Xcode project builds for iOS 17. Both compile the same `RIVA/` sources.
//

import PackageDescription

let package = Package(
    name: "RIVA",
    platforms: [
        .iOS(.v17),
        .macOS(.v14),
    ],
    products: [
        .library(name: "RIVACore", targets: ["RIVACore"]),
    ],
    targets: [
        .target(
            name: "RIVACore",
            path: "RIVA",
            exclude: [
                // App entry point and SwiftUI-only view code are compiled by the
                // Xcode target, not by this package. Keeping them out of the
                // package avoids pulling the app lifecycle into a test host.
                "App",
                "Resources",
            ],
            sources: [
                "DesignSystem",
                "Core",
            ]
        ),
        .testTarget(
            name: "RIVATests",
            dependencies: ["RIVACore"],
            path: "RIVATests"
        ),
    ]
)
