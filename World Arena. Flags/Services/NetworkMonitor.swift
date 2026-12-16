import Network
import Combine

class NetworkMonitor: ObservableObject {
    static let shared = NetworkMonitor()
    private let monitor: NWPathMonitor
    private let queue = DispatchQueue(label: "NetworkMonitor")
    
    @Published var isConnected = true
    
    private init() {
        monitor = NWPathMonitor()
        monitor.pathUpdateHandler = { [weak self] path in
            DispatchQueue.main.async {
                let restored = path.status == .satisfied && self?.isConnected != true
                self?.isConnected = path.status == .satisfied
                if restored {
                    Task { @MainActor in
                        ProgressHistorySync.resume()
                        await ProgressMailSync.sync()
                        await FriendsService.shared.syncServerFriendCode(for: UserProfile.shared, maxAttempts: 1)
                    }
                }
            }
        }
        monitor.start(queue: queue)
    }
    
    deinit {
        monitor.cancel()
    }
} 