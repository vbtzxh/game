import SwiftUI

@main
struct LuckyStreakApp: App {
    @StateObject private var store = WalletStore()

    var body: some Scene {
        WindowGroup {
            ContentView()
                .environmentObject(store)
                .preferredColorScheme(.dark)
        }
    }
}
