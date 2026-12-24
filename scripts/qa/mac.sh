#!/usr/bin/env bash
# Only open the development .app built from source in this job. Never a downloaded DMG.
set -euo pipefail
[[ $RUNNER_ENVIRONMENT == github-hosted && $RUNNER_OS == macOS ]]
app="$PWD/src-tauri/target/$EXPECTED_ARCH-apple-darwin/release/bundle/macos/VENKY Code.app"
if [[ $EXPECTED_ARCH == arm64 ]]; then
  app="$PWD/src-tauri/target/aarch64-apple-darwin/release/bundle/macos/VENKY Code.app"
fi
codesign --verify --strict --deep "$app"
open -n "$app"
swift - "$app" <<'SWIFT'
import AppKit
import CoreGraphics
let url = URL(fileURLWithPath: CommandLine.arguments[1]).standardizedFileURL
for _ in 0..<40 {
    Thread.sleep(forTimeInterval: 1)
    guard let app = NSWorkspace.shared.runningApplications.first(where: {
        $0.bundleURL?.standardizedFileURL.path == url.path
    }), app.isFinishedLaunching else { continue }
    let pid = app.processIdentifier
    let list = CGWindowListCopyWindowInfo(.optionOnScreenOnly, kCGNullWindowID) as? [[String: Any]] ?? []
    guard list.contains(where: {
        ($0["kCGWindowOwnerPID"] as? Int32) == pid && ($0["kCGWindowLayer"] as? Int) == 0
    }) else { continue }
    print("Development window observed on PID", pid)
    Thread.sleep(forTimeInterval: 6)
    guard !app.isTerminated else { exit(2) }
    let ps = Process()
    ps.executableURL = URL(fileURLWithPath: "/bin/ps")
    ps.arguments = ["-p", String(pid), "-o", "pid,etime,%cpu,rss"]
    try ps.run()
    ps.waitUntilExit()
    guard app.terminate() else { exit(3) }
    for _ in 0..<20 {
        Thread.sleep(forTimeInterval: 0.5)
        if app.isTerminated { print("Normal termination observed"); exit(0) }
    }
    exit(4)
}
print("No on-screen development window observed")
exit(1)
SWIFT
