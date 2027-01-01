import Foundation
import LocalAuthentication

/// Данные для восстановления сессии по биометрии после выхода (хранятся в Keychain).
private struct BiometricRestoreData: Codable {
    let token: String
    let email: String
    let username: String
}

@MainActor
final class AuthService: ObservableObject {
    static let shared = AuthService()

    @Published private(set) var requiresReauthentication = false
    @Published private(set) var isAuthenticated = false
    @Published private(set) var isGuestMode = true
    @Published private(set) var authEmail: String?
    @Published private(set) var authUsername: String?
    @Published private(set) var lastLoginAt: Date?
    @Published var biometricEnabled = false {
        didSet {
            defaults.set(biometricEnabled, forKey: Self.biometricEnabledKey)
            if biometricEnabled, let t = authToken, let e = authEmail, let u = authUsername {
                saveBiometricRestore(token: t, email: e, username: u)
            } else if !biometricEnabled {
                KeychainStorage.remove(forKey: Self.biometricRestoreKey)
            }
        }
    }

    private(set) var authToken: String?

    private static let tokenKey = "auth.token.v1"
    private static let emailKey = "auth.email.v1"
    private static let usernameKey = "auth.username.v1"
    private static let lastLoginAtKey = "auth.lastLoginAt.v1"
    private static let biometricEnabledKey = "auth.biometric.enabled.v1"
    private static let biometricRestoreKey = "auth.biometric.restore.v1"

    private struct RememberedLogin: Codable { let provider: String; let username: String }
    private static let rememberedLoginKey = "auth.remembered-login.v1"
    @Published private(set) var rememberedProvider: String?
    @Published private(set) var rememberedUsername: String?

    private func rememberLogin(provider: String) {
        guard authUsername != nil else { return }
        rememberedProvider = provider; rememberedUsername = UserProfile.shared.publicName
        if let data = try? JSONEncoder().encode(RememberedLogin(provider: provider, username: UserProfile.shared.publicName)) {
            _ = KeychainStorage.save(data: data, forKey: Self.rememberedLoginKey)
        }
    }

    private let defaults: UserDefaults

    init(defaults: UserDefaults = .standard) {
        self.defaults = defaults
        if let data = KeychainStorage.load(forKey: Self.rememberedLoginKey),
           let saved = try? JSONDecoder().decode(RememberedLogin.self, from: data) {
            rememberedProvider = saved.provider; rememberedUsername = saved.username
        }
        requiresReauthentication = defaults.bool(forKey: "auth.requiresReauthentication")
        authToken = defaults.string(forKey: Self.tokenKey)
        authEmail = defaults.string(forKey: Self.emailKey)
        authUsername = defaults.string(forKey: Self.usernameKey)
        lastLoginAt = defaults.object(forKey: Self.lastLoginAtKey) as? Date
        biometricEnabled = defaults.bool(forKey: Self.biometricEnabledKey)
        isAuthenticated = (authToken?.isEmpty == false)
        isGuestMode = !isAuthenticated || UserDefaults.standard.bool(forKey: "auth.networkGuest.v1")
    }

    /// Есть ли сохранённые данные для входа по биометрии (после выхода).
    var hasBiometricRestoreAvailable: Bool {
        !requiresReauthentication && biometricEnabled && loadBiometricRestore() != nil
    }

    private func saveBiometricRestore(token: String, email: String, username: String) {
        let data = BiometricRestoreData(token: token, email: email, username: username)
        guard let encoded = try? JSONEncoder().encode(data) else { return }
        _ = KeychainStorage.save(data: encoded, forKey: Self.biometricRestoreKey)
    }

    private func loadBiometricRestore() -> BiometricRestoreData? {
        guard let data = KeychainStorage.load(forKey: Self.biometricRestoreKey),
              let decoded = try? JSONDecoder().decode(BiometricRestoreData.self, from: data) else { return nil }
        return decoded
    }

    private var guestSessionTask: Task<Void, Error>?

    /// A guest has a server session, but no Apple/Google/email account is required.
    func ensureGuestSession() async throws {
        if isAuthenticated && !isGuestMode { return }
        if isAuthenticated, let lastLoginAt, (0..<(24 * 3600)).contains(Date().timeIntervalSince(lastLoginAt)) { return }
        if let task = guestSessionTask { return try await task.value }
        let task = Task { @MainActor in
            let key = "guest.network.credential.v1"
            let credential: String
            if let data = KeychainStorage.load(forKey: key), let stored = String(data: data, encoding: .utf8) {
                credential = stored
            } else {
                credential = (UUID().uuidString + UUID().uuidString).replacingOccurrences(of: "-", with: "").lowercased()
                guard KeychainStorage.save(data: Data(credential.utf8), forKey: key) else {
                    throw DuelAPIError.invalidResponse
                }
            }
            let response = try await DuelAPIService.shared.openGuestSession(credential: credential)
            // Do not overwrite an account if sign-in completed while the guest request was in flight.
            guard !self.isAuthenticated || self.isGuestMode else { return }
            self.applyAuth(response: response, guest: true)
        }
        guestSessionTask = task
        defer { guestSessionTask = nil }
        try await task.value
    }

    func register(email: String, password: String, username: String?) async throws {
        let locale = LocalizationManager.shared.apiLanguageCode
        let result = try await DuelAPIService.shared.authRegister(email: email, password: password, username: username, localeCode: locale)
        applyAuth(response: result)
        rememberLogin(provider: "email")
        if result.awardedRegistrationBonus {
            UserProfile.shared.addFBucks(3, reason: .registrationBonus)
        }
    }

    func login(email: String, password: String) async throws {
        let result = try await DuelAPIService.shared.authLogin(email: email, password: password)
        applyAuth(response: result)
        rememberLogin(provider: "email")
    }

    func loginWithSocial(provider: String, identityToken: String, displayName: String?, intent: String = "create") async throws {
        let result = try await DuelAPIService.shared.authSocialLogin(
            provider: provider, identityToken: identityToken, displayName: displayName,
            intent: intent, token: (intent == "link" || isGuestMode) ? authToken : nil,
            localeCode: LocalizationManager.shared.apiLanguageCode)
        applyAuth(response: result)
        rememberLogin(provider: provider)
        if result.awardedRegistrationBonus == true {
            UserProfile.shared.addFBucks(3, reason: .registrationBonus)
        }
    }

    func changePassword(currentPassword: String, newPassword: String) async throws {
        guard let token = authToken else {
            throw NSError(domain: "auth", code: 401, userInfo: [NSLocalizedDescriptionKey: "Unauthorized"])
        }
        let locale = LocalizationManager.shared.apiLanguageCode
        try await DuelAPIService.shared.authChangePassword(token: token, currentPassword: currentPassword, newPassword: newPassword, localeCode: locale)
    }

    /// Возвращает true, если письмо с кодом отправлено; false — аккаунта с таким email нет.
    func requestPasswordReset(email: String) async throws -> Bool {
        try await DuelAPIService.shared.authRequestPasswordReset(email: email)
    }

    func confirmPasswordReset(email: String, code: String, newPassword: String) async throws {
        let locale = LocalizationManager.shared.apiLanguageCode
        try await DuelAPIService.shared.authConfirmPasswordReset(email: email, code: code, newPassword: newPassword, localeCode: locale)
    }

    func logoutToGuest() {
        authToken = nil
        authEmail = nil
        authUsername = nil
        isAuthenticated = false
        isGuestMode = true
        defaults.removeObject(forKey: Self.tokenKey)
        defaults.removeObject(forKey: Self.emailKey)
        defaults.removeObject(forKey: Self.usernameKey)
        // Keychain с данными для биометрии не удаляем — при следующем входе будет опция «Вход по биометрии»
    }

    /// Вход по биометрии: проверка лица/пальца, затем восстановление сессии из Keychain (работает и после выхода).
    func unlockWithBiometrics() async -> Bool {
        guard biometricEnabled, !requiresReauthentication else { return false }
        let context = LAContext()
        var error: NSError?
        guard context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error) else {
            return false
        }
        let reason = LocalizationManager.shared.localizedString("Biometric login prompt")
        let success = await withCheckedContinuation { (continuation: CheckedContinuation<Bool, Never>) in
            context.evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, localizedReason: reason) { ok, _ in
                Task { @MainActor in
                    continuation.resume(returning: ok)
                }
            }
        }
        guard success else { return false }
        if let token = authToken, !token.isEmpty {
            return true
        }
        guard let restore = loadBiometricRestore() else { return false }
        authToken = restore.token
        authEmail = restore.email
        authUsername = restore.username
        let now = Date()
        lastLoginAt = now
        isAuthenticated = true
        isGuestMode = false
        defaults.set(restore.token, forKey: Self.tokenKey)
        defaults.set(restore.email, forKey: Self.emailKey)
        defaults.set(restore.username, forKey: Self.usernameKey)
        defaults.set(now, forKey: Self.lastLoginAtKey)
        UserProfile.shared.username = restore.username
        UserProfile.shared.saveToStorage()
        return true
    }

    /// A delayed response from an older login must not invalidate a new session.
    func rejectSession(token: String) {
        guard token == authToken else { return }
        requiresReauthentication = true
        defaults.set(true, forKey: "auth.requiresReauthentication")
    }

    func requireFriendAccount() async throws -> String {
        if !isAuthenticated { try await ensureGuestSession() }
        guard let owner = authUsername, isAuthenticated, !owner.isEmpty else { throw DuelAPIError.invalidResponse }
        return owner
    }

    private func applyAuth(response: AuthResponse, guest: Bool = false) {
        UserDefaults.standard.set(guest, forKey: "auth.networkGuest.v1")
        requiresReauthentication = false
        defaults.set(false, forKey: "auth.requiresReauthentication")
        authToken = response.token
        authEmail = response.user.email
        authUsername = response.user.username
        let now = Date()
        lastLoginAt = now
        isAuthenticated = true
        isGuestMode = guest

        defaults.set(response.token, forKey: Self.tokenKey)
        defaults.set(response.user.email, forKey: Self.emailKey)
        defaults.set(response.user.username, forKey: Self.usernameKey)
        defaults.set(now, forKey: Self.lastLoginAtKey)
        if let friendCode = response.user.friendCode {
            UserDefaults.standard.set(response.user.username, forKey: "user.serverFriendCode.owner")
            defaults.set(friendCode, forKey: "user.serverFriendCode")
        }
        if biometricEnabled && !guest {
            saveBiometricRestore(token: response.token, email: response.user.email ?? "", username: response.user.username)
        }

        UserProfile.shared.username = response.user.username
        UserProfile.shared.rememberPublicName(response.user.displayName, owner: response.user.username)
        UserProfile.shared.saveToStorage()
    }
}

