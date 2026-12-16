import XCTest
import MapKit
@testable import World_Arena__Flags

final class CountryBoundaryTests: XCTestCase {
    func testRussiaCardCacheRestoresOfflineAndSeparatesAppearanceAndSize() async throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        defer { try? FileManager.default.removeItem(at: directory) }
        let center = CLLocationCoordinate2D(latitude: 60, longitude: 100)
        let key = CardMapCache.Key(code: "RUS", center: center, width: 340, dark: true)
        let cache = CardMapCache(directory: directory)
        let first = await cache.preview(for: key)
        XCTAssertNotNil(first.rect)
        XCTAssertEqual(first.image?.size, key.size)
        let warm = await cache.preview(for: key)
        XCTAssertTrue(first === warm)
        let file = directory.appendingPathComponent(key.identifier + ".plist")
        let bytes = try Data(contentsOf: file)
        // A sentinel viewport proves the disk record was actually read rather
        // than regenerated with the same pixels. File dates can be cached.
        var record = try XCTUnwrap(PropertyListSerialization.propertyList(from: bytes, format: nil) as? [String: Any])
        record["x"] = 1234567.0
        try PropertyListSerialization.data(fromPropertyList: record, format: .binary, options: 0).write(to: file)
        let cold = await CardMapCache(directory: directory).preview(for: key)
        XCTAssertEqual(cold.image?.size, key.size)
        XCTAssertEqual(cold.rect?.minX, 1234567)
        let light = await cache.preview(for: .init(code: "RUS", center: center, width: 340, dark: false))
        XCTAssertFalse(first === light)
        let wide = await cache.preview(for: .init(code: "RUS", center: center, width: 600, dark: true))
        XCTAssertEqual(wide.image?.size.width, 600)
        try Data("invalid".utf8).write(to: file)
        let rebuilt = await CardMapCache(directory: directory).preview(for: key)
        XCTAssertNotNil(rebuilt.image)
        XCTAssertEqual(rebuilt.rect?.minX, first.rect?.minX)
        let recovered = try Data(contentsOf: file)
        let parsed = try XCTUnwrap(PropertyListSerialization.propertyList(from: recovered, format: nil) as? [String: Any])
        XCTAssertEqual(parsed["png"] as? Data, record["png"] as? Data)
    }
    func testAustraliaViewportIncludesMainlandAndTasmania() throws {
        let rect = try XCTUnwrap(CountryFactBoundaries.focusRect(polygons: CountryFactBoundaries.polygons(for: "AUS"), near: .init(latitude: -25, longitude: 133)))
        for point in [CLLocationCoordinate2D(latitude: -25, longitude: 133), .init(latitude: -42, longitude: 147)] {
            XCTAssertTrue(rect.contains(MKMapPoint(point)))
        }
        XCTAssertGreaterThan(rect.width, MKMapRect.world.width * 0.1)
        XCTAssertLessThan(rect.height, MKMapRect.world.height * 0.2)
    }
    func testFijiIncludesBothMainIslandsWithoutWorldZoom() throws {
        let rect = try XCTUnwrap(CountryFactBoundaries.focusRect(polygons: CountryFactBoundaries.polygons(for: "FJI"), near: .init(latitude: -18, longitude: 175)))
        XCTAssertTrue(rect.contains(MKMapPoint(.init(latitude: -17.8, longitude: 178))))
        XCTAssertTrue(rect.contains(MKMapPoint(.init(latitude: -16.6, longitude: 179.2))))
        XCTAssertLessThan(rect.width, MKMapRect.world.width / 8)
    }
    func testEveryCatalogCountryHasGeometryAndFiniteViewport() throws {
        let url = try XCTUnwrap(Bundle.main.url(forResource: "game_countries", withExtension: "json"))
        let countries = try XCTUnwrap(JSONSerialization.jsonObject(with: Data(contentsOf: url)) as? [[String: Any]])
        for country in countries {
            let code = try XCTUnwrap(country["cca3"] as? String)
            let coords = try XCTUnwrap(country["latlng"] as? [Double])
            let polygons = CountryFactBoundaries.polygons(for: code)
            XCTAssertFalse(polygons.isEmpty, code)
            let rect = try XCTUnwrap(CountryFactBoundaries.viewport(polygons: polygons, near: .init(latitude: coords[0], longitude: coords[1]), size: .init(width: 340, height: 130)), code)
            XCTAssertTrue(rect.width.isFinite && rect.height.isFinite && rect.width > 0 && rect.height > 0, code)
        }
    }
    func testReminderReceiptSurvivesReopeningAndIsSenderScoped() {
        let suite = "reminder-tests-" + UUID().uuidString
        let defaults = UserDefaults(suiteName: suite)!
        defer { defaults.removePersistentDomain(forName: suite) }
        let now = Date()
        FriendReminderHistory.record(sender: "Alice", recipient: "Bob", now: now, defaults: defaults)
        XCTAssertTrue(FriendReminderHistory.sentToday(sender: "alice", recipient: "bob", now: now, defaults: defaults))
        XCTAssertFalse(FriendReminderHistory.sentToday(sender: "Carol", recipient: "Bob", now: now, defaults: defaults))
        XCTAssertFalse(FriendReminderHistory.sentToday(sender: "Alice", recipient: "Bob", now: Calendar.current.date(byAdding: .day, value: 1, to: now)!, defaults: defaults))
    }
}
