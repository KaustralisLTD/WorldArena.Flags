import Foundation

/// Durable core progress, independent of email/marketing consent. The full calendar
/// remains on disk even after acknowledgement; retries never consume freezes or XP.
struct ProgressSnapshot: Codable, Equatable {
    var playedDates: [String]
    var frozenDates: [String]
    var streak: Int
    var totalGamesPlayed: Int
    var xp: Int
    var timezone: String
}

struct ProgressEnvelope: Codable {
    let deviceID: String
    let revision: Int
    let progress: ProgressSnapshot
}

@MainActor
struct ProgressSyncStore {
    let defaults: UserDefaults
    private func key(_ owner: String) -> String { "progress.calendar.v1." + owner }
    func saved(owner: String) -> ProgressEnvelope? {
        guard let data = defaults.data(forKey: key(owner)) else { return nil }
        return try? JSONDecoder().decode(ProgressEnvelope.self, from: data)
    }
    func capture(_ progress: ProgressSnapshot, owner: String) {
        let old = saved(owner: owner)
        guard old?.progress != progress else { return }
        let envelope = ProgressEnvelope(deviceID: old?.deviceID ?? UUID().uuidString,
            revision: (old?.revision ?? 0) + 1, progress: progress)
        guard let data = try? JSONEncoder().encode(envelope) else { return }
        defaults.set(data, forKey: key(owner))
    }
    func pending(owner: String) -> ProgressEnvelope? {
        guard let envelope = saved(owner: owner),
              defaults.integer(forKey: key(owner) + ".ack") != envelope.revision else { return nil }
        return envelope
    }
    func acknowledge(owner: String, revision: Int) {
        // A response for an older upload must not clear days recorded during that upload.
        guard saved(owner: owner)?.revision == revision else { return }
        defaults.set(revision, forKey: key(owner) + ".ack")
    }
}

@MainActor
enum ProgressHistorySync {
    private static let store = ProgressSyncStore(defaults: .standard)
    private static var task: Task<Void, Never>?
    private static var retrySeconds: UInt64 = 2

    static func capture(_ profile: UserProfile) {
        guard let owner = AuthService.shared.authUsername, !owner.isEmpty else { return }
        store.capture(ProgressSnapshot(playedDates: profile.playedDates.sorted(),
            frozenDates: profile.frozenDates.sorted(), streak: profile.streak,
            totalGamesPlayed: profile.totalGamesPlayed, xp: profile.xp,
            timezone: TimeZone.current.identifier), owner: owner)
        schedule()
    }

    static func schedule() {
        guard task == nil else { return }
        task = Task { @MainActor in
            try? await Task.sleep(nanoseconds: retrySeconds * 1_000_000_000)
            let retry = await upload()
            task = nil
            if retry { retrySeconds = min(60, retrySeconds * 2); schedule() }
            else { retrySeconds = 2 }
        }
    }

    static func resume() {
        // Includes first-time offline guests: their local profile stays intact until
        // their persistent anonymous server session can be created.
        Task { @MainActor in
            if !AuthService.shared.isAuthenticated {
                try? await AuthService.shared.ensureGuestSession()
            }
            capture(UserProfile.shared)
        }
    }

    private struct Receipt: Decodable { let revision: Int }
    private static func upload() async -> Bool {
        guard NetworkMonitor.shared.isConnected else { return false }
        guard let owner = AuthService.shared.authUsername,
              let token = AuthService.shared.authToken,
              let envelope = store.pending(owner: owner) else { return false }
        var request = URLRequest(url: URL(string: "https://flags.worldarena.games/api/v1/progress/calendar")!)
        request.httpMethod = "POST"
        request.timeoutInterval = 20
        request.setValue("Bearer " + token, forHTTPHeaderField: "Authorization")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try? JSONEncoder().encode(envelope)
        do {
            let (data, response) = try await URLSession.shared.data(for: request)
            guard AuthService.shared.authUsername == owner, AuthService.shared.authToken == token else { return true }
            guard (response as? HTTPURLResponse)?.statusCode == 200,
                  let receipt = try? JSONDecoder().decode(Receipt.self, from: data),
                  receipt.revision == envelope.revision else { return true }
            store.acknowledge(owner: owner, revision: receipt.revision)
            return store.pending(owner: owner) != nil
        } catch { return true }
    }
}
