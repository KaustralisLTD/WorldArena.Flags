import SwiftUI
import StoreKit
#if os(iOS)
import UIKit
#endif

// Контейнер пост-игрового флоу со страницами: результаты → серия → серии друзей → квесты
struct PostGameFlowContainer: View {
    let score: Int
    let totalQuestions: Int
    let timeElapsed: TimeInterval
    let dailyQuests: [DailyQuest]
    let monthlyQuests: [MonthlyQuest]
    let friends: [Friend]
    @ObservedObject var gameState: GameState
    var onFinish: () -> Void
    var onPlayAgain: (() -> Void)?
    var onHome: (() -> Void)?

    @State private var step: Int = 0

    private static let streakViewShownDateKey = "PostGameFlow.streakViewShownDate"
    private static let friendStreaksLastShownAtKey = "PostGameFlow.friendStreaksLastShownAt"
    private static let friendStreaksCooldownHours: TimeInterval = 8

    private static func alreadyShownStreakViewToday() -> Bool {
        let today = Calendar.current.startOfDay(for: Date())
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd"
        formatter.timeZone = Calendar.current.timeZone
        let todayStr = formatter.string(from: today)
        return UserDefaults.standard.string(forKey: streakViewShownDateKey) == todayStr
    }

    private static func markStreakViewShownToday() {
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd"
        formatter.timeZone = Calendar.current.timeZone
        UserDefaults.standard.set(formatter.string(from: Date()), forKey: streakViewShownDateKey)
    }

    /// Экран «Напомнить друзьям» показываем не чаще раза в 8 часов.
    private static func shouldShowFriendStreaksView() -> Bool {
        let last = UserDefaults.standard.double(forKey: friendStreaksLastShownAtKey)
        guard last > 0 else { return true }
        return Date().timeIntervalSince1970 - last >= friendStreaksCooldownHours * 3600
    }

    private static func markFriendStreaksViewShown() {
        UserDefaults.standard.set(Date().timeIntervalSince1970, forKey: friendStreaksLastShownAtKey)
    }

    var body: some View {
        Group {
            
            switch step {
            case 0:
                GameResultView(
                    score: score,
                    totalQuestions: totalQuestions,
                    timeElapsed: timeElapsed,
                    duelResult: gameState.pendingDuelResult,
                    bonusXP: gameState.bonusXP,
                    earnedFBucks: gameState.lastGameEarnedFBucks,
                    appliedXPBoostMultiplier: gameState.lastAppliedXPBoostMultiplier,
                    xpBoostRemainingSeconds: UserProfile.shared.xpBoostRemainingSeconds,
                    detailedResults: gameState.lastGameResults,
                    isTimeChallengeResult: gameState.selectedPlayMode == .timeChallenge,
                    timeChallengeBestCombo: gameState.timeChallengeBestCombo,
                    timeChallengeIsNewBestScore: gameState.timeChallengeIsNewBestScore,
                    timeChallengeBestScore: gameState.timeChallengeBestScore,
                    timeChallengeDailyRank: gameState.timeChallengeDailyRank,
                    timeChallengeWeeklyRank: gameState.timeChallengeWeeklyRank,
                    isSurvivalResult: gameState.selectedPlayMode == .survival,
                    survivalRunDepth: gameState.survivalLastRunQuestions,
                    survivalRunMaxStage: gameState.survivalLastRunMaxStage,
                    survivalPersonalBestDisplay: gameState.survivalPersonalBestDepth,
                    survivalIsNewBestDepth: gameState.survivalIsNewBestDepth,
                    survivalSessionBestCombo: gameState.survivalSessionBestCombo,
                    onContinue: {
                        // Итог дуэли не сбрасываем — покажем баннер на главной
                        next()
                    },
                    onPlayAgain: {
                        onPlayAgain?()
                    },
                    onBackHome: {
                        onFinish()
                        onHome?()
                    },
                    onShare: {
                        ShareService.shared.sharePostGameResult(score: score, totalQuestions: totalQuestions, timeElapsed: timeElapsed, gameState: gameState)
                    }
                )
            case 1:
                StreakView(
                    currentStreak: UserProfile.shared.streak,
                    onContinue: {
                        Self.markStreakViewShownToday()
                        next()
                    }
                )
            case 2:
                if friends.isEmpty || !Self.shouldShowFriendStreaksView() {
                    // Нет друзей или экран «Напомнить друзьям» уже показывали менее 8 часов назад — сразу квесты, затем завершение
                    QuestResultsView(
                        dailyQuests: dailyQuests,
                        monthlyQuests: monthlyQuests,
                        playAgainIsDuelRepeat: gameState.selectedPlayMode == .duel,
                        onContinue: { onFinish() },
                        onPlayAgain: {
                            onPlayAgain?()
                        },
                        onHome: {
                            onFinish()
                            onHome?()
                        },
                        onShare: {
                            ShareService.shared.sharePostGameResult(score: score, totalQuestions: totalQuestions, timeElapsed: timeElapsed, gameState: gameState)
                        }
                    )
                } else {
                    FriendStreaksView(
                        friends: friends,
                        gameState: gameState,
                        onRemind: { friend in
                            let me = UserProfile.shared.username
                            guard !me.isEmpty else { return nil }
                            // phraseId 15 = «не выполнен ежедневный урок на пути в изучении Флагов»
                            do {
                                let sent = try await DuelAPIService.shared.sendNudge(fromUsername: me, toUsername: friend.username, phraseId: 15)
                                if !sent { return "" } // Already handled today: remove without claiming a new delivery.
                            } catch {
                                return nil // Never show success or hide a friend after a failed request.
                            }
                            return await MainActor.run {
                                String(format: LocalizationManager.shared.localizedString("Reminder sent to %@"), friend.displayNameOrUsername)
                            }
                        },
                        onContinue: {
                            Self.markFriendStreaksViewShown()
                            next()
                        }
                    )
                }
            case 3:
                QuestResultsView(
                    dailyQuests: dailyQuests,
                    monthlyQuests: monthlyQuests,
                    onContinue: { onFinish() },
                    onPlayAgain: { 
                        // Не вызываем onFinish() здесь, так как onPlayAgain сам закроет модальное окно
                        onPlayAgain?()
                    },
                    onHome: { 
                        onFinish()
                        onHome?()
                    },
                    onShare: {
                        ShareService.shared.sharePostGameResult(score: score, totalQuestions: totalQuestions, timeElapsed: timeElapsed, gameState: gameState)
                    }
                )
            default:
                FinalGameOverView(
                    score: score,
                    totalQuestions: totalQuestions,
                    timeElapsed: timeElapsed,
                    onPlayAgain: {
                        // Не вызываем onFinish() здесь, так как onPlayAgain сам закроет модальное окно
                        onPlayAgain?()
                    },
                    onHome: {
                        onFinish()
                        onHome?()
                    },
                    onShare: {
                        ShareService.shared.sharePostGameResult(score: score, totalQuestions: totalQuestions, timeElapsed: timeElapsed, gameState: gameState)
                    }
                )
            }
        }
        .ignoresSafeArea()
    }

    private func next() {
        var newStep = min(step + 1, 4)
        // Серия с результатами по дням — только первый раз за день
        if newStep == 1 && Self.alreadyShownStreakViewToday() {
            newStep = 2
        }
        step = newStep
    }
}

// Выбор соперника для дуэли: друзья или случайный (похожая статистика)
struct DuelOpponentPickerView: View {
    @ObservedObject var gameState: GameState
    @EnvironmentObject var userProfile: UserProfile
    @Environment(\.dismiss) private var dismiss
    @ObservedObject private var localizationManager = LocalizationManager.shared
    @State private var isStarting = false
    @State private var showDuelPrepareFailedAlert = false
    @State private var showingAddFriends = false
    /// Если задан — после выбора соперника не запускаем игру, а вызываем callback (показать анонс на главной).
    var onDuelReadyToStart: (() -> Void)?
    
    @ObservedObject private var themeManager = AppThemeManager.shared
    @Environment(\.colorScheme) private var systemScheme
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    @State private var search = ""
    @FocusState private var searchFocused: Bool
    @ScaledMetric(relativeTo: .largeTitle) private var headingSize = 42

    private var scheme: ColorScheme { themeManager.colorScheme ?? systemScheme }
    private var surface: Color { scheme == .dark ? Color(white: 0.10) : Color(white: 0.94) }
    private var page: Color { scheme == .dark ? Color(white: 0.025) : Color(UIColor.systemBackground) }
    private func tr(_ key: String) -> String { localizationManager.localizedString(key) }
    private var filteredFriends: [Friend] {
        let query = search.trimmingCharacters(in: .whitespacesAndNewlines)
        return userProfile.friends.filter {
            query.isEmpty || $0.displayNameOrUsername.localizedStandardContains(query) || $0.username.localizedStandardContains(query)
        }
    }

    var body: some View {
        NavigationView {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    VStack(alignment: .leading, spacing: 12) {
                        HStack {
                            Text(tr("Duel").uppercased())
                                .font(.caption.weight(.semibold)).tracking(2).foregroundColor(.secondary)
                            Spacer()
                            Button { dismiss() } label: {
                                Image(systemName: "xmark").font(.system(size: 18, weight: .medium))
                                    .frame(width: 44, height: 44).background(surface, in: Circle())
                            }
                            .buttonStyle(.plain).accessibilityLabel(tr("Close"))
                            .accessibilityIdentifier("duel.picker.close")
                        }
                        Text(tr("duel.picker.title"))
                            .font(.system(size: headingSize, weight: .bold))
                            .tracking(localizationManager.currentBundleLanguageCode == "ar" ? 0 : -1.4)
                            .frame(maxWidth: 280, alignment: .leading)
                            .fixedSize(horizontal: false, vertical: true)
                            .accessibilityAddTraits(.isHeader)
                        Text(tr("duel.picker.subtitle"))
                            .font(.body).foregroundColor(.secondary)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                    Button(action: startVirtualDuel) {
                        HStack(spacing: 16) {
                            Image(systemName: "shuffle").font(.title2.weight(.medium)).foregroundColor(.secondary)
                            Text(tr("Random opponent")).font(.headline)
                            Spacer(minLength: 0)
                            Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundColor(.secondary)
                        }
                        .padding(18).frame(maxWidth: .infinity, minHeight: 60)
                        .background(surface, in: RoundedRectangle(cornerRadius: 24, style: .continuous))
                    }
                    .buttonStyle(DuelPickerPressStyle()).accessibilityIdentifier("duel.picker.random")

                    HStack(spacing: 12) {
                        Image(systemName: "magnifyingglass").font(.title3).foregroundColor(.secondary)
                        TextField(tr("duel.picker.search"), text: $search)
                            .textInputAutocapitalization(.never).disableAutocorrection(true)
                            .focused($searchFocused).submitLabel(.search)
                            .onSubmit { searchFocused = false }
                            .accessibilityIdentifier("duel.picker.search")
                        if !search.isEmpty {
                            Button { search = "" } label: {
                                Image(systemName: "xmark.circle.fill").foregroundColor(.secondary).frame(width: 32, height: 44)
                            }.accessibilityLabel(tr("Clear"))
                        }
                    }
                    .padding(.horizontal, 16).frame(minHeight: 48)
                    .background(surface, in: RoundedRectangle(cornerRadius: 18, style: .continuous))

                    VStack(spacing: 8) {
                        HStack {
                            Text(tr("duel.picker.friends")).font(.title3.bold()).accessibilityAddTraits(.isHeader)
                            Spacer()
                            Text("\(filteredFriends.count)").font(.subheadline).foregroundColor(.secondary)
                        }.padding(.bottom, 4)
                        if filteredFriends.isEmpty {
                            Text(tr(userProfile.friends.isEmpty ? "No friends yet. Add friends in Profile." : "duel.picker.empty"))
                                .font(.body).foregroundColor(.secondary)
                                .frame(maxWidth: .infinity, alignment: .leading).padding(.vertical, 28)
                                .accessibilityIdentifier("duel.picker.empty")
                        }
                        LazyVStack(spacing: 0) {
                            ForEach(filteredFriends, id: \.id) { friend in
                                Button { searchFocused = false; startDuel(with: friend) } label: {
                                    HStack(spacing: 16) {
                                        pickerAvatar(friend).accessibilityHidden(true)
                                        VStack(alignment: .leading, spacing: 5) {
                                            Text(friend.displayNameOrUsername).font(.headline).foregroundColor(.primary)
                                                .lineLimit(2).multilineTextAlignment(.leading)
                                            Text("\(friend.xp.formatted(.number.locale(Locale(identifier: localizationManager.currentBundleLanguageCode)))) XP")
                                                .font(.subheadline).foregroundColor(.secondary)
                                        }
                                        Spacer(minLength: 4)
                                        Image(systemName: "chevron.forward").font(.footnote.weight(.medium)).foregroundColor(.secondary)
                                    }
                                    .padding(.vertical, 10).padding(.horizontal, 4)
                                    .frame(maxWidth: .infinity, minHeight: 64)
                                    .contentShape(Rectangle())
                                }
                                .buttonStyle(DuelPickerPressStyle())
                                .accessibilityIdentifier("duel.picker.friend." + friend.username)
                                if friend.id != filteredFriends.last?.id {
                                    Divider().padding(.leading, 72).opacity(0.45)
                                }
                            }
                        }
                    }
                }
                .padding(.horizontal, 24).padding(.top, 8).padding(.bottom, 24)
                .frame(maxWidth: 620).frame(maxWidth: .infinity)
            }
            .clipped()
            .background(page.ignoresSafeArea())
            .safeAreaInset(edge: .bottom, spacing: 0) { actionDock }
            .navigationBarHidden(true)
            .disabled(isStarting)
            .overlay { if isStarting { ProgressView().padding(24).background(.regularMaterial, in: RoundedRectangle(cornerRadius: 20)) } }
            .alert(tr("duel.error.alert.title"), isPresented: $showDuelPrepareFailedAlert) {
                Button(tr("OK"), role: .cancel) { }
            } message: { Text(tr("duel.error.prepare_questions")) }
            .sheetOrFullScreenOnIPad(isPresented: $showingAddFriends) {
                AddFriendsView().environmentObject(userProfile)
            }
        }
        .navigationViewStyle(.stack)
        .preferredColorScheme(themeManager.colorScheme)
        .environment(\.layoutDirection, localizationManager.currentBundleLanguageCode == "ar" ? .rightToLeft : .leftToRight)
    }

    private var actionDock: some View {
        HStack(spacing: 0) {
            Button { searchFocused = false; showingAddFriends = true } label: {
                dockLabel("Add Friends", symbol: "person.badge.plus")
            }.accessibilityIdentifier("duel.picker.addFriends")
            Rectangle().fill(Color.secondary.opacity(0.25)).frame(width: 0.5, height: 30)
            NavigationLink(destination: DuelSummaryView().environmentObject(gameState).environmentObject(userProfile).navigationBarHidden(false)) {
                dockLabel("Duel Summary", symbol: "chart.bar.xaxis")
            }.accessibilityIdentifier("duel.picker.summary")
        }
        .buttonStyle(DuelPickerPressStyle())
        .padding(8)
        .background {
            if reduceTransparency {
                RoundedRectangle(cornerRadius: 30, style: .continuous).fill(surface)
            } else {
                RoundedRectangle(cornerRadius: 30, style: .continuous).fill(.ultraThinMaterial)
            }
        }
        .overlay(RoundedRectangle(cornerRadius: 30, style: .continuous)
            .strokeBorder(Color.primary.opacity(scheme == .dark ? 0.17 : 0.08), lineWidth: 0.75))
        .shadow(color: .black.opacity(scheme == .dark ? 0.25 : 0.08), radius: 20, y: 8)
        .padding(.horizontal, 16).padding(.top, 8).padding(.bottom, 8)
        .frame(maxWidth: 620).frame(maxWidth: .infinity)
        .background(
            LinearGradient(colors: [page.opacity(0), page.opacity(0.96), page], startPoint: .top, endPoint: .bottom)
                .ignoresSafeArea(edges: .bottom)
        )
    }

    private func dockLabel(_ key: String, symbol: String) -> some View {
        VStack(spacing: 8) {
            Image(systemName: symbol).font(.system(size: 23, weight: .regular))
            Text(tr(key)).font(.footnote.weight(.medium))
                .multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true)
        }
        .foregroundColor(.primary).padding(.horizontal, 8).padding(.vertical, 10)
        .frame(maxWidth: .infinity, minHeight: 72).contentShape(Rectangle())
    }

    @ViewBuilder private func pickerAvatar(_ friend: Friend) -> some View {
        if friend.remotePhotoAvatarData != nil || !["person", "person.fill", "person.circle.fill", "person.crop.circle.fill"].contains(friend.avatar) {
            friendAvatarView(friend, size: 44)
        } else {
            Text(String(friend.displayNameOrUsername.prefix(1)).uppercased())
                .font(.title3.weight(.medium)).foregroundColor(.secondary)
                .frame(width: 44, height: 44).background(surface, in: Circle())
        }
    }

    private func startDuel(with friend: Friend) {
        guard !isStarting, gameState.canStartGameWithLives() else { return }
        if gameState.isGameInProgress && gameState.selectedPlayMode == .duel { return }
        isStarting = true
        let myName = userProfile.username
        if let onReady = onDuelReadyToStart {
            gameState.selectedPlayMode = .duel
            gameState.duelServerQuestionsCount = nil
            gameState.duelServerQuestionsCount = gameState.questionsPerGame
            gameState.duelSeed = Int.random(in: 0..<Int.max)
            gameState.duelChallengeId = nil
            gameState.duelOpponentId = friend.username
            gameState.duelOpponentName = friend.displayNameOrUsername
            gameState.duelChallengerName = myName
            gameState.duelRoleIsChallenger = true
            isStarting = false
            onReady()
            dismiss()
            return
        }

        let seed = Int.random(in: 0..<Int.max)
        Task {
            await MainActor.run { gameState.duelServerQuestionsCount = nil }
            let regions = await MainActor.run { gameState.duelRegionsServerStrings() }
            let difficulty = await MainActor.run { gameState.selectedDifficulty.rawValue }
            let gameMode = await MainActor.run { gameState.selectedGameMode.rawValue }
            let questionsCount = await MainActor.run { gameState.questionsPerGame }
            let optionsCount = await MainActor.run { gameState.optionsCount }
            let questionsPayload = await gameState.buildDuelQuestionsPayload(
                seed: seed,
                questionsCount: questionsCount,
                optionsCount: optionsCount
            )
            guard let questionsPayload, !questionsPayload.isEmpty else {
                await MainActor.run {
                    isStarting = false
                    showDuelPrepareFailedAlert = true
                }
                return
            }
            let challengeId: String
            do {
                challengeId = try await DuelAPIService.shared.createChallenge(
                    opponentId: friend.username,
                    opponentName: friend.displayNameOrUsername,
                    seed: seed,
                    challengerName: myName,
                    challengerId: myName,
                    duelSetup: .init(
                        regions: regions,
                        difficulty: difficulty,
                        gameMode: gameMode,
                        questionsCount: questionsCount,
                        optionsCount: optionsCount,
                        questionsPayload: questionsPayload
                    )
                )
            } catch {
                isStarting = false
                showDuelPrepareFailedAlert = true
                return
            }
            let challenge = DuelChallenge(
                id: challengeId,
                challengerId: myName,
                challengerName: myName,
                opponentId: friend.username,
                opponentName: friend.displayNameOrUsername,
                seed: seed,
                createdAt: Date(),
                challengerScore: nil,
                opponentScore: nil,
                status: .pending,
                duelRegions: regions,
                duelDifficulty: difficulty,
                duelGameMode: gameMode,
                duelQuestionsCount: questionsCount,
                duelOptionsCount: optionsCount,
                duelQuestionsPayload: questionsPayload
            )
            await MainActor.run {
                userProfile.outgoingDuelChallenges.append(challenge)
                gameState.selectedPlayMode = .duel
                gameState.duelServerQuestionsCount = questionsCount
                gameState.duelSeed = seed
                gameState.duelChallengeId = challengeId
                gameState.duelOpponentId = friend.username
                gameState.duelOpponentName = friend.displayNameOrUsername
                gameState.duelChallengerName = myName
                gameState.duelRoleIsChallenger = true
                gameState.duelQuestionsPayload = questionsPayload
            }
            await gameState.startNewGameWithCurrentRegions()
            await MainActor.run {
                isStarting = false
                dismiss()
            }
        }
    }
    
    private func startDuelWithRandom() {
        let similar = DuelService.pickSimilarOpponent(from: userProfile.friends, myXP: userProfile.xp, myStreak: userProfile.streak)
        guard let friend = similar else { return }
        startDuel(with: friend)
    }

    private static let virtualDuelCountKey = "duel.virtualCount.v1"

        private func startVirtualDuel() {
        guard !isStarting, gameState.canStartGameWithLives() else { return }
        isStarting = true
        let count = UserDefaults.standard.integer(forKey: Self.virtualDuelCountKey)
        UserDefaults.standard.set(count + 1, forKey: Self.virtualDuelCountKey)
        let seed = Int.random(in: 0..<Int.max)
        let localeCode = LocalizationManager.shared.currentBundleLanguageCode
        let name = RandomOpponentNames.randomName(for: localeCode)
        let myName = userProfile.username
        gameState.selectedPlayMode = .duel
        gameState.duelServerQuestionsCount = nil
        gameState.duelServerQuestionsCount = gameState.questionsPerGame
        gameState.duelSeed = seed
        gameState.duelChallengeId = "virtual-\(UUID().uuidString)"
        gameState.duelOpponentId = "virtual"
        gameState.duelOpponentName = name
        gameState.duelChallengerName = myName
        gameState.duelRoleIsChallenger = true
        gameState.duelIsVirtual = true
        if let onReady = onDuelReadyToStart {
            onReady()
            isStarting = false
            dismiss()
        } else {
            Task {
                await gameState.startNewGameWithCurrentRegions()
                await MainActor.run {
                    isStarting = false
                    dismiss()
                }
            }
        }
    }
}


@ViewBuilder
func friendAvatarView(_ friend: Friend, size: CGFloat) -> some View {
    ZStack {
        Circle().fill(Color.blue.opacity(0.2)).frame(width: size, height: size)
        #if os(iOS)
        if let data = friend.remotePhotoAvatarData, let image = UIImage(data: data) {
            Image(uiImage: image)
                .resizable()
                .scaledToFill()
                .frame(width: size, height: size)
                .clipShape(Circle())
        } else if UIImage(systemName: friend.avatar) != nil {
            Image(systemName: friend.avatar)
                .font(.system(size: size * 0.46, weight: .semibold))
                .foregroundColor(.blue)
        } else {
            Text(friend.displayAvatar)
                .font(.system(size: size * 0.46, weight: .semibold))
        }
        #else
        Text(friend.displayAvatar)
            .font(.system(size: friend.countryCode != nil ? size * 0.6 : size * 0.46, weight: .semibold))
        #endif
    }
}

private struct DuelPickerPressStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .background(Color.primary.opacity(configuration.isPressed ? 0.07 : 0), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
            .opacity(configuration.isPressed ? 0.75 : 1)
    }
}

// Подбор соперника с похожей статистикой (XP, streak)
enum DuelService {
    static func pickSimilarOpponent(from friends: [Friend], myXP: Int, myStreak: Int) -> Friend? {
        guard !friends.isEmpty else { return nil }
        let sorted = friends.sorted { a, b in
            let scoreA = abs(a.xp - myXP) + abs(a.streak - myStreak) * 100
            let scoreB = abs(b.xp - myXP) + abs(b.streak - myStreak) * 100
            return scoreA < scoreB
        }
        return sorted.first
    }
}

// Экран профиля друга (упрощённый)
struct FriendProfileView: View {
    let friend: Friend
    @ObservedObject var gameState: GameState
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject var userProfile: UserProfile
    @ObservedObject private var localizationManager = LocalizationManager.shared
    @State private var refreshedFriend: Friend?
    @State private var showDeleteAlert = false
    @State private var isStartingDuel = false
    @State private var showDuelPrepareFailedAlert = false
    @State private var isSendingBirthdayGift = false
    @State private var birthdayGiftSentThisSession = false
    @State private var birthdayGiftError: String?
    
    private var isOwnProfile: Bool {
        friend.username.caseInsensitiveCompare(AuthService.shared.authUsername ?? userProfile.username) == .orderedSame
    }

    var body: some View {
        ScrollView {
            VStack(spacing: 24) {
                // Аватар (миниатюра как у друга: флаг или эмодзи)
                ZStack {
                    friendAvatarView(refreshedFriend ?? friend, size: 100)
                }
                Text(friend.displayNameOrUsername)
                    .font(.system(size: 24, weight: .bold))
                Text("@\(friend.displayNameOrUsername)")
                    .font(.system(size: 14, weight: .medium))
                    .foregroundColor(.secondary)

                if isOwnProfile {
                    Label(localizationManager.localizedString("profile.link.you"), systemImage: "person.crop.circle.badge.checkmark")
                        .font(.subheadline.weight(.semibold)).foregroundStyle(.secondary)
                        .accessibilityIdentifier("profile.link.you")
                }

                // Серия дней и прогресс
                VStack(alignment: .leading, spacing: 8) {
                    Text(localizationManager.localizedString("Friend profile progress title"))
                        .font(.system(size: 12, weight: .bold))
                        .foregroundColor(.secondary)
                    HStack(spacing: 16) {
                        stat("flame.fill", String(format: "%d", friend.streak), localizationManager.localizedString("days"))
                        stat("bolt.fill", String(format: "%d", friend.xp), "XP")
                        stat("chart.bar.fill", String(format: "%d", friend.level), localizationManager.localizedString("Уровень"))
                    }
                    .padding()
                    .frame(maxWidth: .infinity)
                    .background(.ultraThinMaterial)
                    .cornerRadius(16)
                }
                .padding(.horizontal, 20)

                // Рейтинг (оценка по данным друга, без «You are…»)
                VStack(alignment: .leading, spacing: 8) {
                    Text(localizationManager.localizedString("ranking.motivational.title"))
                        .font(.system(size: 14, weight: .semibold))
                        .foregroundColor(.secondary)
                    if let cc = friend.countryCode, !cc.isEmpty {
                        Text(friendCountryRankLineDisplay(code: cc))
                            .font(.system(size: 15, weight: .bold))
                    }
                    Text(localizationManager.localizedString("ranking.motivational.explanation"))
                        .font(.caption).foregroundStyle(.secondary)
                    Text(friendWorldRankLineDisplay())
                        .font(.system(size: 15, weight: .bold))
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.horizontal, 20)
                .padding(.vertical, 12)
                .background(.ultraThinMaterial)
                .cornerRadius(16)
                .padding(.horizontal, 20)

                if !friendDuelEntries.isEmpty {
                    friendDuelsSection
                }

                friendAchievementsSection

                // Подарок на день рождения (если сегодня ДР друга)
                if !isOwnProfile, let bday = friend.birthday, userProfile.isTodayBirthday(bday), !birthdayGiftSentThisSession {
                    Button(action: { Task { await sendBirthdayGift() } }) {
                        HStack(spacing: 8) {
                            Image(systemName: "gift.fill")
                            Text(localizationManager.localizedString("Поздравить друга"))
                                .fontWeight(.semibold)
                        }
                        .foregroundColor(.white)
                        .frame(maxWidth: .infinity)
                        .padding()
                        .background(Color.pink)
                        .cornerRadius(12)
                    }
                    .padding(.horizontal, 20)
                    .disabled(isSendingBirthdayGift)
                }

                Spacer(minLength: 88)
            }
        }
        .padding(.top, 24)
        .task { await gameState.syncCompletedDuelHistory() }
        .task(id: friend.username) {
            if let fresh = try? await DuelAPIService.shared.fetchUserByUsername(friend.username) {
                refreshedFriend = fresh.toFriend()
            }
        }
        .navigationTitle(friend.displayNameOrUsername)
        .navigationBarTitleDisplayMode(.inline)
        #if os(iOS)
        .navigationBarHidden(false)
        .navigationBarBackButtonHidden(false)
        #endif
        .alert(localizationManager.localizedString("Удалить друга"), isPresented: $showDeleteAlert) {
            Button(localizationManager.localizedString("Отмена"), role: .cancel) { }
            Button(localizationManager.localizedString("Удалить из друзей"), role: .destructive) {
                removeFriend()
            }
        } message: {
            Text(String(format: localizationManager.localizedString("Вы уверены, что хотите удалить %@ из друзей и перестать следить за его успехами?"), friend.displayNameOrUsername))
        }
        .alert(isPresented: Binding(
            get: { birthdayGiftError != nil },
            set: { if !$0 { birthdayGiftError = nil } }
        )) {
            Alert(
                title: Text(localizationManager.localizedString("duel.error.alert.title")),
                message: Text(birthdayGiftError ?? ""),
                dismissButton: .default(Text(localizationManager.localizedString("OK")))
            )
        }
        .alert(localizationManager.localizedString("duel.error.alert.title"), isPresented: $showDuelPrepareFailedAlert) {
            Button(localizationManager.localizedString("OK"), role: .cancel) { }
        } message: {
            Text(localizationManager.localizedString("duel.error.prepare_questions"))
        }
        .safeAreaInset(edge: .bottom) {
            if !isOwnProfile {
            VStack(spacing: 10) {
                Button(action: { startDuel() }) {
                    HStack {
                        Image(systemName: "person.2.fill")
                        Text(localizationManager.localizedString("Challenge to Duel"))
                            .fontWeight(.semibold)
                    }
                    .foregroundColor(.white)
                    .frame(maxWidth: .infinity)
                    .frame(height: 52)
                    .background(Color.blue)
                    .cornerRadius(14)
                }
                .disabled(isStartingDuel || !gameState.canStartGameWithLives())

                Button(action: { showDeleteAlert = true }) {
                    HStack {
                        Image(systemName: "person.badge.minus")
                        Text(localizationManager.localizedString("Удалить из друзей"))
                            .fontWeight(.semibold)
                    }
                    .foregroundColor(.red)
                    .frame(maxWidth: .infinity)
                    .frame(height: 52)
                    .background(Color.red.opacity(0.1))
                    .cornerRadius(14)
                    .overlay(
                        RoundedRectangle(cornerRadius: 14)
                            .stroke(Color.red.opacity(0.3), lineWidth: 1)
                    )
                }
            }
            .padding(.horizontal, 20)
            .padding(.top, 8)
            .padding(.bottom, 8)
            .background(.ultraThinMaterial)
            }
        }
    }

    @MainActor
    private func sendBirthdayGift() async {
        guard !isSendingBirthdayGift else { return }
        isSendingBirthdayGift = true
        defer { isSendingBirthdayGift = false }
        let me = userProfile.username.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !me.isEmpty else {
            birthdayGiftError = localizationManager.localizedString("Введите имя пользователя")
            return
        }
        do {
            try await DuelAPIService.shared.sendBirthdayGift(fromUsername: me, toUsername: friend.username, type: "xpBoost")
            birthdayGiftSentThisSession = true
        } catch {
            birthdayGiftError = error.localizedDescription
        }
    }
    
    private func removeFriend() {
        let me = userProfile.username.trimmingCharacters(in: .whitespacesAndNewlines)
        Task {
            if !me.isEmpty {
                try? await DuelAPIService.shared.removeFriend(myUserId: me, friendUsername: friend.username)
            }
            await MainActor.run {
                userProfile.friends.removeAll { $0.id == friend.id }
                userProfile.saveToStorage()
                dismiss()
            }
        }
    }
    
    private func startDuel() {
        guard !isStartingDuel, gameState.canStartGameWithLives() else { return }
        isStartingDuel = true
        let seed = Int.random(in: 0..<Int.max)
        let myName = userProfile.username
        Task {
            await MainActor.run { gameState.duelServerQuestionsCount = nil }
            let regions = await MainActor.run { gameState.duelRegionsServerStrings() }
            let difficulty = await MainActor.run { gameState.selectedDifficulty.rawValue }
            let gameMode = await MainActor.run { gameState.selectedGameMode.rawValue }
            let questionsCount = await MainActor.run { gameState.questionsPerGame }
            let optionsCount = await MainActor.run { gameState.optionsCount }
            let questionsPayload = await gameState.buildDuelQuestionsPayload(
                seed: seed,
                questionsCount: questionsCount,
                optionsCount: optionsCount
            )
            guard let questionsPayload, !questionsPayload.isEmpty else {
                await MainActor.run {
                    isStartingDuel = false
                    showDuelPrepareFailedAlert = true
                }
                return
            }
            let challengeId: String
            do {
                challengeId = try await DuelAPIService.shared.createChallenge(
                    opponentId: friend.username,
                    opponentName: friend.displayNameOrUsername,
                    seed: seed,
                    challengerName: myName,
                    challengerId: myName,
                    duelSetup: .init(
                        regions: regions,
                        difficulty: difficulty,
                        gameMode: gameMode,
                        questionsCount: questionsCount,
                        optionsCount: optionsCount,
                        questionsPayload: questionsPayload
                    )
                )
            } catch {
                isStartingDuel = false
                showDuelPrepareFailedAlert = true
                return
            }
            let challenge = DuelChallenge(
                id: challengeId,
                challengerId: myName,
                challengerName: myName,
                opponentId: friend.username,
                opponentName: friend.displayNameOrUsername,
                seed: seed,
                createdAt: Date(),
                challengerScore: nil,
                opponentScore: nil,
                status: .pending,
                duelRegions: regions,
                duelDifficulty: difficulty,
                duelGameMode: gameMode,
                duelQuestionsCount: questionsCount,
                duelOptionsCount: optionsCount,
                duelQuestionsPayload: questionsPayload
            )
            await MainActor.run {
                userProfile.outgoingDuelChallenges.append(challenge)
                gameState.selectedPlayMode = .duel
                gameState.duelServerQuestionsCount = questionsCount
                gameState.duelSeed = seed
                gameState.duelChallengeId = challengeId
                gameState.duelOpponentId = friend.username
                gameState.duelOpponentName = friend.displayNameOrUsername
                gameState.duelChallengerName = myName
                gameState.duelRoleIsChallenger = true
                gameState.duelQuestionsPayload = questionsPayload
            }
            await gameState.startNewGameWithCurrentRegions()
            await MainActor.run {
                isStartingDuel = false
                dismiss()
            }
        }
    }
    
    @ViewBuilder
    private func stat(_ systemImageName: String, _ value: String, _ title: String) -> some View {
        VStack(spacing: 4) {
            Image(systemName: systemImageName).font(.title2)
            Text(value).font(.headline)
            Text(title).font(.caption).foregroundColor(.secondary)
        }
        .frame(maxWidth: .infinity)
    }

    private func friendCountryRankLineDisplay(code: String) -> String {
        let upper = code.uppercased()
        let flag = FriendsService.countryCodeToFlagEmoji(upper)
        let rank = MotivationalRanking.countryRank(for: friend.motivationalRankInputs(), countryCode: upper)
        let format = localizationManager.localizedString("Friend country rank line")
        return String(
            format: format,
            flag,
            friend.displayNameOrUsername,
            rank,
            localizationManager.localizedString(friendCountryNameByCode(upper))
        )
    }

    private func friendWorldRankLineDisplay() -> String {
        let rank = MotivationalRanking.worldRank(for: friend.motivationalRankInputs())
        let format = localizationManager.localizedString("Friend world rank line")
        return String(format: format, friend.displayNameOrUsername, rank)
    }

    private func friendCountryNameByCode(_ code: String) -> String {
        let upper = code.uppercased()
        let lang = localizationManager.currentLocale.languageCode ?? "en"
        return CountryDatabase.getLocalizedCountryData(for: upper, language: lang)?.name
            ?? CountryDatabase.getCountryData(for: upper)?.ru.name
            ?? upper
    }

    private var friendAchievementDefs: [AchievementDefinition] {
        userProfile.allAchievementDefinitions.filter { friend.achievements.contains($0.id) }
    }

    private var friendDuelEntries: [DuelHistoryEntry] {
        gameState.completedDuels(with: friend)
    }

    private var friendDuelsWonCount: Int {
        friendDuelEntries.filter(\.iWon).count
    }

    private var friendDuelsSection: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(localizationManager.localizedString("Duel Summary"))
                .font(.system(size: 12, weight: .bold))
                .foregroundColor(.secondary)
            HStack(spacing: 12) {
                stat("person.2.fill", "\(friendDuelEntries.count)", localizationManager.localizedString("Total Games"))
                stat("trophy.fill", "\(friendDuelsWonCount)", localizationManager.localizedString("Wins"))
            }
            if let latest = friendDuelEntries.first {
                Text("\(localizationManager.localizedString("Last played")): \(latest.playedAt.formatted(date: .abbreviated, time: .shortened))")
                    .font(.system(size: 12, weight: .medium))
                    .foregroundColor(.secondary)
            }
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 12)
        .background(.ultraThinMaterial)
        .cornerRadius(16)
        .padding(.horizontal, 20)
    }

    private var friendAchievementsTitle: String {
        localizationManager.localizedString("МЕСЯЧНЫЕ ДОСТИЖЕНИЯ")
    }

    private var friendAchievementsSection: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(friendAchievementsTitle)
                .font(.system(size: 12, weight: .bold))
                .foregroundColor(.secondary)
            if friendAchievementDefs.isEmpty {
                Text(localizationManager.localizedString("Friend achievements placeholder"))
                    .font(.system(size: 14))
                    .foregroundColor(.secondary)
                    .frame(maxWidth: .infinity, alignment: .leading)
            } else {
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: 3), spacing: 8) {
                    ForEach(friendAchievementDefs.prefix(9), id: \.id) { def in
                        friendAchievementCell(definition: def)
                    }
                }
            }
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 12)
        .background(.ultraThinMaterial)
        .cornerRadius(16)
        .padding(.horizontal, 20)
    }

    @ViewBuilder
    private func friendAchievementCell(definition: AchievementDefinition) -> some View {
        VStack(spacing: 6) {
            if let asset = definition.imageAssetName {
                Image(asset)
                    .resizable()
                    .scaledToFit()
                    .frame(width: 42, height: 42)
            } else {
                Circle()
                    .fill(definition.color)
                    .frame(width: 38, height: 38)
                    .overlay(
                        Image(systemName: definition.icon)
                            .font(.system(size: 16, weight: .bold))
                            .foregroundColor(.white)
                    )
            }
            Text(localizationManager.localizedString(definition.titleKey))
                .font(.system(size: 11, weight: .semibold))
                .foregroundColor(.primary)
                .multilineTextAlignment(.center)
                .lineLimit(2)
        }
        .padding(8)
        .frame(maxWidth: .infinity, minHeight: 84)
        .background(Color.white.opacity(0.18))
        .cornerRadius(10)
    }
}

// MARK: - Профиль по ссылке (deep link: worldarena.games/profile/CODE)
struct ProfileByLinkView: View {
    let friendCode: String
    var loadProfile: (String) async throws -> FriendFromAPI? = { try await DuelAPIService.shared.fetchProfileByLink($0) }
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject var userProfile: UserProfile
    @ObservedObject var gameState: GameState
    @ObservedObject private var lm = LocalizationManager.shared
    @State private var loadedFriend: Friend?
    @State private var resolvedFriendCode: String?
    @State private var isLoading = true
    @State private var errorMessage: String?
    @State private var isAdding = false
    @State private var addedFriend: Friend?

    private var existingFriend: Friend? {
        guard let f = loadedFriend else { return nil }
        return userProfile.friends.first { $0.username.lowercased() == f.username.lowercased() }
    }

    var body: some View {
        NavigationView {
            Group {
                if isLoading {
                    VStack(spacing: 16) {
                        ProgressView()
                        Text(lm.localizedString("Loading..."))
                            .font(.subheadline)
                            .foregroundColor(.secondary)
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                } else if let err = errorMessage {
                    VStack(spacing: 16) {
                        Image(systemName: "person.crop.circle.badge.questionmark")
                            .font(.system(size: 48))
                            .foregroundColor(.secondary)
                        Text(err)
                            .font(.body)
                            .foregroundColor(.secondary)
                            .multilineTextAlignment(.center)
                            .padding(.horizontal)
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                } else if let friend = loadedFriend,
                          friend.username.caseInsensitiveCompare(AuthService.shared.authUsername ?? userProfile.username) == .orderedSame {
                    FriendProfileView(friend: friend, gameState: gameState)
                        .environmentObject(userProfile)
                } else if let friend = existingFriend ?? addedFriend {
                    FriendProfileView(friend: friend, gameState: gameState)
                        .environmentObject(userProfile)
                } else if let friend = loadedFriend {
                    profileCardWithAddButton(friend: friend)
                } else {
                    EmptyView()
                }
            }
            .navigationTitle(loadedFriend?.displayNameOrUsername ?? lm.localizedString("Профиль"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(lm.localizedString("Готово")) { dismiss() }
                }
            }
        }
        .task { await loadUser() }
    }

    private func profileCardWithAddButton(friend: Friend) -> some View {
        ScrollView {
            VStack(spacing: 24) {
                ZStack {
                    friendAvatarView(friend, size: 100)
                }
                Text(friend.displayNameOrUsername)
                    .font(.system(size: 24, weight: .bold))
                Text("@\(friend.displayNameOrUsername)")
                    .font(.system(size: 14, weight: .medium))
                    .foregroundColor(.secondary)
                VStack(alignment: .leading, spacing: 8) {
                    Text(lm.localizedString("Friend profile progress title"))
                        .font(.system(size: 12, weight: .bold))
                        .foregroundColor(.secondary)
                    HStack(spacing: 16) {
                        statRow("flame.fill", "\(friend.streak)", lm.localizedString("days"))
                        statRow("bolt.fill", "\(friend.xp)", "XP")
                        statRow("chart.bar.fill", "\(friend.level)", lm.localizedString("Уровень"))
                    }
                    .padding()
                    .frame(maxWidth: .infinity)
                    .background(.ultraThinMaterial)
                    .cornerRadius(16)
                }
                .padding(.horizontal, 20)
                Button(action: { Task { await addFriend() } }) {
                    HStack {
                        if isAdding { ProgressView().tint(.white) }
                        Text(isAdding ? lm.localizedString("Loading...") : lm.localizedString("Добавить"))
                            .fontWeight(.semibold)
                    }
                    .foregroundColor(.white)
                    .frame(maxWidth: .infinity)
                    .padding()
                    .background(Color.blue)
                    .cornerRadius(12)
                }
                .padding(.horizontal, 20)
                .disabled(isAdding)
            }
            .padding(.top, 24)
        }
    }

    private func statRow(_ systemImageName: String, _ value: String, _ title: String) -> some View {
        VStack(spacing: 4) {
            Image(systemName: systemImageName).font(.title2)
            Text(value).font(.headline)
            Text(title).font(.caption).foregroundColor(.secondary)
        }
        .frame(maxWidth: .infinity)
    }

    @MainActor
    private func loadUser() async {
        isLoading = true
        errorMessage = nil
        defer { isLoading = false }
        do {
            _ = try await AuthService.shared.requireFriendAccount()
            guard let api = try await loadProfile(friendCode) else {
                errorMessage = lm.localizedString("Пользователь не найден")
                return
            }
            resolvedFriendCode = api.friendCode
            loadedFriend = api.toFriend()
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    @MainActor
    private func addFriend() async {
        guard !isAdding, let friend = loadedFriend,
              friend.username.caseInsensitiveCompare(AuthService.shared.authUsername ?? userProfile.username) != .orderedSame,
              let code = resolvedFriendCode, !code.isEmpty else { return }
        isAdding = true
        defer { isAdding = false }
        let result = await FriendsService.shared.addFriend(by: code, to: userProfile)
        switch result {
        case .success:
            if let f = userProfile.friends.first(where: { $0.username.lowercased() == loadedFriend?.username.lowercased() }) {
                addedFriend = f
            }
        case .alreadyFriends:
            if let f = userProfile.friends.first(where: { $0.username.lowercased() == loadedFriend?.username.lowercased() }) {
                addedFriend = f
            }
        default:
            errorMessage = lm.localizedString("Не удалось добавить в друзья. Попробуйте позже.")
        }
    }
}

struct PremiumView: View {
    @ObservedObject var gameState: GameState
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.dismiss) private var dismiss
    @Environment(\.horizontalSizeClass) private var horizontalSizeClass
    @State private var expandedBenefit: String?
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @StateObject private var storeManager = StoreManager.shared
    private let privacyPolicyURL = URL(string: "https://worldarena.games/privacy-policy.html")!
    private let termsOfUseURL = URL(string: "https://worldarena.games/terms-of-use.html")!
    
    private var isIPad: Bool {
        #if os(iOS)
        return UIDevice.current.userInterfaceIdiom == .pad || horizontalSizeClass == .regular
        #else
        return horizontalSizeClass == .regular
        #endif
    }
    
    var body: some View {
        NavigationView {
            ZStack {
                LinearGradient(colors: [Color(red: 0.12, green: 0.10, blue: 0.27), Color(red: 0.04, green: 0.06, blue: 0.14)], startPoint: .topLeading, endPoint: .bottomTrailing)
                    .ignoresSafeArea()
                ScrollViewReader { scroll in
                ScrollView {
                    VStack(spacing: isIPad ? 30 : 20) {
                        HStack(spacing: 14) {
                            Image(systemName: "sparkles")
                                .font(.system(size: 26, weight: .semibold))
                                .foregroundStyle(.white)
                                .frame(width: 56, height: 56)
                                .background(LinearGradient(colors: [.purple, .blue], startPoint: .topLeading, endPoint: .bottomTrailing), in: RoundedRectangle(cornerRadius: 18))
                            Text(LocalizationManager.shared.localizedString("Go Premium"))
                                .font(.largeTitle.weight(.heavy))
                                .foregroundStyle(.white)
                        }
                        .padding(.top, 16)
                        .task { await storeManager.loadProducts() }

                        PremiumLearningStories()
                            .padding(.horizontal, isIPad ? 40 : 20)

                        Button {
                            withAnimation(reduceMotion ? nil : .easeOut(duration: 0.22)) {
                                scroll.scrollTo("premium.benefits", anchor: .top)
                            }
                        } label: {
                            Label(LocalizationManager.shared.localizedString("Premium benefits"), systemImage: "chevron.down")
                                .font(.subheadline.weight(.semibold))
                                .foregroundColor(.white)
                                .padding(.horizontal, 18).frame(minHeight: 44)
                                .background(Color.white.opacity(0.10), in: Capsule())
                        }
                        .buttonStyle(.plain)
                        .accessibilityIdentifier("premium.scroll.more")

                        PremiumFamilyBanner(onDarkBackground: true)
                            .padding(.horizontal, isIPad ? 40 : 20)

                        VStack(spacing: 8) {
                            ForEach(PremiumBenefitsCatalog.all) { benefit in
                                premiumRow(title: benefit.titleKey, subtitle: benefit.subtitleKey, icon: benefit.icon)
                            }
                        }
                        .id("premium.benefits")
                        .padding(isIPad ? 24 : 16)
                        .background(Color.white.opacity(0.07))
                        .cornerRadius(isIPad ? 20 : 16)
                        .padding(.horizontal, isIPad ? 40 : 20)
                        
                        // Purchase Options
                        VStack(spacing: 12) {
                            if let errorMessage = storeManager.errorMessage {
                                Text(errorMessage)
                                    .font(.system(size: isIPad ? 15 : 12, weight: .medium))
                                    .foregroundColor(.orange)
                                    .multilineTextAlignment(.center)
                                    .padding(.horizontal, 8)
                            }

                            if storeManager.isLoading {
                                VStack(spacing: 10) {
                                    ProgressView()
                                        .progressViewStyle(CircularProgressViewStyle(tint: .white))
                                        .scaleEffect(isIPad ? 1.5 : 1.2)
                                    Text(LocalizationManager.shared.localizedString("Connecting to App Store..."))
                                        .font(.system(size: isIPad ? 17 : 13, weight: .semibold))
                                        .foregroundColor(.white.opacity(0.95))
                                }
                                .padding(.vertical, isIPad ? 12 : 8)
                            } else if !storeManager.hasProducts {
                                VStack(spacing: 16) {
                                    if let errorMessage = storeManager.errorMessage {
                                        VStack(spacing: 8) {
                                            Image(systemName: "exclamationmark.triangle")
                                                .font(.system(size: 32))
                                                .foregroundColor(.orange)
                                            Text(LocalizationManager.shared.localizedString("Unable to load products"))
                                                .font(.headline)
                                                .foregroundColor(.primary)
                                            Text(errorMessage)
                                                .foregroundColor(.secondary)
                                                .font(.caption)
                                                .multilineTextAlignment(.center)
                                                .padding(.horizontal)
                                        }
                                    }
                                    Text(LocalizationManager.shared.localizedString("Sign in with Apple ID in Settings → App Store to see prices. Tap an option or Retry to try again."))
                                        .font(.system(size: isIPad ? 16 : 13))
                                        .foregroundColor(.white.opacity(0.9))
                                        .multilineTextAlignment(.center)
                                        .padding(.horizontal, 8)
                                    // Плейсхолдеры подписок (Release: продукты не загрузились — по нажатию пробуем загрузить снова)
                                    PremiumPlaceholderRow(
                                        title: LocalizationManager.shared.localizedString("Premium Monthly"),
                                        isYearly: false,
                                        isLoading: storeManager.isLoading
                                    ) {
                                        Task { await storeManager.retryLoadProducts() }
                                    }
                                    PremiumPlaceholderRow(
                                        title: LocalizationManager.shared.localizedString("Yearly Premium"),
                                        isYearly: true,
                                        isLoading: storeManager.isLoading
                                    ) {
                                        Task { await storeManager.retryLoadProducts() }
                                    }
                                    Button {
                                        Task { await storeManager.retryLoadProducts() }
                                    } label: {
                                        HStack {
                                            if storeManager.isLoading {
                                                ProgressView()
                                                    .scaleEffect(0.8)
                                                    .tint(.white)
                                            } else {
                                                Image(systemName: "arrow.clockwise")
                                            }
                                            Text(storeManager.isLoading ? LocalizationManager.shared.localizedString("Loading...") : LocalizationManager.shared.localizedString("Retry"))
                                        }
                                        .foregroundColor(.white)
                                        .padding(.horizontal, 24)
                                        .padding(.vertical, isIPad ? 16 : 12)
                                        .font(.system(size: isIPad ? 20 : 16, weight: .bold))
                                        .background(
                                            LinearGradient(
                                                colors: [.blue, .purple],
                                                startPoint: .leading,
                                                endPoint: .trailing
                                            )
                                        )
                                        .cornerRadius(8)
                                    }
                                    .disabled(storeManager.isLoading)
                                }
                                .padding()
                            } else {
                                // Показываем реальные продукты, если есть
                                ForEach(storeManager.products.sorted { $0.subscription?.subscriptionPeriod.unit == .year && $1.subscription?.subscriptionPeriod.unit != .year }, id: \.id) { product in
                                    PremiumProductButton(
                                        product: product, 
                                        storeManager: storeManager, 
                                        gameState: gameState
                                    ) {
                                        dismiss()
                                    }
                                }
                                #if DEBUG
                                // Моковые продукты только для разработки — не показываются в Release (App Store)
                                if storeManager.products.isEmpty {
                                    if let monthlyMock = storeManager.monthlyMockProduct {
                                        MockPremiumProductButton(mockProduct: monthlyMock, storeManager: storeManager, gameState: gameState) {
                                            dismiss()
                                        }
                                    }
                                    if let yearlyMock = storeManager.yearlyMockProduct {
                                        MockPremiumProductButton(mockProduct: yearlyMock, storeManager: storeManager, gameState: gameState) {
                                            dismiss()
                                        }
                                    }
                                }
                                #endif
                            }

                            Text(LocalizationManager.shared.localizedString("premium.renewal"))
                                .font(.footnote)
                                .foregroundStyle(.white.opacity(0.8))
                                .multilineTextAlignment(.center)
                                .fixedSize(horizontal: false, vertical: true)

                            Button(LocalizationManager.shared.localizedString("Redeem Offer Code")) {
                                #if os(iOS)
                                SKPaymentQueue.default().presentCodeRedemptionSheet()
                                #endif
                            }
                            .foregroundColor(.white)
                            .font(.system(size: isIPad ? 20 : 14, weight: .semibold))
                            .padding(.horizontal, 16)
                            .padding(.vertical, isIPad ? 14 : 10)
                            .background(Color.white.opacity(0.16))
                            .cornerRadius(10)

                            Text(LocalizationManager.shared.localizedString("Have a promo code?"))
                                .font(.system(size: isIPad ? 16 : 12))
                                .foregroundColor(.white.opacity(0.85))
                                .multilineTextAlignment(.center)
                            
                            if let messageKey = storeManager.restoreMessageKey {
                                Text(LocalizationManager.shared.localizedString(messageKey))
                                    .foregroundColor(.white)
                                    .multilineTextAlignment(.center)
                                    .accessibilityIdentifier("premium.restore.result")
                            }
                            // Restore Purchases
                            Button(LocalizationManager.shared.localizedString("Restore Purchases")) {
                                Task {
                                    await storeManager.restorePurchases()
                                    if storeManager.isPremium {
                                        GameState.userDidCancelSubscription = false
                                        gameState.isPremium = true
                                        dismiss()
                                    }
                                }
                            }
                            .disabled(storeManager.isLoading)
                            .foregroundColor(.white.opacity(0.7))
                            .font(.system(size: isIPad ? 20 : 14, weight: .semibold))
                            .padding(.top, 8)
                            .padding(.vertical, isIPad ? 6 : 0)

                            HStack(spacing: 16) {
                                Link(LocalizationManager.shared.localizedString("Политика конфиденциальности"), destination: privacyPolicyURL)
                                    .font(.system(size: isIPad ? 18 : 13, weight: .semibold))
                                Link(LocalizationManager.shared.localizedString("Условия использования"), destination: termsOfUseURL)
                                    .font(.system(size: isIPad ? 18 : 13, weight: .semibold))
                            }
                            .foregroundColor(.white.opacity(0.85))
                            .padding(.top, 2)
                        }
                        .padding(.horizontal, 20)
                        
                        Button(LocalizationManager.shared.localizedString("NO THANKS")) {
                            dismiss()
                        }
                        .foregroundColor(.white.opacity(0.8))
                        .font(.system(size: isIPad ? 19 : 14, weight: .semibold))
                        .padding(.bottom, 30)
                    }
                    .frame(maxWidth: 680)
                    .frame(maxWidth: .infinity)
                }
            }
            }
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(action: { dismiss() }) { Image(systemName: "xmark.circle.fill").foregroundColor(.white).font(.title2) }
                        .accessibilityIdentifier("premium.close")
                }
            }
        }
        .navigationViewStyle(.stack)
    }
    
    private func premiumRow(title: String, subtitle: String, icon: String) -> some View {
        let expanded = expandedBenefit == title
        return VStack(alignment: .leading, spacing: 10) {
            Button {
                withAnimation(reduceMotion ? nil : .easeOut(duration: 0.2)) {
                    expandedBenefit = expanded ? nil : title
                }
            } label: {
                HStack(spacing: 12) {
                    Image(systemName: icon).font(.system(size: 20, weight: .semibold))
                        .foregroundColor(expanded ? .cyan : .white).frame(width: 28)
                    Text(LocalizationManager.shared.localizedString(title))
                        .font(.subheadline.weight(.semibold))
                        .fixedSize(horizontal: false, vertical: true)
                        .frame(maxWidth: .infinity, alignment: .leading)
                    Image(systemName: expanded ? "chevron.up" : "chevron.down").font(.caption.bold())
                }.foregroundColor(.white).frame(minHeight: 44).contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityIdentifier(title)
            .accessibilityValue(LocalizationManager.shared.localizedString(expanded ? "premium.details.expanded" : "premium.details.collapsed"))
            if expanded {
                Text(LocalizationManager.shared.localizedString(subtitle))
                    .font(.subheadline).foregroundColor(.white.opacity(0.85))
                    .fixedSize(horizontal: false, vertical: true)
                    .padding(.leading, 40)
                    .accessibilityIdentifier(subtitle)
            }
        }
        .padding(12)
        .background((expanded ? Color.indigo.opacity(0.4) : Color.white.opacity(0.04)), in: RoundedRectangle(cornerRadius: 14))
    }

}

// MARK: - FinalGameOverView
struct FinalGameOverView: View {
    let score: Int
    let totalQuestions: Int
    let timeElapsed: TimeInterval
    let onPlayAgain: () -> Void
    let onHome: () -> Void
    let onShare: () -> Void
    
    @ObservedObject private var localizationManager = LocalizationManager.shared
    
    var body: some View {
        ZStack {
            // Background gradient
            LinearGradient(
                colors: [Color.blue.opacity(0.1), Color.purple.opacity(0.1)],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
            .ignoresSafeArea()
            
            VStack(spacing: 30) {
                Spacer()
                
                // Game results content
                VStack(spacing: 20) {
                    // Score display
                    VStack(spacing: 8) {
                        Text("\(score)")
                            .font(.system(size: 48, weight: .bold))
                            .foregroundColor(.primary)
                            .minimumScaleFactor(0.8)
                            .lineLimit(1)
                        
                        Text(localizationManager.localizedString("POINTS"))
                            .font(.system(size: 16, weight: .medium))
                            .foregroundColor(.secondary)
                    }
                    
                    // Statistics
                    HStack(spacing: 30) {
                        StatisticItem(
                            icon: "🎯",
                            value: "\(Int((Double(score) / Double(totalQuestions)) * 100))%",
                            label: localizationManager.localizedString("Accuracy")
                        )
                        
                        StatisticItem(
                            icon: "⏱️",
                            value: formatTime(timeElapsed),
                            label: localizationManager.localizedString("Time")
                        )
                    }
                }
                .padding()
                .background(Color(UIColor.secondarySystemGroupedBackground))
                .cornerRadius(20)
                .padding(.horizontal, 20)
                
                Spacer()
                
                // Action buttons
                VStack(spacing: 15) {
                    Button(action: onPlayAgain) {
                        HStack {
                            Image(systemName: "play.fill")
                            Text(localizationManager.localizedString("Play Again"))
                        }
                        .font(.system(size: 18, weight: .bold))
                        .foregroundColor(.white)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 16)
                        .background(
                            LinearGradient(colors: [.blue, .purple], startPoint: .leading, endPoint: .trailing)
                        )
                        .cornerRadius(14)
                    }
                    
                    HStack(spacing: 15) {
                        Button(action: onShare) {
                            HStack {
                                Image(systemName: "square.and.arrow.up")
                                Text(localizationManager.localizedString("Share"))
                            }
                            .font(.system(size: 16, weight: .semibold))
                            .foregroundColor(.blue)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 14)
                            .background(Color.blue.opacity(0.1))
                            .cornerRadius(12)
                        }
                        
                        Button(action: onHome) {
                            HStack {
                                Image(systemName: "house.fill")
                                Text(localizationManager.localizedString("Home"))
                            }
                            .font(.system(size: 16, weight: .semibold))
                            .foregroundColor(.green)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 14)
                            .background(Color.green.opacity(0.1))
                            .cornerRadius(12)
                        }
                    }
                }
                .padding(.horizontal, 20)
                .padding(.bottom, 40)
            }
        }
    }
    
    private func formatTime(_ time: TimeInterval) -> String {
        let minutes = Int(time) / 60
        let seconds = Int(time) % 60
        return String(format: "%d:%02d", minutes, seconds)
    }
}

struct StatisticItem: View {
    let icon: String
    var systemImageName: String? = nil
    let value: String
    let label: String

    var body: some View {
        VStack(spacing: 4) {
            Group {
                if let name = systemImageName {
                    Image(systemName: name)
                        .font(.system(size: 24))
                } else {
                    Text(icon)
                        .font(.system(size: 24))
                }
            }
            Text(value)
                .font(.system(size: 16, weight: .bold))
                .foregroundColor(.primary)
            Text(label)
                .font(.system(size: 12, weight: .medium))
                .foregroundColor(.secondary)
        }
    }
}

// MARK: - Manage Subscription View
struct ManageSubscriptionView: View {
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject private var gameState: GameState
    @EnvironmentObject private var userProfile: UserProfile
    @ObservedObject private var storeManager = StoreManager.shared
    @StateObject private var localizationManager = LocalizationManager.shared
    @State private var showCancelAlert = false
    @State private var showCancellationView = false
    
    private var currentPlanDisplayName: String {
        if let p = storeManager.currentSubscriptionProduct { return p.displayName }
                return storeManager.isCurrentPlanYearly
            ? localizationManager.localizedString("Yearly Premium")
            : localizationManager.localizedString("Premium Monthly")
    }

    private var currentPlanPeriodKey: String {
        storeManager.isCurrentPlanYearly ? "year" : "month"
    }
    
    var body: some View {
        NavigationView {
            ScrollView {
                VStack(spacing: 24) {
                    // Header
                    VStack(spacing: 16) {
                        Image(systemName: "crown.fill")
                            .font(.system(size: 60))
                            .foregroundColor(.yellow)
                        
                        Text(localizationManager.localizedString("Manage subscription"))
                            .font(.title)
                            .fontWeight(.bold)
                            .multilineTextAlignment(.center)
                        
                        Text(localizationManager.localizedString(storeManager.isPremium ? "Your premium subscription is active" : "premium.restore.empty"))
                            .font(.headline)
                            .foregroundColor(.green)
                    }
                    .padding(.top, 20)
                    
                    // Current Plan
                    VStack(alignment: .leading, spacing: 16) {
                        Text(localizationManager.localizedString("Current plan"))
                            .font(.headline)
                            .fontWeight(.semibold)
                        
                        HStack {
                            VStack(alignment: .leading, spacing: 8) {
                                Text(currentPlanDisplayName)
                                    .font(.title3)
                                    .fontWeight(.semibold)
                                
                                Link(localizationManager.localizedString("Manage subscription"), destination: URL(string: "https://apps.apple.com/account/subscriptions")!)
                                    .font(.subheadline)

                            }
                            
                            Spacer()
                            
                            Image(systemName: "checkmark.circle.fill")
                                .font(.title2)
                                .foregroundColor(.green)
                        }
                        .padding()
                        .background(Color(UIColor.secondarySystemGroupedBackground))
                        .cornerRadius(12)
                    }
                    
                    // Billing Information
                    VStack(alignment: .leading, spacing: 16) {
                        Text(localizationManager.localizedString("Billing information"))
                            .font(.headline)
                            .fontWeight(.semibold)
                        
                        VStack(spacing: 12) {
                            InfoRow(
                                title: localizationManager.localizedString("Start date"),
                                value: storeManager.subscriptionStartDate.map(formatDate) ?? "—",
                                icon: "calendar.badge.plus"
                            )
                            
                            InfoRow(
                                title: localizationManager.localizedString("premium.access.until"),
                                value: storeManager.subscriptionExpirationDate.map(formatDate) ?? "—",
                                icon: "calendar.badge.clock"
                            )
                            
                            InfoRow(
                                title: localizationManager.localizedString("Status"),
                                value: localizationManager.localizedString(storeManager.isPremium ? "Active" : "premium.restore.empty"),
                                icon: "checkmark.shield.fill",
                                valueColor: .green
                            )
                        }
                        .padding()
                        .background(Color(UIColor.secondarySystemGroupedBackground))
                        .cornerRadius(12)
                    }
                    
                    // Premium Features
                    VStack(alignment: .leading, spacing: 16) {
                        Text(localizationManager.localizedString("Premium benefits"))
                            .font(.headline)
                            .fontWeight(.semibold)
                        
                        VStack(spacing: 12) {
                            PremiumFamilyBanner()
                            ForEach(PremiumBenefitsCatalog.all) { benefit in
                                PremiumFeatureRow(
                                    title: localizationManager.localizedString(benefit.titleKey),
                                    description: localizationManager.localizedString(benefit.subtitleKey),
                                    icon: benefit.icon,
                                    color: .blue
                                )
                            }
                        }
                        .padding()
                        .background(Color(UIColor.secondarySystemGroupedBackground))
                        .cornerRadius(12)
                    }
                    
                    // Cancel Subscription Button
                    Button(action: {
                        if let url = URL(string: "https://apps.apple.com/account/subscriptions") {
                            UIApplication.shared.open(url)
                        }
                    }) {
                        HStack {
                            Image(systemName: "xmark.circle.fill")
                                .foregroundColor(.red)
                            Text(localizationManager.localizedString("Cancel subscription"))
                                .fontWeight(.semibold)
                        }
                        .foregroundColor(.red)
                        .frame(maxWidth: .infinity)
                        .padding()
                        .background(Color.red.opacity(0.1))
                        .cornerRadius(12)
                        .overlay(
                            RoundedRectangle(cornerRadius: 12)
                                .stroke(Color.red.opacity(0.3), lineWidth: 1)
                        )
                    }
                    .padding(.top, 20)
                    
                    Spacer(minLength: 100)
                }
                .padding(.horizontal, 20)
            }
            .background(Color(UIColor.systemGroupedBackground))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarLeading) {
                    Button(localizationManager.localizedString("Close")) {
                        dismiss()
                    }
                }
            }
        }
        .task { await storeManager.updatePurchasedProducts() }

    }
    
    private func formatDate(_ date: Date) -> String {
        let formatter = DateFormatter()
        formatter.dateStyle = .medium
        formatter.timeStyle = .none
        return formatter.string(from: date)
    }
}

// MARK: - Subscription Data Model
struct SubscriptionData {
    let planName: String
    let price: String
    let nextBillingDate: Date
    let startDate: Date
    let isActive: Bool
}

// MARK: - Placeholder row when products not loaded (Release: no mock, show Monthly/Yearly + Retry)
struct PremiumPlaceholderRow: View {
    let title: String
    let isYearly: Bool
    let isLoading: Bool
    let onTap: () -> Void
    private static let tapToLoadKey = "Tap to load price"

    var body: some View {
        Button(action: onTap) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(title)
                        .font(.system(size: 16, weight: .semibold))
                        .foregroundColor(.white)
                    Text(LocalizationManager.shared.localizedString(isYearly ? "Duration: 1 year (auto-renewable)" : "Duration: 1 month (auto-renewable)"))
                        .font(.system(size: 12))
                        .foregroundColor(.white.opacity(0.9))
                }
                Spacer()
                if isLoading {
                    ProgressView()
                        .scaleEffect(0.7)
                        .tint(.white)
                } else {
                    Text(LocalizationManager.shared.localizedString(Self.tapToLoadKey))
                        .font(.system(size: 14, weight: .semibold))
                        .foregroundColor(.white)
                        .multilineTextAlignment(.trailing)
                }
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 14)
            .contentShape(Rectangle())
            .background(
                LinearGradient(
                    colors: isYearly ? [.green.opacity(0.3), .blue.opacity(0.3)] : [.purple.opacity(0.3), .blue.opacity(0.3)],
                    startPoint: .topLeading,
                    endPoint: .bottomTrailing
                )
            )
            .overlay(
                RoundedRectangle(cornerRadius: 12)
                    .stroke(isYearly ? Color.green.opacity(0.5) : Color.purple.opacity(0.5), lineWidth: 1)
            )
            .cornerRadius(14)
            .shadow(color: (isYearly ? Color.green : Color.purple).opacity(0.25), radius: 8, x: 0, y: 4)
        }
        .buttonStyle(PlainButtonStyle())
        .disabled(isLoading)
    }
}

// MARK: - Premium Product Button
struct PremiumProductButton: View {
    let product: Product
    @ObservedObject var storeManager: StoreManager
    let gameState: GameState
    let onPurchaseComplete: () -> Void
    
    @Environment(\.scenePhase) private var scenePhase
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @State private var hasEligibleWeekTrial = false
    @ObservedObject private var localizationManager = LocalizationManager.shared

    private var showsTrial: Bool {
        hasEligibleWeekTrial && !storeManager.isPremium
    }

    private var isIPad: Bool {
        #if os(iOS)
        UIDevice.current.userInterfaceIdiom == .pad
        #else
        false
        #endif
    }
    
    var body: some View {
        Button {
            Task {
                let success = await storeManager.purchase(product)
                if success {
                    GameState.userDidCancelSubscription = false
                    gameState.isPremium = true
                    onPurchaseComplete()
                }
            }
        } label: {
            VStack(alignment: .leading, spacing: 10) {
                if dynamicTypeSize.isAccessibilitySize {
                    VStack(alignment: .leading, spacing: 6) {
                        Text(productTitle).font(.headline)
                        Text(product.displayPrice).font(.title2.bold()).monospacedDigit()
                    }
                } else {
                    HStack(alignment: .firstTextBaseline) {
                        Text(productTitle).font(.headline)
                        Spacer(minLength: 12)
                        Text(product.displayPrice).font(.title2.bold()).monospacedDigit()
                    }
                }
                if product.isFamilyShareable {
                    Label(localizationManager.localizedString("premium.family.title"), systemImage: "person.3.fill")
                        .font(.subheadline.weight(.semibold))
                }
                Text(showsTrial
                     ? String(format: localizationManager.localizedString(isYearlyProduct ? "premium.trial.yearly" : "premium.trial.monthly"), product.displayPrice)
                     : durationText)
                    .font(.subheadline)
                    .foregroundStyle(.white.opacity(0.9))
                if isYearlyProduct && savingsPercentage > 0 {
                    Text(String(format: localizationManager.localizedString("Save %d%%"), savingsPercentage))
                        .font(.caption.weight(.bold))
                        .padding(.horizontal, 10)
                        .padding(.vertical, 5)
                        .background(Color.white.opacity(0.12), in: Capsule())
                }
                Text(localizationManager.localizedString(showsTrial ? "premium.trial.start" : "premium.subscribe"))
                    .font(.headline)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 12)
                    .padding(.horizontal, 8)
                    .background(Color.white.opacity(0.16), in: RoundedRectangle(cornerRadius: 12))
            }
            .foregroundColor(.white)
            .multilineTextAlignment(.center)
            .fixedSize(horizontal: false, vertical: true)
            .frame(maxWidth: .infinity)
            .padding(.horizontal, 16)
            .padding(.vertical, isIPad ? 20 : 14)
            .background(
                LinearGradient(
                    colors: isYearlyProduct ? [.green.opacity(0.3), .blue.opacity(0.3)] : [.purple.opacity(0.3), .blue.opacity(0.3)],
                    startPoint: .topLeading,
                    endPoint: .bottomTrailing
                )
            )
            .overlay(
                RoundedRectangle(cornerRadius: 16)
                    .stroke(isYearlyProduct ? Color.green.opacity(0.6) : Color.purple.opacity(0.6), lineWidth: 1.2)
            )
            .cornerRadius(16)
            .shadow(color: (isYearlyProduct ? Color.green : Color.purple).opacity(0.28), radius: 10, x: 0, y: 4)
        }
        .buttonStyle(.plain)
        .disabled(storeManager.isLoading)
        .accessibilityIdentifier("premium.product.\(product.id)")
        .task(id: scenePhase) {
            hasEligibleWeekTrial = false
            guard scenePhase == .active,
                  let subscription = product.subscription,
                  let offer = subscription.introductoryOffer,
                  offer.paymentMode == .freeTrial,
                  offer.periodCount == 1,
                  (offer.period.unit == .week && offer.period.value == 1)
                    || (offer.period.unit == .day && offer.period.value == 7) else { return }
            let eligible = await subscription.isEligibleForIntroOffer
            guard !Task.isCancelled else { return }
            hasEligibleWeekTrial = eligible
        }
    }
    
    private var productTitle: String {
        localizationManager.localizedString(isYearlyProduct ? "Yearly Premium" : "Premium Monthly")
    }

    private var durationText: String {
        localizationManager.localizedString(isYearlyProduct ? "Duration: 1 year (auto-renewable)" : "Duration: 1 month (auto-renewable)")
    }
    
    private var isYearlyProduct: Bool {
        product.id.contains("Yearly") || product.id.contains("yearly")
    }
    
    private var savingsPercentage: Int {
        guard isYearlyProduct else { return 0 }
        guard let monthlyProduct = storeManager.monthlyProduct else { return 0 }
        let monthly12 = NSDecimalNumber(decimal: monthlyProduct.price).doubleValue * 12
        let yearly = NSDecimalNumber(decimal: product.price).doubleValue
        guard monthly12 > 0 else { return 0 }
        return Int((monthly12 - yearly) / monthly12 * 100)
    }
}

// MARK: - Info Row Component
struct InfoRow: View {
    let title: String
    let value: String
    let icon: String
    var valueColor: Color = .primary
    
    var body: some View {
        HStack {
            Image(systemName: icon)
                .foregroundColor(.blue)
                .frame(width: 24)
            
            Text(title)
                .foregroundColor(.secondary)
            
            Spacer()
            
            Text(value)
                .fontWeight(.medium)
                .foregroundColor(valueColor)
        }
    }
}

// MARK: - Premium Feature Row Component
struct PremiumFeatureRow: View {
    let title: String
    let description: String
    let icon: String
    var iconImageName: String? = nil
    let color: Color

    var body: some View {
        HStack(spacing: 12) {
            Group {
                if let name = iconImageName {
                    Image(name)
                        .resizable()
                        .scaledToFit()
                } else {
                    Image(systemName: icon)
                        .font(.title2)
                        .foregroundColor(color)
                }
            }
            .frame(width: 30, height: 30)
            
            VStack(alignment: .leading, spacing: 4) {
                Text(title)
                    .font(.subheadline)
                    .fontWeight(.medium)
                
                Text(description)
                    .font(.caption)
                    .foregroundColor(.secondary)
            }
            
            Spacer()
            
            Image(systemName: "checkmark.circle.fill")
                .foregroundColor(.green)
        }
    }
}

// MARK: - Subscription Cancellation Confirmation View
/// Принимает gameState и userProfile параметрами, чтобы не зависеть от environment в fullScreenCover (где он может отсутствовать).
struct SubscriptionCancellationView: View {
    @Environment(\.dismiss) private var dismiss
    @ObservedObject var gameState: GameState
    @ObservedObject var userProfile: UserProfile
    @ObservedObject private var localizationManager = LocalizationManager.shared
    
    var body: some View {
        NavigationView {
            ZStack {
                // Background gradient
                LinearGradient(
                    colors: [Color.blue.opacity(0.1), Color.purple.opacity(0.1)],
                    startPoint: .topLeading,
                    endPoint: .bottomTrailing
                )
                .ignoresSafeArea()
                
                ScrollView {
                    VStack(spacing: 30) {
                        // Header with sad emoji
                        VStack(spacing: 16) {
                            Image(systemName: "face.sad.fill")
                                .font(.system(size: 80))
                            
                            Text(localizationManager.localizedString("Нам очень жаль, что вы отменили премиум подписку"))
                                .font(.system(size: 24, weight: .bold))
                                .multilineTextAlignment(.center)
                                .foregroundColor(.primary)
                        }
                        .padding(.top, 40)
                        
                        // User's premium period results
                        VStack(spacing: 20) {
                            Text(localizationManager.localizedString("Ваши результаты за период премиум подписки:"))
                                .font(.system(size: 18, weight: .semibold))
                                .foregroundColor(.primary)
                            
                            VStack(spacing: 16) {
                                ResultCard(
                                    icon: "🏁",
                                    title: localizationManager.localizedString("Изучено флагов"),
                                    value: "\(userProfile.correctAnswers)",
                                    color: .blue
                                )
                                
                                ResultCard(icon: "", systemImageName: "target", title: localizationManager.localizedString("Лучший результат"), value: "\(userProfile.bestScore) \(localizationManager.localizedString("очков"))", color: .orange)
                                ResultCard(icon: "", systemImageName: "flame.fill", iconImageName: "StatDayStreak", title: localizationManager.localizedString("Текущая серия"), value: "\(userProfile.streak) \(localizationManager.localizedString("дней"))", color: .red)
                                ResultCard(icon: "", systemImageName: "checkmark.circle.fill", title: localizationManager.localizedString("Точность"), value: String(format: "%.1f%%", min(100.0, max(0.0, userProfile.accuracy))), color: .green)
                            }
                        }
                        .padding()
                        .background(Color(UIColor.secondarySystemGroupedBackground))
                        .cornerRadius(20)
                        .padding(.horizontal, 20)
                        
                        // Encouragement message
                        VStack(spacing: 12) {
                            Text(String(format: localizationManager.localizedString("Теперь вы можете без единой ошибки отвечать на все наши вопросы с точностью в %d%%"), Int(min(100, max(0, userProfile.accuracy)))))
                                .font(.system(size: 16, weight: .medium))
                                .multilineTextAlignment(.center)
                                .foregroundColor(.secondary)
                                .padding(.horizontal, 20)
                            
                            Text(localizationManager.localizedString("Мы будем рады, если вы захотите снова вернуться к нам!"))
                                .font(.system(size: 16, weight: .medium))
                                .multilineTextAlignment(.center)
                                .foregroundColor(.secondary)
                                .padding(.horizontal, 20)
                        }
                        
                        Spacer()
                        
                        // Continue button — сброс подписки после dismiss
                        Button(action: {
                            Task { await gameState.syncPremiumStatus() }
                            dismiss()
                        }) {
                            Text(localizationManager.localizedString("Продолжить"))
                                .font(.system(size: 18, weight: .bold))
                                .foregroundColor(.white)
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 16)
                                .background(
                                    LinearGradient(colors: [.blue, .purple], startPoint: .leading, endPoint: .trailing)
                                )
                                .cornerRadius(14)
                        }
                        .padding(.horizontal, 20)
                        .padding(.bottom, 30)
                    }
                }
            }
            .navigationTitle("")
            .navigationBarTitleDisplayMode(.inline)
            .navigationBarHidden(true)
        }
    }
}

// MARK: - Result Card Component
struct ResultCard: View {
    let icon: String
    var systemImageName: String? = nil
    var iconImageName: String? = nil
    let title: String
    let value: String
    let color: Color

    var body: some View {
        HStack(spacing: 16) {
            Group {
                if let assetName = iconImageName {
                    Image(assetName)
                        .renderingMode(.template)
                        .resizable()
                        .scaledToFit()
                        .frame(width: 28, height: 28)
                        .foregroundColor(color)
                } else if let name = systemImageName {
                    Image(systemName: name)
                        .font(.system(size: 28))
                        .foregroundColor(color)
                } else {
                    Text(icon)
                        .font(.system(size: 32))
                }
            }
            
            VStack(alignment: .leading, spacing: 4) {
                Text(title)
                    .font(.system(size: 14, weight: .medium))
                    .foregroundColor(.secondary)
                
                Text(value)
                    .font(.system(size: 20, weight: .bold))
                    .foregroundColor(color)
            }
            
            Spacer()
        }
        .padding()
        .background(color.opacity(0.1))
        .cornerRadius(12)
    }
}

#if DEBUG
// MARK: - Mock Premium Product Button for Development (only in DEBUG)
struct MockPremiumProductButton: View {
    let mockProduct: MockProduct
    let storeManager: StoreManager
    let gameState: GameState
    let onPurchaseComplete: () -> Void

    private var mockSavingsPercentage: Int? {
        guard mockProduct.id.contains("Yearly"),
              let monthly = storeManager.monthlyMockProduct else { return nil }
        let monthly12 = NSDecimalNumber(decimal: monthly.price).doubleValue * 12
        let yearly = NSDecimalNumber(decimal: mockProduct.price).doubleValue
        guard monthly12 > 0 else { return nil }
        return Int((monthly12 - yearly) / monthly12 * 100)
    }

    var body: some View {
        Button {
            // Симулируем покупку в режиме разработки
            Task {
                // Добавляем небольшую задержку для реалистичности
                try? await Task.sleep(nanoseconds: 1_000_000_000) // 1 секунда
                
                // Симулируем успешную покупку через StoreManager
                storeManager.simulateMockPurchase(productID: mockProduct.id)
                GameState.userDidCancelSubscription = false
                await gameState.syncPremiumStatus()
                
                print("🔧 Mock purchase successful: \(mockProduct.id)")
                onPurchaseComplete()
            }
        } label: {
            VStack(spacing: 4) {
                HStack {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(mockProduct.displayName + " (Dev)")
                            .font(.system(size: 16, weight: .semibold))
                            .foregroundColor(.white)
                        
                        Text("Development Mode")
                            .font(.system(size: 12))
                            .foregroundColor(.white.opacity(0.8))
                    }
                    
                    Spacer()
                    
                    Text(mockProduct.displayPrice)
                        .font(.system(size: 18, weight: .bold))
                        .foregroundColor(.white)
                }
                
                if mockProduct.id.contains("Yearly"), let pct = mockSavingsPercentage {
                    HStack {
                        Text("Save \(pct)%")
                            .font(.system(size: 12, weight: .medium))
                            .foregroundColor(.green)
                            .padding(.horizontal, 8)
                            .padding(.vertical, 2)
                            .background(Color.green.opacity(0.2))
                            .cornerRadius(4)
                        Spacer()
                    }
                }
            }
        }
        .padding()
        .background(
            LinearGradient(
                colors: mockProduct.id.contains("Yearly")
                    ? [Color.green.opacity(0.3), Color.blue.opacity(0.3)]
                    : [Color.purple.opacity(0.3), Color.blue.opacity(0.3)],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
        )
        .cornerRadius(12)
        .padding(.horizontal, 20)
    }
}
#endif
