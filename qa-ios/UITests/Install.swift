import XCTest

final class NativeDuration: XCTestCase {
    let safari=XCUIApplication(bundleIdentifier:"com.apple.mobilesafari")
    func note(_ label:String){
        let tree=XCTAttachment(string:safari.debugDescription);tree.name=label;tree.lifetime = .keepAlways;add(tree)
    }
    override func setUp(){super.setUp();continueAfterFailure=false}
    override func tearDown(){if testRun?.hasSucceeded==false{note("echec")};super.tearDown()}
    func server(_ route:String) async throws -> String{
        let (data,response)=try await URLSession.shared.data(from:URL(string:"http://127.0.0.1:8766/"+route)!)
        XCTAssertEqual((response as? HTTPURLResponse)?.statusCode,200)
        return String(decoding:data,as:UTF8.self)
    }
    @MainActor func named(_ word:String,_ type:XCUIElement.ElementType = .button)->XCUIElement{
        safari.descendants(matching:type).matching(NSPredicate(format:"label ==[c] %@ OR identifier ==[c] %@",word,word)).firstMatch
    }
    @MainActor func tap(_ node:XCUIElement,_ direction:Bool=false) throws{
        guard node.waitForExistence(timeout:20) else {throw trouble("Commande absente")}
        for _ in 0..<10{
            if node.isHittable && node.isEnabled {node.tap();return}
            if direction{safari.swipeDown()}else{safari.swipeUp()}
        }
        throw trouble("Commande non touchable : "+node.debugDescription)
    }
    func trouble(_ why:String)->NSError{NSError(domain:"EarForge iPad",code:1,userInfo:[NSLocalizedDescriptionKey:why])}
    @MainActor func settings() throws -> XCUIElement{
        try tap(named("Réglages"))
        let query=safari.descendants(matching:.any).matching(NSPredicate(format:"(label CONTAINS[c] %@ OR identifier ==[c] %@ OR value ==[c] %@) AND (elementType == %d OR elementType == %d OR elementType == %d OR elementType == %d)","Temps maximal souhaité","duration","Adaptatif",XCUIElement.ElementType.popUpButton.rawValue,XCUIElement.ElementType.button.rawValue,XCUIElement.ElementType.picker.rawValue,XCUIElement.ElementType.comboBox.rawValue)).firstMatch
        guard query.waitForExistence(timeout:25) else{note("reglages-absence-select");throw trouble("Durée absente")}
        return query
    }
    @MainActor func testDurationCold() async throws{
        let open=try await server("open");XCTAssertEqual(open,"opened");XCTAssertTrue(safari.wait(for:.runningForeground,timeout:55))
        for title in ["Continue","Not Now","Start Browsing"]{let b=named(title);if b.exists && b.isHittable{b.tap()}}
        XCTAssertTrue(named("Plus").waitForExistence(timeout:95))
        // On a new simulator the first visit seeds the complete service-worker cache.
        try await Task.sleep(nanoseconds:16_000_000_000)
        let stopped=try await server("stop");XCTAssertEqual(stopped,"stopped")
        var reached=false;do{var r=URLRequest(url:URL(string:"https://127.0.0.1:8765/EarForge/uncached-check")!);r.cachePolicy = .reloadIgnoringLocalCacheData;r.timeoutInterval=4;_ = try await URLSession.shared.data(for:r);reached=true}catch{}
        XCTAssertFalse(reached);safari.terminate();_ = try await server("offline");XCTAssertTrue(named("Plus").waitForExistence(timeout:75))
        note("accueil-hors-ligne")
        let choice=try settings();note("reglage-initial")
        XCTAssertTrue(choice.isEnabled)
        _ = try await server("sample-initial"); try tap(choice)
        note("selecteur-natif")
        let wheel=safari.pickerWheels.firstMatch
        if wheel.waitForExistence(timeout:2){
            wheel.adjust(toPickerWheelValue:"10 minutes")
            for label in ["Done","Terminé","OK"]{let b=named(label);if b.exists && b.isHittable{b.tap();break}}
        }else{
            let option=safari.descendants(matching:.any).matching(NSPredicate(format:"label ==[c] %@ OR label BEGINSWITH[c] %@","10 minutes","10 minutes,")).firstMatch
            try tap(option)
        }
        note("dix-avant-navigation");_ = try await server("sample-before-nav")
        try tap(named("Retour"),true);XCTAssertTrue(named("Plus").waitForExistence(timeout:15));_ = try await server("sample-home")
        try tap(named("Progression"));XCTAssertTrue(named("Retour").waitForExistence(timeout:15));_ = try await server("sample-progress")
        try tap(named("Retour"),true);XCTAssertTrue(named("Plus").waitForExistence(timeout:15));_ = try await server("sample-home-again")
        let reload=named("Reload");if reload.exists && reload.isHittable{reload.tap()}else{_ = try await server("offline")}
        XCTAssertTrue(named("Plus").waitForExistence(timeout:75));_ = try settings();note("reglage-recharge");_ = try await server("sample-reload")
        safari.terminate();_ = try await server("offline");XCTAssertTrue(named("Plus").waitForExistence(timeout:75));_ = try settings();note("reglage-reouvert");_ = try await server("sample-reopened")
    }
}
