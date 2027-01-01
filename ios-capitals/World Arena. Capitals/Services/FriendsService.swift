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
        guard let owner = AuthService.shared.authUsername, AuthService.shared.isAuthenticated else { return }
        let name = owner
        guard !name.isEmpty else { return }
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
                guard AuthService.shared.authUsername == owner else { return }
                UserDefaults.standard.set(owner, forKey: "user.serverFriendCode.owner")
                UserDefaults.standard.set(c, forKey: "user.serverFriendCode")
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
        let friendCode = generateFriendCode(for: username)
        return "https://capital.worldarena.games/profile/\(friendCode)"
    }

    /// URL профиля по коду друга (серверный код — для шаринга).
    func profileURL(friendCode: String) -> String {
        "https://capital.worldarena.games/profile/\(friendCode)"
    }

    // MARK: - Share Profile (картинка с фото/статами + ссылка; по ссылке — в приложение или в магазин)
    @MainActor
    func shareProfile(for userProfile: UserProfile, friendCode: String? = nil) {
        #if os(iOS)
        let code = friendCode ?? generateFriendCode(for: userProfile.username)
        let profileURL = profileURL(friendCode: code)
        let format = LocalizationManager.shared.localizedString("Statistics Share Promo")
        let accuracy = userProfile.totalAnswers > 0
            ? min(100.0, max(0.0, Double(userProfile.correctAnswers) / Double(userProfile.totalAnswers) * 100.0))
            : 0.0
        let appLink = ShareService.shared.appStoreURL?.absoluteString ?? "https://capital.worldarena.games/"
        let promoText = String(format: format, userProfile.bestScore, accuracy, userProfile.totalGamesPlayed, appLink)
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

    /// Рисует карточку для шаринга: аватар (или фото), имя, статы, QR со ссылкой на профиль.
    private func generateProfileShareImage(userProfile: UserProfile, profileURL: String, completion: @escaping (UIImage?) -> Void) {
        Task { @MainActor in
            let avatar = userProfile.avatar
            let customAvatarImageData = userProfile.customAvatarImageData
            let username = userProfile.publicName
            let level = userProfile.level
            let xp = userProfile.xp
            let streak = userProfile.streak
            let statsFormat = LocalizationManager.shared.localizedString("Level %d • %d XP • %d-day streak")
            let statsText = String(format: statsFormat, level, xp, streak)

            let size = CGSize(width: 400, height: 600)
            let renderer = UIGraphicsImageRenderer(size: size)
            let image = renderer.image { ctx in
                let cg = ctx.cgContext
                let colors = [UIColor.systemBlue.cgColor, UIColor.systemCyan.cgColor]
                guard let gradient = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: colors as CFArray, locations: [0, 1]) else { return }
                cg.drawLinearGradient(gradient, start: .zero, end: CGPoint(x: size.width, y: size.height), options: [])
                cg.setFillColor(UIColor.white.cgColor)
                let cardRect = CGRect(x: 20, y: 80, width: 360, height: 440)
                let path = UIBezierPath(roundedRect: cardRect, cornerRadius: 20)
                cg.addPath(path.cgPath)
                cg.fillPath()

                let avatarRect = CGRect(x: 150, y: 120, width: 100, height: 100)
                if avatar == "custom_photo", let data = customAvatarImageData, let ui = UIImage(data: data) {
                    let cornerRadius: CGFloat = 50
                    cg.saveGState()
                    let clipPath = UIBezierPath(roundedRect: avatarRect, cornerRadius: cornerRadius)
                    clipPath.addClip()
                    ui.draw(in: avatarRect)
                    cg.restoreGState()
                } else {
                    cg.setFillColor(UIColor.systemBlue.withAlphaComponent(0.2).cgColor)
                    cg.fillEllipse(in: avatarRect)
                    let avatarText = avatar.starts(with: "custom_") ? "👤" : "👤"
                    let font = UIFont.systemFont(ofSize: 50)
                    let attrs: [NSAttributedString.Key: Any] = [.font: font]
                    let sz = avatarText.size(withAttributes: attrs)
                    let pt = CGPoint(x: avatarRect.midX - sz.width / 2, y: avatarRect.midY - sz.height / 2)
                    (avatarText as NSString).draw(at: pt, withAttributes: attrs)
                }

                let usernameFont = UIFont.boldSystemFont(ofSize: 24)
                let usernameAttrs: [NSAttributedString.Key: Any] = [.font: usernameFont, .foregroundColor: UIColor.black]
                let usernameSz = username.size(withAttributes: usernameAttrs)
                (username as NSString).draw(at: CGPoint(x: 200 - usernameSz.width / 2, y: 240), withAttributes: usernameAttrs)

                let statsFont = UIFont.systemFont(ofSize: 14)
                let statsAttrs: [NSAttributedString.Key: Any] = [.font: statsFont, .foregroundColor: UIColor.darkGray]
                let statsSz = statsText.size(withAttributes: statsAttrs)
                (statsText as NSString).draw(at: CGPoint(x: 200 - statsSz.width / 2, y: 275), withAttributes: statsAttrs)

                if let qr = self.qrImage(from: profileURL) {
                    qr.draw(in: CGRect(x: 152, y: 310, width: 96, height: 96))
                }
                let appFont = UIFont.boldSystemFont(ofSize: 16)
                let appAttrs: [NSAttributedString.Key: Any] = [.font: appFont, .foregroundColor: UIColor.systemBlue]
                let appText = "World Arena Capitals"
                let appSz = appText.size(withAttributes: appAttrs)
                (appText as NSString).draw(at: CGPoint(x: 200 - appSz.width / 2, y: 425), withAttributes: appAttrs)
                let urlFont = UIFont.systemFont(ofSize: 12)
                let urlAttrs: [NSAttributedString.Key: Any] = [.font: urlFont, .foregroundColor: UIColor.darkGray]
                let urlText = "capital.worldarena.games"
                let urlSz = urlText.size(withAttributes: urlAttrs)
                (urlText as NSString).draw(at: CGPoint(x: 200 - urlSz.width / 2, y: 455), withAttributes: urlAttrs)
            }
            completion(image)
        }
    }

    private func qrImage(from string: String) -> UIImage? {
        guard let filter = CIFilter(name: "CIQRCodeGenerator") else { return nil }
        filter.setValue(Data(string.utf8), forKey: "inputMessage")
        let transform = CGAffineTransform(scaleX: 10, y: 10)
        guard let output = filter.outputImage?.transformed(by: transform),
              let cgImage = CIContext().createCGImage(output, from: output.extent) else { return nil }
        return UIImage(cgImage: cgImage)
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
        return "https://capital.worldarena.games/profile/\(username.uppercased().replacingOccurrences(of: " ", with: ""))"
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
