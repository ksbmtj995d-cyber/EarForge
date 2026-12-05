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
    @MainActor func openControl(_ app: XCUIApplication, _ control: XCUIElement, _ next: XCUIElement, _ label: String) throws {
        for _ in 0..<3 {
            if next.exists { return }
            try require(control.waitForExistence(timeout:12),"Control missing: "+label)
            for _ in 0..<8 {
                if control.isHittable && app.frame.contains(CGPoint(x:control.frame.midX,y:control.frame.midY)) { break }
                if control.frame.midY > app.frame.midY { app.swipeUp() } else { app.swipeDown() }
            }
            try require(control.isHittable,"Control is off screen: "+label)
            control.tap()
            if next.waitForExistence(timeout:6) { return }
        }
        attach(label+"-transition-failure",app)
        throw NSError(domain:"EarForge iOS verification",code:4,userInfo:[NSLocalizedDescriptionKey:"Page transition failed: "+label])
    }
    @MainActor func openVersion(_ app: XCUIApplication, _ label: String) throws {
        let plus=named(app,.button,"Plus")
        try require(plus.waitForExistence(timeout:65),"Missing EarForge home in "+label)
        let guide=elements(app,.button,"label BEGINSWITH[c] %@ OR identifier ==[c] %@","Guide.")
        try openControl(app,plus,guide,label+"-menu")
        try openControl(app,guide,named(app,.staticText,"EarForge, chapitre par chapitre"),label+"-guide")
        let version=named(app,.staticText,"Version 11.75.0")
        if !version.waitForExistence(timeout:7) {
            for _ in 0..<10 { app.swipeUp(); if version.exists { break } }
        }
        try require(version.exists,"Version text missing in "+label)
        attach(label+"-version",app)
        if label=="standalone-cold-offline" {
            let partition=elements(app,.button,"label BEGINSWITH[c] %@ OR identifier ==[c] %@","Partition accessible.")
            try openControl(app,named(app,.button,"Retour"),partition,label+"-menu-partition")
            let sample=named(app,.button,"Ouvrir un exemple")
            try openControl(app,partition,sample,label+"-lecteur")
            try openControl(app,sample,named(app,.button,"Dicter la mesure à voix haute"),label+"-exemple")
            let measure=marked(app,"Mesure un.")
            try require(measure.waitForExistence(timeout:15),"The first transcribed measure is absent")
            attach(label+"-partition",app)
        }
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
    @MainActor func installFromSafari() async throws {
        let actions = safari.collectionViews["activityCollectionView"]
        let install = named(safari,.cell,"Add to Home Screen")
        let confirm = named(safari,.button,"Add")
        for attempt in 1...3 {
            if !actions.exists { try tapShare() }
            try require(actions.waitForExistence(timeout:25),"Share action list did not load")
            try require(named(safari,.cell,"Copy").waitForExistence(timeout:20),"Native actions did not finish loading")
            for _ in 0..<8 {
                let area = actions.frame.insetBy(dx:4,dy:20)
                if install.exists && install.isHittable && area.contains(CGPoint(x:install.frame.midX,y:install.frame.midY)) { break }
                let start = actions.coordinate(withNormalizedOffset:CGVector(dx:0.58,dy:0.85))
                let end = actions.coordinate(withNormalizedOffset:CGVector(dx:0.58,dy:0.15))
                start.press(forDuration:0.15,thenDragTo:end)
            }
            try require(install.isHittable,"Missing Add to Home Screen action")
            var previous = install.frame
            var stationary = 0
            for _ in 0..<18 {
                try await Task.sleep(nanoseconds:250_000_000)
                let current = install.frame
                stationary = abs(current.midY-previous.midY) < 1 ? stationary+1 : 0
                previous = current
                if stationary >= 3 { break }
            }
            attach("share-sheet-\(attempt)",safari)
            install.coordinate(withNormalizedOffset:CGVector(dx:0.42,dy:0.50)).tap()
            if confirm.waitForExistence(timeout:18) {
                let standalone = named(safari,.switch,"Open as Web App")
                if standalone.exists && standalone.value as? String == "0" { standalone.tap() }
                attach("add-to-home-screen",safari)
                confirm.tap()
                return
            }
            attach("missing-confirmation-\(attempt)",safari)
            XCUIDevice.shared.press(.home)
            _ = spring.wait(for:.runningForeground,timeout:10)
            let installed = spring.descendants(matching:.icon).matching(NSPredicate(format:"label BEGINSWITH[c] %@", "EarForge")).firstMatch
            if installed.waitForExistence(timeout:5) { return }
            safari.activate()
            try require(safari.wait(for:.runningForeground,timeout:10),"Could not reopen Safari for installation")
        }
        throw NSError(domain:"EarForge iOS verification",code:5,userInfo:[NSLocalizedDescriptionKey:"Add to Home Screen produced neither a confirmation nor an installed icon"])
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
                let processView=web.descendants(matching:.any).matching(NSPredicate(format:"identifier CONTAINS %@", "WebViewProcessID=")).firstMatch
                try require(processView.waitForExistence(timeout:45),"SpringBoard did not open an identified Web.app content process")
                try require(named(web,.button,"Plus").waitForExistence(timeout:65),"Installed Web.app did not show the EarForge menu")
                try require(web.state == .runningForeground,"Web.app lost the foreground before opening the menu")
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
        try await installFromSafari()
        try launchIcon()
        try openVersion(web,"installed-online")
        // Some iOS versions give the installed web app storage separate from Safari.
        // Allow its own service worker to finish the initial precache.
        try await Task.sleep(nanoseconds:12_000_000_000)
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
