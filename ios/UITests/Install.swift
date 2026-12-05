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
        for _ in 0..<12 {
            if b.isHittable && b.isEnabled {b.tap();return}
            safari.swipeUp()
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
          ("partition",["Plus","Partition accessible","Ouvrir un morceau complet"],"Valse des chemins",48),
          ("saisie",["Plus","Laboratoire musical","Rappel libre","Démarrer"],"Votre réponse",40)]
        var matched=0
        for (name,route,witness,limit) in probes{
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
             items.append(["label":"activation de VoiceOver","speech":try vo.currentSpeech().utterance])
             for i in 1...limit{
               let speech=try vo.moveForward().utterance
               items.append(["label":"élément suivant "+String(i),"speech":speech])
               if i>9 && items.contains(where:{$0["speech"]?.localizedCaseInsensitiveContains(witness)==true}){break}
             }
             // Include a targeted focus witness even when the mobile browser chrome takes the initial cursor.
             let target=safari.descendants(matching:.any).matching(NSPredicate(format:"label BEGINSWITH[c] %@",witness)).firstMatch
             if target.exists && target.isHittable{
                target.coordinate(withNormalizedOffset:CGVector(dx:0.5,dy:0.5)).tap()
                items.append(["label":"contact ponctuel sur le témoin","speech":try vo.currentSpeech().utterance])
             }
          } catch {problem=String(describing:error)}
          let positive=items.contains(where:{$0["speech"]?.localizedCaseInsensitiveContains(witness)==true});if positive {matched+=1}
          try await transfer(name,["name":name,"steps":route,"word":witness,"positive":positive,"observations":items,"error":problem,"voiceOverServiceEnabled":vo.isEnabled])
        }
        XCTAssertGreaterThanOrEqual(matched,2)
    }
}
