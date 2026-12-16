import XCTest
final class DiscoveryUITests: XCTestCase {
    @MainActor func testFirstLaunchGoesToPlayWithoutGuide() {
        let app = XCUIApplication()
        app.launchArguments = ["UITesting", "UITestingOnboarding", "-onboarding.hasCompletedFullScreen.v2", "NO", "-selectedLanguage", "uk", "-guide.pending", "NO"]
        app.launch()
        let answer = app.buttons["onboarding.answer.FR"]
        XCTAssertTrue(answer.waitForExistence(timeout: 30))
        answer.tap()
        let start = app.buttons["onboarding.play"]
        XCTAssertTrue(start.waitForExistence(timeout: 5))
        XCTAssertTrue(start.isHittable)
        start.tap()
        XCTAssertTrue(app.buttons["home.play"].waitForExistence(timeout: 10))
        XCTAssertFalse(app.buttons["home.challenges"].exists)
        XCTAssertFalse(app.buttons["guide.next"].waitForExistence(timeout: 3))
        let shot = XCTAttachment(screenshot: app.screenshot()); shot.name = "first-launch"; shot.lifetime = .keepAlways; add(shot)
        app.terminate()
    }
    @MainActor func testRussiaCardPreview() {
        let app = XCUIApplication()
        app.launchArguments = ["UITesting", "RussiaCardQA", "-selectedTheme", "dark"]
        app.launch()
        let map = app.descendants(matching: .any)["quiz.countryMap"].firstMatch
        XCTAssertTrue(map.waitForExistence(timeout: 20))
        let ready = XCTNSPredicateExpectation(predicate: NSPredicate(format: "value == 'ready'"), object: map)
        wait(for: [ready], timeout: 5)
        let shot = XCTAttachment(screenshot: app.screenshot())
        shot.name = "russia-card"
        shot.lifetime = .keepAlways
        add(shot)
        XCTAssertTrue(app.buttons["quiz.expandMap"].isHittable)
    }

    @MainActor func testMapExpansionAndScopes() {
        for theme in ["light", "dark"] {
            let app = XCUIApplication()
            app.launchArguments = ["UITesting", "CountryAtlasQA", "-onboarding.hasCompletedFullScreen.v2", "YES", "-selectedLanguage", "uk", "-selectedTheme", theme]
            app.launch()
            let expand = app.buttons["quiz.expandMap"]
            XCTAssertTrue(expand.waitForExistence(timeout: 30))
            expand.tap()
            let close = app.buttons["atlas.done"]
            XCTAssertTrue(close.waitForExistence(timeout: 5))
            let picker = app.segmentedControls["atlas.scope"]
            XCTAssertTrue(picker.exists)
            for index in [0, 2, 1] { picker.buttons.element(boundBy: index).tap() }
            let shot = XCTAttachment(screenshot: app.screenshot()); shot.name = "atlas-\(theme)"; shot.lifetime = .keepAlways; add(shot)
            close.tap()
            XCTAssertTrue(expand.waitForExistence(timeout: 5))
            app.terminate()
        }
    }
}
