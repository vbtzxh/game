import Foundation

/// The tabs of the native slider. The raw value matches the page id used by web/index.html.
enum AppPage: String, CaseIterable, Identifiable {
    case lobby, chicken, plinko, mines, dice, limbo, vip, settings

    var id: String { rawValue }

    var title: String {
        switch self {
        case .lobby: return "LOBBY"
        case .chicken: return "CHICKEN"
        case .plinko: return "PLINKO"
        case .mines: return "MINES"
        case .dice: return "DICE"
        case .limbo: return "LIMBO"
        case .vip: return "VIP"
        case .settings: return "SETTINGS"
        }
    }
}
