import XCTest

final class SafariPaths: XCTestCase {
    let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
    override func setUp() { super.setUp(); continueAfterFailure = false }
    func record(_ label: String) {
        let tree = XCTAttachment(string: safari.debugDescription)
        tree.name = label; tree.lifetime = .keepAlways; add(tree)
        print("SAFARI_EARFORGE " + label)
    }
    func control(_ action: String) async throws -> String {
        let (data,response) = try await URLSession.shared.data(from: URL(string:"http://127.0.0.1:8766/"+action)!)
        XCTAssertEqual((response as? HTTPURLResponse)?.statusCode,200)
        return String(decoding:data,as:UTF8.self)
    }
    @MainActor func element(_ value: String, _ type: XCUIElement.ElementType = .any, prefix: Bool = false) -> XCUIElement {
        let predicate = prefix ? "label BEGINSWITH[c] %@ OR identifier ==[c] %@" : "label ==[c] %@ OR identifier ==[c] %@"
        return safari.descendants(matching: type).matching(NSPredicate(format:predicate,value,value)).firstMatch
    }
    @MainActor func tap(_ button: XCUIElement, reaching target: XCUIElement, upward: Bool = false, tag: String) {
        XCTAssertTrue(button.waitForExistence(timeout:25),tag+" missing source")
        for _ in 0..<4 {
            for _ in 0..<12 {
                if button.isHittable {
                    let frame=button.frame
                    Thread.sleep(forTimeInterval:0.45)
                    if button.isHittable && abs(frame.midY-button.frame.midY)<2 { break }
                }
                if upward { safari.swipeDown() } else { safari.swipeUp() }
                Thread.sleep(forTimeInterval:0.35)
            }
            if button.isHittable { button.tap() }
            if target.waitForExistence(timeout:3) { record(tag);return }
            if !button.exists { break }
        }
        record("unexpected-"+tag)
        XCTFail(tag+": expected destination absent")
    }
    @MainActor func journey(_ phase: String) {
        let plus=element("Plus",.button), guide=element("Guide.",.button,prefix:true)
        let guideTitle=element("EarForge, chapitre par chapitre")
        let version=element("Version 11.75.0")
        let score=element("Partition accessible.",.button,prefix:true)
        let full=element("Ouvrir un morceau complet",.button)
        let read=element("Dicter la mesure à voix haute",.button)
        let appBack=element("Retour",.button)
        tap(plus,reaching:score,tag:phase+"-plus")
        tap(score,reaching:full,tag:phase+"-file-selector")
        tap(full,reaching:read,tag:phase+"-full-score")
        XCTAssertTrue(element("Dicter puis jouer l’unité au ralenti",.button).exists)
        tap(appBack,reaching:full,upward:true,tag:phase+"-return-file-selector")
        tap(appBack,reaching:guide,upward:true,tag:phase+"-return-plus")
        tap(guide,reaching:guideTitle,tag:phase+"-guide")
        for _ in 0..<15 {
            if version.exists { break };safari.swipeUp();Thread.sleep(forTimeInterval:0.4)
        }
        XCTAssertTrue(version.waitForExistence(timeout:5), phase+"-version")
        record(phase+"-version-11.75.0")
    }
    @MainActor func testSafariOnlineThenOffline() async throws {
        if safari.state != .runningForeground { safari.activate() }
        let opened=try await control("open");XCTAssertEqual(opened,"opened")
        XCTAssertTrue(safari.wait(for:.runningForeground,timeout:65))
        for option in ["Continue","Not Now","Start Browsing"] {
            let b=element(option,.button)
            if b.exists && b.isHittable { b.tap() }
        }
        XCTAssertTrue(element("Plus",.button).waitForExistence(timeout:95))
        journey("online")
        try await Task.sleep(nanoseconds:12_000_000_000)
        safari.terminate()
        let stopped=try await control("stop");XCTAssertEqual(stopped,"stopped")
        var accessible=false
        do {
            var req=URLRequest(url:URL(string:"https://127.0.0.1:8765/EarForge/release.json?check="+UUID().uuidString)!)
            req.cachePolicy = .reloadIgnoringLocalCacheData;req.timeoutInterval=5
            _ = try await URLSession.shared.data(for:req);accessible=true
        } catch {}
        XCTAssertFalse(accessible,"Product origin still reachable")
        let reopened=try await control("offline");XCTAssertEqual(reopened,"opened")
        XCTAssertTrue(safari.wait(for:.runningForeground,timeout:65))
        XCTAssertTrue(element("Plus",.button).waitForExistence(timeout:95))
        journey("cold-offline")
    }
}
