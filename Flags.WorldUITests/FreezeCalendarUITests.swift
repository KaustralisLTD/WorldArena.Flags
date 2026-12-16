import XCTest

final class FreezeCalendarUITests: XCTestCase {
    func testBuyFreezeConfirmsOnceAndLocksAtCapacity() {
        let app = XCUIApplication()
        app.launchArguments = ["UITesting", "FreezeCalendarQA", "FreezePurchaseQA", "-selectedLanguage", "uk"]
        app.launch()
        let buy = app.buttons["streak.freeze.buy"]
        XCTAssertTrue(buy.waitForExistence(timeout: 20))
        for _ in 0..<4 where !buy.isHittable { app.scrollViews.firstMatch.swipeUp() }
        XCTAssertTrue(buy.isEnabled)
        buy.tap()
        XCTAssertTrue(app.buttons["Заморозку придбано"].waitForExistence(timeout: 1))
        let shot = XCTAttachment(screenshot: app.screenshot())
        shot.name = "freeze-purchased"
        shot.lifetime = .keepAlways
        add(shot)
        XCTAssertEqual(app.staticTexts["streak.freeze.inventory"].label, "3 / 3")
        XCTAssertTrue(app.staticTexts["F-Bucks: 20"].exists)
        XCTAssertTrue(app.buttons["Заморозку придбано"].waitForNonExistence(timeout: 4))
        XCTAssertFalse(buy.isEnabled)
    }
    func testRepairTwoMissedDaysFromCalendar() {
        let app = XCUIApplication()
        app.launchArguments = ["UITesting", "FreezeCalendarQA", "-selectedLanguage", "uk"]
        app.launch()
        let scroll = app.scrollViews.firstMatch
        let cal = Calendar.current
        let dates = [-2,-1].map { cal.component(.day, from: cal.date(byAdding:.day,value:$0,to:Date())!) }
        for (index,day) in dates.enumerated() {
            let date = app.buttons["streak.calendar.day.\(day)"]
            XCTAssertTrue(date.waitForExistence(timeout:15))
            for _ in 0..<4 where !date.isHittable { scroll.swipeDown() }
            date.tap()
            let repair = app.buttons["streak.freeze.repair_day"]
            for _ in 0..<4 where !repair.isHittable { scroll.swipeUp() }
            XCTAssertTrue(repair.isHittable)
            if index == 0 { let shot=XCTAttachment(screenshot:app.screenshot());shot.name="freeze-before";shot.lifetime = .keepAlways;add(shot) }
            repair.tap()
            XCTAssertEqual(app.staticTexts["streak.freeze.inventory"].label,"\(2-index) / 3")
        }
        scroll.swipeDown()
        let shot=XCTAttachment(screenshot:app.screenshot());shot.name="freeze-after";shot.lifetime = .keepAlways;add(shot)
        XCTAssertTrue(app.staticTexts["41"].exists)
    }
    func testRestoreThirtyMissedDaysForThreeFreezes() {
        let app = XCUIApplication()
        app.launchArguments = ["UITesting", "FreezeCalendarQA", "FreezeLongGapQA", "-selectedLanguage", "uk"]
        app.launch()
        let restore = app.buttons["streak.freeze.restore_all"]
        XCTAssertTrue(restore.waitForExistence(timeout: 20))
        for _ in 0..<5 where !restore.isHittable { app.scrollViews.firstMatch.swipeUp() }
        XCTAssertTrue(restore.isEnabled)
        let before=XCTAttachment(screenshot:app.screenshot());before.name="restore-all-before";before.lifetime = .keepAlways;add(before)
        restore.tap()
        XCTAssertEqual(app.staticTexts["streak.freeze.inventory"].label,"0 / 3")
        XCTAssertFalse(restore.exists)
        app.scrollViews.firstMatch.swipeDown()
        XCTAssertTrue(app.staticTexts["41"].exists)
        let after=XCTAttachment(screenshot:app.screenshot());after.name="restore-all-after";after.lifetime = .keepAlways;add(after)
    }

}
