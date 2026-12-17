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
                    NavigationStack { PageScreen(page: .home, store: store) }
                }

                Tab("Games", systemImage: "gamecontroller.fill", value: AppTab.games) {
                    NavigationStack(path: $store.gamePath) {
                        PageScreen(page: .games, store: store)
                            .navigationDestination(for: AppPage.self) { page in
                                PageScreen(page: page, store: store)
                            }
                    }
                }

                Tab("Withdraw", systemImage: "banknote.fill", value: AppTab.withdraw) {
                    NavigationStack(path: $store.withdrawPath) {
                        PageScreen(page: .withdraw, store: store)
                            .navigationDestination(for: AppPage.self) { page in
                                PageScreen(page: page, store: store)
                            }
                    }
                }

                Tab("VIP", systemImage: "crown.fill", value: AppTab.vip) {
                    NavigationStack { PageScreen(page: .vip, store: store) }
                }

                Tab("Settings", systemImage: "gearshape.fill", value: AppTab.settings) {
                    NavigationStack { PageScreen(page: .settings, store: store) }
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
        .preferredColorScheme(.dark)
        .statusBarHidden(store.hideStatusBar)
        .animation(.spring(response: 0.35, dampingFraction: 0.85), value: store.toastMessage)
        .alert("Reset wallet?", isPresented: $store.showResetConfirm) {
            Button("Cancel", role: .cancel) {}
            Button("Reset", role: .destructive) { store.resetWallet() }
        } message: {
            Text("Credits go back to 1,000. This cannot be undone.")
        }
        .alert("Confirm bet", isPresented: betAlertBinding, presenting: store.betQueue.first) { bet in
            Button("Cancel", role: .cancel) { store.answerBet(false) }
            Button("Bet") { store.answerBet(true) }
        } message: { bet in
            Text("Are you sure you want to bet \(bet.amount) credits on \(bet.game)?")
        }
    }

    /// Shown while a bet is waiting. Buttons answer; the setter is ignored so
    /// dismissing never answers a different bet by accident.
    private var betAlertBinding: Binding<Bool> {
        Binding(get: { !store.betQueue.isEmpty }, set: { _ in })
    }
}

/// One page: the web view under a real navigation bar. Balance and bet live in the native toolbar.
struct PageScreen: View {
    let page: AppPage
    @ObservedObject var store: WalletStore

    private var title: String {
        switch page {
        case .home: return "Lucky Streak"
        case .chicken: return "Chicken Road"
        case .coinflip: return "Coin Flip"
        case .hilo: return "Hi-Lo"
        case .gift: return "Gift card"
        case .fortune: return "Lucky Wheel"
        default: return page.rawValue.prefix(1).uppercased() + page.rawValue.dropFirst()
        }
    }

    var body: some View {
        ZStack {
            Color(hex: "#0B1720").ignoresSafeArea()
            GameWebView(page: page, store: store)
                .ignoresSafeArea()
        }
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .principal) {
                VStack(spacing: 0) {
                    Text(title).font(.headline)
                    Text("Bet \(store.bet) \u{00B7} VIP \(store.level)")
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                        .monospacedDigit()
                }
            }
            ToolbarItem(placement: .topBarTrailing) {
                HStack(spacing: 5) {
                    Image(systemName: "circle.hexagongrid.circle.fill")
                        .symbolRenderingMode(.palette)
                        .foregroundStyle(.black.opacity(0.55), gold)
                    Text(store.balance, format: .number)
                        .font(.subheadline.weight(.semibold))
                        .monospacedDigit()
                        .contentTransition(.numericText())
                        .animation(.snappy, value: store.balance)
                }
            }
        }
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
