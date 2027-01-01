import Foundation
import Combine

// MARK: - F-Bucks Transaction Model
struct FBucksTransaction: Identifiable, Codable {
    let id: String
    let amount: Int
    let reason: FBucksReason
    let date: Date
    var itemID: String? = nil
    
    enum FBucksReason: String, Codable {
        case premiumWeekly = "premium_weekly"
        case lifecycleReward = "lifecycle_reward"
        case perfectGame = "perfect_game" // Идеальный результат игры
        case streak10 = "streak_10" // 10 дней подряд
        case streak20 = "streak_20" // 20 дней подряд
        case streak50 = "streak_50" // 50 дней подряд
        case streak100 = "streak_100" // 100 дней подряд
        case purchase = "purchase" // Покупка (отрицательное значение)
        case dailyGift = "daily_gift" // Подарок за ежедневные квесты
        case leagueReward = "league_reward" // Награда за повышение в лиге
        case registrationBonus = "registration_bonus" // Бонус за регистрацию
        case birthday = "birthday" // Поздравление с днём рождения (+10 F-bucks)
        case birthdayGiftFromFriend = "birthday_gift_from_friend" // Подарок от друга на ДР
        case dailyFBucksClaim = "daily_fbucks_claim" // Ежедневный бонус на экране F-Bucks (+1)
        case streakRestore = "streak_restore" // Восстановление серии за F-Bucks

        nonisolated var localizedDescription: String {
            return MainActor.assumeIsolated {
                let L = LocalizationManager.shared
                switch self {
                case .premiumWeekly: return L.localizedString("premium.weekly.history")
                case .lifecycleReward: return L.localizedString("lifecycle.bonus.title")
                case .perfectGame: return L.localizedString("Идеальный результат игры")
                case .streak10: return L.localizedString("Серия 10 дней")
                case .streak20: return L.localizedString("Серия 20 дней")
                case .streak50: return L.localizedString("Серия 50 дней")
                case .streak100: return L.localizedString("Серия 100 дней")
                case .purchase: return L.localizedString("Покупка")
                case .dailyGift: return L.localizedString("Подарок за квесты")
                case .leagueReward: return L.localizedString("Награда за лигу")
                case .registrationBonus: return L.localizedString("Бонус за регистрацию")
                case .birthday: return L.localizedString("День рождения")
                case .birthdayGiftFromFriend: return L.localizedString("Подарок на ДР от друга")
                case .dailyFBucksClaim: return L.localizedString("fbucks.tx.daily_bonus")
                case .streakRestore: return L.localizedString("fbucks.tx.streak_restore")
                }
            }
        }
    }
}
import SwiftUI
#if os(iOS)
import UIKit
#elseif os(macOS)
import AppKit
#endif

// MARK: - Color Codable Extension
extension Color: @retroactive Codable {
    public init(from decoder: Decoder) throws {
        let container = try decoder.singleValueContainer()
        let hexString = try container.decode(String.self)
        
        let hex = hexString.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        var int: UInt64 = 0
        Scanner(string: hex).scanHexInt64(&int)
        let a, r, g, b: UInt64
        switch hex.count {
        case 3: // RGB (12-bit)
            (a, r, g, b) = (255, (int >> 8) * 17, (int >> 4 & 0xF) * 17, (int & 0xF) * 17)
        case 6: // RGB (24-bit)
            (a, r, g, b) = (255, int >> 16, int >> 8 & 0xFF, int & 0xFF)
        case 8: // ARGB (32-bit)
            (a, r, g, b) = (int >> 24, int >> 16 & 0xFF, int >> 8 & 0xFF, int & 0xFF)
        default:
            (a, r, g, b) = (1, 1, 1, 0)
        }

        self.init(
            .sRGB,
            red: Double(r) / 255,
            green: Double(g) / 255,
            blue:  Double(b) / 255,
            opacity: Double(a) / 255
        )
    }

    public func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        #if os(iOS)
        let components = UIColor(self).cgColor.components ?? [0, 0, 0, 0]
        #else
        let components = NSColor(self).cgColor.components ?? [0, 0, 0, 0]
        #endif
        let r = Float(components[0])
        let g = Float(components[1])
        let b = Float(components[2])
        let a = Float(components[3])
        
        let hexString = String(format: "%02lX%02lX%02lX%02lX",
                              lroundf(r * 255),
                              lroundf(g * 255),
                              lroundf(b * 255),
                              lroundf(a * 255))
        try container.encode(hexString)
    }
}

// MARK: - User Profile Model
@MainActor
class UserProfile: ObservableObject {
    // Network identity is stable. A public label belongs only to its account.
    var publicName: String {
        UserDefaults.standard.string(forKey: "profile.displayName." + username) ?? username
    }

    func rememberPublicName(_ label: String?, owner: String) {
        guard username == owner, let label, !label.isEmpty, publicName != label else { return }
        objectWillChange.send()
        UserDefaults.standard.set(label, forKey: "profile.displayName." + owner)
    }

    @Published var username: String = "Player" { didSet {
        if oldValue.precomposedStringWithCanonicalMapping.lowercased() != username.precomposedStringWithCanonicalMapping.lowercased() { levelJourney = nil }
        saveIfReady()
    } }
    @Published var avatar: String = "person.circle.fill" { didSet { saveIfReady() } }
    @Published var customAvatarImageData: Data? = nil { didSet { saveIfReady() } }
    /// Код страны для отображения флага в профиле и у друзей (например "RU", "US")
    @Published var selectedCountryCode: String? = nil { didSet { saveIfReady() } }
    @Published var level: Int = 1 { didSet {
        if level < oldValue { levelJourney = nil }
        saveIfReady()
    } }
    @Published var xp: Int = 0 { didSet {
        if xp == 0 && level == 1 { levelJourney = nil }
        saveIfReady()
    } }
    @Published var streak: Int = 0 { didSet { saveIfReady() } }
    @Published var lastGameDate: Date? = nil { didSet { saveIfReady() } }
    @Published var joinDate: Date = Date() { didSet { saveIfReady() } }
    @Published var currentLeague: League = .bronze { didSet { saveIfReady() } }
    @Published var leaguePosition: Int = 1 { didSet { saveIfReady() } }
    @Published var totalGamesPlayed: Int = 0 { didSet { saveIfReady() } }
    @Published var correctAnswers: Int = 0 { didSet { saveIfReady() } }
    /// Общее количество данных ответов (вопросов) за все игры — нужно для корректного расчёта точности
    @Published var totalAnswers: Int = 0 { didSet { saveIfReady() } }
    /// Место в мире по XP с сервера (БД); если nil — в UI используется оценка MotivationalRanking.
    @Published var serverWorldRank: Int? = nil { didSet { saveIfReady() } }
    @Published var bestScore: Int = 0 { didSet { saveIfReady() } }
    @Published var achievements: [Achievement] = []
    @Published var friends: [Friend] = []
    @Published var monthlyQuests: [MonthlyQuest] = []
    @Published var recentMonthlyQuestRewards: [MonthlyQuestCompletionReward] = []
    /// После пропуска дня: прежняя длина серии — предложить восстановить за F-Bucks или игру.
    @Published var streakRecoveryLostChain: Int? = nil { didSet { saveIfReady() } }
    @Published var streakRecoveryAwaitingPlay: Bool = false { didSet { saveIfReady() } }
    /// F-Bucks (Flags Bucks) — начисляются за идеальный результат игры (10/10 или 15/15) и за серии дней
    @Published var ownedAvatarItems: Set<String> = [] { didSet { saveIfReady() } }
    private(set) var premiumWeeklyRewards: PremiumWeeklyRewards.State?
    @Published var fBucks: Int = 0 { didSet { saveIfReady() } }
    /// История начислений F-bucks (для страницы статистики)
    @Published var fBucksHistory: [FBucksTransaction] = [] { didSet { saveIfReady() } }
    /// Исходящие вызовы на дуэль (я создал)
    @Published var outgoingDuelChallenges: [DuelChallenge] = [] { didSet { saveDuelChallenges() } }
    /// Входящие вызовы на дуэль (мне бросили; заполняется с push/сервера)
    /// Reconcile the authoritative active inbox while keeping played duels in history.
    func reconcileIncomingDuelInvites(_ fresh: [DuelChallenge]) {
        let activeIDs = Set(fresh.map(\.id))
        for old in incomingDuelChallenges where !activeIDs.contains(old.id) {
            DuelInviteSuppression.markAccepted(old.id)
        }
        var merged = incomingDuelChallenges
        for duel in fresh {
            if let index = merged.firstIndex(where: { $0.id == duel.id }) {
                let old = merged[index]
                // A request started before submit must not resurrect a locally played duel.
                if old.opponentScore != nil || old.status == .completed || old.status == .opponentCompleted {
                    DuelInviteSuppression.markAccepted(old.id)
                    continue
                }
                merged[index] = duel
            } else { merged.append(duel) }
            if duel.opponentScore != nil || duel.status == .completed || duel.status == .opponentCompleted {
                DuelInviteSuppression.markAccepted(duel.id)
            }
        }
        incomingDuelChallenges = merged
    }

    @Published var incomingDuelChallenges: [DuelChallenge] = [] { didSet { saveDuelChallenges() } }
    /// День рождения (опционально); используется для поздравления +10 F-bucks раз в год
    @Published var birthday: Date? = nil { didSet { saveIfReady() } }
    /// Год, в котором уже начислен бонус за ДР (чтобы не давать повторно при смене даты)
    @Published var birthdayBonusClaimedYear: Int? = nil { didSet { saveIfReady() } }
    /// Флаг «бонус за ДР только что начислен в этом сеансе» — для текста баннера
    @Published var birthdayBonusJustAwarded: Bool = false

    // Computed properties
    /// Точность: доля правильных ответов от всех данных ответов (вопросов)
    var accuracy: Double {
        guard totalAnswers > 0 else { return 0 }
        return min(100, max(0, Double(correctAnswers) / Double(totalAnswers) * 100))
    }
    
    private var levelJourney: LevelProgression.State?
    private var currentLevelJourney: LevelProgression.State {
        if let state = levelJourney, state.level >= level { return state.advanced(to: xp) }
        return .migrate(level: level, totalXP: xp)
    }
    var xpToNextLevel: Int { currentLevelJourney.remaining }
    var levelProgress: Double { currentLevelJourney.fraction }

    // Singleton instance
    static let shared = UserProfile()
    
    // Хранилище и флаг инициализации
    private let storageKey = "user.profile.v1"
    private let duelChallengesStorageKey = "user.duelChallenges.v1"
    /// Резервное хранение F-Bucks, чтобы не терять при миграции/падении декода основного профиля
    private static let fBucksBackupKey = "user.profile.fBucks.backup.v1"
    private static let fBucksHistoryBackupKey = "user.profile.fBucksHistory.backup.v1"
    private var isLoadedFromStorage = false
    
    private var duelInviteObserver: AnyCancellable?

    private init() {
        duelInviteObserver = NotificationCenter.default.publisher(for: DuelInviteSuppression.didChange)
            .receive(on: RunLoop.main)
            .sink { [weak self] _ in self?.objectWillChange.send() }
        loadFromStorage()
        loadDuelChallenges()
        ensureMonthlyQuestsForCurrentMonth()
        ensureDefaultUsernameIfNeeded()
        ensureDefaultCountryIfNeeded()
    }
    
    private struct DuelChallengesPayload: Codable {
        let outgoing: [DuelChallenge]
        let incoming: [DuelChallenge]
    }
    
    private func saveDuelChallenges() {
        let payload = DuelChallengesPayload(outgoing: outgoingDuelChallenges, incoming: incomingDuelChallenges)
        if let data = try? JSONEncoder().encode(payload) {
            UserDefaults.standard.set(data, forKey: duelChallengesStorageKey)
        }
    }
    
    private func loadDuelChallenges() {
        guard let data = UserDefaults.standard.data(forKey: duelChallengesStorageKey),
              let p = try? JSONDecoder().decode(DuelChallengesPayload.self, from: data) else { return }
        outgoingDuelChallenges = p.outgoing
        incomingDuelChallenges = p.incoming
    }
    
    /// Множитель XP (2 или 3) и время окончания буста — хранятся в UserDefaults
    private static let xpBoostMultiplierKey = "user.xpBoostMultiplier"
    private static let xpBoostEndTimeKey = "user.xpBoostEndTime"

    var isXPBoostActive: Bool {
        let end = UserDefaults.standard.object(forKey: Self.xpBoostEndTimeKey) as? Date
        return end.map { $0 > Date() } ?? false
    }

    var xpBoostMultiplier: Int {
        guard isXPBoostActive else { return 1 }
        let m = UserDefaults.standard.integer(forKey: Self.xpBoostMultiplierKey)
        return (m == 2 || m == 3) ? m : 1
    }

    /// Оставшееся время буста в секундах (nil, если буст не активен)
    var xpBoostRemainingSeconds: Int? {
        guard let end = UserDefaults.standard.object(forKey: Self.xpBoostEndTimeKey) as? Date else { return nil }
        let remaining = end.timeIntervalSince(Date())
        return remaining > 0 ? Int(remaining) : nil
    }

    /// Включить буст XP: стек/апгрейд. Triple поверх triple — добавляем время после текущего конца. Double + triple — оставшееся время становится triple, потом + новое время.
    func activateXPBoost(multiplier: Int, durationMinutes: Int) {
        let m = min(3, max(2, multiplier))
        let now = Date()
        let durationSec = TimeInterval(durationMinutes * 60)
        let defaults = UserDefaults.standard
        guard let currentEnd = defaults.object(forKey: Self.xpBoostEndTimeKey) as? Date, currentEnd > now else {
            defaults.set(m, forKey: Self.xpBoostMultiplierKey)
            defaults.set(now.addingTimeInterval(durationSec), forKey: Self.xpBoostEndTimeKey)
            objectWillChange.send()
            return
        }
        let currentM = defaults.integer(forKey: Self.xpBoostMultiplierKey)
        let effectiveM = (currentM == 2 || currentM == 3) ? currentM : 2
        if m >= effectiveM {
            let newEnd = currentEnd.addingTimeInterval(durationSec)
            defaults.set(m, forKey: Self.xpBoostMultiplierKey)
            defaults.set(newEnd, forKey: Self.xpBoostEndTimeKey)
        } else {
            let newEnd = currentEnd.addingTimeInterval(durationSec)
            defaults.set(newEnd, forKey: Self.xpBoostEndTimeKey)
        }
        objectWillChange.send()
    }

    func addXP(_ points: Int) {
        guard points > 0 else { return }
        levelJourney = currentLevelJourney
        xp += points
        addXPForDay(points) // Отслеживаем XP по дням для месячных квестов
        checkLevelUp()
        evaluateAchievementsAndUnlock()
    }
    
    /// Начислить F-Bucks с записью в историю (amount может быть отрицательным для покупок)
    func addFBucks(_ amount: Int, reason: FBucksTransaction.FBucksReason, itemID: String? = nil) {
        guard amount != 0 else { return }
        if amount > 0 && !UserDefaults.standard.bool(forKey: "education.fbucks.seen") {
            UserDefaults.standard.set(true, forKey: "education.fbucks.pending")
        }
        fBucks = max(0, fBucks + amount) // Не даём уйти в минус
        let transaction = FBucksTransaction(
            id: UUID().uuidString,
            amount: amount,
            reason: reason,
            date: Date(),
            itemID: itemID
        )
        fBucksHistory.append(transaction)
        // Ограничиваем историю последними 100 записями
        if fBucksHistory.count > 100 {
            fBucksHistory.removeFirst(fBucksHistory.count - 100)
        }
    }
    
    /// Save the balance and permanent reward receipts together, never via separate didSet writes.
    /// Receipts are part of the same Keychain/iCloud profile as the wallet and survive history pruning.
    func reconcilePremiumWeeklyRewards(coverage: [PremiumWeeklyRewards.Coverage], hasActivePremium: Bool, now: Date = Date()) {
        guard isLoadedFromStorage else { return }
        var state = premiumWeeklyRewards
        if state == nil, hasActivePremium {
            state = PremiumWeeklyRewards.State(enrolledAt: now)
        }
        guard var updated = state else { return }
        let due = PremiumWeeklyRewards.dueWeeks(state: updated, coverage: coverage, now: now)
        guard premiumWeeklyRewards == nil || !due.isEmpty else { return }
        isLoadedFromStorage = false
        for index in due {
            updated.creditedWeeks.insert(index)
            fBucks += PremiumWeeklyRewards.amount
            fBucksHistory.append(FBucksTransaction(
                id: "premium-weekly-\(Int(updated.enrolledAt.timeIntervalSince1970))-\(index)",
                amount: PremiumWeeklyRewards.amount,
                reason: .premiumWeekly,
                date: updated.enrolledAt.addingTimeInterval(Double(index + 1) * PremiumWeeklyRewards.week)
            ))
        }
        if fBucksHistory.count > 100 { fBucksHistory.removeFirst(fBucksHistory.count - 100) }
        premiumWeeklyRewards = updated
        isLoadedFromStorage = true
        saveToStorage()
        objectWillChange.send()
    }

    /// Начислить F-Bucks (за идеальный результат игры 10/10 или 15/15) — для обратной совместимости
    func addFBucks(_ amount: Int) {
        addFBucks(amount, reason: .perfectGame)
    }
    
    /// Проверяет, совпадает ли сегодня с днём рождения (только месяц и день).
    func isTodayBirthday(_ date: Date) -> Bool {
        let cal = Calendar.current
        return cal.component(.month, from: date) == cal.component(.month, from: Date())
            && cal.component(.day, from: date) == cal.component(.day, from: Date())
    }

    /// Начислить бонус за ДР (+10 F-bucks) не более одного раза в год; при смене даты повторно не начисляем.
    func checkAndAwardBirthdayBonusIfNeeded() {
        guard let bday = birthday else { return }
        let year = Calendar.current.component(.year, from: Date())
        if birthdayBonusClaimedYear == year { return }
        if !isTodayBirthday(bday) { return }
        addFBucks(10, reason: .birthday)
        birthdayBonusClaimedYear = year
        birthdayBonusJustAwarded = true
    }

    /// Друзья, у которых сегодня день рождения (по месяцу и дню).
    var friendsWithBirthdayToday: [Friend] {
        let today = Date()
        let cal = Calendar.current
        let month = cal.component(.month, from: today)
        let day = cal.component(.day, from: today)
        return friends.filter { friend in
            guard let b = friend.birthday else { return false }
            return cal.component(.month, from: b) == month && cal.component(.day, from: b) == day
        }
    }

    private static let fbucksDailyClaimDayKey = "user.fbucks.dailyClaimDay"
    private static let firstGameDailyFBucksDayKey = "user.fbucks.firstGameDailyDay"

    /// Можно ли забрать ежедневный +1 F-Bucks на экране валюты (раз в календарный день).
    func canClaimDailyFBucksBonus() -> Bool {
        let today = dateStringFromDate(Date())
        return UserDefaults.standard.string(forKey: Self.fbucksDailyClaimDayKey) != today
    }

    /// Забрать ежедневный бонус (+1). Идемпотентно по дню.
    func claimDailyFBucksBonus() {
        guard canClaimDailyFBucksBonus() else { return }
        UserDefaults.standard.set(dateStringFromDate(Date()), forKey: Self.fbucksDailyClaimDayKey)
        addFBucks(1, reason: .dailyFBucksClaim)
    }

    /// Бонус за первую игру дня: +1, а если первая игра дня идеальная — +2.
    /// Возвращает `true`, если бонус начислен в этом вызове.
    func claimFirstGameDailyFBucksBonus(isPerfectGame: Bool) -> Bool {
        let today = dateStringFromDate(Date())
        if UserDefaults.standard.string(forKey: Self.firstGameDailyFBucksDayKey) == today {
            return false
        }
        UserDefaults.standard.set(today, forKey: Self.firstGameDailyFBucksDayKey)
        addFBucks(isPerfectGame ? 2 : 1, reason: .dailyGift)
        return true
    }

    /// Проверка и начисление F-bucks за серии дней (10, 20, 50, 100)
    func checkAndAwardStreakFBucks() {
        let milestones: [(days: Int, reward: Int, reason: FBucksTransaction.FBucksReason)] = [
            (10, 1, .streak10),
            (20, 2, .streak20),
            (50, 5, .streak50),
            (100, 10, .streak100)
        ]
        
        for milestone in milestones {
            // Проверяем, была ли уже награда за эту веху в истории
            let alreadyAwarded = fBucksHistory.contains { transaction in
                transaction.reason == milestone.reason
            }
            
            if !alreadyAwarded && streak >= milestone.days {
                addFBucks(milestone.reward, reason: milestone.reason)
            }
        }
    }
    
    // Freeze days protect continuity but never count as played days or earn XP.
    static let freezePrice = 10
    static let freezeCapacity = 3
    @Published var streakFreezes: Int = 0
    @Published var frozenDates: Set<String> = []
    var freezeCheckedThrough: Date?
    var lifecycleRewardReceipts: Set<String> = []
    var lifecycleCompletionReceipts: Set<String> = []
    private var applyingLifecycleReceipt = false
    var freezeGiftReceipts: Set<String> = []
    var pendingFreezeGiftID: String?
    var pendingFreezeGiftRecipient: String?

    /// Repair a stale counter from recorded activity without charging freezes or inventing days.
    /// Keep a larger legacy series: older profiles may have only partial daily history.
    private func reconcileRecordedStreak(now: Date = Date()) {
        let recorded = StreakFreezePlan.continuousPlayedDays(through: now,
            calendar: Calendar.current, isPlayed: hasPlayedOnDate, isFrozen: isFrozen)
        if recorded > streak { streak = recorded }
    }

    func reconcileStreakFreezes(now: Date = Date()) {
        reconcileRecordedStreak(now: now)
        defer { reconcileRecordedStreak(now: now) }
        let calendar = Calendar.current
        let today = calendar.startOfDay(for: now)
        guard let last = lastGameDate else { freezeCheckedThrough = today; return }
        let start = calendar.startOfDay(for: max(last, freezeCheckedThrough ?? last))
        guard let day = calendar.date(byAdding: .day, value: 1, to: start), day < today else { return }
        let plan = StreakFreezePlan.evaluate(from: day, until: today, stock: streakFreezes,
            active: streak > 0, calendar: calendar, isPlayed: hasPlayedOnDate, isFrozen: isFrozen)
        let lost = streak
        streakFreezes = plan.remaining
        frozenDates.formUnion(plan.protectedDays.map(dateStringFromDate))
        freezeCheckedThrough = plan.checkedThrough ?? freezeCheckedThrough
        if plan.broken {
            streak = 0
            if lost > 0 { streakRecoveryLostChain = lost; streakRecoveryAwaitingPlay = false }
        }
        saveToStorage()
    }

    func isFrozen(_ date: Date) -> Bool { frozenDates.contains(dateStringFromDate(date)) }

    @discardableResult
    func buyStreakFreeze() -> Bool {
        reconcileStreakFreezes()
        guard pendingFreezeGiftID == nil, streakFreezes < Self.freezeCapacity, fBucks >= Self.freezePrice else { return false }
        streakFreezes += 1
        addFBucks(-Self.freezePrice, reason: .purchase)
        saveToStorage()
        return true
    }

    static let streakRepairFreezeCost = 3

    /// Recorded activity is authoritative, even if an account was created later.
    var firstRecordedGameDate: Date? {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.calendar = Calendar(identifier: .gregorian)
        formatter.dateFormat = "yyyy-MM-dd"
        let recorded = playedDates.min().flatMap { formatter.date(from: $0) }
        return [recorded, lastGameDate].compactMap { $0 }.min()
    }

    func missedStreakDays(now: Date = Date()) -> [Date] {
        guard let first = firstRecordedGameDate else { return [] }
        let calendar = Calendar.current
        let today = calendar.startOfDay(for: now)
        var day = calendar.startOfDay(for: first)
        var missing: [Date] = []
        while let next = calendar.date(byAdding: .day, value: 1, to: day), next < today {
            day = next
            if !hasPlayedOnDate(day) && !isFrozen(day) { missing.append(day) }
        }
        return missing
    }

    /// Any recorded-history gap can be repaired, with no 3/7/19-day cutoff.
    func canRepairWithFreeze(on date: Date, now: Date = Date()) -> Bool {
        let calendar = Calendar.current
        let day = calendar.startOfDay(for: date)
        guard let first = firstRecordedGameDate else { return false }
        return day < calendar.startOfDay(for: now)
            && day > calendar.startOfDay(for: first)
            && !hasPlayedOnDate(day) && !isFrozen(day)
    }

    private func finishStreakRepair(now: Date) {
        let restored = StreakFreezePlan.continuousPlayedDays(through: now,
            calendar: Calendar.current, isPlayed: hasPlayedOnDate, isFrozen: isFrozen)
        let reconnectsSeries = restored > streak
        let allGapsRepaired = missedStreakDays(now: now).isEmpty
        // Older profiles may retain a series length but only part of its daily history.
        let legacyRestored = allGapsRepaired ? (streakRecoveryLostChain ?? 0) + streak : 0
        streak = max(streak, restored, legacyRestored)
        if reconnectsSeries || allGapsRepaired {
            streakRecoveryLostChain = nil
            streakRecoveryAwaitingPlay = false
        }
        // Explicit repair must not trigger extra automatic charges for historical gaps.
        let today = Calendar.current.startOfDay(for: now)
        freezeCheckedThrough = Calendar.current.date(byAdding: .day, value: -1, to: today)
        saveToStorage()
    }

    @discardableResult
    func repairWithFreeze(on date: Date, now: Date = Date()) -> Bool {
        guard pendingFreezeGiftID == nil, streakFreezes > 0,
              canRepairWithFreeze(on: date, now: now) else { return false }
        streakFreezes -= 1
        frozenDates.insert(dateStringFromDate(date))
        finishStreakRepair(now: now)
        return true
    }

    /// Flat price covers all past gaps; frozen dates never add games or XP.
    @discardableResult
    func repairStreakWithFreezes(now: Date = Date()) -> Bool {
        guard pendingFreezeGiftID == nil, streakFreezes >= Self.streakRepairFreezeCost else { return false }
        let missing = missedStreakDays(now: now)
        guard !missing.isEmpty else { return false }
        streakFreezes -= Self.streakRepairFreezeCost
        frozenDates.formUnion(missing.map(dateStringFromDate))
        finishStreakRepair(now: now)
        return true
    }

    /// Server completions can arrive days later. Record their actual day, once.
    @discardableResult
    func recordCompletedGameDay(on date: Date, now: Date = Date()) -> Bool {
        guard date <= now else { return false }
        let key = dateStringFromDate(date)
        reconcileRecordedStreak(now: now)
        guard !playedDates.contains(key) else { return false }
        if Calendar.current.isDate(date, inSameDayAs: now) {
            updateStreak(now: now)
            return true
        }
        playedDates.insert(key)
        if lastGameDate == nil || date > lastGameDate! { lastGameDate = date }
        let restored = StreakFreezePlan.continuousPlayedDays(through: now,
            calendar: Calendar.current, isPlayed: hasPlayedOnDate, isFrozen: isFrozen)
        streak = max(streak, restored)
        saveIfReady()
        return true
    }

    // MARK: - Streak Management
    func updateStreak(now: Date = Date()) {
        defer { reconcileRecordedStreak(now: now) }
        reconcileStreakFreezes(now: now)
        let today = Calendar.current.startOfDay(for: now)
        
        // The daily ledger may be newer than the cached last-game timestamp.
        // Replaying on a recorded day must never add another day to the series.
        if hasPlayedOnDate(today) {
            lastGameDate = today
            addPlayedDate(today)
            return
        }

        // Если это первая игра
        if lastGameDate == nil {
            streak = 1
            lastGameDate = today
            addPlayedDate(today)
            return
        }
        
        let lastGameDay = Calendar.current.startOfDay(for: lastGameDate!)
        
        // Проверяем, играли ли вчера
        let yesterday = Calendar.current.date(byAdding: .day, value: -1, to: today)!
        
        if Calendar.current.isDate(lastGameDay, inSameDayAs: yesterday) || (isFrozen(yesterday) && streak > 0) {
            // Играли вчера - увеличиваем streak
            streak += 1
        } else {
            // Не играли вчера — сброс; даём шанс восстановить серию (F-Bucks или ещё одна партия).
            let lost = streak
            if lost >= 2 {
                streakRecoveryLostChain = lost
                streakRecoveryAwaitingPlay = false
            }
            streak = 1
        }

        lastGameDate = today
        addPlayedDate(today)
    }

    /// Стоимость восстановления серии в F-Bucks (мягкая шкала).
    func streakRecoveryFBucksCost() -> Int? {
        guard let lost = streakRecoveryLostChain, lost >= 2 else { return nil }
        return min(120, max(8, lost * 3))
    }

    func dismissStreakRecoveryOffer() {
        streakRecoveryLostChain = nil
        streakRecoveryAwaitingPlay = false
        saveToStorage()
    }

    func chooseStreakRecoveryPlayPath() {
        guard streakRecoveryLostChain != nil else { return }
        streakRecoveryAwaitingPlay = true
    }

    @discardableResult
    func restoreStreakWithFBucks() -> Bool {
        guard let lost = streakRecoveryLostChain, lost >= 2, let cost = streakRecoveryFBucksCost() else { return false }
        guard fBucks >= cost else { return false }
        addFBucks(-cost, reason: .streakRestore)
        streak = max(streak, lost)
        streakRecoveryLostChain = nil
        streakRecoveryAwaitingPlay = false
        ensureMonthlyQuestsForCurrentMonth()
        syncStreakMonthlyQuestWithProfile()
        saveMonthlyQuestProgressSnapshot()
        saveToStorage()
        return true
    }

    /// После завершённой партии, если выбрали восстановление «сыграть бесплатно».
    func applyPendingStreakRecoveryAfterGameIfNeeded() {
        guard streakRecoveryAwaitingPlay, let lost = streakRecoveryLostChain, lost >= 2 else { return }
        streakRecoveryAwaitingPlay = false
        streakRecoveryLostChain = nil
        streak = max(streak, lost)
        ensureMonthlyQuestsForCurrentMonth()
        syncStreakMonthlyQuestWithProfile()
        saveMonthlyQuestProgressSnapshot()
        saveToStorage()
    }
    
    // MARK: - Game Days Tracking
    @Published var playedDates: Set<String> = []
    @Published var dailyXP: [String: Int] = [:] // Отслеживание XP по дням для месячных квестов
    
    private func addPlayedDate(_ date: Date) {
        let dateString = dateStringFromDate(date)
        playedDates.insert(dateString)
        saveIfReady()
    }
    
    func hasPlayedOnDate(_ date: Date) -> Bool {
        let dateString = dateStringFromDate(date)
        return playedDates.contains(dateString) || lastGameDate.map { Calendar.current.isDate($0, inSameDayAs: date) } == true
    }
    
    var hasPlayedToday: Bool {
        hasPlayedOnDate(Date())
    }
    
    private func dateStringFromDate(_ date: Date) -> String {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = .current
        let parts = calendar.dateComponents([.year, .month, .day], from: date)
        return String(format: "%04d-%02d-%02d", parts.year!, parts.month!, parts.day!)
    }
    
    // MARK: - Daily XP Tracking
    func addXPForDay(_ xp: Int, date: Date = Date()) {
        let dateString = dateStringFromDate(date)
        dailyXP[dateString, default: 0] += xp
        saveIfReady()
    }
    
    func getDaysWithXPInCurrentMonth() -> Int {
        let calendar = Calendar.current
        let now = Date()
        let startOfMonth = calendar.dateInterval(of: .month, for: now)?.start ?? now
        let endOfMonth = calendar.dateInterval(of: .month, for: now)?.end ?? now
        
        var daysCount = 0
        var currentDate = startOfMonth
        
        while currentDate <= endOfMonth && currentDate <= now {
            let dateString = dateStringFromDate(currentDate)
            if let xpForDay = dailyXP[dateString], xpForDay > 0 {
                daysCount += 1
            }
            currentDate = calendar.date(byAdding: .day, value: 1, to: currentDate) ?? endOfMonth
        }
        
        return daysCount
    }
    
    func getTotalXPInCurrentMonth() -> Int {
        let calendar = Calendar.current
        let now = Date()
        let startOfMonth = calendar.dateInterval(of: .month, for: now)?.start ?? now
        let endOfMonth = calendar.dateInterval(of: .month, for: now)?.end ?? now
        
        var totalXP = 0
        var currentDate = startOfMonth
        
        while currentDate <= endOfMonth && currentDate <= now {
            let dateString = dateStringFromDate(currentDate)
            totalXP += dailyXP[dateString, default: 0]
            currentDate = calendar.date(byAdding: .day, value: 1, to: currentDate) ?? endOfMonth
        }
        
        return totalXP
    }
    
    // Проверка завершения месячного XP квеста с требованием минимум 7 дней
    func isMonthlyXPQuestCompleted(_ quest: MonthlyQuest) -> Bool {
        guard quest.questType == .monthlyXP else {
            return quest.currentValue >= quest.targetValue
        }
        
        // Для месячного XP квеста требуется минимум 7 дней активности
        let daysWithXP = getDaysWithXPInCurrentMonth()
        let hasEnoughXP = quest.currentValue >= quest.targetValue
        let hasEnoughDays = daysWithXP >= 7
        
        return hasEnoughXP && hasEnoughDays
    }

    /// Inventory and debit are persisted together; repeated taps cannot charge twice.
    @discardableResult
    func purchaseAvatarItem(_ id: String) -> Bool {
        guard let item = AvatarShopProduct.catalog.first(where: { $0.id == id }),
              !ownedAvatarItems.contains(id), fBucks >= item.price else { return false }
        let wasLoaded = isLoadedFromStorage
        isLoadedFromStorage = false
        ownedAvatarItems.insert(id)
        addFBucks(-item.price, reason: .purchase, itemID: id)
        isLoadedFromStorage = wasLoaded
        saveToStorage()
        return true
    }

    // MARK: - Persistence
    private struct PersistedProfile: Codable {
        let username: String
        let avatar: String
        let customAvatarImageData: Data?
        let selectedCountryCode: String?
        let level: Int
        let xp: Int
        let streak: Int
        let lastGameDate: Date?
        let joinDate: Date
        let currentLeague: String
        let leaguePosition: Int
        let totalGamesPlayed: Int
        let correctAnswers: Int
        let totalAnswers: Int?
        let serverWorldRank: Int?
        let bestScore: Int
        let friends: [Friend]
        let achievements: [Achievement]
        let playedDates: Set<String>
        let dailyXP: [String: Int]
        let ownedAvatarItems: Set<String>?
        let premiumWeeklyRewards: PremiumWeeklyRewards.State?
        let fBucks: Int?
        let fBucksHistory: [FBucksTransaction]?
        let birthday: Date?
        let birthdayBonusClaimedYear: Int?
        let streakRecoveryLostChain: Int?
        let streakRecoveryAwaitingPlay: Bool?
        let streakFreezes: Int?
        let frozenDates: Set<String>?
        let freezeCheckedThrough: Date?
        let lifecycleRewardReceipts: Set<String>?
        let lifecycleCompletionReceipts: Set<String>?
        let freezeGiftReceipts: Set<String>?
        let pendingFreezeGiftID: String?
        let pendingFreezeGiftRecipient: String?
        var levelJourney: LevelProgression.State? = nil
    }

    /// Balance and receipt IDs are persisted in the same profile snapshot.
    @MainActor
    func applyLifecycleResults(owner: String, rewards: [LifecycleService.Reward], completions: [LifecycleService.Completion]) {
        guard AuthService.shared.authUsername == owner, !applyingLifecycleReceipt else { return }
        applyingLifecycleReceipt = true
        var changed = false
        for reward in rewards where reward.amount == 2 && UUID(uuidString: reward.id) != nil {
            let key = owner + ":" + reward.id
            guard !lifecycleRewardReceipts.contains(key) else { continue }
            lifecycleRewardReceipts.insert(key)
            addFBucks(reward.amount, reason: .lifecycleReward, itemID: reward.id)
            changed = true
        }
        for completion in completions where completion.total == 10 && (0...10).contains(completion.correct) && UUID(uuidString: completion.id) != nil {
            let key = owner + ":" + completion.id
            let completedAt = Date(timeIntervalSince1970: Double(completion.completedAt) / 1000)
            // Repair the calendar even for receipts already imported by older versions.
            if recordCompletedGameDay(on: completedAt) { changed = true }
            guard !lifecycleCompletionReceipts.contains(key) else { continue }
            lifecycleCompletionReceipts.insert(key)
            totalGamesPlayed += 1
            totalAnswers += completion.total
            correctAnswers += completion.correct
            addXP(completion.correct * 10)
            changed = true
        }
        applyingLifecycleReceipt = false
        if changed { saveToStorage() }
    }

    private func saveIfReady() {
        guard isLoadedFromStorage else { return }
        saveToStorage()
    }

    @MainActor
    func saveToStorage() {
        guard !applyingLifecycleReceipt else { return }
        ProgressMailSync.schedule()
        let toSave = PersistedProfile(
            username: username,
            avatar: avatar,
            customAvatarImageData: customAvatarImageData,
            selectedCountryCode: selectedCountryCode,
            level: level,
            xp: xp,
            streak: streak,
            lastGameDate: lastGameDate,
            joinDate: joinDate,
            currentLeague: currentLeague.rawValue,
            leaguePosition: leaguePosition,
            totalGamesPlayed: totalGamesPlayed,
            correctAnswers: correctAnswers,
            totalAnswers: totalAnswers,
            serverWorldRank: serverWorldRank,
            bestScore: bestScore,
            friends: friends,
            achievements: achievements,
            playedDates: playedDates,
            dailyXP: dailyXP,
            ownedAvatarItems: ownedAvatarItems,
            premiumWeeklyRewards: premiumWeeklyRewards,
            fBucks: fBucks,
            fBucksHistory: fBucksHistory,
            birthday: birthday,
            birthdayBonusClaimedYear: birthdayBonusClaimedYear,
            streakRecoveryLostChain: streakRecoveryLostChain,
            streakRecoveryAwaitingPlay: streakRecoveryAwaitingPlay,
            streakFreezes: streakFreezes, frozenDates: frozenDates,
            freezeCheckedThrough: freezeCheckedThrough,
            lifecycleRewardReceipts: lifecycleRewardReceipts, lifecycleCompletionReceipts: lifecycleCompletionReceipts,
            freezeGiftReceipts: freezeGiftReceipts,
            pendingFreezeGiftID: pendingFreezeGiftID, pendingFreezeGiftRecipient: pendingFreezeGiftRecipient,
            levelJourney: levelJourney
        )
        do {
            let data = try JSONEncoder().encode(toSave)
            _ = KeychainStorage.save(data: data, forKey: storageKey)
            UserDefaults.standard.set(data, forKey: storageKey)
            UserDefaults.standard.set(fBucks, forKey: Self.fBucksBackupKey)
            if let historyData = try? JSONEncoder().encode(fBucksHistory) {
                UserDefaults.standard.set(historyData, forKey: Self.fBucksHistoryBackupKey)
            }
            UserDefaults.standard.synchronize()
            LocalProgressICloudMirror.pushData(data, forKey: LocalProgressICloudMirror.keyUserProfile)
            ProgressHistorySync.capture(self)
        } catch {
            print("❌ Failed to save user profile:", error)
        }
    }

    /// Перечитать профиль с диска (после восстановления из iCloud в UserDefaults/Keychain).
    @MainActor
    func reloadFromPersistence() {
        isLoadedFromStorage = false
        loadFromStorage()
        ensureMonthlyQuestsForCurrentMonth()
    }

    private func loadFromStorage() {
        defer {
            isLoadedFromStorage = true
            reconcileRecordedStreak()
        }
        levelJourney = nil
        var data = KeychainStorage.load(forKey: storageKey)
        if data == nil {
            data = UserDefaults.standard.data(forKey: storageKey)
            if let d = data { _ = KeychainStorage.save(data: d, forKey: storageKey) }
        }
        guard let data = data else { return }
        do {
            let obj = try JSONDecoder().decode(PersistedProfile.self, from: data)
            self.username = obj.username
            self.avatar = obj.avatar
            self.customAvatarImageData = obj.customAvatarImageData
            self.selectedCountryCode = obj.selectedCountryCode
            self.level = obj.level
            self.xp = obj.xp
            self.levelJourney = obj.levelJourney ?? .migrate(level: obj.level, totalXP: obj.xp)
            self.streak = obj.streak
            self.lastGameDate = obj.lastGameDate
            self.joinDate = obj.joinDate
            self.currentLeague = League(rawValue: obj.currentLeague) ?? .bronze
            self.leaguePosition = obj.leaguePosition
            self.totalGamesPlayed = obj.totalGamesPlayed
            self.correctAnswers = obj.correctAnswers
            self.totalAnswers = obj.totalAnswers ?? 0
            self.serverWorldRank = obj.serverWorldRank
            self.bestScore = obj.bestScore
            self.friends = obj.friends
            self.achievements = obj.achievements
            self.playedDates = obj.playedDates
            self.dailyXP = obj.dailyXP
            self.ownedAvatarItems = obj.ownedAvatarItems ?? []
            self.premiumWeeklyRewards = obj.premiumWeeklyRewards
            self.fBucks = obj.fBucks ?? loadFBucksBackup()
            self.fBucksHistory = obj.fBucksHistory ?? loadFBucksHistoryBackup()
            self.birthday = obj.birthday
            self.birthdayBonusClaimedYear = obj.birthdayBonusClaimedYear
            self.streakRecoveryLostChain = obj.streakRecoveryLostChain
            self.streakRecoveryAwaitingPlay = obj.streakRecoveryAwaitingPlay ?? false
            self.streakFreezes = min(Self.freezeCapacity, max(0, obj.streakFreezes ?? 0))
            self.frozenDates = obj.frozenDates ?? []
            self.freezeCheckedThrough = obj.freezeCheckedThrough ?? obj.lastGameDate
            self.lifecycleRewardReceipts = obj.lifecycleRewardReceipts ?? []
            self.lifecycleCompletionReceipts = obj.lifecycleCompletionReceipts ?? []
            self.freezeGiftReceipts = obj.freezeGiftReceipts ?? []
            self.pendingFreezeGiftID = obj.pendingFreezeGiftID
            self.pendingFreezeGiftRecipient = obj.pendingFreezeGiftRecipient
            ensureNonNegativeCriticalFields()
        } catch {
            print("❌ Failed to load user profile:", error)
            let (extractedFBucks, extractedHistory) = extractFBucksFromProfileData(data)
            if let legacyProfile = tryLoadLegacyProfile(from: data) {
                let fBucksToRestore = extractedFBucks ?? loadFBucksBackup()
                let historyToRestore = extractedHistory ?? loadFBucksHistoryBackup()
                applyLegacyProfile(legacyProfile, restoreFBucks: fBucksToRestore, restoreFBucksHistory: historyToRestore)
            } else {
                UserDefaults.standard.removeObject(forKey: storageKey)
                KeychainStorage.remove(forKey: storageKey)
            }
        }
    }
    
    // MARK: - Legacy Support
    private struct LegacyPersistedProfile: Codable {
        let username: String
        let avatar: String
        let customAvatarImageData: Data?
        let level: Int
        let xp: Int
        let streak: Int
        let lastGameDate: Date?
        let joinDate: Date
        let currentLeague: String
        let leaguePosition: Int
        let totalGamesPlayed: Int
        let correctAnswers: Int
        let bestScore: Int
        let friends: [Friend]
        let achievements: [Achievement]
    }
    
    private func tryLoadLegacyProfile(from data: Data) -> LegacyPersistedProfile? {
        do {
            return try JSONDecoder().decode(LegacyPersistedProfile.self, from: data)
        } catch {
            print("❌ Failed to load legacy profile:", error)
            return nil
        }
    }
    
    /// Извлечь fBucks и историю из сырых данных профиля (если основной декод упал, но в JSON они есть).
    private func extractFBucksFromProfileData(_ data: Data) -> (Int?, [FBucksTransaction]?) {
        struct Partial: Codable {
            let fBucks: Int?
            let fBucksHistory: [FBucksTransaction]?
        }
        guard let p = try? JSONDecoder().decode(Partial.self, from: data) else { return (nil, nil) }
        return (p.fBucks, p.fBucksHistory)
    }

    private func loadFBucksBackup() -> Int {
        let v = UserDefaults.standard.integer(forKey: Self.fBucksBackupKey)
        return v > 0 ? v : 0
    }

    private func loadFBucksHistoryBackup() -> [FBucksTransaction] {
        guard let data = UserDefaults.standard.data(forKey: Self.fBucksHistoryBackupKey),
              let list = try? JSONDecoder().decode([FBucksTransaction].self, from: data) else { return [] }
        return list
    }

    private func applyLegacyProfile(_ obj: LegacyPersistedProfile, restoreFBucks: Int = 0, restoreFBucksHistory: [FBucksTransaction] = []) {
        self.username = obj.username
        self.avatar = obj.avatar
        self.customAvatarImageData = obj.customAvatarImageData
        self.level = obj.level
        self.xp = obj.xp
        self.streak = obj.streak
        self.lastGameDate = obj.lastGameDate
        self.joinDate = obj.joinDate
        self.currentLeague = League(rawValue: obj.currentLeague) ?? .bronze
        self.leaguePosition = obj.leaguePosition
        self.totalGamesPlayed = obj.totalGamesPlayed
        self.correctAnswers = obj.correctAnswers
        self.totalAnswers = 0
        self.bestScore = obj.bestScore
        self.friends = obj.friends
        self.achievements = obj.achievements
        self.playedDates = []
        self.streakFreezes = 0
        self.frozenDates = []
        self.freezeCheckedThrough = nil
        self.lifecycleRewardReceipts = []
        self.lifecycleCompletionReceipts = []
        self.freezeGiftReceipts = []
        self.pendingFreezeGiftID = nil
        self.pendingFreezeGiftRecipient = nil
        self.dailyXP = [:]
        self.selectedCountryCode = nil
        self.fBucks = restoreFBucks
        self.fBucksHistory = restoreFBucksHistory
        self.streakRecoveryLostChain = nil
        self.streakRecoveryAwaitingPlay = false
        if let lastDate = obj.lastGameDate {
            addPlayedDate(lastDate)
        }
        ensureNonNegativeCriticalFields()
    }

    /// Проверка и исправление критичных полей (статистика, streak, XP, F-bucks) — не допускаем отрицательных значений
    private func ensureNonNegativeCriticalFields() {
        var changed = false
        if fBucks < 0 { fBucks = 0; changed = true }
        if streak < 0 { streak = 0; changed = true }
        if xp < 0 { xp = 0; changed = true }
        if level < 1 { level = 1; changed = true }
        if correctAnswers < 0 { correctAnswers = 0; changed = true }
        if totalAnswers < 0 { totalAnswers = 0; changed = true }
        if bestScore < 0 { bestScore = 0; changed = true }
        if totalGamesPlayed < 0 { totalGamesPlayed = 0; changed = true }
        if leaguePosition < 1 { leaguePosition = 1; changed = true }
        if changed {
            saveToStorage()
        }
    }

    // Генерация уникального имени по умолчанию при первом запуске (вместо одинакового Player)
    private func ensureDefaultUsernameIfNeeded() {
        let hasSavedProfile = KeychainStorage.load(forKey: storageKey) != nil
            || UserDefaults.standard.data(forKey: storageKey) != nil
        if !hasSavedProfile {
            if username.isEmpty || username == "Player" {
                username = generateDefaultUsername()
                saveToStorage()
            }
        }
    }
    
    /// При первом входе (selectedCountryCode == nil) выставляем флаг по региону устройства/Apple ID.
    private func ensureDefaultCountryIfNeeded() {
        guard selectedCountryCode == nil else { return }
        if #available(iOS 16.0, *) {
            let regionCode = Locale.current.region?.identifier
            if let code = regionCode, FriendsService.normalizeCountryCode(code) != nil {
                selectedCountryCode = code
                saveToStorage()
            }
        } else {
            if let code = Locale.current.regionCode, FriendsService.normalizeCountryCode(code) != nil {
                selectedCountryCode = code
                saveToStorage()
            }
        }
    }

    private func generateDefaultUsername() -> String {
        let adjectives = [
            "Swift", "Brave", "Smart", "Lucky", "Rapid", "Calm", "Mighty", "Nimble", "Bright", "Epic"
        ]
        let animals = [
            "Lion", "Falcon", "Wolf", "Panda", "Tiger", "Eagle", "Bear", "Fox", "Dolphin", "Koala"
        ]
        let adj = adjectives.randomElement() ?? "Swift"
        let animal = animals.randomElement() ?? "Fox"
        let number = Int.random(in: 100...999)
        return "\(adj)\(animal)-\(number)"
    }
    
    // MARK: - Monthly quests live update after game
    private static let monthlyQuestPeriodKey = "monthly.quest.period.v1"
    private static let monthlyQuestRewardedMonthKey = "monthly.quest.rewarded.month"
    private static let monthlyQuestRewardedIndicesKey = "monthly.quest.rewarded.indices"
    private static let monthlyQuestProgressSnapshotKey = "monthly.quest.progress.snapshot.v1"

    private struct MonthlyQuestProgressSnapshot: Codable {
        var month: String
        var currents: [Int]
    }

    private func clearMonthlyQuestProgressSnapshot() {
        UserDefaults.standard.removeObject(forKey: Self.monthlyQuestProgressSnapshotKey)
    }

    private func saveMonthlyQuestProgressSnapshot() {
        guard !monthlyQuests.isEmpty else { return }
        let snap = MonthlyQuestProgressSnapshot(month: currentMonthToken(), currents: monthlyQuests.map(\.currentValue))
        guard let data = try? JSONEncoder().encode(snap) else { return }
        UserDefaults.standard.set(data, forKey: Self.monthlyQuestProgressSnapshotKey)
    }

    /// Восстановить прогресс месячных квестов после холодного старта в том же календарном месяце.
    private func mergeMonthlyQuestProgressFromSnapshotIfSameMonth() -> Bool {
        let token = currentMonthToken()
        guard let data = UserDefaults.standard.data(forKey: Self.monthlyQuestProgressSnapshotKey),
              let snap = try? JSONDecoder().decode(MonthlyQuestProgressSnapshot.self, from: data),
              snap.month == token,
              snap.currents.count == monthlyQuests.count else { return false }
        for i in monthlyQuests.indices {
            monthlyQuests[i].currentValue = min(monthlyQuests[i].targetValue, max(0, snap.currents[i]))
        }
        syncStreakMonthlyQuestWithProfile()
        return true
    }

    private func syncStreakMonthlyQuestWithProfile() {
        guard let i = monthlyQuests.firstIndex(where: { $0.questType == .streak }) else { return }
        monthlyQuests[i].currentValue = min(monthlyQuests[i].targetValue, streak)
    }

    private func currentMonthToken() -> String {
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM"
        return formatter.string(from: Date())
    }

    private func loadRewardedMonthlyQuestIndices() -> Set<Int> {
        let token = currentMonthToken()
        let savedToken = UserDefaults.standard.string(forKey: Self.monthlyQuestRewardedMonthKey)
        if savedToken != token {
            UserDefaults.standard.set(token, forKey: Self.monthlyQuestRewardedMonthKey)
            UserDefaults.standard.set([], forKey: Self.monthlyQuestRewardedIndicesKey)
            return []
        }
        let raw = UserDefaults.standard.array(forKey: Self.monthlyQuestRewardedIndicesKey) as? [Int] ?? []
        return Set(raw)
    }

    private func saveRewardedMonthlyQuestIndices(_ indices: Set<Int>) {
        UserDefaults.standard.set(Array(indices), forKey: Self.monthlyQuestRewardedIndicesKey)
        UserDefaults.standard.set(currentMonthToken(), forKey: Self.monthlyQuestRewardedMonthKey)
    }

    /// Количество закрытых monthly-квестов в текущем месяце (каждый закрытый квест = +1 в общий прогресс).
    func completedMonthlyQuestPointsForCurrentMonth() -> Int {
        loadRewardedMonthlyQuestIndices().count
    }

    /// Обеспечивает корректный набор месячных квестов для текущего месяца.
    /// При смене месяца полностью сбрасывает прогресс и награды monthly-квестов.
    @MainActor
    func ensureMonthlyQuestsForCurrentMonth(forceReset: Bool = false) {
        let token = currentMonthToken()
        let savedToken = UserDefaults.standard.string(forKey: Self.monthlyQuestPeriodKey)
        let monthChanged = (savedToken != token)

        if forceReset || monthChanged {
            monthlyQuests.removeAll()
            recentMonthlyQuestRewards.removeAll()
            UserDefaults.standard.set(token, forKey: Self.monthlyQuestPeriodKey)
            UserDefaults.standard.set(token, forKey: Self.monthlyQuestRewardedMonthKey)
            UserDefaults.standard.set([], forKey: Self.monthlyQuestRewardedIndicesKey)
            clearMonthlyQuestProgressSnapshot()
            generateMonthlyQuests()
            _ = mergeMonthlyQuestProgressFromSnapshotIfSameMonth()
            syncStreakMonthlyQuestWithProfile()
            saveMonthlyQuestProgressSnapshot()
            saveToStorage()
            return
        }

        if monthlyQuests.isEmpty {
            generateMonthlyQuests()
            if !mergeMonthlyQuestProgressFromSnapshotIfSameMonth() {
                syncStreakMonthlyQuestWithProfile()
            }
            saveMonthlyQuestProgressSnapshot()
            saveToStorage()
        }
    }

    func consumeRecentMonthlyQuestRewards() -> [MonthlyQuestCompletionReward] {
        let rewards = recentMonthlyQuestRewards
        recentMonthlyQuestRewards.removeAll()
        return rewards
    }

    private func applyMonthlyQuestCompletionReward(for quest: MonthlyQuest) -> MonthlyQuestCompletionReward {
        // Награды за месячные квесты не зависят от активного XP-бустера.
        let rewardXP = max(quest.xpReward, 0)
        var rewardFBucks = 0
        if rewardXP > 0 {
            addXP(rewardXP)
        }
        // Дополнительная мотивация за более сложные квесты.
        switch quest.questType {
        case .monthlyXP, .perfectGames:
            addFBucks(1, reason: .dailyGift)
            rewardFBucks = 1
        default:
            break
        }
        return MonthlyQuestCompletionReward(
            questTitle: quest.title,
            questIcon: quest.icon,
            xp: rewardXP,
            fBucks: rewardFBucks
        )
    }

    @MainActor
    func updateMonthlyQuestsAfterGame(score: Int, questions: Int) {
        ensureMonthlyQuestsForCurrentMonth()
        // Update best score if current score is higher
        if score > bestScore {
            bestScore = score
        }
        
        guard !monthlyQuests.isEmpty else { return }
        var hasChanges = false
        var rewardedIndices = loadRewardedMonthlyQuestIndices()
        var rewardsChanged = false
        for index in monthlyQuests.indices {
            let wasCompleted = monthlyQuests[index].isCompleted
            switch monthlyQuests[index].questType {
            case .gamesPlayed:
                let newValue = min(monthlyQuests[index].targetValue, monthlyQuests[index].currentValue + 1)
                if newValue != monthlyQuests[index].currentValue {
                    monthlyQuests[index].currentValue = newValue
                    hasChanges = true
                }
            case .accuracy:
                let accNow = Int(accuracy)
                let newValue = min(monthlyQuests[index].targetValue, accNow)
                if newValue != monthlyQuests[index].currentValue {
                    monthlyQuests[index].currentValue = newValue
                    hasChanges = true
                }
            case .streak:
                let newValue = min(monthlyQuests[index].targetValue, streak)
                if newValue != monthlyQuests[index].currentValue {
                    monthlyQuests[index].currentValue = newValue
                    hasChanges = true
                }
            case .correctAnswers:
                let newValue = min(monthlyQuests[index].targetValue, monthlyQuests[index].currentValue + score)
                if newValue != monthlyQuests[index].currentValue {
                    monthlyQuests[index].currentValue = newValue
                    hasChanges = true
                }
            case .perfectGames:
                let isPerfect = (questions > 0 && score == questions)
                if isPerfect {
                    let newValue = min(monthlyQuests[index].targetValue, monthlyQuests[index].currentValue + 1)
                    if newValue != monthlyQuests[index].currentValue {
                        monthlyQuests[index].currentValue = newValue
                        hasChanges = true
                    }
                }
            case .monthlyXP:
                // Обновляем текущий месячный XP квест
                let currentMonthlyXP = getTotalXPInCurrentMonth()
                let newValue = min(monthlyQuests[index].targetValue, currentMonthlyXP)
                if newValue != monthlyQuests[index].currentValue {
                    monthlyQuests[index].currentValue = newValue
                    hasChanges = true
                }
            }
            let becameCompleted = !wasCompleted && monthlyQuests[index].isCompleted
            if becameCompleted && !rewardedIndices.contains(index) {
                let reward = applyMonthlyQuestCompletionReward(for: monthlyQuests[index])
                if reward.xp > 0 || reward.fBucks > 0 {
                    recentMonthlyQuestRewards.append(reward)
                }
                rewardedIndices.insert(index)
                rewardsChanged = true
            }
        }
        if rewardsChanged {
            saveRewardedMonthlyQuestIndices(rewardedIndices)
        }
        if hasChanges { saveToStorage() }
        if hasChanges || rewardsChanged {
            saveMonthlyQuestProgressSnapshot()
        }
    }

    private func checkLevelUp() {
        let previousLevel = level
        let state = currentLevelJourney
        levelJourney = state
        let newLevel = max(level, state.level)
        if newLevel > level {
            level = newLevel
            if previousLevel < 100 && newLevel >= 100 {
                AwardMailSync.enqueue(["type": "level", "xp": xp], id: "level:100")
            }
            if let milestone = LevelProgression.highestCelebration(from: previousLevel, through: newLevel) {
                NotificationService.shared.notifyProgress(id: "level_" + String(milestone),
                    title: LocalizationManager.shared.localizedString("Уровень") + " " + String(milestone),
                    body: LocalizationManager.shared.localizedString("Well done! Keep practicing!"),
                    preference: "achievementNotifications", details: .init(level: milestone, xp: xp))
            }
        }
        saveIfReady()
    }

    @MainActor
    func generateMonthlyQuests() {
        // Generate quests based on user level and stats
        let baseGamesTarget = max(16, level * 6)
        let baseAccuracyTarget = min(97, 68 + level * 2)
        let streakTarget = max(5, level + 2)
        let correctAnswersTarget = max(140, level * 70)
        let perfectGamesTarget = max(3, min(14, level / 2 + 2))
        let monthlyXPTarget = max(3500, level * 700) // Большая награда XP требует минимум 7 дней активности
        
        let L = LocalizationManager.shared
        monthlyQuests = [
            MonthlyQuest(
                id: UUID(),
                title: String(format: L.localizedString("Сыграй %d игр"), baseGamesTarget),
                description: String(format: L.localizedString("Завершите %d игр в этом месяце"), baseGamesTarget),
                targetValue: baseGamesTarget,
                currentValue: 0,
                questType: .gamesPlayed,
                xpReward: baseGamesTarget * 10,
                icon: "gamecontroller.fill",
                color: .blue
            ),
            MonthlyQuest(
                id: UUID(),
                title: String(format: L.localizedString("Точность %d%%"), baseAccuracyTarget),
                description: String(format: L.localizedString("Достигните точности %d%% в играх"), baseAccuracyTarget),
                targetValue: baseAccuracyTarget,
                currentValue: 0,
                questType: .accuracy,
                xpReward: 500,
                icon: "target",
                color: .green
            ),
            MonthlyQuest(
                id: UUID(),
                title: String(format: L.localizedString("Серия %d дней"), streakTarget),
                description: String(format: L.localizedString("Поддерживайте серию %d дней подряд"), streakTarget),
                targetValue: streakTarget,
                currentValue: 0,
                questType: .streak,
                xpReward: streakTarget * 50,
                icon: "flame.fill",
                color: .orange
            ),
            MonthlyQuest(
                id: UUID(),
                title: String(format: L.localizedString("Дай %d правильных ответов"), correctAnswersTarget),
                description: String(format: L.localizedString("Наберите %d правильных ответов за месяц"), correctAnswersTarget),
                targetValue: correctAnswersTarget,
                currentValue: 0,
                questType: .correctAnswers,
                xpReward: correctAnswersTarget * 3,
                icon: "checkmark.seal.fill",
                color: .mint
            ),
            MonthlyQuest(
                id: UUID(),
                title: String(format: L.localizedString("Сыграй %d идеальных игр"), perfectGamesTarget),
                description: String(format: L.localizedString("Завершите %d игр без ошибок"), perfectGamesTarget),
                targetValue: perfectGamesTarget,
                currentValue: 0,
                questType: .perfectGames,
                xpReward: perfectGamesTarget * 180,
                icon: "crown.fill",
                color: .yellow
            ),
            MonthlyQuest(
                id: UUID(),
                title: String(format: L.localizedString("Заработай %d XP за месяц"), monthlyXPTarget),
                description: String(format: L.localizedString("Заработайте %d XP играя минимум 7 дней в месяц"), monthlyXPTarget),
                targetValue: monthlyXPTarget,
                currentValue: getTotalXPInCurrentMonth(),
                questType: .monthlyXP,
                xpReward: monthlyXPTarget / 2, // Большая награда за месячную активность
                icon: "star.circle.fill",
                color: .purple
            )
        ]
    }
}

// MARK: - League System
enum League: String, CaseIterable {
    case bronze = "Бронза"
    case silver = "Серебро" 
    case gold = "Золото"
    case platinum = "Платина"
    case diamond = "Алмаз"
    case master = "Мастер"
    
    @MainActor var localizedName: String {
        LocalizationManager.shared.localizedString(self.rawValue)
    }
    
    @MainActor var localizedFullName: String {
        switch self {
        case .bronze:
            return LocalizationManager.shared.localizedString("Бронзовая лига")
        case .silver:
            return LocalizationManager.shared.localizedString("Серебряная лига")
        case .gold:
            return LocalizationManager.shared.localizedString("Золотая лига")
        case .platinum:
            return localizedName
        case .diamond:
            return localizedName
        case .master:
            return LocalizationManager.shared.localizedString("Лига Мастеров")
        }
    }
    
    var color: Color {
        switch self {
        case .bronze: return .brown
        case .silver: return .gray
        case .gold: return .yellow
        case .platinum: return .blue
        case .diamond: return .cyan
        case .master: return .purple
        }
    }
    
    var icon: String {
        switch self {
        case .bronze: return "medal.fill"
        case .silver: return "medal.fill"
        case .gold: return "medal.fill"
        case .platinum: return "crown.fill"
        case .diamond: return "diamond.fill"
        case .master: return "star.fill"
        }
    }

    /// Имя изображения в Assets для миниатюры лиги (цветная — когда достигнута)
    var imageAssetName: String {
        switch self {
        case .bronze: return "LeagueBronze"
        case .silver: return "LeagueSilver"
        case .gold: return "LeagueGold"
        case .platinum: return "LeaguePlatinum"
        case .diamond: return "LeagueDiamond"
        case .master: return "LeagueMaster"
        }
    }

    /// Лига достигнута пользователем (текущая лига >= этой)
    func isReached(by current: League) -> Bool {
        let all = League.allCases
        guard let myIndex = all.firstIndex(of: self),
              let currentIndex = all.firstIndex(of: current) else { return false }
        return currentIndex >= myIndex
    }

    var xpRequirement: Int {
        switch self {
        case .bronze: return 0
        case .silver: return 1000
        case .gold: return 3000
        case .platinum: return 6000
        case .diamond: return 10000
        case .master: return 15000
        }
    }

    /// Лига выше (для повышения); nil если уже мастер.
    var leagueAbove: League? {
        let all = League.allCases
        guard let i = all.firstIndex(of: self), i < all.count - 1 else { return nil }
        return all[i + 1]
    }

    /// Лига ниже (для понижения); nil если уже бронза.
    var leagueBelow: League? {
        let all = League.allCases
        guard let i = all.firstIndex(of: self), i > 0 else { return nil }
        return all[i - 1]
    }
}

// MARK: - Monthly Quest
struct MonthlyQuest: Identifiable {
    let id: UUID
    let title: String
    let description: String
    let targetValue: Int
    var currentValue: Int
    let questType: QuestType
    let xpReward: Int
    let icon: String
    let color: Color
    
    var progress: Double {
        return min(1.0, Double(currentValue) / Double(targetValue))
    }
    
    var isCompleted: Bool {
        return currentValue >= targetValue
    }
}

struct MonthlyQuestCompletionReward: Identifiable, Equatable {
    let id: UUID = UUID()
    let questTitle: String
    let questIcon: String
    let xp: Int
    let fBucks: Int
}

enum QuestType {
    case gamesPlayed
    case accuracy
    case streak
    case correctAnswers
    case perfectGames
    case monthlyXP
}

// MARK: - Achievement
struct Achievement: Identifiable, Codable {
    let id: UUID
    /// Идентификатор из AchievementDefinition (например "xp_5000") для проверки разблокировки.
    let definitionId: String?
    let title: String
    let description: String
    let icon: String
    let color: Color
    let unlockedDate: Date
    let rarity: AchievementRarity

    init(id: UUID, definitionId: String? = nil, title: String, description: String, icon: String, color: Color, unlockedDate: Date, rarity: AchievementRarity) {
        self.id = id
        self.definitionId = definitionId
        self.title = title
        self.description = description
        self.icon = icon
        self.color = color
        self.unlockedDate = unlockedDate
        self.rarity = rarity
    }

    enum CodingKeys: String, CodingKey {
        case id, definitionId, title, description, icon, color, unlockedDate, rarity
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        id = try c.decode(UUID.self, forKey: .id)
        definitionId = try c.decodeIfPresent(String.self, forKey: .definitionId)
        title = try c.decode(String.self, forKey: .title)
        description = try c.decode(String.self, forKey: .description)
        icon = try c.decode(String.self, forKey: .icon)
        color = try c.decode(Color.self, forKey: .color)
        unlockedDate = try c.decode(Date.self, forKey: .unlockedDate)
        rarity = try c.decode(AchievementRarity.self, forKey: .rarity)
    }

    func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(id, forKey: .id)
        try c.encodeIfPresent(definitionId, forKey: .definitionId)
        try c.encode(title, forKey: .title)
        try c.encode(description, forKey: .description)
        try c.encode(icon, forKey: .icon)
        try c.encode(color, forKey: .color)
        try c.encode(unlockedDate, forKey: .unlockedDate)
        try c.encode(rarity, forKey: .rarity)
    }
}

enum AchievementRarity: Codable {
    case common, rare, epic, legendary
    
    var color: Color {
        switch self {
        case .common: return .gray
        case .rare: return .blue
        case .epic: return .purple
        case .legendary: return .orange
        }
    }
}

// MARK: - Friend
struct Friend: Identifiable, Codable {
    let id: UUID
    let username: String
    /// Имя для отображения (с сервера); у друзей обновляется при смене имени пользователем.
    var displayName: String?
    let avatar: String
    var avatarPhotoBase64: String?
    var countryCode: String?
    let level: Int
    let xp: Int
    let streak: Int
    /// С сервера (друзья): для тех же мотивационных рангов, что у пользователя у себя в профиле.
    var totalGamesPlayed: Int
    var correctAnswers: Int
    let isOnline: Bool
    let joinDate: Date
    /// true если друг уже играл сегодня (показываем огонёк и дни, иначе кнопку «Напомнить»).
    var playedToday: Bool
    var remindedToday: Bool? = nil
    /// День рождения (опционально; с сервера или локально) — для уведомления «Поздравьте друга».
    var birthday: Date?
    /// Список id достижений, открытых у друга (приходит с сервера).
    var achievements: [String]
    /// Место в мире по XP из API (БД на сервере).
    var worldRankFromServer: Int?

    /// Имя, которое показываем в UI (у друзей — актуальное с сервера).
    var displayNameOrUsername: String { displayName ?? username }

    enum CodingKeys: String, CodingKey {
        case id, username, displayName, avatar, avatarPhotoBase64, level, xp, streak, isOnline, joinDate
        case countryCode, playedToday, remindedToday, birthday, achievements
        case totalGamesPlayed, correctAnswers
        case worldRankFromServer
    }

    init(id: UUID, username: String, displayName: String? = nil, avatar: String, avatarPhotoBase64: String? = nil, countryCode: String? = nil, level: Int, xp: Int, streak: Int, totalGamesPlayed: Int = 0, correctAnswers: Int = 0, isOnline: Bool, joinDate: Date, playedToday: Bool = false, birthday: Date? = nil, achievements: [String] = [], worldRankFromServer: Int? = nil, remindedToday: Bool? = nil) {
        self.id = id
        self.username = username
        self.displayName = displayName
        self.avatar = avatar
        self.avatarPhotoBase64 = avatarPhotoBase64
        self.countryCode = countryCode
        self.level = level
        self.xp = xp
        self.streak = streak
        self.totalGamesPlayed = totalGamesPlayed
        self.correctAnswers = correctAnswers
        self.isOnline = isOnline
        self.joinDate = joinDate
        self.playedToday = playedToday
        self.remindedToday = remindedToday
        self.birthday = birthday
        self.achievements = achievements
        self.worldRankFromServer = worldRankFromServer
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        id = try c.decode(UUID.self, forKey: .id)
        username = try c.decode(String.self, forKey: .username)
        displayName = try c.decodeIfPresent(String.self, forKey: .displayName)
        avatar = try c.decode(String.self, forKey: .avatar)
        avatarPhotoBase64 = try c.decodeIfPresent(String.self, forKey: .avatarPhotoBase64)
        countryCode = try c.decodeIfPresent(String.self, forKey: .countryCode)
        level = try c.decode(Int.self, forKey: .level)
        xp = try c.decode(Int.self, forKey: .xp)
        streak = try c.decode(Int.self, forKey: .streak)
        totalGamesPlayed = try c.decodeIfPresent(Int.self, forKey: .totalGamesPlayed) ?? 0
        correctAnswers = try c.decodeIfPresent(Int.self, forKey: .correctAnswers) ?? 0
        isOnline = try c.decode(Bool.self, forKey: .isOnline)
        joinDate = try c.decode(Date.self, forKey: .joinDate)
        playedToday = try c.decodeIfPresent(Bool.self, forKey: .playedToday) ?? false
        remindedToday = try c.decodeIfPresent(Bool.self, forKey: .remindedToday)
        birthday = try c.decodeIfPresent(Date.self, forKey: .birthday)
        achievements = try c.decodeIfPresent([String].self, forKey: .achievements) ?? []
        worldRankFromServer = try c.decodeIfPresent(Int.self, forKey: .worldRankFromServer)
    }

    func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(id, forKey: .id)
        try c.encode(username, forKey: .username)
        try c.encodeIfPresent(displayName, forKey: .displayName)
        try c.encode(avatar, forKey: .avatar)
        try c.encodeIfPresent(avatarPhotoBase64, forKey: .avatarPhotoBase64)
        try c.encodeIfPresent(countryCode, forKey: .countryCode)
        try c.encode(level, forKey: .level)
        try c.encode(xp, forKey: .xp)
        try c.encode(streak, forKey: .streak)
        try c.encode(totalGamesPlayed, forKey: .totalGamesPlayed)
        try c.encode(correctAnswers, forKey: .correctAnswers)
        try c.encode(isOnline, forKey: .isOnline)
        try c.encode(joinDate, forKey: .joinDate)
        try c.encode(playedToday, forKey: .playedToday)
        try c.encodeIfPresent(remindedToday, forKey: .remindedToday)
        try c.encodeIfPresent(birthday, forKey: .birthday)
        try c.encode(achievements, forKey: .achievements)
        try c.encodeIfPresent(worldRankFromServer, forKey: .worldRankFromServer)
    }
}

// MARK: - Duel Challenge (режим «Дуэль»: один и тот же seed — одинаковые вопросы у обоих)
struct DuelQuestionPayloadItem: Codable, Sendable {
    let correctCountryId: String
    let optionCountryIds: [String]
}

struct DuelChallenge: Identifiable, Codable {
    let id: String
    let challengerId: String
    let challengerName: String
    let opponentId: String
    let opponentName: String
    let seed: Int
    var createdAt: Date
    var challengerScore: Int?
    var opponentScore: Int?
    var status: Status
    var duelRegions: [String]? = nil
    var duelDifficulty: String? = nil
    var duelGameMode: Int? = nil
    var duelQuestionsCount: Int? = nil
    var duelOptionsCount: Int? = nil
    var duelQuestionsPayload: [DuelQuestionPayloadItem]? = nil
    enum Status: String, Codable { case pending, challengerCompleted, opponentCompleted, completed }
}


struct StreakFreezePlan {
    /// Frozen days bridge a gap; only actual played days add to the series.
    static func continuousPlayedDays(through now: Date, calendar: Calendar,
                                     isPlayed: (Date) -> Bool, isFrozen: (Date) -> Bool) -> Int {
        var day = calendar.startOfDay(for: now)
        if !isPlayed(day) {
            guard let yesterday = calendar.date(byAdding: .day, value: -1, to: day) else { return 0 }
            day = yesterday
        }
        var count = 0
        while isPlayed(day) || isFrozen(day) {
            if isPlayed(day) { count += 1 }
            guard let previous = calendar.date(byAdding: .day, value: -1, to: day), previous < day else { break }
            day = previous
        }
        return count
    }

    var remaining: Int
    var protectedDays: [Date] = []
    var checkedThrough: Date?
    var broken: Bool

    static func evaluate(from firstDay: Date, until today: Date, stock: Int, active: Bool,
                         calendar: Calendar, isPlayed: (Date) -> Bool, isFrozen: (Date) -> Bool) -> Self {
        var result = Self(remaining: stock, broken: false)
        var missing: [Date] = []
        var day = firstDay
        while day < today {
            if !isPlayed(day) && !isFrozen(day) { missing.append(day) }
            result.checkedThrough = day
            guard let next = calendar.date(byAdding: .day, value: 1, to: day), next > day else { break }
            day = next
        }
        // Never drain the inventory for a gap the automatic protection cannot cover.
        if active && missing.count <= stock {
            result.remaining -= missing.count
            result.protectedDays = missing
        } else if !missing.isEmpty { result.broken = true }
        return result
    }
}
