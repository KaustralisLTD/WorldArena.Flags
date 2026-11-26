import Foundation
import UserNotifications
#if canImport(UIKit)
import UIKit
#elseif canImport(AppKit)
import AppKit
#endif

// The legacy journal had no account identifier. Claim it once for the signed-in
// account on this device; retain the original data as a recovery copy.
enum LegacyNotificationJournalMigration {
    static func migrate(defaults: UserDefaults, username: String?) {
        guard let username, !username.isEmpty else { return }
        let legacyKey = "notifications.inapp.log.v1"
        let ownerKey = legacyKey + ".migrationOwner.v2"
        guard defaults.string(forKey: ownerKey) == nil,
              let original = defaults.data(forKey: legacyKey),
              let legacy = try? JSONSerialization.jsonObject(with: original) as? [[String: Any]],
              legacy.allSatisfy({ $0["id"] is String && $0["title"] is String && $0["body"] is String && $0["date"] is NSNumber && $0["source"] is String }) else { return }
        let destination = legacyKey + "." + username
        var current = [[String: Any]]()
        if let data = defaults.data(forKey: destination) {
            guard let decoded = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]] else { return }
            current = decoded
        }
        var known = Set(current.compactMap { $0["id"] as? String })
        let inboxKey = "notifications.inbox.v2." + username
        var read = Set(defaults.stringArray(forKey: inboxKey + ".read") ?? [])
        for item in legacy {
            guard let id = item["id"] as? String, known.insert(id).inserted else { continue }
            current.append(item)
            // Old storage did not track read status. Import as history, without
            // turning past events into a new badge or replaying notifications.
            read.insert(id)
            if id.hasPrefix("duel_challenge_") {
                read.insert("duel_challenge:" + String(id.dropFirst(15)))
            } else if let kind = item["kind"] as? String, kind.hasPrefix("duel"), let target = item["target"] as? String {
                read.insert(kind + ":" + target)
            }
        }
        guard let merged = try? JSONSerialization.data(withJSONObject: current) else { return }
        defaults.set(merged, forKey: destination)
        defaults.set(Array(read), forKey: inboxKey + ".read")
        defaults.set(username, forKey: ownerKey)
    }
}

class NotificationService: NSObject, ObservableObject {
    static let shared = NotificationService()
    // Retained across cold launch until the main view has loaded the requested duel.
    @Published var pendingDuelID: String?
    @Published var pendingLeague = false
    @Published var pendingInbox = false
    var pendingDuelIsResult = false
    
    private let userDefaults = UserDefaults.standard
    private let lastAppOpenKey = "lastAppOpenDate"
    
    override init() {
        super.init()
        setupNotificationCenter()
    }
    
    static func savedReminderTime(defaults: UserDefaults = .standard, now: Date = Date()) -> Date {
        (defaults.object(forKey: "reminderTime") as? Date)
            ?? Calendar.current.date(bySettingHour: 19, minute: 0, second: 0, of: now)!
    }

    @MainActor
    func scheduleLeagueReminder() {
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: ["league_weekly"])
        guard userDefaults.object(forKey: "notificationsEnabled") as? Bool != false,
              userDefaults.object(forKey: "leagueNotifications") as? Bool != false else { return }
        let content = UNMutableNotificationContent()
        content.title = LocalizationManager.shared.localizedString("Лиги")
        content.body = LocalizationManager.shared.localizedString("league.weekly_result.title.week_finished")
        content.sound = .default
        content.userInfo = ["type": "league_weekly"]
        var time = Calendar.current.dateComponents([.hour, .minute], from: Self.savedReminderTime())
        time.weekday = 2
        center.add(UNNotificationRequest(identifier: "league_weekly", content: content,
            trigger: UNCalendarNotificationTrigger(dateMatching: time, repeats: true)))
    }

    private func setupNotificationCenter() {
        UNUserNotificationCenter.current().delegate = self
    }
    
    // Запрос разрешения на уведомления
    func requestNotificationPermission() {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .badge, .sound]) { granted, error in
            DispatchQueue.main.async {
                if granted {
                    print("✅ Notification permission granted")
                    #if os(iOS)
                    UIApplication.shared.registerForRemoteNotifications()
                    #endif
                    self.scheduleInactivityNotification()
                } else {
                    print("❌ Notification permission denied")
                }
            }
        }
    }
    
    @Published private(set) var inboxItems: [AppNotificationLogItem] = []
    @Published private(set) var unreadCount = 0
    @Published private(set) var inboxRefreshFailed = false
    private var inboxRefreshing = false
    private var loadedInboxAccount: String?
    private var supportsSelectiveRead = false
    private var badgeUpdateTask: Task<Void, Never>?

    private struct RemoteInbox: Decodable {
        struct Item: Decodable {
            let id: String; let title: String; let body: String
            let kind: String?; let target: String?
            let details: AppNotificationLogItem.Details?
            let createdAt: Double; let readAt: Double?
        }
        let items: [Item]
        let unread: Int
        let selectiveRead: Bool?
    }

    @MainActor private var accountKey: String {
        "notifications.inbox.v2." + (AuthService.shared.authUsername ?? "guest")
    }
    @MainActor var unreadDuelCount: Int { inboxItems.filter { $0.isUnread && $0.isDuel }.count }
    @MainActor func unreadForDuel(_ id: String) -> Bool {
        inboxItems.contains { $0.isUnread && $0.isDuel && $0.target == id }
    }
    @MainActor func markDuelRead(_ id: String) {
        markRead(ids: inboxItems.filter { $0.isDuel && $0.target == id }.map(\.id))
    }

    @MainActor private func remoteInbox(token: String) async -> RemoteInbox? {
        var request = URLRequest(url: URL(string: "https://flags.worldarena.games/api/v1/notifications")!)
        request.setValue("1", forHTTPHeaderField: "X-Inbox-News-Version")
        request.setValue(Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "0", forHTTPHeaderField: "X-App-Build")
        request.setValue("Bearer " + token, forHTTPHeaderField: "Authorization")
        request.setValue(LocalizationManager.shared.apiLanguageCode, forHTTPHeaderField: "Accept-Language")
        request.timeoutInterval = 15
        guard let (data, response) = try? await URLSession.shared.data(for: request) else { return nil }
        let status = (response as? HTTPURLResponse)?.statusCode
        if status == 401 { AuthService.shared.rejectSession(token: token) }
        guard status == 200 else { return nil }
        return try? JSONDecoder().decode(RemoteInbox.self, from: data)
    }

    @MainActor func refreshInbox() async {
        #if targetEnvironment(simulator)
        if CommandLine.arguments.contains("NotificationInboxQA") { return }
        #endif
        LegacyNotificationJournalMigration.migrate(defaults: userDefaults, username: AuthService.shared.authUsername)
        let account = accountKey
        if loadedInboxAccount != account {
            loadedInboxAccount = account; inboxRefreshing = false; supportsSelectiveRead = false
            inboxItems = (userDefaults.data(forKey: account).flatMap { try? JSONDecoder().decode([AppNotificationLogItem].self,from:$0) }) ?? []
            persistInbox()
        }
        guard !inboxRefreshing else { return }
        inboxRefreshing = true
        defer { if loadedInboxAccount == account { inboxRefreshing = false } }
        var cached = (userDefaults.data(forKey: account).flatMap { try? JSONDecoder().decode([AppNotificationLogItem].self, from: $0) }) ?? []
        let token = AuthService.shared.authToken
        let remote = token == nil ? nil : await remoteInbox(token: token!)
        guard account == accountKey else { return }
        inboxRefreshFailed = token != nil && remote == nil
        var readIDs = Set(userDefaults.stringArray(forKey: account + ".read") ?? [])
        // Preserve read receipts even when a cached item is replaced by a server ID.
        for item in cached where !item.isUnread {
            readIDs.insert(item.id); readIDs.insert(item.deduplicationKey)
        }
        var serverItems: [AppNotificationLogItem] = []
        if let remote {
            supportsSelectiveRead = remote.selectiveRead == true
            serverItems = remote.items.map { r in
                var target = r.target
                if target == nil && r.kind?.hasPrefix("duel_") == true { target = r.id.split(separator: ":").dropFirst().first.map(String.init) }
                if r.readAt != nil { readIDs.insert(r.id) }
                return AppNotificationLogItem(id:r.id,title:r.title,body:r.body,date:Date(timeIntervalSince1970:r.createdAt/1000),source:"server",kind:r.kind ?? "message",target:target,readAt:r.readAt.map { Date(timeIntervalSince1970:$0/1000) },details:r.details)
            }
            cached = serverItems + cached.filter { $0.source != "server" }
        }
        // Scheduled reminders are future requests, not unread events.
        let delivered = await UNUserNotificationCenter.current().deliveredNotifications()
        guard account == accountKey else { return }
        var combined = cached + loadInAppNotificationItems().map {
            AppNotificationLogItem(id:$0.id,title:$0.title,body:$0.body,date:$0.date,source:$0.source,kind:$0.kind ?? ($0.source == "duel" ? "duel_challenge" : $0.source),target:$0.target ?? ($0.id.hasPrefix("duel_challenge_") ? String($0.id.dropFirst(15)) : nil),details:$0.details)
        }
        for n in delivered {
            let p=n.request.content.userInfo
            let type=p["type"] as? String ?? "message"
            if n.request.identifier.contains("reminder") || n.request.identifier == "dailyReminder" { continue }
            combined.append(AppNotificationLogItem(id:p["notificationId"] as? String ?? n.request.identifier,title:n.request.content.title,body:n.request.content.body,date:n.date,source:"delivered",kind:type,target:p["challengeId"] as? String,details:NotificationTextLocalization.details(from: p)))
        }
        readIDs.formUnion(userDefaults.stringArray(forKey:account + ".read") ?? [])
        var seen=Set<String>()
        inboxItems = combined.sorted {
            if ($0.source == "server") != ($1.source == "server") { return $0.source == "server" }
            return ($0.date ?? .distantPast) > ($1.date ?? .distantPast)
        }.filter { item in
            let semantic=item.deduplicationKey
            return seen.insert(semantic).inserted
        }.sorted { ($0.date ?? .distantPast) > ($1.date ?? .distantPast) }.prefix(200).map { item in
            var item=item
            let semantic=item.deduplicationKey
            if readIDs.contains(item.id) || readIDs.contains(semantic) { item.readAt = item.readAt ?? Date() }
            return item
        }
        userDefaults.set(Array(readIDs),forKey:account + ".read")
        persistInbox()
        var queue=Set(userDefaults.stringArray(forKey:account + ".readQueue") ?? [])
        queue.formUnion(NotificationReadReceipts.serverIDsToAcknowledge(items: serverItems, readIDs: readIDs))
        userDefaults.set(Array(queue),forKey:account + ".readQueue")
        if let token { await flushReadQueue(account:account,token:token) }
    }

    @MainActor private func persistInbox() {
        if let data=try? JSONEncoder().encode(inboxItems) { userDefaults.set(data,forKey:accountKey) }
        unreadCount=inboxItems.filter(\.isUnread).count
        updateIconBadge()
    }

    @MainActor private func updateIconBadge() {
        if #available(iOS 16.0, *) {
            // Serialize writes. Reading an event while an older update is awaiting
            // completion must not leave the older count on the Home Screen.
            guard badgeUpdateTask == nil else { return }
            badgeUpdateTask = Task { @MainActor in
                defer { badgeUpdateTask = nil }
                while true {
                    let count = unreadCount
                    try? await UNUserNotificationCenter.current().setBadgeCount(count)
                    if count == unreadCount { break }
                }
            }
        } else {
            #if os(iOS)
            UIApplication.shared.applicationIconBadgeNumber=unreadCount
            #endif
        }
    }

    @MainActor func markRead(ids: [String]) {
        guard !ids.isEmpty else { return }
        #if targetEnvironment(simulator)
        if CommandLine.arguments.contains("NotificationInboxQA") {
            for i in inboxItems.indices where ids.contains(inboxItems[i].id) { inboxItems[i].readAt=Date() }
            unreadCount=inboxItems.filter(\.isUnread).count
            return
        }
        #endif
        let ids=Set(ids), account=accountKey
        var reads=Set(userDefaults.stringArray(forKey:account + ".read") ?? [])
        reads.formUnion(ids)
        for item in inboxItems where ids.contains(item.id) {
            reads.insert(item.deduplicationKey)
        }
        userDefaults.set(Array(reads),forKey:account + ".read")
        let serverIDs=inboxItems.filter { ids.contains($0.id) && $0.source == "server" }.map(\.id)
        var queue=Set(userDefaults.stringArray(forKey:account + ".readQueue") ?? [])
        queue.formUnion(serverIDs);userDefaults.set(Array(queue),forKey:account + ".readQueue")
        for i in inboxItems.indices where ids.contains(inboxItems[i].id) { inboxItems[i].readAt=Date() }
        UNUserNotificationCenter.current().removeDeliveredNotifications(withIdentifiers:Array(ids))
        persistInbox()
        if let token=AuthService.shared.authToken { Task { await flushReadQueue(account:account,token:token) } }
    }
    @MainActor private func flushReadQueue(account:String,token:String) async {
        guard supportsSelectiveRead else { return } // Older servers only support marking everything read.
        let ids=Array((userDefaults.stringArray(forKey:account + ".readQueue") ?? []).prefix(200))
        guard !ids.isEmpty else { return }
        var r=URLRequest(url:URL(string:"https://flags.worldarena.games/api/v1/notifications/read")!)
        r.httpMethod="POST";r.timeoutInterval=15
        r.setValue("Bearer " + token,forHTTPHeaderField:"Authorization")
        r.setValue("application/json",forHTTPHeaderField:"Content-Type")
        r.httpBody=try? JSONEncoder().encode(["ids":ids])
        guard let (_,response)=try? await URLSession.shared.data(for:r) else { return }
        let status = (response as? HTTPURLResponse)?.statusCode
        if status == 401 { AuthService.shared.rejectSession(token: token) }
        guard status == 200 else { return }
        var pending=Set(userDefaults.stringArray(forKey:account + ".readQueue") ?? []);pending.subtract(ids)
        userDefaults.set(Array(pending),forKey:account + ".readQueue")
    }
    func refreshBadge() { Task { @MainActor in await self.refreshInbox() } }
    func markNotificationsRead() { Task { @MainActor in self.markRead(ids:self.inboxItems.map(\.id)) } }

    @MainActor
    func notifyProgress(id: String, title: String, body: String, preference: String, details: AppNotificationLogItem.Details? = nil) {
        logInAppNotification(id: id, title: title, body: body, source: "progress", kind: "progress", details: details)
        guard userDefaults.object(forKey: "notificationsEnabled") as? Bool != false,
              userDefaults.object(forKey: preference) as? Bool != false else { return }
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = body
        content.sound = .default
        content.userInfo = ["type": "progress"]
        if let details, let data = try? JSONEncoder().encode(details), let object = try? JSONSerialization.jsonObject(with: data) { content.userInfo["details"] = object }
        let request = UNNotificationRequest(identifier: id, content: content,
            trigger: UNTimeIntervalNotificationTrigger(timeInterval: 1, repeats: false))
        UNUserNotificationCenter.current().add(request)
    }

    @MainActor
    func languageDidChange() {
        Task { @MainActor in
            let center = UNUserNotificationCenter.current()
            let requests = await center.pendingNotificationRequests()
            for request in requests {
                guard let content = request.content.mutableCopy() as? UNMutableNotificationContent else { continue }
                if request.identifier == "dailyReminder" || request.identifier == "inactivity_reminder" {
                    content.title = LocalizationManager.shared.localizedString("Push Notification Title")
                    content.body = LocalizationManager.shared.localizedString("Push Notification Body")
                } else if request.identifier == "league_weekly" {
                    content.title = LocalizationManager.shared.localizedString("Лиги")
                    content.body = LocalizationManager.shared.localizedString("league.weekly_result.title.week_finished")
                } else if content.userInfo["type"] as? String == "birthday", let details = NotificationTextLocalization.details(from: content.userInfo), let name = details.senderName {
                    content.title = LocalizationManager.shared.localizedString("День рождения друга")
                    content.body = String(format: LocalizationManager.shared.localizedString("Friend birthday push body"), name)
                } else { continue }
                var trigger = request.trigger
                if let interval = trigger as? UNTimeIntervalNotificationTrigger, !interval.repeats {
                    guard let next = interval.nextTriggerDate(), next.timeIntervalSinceNow > 0 else { continue }
                    trigger = UNTimeIntervalNotificationTrigger(timeInterval: max(1, next.timeIntervalSinceNow), repeats: false)
                }
                try? await center.add(UNNotificationRequest(identifier: request.identifier, content: content, trigger: trigger))
            }
            await FriendsService.shared.syncServerFriendCode(for: UserProfile.shared, maxAttempts: 1)
            await self.refreshInbox()
        }
    }

    // Обновление времени последнего открытия приложения
    func updateLastAppOpenDate() {
        userDefaults.set(Date(), forKey: lastAppOpenKey)
        
        // Отменяем предыдущие уведомления и планируем новые
        cancelInactivityNotifications()
        scheduleInactivityNotification()
    }
    
    // Планирование уведомления о неактивности (через 3 дня)
    private func scheduleInactivityNotification() {
        guard userDefaults.object(forKey: "notificationsEnabled") as? Bool != false,
              userDefaults.object(forKey: "streakReminders") as? Bool != false else { return }
        Task { @MainActor in
            let content = UNMutableNotificationContent()
            content.title = LocalizationManager.shared.localizedString("Push Notification Title")
            content.body = LocalizationManager.shared.localizedString("Push Notification Body")
            content.sound = .default
            // A reminder is not an unread message; it must not set a badge.
            
            // Уведомление через 3 дня (259200 секунд)
            let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 259200, repeats: false)
            
            let request = UNNotificationRequest(
                identifier: "inactivity_reminder",
                content: content,
                trigger: trigger
            )
            
            Task {
                do {
                    try await UNUserNotificationCenter.current().add(request)
                    print("✅ Inactivity notification scheduled for 3 days")
                } catch {
                    print("❌ Error scheduling notification: \(error)")
                }
            }
        }
    }
    
    // Отмена уведомлений о неактивности
    private func cancelInactivityNotifications() {
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: ["inactivity_reminder"])
        UNUserNotificationCenter.current().removeDeliveredNotifications(withIdentifiers: ["inactivity_reminder"])
    }
    
    /// Push: «Вам бросил вызов на дуэль [challengerName]»
    @MainActor
    func scheduleDuelChallengeNotification(from challengerName: String) {
        let template = LocalizationManager.shared.localizedString("Duel challenge from %@")
        let body = String(format: template, challengerName)
        let content = UNMutableNotificationContent()
        content.title = LocalizationManager.shared.localizedString("Duel")
        content.body = body
        content.userInfo = ["type": "duel_challenge", "details": ["opponentName": challengerName]]
        content.sound = .default
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 1, repeats: false)
        let request = UNNotificationRequest(identifier: "duel_challenge_\(UUID().uuidString)", content: content, trigger: trigger)
        UNUserNotificationCenter.current().add(request, withCompletionHandler: nil)
    }
    
    /// Push: «Вы победили в дуэли»
    @MainActor
    func scheduleDuelWonNotification() {
        let content = UNMutableNotificationContent()
        content.title = LocalizationManager.shared.localizedString("Duel")
        content.body = LocalizationManager.shared.localizedString("You won the duel!")
        content.userInfo = ["type": "duel_result", "details": ["iWon": true, "bodyKey": "You won the duel!"]]
        content.sound = .default
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 1, repeats: false)
        let request = UNNotificationRequest(identifier: "duel_won_\(UUID().uuidString)", content: content, trigger: trigger)
        UNUserNotificationCenter.current().add(request, withCompletionHandler: nil)
    }

    private static let birthdayFriendPrefix = "birthday_friend_"

    /// Планирует локальные пуши на 9:00 в день рождения каждого друга (если у друга указан birthday).
    @MainActor
    func scheduleFriendBirthdayNotificationsIfNeeded(friends: [Friend]) {
        let cal = Calendar.current
        let now = Date()
        let year = cal.component(.year, from: now)
        UNUserNotificationCenter.current().getPendingNotificationRequests { requests in
            let toRemove = requests.filter { $0.identifier.hasPrefix(Self.birthdayFriendPrefix) }.map(\.identifier)
            UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: toRemove)
            var scheduled: [(Friend, Date)] = []
            for friend in friends {
                guard let bday = friend.birthday else { continue }
                var comps = DateComponents()
                comps.month = cal.component(.month, from: bday)
                comps.day = cal.component(.day, from: bday)
                comps.hour = 9
                comps.minute = 0
                comps.year = year
                if let nextDate = cal.date(from: comps), nextDate >= now {
                    scheduled.append((friend, nextDate))
                } else {
                    comps.year = year + 1
                    if let nextYear = cal.date(from: comps) {
                        scheduled.append((friend, nextYear))
                    }
                }
            }
            Task { @MainActor in
                for (friend, triggerDate) in scheduled {
                    NotificationService.shared.addBirthdayNotification(friend: friend, triggerDate: triggerDate)
                }
            }
        }
    }

    private func addBirthdayNotification(friend: Friend, triggerDate: Date) {
        Task { @MainActor in
            let content = UNMutableNotificationContent()
            content.title = LocalizationManager.shared.localizedString("День рождения друга")
            let bodyTemplate = LocalizationManager.shared.localizedString("Friend birthday push body")
            content.body = String(format: bodyTemplate, friend.displayNameOrUsername)
            content.userInfo = ["type": "birthday", "details": ["senderName": friend.displayNameOrUsername]]
            content.sound = .default
            let comps = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: triggerDate)
            let trigger = UNCalendarNotificationTrigger(dateMatching: comps, repeats: false)
            let id = Self.birthdayFriendPrefix + friend.username.filter { $0.isLetter || $0.isNumber }
            let request = UNNotificationRequest(identifier: id, content: content, trigger: trigger)
            try? await UNUserNotificationCenter.current().add(request)
        }
    }

    /// Push c результатом дуэли и мотивационным текстом.
    @MainActor
    func scheduleDuelResultNotification(challengerName: String, challengerScore: Int, myScore: Int, iWon: Bool, challengeId: String? = nil) {
        guard (userDefaults.object(forKey: "duelResultsNotifications") as? Bool) ?? true else { return }
        // Online duels are delivered by the server even when this device is closed.
        // Do not also schedule a duplicate local alert after submitting a result.
        if challengeId != nil { return }
        let content = UNMutableNotificationContent()
        content.title = LocalizationManager.shared.localizedString("Duel result")
        let base = String(
            format: LocalizationManager.shared.localizedString("Duel result push format"),
            challengerName,
            challengerScore,
            myScore
        )
        let motivationKey = iWon ? "Duel motivation win" : "Duel motivation lose"
        content.body = "\(base) \(LocalizationManager.shared.localizedString(motivationKey))"
        content.userInfo = ["type": "duel_result", "details": ["opponentName": challengerName, "myScore": myScore, "opponentScore": challengerScore, "iWon": iWon]]
        content.sound = .default
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 1, repeats: false)
        let request = UNNotificationRequest(identifier: "duel_result_\(UUID().uuidString)", content: content, trigger: trigger)
        UNUserNotificationCenter.current().add(request, withCompletionHandler: nil)
    }
    
    // Проверка статуса разрешений
    func checkNotificationStatus() {
        UNUserNotificationCenter.current().getNotificationSettings { settings in
            DispatchQueue.main.async {
                switch settings.authorizationStatus {
                case .authorized, .provisional, .ephemeral:
                    #if os(iOS)
                    UIApplication.shared.registerForRemoteNotifications()
                    #endif
                    self.scheduleInactivityNotification()
                case .denied:
                    print("❌ Notifications are denied")
                case .notDetermined:
                    self.requestNotificationPermission()
                @unknown default:
                    break
                }
            }
        }
    }
}

struct AppNotificationLogItem: Identifiable, Codable {
    let id: String
    let title: String
    let body: String
    let date: Date?
    let source: String
    var kind: String = "message"
    var target: String? = nil
    var readAt: Date? = nil
    struct Details: Codable { var opponentName: String?; var myScore: Int?; var opponentScore: Int?; var iWon: Bool?; var level: Int? = nil; var xp: Int? = nil; var rank: Int? = nil; var participants: Int? = nil; var league: String? = nil; var reward: Int? = nil; var achievementID: String? = nil; var week: String? = nil; var myTimeMs: Int? = nil; var opponentTimeMs: Int? = nil; var senderName: String? = nil; var phraseID: Int? = nil; var leagueID: String? = nil; var titleKey: String? = nil; var bodyKey: String? = nil; var titleArgs: [String]? = nil; var bodyArgs: [String]? = nil; var localizedTitles: [String: String]? = nil; var localizedBodies: [String: String]? = nil; var news: InboxNews? = nil }
    var details: Details? = nil
    var deduplicationKey: String {
        if isDuel, let target { return kind + ":" + target }
        if let level = details?.level { return "level_" + String(level) }
        if let week = details?.week { return "league_" + week }
        if let achievement = details?.achievementID { return "achievement_" + achievement }
        return id
    }
    var duelDetails: Details? {
        if let details, details.opponentName != nil || details.myScore != nil || details.iWon != nil { return details }
        if kind == "duel_challenge", body.hasSuffix(" challenged you to a duel") {
            return .init(opponentName: String(body.dropLast(" challenged you to a duel".count)))
        }
        if kind == "duel_result",
           let regex = try? NSRegularExpression(pattern: "^You (won|lost) against (.+)\\. Your score: ([0-9]+); opponent: ([0-9]+)\\.$"),
           let match = regex.firstMatch(in: body, range: NSRange(body.startIndex..., in: body)) {
            func group(_ index: Int) -> String { Range(match.range(at: index), in: body).map { String(body[$0]) } ?? "" }
            return .init(opponentName: group(2), myScore: Int(group(3)), opponentScore: Int(group(4)), iWon: group(1) == "won")
        }
        return nil
    }
    var isUnread: Bool { readAt == nil }
    @MainActor var displayTitle: String {
        if let copy = details?.news?.localized(LocalizationManager.shared.currentBundleLanguageCode) { return copy.title }
        let lm = LocalizationManager.shared
        if let translated = details?.localizedTitles?[lm.currentBundleLanguageCode] { return translated }
        if let key = details?.titleKey { return NotificationTextLocalization.format(key, args: details?.titleArgs ?? []) }
        if kind == "duel_result" { return lm.localizedString(duelDetails?.iWon == true ? "Victory" : duelDetails?.iWon == false ? "Defeat" : "Duel result") }
        if kind == "duel_challenge" { return lm.localizedString("Duel") }
        if kind == "friend_request" { return lm.localizedString("friends.requests.title") }
        if kind == "nudge", let sender = nudgeSender {
            return NotificationTextLocalization.format("notification.nudge.title", args: [sender])
        }
        if let level = eventLevel { return lm.localizedString("Уровень") + " " + String(level) }
        if isLeagueEvent { return lm.localizedString("Лиги") }
        if achievementDefinition != nil || id.hasPrefix("achievement_") { return lm.localizedString("Достижения") }
        if kind == "birthday" { return lm.localizedString("День рождения друга") }
        return title
    }
    @MainActor var displayBody: String {
        if let copy = details?.news?.localized(LocalizationManager.shared.currentBundleLanguageCode) { return copy.body }
        let lm = LocalizationManager.shared
        if let translated = details?.localizedBodies?[lm.currentBundleLanguageCode] { return translated }
        if let key = details?.bodyKey { return NotificationTextLocalization.format(key, args: details?.bodyArgs ?? []) }
        if kind == "duel_challenge" {
            if let name = duelDetails?.opponentName { return String(format: lm.localizedString("Duel challenge from %@"), name) }
            return lm.localizedString("inbox.duelStory")
        }
        if kind == "duel_result" {
            if let d = duelDetails, let own = d.myScore, let other = d.opponentScore {
                return "\(lm.localizedString("You")): \(own) · \(d.opponentName ?? "—"): \(other)"
            }
            return lm.localizedString("inbox.duelStory")
        }
        if kind == "friend_request" {
            let suffix = " added you as a friend. Open the app to add them back or decline."
            let sender = details?.senderName ?? (body.hasSuffix(suffix) ? String(body.dropLast(suffix.count)) : nil)
            return [sender, lm.localizedString("friends.requests.body")].compactMap { $0 }.joined(separator: ": ")
        }
        if kind == "nudge" {
            if let phrase = details?.phraseID, (0...15).contains(phrase) { return lm.localizedString("nudge_phrase_" + String(phrase + 1)) }
            if let key = NotificationTextLocalization.legacyKey(for: body, prefix: "nudge_phrase_") { return lm.localizedString(key) }
        }
        if eventLevel != nil {
            let text = lm.localizedString("Well done! Keep practicing!")
            return details?.xp.map { text + " · " + String($0) + " XP" } ?? text
        }
        if isLeagueEvent {
            let raw = details?.leagueID ?? details?.league ?? body
            let league = League(rawValue: raw)?.localizedFullName
                ?? NotificationTextLocalization.legacyKey(for: raw).map { lm.localizedString($0) }
            if let league { return [league, details?.rank.map { "#" + String($0) }].compactMap { $0 }.joined(separator: " · ") }
            return lm.localizedString("league.weekly_result.title.week_finished")
        }
        if let definition = achievementDefinition { return lm.localizedString(definition.titleKey) }
        if kind == "birthday", let name = details?.senderName { return String(format: lm.localizedString("Friend birthday push body"), name) }
        // Only recognized system events are relocalized. Free-form messages stay intact.
        if kind == "progress" || source == "progress", let key = NotificationTextLocalization.legacyKey(for: body) { return lm.localizedString(key) }
        return body
    }
    private var eventLevel: Int? { details?.level ?? (id.hasPrefix("level_") ? Int(id.dropFirst("level_".count)) : nil) }
    private var isLeagueEvent: Bool { details?.league != nil || details?.leagueID != nil || id.hasPrefix("league_") || kind == "league_weekly" }
    private var nudgeSender: String? {
        details?.senderName ?? (title.hasSuffix(" reminds you") ? String(title.dropLast(" reminds you".count)) : nil)
    }
    var isDuel: Bool { kind.hasPrefix("duel") || source == "duel" }
}

extension NotificationService {
    private static let inAppLogKey = "notifications.inapp.log.v1"
    private static let inAppDuelLoggedIdsKey = "notifications.inapp.duel.ids.v1"

    private struct StoredInAppNotificationLogItem: Codable {
        let id: String
        let title: String
        let body: String
        let date: Date
        let source: String
        var kind: String? = nil
        var target: String? = nil
        var details: AppNotificationLogItem.Details? = nil
    }

    @MainActor
    func logInAppNotification(id: String = UUID().uuidString, title: String, body: String, source: String = "in-app", kind: String? = nil, target: String? = nil, details: AppNotificationLogItem.Details? = nil, date: Date = Date()) {
        var items = loadInAppNotificationItems()
        if items.contains(where: { $0.id == id }) { return }
        items.append(.init(id: id, title: title, body: body, date: date, source: source, kind: kind, target: target, details: details))
        if items.count > 200 {
            items = Array(items.suffix(200))
        }
        saveInAppNotificationItems(items)
        refreshBadge()
    }

    @MainActor
    func repairStoredDuelResult(_ challengeID: String, opponentName: String, myScore: Int, opponentScore: Int, iWon: Bool, date: Date, myTimeMs: Int?, opponentTimeMs: Int?) {
        let id = "duel_result_" + challengeID
        var items = loadInAppNotificationItems()
        guard let index = items.firstIndex(where: { $0.id == id }) else { return }
        if userDefaults.data(forKey: "notifications.duel-repair.backup.v1") == nil {
            userDefaults.set(try? JSONEncoder().encode(items), forKey: "notifications.duel-repair.backup.v1")
        }
        let details = AppNotificationLogItem.Details(opponentName: opponentName, myScore: myScore, opponentScore: opponentScore, iWon: iWon, myTimeMs: myTimeMs, opponentTimeMs: opponentTimeMs)
        let title = LocalizationManager.shared.localizedString(iWon ? "Victory" : "Defeat")
        let body = "\(LocalizationManager.shared.localizedString("You")): \(myScore) · \(opponentName): \(opponentScore)"
        items[index] = .init(id: id, title: title, body: body, date: date, source: "duel", kind: "duel_result", target: challengeID, details: details)
        saveInAppNotificationItems(items)
        // Drop stale cached copies; the journal supplies the repaired event on refresh.
        // Existing read IDs are deliberately retained.
        if let data = userDefaults.data(forKey: accountKey), let cached = try? JSONDecoder().decode([AppNotificationLogItem].self, from: data) {
            userDefaults.set(try? JSONEncoder().encode(cached.filter { !($0.kind == "duel_result" && $0.target == challengeID && $0.source != "server") }), forKey: accountKey)
        }
    }

    @MainActor
    func removeSynthesizedDuelResult(_ challengeID: String) {
        let id = "duel_result_" + challengeID
        let items = loadInAppNotificationItems()
        if items.contains(where: { $0.id == id }) {
            if userDefaults.data(forKey: "notifications.duel-repair.backup.v1") == nil {
                userDefaults.set(try? JSONEncoder().encode(items), forKey: "notifications.duel-repair.backup.v1")
            }
            saveInAppNotificationItems(items.filter { $0.id != id })
        }
        inboxItems.removeAll { $0.kind == "duel_result" && $0.target == challengeID && $0.source != "server" }
        if let data = userDefaults.data(forKey: accountKey),
           let cached = try? JSONDecoder().decode([AppNotificationLogItem].self, from: data) {
            let repaired = cached.filter { !($0.kind == "duel_result" && $0.target == challengeID && $0.source != "server") }
            userDefaults.set(try? JSONEncoder().encode(repaired), forKey: accountKey)
        }
    }

    @MainActor
    func logDuelChallengeNotificationIfNeeded(challengeId: String, challengerName: String) {
        var logged = Set(userDefaults.stringArray(forKey: Self.inAppDuelLoggedIdsKey) ?? [])
        guard !logged.contains(challengeId) else { return }
        logged.insert(challengeId)
        userDefaults.set(Array(logged.suffix(500)), forKey: Self.inAppDuelLoggedIdsKey)

        let title = LocalizationManager.shared.localizedString("Duel")
        let template = LocalizationManager.shared.localizedString("Duel challenge from %@")
        let body = String(format: template, challengerName)
        logInAppNotification(id: "duel_challenge_\(challengeId)", title: title, body: body, source: "duel")
    }

    @MainActor
    private func loadInAppNotificationItems() -> [StoredInAppNotificationLogItem] {
        LegacyNotificationJournalMigration.migrate(defaults: userDefaults, username: AuthService.shared.authUsername)
        guard let data = userDefaults.data(forKey: Self.inAppLogKey + "." + (AuthService.shared.authUsername ?? "guest")) else { return [] }
        return (try? JSONDecoder().decode([StoredInAppNotificationLogItem].self, from: data)) ?? []
    }

    @MainActor
    private func saveInAppNotificationItems(_ items: [StoredInAppNotificationLogItem]) {
        guard let data = try? JSONEncoder().encode(items) else { return }
        userDefaults.set(data, forKey: Self.inAppLogKey + "." + (AuthService.shared.authUsername ?? "guest"))
    }

    @MainActor
    func fetchMyNotifications() async -> [AppNotificationLogItem] {
        await refreshInbox()
        return inboxItems
    }

}

// MARK: - UNUserNotificationCenterDelegate
extension NotificationService: UNUserNotificationCenterDelegate {
    
    // Обработка уведомлений когда приложение на переднем плане
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification, withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        // In the foreground the merged inbox owns the badge. An APNs badge may
        // predate locally read events or an offline read receipt.
        refreshBadge()
        let duelType = notification.request.content.userInfo["type"] as? String
        if duelType == "duel_challenge" {
            // Системный баннер и в foreground (плюс in-app popup по опросу /incoming).
            if #available(iOS 14.0, *) {
                completionHandler([.banner, .list, .sound])
            } else {
                completionHandler([.alert, .sound])
            }
            return
        }
        if #available(iOS 14.0, *) {
            completionHandler([.banner, .list, .sound])
        } else {
            completionHandler([.alert, .sound])
        }
    }
    
    // Обработка нажатия на уведомление
    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse, withCompletionHandler completionHandler: @escaping () -> Void) {
        
        let payload = response.notification.request.content.userInfo
        let notificationType=payload["type"] as? String ?? "message"
        if !["duel_challenge","duel_result","league_weekly","friend_request"].contains(notificationType),
           !response.notification.request.identifier.contains("reminder"), response.notification.request.identifier != "dailyReminder" {
            Task { @MainActor in self.pendingInbox = true }
        }
        Task { @MainActor in
            await self.refreshInbox()
            if let id=payload["notificationId"] as? String { self.markRead(ids:[id]) }
        }
        if payload["type"] as? String == "league_weekly" {
            Task { @MainActor in self.pendingLeague = true }
        }
        if let type = payload["type"] as? String, type == "duel_challenge" || type == "duel_result" {
            Task { @MainActor in
                self.pendingDuelIsResult = type == "duel_result"
                self.pendingDuelID = payload["challengeId"] as? String ?? "inbox"
            }
        }
        if response.notification.request.content.userInfo["type"] as? String == "friend_request" {
            Task { @MainActor in
                FriendRequestsInbox.shared.showInbox = true
                await FriendRequestsInbox.shared.refresh()
            }
        }
        if response.notification.request.identifier == "inactivity_reminder" {
            // Пользователь нажал на уведомление - открываем приложение
            updateLastAppOpenDate()
        }
        
        refreshBadge()
        completionHandler()
    }
}
#if targetEnvironment(simulator)
extension NotificationService {
    @MainActor func seedInboxPreview() {
        inboxItems = [
            .init(id:"preview-invite",title:"Duel",body:"Opponent",date:Date(),source:"preview",kind:"duel_challenge",target:"preview-invite-match"),
            .init(id:"preview-duel",title:LocalizationManager.shared.localizedString("Victory"),body:"Sergii · 20 : 14 · Nadiia",date:Date(),source:"preview",kind:"duel_result",target:"preview-match",details:.init(opponentName:"Nadiia",myScore:15,opponentScore:15,iWon:true,myTimeMs:41230,opponentTimeMs:43780)),
            .init(id:"preview-achievement",title:LocalizationManager.shared.localizedString("Достижения"),body:LocalizationManager.shared.localizedString("Ранняя птица") + " · " + LocalizationManager.shared.localizedString("Достигните серии 5 дней"),date:Date().addingTimeInterval(-900),source:"preview",kind:"progress"),
            .init(id:"achievement_journey_streak_100",title:LocalizationManager.shared.localizedString("Достижения"),body:LocalizationManager.shared.localizedString("achievement.streak_100.title"),date:Date().addingTimeInterval(-1200),source:"preview",kind:"progress",readAt:Date(),details:.init(achievementID:"journey_streak_100")),
            .init(id:"level_100",title:LocalizationManager.shared.localizedString("Уровень") + " 100",body:LocalizationManager.shared.localizedString("achievement.level_100.title"),date:Date().addingTimeInterval(-1800),source:"preview",kind:"progress",readAt:Date(),details:.init(level:100,xp:99000)),
            .init(id:"league_preview",title:LocalizationManager.shared.localizedString("Лиги"),body:LocalizationManager.shared.localizedString("Золотая лига"),date:Date().addingTimeInterval(-2400),source:"preview",kind:"progress",readAt:Date(),details:.init(rank:2,participants:20,league:LocalizationManager.shared.localizedString("Золотая лига"))),
            .init(id:"preview-message",title:"World Arena",body:LocalizationManager.shared.localizedString("inbox.explanation"),date:Date().addingTimeInterval(-86400),source:"preview",kind:"message",readAt:Date())
        ]
        unreadCount=2
    }
}
#endif

/// Acknowledges every server copy of a locally read event, before UI deduplication.
enum NotificationReadReceipts {
    static func serverIDsToAcknowledge(items: [AppNotificationLogItem], readIDs: Set<String>) -> Set<String> {
        Set(items.filter { $0.isUnread && (readIDs.contains($0.id) || readIDs.contains($0.deduplicationKey)) }.map(\.id))
    }
}
