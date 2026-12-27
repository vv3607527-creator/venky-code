#!/usr/bin/env bash
# Only open the development .app built from source in this job. Never a downloaded DMG.
set -euo pipefail
[[ $RUNNER_ENVIRONMENT == github-hosted && $RUNNER_OS == macOS ]]
app="$PWD/src-tauri/target/$EXPECTED_ARCH-apple-darwin/release/bundle/macos/VENKY Code.app"
if [[ $EXPECTED_ARCH == arm64 ]]; then
  app="$PWD/src-tauri/target/aarch64-apple-darwin/release/bundle/macos/VENKY Code.app"
fi
codesign --verify --strict --deep "$app"
fixture=$(mktemp -d /tmp/OrbitFixtureXXXXXX)
fixture=$(cd "$fixture" && pwd -P)
git init -q "$fixture"
echo baseline > "$fixture/fixture.txt"
git -C "$fixture" add fixture.txt
git -C "$fixture" -c user.name=Fixture -c user.email=qa@example.invalid commit -qm baseline
open -n "$app"
swift - "$app" "$fixture" <<'SWIFT'
import AppKit
import CoreGraphics
import ApplicationServices
import Vision
let fixture = CommandLine.arguments[2]
let frame = URL(fileURLWithPath: fixture + "/.git/owned-window.png")
struct QAError: Error {
    let reason: String
    init(_ reason: String) { self.reason = reason }
}
func exercise(_ app: NSRunningApplication) throws {
    let pid = app.processIdentifier
    let trusted = AXIsProcessTrusted()
    let input = CGPreflightPostEventAccess()
    let capture = CGPreflightScreenCaptureAccess()
    print("Preflight AX=\(trusted), post=\(input), capture=\(capture)")
    guard trusted && input && capture else { throw QAError("Hosted session lacks input or capture permission") }
    app.activate(options: [])
    Thread.sleep(forTimeInterval: 1)
    func owner() throws -> Int {
        let windows = CGWindowListCopyWindowInfo(.optionOnScreenOnly, kCGNullWindowID) as? [[String:Any]] ?? []
        guard NSWorkspace.shared.frontmostApplication?.processIdentifier == pid,
              !app.isTerminated, let window = windows.first(where: {
            let box = $0["kCGWindowBounds"] as? [String:Any]
            return $0["kCGWindowOwnerPID"] as? Int32 == pid && $0["kCGWindowLayer"] as? Int == 0 && (box?["Width"] as? Int ?? 0) > 480
        }), let number = window["kCGWindowNumber"] as? Int else { throw QAError("Missing foreground window for application PID") }
        return number
    }
    guard let source = CGEventSource(stateID:.hidSystemState) else { throw QAError("Input source unavailable") }
    func press(_ code: CGKeyCode, _ flags: CGEventFlags = []) throws {
        func send(_ key: CGKeyCode, _ down: Bool, _ modifiers: CGEventFlags) throws {
            _ = try owner()
            guard let e = CGEvent(keyboardEventSource:source, virtualKey:key, keyDown:down) else { throw QAError("Key creation failed") }
            e.flags = modifiers
            e.post(tap:.cghidEventTap)
            Thread.sleep(forTimeInterval: 0.12)
        }
        if flags.contains(.maskCommand) { try send(55,true,.maskCommand) }
        try send(code,true,flags)
        try send(code,false,flags)
        if flags.contains(.maskCommand) { try send(55,false,[]) }
        Thread.sleep(forTimeInterval: 0.9)
    }
    func paste(_ value: String) throws {
        _ = try owner()
        let board = NSPasteboard.general
        board.clearContents()
        guard board.setString(value, forType: .string) else { throw QAError("Scratch clipboard failed") }
        try press(9,.maskCommand)
    }
    func verify(_ label:String, _ sets:[[String]]) throws {
        for _ in 0..<3 {
            Thread.sleep(forTimeInterval: 1.5)
            let number = try owner()
            let cap = Process()
            cap.executableURL = URL(fileURLWithPath:"/usr/sbin/screencapture")
            cap.arguments = ["-x","-o","-l",String(number),frame.path]
            try cap.run()
            cap.waitUntilExit()
            guard cap.terminationStatus == 0 else { throw QAError("Window capture failed") }
            let ocr = VNRecognizeTextRequest()
            ocr.recognitionLevel = .accurate
            try VNImageRequestHandler(url:frame,options:[:]).perform([ocr])
            let words = (ocr.results ?? []).compactMap { $0.topCandidates(1).first?.string }.joined(separator:" ").lowercased()
            if sets.allSatisfy({ group in group.contains(where: { words.contains($0) }) }) {
                print("Verified \(label) in owned Mac window")
                return
            }
            for word in ["settings","general","agent","project","terminal","folder","command","welcome","browse","open","task","chat","palette","go to anything","appearance","search","new task","open project","keyboard"] where words.contains(word) { print("Landmark:",word) }
        }
        throw QAError("No visible \(label)")
    }
    try press(53)
    try verify("initial workspace", [["project","task","chat"]])
    // Report Settings separately. A failed keyboard check still fails this job.
    var settingsFailure: Error?
    do {
        try press(43,.maskCommand)
        try verify("Settings", [["settings","general"],["appearance","providers","skills","updates","keyboard shortcuts"]])
    } catch {
        print("::error::Settings shortcut not confirmed:",error)
        settingsFailure = error
    }
    try press(53)
    try press(40,.maskCommand)
    try paste("Open project")
    try verify("filtered command", [["open project"]])
    try press(36)
    try verify("project form", [["project folder","browse"]])
    try paste(fixture)
    try press(36)
    Thread.sleep(forTimeInterval: 5)
    try press(38,.maskCommand)
    Thread.sleep(forTimeInterval: 4)
    try paste("test \"$(pwd -P)\" = '\(fixture)' && echo native >> fixture.txt && git status --porcelain > .git/qa-result")
    try press(36)
    for _ in 0..<15 {
        Thread.sleep(forTimeInterval: 1)
        if let git = try? String(contentsOfFile:fixture + "/.git/qa-result", encoding:.utf8),
           let edit = try? String(contentsOfFile:fixture + "/fixture.txt", encoding:.utf8),
           git == " M fixture.txt\n", edit == "baseline\nnative\n" {
            print("Mac foreground keys, project selection, native terminal cwd, tracked edit and Git status verified")
            if let failure = settingsFailure { throw failure }
            return
        }
    }
    throw QAError("Terminal did not prove working directory, tracked edit and Git status")
}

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
    var status: Int32 = 0
    do { try exercise(app) } catch { print("::error::Mac keyboard QA failed",error); status = 5 }
    guard app.terminate() else { exit(3) }
    for _ in 0..<20 {
        Thread.sleep(forTimeInterval: 0.5)
        if app.isTerminated { print("Normal termination observed"); exit(status) }
    }
    exit(4)
}
print("No on-screen development window observed")
exit(1)
SWIFT
