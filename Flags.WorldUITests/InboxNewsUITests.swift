import XCTest
final class InboxNewsUITests: XCTestCase {
    @MainActor func testCaptureLocalizedMapSettings() {
        let languages = ["ar","bn","ca","cs","de","el","en","es","fil","fr","hi","hu","id","it","ja","ko","nl","pl","pt-BR","ro","ru","sv","ta","te","th","tr","uk","vi","zh-Hans","zh-Hant"]
        for language in languages {
            let app = XCUIApplication()
            app.launchArguments = ["UITesting", "NewsMapSettingsQA", "-selectedLanguage", language, "-selectedTheme", "light", "-facts.map", "NO"]
            app.launch()
            let toggle = app.switches["facts.map.toggle"]
            XCTAssertTrue(toggle.waitForExistence(timeout: 30), language)
            XCTAssertTrue(toggle.isHittable, language)
            XCTAssertEqual(toggle.value as? String, "0", language)
            let shot = XCTAttachment(screenshot: app.descendants(matching: .any).matching(identifier: "facts.settings.form").firstMatch.screenshot())
            shot.name = "map-guide-" + language
            shot.lifetime = .keepAlways
            add(shot)
            app.terminate()
        }
    }

    @MainActor func testNewsOpensMapSettingsAndPersistsToggle() throws {
        let app = XCUIApplication()
        app.launchArguments = ["UITesting", "InboxNewsQA", "NewsResetMapQA", "-selectedLanguage", "en"]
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
        // SwiftUI exposes the entire labeled row as the switch element.
        // Tap the actual control at the trailing edge, rather than the row label.
        toggle.coordinate(withNormalizedOffset: CGVector(dx: 0.9, dy: 0.5)).tap()
        XCTAssertEqual(toggle.value as? String,"1")
        app.buttons["facts.settings.done"].tap()
        button.tap()
        XCTAssertTrue(toggle.waitForExistence(timeout:5))
        XCTAssertEqual(toggle.value as? String,"1")
        let shot=XCTAttachment(screenshot:app.screenshot());shot.name="news-map-settings";shot.lifetime = .keepAlways;add(shot)
    }
}
