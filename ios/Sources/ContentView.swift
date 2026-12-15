import SwiftUI

private let neonGreen = Color(red: 0, green: 1, blue: 0.61)     // #00ff9c
private let gold = Color(red: 1, green: 0.83, blue: 0.3)         // #ffd34d

struct ContentView: View {
    @EnvironmentObject var store: WalletStore
    @Namespace private var tabNamespace

    private let pages = AppPage.allCases

    var body: some View {
        ZStack(alignment: .top) {
            Color.black.ignoresSafeArea()

            VStack(spacing: 0) {
                NativeTabBar(pages: pages, selection: $store.selectedIndex, namespace: tabNamespace)

                TabView(selection: $store.selectedIndex) {
                    ForEach(Array(pages.enumerated()), id: \.offset) { index, page in
                        GameWebView(page: page, store: store)
                            .tag(index)
                    }
                }
                .tabViewStyle(.page(indexDisplayMode: .never))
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
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottom)
                    .padding(.bottom, 24)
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

/// Native top tab bar with a sliding indicator under the active tab.
/// Swipe left/right on the page area also changes tabs (TabView .page style).
struct NativeTabBar: View {
    let pages: [AppPage]
    @Binding var selection: Int
    var namespace: Namespace.ID

    var body: some View {
        ScrollViewReader { proxy in
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 4) {
                    ForEach(Array(pages.enumerated()), id: \.offset) { index, page in
                        Button {
                            withAnimation(.spring(response: 0.4, dampingFraction: 0.8)) {
                                selection = index
                            }
                        } label: {
                            Text(page.title)
                                .font(.system(size: 13, weight: .heavy, design: .monospaced))
                                .foregroundColor(selection == index ? neonGreen : .gray)
                                .padding(.horizontal, 14)
                                .padding(.vertical, 12)
                                .background(alignment: .bottom) {
                                    if selection == index {
                                        Capsule()
                                            .fill(neonGreen)
                                            .frame(height: 3)
                                            .padding(.horizontal, 8)
                                            .matchedGeometryEffect(id: "indicator", in: namespace)
                                    }
                                }
                        }
                        .buttonStyle(.plain)
                        .id(index)
                    }
                }
                .padding(.horizontal, 8)
                .padding(.top, 6)
            }
            .onChange(of: selection) { newValue in
                withAnimation { proxy.scrollTo(newValue, anchor: .center) }
            }
        }
        .background(Color(white: 0.04))
    }
}
