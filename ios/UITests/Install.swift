import XCTest
final class EcoutePaire:XCTestCase {
    let safari=XCUIApplication(bundleIdentifier:"com.apple.mobilesafari"), host=XCUIApplication()
    override func setUp(){super.setUp();continueAfterFailure=false}
    @MainActor func request(_ name:String,_ payload:[String:Any]?=nil) async throws{
        var query=URLRequest(url:URL(string:"http://127.0.0.1:8766/"+name)!)
        query.timeoutInterval=65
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
            try await request(name,["name":name,"word":target,"commandesVoisines":[control,"Mesure suivante"],"texteEntendu":phrase(target),"commandeVoisineEntendue":phrase(control)||phrase("Mesure suivante"),"positive":ok,"observations":paroles,"errors":erreurs,"error":paroles.isEmpty ? erreurs.prefix(2).joined(separator:" — "):"","préparation":["route":trajet,"voiceOverServiceEnabled":vo.isEnabled],"voiceOverServiceEnabled":vo.isEnabled])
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
        var finalOK=false
        for version in ["ancienne","candidate","candidate2"]{
            paroles=[];erreurs=[];trajet=[]
            do{
                try await request(version)
                if safari.state != .runningForeground{safari.activate()}
                for label in ["Continue","Not Now","Start Browsing","Continuer","Plus tard"]{
                    let b=button(label)
                    if b.exists && b.isHittable{b.tap()}
                }
                for (label,next) in [("Plus","Partition accessible"),("Partition accessible","Ouvrir un morceau complet"),("Ouvrir un morceau complet","Choisir la mesure")]{
                    try touch(label,next);try await Task.sleep(nanoseconds:420_000_000);trajet.append(label)
                }
                try await Task.sleep(nanoseconds:600_000_000)
                record("changement d’application",{try vo.currentSpeech()})
                let target="Parcourir et écouter"
                let candidates=safari.descendants(matching:.any).matching(NSPredicate(format:"label BEGINSWITH[cd] %@",target)).allElementsBoundByIndex
                for item in candidates.prefix(4) where item.isHittable && !item.frame.isEmpty {
                    item.coordinate(withNormalizedOffset:CGVector(dx:0.5,dy:0.48)).tap()
                    record("contact sur le titre rendu",{try vo.currentSpeech()});break
                }
                record("entrée dans le conteneur Safari",{try vo.moveIn()})
                record("élément précédent",{try vo.moveBackward()})
                for i in 1...18{
                    record("élément suivant "+String(i),{try vo.moveForward()})
                    if phrase(target) && (phrase("Choisir la mesure") || phrase("Mesure suivante")){break}
                    if i==4 && paroles.isEmpty{
                        let area=safari.webViews.firstMatch
                        if area.exists{area.coordinate(withNormalizedOffset:CGVector(dx:0.42,dy:0.34)).tap()}
                        record("repositionnement dans la page",{try vo.currentSpeech()});record("nouvelle entrée dans le contenu",{try vo.moveIn()})
                    }
                    if i>=7 && paroles.isEmpty{break}
                }
            }catch{erreurs.append(String(describing:error))}
            let ok=phrase("Parcourir et écouter") && (phrase("Choisir la mesure")||phrase("Mesure suivante"))
            try await save(version,"Parcourir et écouter","Choisir la mesure",ok)
            if version.hasPrefix("candidate") && ok {finalOK=true;break}
        }
        XCTAssertTrue(finalOK,"Titre et commande vocale attendus sur le candidat")
    }
}
