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
        // The web view runs edge to edge under the native bars; UIKit adds the bar insets.
        let pageColor = UIColor(red: 11 / 255, green: 23 / 255, blue: 32 / 255, alpha: 1)   // #0B1720
        web.isOpaque = true
        web.backgroundColor = pageColor
        web.underPageBackgroundColor = pageColor
        web.scrollView.backgroundColor = pageColor
        web.scrollView.contentInsetAdjustmentBehavior = .automatic
        web.allowsBackForwardNavigationGestures = false

        // No pinch-zoom anywhere in the app.
        web.scrollView.minimumZoomScale = 1
        web.scrollView.maximumZoomScale = 1
        web.scrollView.bouncesZoom = false
        web.scrollView.pinchGestureRecognizer?.isEnabled = false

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
            observers.append(NotificationCenter.default.addObserver(
                forName: .betAnswered, object: nil, queue: .main
            ) { [weak self] note in
                guard let id = note.userInfo?["id"] as? String,
                      let ok = note.userInfo?["ok"] as? Bool else { return }
                // Only the webview that asked has a pending promise for this id.
                self?.evaluate("window.__resolveBet && window.__resolveBet(\"\(id)\", \(ok))")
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
            case "hud":
                if let bet = (payload["bet"] as? NSNumber)?.intValue {
                    DispatchQueue.main.async { self.store.bet = bet }
                }
            case "haptic":
                haptic(payload["style"] as? String ?? "light")
            case "toast":
                store.showToast(payload["message"] as? String ?? "")
            case "navigate":
                if let raw = payload["page"] as? String, let page = AppPage(rawValue: raw) {
                    DispatchQueue.main.async { self.store.open(page) }
                }
            case "confirmReset":
                DispatchQueue.main.async { self.store.showResetConfirm = true }
            case "confirmBet":
                let bet = PendingBet(
                    id: payload["id"] as? String ?? UUID().uuidString,
                    game: payload["game"] as? String ?? "this game",
                    amount: (payload["amount"] as? NSNumber)?.intValue ?? 0
                )
                DispatchQueue.main.async { self.store.enqueueBet(bet) }
            case "setting":
                if let key = payload["key"] as? String, let value = payload["value"] {
                    DispatchQueue.main.async { self.store.setSetting(key: key, value: value) }
                }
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
