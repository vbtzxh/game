import Foundation

/// Tabs and pages. The raw value is the page id in web/index.html (used as the URL hash).
enum AppPage: String, CaseIterable, Identifiable {
    // Tab roots
    case home, games, withdraw, vip, settings
    // Pushed from the Withdraw tab
    case gift
    // Pushed from the Games tab
    case chicken, plinko, mines, dice, limbo, coinflip, roulette, slots, hilo, blackjack, keno, fortune

    var id: String { rawValue }

    var isGame: Bool {
        switch self {
        case .chicken, .plinko, .mines, .dice, .limbo, .coinflip, .roulette, .slots, .hilo, .blackjack, .keno, .fortune: return true
        default: return false
        }
    }

    var tab: AppTab {
        switch self {
        case .home: return .home
        case .withdraw, .gift: return .withdraw
        case .vip: return .vip
        case .settings: return .settings
        case .games, .chicken, .plinko, .mines, .dice, .limbo, .coinflip, .roulette, .slots, .hilo, .blackjack, .keno, .fortune: return .games
        }
    }
}

/// The four bottom tabs of the native tab bar.
enum AppTab: Hashable {
    case home, games, withdraw, vip, settings
}
