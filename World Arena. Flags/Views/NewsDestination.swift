import SwiftUI

/// Server-selected navigation only. No URLs, code execution or automatic actions.
struct NewsDestination: Codable, Identifiable {
    let screen: String
    let value: String?
    var id: String { screen + ":" + (value ?? "") }
    static let screens: Set<String> = ["home","quests","learning","leagues","statistics","profile","friends","add-friend","friend","friend-requests","duel","duels","settings","notifications","notification-settings","country-facts","avatar","avatar-shop","fbucks","streak","achievements","premium","app-icon","help","privacy","privacy-policy","terms","login","account-link","change-password","reset-password","country","continent","world-progress","game-options","regions","language","theme","profile-edit"]
    static let countryCodes: Set<String> = ["AD", "AE", "AF", "AG", "AI", "AL", "AM", "AO", "AR", "AS", "AT", "AU", "AW", "AZ", "BA", "BB", "BD", "BE", "BF", "BG", "BH", "BI", "BJ", "BL", "BM", "BN", "BO", "BQ", "BR", "BS", "BT", "BW", "BY", "BZ", "CA", "CC", "CD", "CF", "CG", "CH", "CI", "CK", "CL", "CM", "CN", "CO", "CR", "CU", "CV", "CW", "CX", "CY", "CZ", "DE", "DJ", "DK", "DM", "DO", "DZ", "EC", "EE", "EG", "EH", "ER", "ES", "ET", "FI", "FJ", "FK", "FM", "FO", "FR", "GA", "GB", "GD", "GE", "GF", "GG", "GH", "GI", "GL", "GM", "GN", "GP", "GQ", "GR", "GT", "GU", "GW", "GY", "HK", "HN", "HR", "HT", "HU", "ID", "IE", "IL", "IM", "IN", "IO", "IQ", "IR", "IS", "IT", "JE", "JM", "JO", "JP", "KE", "KG", "KH", "KI", "KM", "KN", "KP", "KR", "KW", "KY", "KZ", "LA", "LB", "LC", "LI", "LK", "LR", "LS", "LT", "LU", "LV", "LY", "MA", "MC", "MD", "ME", "MF", "MG", "MH", "MK", "ML", "MM", "MN", "MO", "MP", "MQ", "MR", "MS", "MT", "MU", "MV", "MW", "MX", "MY", "MZ", "NA", "NC", "NE", "NF", "NG", "NI", "NL", "NO", "NP", "NR", "NU", "NZ", "OM", "PA", "PE", "PF", "PG", "PH", "PK", "PL", "PM", "PN", "PR", "PS", "PT", "PW", "PY", "QA", "RE", "RO", "RS", "RU", "RW", "SA", "SB", "SC", "SD", "SE", "SG", "SH", "SI", "SJ", "SK", "SL", "SM", "SN", "SO", "SR", "SS", "ST", "SV", "SX", "SY", "SZ", "TC", "TD", "TG", "TH", "TJ", "TK", "TL", "TM", "TN", "TO", "TR", "TT", "TV", "TW", "TZ", "UA", "UG", "US", "UY", "UZ", "VA", "VC", "VE", "VG", "VI", "VN", "VU", "WF", "WS", "XK", "YE", "YT", "ZA", "ZM", "ZW"]
    static let continents = ["europe":"Европа","asia":"Азия","africa":"Африка","north-america":"Северная Америка","south-america":"Южная Америка","oceania":"Океания","antarctica":"Антарктида"]
    var valid: Bool {
        guard Self.screens.contains(screen) else { return false }
        if let value, value.count > 128 || value.unicodeScalars.contains(where: { $0.value < 32 }) { return false }
        switch screen {
        case "country": return value.map { Self.countryCodes.contains($0) } ?? false
        case "continent": return value.map { Self.continents[$0] != nil } ?? false
        case "duel": return value.map { !$0.isEmpty && $0.range(of: "^[A-Za-z0-9_-]{1,128}$", options: .regularExpression) != nil } ?? false
        case "friend": return value?.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty == false
        default: return value == nil || screen == "add-friend"
        }
    }
}

struct NewsDestinationView: View {
    let destination: NewsDestination
    @EnvironmentObject private var gameState: GameState
    @EnvironmentObject private var userProfile: UserProfile
    @Environment(\.dismiss) private var dismiss
    @ObservedObject private var language = LocalizationManager.shared
    private var needsPremium: Bool { ["learning","country","continent"].contains(destination.screen) }
    private var needsLogin: Bool { ["account-link","change-password"].contains(destination.screen) }
    var body: some View {
        NavigationView {
            Group {
                if !destination.valid {
                    Text(language.localizedString("friends.requests.error")).padding()
                } else if needsPremium && !gameState.isPremium {
                    PremiumView(gameState: gameState)
                } else if needsLogin && !AuthService.shared.isAuthenticated {
                    AuthGatewayView()
                } else { content }
            }
            .toolbar { ToolbarItem(placement: .cancellationAction) {
                Button(language.localizedString("Close")) { dismiss() }
            } }
        }
        .navigationViewStyle(.stack)
        .environmentObject(AppThemeManager.shared)
        .accessibilityIdentifier("news.destination." + destination.screen)
    }
    @ViewBuilder private var content: some View {
        switch destination.screen {
        case "home": ContentView(gameState: gameState)
        case "quests": MonthlyQuestsView()
        case "learning": LearningView()
        case "leagues": LeaguesView()
        case "statistics": StatisticsView(isPushedFromProfile: true)
        case "profile": ProfileView(selectedTab: .constant(4))
        case "friends", "add-friend": AddFriendsView(initialUsername: destination.value)
        case "friend":
            if let friend = userProfile.friends.first(where: { $0.username.localizedCaseInsensitiveCompare(destination.value ?? "") == .orderedSame }) {
                FriendProfileView(friend: friend, gameState: gameState)
            } else { AddFriendsView(initialUsername: destination.value) }
        case "friend-requests": FriendRequestsView()
        case "duels": DuelSummaryView()
        case "duel": DuelSummaryView(focusedChallengeID: destination.value)
        case "settings": SettingsView()
        case "notifications": MyNotificationsView()
        case "notification-settings": NotificationSettingsView()
        case "country-facts": CountryFactsSettings(highlightMap: true)
        case "avatar": AvatarEditorView()
        case "avatar-shop": AvatarShopView()
        case "fbucks": FBucksInfoView()
        case "streak": StreakCalendarView()
        case "achievements": AchievementsView()
        case "premium": PremiumView(gameState: gameState)
        case "app-icon": AppIconSelectionView()
        case "help": HelpCenterView()
        case "privacy": PrivacySettingsView()
        case "privacy-policy": PrivacyPolicyView()
        case "terms": TermsOfServiceView()
        case "login": AuthGatewayView()
        case "account-link": AuthGatewayView(linking: true)
        case "change-password": ChangePasswordView()
        case "reset-password": ResetPasswordView()
        case "country":
            let code = destination.value ?? ""
            CountryDetailView(countryCode: code, countryName: language.localizedCountryDisplayName(iso2Code: code, englishFallback: code), flagEmoji: FriendsService.countryCodeToFlagEmoji(code))
        case "continent": ContinentDetailView(continentName: NewsDestination.continents[destination.value ?? ""] ?? "", continentEmoji: "🌍")
        case "world-progress": WorldProgressMapView()
        case "game-options": ScrollView { GameModeSelectionView(gameState: gameState).padding() }
        case "regions": ScrollView { RegionSelectionView(gameState: gameState).padding() }
        case "language": LanguageSelectionView()
        case "theme": ThemeSelectionView()
        case "profile-edit": ProfileEditView()
        default: EmptyView()
        }
    }
}
