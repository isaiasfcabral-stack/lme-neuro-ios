import UIKit

/// Ciclo de vida por cena, exigido a partir do SDK do iOS 27. A janela e o
/// CAPBridgeViewController vêm do storyboard Main (UISceneStoryboardFile).
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    private var capaPrivacidade: UIView?

    /// Capa lisa antes do retrato que o iOS guarda para o seletor de apps:
    /// os dados do paciente não aparecem nele.
    func sceneDidEnterBackground(_ scene: UIScene) {
        guard capaPrivacidade == nil, let w = window else { return }
        let capa = UIView(frame: w.bounds)
        capa.backgroundColor = .systemBackground
        capa.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        w.addSubview(capa)
        capaPrivacidade = capa
    }

    func sceneWillEnterForeground(_ scene: UIScene) {
        capaPrivacidade?.removeFromSuperview()
        capaPrivacidade = nil
    }
}
