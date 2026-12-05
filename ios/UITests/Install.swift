import XCTest
final class GroupSpeech:XCTestCase {
    let safari=XCUIApplication(bundleIdentifier:"com.apple.mobilesafari")
    override func setUp(){super.setUp();continueAfterFailure=false}
    @MainActor func backend(_ route:String,_ content:[String:Any]?=nil) async throws -> [String:Any]{
        var r=URLRequest(url:URL(string:"http://127.0.0.1:8766/"+route)!)
        r.timeoutInterval=115
        if let data=content{r.httpMethod="POST";r.httpBody=try JSONSerialization.data(withJSONObject:data)}
        let (data,_)=try await URLSession.shared.data(for:r)
        return try JSONSerialization.jsonObject(with:data) as? [String:Any] ?? [:]
    }
    @MainActor func native(_ label:String) -> XCUIElement{
        safari.descendants(matching:.button).matching(NSPredicate(format:"label BEGINSWITH[cd] %@",label)).firstMatch
    }
    @MainActor func prepareWithTouch(_ labels:[String])throws{
        for name in ["Continue","Not Now","Start Browsing","Continuer","Plus tard"]{
            let intro=native(name)
            if intro.exists && intro.isHittable{intro.tap()}
        }
        for label in labels{
            let b=native(label)
            guard b.waitForExistence(timeout:8) else{throw NSError(domain:"Écoute groupe",code:2,userInfo:[NSLocalizedDescriptionKey:"Commande absente "+label])}
            for _ in 0..<6{
                if b.isHittable{break}
                if b.frame.midY < safari.frame.midY{safari.swipeDown()}else{safari.swipeUp()}
            }
            guard b.isHittable else{throw NSError(domain:"Écoute groupe",code:3,userInfo:[NSLocalizedDescriptionKey:"Commande hors fenêtre "+label])}
            b.tap()
        }
    }
    @MainActor func testNativeSpeech() async throws{
        guard #available(iOS 27,*) else{throw XCTSkip("iOS 27 requis pour le service de parole")}
        let vo=XCUIDevice.shared.voiceOverService
        defer{try? vo.disable()}
        let cases:[(String,[String],String,[String])]=[
         ("partition-lecture",["Plus","Partition accessible","Ouvrir un morceau complet"],"Parcourir et écouter",["Choisir la mesure","Mesure suivante"]),
         ("accompagnement",["Plus","Accompagnement"],"Morceau",["Style","Tonalité"]),
         ("reconstruction",["Plus","Reconstruire plusieurs mélodies"],"Exercice",["Nombre de voix","Difficulté"]),
         ("partition-unite",["Plus","Partition accessible","Ouvrir un morceau complet"],"Travailler par unité",["Dicter puis jouer","Jouer l’unité"]),
         ("voix",["Plus","Reconstruire plusieurs mélodies"],"Voix inférieure",["Départ","Réponse","Écouter seulement"]),
         ("dictee",["Plus","Dictée rythmique"],"Difficulté",["Adaptatif","Choisir la mesure"])]
        var completed=0
        for (tag,route,target,nearby) in cases.prefix(1){
            var history=[[String:String]](),failures=[String](),stage=[String:Any]()
            func append(_ label:String,_ obtain:()throws -> XCUIVoiceOverService.Output){
                do {let value=try obtain().utterance
                    history.append(["label":label,"speech":value])}
                catch {failures.append(label+" — "+String(describing:error))}
            }
            do{
                if vo.isEnabled{try vo.disable()}
                stage=try await backend("prepare/"+tag)
                if safari.state != .runningForeground {safari.activate()}
                if stage["mode"] as? String=="parcours tactile Safari" {try prepareWithTouch(route)}
                try vo.enable()
                try await Task.sleep(nanoseconds:450_000_000)
                append("parole à l’entrée", {try vo.currentSpeech()})
                let center=safari.webViews.firstMatch
                let all=safari.descendants(matching:.any).matching(NSPredicate(format:"label ==[cd] %@",target)).allElementsBoundByIndex
                if let item=all.first(where:{$0.exists && $0.isHittable && !$0.frame.isEmpty}){
                    item.coordinate(withNormalizedOffset:CGVector(dx:0.50,dy:0.50)).tap()
                    try await Task.sleep(nanoseconds:450_000_000)
                    append("contact sur le libellé visible",{try vo.currentSpeech()})
                }
                if let pt=stage["point"] as? [String:Any],let x=pt["x"] as? Double,let y=pt["y"] as? Double,center.exists,x>=0,x<=1,y>=0,y<=1{
                    center.coordinate(withNormalizedOffset:CGVector(dx:x,dy:y)).tap()
                    try await Task.sleep(nanoseconds:350_000_000)
                    append("contact géométrique dans la vue Web",{try vo.currentSpeech()})
                }
                append("élément précédent",{try vo.moveBackward()})
                var missing=0
                for i in 1...22{
                    let size=history.count;append("élément suivant "+String(i),{try vo.moveForward()})
                    if history.count==size {missing+=1}else{missing=0}
                    if i==3 && missing>0 {
                        center.coordinate(withNormalizedOffset:CGVector(dx:0.48,dy:0.5)).tap()
                        append("contact central",{try vo.currentSpeech()})
                    }
                    if missing>=5{break}
                    let title=history.contains{$0["speech"]?.localizedCaseInsensitiveContains(target)==true}
                    let control=history.contains{r in nearby.contains{r["speech"]?.localizedCaseInsensitiveContains($0)==true}}
                    if i>=6 && title && control {break}
                }
            }catch{failures.append(String(describing:error))}
            let seen=history.contains{$0["speech"]?.localizedCaseInsensitiveContains(target)==true}
            let adjacent=history.contains{r in nearby.contains{r["speech"]?.localizedCaseInsensitiveContains($0)==true}}
            let pass=seen && adjacent
            if pass{completed+=1}
            _=try await backend(tag,["name":tag,"word":target,"steps":route,"positive":pass,"texteEntendu":seen,"commandeVoisineEntendue":adjacent,"commandesVoisines":nearby,"observations":history,"errors":failures,"error":history.isEmpty ? failures.prefix(2).joined(separator:" — "):"","préparation":stage,"voiceOverServiceEnabled":vo.isEnabled])
        }
        XCTAssertGreaterThan(completed,0)
    }
}
