import XCTest

final class Install: XCTestCase {
    let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
    let spring = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    let web = XCUIApplication(bundleIdentifier: "com.apple.webapp")

    override func setUp() { super.setUp(); continueAfterFailure = false }

    override func tearDown() {
        if testRun?.hasSucceeded == false {
            for (name,app) in [("safari",safari),("springboard",spring),("installed-web",web)] where app.state == .runningForeground {
                attach("failure-"+name,app)
            }
        }
        super.tearDown()
    }
    func attach(_ name: String, _ app: XCUIApplication) {
        let tree = XCTAttachment(string: app.debugDescription)
        tree.name = name + "-tree"; tree.lifetime = .keepAlways; add(tree)
        let screen = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        screen.name = name + "-screen"; screen.lifetime = .keepAlways; add(screen)
    }
    func elements(_ app: XCUIApplication, _ type: XCUIElement.ElementType, _ predicate: String, _ value: String) -> XCUIElement {
        app.descendants(matching: type).matching(NSPredicate(format: predicate, value, value)).firstMatch
    }
    func named(_ app: XCUIApplication, _ type: XCUIElement.ElementType, _ text: String) -> XCUIElement {
        elements(app,type,"label ==[c] %@ OR identifier ==[c] %@",text)
    }
    func marked(_ app: XCUIApplication, _ text: String) -> XCUIElement {
        elements(app,.any,"label CONTAINS[c] %@ OR identifier CONTAINS[c] %@",text)
    }
    func require(_ ok: Bool, _ reason: String) throws {
        if !ok { throw NSError(domain: "EarForge iOS verification", code: 1, userInfo: [NSLocalizedDescriptionKey:reason]) }
    }
    func control(_ action: String) async throws -> String {
        let (data, response) = try await URLSession.shared.data(from: URL(string:"http://127.0.0.1:8766/"+action)!)
        try require((response as? HTTPURLResponse)?.statusCode==200,"Control server rejected "+action)
        return String(decoding:data,as:UTF8.self)
    }
    @MainActor func title(_ app: XCUIApplication) -> Bool {
        named(app,.button,"Plus").waitForExistence(timeout:95)
    }
    @MainActor func tapVisible(_ element: XCUIElement, in app: XCUIApplication) throws {
        for _ in 0..<9 {
            let viewport=app.frame
            let safe=viewport.insetBy(dx:18,dy:60)
            let box=element.frame
            let point=CGPoint(x:box.midX,y:box.midY)
            if safe.contains(point) && !box.isEmpty {
                let offset=CGVector(dx:point.x-viewport.minX,dy:point.y-viewport.minY)
                app.coordinate(withNormalizedOffset:.zero).withOffset(offset).tap()
                return
            }
            if point.y > safe.maxY { app.swipeUp() } else { app.swipeDown() }
        }
        try require(false,"Could not place the native button inside the viewport")
    }
    @MainActor func openVersion(_ app: XCUIApplication, _ label: String) throws {
        let plus=named(app,.button,"Plus")
        try require(plus.waitForExistence(timeout:65),"Missing EarForge home in "+label)
        attach(label+"-home",app)
        let guide=elements(app,.button,"label CONTAINS[c] %@ OR identifier ==[c] %@","Guide.")
        for _ in 0..<2 {
            try tapVisible(plus,in:app)
            if guide.waitForExistence(timeout:8) { break }
        }
        try require(guide.exists,"Missing guide after visible tap")
        attach(label+"-more",app)
        try tapVisible(guide,in:app)
        let version=named(app,.staticText,"Version 11.70.0")
        if !version.waitForExistence(timeout:8) { for _ in 0..<8 { app.swipeUp(); if version.exists { break } } }
        try require(version.exists,"Version text missing in "+label)
        attach(label+"-version",app)
    }
    @MainActor func tapShare() throws {
        let button=named(safari,.button,"Share")
        if button.exists && button.isHittable { button.tap(); return }
        for _ in 0..<3 {
            let close=safari.buttons["xmark.circle.fill"]
            let coach=marked(safari,"View Bookmarks, Share Menu")
            if coach.exists && close.exists && close.isHittable { close.tap() }
            let direct=elements(safari,.any,"label MATCHES[c] %@ OR identifier ==[c] %@","Share")
            if direct.exists && direct.isHittable { direct.tap(); return }
            let menu=["More","More Options","Page Menu","More Menu"].map{named(safari,.button,$0)}.first{$0.exists && $0.isHittable}
            if let menu { menu.tap() }
            if direct.waitForExistence(timeout:3) && direct.isHittable { direct.tap(); return }
            attach("safari-more-menu",safari)
        }
        throw NSError(domain:"EarForge iOS verification",code:2,userInfo:[NSLocalizedDescriptionKey:"Missing native Share action"])
    }
    @MainActor func launchIcon() throws {
        XCUIDevice.shared.press(.home)
        _ = spring.wait(for:.runningForeground,timeout:8)
        let icons=spring.descendants(matching:.icon).matching(NSPredicate(format:"label BEGINSWITH[c] %@ OR identifier BEGINSWITH[c] %@","EarForge","EarForge"))
        func visible() -> XCUIElement? {
            icons.allElementsBoundByIndex.first { $0.exists && !$0.frame.isEmpty && $0.isHittable }
        }
        for _ in 0..<5 {
            if let icon=visible() {
                attach("home-screen-icon",spring);icon.tap()
                try require(web.wait(for:.runningForeground,timeout:25),"Icon did not launch the standalone Web.app")
                try require(safari.state != .runningForeground,"Icon opened a Safari tab")
                return
            }
            spring.swipeLeft()
        }
        throw NSError(domain:"EarForge iOS verification",code:3,userInfo:[NSLocalizedDescriptionKey:"Missing visible SpringBoard icon"])
    }

    @MainActor func testSafariInstallationAndColdStart() async throws {
        if safari.state != .runningForeground { safari.activate() }
        let opened = try await control("open"); try require(opened=="opened","Opening Safari failed")
        try require(safari.wait(for:.runningForeground,timeout:75),"Safari did not open")
        for option in ["Continue","Not Now","Start Browsing"] {
            let button=named(safari,.button,option)
            if button.exists && button.isHittable { button.tap() }
        }
        let ready=title(safari)
        attach("safari-at-product",safari)
        try require(ready,"Candidate failed to boot in Safari")
        // Safari 26 may dismiss its share popover while the initial page is
        // still loading. Check the native sheet itself before scrolling it.
        let reload=safari.buttons["ReloadButton"]
        _ = reload.waitForExistence(timeout:35)
        var picked=false
        for attempt in 1...3 {
            try tapShare()
            let sheet=named(safari,.any,"ActivityListView")
            let action=named(safari,.cell,"Add to Home Screen")
            if sheet.waitForExistence(timeout:10) || action.exists {
                for _ in 0..<5 {
                    if action.exists && action.isHittable { break }
                    if sheet.exists { sheet.swipeUp() } else { break }
                }
                if action.exists && action.isHittable {
                    attach("share-sheet",safari); action.tap(); picked=true; break
                }
            }
            attach("share-attempt-\(attempt)",safari)
            let close=named(safari,.button,"Close")
            if sheet.exists && close.exists && close.isHittable { close.tap() }
            _ = reload.waitForExistence(timeout:12)
        }
        try require(picked,"Could not reach native Add to Home Screen action")
        let standalone = named(safari,.switch,"Open as Web App")
        if standalone.waitForExistence(timeout:3) && standalone.value as? String == "0" { standalone.tap() }
        let addButton=named(safari,.button,"Add")
        attach("add-to-home-screen",safari)
        try require(addButton.waitForExistence(timeout:8),"Missing Add confirmation");addButton.tap()
        // Observe the installed app partition from the macOS host. Do not
        // query the Web.app accessibility tree while the online launch warms.
        var cacheReady=false
        for attempt in 1...2 {
            _ = try await control("watch-online-\(attempt)")
            try launchIcon()
            for _ in 0..<45 {
                let state=try await control("cache-state")
                if state=="ready" { cacheReady=true; break }
                try await Task.sleep(nanoseconds:2_000_000_000)
            }
            let screen=XCTAttachment(screenshot:XCUIScreen.main.screenshot())
            screen.name="online-icon-\(attempt)";screen.lifetime = .keepAlways;add(screen)
            if cacheReady { break }
            web.terminate()
        }
        _ = try await control("storage-before-stop")
        if web.state != .notRunning { web.terminate() }
        safari.terminate()
        let stopped = try await control("stop"); try require(stopped=="stopped","Origin shutdown failed")
        var accessible=false
        do {
            var req = URLRequest(url:URL(string:"https://127.0.0.1:8765/EarForge/release.json?offline="+UUID().uuidString)!)
            req.cachePolicy = .reloadIgnoringLocalCacheData
            req.timeoutInterval=5
            _ = try await URLSession.shared.data(for:req)
            accessible=true
        } catch { }
        try require(!accessible, "Product origin still reachable from simulator")
        try launchIcon()
        _ = try await control("storage-after-restart")
        try openVersion(web,"standalone-cold-offline")
    }
}
