import XCTest
import AppKit

final class HostedMacTests: XCTestCase {
    @MainActor
    func testControl() throws {
        continueAfterFailure = false
        let control = XCUIApplication()
        control.launch()
        defer { control.terminate() }
        XCTAssertTrue(control.wait(for:.runningForeground, timeout:12))
        let field = control.textFields.firstMatch
        XCTAssertTrue(field.waitForExistence(timeout:8))
        XCTAssertEqual(NSWorkspace.shared.frontmostApplication?.bundleIdentifier, "invalid.example.KeyboardControl")
        field.click()
        XCTAssertEqual(NSWorkspace.shared.frontmostApplication?.bundleIdentifier, "invalid.example.KeyboardControl")
        field.typeKey("r",modifierFlags:[])
        XCTAssertEqual(field.value as? String, "r")
        field.typeKey("r",modifierFlags:.shift)
        XCTAssertEqual(field.value as? String,"rR")
        print("PROBE_STAGE control passed")
    }

    @MainActor
    func testWebControl() throws {
        continueAfterFailure = false
        let control = XCUIApplication()
        control.launchArguments = ["--qa-web"]
        control.launch()
        defer { control.terminate() }
        XCTAssertTrue(control.wait(for:.runningForeground,timeout:12))
        func front() {
            XCTAssertEqual(NSWorkspace.shared.frontmostApplication?.bundleIdentifier, "invalid.example.KeyboardControl")
            XCTAssertEqual(control.state,.runningForeground)
        }
        let field = control.textFields.firstMatch
        XCTAssertTrue(field.waitForExistence(timeout:10))
        front()
        field.click()
        front()
        field.typeKey("r",modifierFlags:[])
        func expectValue(_ value:String) {
            for _ in 0..<12 {
                front()
                if field.value as? String == value {
                    print("PROBE_STAGE reference WKWebView",value)
                    return
                }
                Thread.sleep(forTimeInterval:0.25)
            }
            XCTFail("Missing reference WKWebView event "+value)
        }
        expectValue("r")
        front()
        control.typeKey(",",modifierFlags:.command)
        let marker = control.staticTexts.matching(NSPredicate(format:"label == %@ OR value == %@", "comma received","comma received")).firstMatch
        XCTAssertTrue(marker.waitForExistence(timeout:6))
        print("PROBE_STAGE reference WKWebView comma")
        front()
        control.typeKey(.escape,modifierFlags:[])
        let closed = control.staticTexts.matching(NSPredicate(format:"label == %@ OR value == %@", "escape received","escape received")).firstMatch
        XCTAssertTrue(closed.waitForExistence(timeout:6))
        print("PROBE_STAGE reference WKWebView escape")
    }

    @MainActor
    func testVenky() throws {
        continueAfterFailure = false
        let exact = URL(fileURLWithPath:appPath).resolvingSymlinksInPath()
        let app = XCUIApplication(url:exact)
        app.launch()
        defer { if app.state != .notRunning { app.terminate() } }
        XCTAssertTrue(app.wait(for:.runningForeground, timeout:25))
        let original = try XCTUnwrap(NSWorkspace.shared.frontmostApplication)
        let pid = original.processIdentifier
        func ownsKeyboard() throws {
            let front = try XCTUnwrap(NSWorkspace.shared.frontmostApplication)
            XCTAssertEqual(front.processIdentifier,pid)
            XCTAssertEqual(front.bundleURL?.resolvingSymlinksInPath().path,exact.path)
            XCTAssertEqual(front.bundleIdentifier,"ai.venky.desktop")
            XCTAssertTrue(front.isActive)
            XCTAssertEqual(app.state,.runningForeground)
        }
        func has(_ node: XCUIElementSnapshot, _ text: String) -> Bool {
            if [node.label,node.title,node.value as? String ?? ""].contains(where: { $0.localizedCaseInsensitiveContains(text) }) { return true }
            return node.children.contains(where:{ has($0,text) })
        }
        func verify(_ text:String, present:Bool = true) throws {
            let deadline = Date(timeIntervalSinceNow:text == "Choose a project" ? 60 : 10)
            repeat {
                try ownsKeyboard()
                if let node = try? app.snapshot(), has(node,text) == present {
                    print("PROBE_STAGE expected presence",present,text)
                    return
                }
                Thread.sleep(forTimeInterval:0.35)
            } while Date() < deadline
            XCTFail("Missing UI change in owned window: "+text)
        }
        func confirmed(_ field:XCUIElement, _ value:String) throws {
            for _ in 0..<12 {
                try ownsKeyboard()
                if field.value as? String == value { print("PROBE_STAGE confirmed focused field value"); return }
                Thread.sleep(forTimeInterval:0.2)
            }
            XCTFail("Input text did not reach the target field")
        }
        func paste(_ s:String) throws {
            try ownsKeyboard()
            NSPasteboard.general.clearContents()
            XCTAssertTrue(NSPasteboard.general.setString(s,forType:.string))
            try ownsKeyboard()
            app.typeKey("v", modifierFlags:.command)
        }
        try verify("Choose a project")
        try ownsKeyboard()
        // Establish native input inside the web content before exercising shortcuts.
        let choices = app.buttons.matching(NSPredicate(format:"label CONTAINS[c] %@ OR title CONTAINS[c] %@", "Open a project", "Open a project"))
        let open = choices.count > 0 ? choices.firstMatch : app.descendants(matching:.any)["Open a project"].firstMatch
        XCTAssertTrue(open.waitForExistence(timeout:6))
        try ownsKeyboard()
        XCTAssertTrue(open.isHittable)
        open.click()
        try verify("Project folder")
        let entry = app.textFields.firstMatch
        XCTAssertTrue(entry.waitForExistence(timeout:6))
        try ownsKeyboard()
        entry.click()
        try ownsKeyboard()
        entry.typeKey("r",modifierFlags:[])
        try confirmed(entry,"r")
        print("PROBE_STAGE VENKY plain key received")
        try ownsKeyboard()
        entry.typeKey(.escape, modifierFlags:[])
        try verify("Project folder",present:false)
        try verify("Choose a project")
        try ownsKeyboard()
        app.typeKey("k", modifierFlags:.command)
        try verify("Go to anything")
        let query=app.textFields.firstMatch
        XCTAssertTrue(query.waitForExistence(timeout:5))
        try paste("Open project")
        try confirmed(query,"Open project")
        try ownsKeyboard()
        app.typeKey(.return, modifierFlags:[])
        try verify("Project folder")
        try paste(fixture)
        try confirmed(app.textFields.firstMatch,fixture)
        try ownsKeyboard()
        app.typeKey(.return, modifierFlags:[])
        try verify("OrbitFixture")
        try verify("No task selected")
        try ownsKeyboard()
        app.typeKey("j",modifierFlags:.command)
        try verify("Terminal 1")
        XCTAssertTrue(app.textViews.firstMatch.waitForExistence(timeout:8))
        Thread.sleep(forTimeInterval:2)
        try paste("test \"$(pwd -P)\" = '\(fixture)' && echo native >> fixture.txt && git status --porcelain > .git/qa-result.tmp && mv .git/qa-result.tmp .git/qa-result")
        try ownsKeyboard()
        app.typeKey(.return,modifierFlags:[])
        let path=fixture+"/.git/qa-result"
        for _ in 0..<20 {
            if FileManager.default.fileExists(atPath:path) { break }
            Thread.sleep(forTimeInterval:1)
        }
        XCTAssertEqual(try String(contentsOfFile:path,encoding:.utf8)," M fixture.txt\n")
        XCTAssertEqual(try String(contentsOfFile:fixture+"/fixture.txt",encoding:.utf8),"baseline\nnative\n")
        print("PROBE_STAGE terminal edit and porcelain confirmed")
        try ownsKeyboard()
        app.typeKey("j",modifierFlags:.command)
        try verify("Terminal 1",present:false)
        try ownsKeyboard()
        app.typeKey(",", modifierFlags:.command)
        try verify("General")
        try verify("Appearance")
        try ownsKeyboard()
        app.typeKey(.escape, modifierFlags:[])
        try verify("Appearance",present:false)
        try verify("No task selected")
        try ownsKeyboard()
        app.typeKey("q", modifierFlags:.command)
        XCTAssertTrue(app.wait(for:.notRunning,timeout:15))
        XCTAssertTrue(original.isTerminated)
        XCTAssertNil(NSRunningApplication(processIdentifier:pid))
        print("PROBE_STAGE Command-Q and original PID exit confirmed")
        print("PROBE_STAGE terminal and Git passed")
    }
}
