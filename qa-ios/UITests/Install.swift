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
    private func reject(_ reason: String) -> NSError {
        return NSError(domain:"EarForge Safari",code:1,userInfo:[NSLocalizedDescriptionKey:reason])
    }
    @MainActor func tap(_ button: XCUIElement, reaching target: XCUIElement, upward: Bool = false, tag: String) throws {
        guard button.waitForExistence(timeout:20) else { record("unexpected-"+tag);throw reject(tag+" source absent") }
        for _ in 0..<3 {
            for _ in 0..<9 {
                if button.isHittable {
                    let frame=button.frame
                    Thread.sleep(forTimeInterval:0.45)
                    if button.isHittable && abs(frame.midY-button.frame.midY)<2 {break}
                }
                if upward { safari.swipeDown() } else { safari.swipeUp() }
                Thread.sleep(forTimeInterval:0.35)
            }
            if button.isHittable {button.tap()}
            if target.waitForExistence(timeout:4) {record(tag);return}
            if !button.exists {break}
        }
        record("unexpected-"+tag);throw reject(tag+" destination absente")
    }
    @MainActor func version(_ phase: String) throws {
        let v=element("Version 11.78.0")
        for _ in 0..<12 {
            if v.exists { break }
            safari.swipeUp();Thread.sleep(forTimeInterval:0.4)
        }
        guard v.waitForExistence(timeout:5) else {record("unexpected-"+phase);throw reject(phase+" version absente")}
        record(phase)
    }
    @MainActor func journey(_ phase: String) throws {
        let plus=element("Plus",.button), guide=element("Guide.",.button,prefix:true)
        let guideTitle=element("EarForge, chapitre par chapitre")
        let score=element("Partition accessible.",.button,prefix:true)
        let full=element("Ouvrir un morceau complet",.button)
        let piece=element("Valse des chemins")
        let appBack=element("Retour",.button)
        try tap(plus,reaching:score,tag:phase+"-plus")
        try tap(guide,reaching:guideTitle,tag:phase+"-initial-guide")
        try version(phase+"-initial-version-11.78.0")
        try tap(appBack,reaching:score,upward:true,tag:phase+"-initial-return-plus")
        try tap(score,reaching:full,tag:phase+"-file-selector")
        try tap(full,reaching:piece,tag:phase+"-full-score")
        try tap(appBack,reaching:full,upward:true,tag:phase+"-return-file-selector")
        try tap(appBack,reaching:guide,upward:true,tag:phase+"-return-plus")
        try tap(guide,reaching:guideTitle,tag:phase+"-guide")
        try version(phase+"-version-11.78.0")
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
        try journey("online")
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
        try journey("cold-offline")
    }
}
