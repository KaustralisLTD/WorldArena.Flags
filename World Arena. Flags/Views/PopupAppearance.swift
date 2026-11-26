import SwiftUI

/// Opaque, elevated surfaces stay distinguishable from the dimmed home screen.
struct PopupAppearance {
    let scheme: ColorScheme
    var surface: Color { scheme == .dark ? Color(red: 0.12, green: 0.14, blue: 0.20) : .white }
    var border: Color { scheme == .dark ? .white.opacity(0.28) : Color(red: 0.70, green: 0.74, blue: 0.84) }
    var dimming: Double { scheme == .dark ? 0.78 : 0.56 }
    var guideAccent: Color { scheme == .dark ? Color(red: 0.48, green: 0.72, blue: 1) : Color(red: 0.12, green: 0.32, blue: 0.78) }
    var reminderAccent: Color { scheme == .dark ? Color(red: 0.75, green: 0.63, blue: 1) : Color(red: 0.40, green: 0.24, blue: 0.78) }
    static let action = Color(red: 0.25, green: 0.28, blue: 0.84)
}
