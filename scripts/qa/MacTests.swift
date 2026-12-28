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
        print("PROBE_STAGE control passed")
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
        func match(_ text:String) -> XCUIElement {
            let predicate=NSPredicate(format:"label CONTAINS[c] %@ OR title CONTAINS[c] %@ OR value CONTAINS[c] %@",text,text,text)
            return app.windows.firstMatch.descendants(matching:.any).matching(predicate).firstMatch
        }
        func verify(_ text:String) throws {
            try ownsKeyboard()
            XCTAssertTrue(match(text).waitForExistence(timeout:10),"Expected owned control: "+text)
            print("PROBE_STAGE found "+text)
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
        app.typeKey(",", modifierFlags:.command)
        try verify("General")
        try verify("Appearance")
        try ownsKeyboard()
        app.typeKey(.escape, modifierFlags:[])
        XCTAssertTrue(match("Appearance").waitForNonExistence(timeout:6))
        try verify("Choose a project")
        try ownsKeyboard()
        app.typeKey("k", modifierFlags:.command)
        try verify("Go to anything")
        let query=app.textFields.firstMatch
        XCTAssertTrue(query.waitForExistence(timeout:5))
        try paste("Open project")
        XCTAssertEqual(query.value as? String,"Open project")
        try ownsKeyboard()
        app.typeKey(.return, modifierFlags:[])
        try verify("Project folder")
        try paste(fixture)
        XCTAssertEqual(app.textFields.firstMatch.value as? String,fixture)
        try ownsKeyboard()
        app.typeKey(.return, modifierFlags:[])
        try verify("OrbitFixture")
        try verify("No task selected")
        try ownsKeyboard()
        app.typeKey("j",modifierFlags:.command)
        try verify("Terminal 1")
        XCTAssertTrue(app.textViews.firstMatch.waitForExistence(timeout:8))
        Thread.sleep(forTimeInterval:2)
        try paste("test \"$(pwd -P)\" = '\(fixture)' && echo native >> fixture.txt && git status --porcelain > .git/qa-result")
        try ownsKeyboard()
        app.typeKey(.return,modifierFlags:[])
        let path=fixture+"/.git/qa-result"
        for _ in 0..<20 {
            if FileManager.default.fileExists(atPath:path) { break }
            Thread.sleep(forTimeInterval:1)
        }
        XCTAssertEqual(try String(contentsOfFile:path,encoding:.utf8)," M fixture.txt\n")
        XCTAssertEqual(try String(contentsOfFile:fixture+"/fixture.txt",encoding:.utf8),"baseline\nnative\n")
        XCTAssertTrue(original.terminate())
        XCTAssertTrue(app.wait(for:.notRunning,timeout:12))
        print("PROBE_STAGE terminal and Git passed")
    }
}
