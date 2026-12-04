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
        var request=URLRequest(url:URL(string:"http://127.0.0.1:8766/"+action)!)
        request.timeoutInterval=125
        let (data,response)=try await URLSession.shared.data(for:request)
        try require((response as? HTTPURLResponse)?.statusCode==200,"Control server rejected "+action)
        return String(decoding:data,as:UTF8.self)
    }
    @MainActor func title(_ app: XCUIApplication) -> Bool {
        named(app,.button,"Plus").waitForExistence(timeout:95)
    }
    @MainActor func tapVisible(_ element: XCUIElement, in app: XCUIApplication) throws {
        for _ in 0..<9 {
            let viewport=app.frame
            let safe=viewport.insetBy(dx:18,dy:28)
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
        let direct=named(safari,.button,"Share")
        func toolbarMore() -> XCUIElement? {
            return safari.buttons.matching(NSPredicate(format:"label ==[c] %@ AND identifier != %@","More","MoreMenuItem")).allElementsBoundByIndex.first {
                !$0.frame.isEmpty && $0.frame.minY > safari.frame.midY && $0.frame.maxX > safari.frame.midX
            }
        }
        for _ in 0..<8 {
            if direct.exists && direct.isHittable { direct.tap();return }
            if let more=toolbarMore() {
                // Use the actual toolbar accessibility frame. A first-run coach overlay can mark the underlying control as not hittable.
                if more.isHittable { more.tap() } else {
                    let close=safari.buttons["xmark.circle.fill"]
                    if close.exists && close.isHittable { close.tap();Thread.sleep(forTimeInterval:0.7) }
                    if let visible=toolbarMore() {
                        let rect=visible.frame
                        safari.coordinate(withNormalizedOffset:.zero).withOffset(CGVector(dx:rect.midX,dy:rect.midY)).tap()
                    }
                }
            } else {
                let close=safari.buttons["xmark.circle.fill"]
                if close.exists && close.isHittable { close.tap() } else { safari.swipeDown() }
            }
            if direct.waitForExistence(timeout:4) && direct.isHittable { direct.tap();return }
            attach("safari-toolbar",safari)
        }
        throw NSError(domain:"EarForge iOS verification",code:2,userInfo:[NSLocalizedDescriptionKey:"Missing native Share action in Safari toolbar"])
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
        let mode=try await control("mode")
        if mode=="restore" {
            _ = try await control("watch")
            try launchIcon()
            let checked=try await control("inspect");try require(checked=="observed","Storage inspection incomplete")
            web.terminate();let stopped=try await control("stop");try require(stopped=="stopped","Origin stayed open")
            try launchIcon();_ = try await control("inspect-cold")
            try openVersion(web,"restored-webclip-cold-offline");return
        }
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
        try tapShare()
        let install=marked(safari,"Add to Home Screen")
        if !install.waitForExistence(timeout:3) || !install.isHittable {
            for _ in 0..<5 { safari.swipeUp(); if install.exists && install.isHittable { break } }
        }
        attach("share-sheet",safari)
        try require(install.exists && install.isHittable,"Share sheet has no Add to Home Screen action")
        install.tap()
        let standalone = named(safari,.switch,"Open as Web App")
        if standalone.waitForExistence(timeout:3) && standalone.value as? String == "0" { standalone.tap() }
        let addButton=named(safari,.button,"Add")
        attach("add-to-home-screen",safari)
        try require(addButton.waitForExistence(timeout:8),"Missing Add confirmation");addButton.tap()
        if mode=="seed" { XCUIDevice.shared.press(.home);return }
        try launchIcon()
        try openVersion(web,"installed-online")
        // Some iOS versions give the installed web app storage separate from Safari.
        // Allow its own service worker to finish the initial precache.
        try await Task.sleep(nanoseconds:12_000_000_000)
        let observed=try await control("inspect");try require(observed=="observed","Standalone inspection failed")
        web.terminate(); safari.terminate()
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
        try openVersion(web,"standalone-cold-offline")
    }
}
