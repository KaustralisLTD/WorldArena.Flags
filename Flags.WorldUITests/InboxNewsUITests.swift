import XCTest
final class InboxNewsUITests: XCTestCase {
    @MainActor func testNewsOpensMapSettingsAndPersistsToggle() throws {
        let app = XCUIApplication()
        app.launchArguments = ["UITesting", "InboxNewsQA", "-selectedLanguage", "en", "-facts.map", "NO"]
        let copy: [String: String] = ["title":"Explore countries on the map", "body":"Enable the map on the reverse of the quiz card.", "button":"Configure map", "imageAlt":"Map settings", "imagePath":"/news/map-guide-v1/en.png"]
        let data = try JSONSerialization.data(withJSONObject: ["action":"country-facts-settings", "copy":["en":copy]])
        app.launchEnvironment["NEWS_QA_JSON"] = String(decoding:data,as:UTF8.self)
        app.launch()
        let button = app.buttons["news.configureMap"]
        XCTAssertTrue(button.waitForExistence(timeout:30))
        button.tap()
        let toggle = app.switches["facts.map.toggle"]
        XCTAssertTrue(toggle.waitForExistence(timeout:5))
        XCTAssertEqual(toggle.value as? String,"0")
        toggle.tap()
        XCTAssertEqual(toggle.value as? String,"1")
        app.buttons["facts.settings.done"].tap()
        button.tap()
        XCTAssertTrue(toggle.waitForExistence(timeout:5))
        XCTAssertEqual(toggle.value as? String,"1")
        let shot=XCTAttachment(screenshot:app.screenshot());shot.name="news-map-settings";shot.lifetime = .keepAlways;add(shot)
    }
}
