import Foundation
import CryptoKit
import SwiftUI
#if os(iOS)
import UIKit
#endif

class FriendsService: ObservableObject {
    static let shared = FriendsService()

    /// Нормализация кода страны к alpha-2 (UA, SE). Принимает также alpha-3 (UKR, SWE).
    static func normalizeCountryCode(_ raw: String?) -> String? {
        guard let s = raw?.trimmingCharacters(in: .whitespacesAndNewlines).uppercased(), !s.isEmpty else { return nil }
        if s.count == 2 { return s }
        if s.count == 3 {
            let alpha3To2: [String: String] = [
                "UKR": "UA", "RUS": "RU", "USA": "US", "SWE": "SE", "DEU": "DE", "GBR": "GB",
                "FRA": "FR", "ITA": "IT", "ESP": "ES", "POL": "PL", "BLR": "BY", "KAZ": "KZ",
                "CAN": "CA", "AUS": "AU", "JPN": "JP", "CHN": "CN", "TUR": "TR", "BRA": "BR"
            ]
            return alpha3To2[s]
        }
        return nil
    }

    /// Региональные индикаторы: две буквы кода страны -> флаг-эмодзи (например US -> 🇺🇸)
    static func countryCodeToFlagEmoji(_ code: String) -> String {
        guard let u = normalizeCountryCode(code), u.count == 2 else { return "🏳️" }
        let scalars = Array(u.unicodeScalars)
        guard scalars.count == 2,
              let a = Unicode.Scalar(0x1F1E6 - 0x41 + scalars[0].value),
              let b = Unicode.Scalar(0x1F1E6 - 0x41 + scalars[1].value) else { return "🏳️" }
        return String(a) + String(b)
    }

    private init() {}

    /// Подтягивает с API настоящий `friend_code` и пишет в `user.serverFriendCode`, чтобы UI не показывал локально сгенерированный несуществующий на сервере код.
    /// `maxAttempts` > 1 — паузы между попытками (сеть, гонка «друг только что зарегистрировался»). Для `scenePhase.active` используйте 1, чтобы не дёргать API лишний раз.
    @MainActor
    func syncServerFriendCode(for userProfile: UserProfile, maxAttempts: Int = 4) async {
        guard AuthService.shared.isAuthenticated,
              let owner = AuthService.shared.authUsername, !owner.isEmpty else { return }
        ProgressHistorySync.capture(userProfile)
        let name = owner
        let delaysNs: [UInt64] = [0, 300_000_000, 800_000_000, 1_600_000_000]
        let n = min(max(1, maxAttempts), delaysNs.count)
        for attempt in 0..<n {
            if attempt > 0 {
                try? await Task.sleep(nanoseconds: delaysNs[attempt])
            }
            let deviceToken = UserDefaults.standard.string(forKey: "apns.deviceToken")
            let stats: [String: Any] = [
                "level": userProfile.level,
                "xp": userProfile.xp,
                "streak": userProfile.streak,
                "totalGamesPlayed": userProfile.totalGamesPlayed,
                "correctAnswers": userProfile.correctAnswers,
                "achievements": userProfile.achievements.compactMap(\.definitionId),
            ]
            var code: String?
            do {
                let labelBeforeSync = userProfile.publicName
                let reg = try await DuelAPIService.shared.registerUser(
                    userId: name,
                    username: name,
                    deviceToken: deviceToken,
                    stats: stats,
                    countryCode: userProfile.selectedCountryCode
                )
                guard AuthService.shared.authUsername == owner else { return }
                if userProfile.publicName == labelBeforeSync {
                    userProfile.rememberPublicName(reg.displayName, owner: owner)
                }
                code = reg.friendCode
                if let wr = reg.worldRank {
                    userProfile.serverWorldRank = wr
                }
            } catch {
                if let api = try? await DuelAPIService.shared.fetchUserByUsername(name), !api.friendCode.isEmpty {
                    code = api.friendCode
                }
            }
            if let c = code?.trimmingCharacters(in: .whitespacesAndNewlines), !c.isEmpty {
                guard !Task.isCancelled, AuthService.shared.authUsername == owner else { return }
                UserDefaults.standard.set(c, forKey: "user.serverFriendCode")
                UserDefaults.standard.set(owner, forKey: "user.serverFriendCode.owner")
                // Repair missing/stale remote photos; only mark a revision after a successful upload.
                if userProfile.avatar == "custom_photo", let photo = userProfile.customAvatarImageData {
                    let fingerprint = SHA256.hash(data: photo).map { String(format: "%02x", $0) }.joined()
                    let key = "avatar.syncedRevision." + name
                    if UserDefaults.standard.string(forKey: key) != fingerprint {
                        do {
                            try await DuelAPIService.shared.updateMyCustomPhoto(userId: name, imageData: photo)
                            UserDefaults.standard.set(fingerprint, forKey: key)
                        } catch { print("Avatar sync will retry:", error.localizedDescription) }
                    }
                }
                return
            }
        }
    }
    
    // MARK: - Friend Code Generation
    func generateFriendCode(for username: String) -> String {
        guard !username.isEmpty,
              UserDefaults.standard.string(forKey: "user.serverFriendCode.owner") == username else { return "" }
        return UserDefaults.standard.string(forKey: "user.serverFriendCode") ?? ""
    }
    
    // MARK: - Add Friend Result
    enum AddFriendResult {
        case success
        case userNotFound
        case noFriendCode
        case addFailed
        case alreadyFriends
        case cannotAddSelf
    }

    // MARK: - Add Friend Logic (через API: код друга выдаётся сервером при регистрации)
    @MainActor
    func addFriend(by code: String, to userProfile: UserProfile) async -> AddFriendResult {
        let normalized = code.filter { !$0.isWhitespace && $0 != "-" }.uppercased()
        guard normalized.count >= 3 else { return .addFailed }
        guard let myId = try? await AuthService.shared.requireFriendAccount() else { return .addFailed }
        if normalized == generateFriendCode(for: myId).uppercased() { return .cannotAddSelf }
        let retryDelaysNs: [UInt64] = [0, 400_000_000, 1_200_000_000]
        var friendFromAPI: FriendFromAPI?
        for (i, pause) in retryDelaysNs.enumerated() {
            if i > 0 { try? await Task.sleep(nanoseconds: pause) }
            guard !Task.isCancelled, AuthService.shared.authUsername == myId else { return .addFailed }
            friendFromAPI = try? await DuelAPIService.shared.addFriend(myUserId: myId, friendCode: normalized)
            if friendFromAPI != nil { break }
        }
        guard AuthService.shared.authUsername == myId, let apiFriend = friendFromAPI else {
            return .addFailed
        }
        // Повторная проверка на дубликат после ответа API (на случай двойного тапа или повторного ответа сервера)
        let alreadyInList = userProfile.friends.contains(where: {
            $0.username.lowercased() == apiFriend.username.lowercased()
        })
        if alreadyInList {
            return .alreadyFriends
        }
        let newFriend = apiFriend.toFriend()
        userProfile.friends.append(newFriend)
        userProfile.saveToStorage()
        return .success
    }

    /// Добавить друга по логину (имени): ищем пользователя по имени, получаем его friendCode, добавляем по коду.
    @MainActor
    func addFriend(byUsername username: String, to userProfile: UserProfile) async -> AddFriendResult {
        let input = username.trimmingCharacters(in: .whitespacesAndNewlines)
        let normalized = String(input.drop(while: { $0 == "@" })).precomposedStringWithCanonicalMapping
        guard !normalized.isEmpty, let myId = try? await AuthService.shared.requireFriendAccount() else { return .addFailed }
        do {
            guard let found = try await DuelAPIService.shared.fetchUserByUsername(normalized) else { return .userNotFound }
            guard myId == AuthService.shared.authUsername else { return .addFailed }
            if found.username == myId { return .cannotAddSelf }
            guard !found.friendCode.isEmpty else { return .noFriendCode }
            return await addFriend(by: found.friendCode, to: userProfile)
        } catch { return .addFailed }
    }

    // MARK: - Profile URL Generation
    func generateProfileURL(for username: String) -> String {
        ShareService.shared.profileURL(username: username).absoluteString
    }

    /// URL профиля по коду друга (серверный код — для шаринга).
    func profileURL(friendCode: String) -> String {
        "https://flags.worldarena.games/profile/\(friendCode)"
    }

    // MARK: - Share Profile (картинка с фото/статами + ссылка; по ссылке — в приложение или в магазин)
    @MainActor
    func shareProfile(for userProfile: UserProfile, friendCode: String? = nil) {
        #if os(iOS)
        let profileURL = friendCode.map { self.profileURL(friendCode: $0) }
            ?? ShareService.shared.profileURL(username: AuthService.shared.authUsername ?? userProfile.username).absoluteString
        let format = LocalizationManager.shared.localizedString("Statistics Share Promo")
        let accuracy = userProfile.totalAnswers > 0
            ? min(100.0, max(0.0, Double(userProfile.correctAnswers) / Double(userProfile.totalAnswers) * 100.0))
            : 0.0
        let promoText = String(format: format, userProfile.bestScore, accuracy, userProfile.totalGamesPlayed, profileURL)
        let shareText = "\(promoText)\n\n\(LocalizationManager.shared.localizedString("My Profile Share Title")): \(profileURL)"

        generateProfileShareImage(userProfile: userProfile, profileURL: profileURL) { [weak self] image in
            DispatchQueue.main.async {
                var items: [Any] = [shareText]
                if let image { items.insert(image, at: 0) }
                let activityVC = UIActivityViewController(activityItems: items, applicationActivities: nil)
                if let top = self?.topViewController() {
                    if let pop = activityVC.popoverPresentationController {
                        pop.sourceView = top.view
                        pop.sourceRect = CGRect(x: top.view.bounds.midX, y: top.view.bounds.midY, width: 1, height: 1)
                        pop.permittedArrowDirections = []
                    }
                    top.present(activityVC, animated: true)
                }
            }
        }
        #else
        // macOS
        #endif
    }

    #if os(iOS)
    private func topViewController(base: UIViewController? = nil) -> UIViewController? {
        let root: UIViewController? = {
            if let base { return base }
            guard let scene = UIApplication.shared.connectedScenes.first as? UIWindowScene else { return nil }
            return scene.windows.first(where: { $0.isKeyWindow })?.rootViewController
                ?? scene.windows.first?.rootViewController
        }()
        if let nav = root as? UINavigationController { return topViewController(base: nav.visibleViewController) }
        if let tab = root as? UITabBarController { return topViewController(base: tab.selectedViewController) }
        if let presented = root?.presentedViewController { return topViewController(base: presented) }
        return root
    }

    /// Use the same centred-QR banner as sharing from Profile.
    @MainActor
    private func generateProfileShareImage(userProfile: UserProfile, profileURL: String, completion: @escaping (UIImage?) -> Void) {
        guard let url = URL(string: profileURL) else { completion(nil); return }
        completion(ProfileShareBanner.render(username: userProfile.publicName,
            level: userProfile.level, xp: userProfile.xp, streak: userProfile.streak, url: url))
    }
    #endif
}

// MARK: - Friend Model Extension
extension Friend {
    var hasRemotePhotoAvatar: Bool {
        guard let s = avatarPhotoBase64 else { return false }
        return !s.isEmpty
    }

    #if os(iOS)
    var remotePhotoAvatarData: Data? {
        guard let raw = avatarPhotoBase64, !raw.isEmpty else { return nil }
        return Data(base64Encoded: raw, options: .ignoreUnknownCharacters)
    }
    #endif

    var profileURL: String {
        return ShareService.shared.profileURL(username: username).absoluteString
    }

    /// Country is profile metadata, never a replacement for the chosen avatar.
    var displayAvatar: String {
        if avatar.isEmpty || avatar.hasPrefix("custom_") || avatar.contains(".") { return "👤" }
        return avatar
    }

    var avatarDisplay: String {
        if avatar.hasPrefix("custom_") {
            return "👤" // Fallback для кастомных аватаров
        }
        return avatar
    }
}
