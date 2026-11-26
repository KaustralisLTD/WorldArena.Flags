# Flags popup contrast — 2026-11-26

Ported the verified Capitals popup appearance and presentation ordering to Flags.
- Opaque surfaces, 1.5pt borders, stronger dimming, blue guide and purple reminder accents.
- Reminder has a single card and fixed action footer; tutorial spotlight aligns with its target.
- Tutorial precedes reminders; reminder precedes duel banner. Blocking overlays prevent background interaction.
- Dismissed reminders cannot immediately reappear during the read request.

## Verification
Xcode Debug build and PopupPresentationUITests.testGuideQueuesReminderInBothThemes passed on iPhone 16 Pro / iOS 18.5. The test traverses five guide steps in each theme, verifies visible actions and ordering, then dismisses the reminder. All four screenshot attachments inspected visually. DEBUG fixture uses Ukrainian and sends no real reminder.
Result: /private/tmp/flags-popup-check/Logs/Test/Test-World Arena. Flags-2026.11.26_11-58-31-+0100.xcresult

Physical-device VoiceOver and larger Dynamic Type were not tested. No TestFlight/App Store upload for this change.
