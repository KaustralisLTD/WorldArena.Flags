import Foundation

let start = Date(timeIntervalSince1970: 1_790_000_000)
let week = PremiumWeeklyRewards.week
func date(_ days: Double) -> Date { start.addingTimeInterval(days * 86400) }
func coverage(_ startDay: Double, _ endDay: Double) -> PremiumWeeklyRewards.Coverage { .init(start: date(startDay), end: date(endDay)) }
var state = PremiumWeeklyRewards.State(enrolledAt: start)
func expect(_ actual: [Int], _ expected: [Int], _ message: String) {
    precondition(actual == expected, "\(message): \(actual) != \(expected)")
}
expect(PremiumWeeklyRewards.dueWeeks(state: state, coverage: [coverage(0,30)], now: date(7).addingTimeInterval(-1)), [], "No early bonus")
expect(PremiumWeeklyRewards.dueWeeks(state: state, coverage: [coverage(0,30)], now: date(7)), [0], "Exact 7 days")
expect(PremiumWeeklyRewards.dueWeeks(state: state, coverage: [coverage(0,30)], now: date(28)), [0,1,2,3], "Catch up while app was closed")
state.creditedWeeks = [0,1]
expect(PremiumWeeklyRewards.dueWeeks(state: state, coverage: [coverage(0,30)], now: date(28)), [2,3], "Do not award twice")
let restored = try JSONDecoder().decode(PremiumWeeklyRewards.State.self, from: JSONEncoder().encode(state))
expect(PremiumWeeklyRewards.dueWeeks(state: restored, coverage: [coverage(0,30)], now: date(14)), [], "Receipts survive persistence")
state.creditedWeeks = []
expect(PremiumWeeklyRewards.dueWeeks(state: state, coverage: [coverage(0,3),coverage(3,10)], now: date(7)), [0], "Renewal or upgrade coverage joins")
expect(PremiumWeeklyRewards.dueWeeks(state: state, coverage: [coverage(0,3),coverage(4,21)], now: date(21)), [1,2], "Unsubscribed gap earns no reward")
expect(PremiumWeeklyRewards.dueWeeks(state: state, coverage: [coverage(0,7)], now: date(21)), [0], "No earnings after expiration")
expect(PremiumWeeklyRewards.dueWeeks(state: state, coverage: [], now: date(21)), [], "No verified entitlement")
expect(PremiumWeeklyRewards.dueWeeks(state: state, coverage: [coverage(0,7)], now: date(-1)), [], "Clock rollback")
expect(PremiumWeeklyRewards.dueWeeks(state: state, coverage: [coverage(0,14),coverage(0,14)], now: date(14)), [0,1], "Overlapping monthly/yearly coverage")
print("PASS: 11 weekly reward policy checks")
