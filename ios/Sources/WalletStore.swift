import SwiftUI

extension Notification.Name {
    /// Object is the wallet as a JSON object string.
    static let walletChanged = Notification.Name("luckyStreak.walletChanged")
    static let walletReset = Notification.Name("luckyStreak.walletReset")
}

/// Native mirror of the web wallet (UserDefaults) plus shared navigation and UI state.
final class WalletStore: ObservableObject {
    private static let key = "luckyStreak.wallet.v1"
    private let defaults = UserDefaults.standard

    @Published var tab: AppTab = .home
    /// Game pages pushed on top of the Games tab's root.
    @Published var gamePath: [AppPage] = []
    @Published var toastMessage: String?
    @Published var showResetConfirm = false

    /// Latest wallet JSON written by the web layer, or nil before the first round.
    private(set) var walletJSON: String?

    init() {
        walletJSON = defaults.string(forKey: Self.key)
    }

    func update(json: String) {
        walletJSON = json
        defaults.set(json, forKey: Self.key)
        NotificationCenter.default.post(name: .walletChanged, object: json)
    }

    func resetWallet() {
        walletJSON = nil
        defaults.removeObject(forKey: Self.key)
        NotificationCenter.default.post(name: .walletReset, object: nil)
    }

    /// Switch tabs, or push a game onto the Games tab.
    func open(_ page: AppPage) {
        if page.isGame {
            tab = .games
            gamePath = [page]
        } else {
            gamePath = []
            tab = page.tab
        }
    }

    func showToast(_ message: String) {
        toastMessage = message
        DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak self] in
            if self?.toastMessage == message { self?.toastMessage = nil }
        }
    }
}
