import XCTest

final class PopupPresentationUITests: XCTestCase {
    @MainActor
    func testGuideQueuesReminderInBothThemes() throws {
        for theme in ["dark", "light"] {
            let app = XCUIApplication()
            app.launchArguments = ["UITesting", "UITestingTour", "PopupContrastQA", "-education.gentleStart", "NO", "-onboarding.hasCompletedFullScreen.v2", "YES", "-selectedLanguage", "uk", "-selectedTheme", theme, "-AppleInterfaceStyle", theme == "dark" ? "Dark" : "Light"]
            app.launch()
            let next = app.buttons["guide.next"]
            XCTAssertTrue(next.waitForExistence(timeout: 30))
            XCTAssertFalse(app.buttons["nudge.continue"].exists)
            for step in 0..<5 {
                XCTAssertTrue(next.isHittable)
                XCTAssertLessThan(next.frame.maxY, app.frame.maxY - 15)
                if step == 3 {
                    let shot = XCTAttachment(screenshot: app.screenshot())
                    shot.name = "guide-\(theme)"; shot.lifetime = .keepAlways; add(shot)
                }
                next.tap()
            }
            let dismiss = app.buttons["nudge.continue"]
            XCTAssertTrue(dismiss.waitForExistence(timeout: 5))
            XCTAssertTrue(dismiss.isHittable)
            XCTAssertFalse(next.exists)
            let shot = XCTAttachment(screenshot: app.screenshot())
            shot.name = "reminder-\(theme)"; shot.lifetime = .keepAlways; add(shot)
            dismiss.tap()
            XCTAssertFalse(dismiss.exists)
            app.terminate()
        }
    }
}
