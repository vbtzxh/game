import SwiftUI

private let gold = Color(red: 0.91, green: 0.76, blue: 0.42)

/// Native iOS tab bar (Liquid Glass on iOS 26). Each tab hosts a WKWebView
/// showing one page of web/index.html.
struct ContentView: View {
    @EnvironmentObject var store: WalletStore

    var body: some View {
        ZStack(alignment: .bottom) {
            Color(hex: "#0B1720").ignoresSafeArea()

            TabView(selection: $store.tab) {
                Tab("Home", systemImage: "house.fill", value: AppTab.home) {
                    GameWebView(page: .home, store: store)
                        .ignoresSafeArea()
                }

                Tab("Games", systemImage: "gamecontroller.fill", value: AppTab.games) {
                    NavigationStack(path: $store.gamePath) {
                        GameWebView(page: .games, store: store)
                            .ignoresSafeArea()
                            .toolbar(.hidden, for: .navigationBar)
                            .navigationDestination(for: AppPage.self) { page in
                                // The page draws its own back button, so no native bar (it left a band).
                                GameWebView(page: page, store: store)
                                    .ignoresSafeArea()
                                    .toolbar(.hidden, for: .navigationBar)
                            }
                    }
                }

                Tab("VIP", systemImage: "crown.fill", value: AppTab.vip) {
                    GameWebView(page: .vip, store: store)
                        .ignoresSafeArea()
                }

                Tab("Settings", systemImage: "gearshape.fill", value: AppTab.settings) {
                    GameWebView(page: .settings, store: store)
                        .ignoresSafeArea()
                }
            }
            .tint(Color(hex: store.accentHex))

            if let message = store.toastMessage {
                Text(message)
                    .font(.system(.subheadline).weight(.medium))
                    .foregroundColor(.primary)
                    .padding(.horizontal, 16)
                    .padding(.vertical, 10)
                    .background(Capsule().fill(Color(white: 0.12)))
                    .transition(.move(edge: .bottom).combined(with: .opacity))
                    .padding(.bottom, 100)
            }
        }
        .statusBarHidden(store.hideStatusBar)
        .animation(.spring(response: 0.35, dampingFraction: 0.85), value: store.toastMessage)
        .alert("Reset wallet?", isPresented: $store.showResetConfirm) {
            Button("Cancel", role: .cancel) {}
            Button("Reset", role: .destructive) { store.resetWallet() }
        } message: {
            Text("Virtual credits go back to 1,000. This cannot be undone.")
        }
        .alert("Confirm bet", isPresented: betAlertBinding, presenting: store.betQueue.first) { bet in
            Button("Cancel", role: .cancel) { store.answerBet(false) }
            Button("Bet") { store.answerBet(true) }
        } message: { bet in
            Text("Are you sure you want to bet \(bet.amount) virtual credits on \(bet.game)?")
        }
    }

    /// Shown while a bet is waiting. Buttons answer; the setter is ignored so
    /// dismissing never answers a different bet by accident.
    private var betAlertBinding: Binding<Bool> {
        Binding(get: { !store.betQueue.isEmpty }, set: { _ in })
    }
}

extension Color {
    /// Builds a color from "#RRGGBB".
    init(hex: String) {
        let clean = hex.trimmingCharacters(in: CharacterSet(charactersIn: "#"))
        let value = UInt32(clean, radix: 16) ?? 0x00E701
        self.init(
            red: Double((value >> 16) & 0xFF) / 255,
            green: Double((value >> 8) & 0xFF) / 255,
            blue: Double(value & 0xFF) / 255
        )
    }
}
