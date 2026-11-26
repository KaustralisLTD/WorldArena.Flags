import SwiftUI

/// A single, bounded card; only the message scrolls when text is enlarged.
struct FriendNudgePopupView: View {
    let fromUsername: String
    let phraseKey: String
    let onContinue: () -> Void
    @ObservedObject private var localizationManager = LocalizationManager.shared
    @Environment(\.colorScheme) private var colorScheme
    @State private var messageHeight: CGFloat = 180
    private var appearance: PopupAppearance { PopupAppearance(scheme: colorScheme) }
    private var title: String {
        String(format: localizationManager.localizedString("%@ reminds you"), fromUsername)
    }

    var body: some View {
        GeometryReader { geometry in
            ZStack {
                Color.black.opacity(appearance.dimming)
                    .ignoresSafeArea()
                    .contentShape(Rectangle())
                    .onTapGesture {} // Background taps must not activate the home screen.
                    .accessibilityHidden(true)
                VStack(spacing: 0) {
                    ScrollView {
                        VStack(spacing: 18) {
                            Image(systemName: "bell.badge.fill")
                                .font(.system(size: 28, weight: .semibold))
                                .foregroundStyle(appearance.reminderAccent)
                                .frame(width: 64, height: 64)
                                .background(appearance.reminderAccent.opacity(0.14), in: RoundedRectangle(cornerRadius: 20))
                                .accessibilityHidden(true)
                            Text(title)
                                .font(.title2.bold())
                                .foregroundStyle(.primary)
                                .multilineTextAlignment(.center)
                                .accessibilityAddTraits(.isHeader)
                            Text(localizationManager.localizedString(phraseKey))
                                .font(.body)
                                .foregroundStyle(.secondary)
                                .multilineTextAlignment(.center)
                        }
                        .frame(maxWidth: .infinity)
                        .fixedSize(horizontal: false, vertical: true)
                        .padding(24)
                        .background(GeometryReader { proxy in
                            Color.clear.preference(key: NudgeMessageHeight.self, value: proxy.size.height)
                        })
                    }
                    .frame(height: min(messageHeight, max(100, geometry.size.height - 190)))
                    .onPreferenceChange(NudgeMessageHeight.self) { messageHeight = $0 }
                    Divider().padding(.horizontal, 24)
                    Button(action: onContinue) {
                        Text(localizationManager.localizedString("CONTINUE"))
                            .font(.headline)
                            .multilineTextAlignment(.center)
                            .foregroundStyle(.white)
                            .frame(maxWidth: .infinity, minHeight: 24)
                            .padding(.vertical, 15)
                            .background(PopupAppearance.action, in: RoundedRectangle(cornerRadius: 16))
                    }
                    .buttonStyle(.plain)
                    .accessibilityIdentifier("nudge.continue")
                    .padding(24)
                }
                .frame(width: min(420, max(0, geometry.size.width - 40)))
                .background {
                    RoundedRectangle(cornerRadius: 28, style: .continuous).fill(appearance.surface)
                        .shadow(color: .black.opacity(0.35), radius: 28, y: 12)
                }
                .overlay(RoundedRectangle(cornerRadius: 28, style: .continuous).strokeBorder(appearance.border, lineWidth: 1.5).allowsHitTesting(false))
                .accessibilityElement(children: .contain)
                .accessibilityAddTraits(.isModal)
                .accessibilityIdentifier("nudge.card")
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
    }
}
private struct NudgeMessageHeight: PreferenceKey {
    static var defaultValue: CGFloat = 180
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = nextValue() }
}
