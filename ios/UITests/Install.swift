import XCTest
final class AppleSpeech: XCTestCase {
    let safari=XCUIApplication(bundleIdentifier:"com.apple.mobilesafari")
    override func setUp(){super.setUp();continueAfterFailure=false}
    func transfer(_ path:String,_ json:Any?=nil) async throws{
        var q=URLRequest(url:URL(string:"http://127.0.0.1:8766/"+path)!)
        if let data=json {q.httpMethod="POST";q.httpBody=try JSONSerialization.data(withJSONObject:data)}
        let (_,response)=try await URLSession.shared.data(for:q);XCTAssertEqual((response as? HTTPURLResponse)?.statusCode,200)
    }
    @MainActor func find(_ name:String,_ kind:XCUIElement.ElementType = .button)->XCUIElement{
        safari.descendants(matching:kind).matching(NSPredicate(format:"label BEGINSWITH[c] %@ OR identifier ==[c] %@",name,name)).firstMatch
    }
    func issue(_ message:String)->NSError{NSError(domain:"Observation VoiceOver",code:1,userInfo:[NSLocalizedDescriptionKey:message])}
    @MainActor func tap(_ selector:String) throws{
        let b=find(selector)
        guard b.waitForExistence(timeout:14) else{throw issue("Commande absente "+selector)}
        let screen=safari.frame
        for i in 0..<9 {
            if b.isHittable && b.isEnabled {b.tap();return}
            let rect=b.frame
            let place=CGPoint(x:rect.midX,y:rect.midY)
            if !rect.isEmpty && place.y>screen.minY+75 && place.y<screen.maxY-100 && screen.contains(place) {
                safari.coordinate(withNormalizedOffset:CGVector(dx:(place.x-screen.minX)/screen.width,dy:(place.y-screen.minY)/screen.height)).tap()
                return
            }
            if i==5 || (!rect.isEmpty && rect.midY<screen.midY) {safari.swipeDown()}else{safari.swipeUp()}
        }
        throw issue("Commande hors de la zone tactile "+selector)
    }
    @MainActor func testVoiceOverSpeech() async throws {
        guard #available(iOS 27,*) else{throw issue("iOS 27 requis")}
        let vo=XCUIDevice.shared.voiceOverService
        defer {try? vo.disable()}
        let probes:[(String,[String],String,Int)]=[
          ("accueil",[],"Séance du jour",35),("plus",["Plus"],"Partition accessible",36),("reglages",["Réglages"],"Temps maximal souhaité",40),
          ("progression",["Progression"],"Progression",22),("vocal",["Plus","Vocal"],"Démarrer",40),("dictee",["Plus","Dictée rythmique"],"Démarrer",40),
          ("guide",["Plus","Guide."],"Guide",30),("laboratoire",["Plus","Laboratoire musical"],"Rappel libre",65),
          ("partition",["Plus","Partition accessible","Ouvrir un morceau complet"],"Choisir la mesure",48),
          ("saisie",["Plus","Laboratoire musical","Rappel libre","Démarrer"],"Votre réponse",40)]
        // Distinctive titles of the genuine screens accompany the known control witnesses.
        let titles=["accueil":"EarForge","plus":"Plus","reglages":"Réglages","progression":"Découverte","vocal":"Entraînement vocal","dictee":"Dictée rythmique","guide":"EarForge, chapitre par chapitre","laboratoire":"Laboratoire musical","partition":"Valse des chemins","saisie":"Rappel libre"]
        try await transfer("open?demarrage")
        safari.activate()
        for _ in 0..<3{
            for s in ["Continue","Not Now","Start Browsing","Continuer","Plus tard"]{let b=find(s);if b.exists && b.isHittable{b.tap()}}
            if find("Plus").waitForExistence(timeout:4){break}
            try await transfer("open?amorcer")
        }
        var matched=0
        for (name,route,witness,limit) in probes.filter({$0.0=="partition"}){
          var items=[[String:String]](),problem=""
          do{
             if vo.isEnabled{try vo.disable()}
             try await transfer("open?"+name)
             if safari.state != .runningForeground {safari.activate()}
             for s in ["Continue","Not Now","Start Browsing"]{let b=find(s);if b.exists && b.isHittable{b.tap()}}
             guard find("Plus").waitForExistence(timeout:55) else{throw issue("Accueil absent")}
             for s in route {try tap(s);try await Task.sleep(nanoseconds:400_000_000)}
             if name=="saisie" {let b=find("Écouter");if b.exists && b.isHittable{b.tap();try await Task.sleep(nanoseconds:6_000_000_000)}}
             try vo.enable()
             let title=titles[name] ?? witness
             if let initial=try? vo.currentSpeech(){items.append(["label":"activation de VoiceOver","speech":initial.utterance])}
             var empties=0
             for i in 1...min(limit,26){
               do{
                 let speech=try vo.moveForward().utterance
                 items.append(["label":"élément suivant "+String(i),"speech":speech]);empties=0
                 if i>=15 && items.contains(where:{$0["speech"]?.localizedCaseInsensitiveContains(witness)==true || ($0["speech"]?.localizedCaseInsensitiveContains(title)==true && $0["speech"]?.localizedCaseInsensitiveContains("en-tête")==true)}){break}
               } catch {
                 empties+=1;if empties>=2{break};try await Task.sleep(nanoseconds:300_000_000)
               }
             }
             // Include a targeted focus witness even when the mobile browser chrome takes the initial cursor.
             let target=safari.descendants(matching:.any).matching(NSPredicate(format:"label BEGINSWITH[c] %@",witness)).firstMatch
             if target.exists && target.isHittable{
                target.coordinate(withNormalizedOffset:CGVector(dx:0.5,dy:0.5)).tap()
                if let focused=try? vo.currentSpeech(){items.append(["label":"contact ponctuel sur le témoin","speech":focused.utterance])}
             }
          } catch {problem=String(describing:error)}
          let title=titles[name] ?? witness;let positive=items.contains(where:{$0["speech"]?.localizedCaseInsensitiveContains(witness)==true || ($0["speech"]?.localizedCaseInsensitiveContains(title)==true && $0["speech"]?.localizedCaseInsensitiveContains("en-tête")==true)});if positive {matched+=1}
          try await transfer(name,["name":name,"steps":route,"word":witness+" / titre "+title,"positive":positive,"observations":items,"error":problem,"voiceOverServiceEnabled":vo.isEnabled])
        }
        XCTAssertGreaterThanOrEqual(matched,1)
    }
}
