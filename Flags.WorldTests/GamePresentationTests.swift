import XCTest
@testable import World_Arena__Flags

@MainActor
final class GamePresentationTests: XCTestCase {
    func testClassicStartDoesNotRunClockOrChargeLivesBeforePresentation() async throws {
        let defaults = UserDefaults.standard
        let keys = ["game.classic.setup.prefs.v1", "game.lives.current", "game.lives.lastRefillAt"]
        let previous = keys.map { defaults.object(forKey: $0) }
        defer { for (key, value) in zip(keys, previous) { defaults.set(value, forKey: key) } }
        defaults.set(1, forKey: keys[1])
        defaults.set(Date().timeIntervalSince1970, forKey: keys[2])
        let state = GameState()
        defer { state.resetGameState() }
        state.selectedPlayMode = .classic
        state.selectedRegions = [.europe]
        state.selectedDifficulty = .easy
        await state.startNewGameWithCurrentRegions(fromHome: true)
        XCTAssertTrue(state.presentsGameOverHome)
        XCTAssertTrue(state.isNavigatingToGame)
        XCTAssertNotNil(state.currentFlag)
        XCTAssertFalse(state.options.isEmpty)
        try await Task.sleep(nanoseconds: 46_000_000_000)
        XCTAssertFalse(state.isQuestionTimerActive)
        XCTAssertEqual(state.elapsedTime, 0)
        XCTAssertEqual(state.lives, 1)
        XCTAssertFalse(state.requestOutOfLivesAlert)
        state.setGameScreenActive(true)
        XCTAssertTrue(state.isQuestionTimerActive)
        try await Task.sleep(nanoseconds: 350_000_000)
        XCTAssertGreaterThan(state.elapsedTime, 0)
        XCTAssertLessThan(state.questionTimeLeft, 45)
        state.setGameScreenActive(false)
        let remaining = state.questionTimeLeft
        let elapsed = state.elapsedTime
        try await Task.sleep(nanoseconds: 350_000_000)
        XCTAssertEqual(state.elapsedTime, elapsed)
        XCTAssertEqual(state.questionTimeLeft, remaining)
        state.setGameScreenActive(true)
        XCTAssertTrue(state.isQuestionTimerActive)
        XCTAssertEqual(state.questionTimeLeft, remaining, accuracy: 0.1)
        state.stopQuestionTimer()
        state.setGameScreenActive(false)
        state.setGameScreenActive(true)
        XCTAssertFalse(state.isQuestionTimerActive, "An answered question must stay stopped")
        XCTAssertEqual(state.lives, 1)
    }
}
