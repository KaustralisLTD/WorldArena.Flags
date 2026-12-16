import XCTest
@testable import World_Arena__Flags

@MainActor
final class FreezeRepairTests: XCTestCase {
    func testTwoPastDaysConsumeTwoOfThreeFreezesWithoutAddingGamesOrXP() {
        let p = UserProfile.shared
        let old = (p.playedDates, p.frozenDates, p.streakFreezes, p.streak, p.lastGameDate, p.joinDate, p.freezeCheckedThrough, p.streakRecoveryLostChain, p.pendingFreezeGiftID, p.streakRecoveryAwaitingPlay)
        defer {
            p.playedDates=old.0; p.frozenDates=old.1; p.streakFreezes=old.2; p.streak=old.3
            p.lastGameDate=old.4; p.joinDate=old.5; p.freezeCheckedThrough=old.6
            p.streakRecoveryLostChain=old.7; p.pendingFreezeGiftID=old.8; p.streakRecoveryAwaitingPlay=old.9
            p.saveToStorage()
        }
        let cal=Calendar.current
        let today=cal.startOfDay(for: Date())
        func day(_ offset: Int) -> Date { cal.date(byAdding:.day,value:offset,to:today)! }
        let fmt=DateFormatter(); fmt.dateFormat="yyyy-MM-dd"
        p.joinDate=day(-10); p.playedDates=Set([-5,-4,-3,0].map {fmt.string(from:day($0))})
        p.frozenDates=[]; p.streakFreezes=3; p.streak=1; p.lastGameDate=today
        p.freezeCheckedThrough=day(-1); p.streakRecoveryLostChain=3; p.pendingFreezeGiftID=nil
        let played=p.playedDates, xp=p.dailyXP
        XCTAssertTrue(p.repairWithFreeze(on:day(-2),now:today))
        XCTAssertEqual(p.streak,1)
        XCTAssertEqual(p.streakRecoveryLostChain,3)
        XCTAssertTrue(p.repairWithFreeze(on:day(-1),now:today))
        XCTAssertEqual(p.streakFreezes,1); XCTAssertEqual(p.streak,4)
        XCTAssertEqual(p.playedDates,played); XCTAssertEqual(p.dailyXP,xp)
        XCTAssertFalse(p.repairWithFreeze(on:day(-1),now:today))
        XCTAssertFalse(p.repairWithFreeze(on:today,now:today))
        XCTAssertFalse(p.repairWithFreeze(on:day(1),now:today))
        XCTAssertFalse(p.repairWithFreeze(on:day(-3),now:today))
        XCTAssertFalse(p.repairWithFreeze(on:day(-6),now:today))
        XCTAssertEqual(p.streakFreezes,1)
        p.frozenDates.remove(fmt.string(from:day(-2)))
        p.pendingFreezeGiftID="pending"
        XCTAssertFalse(p.repairWithFreeze(on:day(-2),now:today))
        p.pendingFreezeGiftID=nil
        p.streakFreezes=0
        XCTAssertFalse(p.repairWithFreeze(on:day(-2),now:today))
    }

    func testFreezeBridgesDSTAndYearBoundaryWithoutCountingAsPlayed() {
        var cal=Calendar(identifier:.gregorian); cal.timeZone=TimeZone(identifier:"Europe/Madrid")!
        let formatter=DateFormatter();formatter.calendar=cal;formatter.timeZone=cal.timeZone;formatter.dateFormat="yyyy-MM-dd"
        for (now,played,frozen) in [("2026-03-30",["2026-03-28","2026-03-30"],["2026-03-29"]),("2027-01-02",["2026-12-30","2027-01-02"],["2026-12-31","2027-01-01"])] {
            let result=StreakFreezePlan.continuousPlayedDays(through:formatter.date(from:now)!,calendar:cal,
                isPlayed:{played.contains(formatter.string(from:$0))},isFrozen:{frozen.contains(formatter.string(from:$0))})
            XCTAssertEqual(result,2)
        }
    }
    func testLongGapRestoresForExactlyThreeFreezesAndCannotBeChargedTwice() {
        withProfile { p, day, key in
            for gap in [4, 20, 45, 120, 400] {
                p.playedDates = Set([key(-gap-2), key(-gap-1), key(0)])
                p.frozenDates = []; p.streakFreezes = 3; p.streak = 1
                p.lastGameDate = day(0); p.freezeCheckedThrough = day(0)
                let games = p.totalGamesPlayed, xp = p.xp, dates = p.playedDates
                XCTAssertEqual(p.missedStreakDays(now: day(0)).count, gap)
                XCTAssertTrue(p.repairStreakWithFreezes(now: day(0)))
                XCTAssertEqual(p.streakFreezes, 0); XCTAssertEqual(p.streak, 3)
                XCTAssertEqual(p.frozenDates.count, gap)
                XCTAssertEqual(p.playedDates, dates); XCTAssertEqual(p.totalGamesPlayed, games); XCTAssertEqual(p.xp, xp)
                p.streakFreezes = 3
                XCTAssertFalse(p.repairStreakWithFreezes(now: day(0)))
                XCTAssertEqual(p.streakFreezes, 3)
            }
        }
    }

    func testAnyOldDayCanBeSelectedEvenWhenAccountJoinDateIsNewer() {
        withProfile { p, day, key in
            p.joinDate = day(-2); p.playedDates = [key(-100),key(0)]
            p.lastGameDate = day(0); p.streak = 1; p.streakFreezes = 3
            XCTAssertTrue(p.repairWithFreeze(on: day(-70), now: day(0)))
            XCTAssertTrue(p.isFrozen(day(-70))); XCTAssertEqual(p.streakFreezes, 2)
            XCTAssertFalse(p.repairWithFreeze(on: day(-70), now: day(0)))
            XCTAssertFalse(p.repairWithFreeze(on: day(-101), now: day(0)))
            XCTAssertEqual(p.streakFreezes, 2)
        }
    }

    func testBulkRepairRequiresStockAndRejectsPendingGift() {
        withProfile { p, day, key in
            p.playedDates = [key(-30),key(0)]; p.lastGameDate = day(0)
            p.streakFreezes = 2
            XCTAssertFalse(p.repairStreakWithFreezes(now: day(0)))
            XCTAssertTrue(p.frozenDates.isEmpty); XCTAssertEqual(p.streakFreezes, 2)
            p.streakFreezes = 3; p.pendingFreezeGiftID = "pending"
            XCTAssertFalse(p.repairStreakWithFreezes(now: day(0)))
            XCTAssertTrue(p.frozenDates.isEmpty); XCTAssertEqual(p.streakFreezes, 3)
        }
    }

    func testLongGapDoesNotDrainStockBeforeManualRecovery() {
        withProfile { p, day, key in
            p.playedDates = [key(-30)]; p.lastGameDate = day(-30)
            p.streak = 1; p.streakFreezes = 3; p.freezeCheckedThrough = day(-30)
            p.reconcileStreakFreezes(now: day(0))
            XCTAssertEqual(p.streakFreezes, 3); XCTAssertTrue(p.frozenDates.isEmpty)
            XCTAssertEqual(p.streak, 0)
            XCTAssertTrue(p.repairStreakWithFreezes(now: day(0)))
            XCTAssertEqual(p.streakFreezes, 0); XCTAssertEqual(p.streak, 1)
            XCTAssertEqual(p.frozenDates.count, 29)
        }
    }

    func testDelayedCompletedGameRecordsYesterdayWithoutDuplicateXPOrGames() {
        withProfile { p, day, key in
            p.playedDates = [key(-2),key(0)]; p.lastGameDate = day(0); p.streak = 1
            let xp=p.xp, games=p.totalGamesPlayed
            XCTAssertTrue(p.recordCompletedGameDay(on: day(-1), now: day(0)))
            XCTAssertTrue(p.hasPlayedOnDate(day(-1))); XCTAssertEqual(p.streak, 3)
            XCTAssertEqual(p.lastGameDate, day(0))
            XCTAssertFalse(p.recordCompletedGameDay(on: day(-1), now: day(0)))
            XCTAssertFalse(p.recordCompletedGameDay(on: day(1), now: day(0)))
            XCTAssertEqual(p.xp,xp); XCTAssertEqual(p.totalGamesPlayed,games)
        }
    }

    func testLastGameDateIsNotShownAsMissedWhenCalendarEntryIsMissing() {
        withProfile { p, day, key in
            p.playedDates = [key(-10)]; p.lastGameDate = day(-1)
            XCTAssertTrue(p.hasPlayedOnDate(day(-1)))
            XCTAssertFalse(p.canRepairWithFreeze(on: day(-1), now: day(0)))
        }
    }

    func testRecoveryPreservesLegacySeriesWithoutInventingPlayedDays() {
        withProfile { p, day, key in
            p.playedDates = [key(-30), key(0)]; p.lastGameDate = day(0)
            p.streak = 1; p.streakRecoveryLostChain = 40; p.streakFreezes = 3
            XCTAssertTrue(p.repairStreakWithFreezes(now: day(0)))
            XCTAssertEqual(p.streak, 41); XCTAssertEqual(p.playedDates.count, 2)
            XCTAssertNil(p.streakRecoveryLostChain)
        }
    }

    func testAffordableAutomaticProtectionStillWorks() {
        let cal = Calendar.current, today = Calendar.current.startOfDay(for: Date())
        let first = cal.date(byAdding: .day, value: -2, to: today)!
        let plan = StreakFreezePlan.evaluate(from: first, until: today, stock: 3,
            active: true, calendar: cal, isPlayed: {_ in false}, isFrozen: {_ in false})
        XCTAssertEqual(plan.remaining, 1); XCTAssertEqual(plan.protectedDays.count, 2)
        XCTAssertFalse(plan.broken)
    }

    func testTodayCompletionAdvancesStoredSeriesOnlyOnce() {
        withProfile { p, day, key in
            p.playedDates = [key(-1)]; p.lastGameDate = day(-1); p.streak = 40
            XCTAssertTrue(p.recordCompletedGameDay(on: day(0), now: day(0)))
            XCTAssertEqual(p.streak, 41)
            XCTAssertFalse(p.recordCompletedGameDay(on: day(0), now: day(0)))
            XCTAssertEqual(p.streak, 41)
        }
    }

    func testRepairDoesNotSkipAutomaticProtectionForTheNextMissedDay() {
        withProfile { p, day, key in
            p.playedDates = [key(-30)]; p.lastGameDate = day(-30)
            p.streak = 0; p.streakRecoveryLostChain = 1; p.streakFreezes = 3
            XCTAssertTrue(p.repairStreakWithFreezes(now: day(0)))
            p.streakFreezes = 1
            p.reconcileStreakFreezes(now: day(1))
            XCTAssertTrue(p.isFrozen(day(0)))
            XCTAssertEqual(p.streakFreezes, 0); XCTAssertEqual(p.streak, 1)
        }
    }

    func testCalendarRepairsStaleCounterWithoutSpendingFreezes() {
        withProfile { p, day, key in
            p.playedDates = Set((-8...0).map(key))
            p.lastGameDate = day(0); p.streak = 2; p.streakFreezes = 3
            let xp = p.xp, games = p.totalGamesPlayed
            p.reconcileStreakFreezes(now: day(0))
            XCTAssertEqual(p.streak, 9)
            p.reconcileStreakFreezes(now: day(0))
            p.updateStreak(now: day(0))
            XCTAssertEqual(p.streak, 9)
            XCTAssertEqual(p.streakFreezes, 3)
            XCTAssertEqual(p.xp, xp); XCTAssertEqual(p.totalGamesPlayed, games)
        }
    }

    func testExistingFreezeReconnectsHistoryEvenWhenCounterWasReset() {
        withProfile { p, day, key in
            p.playedDates = Set((-7...0).filter { $0 != -3 }.map(key))
            p.frozenDates = [key(-3)]; p.lastGameDate = day(0); p.streak = 1
            p.reconcileStreakFreezes(now: day(0))
            XCTAssertEqual(p.streak, 7)
            XCTAssertEqual(p.streakFreezes, 0)
            XCTAssertEqual(p.frozenDates, [key(-3)])
        }
    }

    func testUnprotectedGapStillBreaksTheRecordedSeries() {
        withProfile { p, day, key in
            p.playedDates = Set([-5,-4,-2,-1,0].map(key))
            p.lastGameDate = day(0); p.streak = 1
            p.reconcileStreakFreezes(now: day(0))
            XCTAssertEqual(p.streak, 3)
            XCTAssertFalse(p.isFrozen(day(-3)))
        }
    }

    func testDuplicateServerCompletionRepairsCounterWithoutNewGame() {
        withProfile { p, day, key in
            p.playedDates = Set((-8...0).map(key)); p.lastGameDate = day(0); p.streak = 2
            XCTAssertFalse(p.recordCompletedGameDay(on: day(-1), now: day(0)))
            XCTAssertEqual(p.streak, 9)
        }
    }

    func testProtectedHistoryIsNotBrokenJustBecauseCachedCounterWasZero() {
        let cal = Calendar.current, today = cal.startOfDay(for: Date())
        let yesterday = cal.date(byAdding: .day, value: -1, to: today)!
        let plan = StreakFreezePlan.evaluate(from: yesterday, until: today, stock: 0,
            active: false, calendar: cal, isPlayed: {_ in false}, isFrozen: {_ in true})
        XCTAssertFalse(plan.broken)
        XCTAssertEqual(plan.remaining, 0)
    }

    func testRepairedCounterContinuesNextDayAndPreservesLegacyHistory() {
        withProfile { p, day, key in
            p.playedDates = Set((-8 ... -1).map(key))
            p.lastGameDate = day(-1); p.streak = 2
            p.updateStreak(now: day(0))
            XCTAssertEqual(p.streak, 9)
            p.updateStreak(now: day(0))
            XCTAssertEqual(p.streak, 9)
            p.streak = 40
            p.reconcileStreakFreezes(now: day(0))
            XCTAssertEqual(p.streak, 40)
        }
    }

    func testPendingRecoveryCannotOverwriteLongerRecordedSeries() {
        withProfile { p, day, key in
            p.playedDates = Set((-8...0).map(key))
            p.lastGameDate = day(0); p.streak = 2
            p.streakRecoveryLostChain = 2; p.streakRecoveryAwaitingPlay = true
            p.updateStreak(now: day(0))
            p.applyPendingStreakRecoveryAfterGameIfNeeded()
            XCTAssertEqual(p.streak, 9)
        }
    }

    func testReloadRepairsPersistedCounterFromCalendar() {
        withProfile { p, day, key in
            p.playedDates = Set((-8...0).map(key))
            p.lastGameDate = day(0); p.streak = 2; p.streakFreezes = 3
            p.saveToStorage()
            p.reloadFromPersistence()
            XCTAssertEqual(p.streak, 9)
            XCTAssertEqual(p.streakFreezes, 3)
            p.reloadFromPersistence()
            XCTAssertEqual(p.streak, 9)
        }
    }

    func testTodayInCalendarDoesNotCountTwiceWithStaleLastGameDate() {
        withProfile { p, day, key in
            p.playedDates = Set((-8...0).map(key))
            for last: Date? in [day(-1), nil] {
                p.lastGameDate = last; p.streak = 2
                p.updateStreak(now: day(0))
                XCTAssertEqual(p.streak, 9)
                XCTAssertEqual(p.lastGameDate, day(0))
            }
        }
    }

    private func withProfile(_ test: (UserProfile, (Int) -> Date, (Int) -> String) -> Void) {
        let p=UserProfile.shared
        let old=(p.playedDates,p.frozenDates,p.streakFreezes,p.streak,p.lastGameDate,p.joinDate,p.freezeCheckedThrough,p.streakRecoveryLostChain,p.pendingFreezeGiftID,p.streakRecoveryAwaitingPlay)
        defer {
            p.playedDates=old.0;p.frozenDates=old.1;p.streakFreezes=old.2;p.streak=old.3
            p.lastGameDate=old.4;p.joinDate=old.5;p.freezeCheckedThrough=old.6
            p.streakRecoveryLostChain=old.7;p.pendingFreezeGiftID=old.8;p.streakRecoveryAwaitingPlay=old.9;p.saveToStorage()
        }
        let cal=Calendar.current,today=Calendar.current.startOfDay(for:Date())
        let fmt=DateFormatter();fmt.locale=Locale(identifier:"en_US_POSIX");fmt.calendar=Calendar(identifier:.gregorian);fmt.dateFormat="yyyy-MM-dd"
        func day(_ n:Int)->Date { cal.date(byAdding:.day,value:n,to:today)! }
        p.playedDates=[];p.frozenDates=[];p.lastGameDate=nil;p.streak=0;p.streakFreezes=0
        p.joinDate=day(-500);p.freezeCheckedThrough=today;p.pendingFreezeGiftID=nil
        p.streakRecoveryLostChain=nil;p.streakRecoveryAwaitingPlay=false
        test(p,day,{fmt.string(from:day($0))})
    }


    func testOfflineCalendarSurvivesRelaunchWithoutExpiryAndLateAcknowledgement() throws {
        let suite = "offline-calendar-test-" + UUID().uuidString
        let defaults = try XCTUnwrap(UserDefaults(suiteName: suite))
        defer { defaults.removePersistentDomain(forName: suite) }
        let store = ProgressSyncStore(defaults: defaults)
        var snapshot = ProgressSnapshot(playedDates: ["2025-01-01", "2026-12-01"],
            frozenDates: ["2026-11-30"], streak: 2, totalGamesPlayed: 9, xp: 450, timezone: "Europe/Madrid")
        store.capture(snapshot, owner: "alice")
        let first = try XCTUnwrap(store.pending(owner: "alice"))
        let relaunched = ProgressSyncStore(defaults: try XCTUnwrap(UserDefaults(suiteName: suite)))
        XCTAssertEqual(relaunched.pending(owner: "alice")?.progress, snapshot)
        store.capture(snapshot, owner: "alice")
        XCTAssertEqual(store.pending(owner: "alice")?.revision, first.revision)
        snapshot.playedDates.append("2026-12-02")
        snapshot.streak = 3
        snapshot.totalGamesPlayed += 1
        store.capture(snapshot, owner: "alice")
        store.acknowledge(owner: "alice", revision: first.revision)
        let latest = try XCTUnwrap(store.pending(owner: "alice"))
        XCTAssertEqual(latest.progress.playedDates.count, 3)
        XCTAssertEqual(latest.progress.frozenDates, ["2026-11-30"])
        XCTAssertEqual(latest.deviceID, first.deviceID)
        store.capture(snapshot, owner: "bob")
        store.acknowledge(owner: "bob", revision: 1)
        XCTAssertNotNil(store.pending(owner: "alice"))
        store.acknowledge(owner: "alice", revision: latest.revision)
        XCTAssertNil(store.pending(owner: "alice"))
        XCTAssertEqual(store.saved(owner: "alice")?.progress, snapshot)
    }

    func testSeveralOfflineDaysAndFrozenDaySurviveProfileReload() {
        let p = UserProfile.shared
        let old = (p.playedDates, p.frozenDates, p.streakFreezes, p.streak, p.lastGameDate, p.joinDate, p.freezeCheckedThrough, p.streakRecoveryLostChain, p.streakRecoveryAwaitingPlay)
        let connected = NetworkMonitor.shared.isConnected
        defer {
            p.playedDates=old.0; p.frozenDates=old.1; p.streakFreezes=old.2; p.streak=old.3
            p.lastGameDate=old.4; p.joinDate=old.5; p.freezeCheckedThrough=old.6
            p.streakRecoveryLostChain=old.7; p.streakRecoveryAwaitingPlay=old.8
            p.saveToStorage(); NetworkMonitor.shared.isConnected=connected
        }
        NetworkMonitor.shared.isConnected = false
        let calendar = Calendar.current
        let today = calendar.startOfDay(for: Date())
        func day(_ offset: Int) -> Date { calendar.date(byAdding: .day, value: offset, to: today)! }
        let formatter = DateFormatter(); formatter.dateFormat = "yyyy-MM-dd"
        p.playedDates=[]; p.frozenDates=[]; p.lastGameDate=nil; p.streak=0
        p.streakFreezes=0; p.freezeCheckedThrough=nil; p.joinDate=day(-10)
        p.streakRecoveryLostChain=nil; p.streakRecoveryAwaitingPlay=false
        p.updateStreak(now:day(-3)); p.updateStreak(now:day(-2))
        p.frozenDates.insert(formatter.string(from:day(-1)))
        p.updateStreak(now:today)
        XCTAssertEqual(p.streak,3)
        p.saveToStorage(); p.reloadFromPersistence()
        XCTAssertEqual(p.streak,3)
        XCTAssertEqual(p.playedDates.count,3)
        XCTAssertTrue(p.frozenDates.contains(formatter.string(from:day(-1))))
        p.updateStreak(now:today)
        XCTAssertEqual(p.streak,3)
        XCTAssertEqual(p.streakFreezes,0)
    }
}
