import XCTest
@testable import World_Arena__Flags

@MainActor final class MapStudyPauseTests: XCTestCase {
    func testTransitionWaitsForMapAndKeepsRemainingDelay() async throws {
        let state = GameState()
        state.setStudyingMap(true)
        var advanced = false
        let transition = Task { @MainActor in
            try await state.waitForAnswerTransition(nanoseconds: 300_000_000)
            advanced = true
        }
        try await Task.sleep(nanoseconds: 600_000_000)
        XCTAssertFalse(advanced, "An open atlas must block the transition beyond its normal delay")
        state.setStudyingMap(false)
        try await Task.sleep(nanoseconds: 100_000_000)
        XCTAssertFalse(advanced, "Closing the atlas must preserve the remaining answer delay")
        try await transition.value
        XCTAssertTrue(advanced)
    }

    func testCancelledTransitionNeverAdvancesAfterMapCloses() async throws {
        let state = GameState()
        state.setStudyingMap(true)
        var advanced = false
        let transition = Task { @MainActor in
            try await state.waitForAnswerTransition(nanoseconds: 100_000_000)
            advanced = true
        }
        transition.cancel()
        state.setStudyingMap(false)
        do { try await transition.value; XCTFail("Expected cancellation") } catch is CancellationError { } catch { XCTFail("Unexpected error") }
        XCTAssertFalse(advanced)
    }

    func testAnsweredQuestionCannotAdvanceWhileStudyingMap() async throws {
        let state = GameState()
        state.selectedPlayMode = .classic
        state.initialQuestionsCount = 2
        state.currentQuestion = 0
        let country = Country(id: "UKR", name: .init(common: "Ukraine", official: "Ukraine", nativeName: nil),
                              flagURL: URL(string: "https://flagcdn.com/w320/ua.png")!, region: "Europe",
                              subregion: nil, capital: ["Kyiv"], population: 1, area: nil, translations: nil)
        state.currentFlag = country
        state.options = [country]
        let model = GameViewModel(gameState: state)
        defer { model.cancelPendingWork(); state.stopQuestionTimer(); state.stopTimer() }
        model.selectAnswer(country)
        state.setStudyingMap(true)
        try await Task.sleep(nanoseconds: 3_500_000_000)
        XCTAssertEqual(state.currentQuestion, 0)
        XCTAssertTrue(model.isShowingInfo)
        XCTAssertFalse(model.showingGameOver)
        state.setStudyingMap(false)
        try await Task.sleep(nanoseconds: 3_500_000_000)
        XCTAssertEqual(state.currentQuestion, 1)
    }

    func testResetClearsMapPause() {
        let state = GameState()
        state.setStudyingMap(true)
        state.resetGameState()
        XCTAssertFalse(state.isStudyingMap)
    }
}
