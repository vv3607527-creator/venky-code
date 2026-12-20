#!/usr/bin/env bash
# Capture a single owned window from a clean debug application. No full-screen fallback.
set -euo pipefail
[[ $RUNNER_OS == macOS && $RUNNER_ENVIRONMENT == github-hosted ]]
CARGO_PROFILE_DEV_DEBUG=0 cargo build --locked --manifest-path src-tauri/Cargo.toml --features tauri/custom-protocol
mkdir -p qa-images
src-tauri/target/debug/venky >"$RUNNER_TEMP/app.log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
swift - "$pid" "qa-images/mac-$(uname -m).png" <<'SWIFT'
import AppKit
import CoreGraphics
let pid = Int32(CommandLine.arguments[1])!
for _ in 0..<45 {
    Thread.sleep(forTimeInterval: 1)
    guard let app = NSRunningApplication(processIdentifier:pid), app.isFinishedLaunching else {continue}
    let list = CGWindowListCopyWindowInfo(.optionOnScreenOnly,kCGNullWindowID) as? [[String:Any]] ?? []
    guard let win = list.first(where:{
        let box = $0["kCGWindowBounds"] as? [String:Any]
        return $0["kCGWindowOwnerPID"] as? Int32 == pid && $0["kCGWindowLayer"] as? Int == 0 && (box?["Width"] as? Int ?? 0)>480
    }), let number = win["kCGWindowNumber"] as? Int else {continue}
    print("Development window on screen")
    Thread.sleep(forTimeInterval: 8)
    guard !app.isTerminated && CGPreflightScreenCaptureAccess() else {exit(2)}
    let grab = Process()
    grab.executableURL = URL(fileURLWithPath:"/usr/sbin/screencapture")
    grab.arguments = ["-x","-o","-l",String(number),CommandLine.arguments[2]]
    try grab.run()
    grab.waitUntilExit()
    exit(grab.terminationStatus)
}
exit(1)
SWIFT
ps -p "$pid" -o pid,etime,%cpu,rss
sips -g pixelWidth -g pixelHeight "qa-images/mac-$(uname -m).png"
