import SwiftUI

private let gold = Color(red: 1, green: 0.83, blue: 0.3)

/// Native iOS tab bar (Liquid Glass on iOS 26). Each tab hosts a WKWebView
/// showing one page of web/index.html.
struct ContentView: View {
    @EnvironmentObject var store: WalletStore

    var body: some View {
        ZStack(alignment: .bottom) {
            TabView(selection: $store.tab) {
                Tab("Home", systemImage: "house.fill", value: AppTab.home) {
                    GameWebView(page: .home, store: store)
                        .ignoresSafeArea(.container, edges: .bottom)
                }

                Tab("Games", systemImage: "gamecontroller.fill", value: AppTab.games) {
                    NavigationStack(path: $store.gamePath) {
                        GameWebView(page: .games, store: store)
                            .toolbar(.hidden, for: .navigationBar)
                            .navigationDestination(for: AppPage.self) { page in
                                GameWebView(page: page, store: store)
                                    .navigationBarTitleDisplayMode(.inline)
                            }
                    }
                }

                Tab("VIP", systemImage: "crown.fill", value: AppTab.vip) {
                    GameWebView(page: .vip, store: store)
                        .ignoresSafeArea(.container, edges: .bottom)
                }

                Tab("Settings", systemImage: "gearshape.fill", value: AppTab.settings) {
                    GameWebView(page: .settings, store: store)
                        .ignoresSafeArea(.container, edges: .bottom)
                }
            }

            if let message = store.toastMessage {
                Text(message)
                    .font(.system(.subheadline, design: .monospaced).weight(.semibold))
                    .foregroundColor(gold)
                    .padding(.horizontal, 16)
                    .padding(.vertical, 10)
                    .background(Capsule().fill(Color(white: 0.1)))
                    .overlay(Capsule().stroke(gold, lineWidth: 1))
                    .transition(.move(edge: .bottom).combined(with: .opacity))
                    .padding(.bottom, 100)
            }
        }
        .animation(.spring(response: 0.35, dampingFraction: 0.85), value: store.toastMessage)
        .alert("Reset wallet?", isPresented: $store.showResetConfirm) {
            Button("Cancel", role: .cancel) {}
            Button("Reset", role: .destructive) { store.resetWallet() }
        } message: {
            Text("Virtual credits go back to 1,000. This cannot be undone.")
        }
    }
}
