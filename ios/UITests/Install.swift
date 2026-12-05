import XCTest
final class EcoutePaire:XCTestCase {
    let safari=XCUIApplication(bundleIdentifier:"com.apple.mobilesafari"), host=XCUIApplication()
    override func setUp(){super.setUp();continueAfterFailure=false}
    @MainActor func request(_ name:String,_ payload:[String:Any]?=nil) async throws{
        var query=URLRequest(url:URL(string:"http://127.0.0.1:8766/"+name)!)
        query.timeoutInterval=100
        if let data=payload{query.httpMethod="POST";query.httpBody=try JSONSerialization.data(withJSONObject:data)}
        let (_,r)=try await URLSession.shared.data(for:query)
        XCTAssertEqual((r as? HTTPURLResponse)?.statusCode,200)
    }
    @MainActor func button(_ name:String)->XCUIElement{
        safari.buttons.matching(NSPredicate(format:"label BEGINSWITH[cd] %@",name)).firstMatch
    }
    @MainActor func touch(_ name:String,_ suivant:String)throws{
        let el=button(name)
        guard el.waitForExistence(timeout:25) else{throw NSError(domain:"Paire",code:1,userInfo:[NSLocalizedDescriptionKey:"Commande absente "+name])}
        for _ in 0..<8{
            if el.isHittable{
                let position=el.coordinate(withNormalizedOffset:CGVector(dx:0.50,dy:0.50))
                position.tap()
                let next=safari.descendants(matching:.any).matching(NSPredicate(format:"label BEGINSWITH[cd] %@",suivant)).firstMatch
                if next.waitForExistence(timeout:2){return}
                if el.exists && el.isHittable {position.doubleTap()}
                guard next.waitForExistence(timeout:6) else{throw NSError(domain:"Paire",code:3,userInfo:[NSLocalizedDescriptionKey:"Écran suivant absent après "+name])}
                return
            }
            if el.frame.midY < safari.frame.midY{safari.swipeDown()}else{safari.swipeUp()}
        }
        throw NSError(domain:"Paire",code:2,userInfo:[NSLocalizedDescriptionKey:"Commande hors écran "+name])
    }
    @MainActor func testMemeService()async throws{
        guard #available(iOS 27,*)else{throw XCTSkip("iOS 27 requis")}
        let vo=XCUIDevice.shared.voiceOverService
        defer {try? vo.disable()}
        var paroles=[[String:String]](),erreurs=[String](),trajet=[String]()
        func record(_ label:String,_ op:()throws->XCUIVoiceOverService.Output){
            do{let text=try op().utterance;paroles.append(["label":label,"speech":text])}
            catch{erreurs.append(label+" — "+String(describing:error))}
        }
        func phrase(_ term:String)->Bool{paroles.contains{$0["speech"]?.localizedCaseInsensitiveContains(term)==true}}
        func save(_ name:String,_ target:String,_ control:String,_ ok:Bool)async throws{
            try await request(name,["name":name,"word":target,"commandesVoisines":[control,"Choisir la mesure et les divisions"],"texteEntendu":phrase(target),"commandeVoisineEntendue":phrase(control)||phrase("Choisir la mesure et les divisions"),"positive":ok,"observations":paroles,"errors":erreurs,"error":paroles.isEmpty ? erreurs.prefix(2).joined(separator:" — "):"","préparation":["route":trajet,"voiceOverServiceEnabled":vo.isEnabled],"voiceOverServiceEnabled":vo.isEnabled])
        }
        // Each application is navigated while VoiceOver stays enabled on the same device.
        host.launch()
        if !vo.isEnabled{try vo.enable()}
        try await Task.sleep(nanoseconds:1_200_000_000)
        record("service avant déplacement",{try vo.currentSpeech()})
        let native=host.buttons["Vérifier la lecture"]
        if native.waitForExistence(timeout:8){
            native.coordinate(withNormalizedOffset:CGVector(dx:0.5,dy:0.5)).tap()
            record("contact bouton UIKit",{try vo.currentSpeech()})
        }
        record("entrée dans le conteneur UIKit",{try vo.moveIn()})
        for i in 1...4{record("témoin UIKit "+String(i),{try vo.moveForward()});if phrase("Vérifier la lecture") || phrase("Témoin vocal natif"){break}}
        try await save("etalonnage","Témoin vocal natif","Vérifier la lecture",phrase("Vérifier la lecture")||phrase("Témoin vocal natif"))
        var completed=0
        for variant in ["fieldset","radiogroup"]{
            paroles=[];erreurs=[];trajet=[]
            do{
                try await request("open/"+variant)
                if safari.state != .runningForeground{safari.activate()}
                for name in ["Continue","Not Now","Start Browsing","Continuer","Plus tard"]{
                    let b=button(name);if b.exists && b.isHittable{b.tap()}
                }
                let radio=safari.descendants(matching:.any).matching(NSPredicate(format:"label BEGINSWITH[cd] %@","Adaptatif")).firstMatch
                guard radio.waitForExistence(timeout:18) else{throw NSError(domain:"Radio",code:1,userInfo:[NSLocalizedDescriptionKey:"Option Adaptatif absente du navigateur"])}
                trajet.append("Dictée, option Adaptatif disponible")
                let names=["Difficulté","Adaptatif"]
                record("énoncé courant dans la Dictée",{try vo.currentSpeech()})
                for name in names{
                    let all=safari.descendants(matching:.any).matching(NSPredicate(format:"label BEGINSWITH[cd] %@",name)).allElementsBoundByIndex
                    if let el=all.first(where:{$0.isHittable && !$0.frame.isEmpty}){
                        el.coordinate(withNormalizedOffset:CGVector(dx:0.48,dy:0.5)).tap()
                        record("contact "+name,{try vo.currentSpeech()})
                    }
                    if phrase("Difficulté") && phrase("Adaptatif"){break}
                }
                record("entrée dans la zone du groupe",{try vo.moveIn()})
                for i in 1...6{record("élément précédent "+String(i),{try vo.moveBackward()});if phrase("Difficulté"){break}}
                for i in 1...14{
                    record("élément suivant "+String(i),{try vo.moveForward()})
                    if phrase("Difficulté") && phrase("Adaptatif") && phrase("Choisir la mesure"){break}
                    if i>=6 && paroles.isEmpty{break}
                }
                let manuel=safari.descendants(matching:.any).matching(NSPredicate(format:"label BEGINSWITH[cd] %@","Choisir la mesure et les divisions")).firstMatch
                guard manuel.waitForExistence(timeout:10) && manuel.isHittable else{throw NSError(domain:"Radio",code:2,userInfo:[NSLocalizedDescriptionKey:"Commande manuelle introuvable"])}
                let pt=manuel.coordinate(withNormalizedOffset:CGVector(dx:0.47,dy:0.50))
                pt.tap()
                record("option manuelle, premier contact",{try vo.currentSpeech()})
                let power=safari.descendants(matching:.any).matching(NSPredicate(format:"label BEGINSWITH[cd] %@","Mesure et divisions")).firstMatch
                if !power.waitForExistence(timeout:2){pt.doubleTap()}
                try await Task.sleep(nanoseconds:500_000_000)
                record("option manuelle après activation",{try vo.currentSpeech()})
                try await request("reload/"+variant)
            }catch{erreurs.append(String(describing:error))}
            let ok=phrase("Difficulté") && phrase("Adaptatif")
            try await save(variant,"Difficulté","Adaptatif",ok);if ok{completed+=1}
        }
        XCTAssertGreaterThan(completed,0,"Au moins une représentation du véritable écran doit être entendue")
    }
}
