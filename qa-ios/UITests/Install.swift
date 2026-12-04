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
    func control(_ action: String) async throws -> String {
        let (data, response) = try await URLSession.shared.data(from: URL(string:"http://127.0.0.1:8766/"+action)!)
        XCTAssertEqual((response as? HTTPURLResponse)?.statusCode,200)
        return String(decoding:data,as:UTF8.self)
    }
    @MainActor func title(_ app: XCUIApplication) -> Bool {
        named(app,.button,"Plus").waitForExistence(timeout:30)
    }
    @MainActor func openVersion(_ app: XCUIApplication, _ label: String) {
        let plus=named(app,.button,"Plus")
        XCTAssertTrue(plus.waitForExistence(timeout:30),"Missing EarForge home in "+label)
        plus.tap()
        let guide=elements(app,.button,"label CONTAINS[c] %@ OR identifier ==[c] %@","Guide")
        XCTAssertTrue(guide.waitForExistence(timeout:6),"Missing guide")
        if !guide.isHittable { app.swipeUp() }; guide.tap()
        let version=named(app,.staticText,"Version 11.69.0")
        if !version.exists { for _ in 0..<8 { app.swipeUp(); if version.exists { break } } }
        XCTAssertTrue(version.exists,"Version text missing in "+label)
        attach(label+"-version",app)
    }
    @MainActor func tapShare() {
        let share = named(safari,.button,"Share")
        if !share.waitForExistence(timeout:3) {
            let menu = ["More","More Options","Page Menu","More Menu"].map{named(safari,.button,$0)}.first{$0.exists && $0.isHittable}
            if let menu { menu.tap() }
        }
        let shareMenu = marked(safari,"Share")
        XCTAssertTrue(shareMenu.waitForExistence(timeout:7),"Share control missing")
        if share.exists && share.isHittable { share.tap() } else { shareMenu.tap() }
    }
    @MainActor func launchIcon() {
        XCUIDevice.shared.press(.home)
        let icon=elements(spring,.icon,"label BEGINSWITH[c] %@ OR identifier BEGINSWITH[c] %@","EarForge")
        if !icon.waitForExistence(timeout:3) {
            for _ in 0..<4 { spring.swipeLeft(); if icon.exists && icon.isHittable { break } }
        }
        XCTAssertTrue(icon.exists && icon.isHittable,"Missing SpringBoard icon")
        attach("home-screen-icon",spring); icon.tap()
        XCTAssertTrue(web.wait(for:.runningForeground,timeout:15),"Icon did not launch the standalone Web.app")
        XCTAssertNotEqual(safari.state,.runningForeground,"Icon opened a Safari tab")
    }

    @MainActor func testSafariInstallationAndColdStart() async throws {
        let opened = try await control("open"); XCTAssertEqual(opened,"opened")
        XCTAssertTrue(safari.wait(for:.runningForeground,timeout:20))
        for option in ["Continue","Not Now","Start Browsing"] {
            let button=named(safari,.button,option)
            if button.exists && button.isHittable { button.tap() }
        }
        attach("safari-at-product",safari)
        XCTAssertTrue(title(safari),"Candidate failed to boot in Safari")
        tapShare()
        let install=marked(safari,"Add to Home Screen")
        if !install.waitForExistence(timeout:3) || !install.isHittable {
            for _ in 0..<5 { safari.swipeUp(); if install.exists && install.isHittable { break } }
        }
        attach("share-sheet",safari)
        XCTAssertTrue(install.exists && install.isHittable,"Share sheet has no Add to Home Screen action")
        install.tap()
        let standalone = named(safari,.switch,"Open as Web App")
        if standalone.waitForExistence(timeout:3) && standalone.value as? String == "0" { standalone.tap() }
        let addButton=named(safari,.button,"Add")
        attach("add-to-home-screen",safari)
        XCTAssertTrue(addButton.waitForExistence(timeout:8));addButton.tap()
        launchIcon()
        openVersion(web,"installed-online")
        // Some iOS versions give the installed web app storage separate from Safari.
        // Allow its own service worker to finish the initial precache.
        try await Task.sleep(nanoseconds:12_000_000_000)
        web.terminate(); safari.terminate()
        let stopped = try await control("stop"); XCTAssertEqual(stopped,"stopped")
        var accessible=false
        do {
            var req = URLRequest(url:URL(string:"https://127.0.0.1:8765/EarForge/release.json?offline="+UUID().uuidString)!)
            req.cachePolicy = .reloadIgnoringLocalCacheData
            req.timeoutInterval=5
            _ = try await URLSession.shared.data(for:req)
            accessible=true
        } catch { }
        XCTAssertFalse(accessible, "Product origin still reachable from simulator")
        launchIcon()
        openVersion(web,"standalone-cold-offline")
    }
}
