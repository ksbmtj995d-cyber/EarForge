import UIKit
@main
final class App: UIResponder, UIApplicationDelegate {
    var window:UIWindow?
    func application(_ application:UIApplication,didFinishLaunchingWithOptions options:[UIApplication.LaunchOptionsKey:Any]?=nil) -> Bool {
        let screen=UIViewController()
        screen.view.backgroundColor = .white
        let button=UIButton(type:.system)
        button.setTitle("Vérifier la lecture",for:.normal)
        button.accessibilityLabel="Vérifier la lecture"
        button.frame=CGRect(x:24,y:150,width:290,height:80)
        screen.view.addSubview(button)
        let title=UILabel(frame:CGRect(x:24,y:80,width:290,height:52))
        title.text="Témoin vocal natif";title.isAccessibilityElement=true;title.accessibilityTraits = .header
        screen.view.addSubview(title)
        window=UIWindow(frame:UIScreen.main.bounds);window?.rootViewController=screen;window?.makeKeyAndVisible()
        return true
    }
}
