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
    RunLoop.current.run(until: Date(timeIntervalSinceNow: 1))
    func owner() throws -> Int {
        RunLoop.current.run(until:Date(timeIntervalSinceNow:0.04))
        let windows = CGWindowListCopyWindowInfo(.optionOnScreenOnly, kCGNullWindowID) as? [[String:Any]] ?? []
        guard app.isActive, NSWorkspace.shared.frontmostApplication?.processIdentifier == pid,
              !app.isTerminated, let window = windows.first(where: {
            let box = $0["kCGWindowBounds"] as? [String:Any]
            return $0["kCGWindowOwnerPID"] as? Int32 == pid && $0["kCGWindowLayer"] as? Int == 0 && (box?["Width"] as? Int ?? 0) > 480
        }), let number = window["kCGWindowNumber"] as? Int else { throw QAError("Missing foreground window for application PID") }
        return number
    }
    let target = AXUIElementCreateApplication(pid)
    func ax(_ node: AXUIElement, _ key: String) -> CFTypeRef? {
        var value: CFTypeRef?
        guard AXUIElementCopyAttributeValue(node, key as CFString, &value) == .success else { return nil }
        return value
    }
    func focusedRole() -> String {
        guard let raw = ax(target,"AXFocusedUIElement"), CFGetTypeID(raw) == AXUIElementGetTypeID() else { return "none" }
        return ax(raw as! AXUIElement,"AXRole") as? String ?? "unknown"
    }
    var search: AXUIElement?
    var openProject: AXUIElement?
    var toggleTerminal: AXUIElement?
    func snapshot() -> [String] {
        search = nil
        openProject = nil
        toggleTerminal = nil
        guard let win = ax(target,"AXFocusedWindow"), CFGetTypeID(win) == AXUIElementGetTypeID() else {
            print("No focused AX window in target")
            return []
        }
        var queue: [AXUIElement] = [win as! AXUIElement]
        var names = [String]()
        var roles = Set<String>()
        var index = 0
        while index < min(queue.count, 240) {
            let node = queue[index]
            index += 1
            if let role = ax(node,"AXRole") as? String { roles.insert(role) }
            for key in ["AXTitle","AXDescription","AXValue","AXPlaceholderValue"] {
                if let s = ax(node,key) as? String {
                    names.append(s.lowercased())
                    if ax(node,"AXRole") as? String == "AXButton" {
                        let label = s.trimmingCharacters(in:.whitespacesAndNewlines).lowercased()
                        if label.hasPrefix("search") { search = node }
                        if label == "open project" { openProject = node }
                        if label.hasPrefix("toggle terminal") { toggleTerminal = node }
                    }
                }
            }
            if let children = ax(node,"AXChildren") as? [AXUIElement] {
                queue.append(contentsOf: children.prefix(240))
            }
        }
        print("AX nodes",index,"web area",roles.contains("AXWebArea"),"focus",focusedRole())
        return names
    }
    guard let source = CGEventSource(stateID:.hidSystemState) else { throw QAError("Input source unavailable") }
    func press(_ code: CGKeyCode, _ flags: CGEventFlags = []) throws {
        func send(_ key: CGKeyCode, _ down: Bool, _ modifiers: CGEventFlags) throws {
            _ = try owner()
            guard let e = CGEvent(keyboardEventSource:source, virtualKey:key, keyDown:down) else { throw QAError("Key creation failed") }
            e.flags = modifiers
            if let text = [43:",",40:"k",38:"j",9:"v"][Int(key)] {
                let chars = Array(text.utf16)
                e.keyboardSetUnicodeString(stringLength:chars.count, unicodeString:chars)
            }
            _ = try owner()
            let system = AXUIElementCreateSystemWide()
            guard let raw = ax(system,"AXFocusedApplication"), CFGetTypeID(raw) == AXUIElementGetTypeID(),
                  CFEqual(raw,target), (ax(target,"AXFrontmost") as? Bool) == true,
                  let win = ax(target,"AXFocusedWindow"), CFGetTypeID(win) == AXUIElementGetTypeID(),
                  (ax(win as! AXUIElement,"AXMain") as? Bool) == true else { throw QAError("Cannot verify system input owner") }
            e.post(tap:.cgSessionEventTap)
            Thread.sleep(forTimeInterval: 0.12)
        }
        guard let win = ax(target,"AXFocusedWindow"), CFGetTypeID(win) == AXUIElementGetTypeID() else { throw QAError("No focused application window") }
        print("Targeted key",code,"command",flags.contains(.maskCommand),"focus",focusedRole())
        try send(code,true,flags)
        try send(code,false,flags)
        RunLoop.current.run(until: Date(timeIntervalSinceNow: 0.1))
        Thread.sleep(forTimeInterval: 0.9)
    }
    func paste(_ value: String) throws {
        _ = try owner()
        let board = NSPasteboard.general
        board.clearContents()
        guard board.setString(value, forType: .string) else { throw QAError("Scratch clipboard failed") }
        try press(9,.maskCommand)
    }
    // Focus only the inert heading in the newly launched, foreground workspace.
    func focusHeading(_ box: CGRect, _ number:Int) throws {
        let windows = CGWindowListCopyWindowInfo(.optionOnScreenOnly, kCGNullWindowID) as? [[String:Any]] ?? []
        func rect(_ win:[String:Any]) -> CGRect? {
            guard let b = win["kCGWindowBounds"] as? [String:Any],
                  let x = b["X"] as? Double, let y = b["Y"] as? Double,
                  let w = b["Width"] as? Double, let h = b["Height"] as? Double else { return nil }
            return CGRect(x:x,y:y,width:w,height:h)
        }
        guard let win = windows.first(where: { $0["kCGWindowNumber"] as? Int == number }),
              let r = rect(win) else { throw QAError("Workspace bounds unavailable") }
        let p = CGPoint(x:r.minX + r.width*box.midX, y:r.minY + r.height*(1-box.midY))
        guard r.insetBy(dx:20,dy:45).contains(p) else { throw QAError("Heading is outside the content bounds") }
        let system = AXUIElementCreateSystemWide()
        func hit() -> Bool {
            let stack = CGWindowListCopyWindowInfo(.optionOnScreenOnly, kCGNullWindowID) as? [[String:Any]] ?? []
            let covering = stack.filter { (rect($0)?.contains(p) ?? false) && ($0["kCGWindowAlpha"] as? Double ?? 1) > 0 }
            for item in covering.prefix(5) {
                let ownerName = item["kCGWindowOwnerName"] as? String ?? "unknown"
                print("At heading:",ownerName,"layer",item["kCGWindowLayer"] as? Int ?? -1,"target",item["kCGWindowNumber"] as? Int == number)
            }
            var item: AXUIElement?
            var hitPID: pid_t = 0
            let err = AXUIElementCopyElementAtPosition(system,Float(p.x),Float(p.y),&item)
            if let item { AXUIElementGetPid(item,&hitPID) }
            print("AX hit result",err.rawValue,"owned",hitPID == pid,"focus",focusedRole())
            // The Dock's layer 20 spans the desktop on these hosted images.
            // Require the actual hit in the owned app and the first normal window.
            let normal = covering.first(where: { $0["kCGWindowLayer"] as? Int == 0 })
            guard normal?["kCGWindowNumber"] as? Int == number, err == .success,
                  let systemHit = item, app.isActive, hitPID == pid else { return false }
            var appHit: AXUIElement?
            guard AXUIElementCopyElementAtPosition(target,Float(p.x),Float(p.y),&appHit) == .success,
                  let appHit else { return false }
            print("Both hit tests agree",CFEqual(systemHit,appHit))
            return CFEqual(systemHit,appHit)
        }
        let session = CGSessionCopyCurrentDictionary() as? [String:Any] ?? [:]
        let locked = session["CGSSessionScreenIsLocked"] as? Bool ?? false
        let onConsole = session["kCGSSessionOnConsoleKey"] as? Bool
        print("Session locked",locked,"on console",String(describing:onConsole),"active app",app.isActive)
        let clear = hit()
        guard !locked, onConsole != false else { throw QAError("Graphical login unavailable") }
        if !clear {
            guard let raw = ax(target,"AXFocusedWindow"), CFGetTypeID(raw) == AXUIElementGetTypeID() else { throw QAError("App lacks a focused window") }
            _ = try owner()
            let status = AXUIElementPerformAction(raw as! AXUIElement, kAXRaiseAction as CFString)
            print("Raise app window result",status.rawValue)
            RunLoop.current.run(until:Date(timeIntervalSinceNow:2))
            guard hit() else { throw QAError("Heading remains occluded") }
        }
        for type in [CGEventType.leftMouseDown, .leftMouseUp] {
            guard try owner() == number, let e = CGEvent(mouseEventSource:source,mouseType:type,mouseCursorPosition:p,mouseButton:.left) else { throw QAError("Lost owned workspace") }
            e.setIntegerValueField(.mouseEventClickState, value:1)
            e.postToPid(pid)
            Thread.sleep(forTimeInterval:0.15)
        }
        RunLoop.current.run(until: Date(timeIntervalSinceNow: 0.5))
        print("Workspace heading click delivered to app PID, focus", focusedRole())
    }
    func verify(_ label:String, _ sets:[[String]], focus: Bool = false) throws {
        for attempt in 0..<(focus ? 6 : 3) {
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
            try VNImageRequestHandler(data:Data(contentsOf:frame),options:[:]).perform([ocr])
            let words = (ocr.results ?? []).compactMap { $0.topCandidates(1).first?.string }.joined(separator:" ").lowercased()
            if attempt == 0 { _ = snapshot() }
            if sets.allSatisfy({ group in group.contains(where: { words.contains($0) }) }) {
                if focus {
                    if let heading = (ocr.results ?? []).first(where: { $0.topCandidates(1).first?.string.lowercased().contains("choose a project") == true }) {
                        try focusHeading(heading.boundingBox, number)
                    } else { print("No inert heading to click") }
                }
                print("Verified \(label) in owned Mac window")
                return
            }
            for word in ["settings","general","agent","project","terminal","folder","command","welcome","browse","open","task","chat","palette","go to anything","appearance","search","new task","open project","keyboard","choose a project","open a project","error","loading","permission","provider","sign in","failed","no task","no project","install","to navigate","to close","commands","general","browse"] where words.contains(word) { print("Landmark:",word) }
            if attempt == 2 {
                let axText = snapshot().joined(separator:" ")
                for name in ["choose a project","open a project","settings","appearance","general","go to anything","project folder","terminal 1","open project"] where axText.contains(name) { print("AX landmark:",name) }
            }
        }
        throw QAError("No visible \(label)")
    }
    try verify("initial workspace", [["project","task","chat"],["choose a project","open a project"]], focus:true)
    // A window can be key while its webview has never been focused.
    // Exercise the real Search control, then require Escape to work before shortcuts.
    _ = snapshot()
    _ = try owner()
    guard let button = search, AXUIElementPerformAction(button,kAXPressAction as CFString) == .success else { throw QAError("No accessible Search button") }
    print("Activated Search on the owned webview")
    try verify("Search control", [["go to anything","search tasks and commands","to navigate"]])
    guard ["AXTextField","AXTextArea","AXComboBox"].contains(focusedRole()) else { throw QAError("No focused query field") }
    func pressControl(_ control: AXUIElement?) throws {
        _ = try owner()
        guard let control, AXUIElementPerformAction(control,kAXPressAction as CFString) == .success else { throw QAError("Native control activation failed") }
        RunLoop.current.run(until:Date(timeIntervalSinceNow:1))
    }
    func controlPath() throws {
        let palette = snapshot().joined(separator:" ")
        guard palette.contains("go to anything"), palette.contains("open project") else { throw QAError("No active palette to verify") }
        try pressControl(openProject)
        try verify("AX project form", [["project folder","browse"]])
        guard ["AXTextField","AXTextArea"].contains(focusedRole()),
              let raw = ax(target,"AXFocusedUIElement"), CFGetTypeID(raw) == AXUIElementGetTypeID() else { throw QAError("No focused project field") }
        let field = raw as! AXUIElement
        _ = try owner()
        guard AXUIElementSetAttributeValue(field,kAXValueAttribute as CFString,fixture as CFString) == .success,
              ax(field,"AXValue") as? String == fixture else { throw QAError("Could not confirm selected path") }
        _ = snapshot()
        try pressControl(openProject)
        Thread.sleep(forTimeInterval:4)
        try verify("AX selected workspace", [["orbitfixture","orbit fixture"],["no task selected","start a task"]])
        _ = snapshot()
        try pressControl(toggleTerminal)
        Thread.sleep(forTimeInterval:4)
        try verify("AX native terminal", [["terminal 1","terminal1"]])
        print("Independent accessibility control path reached terminal. No shortcut credit.")
    }
    do {
        try press(53)
        try verify("Escape from Search", [["choose a project","open a project"]])
    } catch {
        print("::error::Keyboard dismissal failed",error)
        try controlPath()
        throw error
    }
    let closed = snapshot()
    guard !closed.contains(where: { $0.contains("search tasks and commands") || $0.contains("go to anything") }) else { throw QAError("Escape did not close Search") }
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
    try verify("workspace after Escape", [["choose a project","open a project"]])
    do {
        try press(40,.maskCommand)
        try verify("command palette", [["go to anything","search tasks and commands","to navigate"]])
    } catch {
        print("::error::Command K not confirmed",error)
        settingsFailure = error
        _ = snapshot()
        try pressControl(search)
        try verify("AX Search diagnostic", [["go to anything","search tasks and commands","to navigate"]])
        try controlPath()
        throw error
    }
    guard ["AXTextField","AXTextArea","AXComboBox"].contains(focusedRole()) else { throw QAError("Palette input not focused") }
    try paste("Open project")
    try verify("filtered command", [["open project"]])
    guard let field = ax(target,"AXFocusedUIElement"), CFGetTypeID(field) == AXUIElementGetTypeID(),
          ax(field as! AXUIElement,"AXValue") as? String == "Open project" else { throw QAError("Palette filter value not confirmed") }
    try press(36)
    try verify("project form", [["project folder","browse"]])
    guard ["AXTextField","AXTextArea"].contains(focusedRole()) else { throw QAError("Project path input not focused") }
    try paste(fixture)
    try press(36)
    Thread.sleep(forTimeInterval: 5)
    try verify("selected workspace", [["orbitfixture","orbit fixture"],["no task selected","start a task"]])
    try press(38,.maskCommand)
    Thread.sleep(forTimeInterval: 4)
    try verify("native terminal", [["terminal 1","terminal1"]])
    guard ["AXTextArea","AXTextField"].contains(focusedRole()) else { throw QAError("Terminal has no focused text input") }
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
        RunLoop.current.run(until: Date(timeIntervalSinceNow: 0.5))
        if app.isTerminated { print("Normal termination observed"); exit(status) }
    }
    exit(4)
}
print("No on-screen development window observed")
exit(1)
SWIFT
