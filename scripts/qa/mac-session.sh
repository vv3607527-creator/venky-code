#!/usr/bin/env bash
set -euo pipefail
[[ $RUNNER_ENVIRONMENT == github-hosted && $RUNNER_OS == macOS ]]
sw_vers
uname -m
    # Never run the control. Compare the read-only policy diagnostic against a minimal development binary.
    control="$RUNNER_TEMP/PolicyControl.app"
    mkdir -p "$control/Contents/MacOS"
    printf 'int main(void){return 0;}\n' | xcrun clang -x c - -o "$control/Contents/MacOS/PolicyControl"
    python3 - "$control/Contents/Info.plist" <<'PY'
import plistlib,sys
plist=dict(CFBundleExecutable="PolicyControl",CFBundleIdentifier="invalid.example.policycontrol",CFBundleName="PolicyControl",CFBundleVersion="1",CFBundleShortVersionString="1.0",CFBundlePackageType="APPL")
with open(sys.argv[1],"wb") as f: plistlib.dump(plist,f)
PY
    codesign --force -s - --options runtime "$control"
    codesign --verify --strict --deep "$control"
    echo 'Start policy control (no application code or assets)'
    syspolicy_check distribution "$control" || echo 'Control rejected'
    echo 'End policy control'
# A separate native control with no app data and no input sent.
swift - <<'SWIFT'
import AppKit
import ApplicationServices
import CoreGraphics
let app = NSApplication.shared
app.setActivationPolicy(.regular)
let win = NSWindow(contentRect:NSRect(x:0,y:0,width:600,height:360),styleMask:[.titled,.closable],backing:.buffered,defer:false)
win.title = "Hosted Test Window"
win.center()
win.makeKeyAndOrderFront(nil)
app.activate()
app.finishLaunching()
RunLoop.current.run(until:Date(timeIntervalSinceNow:3))
let p = CGPoint(x:win.frame.midX,y:CGDisplayBounds(CGMainDisplayID()).height-win.frame.midY)
let windows = CGWindowListCopyWindowInfo(.optionOnScreenOnly,kCGNullWindowID) as? [[String:Any]] ?? []
let session = CGSessionCopyCurrentDictionary() as? [String:Any] ?? [:]
let locked = session["CGSSessionScreenIsLocked"] as? Bool ?? false
let onConsole = session["kCGSSessionOnConsoleKey"] as? Bool
print("Session locked",locked,"on console",String(describing:onConsole),"active",app.isActive,"key",win.isKeyWindow)
let covering = windows.filter { item in
    guard let b = item["kCGWindowBounds"] as? [String:Any], let x = b["X"] as? Double, let y = b["Y"] as? Double, let w = b["Width"] as? Double, let h = b["Height"] as? Double else { return false }
    return CGRect(x:x,y:y,width:w,height:h).contains(p) && (item["kCGWindowAlpha"] as? Double ?? 1) > 0
}
for w in covering.prefix(5) {
    print("Center owner", w["kCGWindowOwnerName"] as? String ?? "unknown", "layer", w["kCGWindowLayer"] as? Int ?? -1, "control", w["kCGWindowNumber"] as? Int == win.windowNumber)
}
var node: AXUIElement?
var pid: pid_t = 0
let result = AXUIElementCopyElementAtPosition(AXUIElementCreateSystemWide(),Float(p.x),Float(p.y),&node)
if let node { AXUIElementGetPid(node,&pid) }
print("AX hit result",result.rawValue,"control",pid == getpid(),"trust",AXIsProcessTrusted())
let safe = !locked && onConsole != false && app.isActive && win.isKeyWindow && covering.first?["kCGWindowNumber"] as? Int == win.windowNumber && pid == getpid()
print("SESSION_CONTROL usable",safe)
win.orderOut(nil)
if !safe { exit(5) }
SWIFT
