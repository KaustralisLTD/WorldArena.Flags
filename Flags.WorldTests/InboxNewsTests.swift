import XCTest
@testable import World_Arena__Flags
final class InboxNewsTests: XCTestCase {
    func testChineseLanguageAliasesAndFallback() {
        let make: (String) -> InboxNews.Copy = { text in .init(title: text, body: text, button: text, imageAlt: text, imagePath: "/news/map-guide-v1/en.png") }
        let news = InboxNews(action: "country-facts-settings", copy: ["en": make("English"), "zh-Hans": make("简体"), "zh-Hant": make("繁體"), "pt-BR": make("Português")])
        XCTAssertEqual(news.localized("zh")?.title, "简体")
        XCTAssertEqual(news.localized("zh-Hans")?.title, "简体")
        XCTAssertEqual(news.localized("zh-Hant")?.title, "繁體")
        XCTAssertEqual(news.localized("pt_BR")?.title, "Português")
        XCTAssertEqual(news.localized("unknown")?.title, "English")
    }
    func testImageCannotEscapeNewsAssets() {
        let news = InboxNews(action: "country-facts-settings", copy: [:])
        for path in ["https://example.com/x.png", "/news/../x.png", "/news/%2e%2e/x.png", "/news/x.png?token=1"] {
            let copy = InboxNews.Copy(title: "", body: "", button: "", imageAlt: "", imagePath: path)
            XCTAssertNil(news.imageURL(for: copy))
        }
    }
}
