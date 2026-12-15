import SwiftUI
import UIKit
import WebKit

/// One WKWebView per tab. Each loads web/index.html with a hash that selects its page.
struct GameWebView: UIViewRepresentable {
    let page: AppPage
    let store: WalletStore

    func makeCoordinator() -> Coordinator {
        Coordinator(store: store)
    }

    func makeUIView(context: Context) -> WKWebView {
        let controller = WKUserContentController()
        controller.add(context.coordinator, name: "native")

        // Seed the web layer with the native copy of the wallet before any page script runs.
        let seed = store.walletJSON ?? "null"
        controller.addUserScript(WKUserScript(
            source: "window.NATIVE_WALLET = \(seed);",
            injectionTime: .atDocumentStart,
            forMainFrameOnly: true
        ))

        let config = WKWebViewConfiguration()
        config.userContentController = controller
        config.allowsInlineMediaPlayback = true

        let web = WKWebView(frame: .zero, configuration: config)
        web.isOpaque = false
        web.backgroundColor = .black
        web.scrollView.backgroundColor = .black
        web.allowsBackForwardNavigationGestures = false
        context.coordinator.attach(web)

        if let index = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "web") {
            let folder = index.deletingLastPathComponent()
            let target = URL(string: index.absoluteString + "#" + page.rawValue) ?? index
            web.loadFileURL(target, allowingReadAccessTo: folder)
        }
        return web
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKScriptMessageHandler {
        private let store: WalletStore
        private weak var web: WKWebView?
        private var observers: [NSObjectProtocol] = []

        init(store: WalletStore) {
            self.store = store
            super.init()
        }

        deinit {
            observers.forEach { NotificationCenter.default.removeObserver($0) }
        }

        func attach(_ web: WKWebView) {
            self.web = web
            observers.append(NotificationCenter.default.addObserver(
                forName: .walletChanged, object: nil, queue: .main
            ) { [weak self] note in
                guard let json = note.object as? String else { return }
                self?.evaluate("Wallet.externalUpdate(\(json))")
            })
            observers.append(NotificationCenter.default.addObserver(
                forName: .walletReset, object: nil, queue: .main
            ) { [weak self] _ in
                self?.evaluate("Wallet.resetFromNative()")
            })
        }

        private func evaluate(_ js: String) {
            web?.evaluateJavaScript(js, completionHandler: nil)
        }

        // Messages from web/js: { type, payload }
        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            guard let body = message.body as? [String: Any],
                  let type = body["type"] as? String else { return }
            let payload = body["payload"] as? [String: Any] ?? [:]

            switch type {
            case "wallet":
                if let data = try? JSONSerialization.data(withJSONObject: payload),
                   let json = String(data: data, encoding: .utf8) {
                    store.update(json: json)
                }
            case "haptic":
                haptic(payload["style"] as? String ?? "light")
            case "toast":
                store.showToast(payload["message"] as? String ?? "")
            case "navigate":
                if let page = payload["page"] as? String,
                   let index = AppPage.allCases.firstIndex(where: { $0.rawValue == page }) {
                    DispatchQueue.main.async { self.store.selectedIndex = index }
                }
            case "confirmReset":
                DispatchQueue.main.async { self.store.showResetConfirm = true }
            default:
                break
            }
        }

        private func haptic(_ style: String) {
            switch style {
            case "success": UINotificationFeedbackGenerator().notificationOccurred(.success)
            case "error": UINotificationFeedbackGenerator().notificationOccurred(.error)
            case "heavy": UIImpactFeedbackGenerator(style: .heavy).impactOccurred()
            default: UIImpactFeedbackGenerator(style: .light).impactOccurred()
            }
        }
    }
}
