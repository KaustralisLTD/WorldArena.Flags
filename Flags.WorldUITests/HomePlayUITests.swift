import XCTest
final class HomePlayUITests: XCTestCase {
    @MainActor
    func testHomePlayImmediatelyOpensQuestionInUkrainian() {
        continueAfterFailure = false
        let app = XCUIApplication()
        let setup = #"{"playMode":"classic","difficulty":"easy","gameMode":20,"regions":["Europe"]}"#
        let prefs = "<" + setup.utf8.map { String(format: "%02x", $0) }.joined() + ">"
        app.launchArguments = ["-game.classic.setup.prefs.v1", prefs] + ["-onboarding.hasCompletedFullScreen.v2", "YES", "-guide.completed", "YES",
                               "-guide.pending", "NO", "-game.lives.current", "1", "-game.lives.lastRefillAt", String(Date().timeIntervalSince1970), "-selectedTheme", "dark", "-selectedLanguage", "uk", "-AppleLanguages", "(uk)", "-AppleLocale", "uk_UA"]
        app.launch()
        let play = app.buttons["home.play"].firstMatch
        XCTAssertTrue(play.waitForExistence(timeout: 30))
        XCTAssertTrue(play.isEnabled)
        let settings = app.buttons["home.quickSettings"]
        XCTAssertTrue(settings.waitForExistence(timeout: 5))
        XCTAssertTrue(settings.label.contains("Європа"), settings.label)
        XCTAssertTrue(settings.label.contains("Легкий"), settings.label)
        play.tap()
        let answer = app.buttons.matching(NSPredicate(format: "identifier BEGINSWITH %@", "quiz.answer.")).firstMatch
        let opened = answer.waitForExistence(timeout: 8)
        let shot = XCTAttachment(screenshot: app.screenshot())
        shot.name = "home-uk-after-play"
        shot.lifetime = .keepAlways
        add(shot)
        XCTAssertTrue(opened)
        XCTAssertTrue(answer.isHittable)
        app.buttons["Вихід"].firstMatch.tap()
        app.alerts.buttons["Так"].firstMatch.tap()
        XCTAssertTrue(play.waitForExistence(timeout: 5))
        play.tap()
        XCTAssertTrue(answer.waitForExistence(timeout: 5))
    }

}
