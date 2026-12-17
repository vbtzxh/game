import SwiftUI

extension Notification.Name {
    /// Object is the wallet as a JSON object string.
    static let walletChanged = Notification.Name("luckyStreak.walletChanged")
    static let walletReset = Notification.Name("luckyStreak.walletReset")
    /// userInfo: ["id": String, "ok": Bool]
    static let betAnswered = Notification.Name("luckyStreak.betAnswered")
}

/// A bet waiting for the native "Are you sure?" popup.
struct PendingBet: Identifiable {
    let id: String
    let game: String
    let amount: Int
}

/// Native mirror of the web wallet and settings, plus shared navigation state.
final class WalletStore: ObservableObject {
    private static let walletKey = "luckyStreak.wallet.v1"
    private static let hideStatusKey = "luckyStreak.hideStatusBar"
    private static let accentKey = "luckyStreak.accent"
    private let defaults = UserDefaults.standard

    @Published var tab: AppTab = .home
    /// Game pages pushed on top of the Games tab's root.
    @Published var gamePath: [AppPage] = []
    @Published var withdrawPath: [AppPage] = []
    @Published var toastMessage: String?
    @Published var showResetConfirm = false
    @Published var betQueue: [PendingBet] = []

    /// Mirrors of the web wallet, shown in the native toolbar.
    @Published var balance: Int = 1000
    @Published var wagered: Int = 0
    @Published var bet: Int = 10
    var level: Int { 1 + Int((Double(wagered) / 1000).squareRoot()) }

    @Published var hideStatusBar: Bool
    @Published var accentHex: String

    /// Latest wallet JSON written by the web layer, or nil before the first round.
    private(set) var walletJSON: String?

    init() {
        walletJSON = defaults.string(forKey: Self.walletKey)
        hideStatusBar = defaults.bool(forKey: Self.hideStatusKey)
        accentHex = defaults.string(forKey: Self.accentKey) ?? "#00E701"
        if let json = walletJSON { apply(json: json) }
    }

    private func apply(json: String) {
        guard let data = json.data(using: .utf8),
              let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return }
        balance = (obj["balance"] as? NSNumber)?.intValue ?? balance
        wagered = (obj["wagered"] as? NSNumber)?.intValue ?? wagered
    }

    func update(json: String) {
        walletJSON = json
        defaults.set(json, forKey: Self.walletKey)
        DispatchQueue.main.async { self.apply(json: json) }
        NotificationCenter.default.post(name: .walletChanged, object: json)
    }

    func resetWallet() {
        walletJSON = nil
        balance = 1000
        wagered = 0
        defaults.removeObject(forKey: Self.walletKey)
        NotificationCenter.default.post(name: .walletReset, object: nil)
    }

    /// Switch tabs, or push a game onto the Games tab.
    func open(_ page: AppPage) {
        gamePath = []
        withdrawPath = []
        tab = page.tab
        if page.isGame { gamePath = [page] }
        if page == .gift { withdrawPath = [page] }
    }

    func setSetting(key: String, value: Any) {
        switch key {
        case "hideStatusBar":
            if let flag = value as? Bool {
                hideStatusBar = flag
                defaults.set(flag, forKey: Self.hideStatusKey)
            }
        case "accent":
            if let hex = value as? String {
                accentHex = hex
                defaults.set(hex, forKey: Self.accentKey)
            }
        default:
            break
        }
    }

    func enqueueBet(_ bet: PendingBet) {
        betQueue.append(bet)
    }

    /// Answers the front-most bet popup and tells the web layer which webview asked.
    func answerBet(_ ok: Bool) {
        guard !betQueue.isEmpty else { return }
        let bet = betQueue.removeFirst()
        NotificationCenter.default.post(name: .betAnswered, object: nil, userInfo: ["id": bet.id, "ok": ok])
    }

    func showToast(_ message: String) {
        toastMessage = message
        DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak self] in
            if self?.toastMessage == message { self?.toastMessage = nil }
        }
    }
}
