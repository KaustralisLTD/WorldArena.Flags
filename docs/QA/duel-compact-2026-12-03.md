# Compact duel setup and news screenshots — 2026-12-03

## Implemented in both canonical apps
- Side-by-side player columns with initials, names and wins; duplicate victory tiles removed.
- Smaller header, spacing and question/time tiles; bottom actions stay fixed. Scroll remains available for accessibility text sizes.
- Flags retains creator-only region/difficulty selectors, recipient locks and start/loading guards.
- Capitals now shows region and difficulty together and uses the correct duel rule explanation in all 30 languages. Existing setup permissions are unchanged.
- Debug-only native DuelSummaryView fixture uses sample opponents/results and a visible DEMO mark; refresh is bypassed for the screenshot fixture only.

## Verification
- Flags Debug simulator build succeeded (/private/tmp/duel-compact-build.log).
- Capitals final Debug simulator build succeeded (/private/tmp/capitals-duel-compact-final.log).
- Both repositories pass git diff --check; all Capitals localization files parse.
- iPhone 16 Pro (402 × 874 pt): standard layout fits without scrolling; light/dark screenshots saved beside this document. Accessibility 2 uses the scroll fallback while actions stay visible. Flags recipient fixture hides setup menus.
- 30 screenshots captured separately in each app with simctl; no image generation or image manipulation. Manifest files record dimensions and hashes. Native view-capture helper was removed after switching to full screenshots.

## Server publication — complete
- Campaign duel-friends-v2 validated and published on both servers; duel-friends-v1 withdrawn in the same transaction, so the old campaign is not duplicated.
- All 60 public PNG responses were fetched and compared byte-for-byte with local files; server-assets JSON reports are saved beside this document.
- Destination remains friends; existing capability/build gating retained. Compatible signed-in users receive the replacement on inbox refresh; no separate push was sent.
- Both public health endpoints returned ok after publication. No server runtime/auth code was changed.

## Release boundary
These are local simulator builds. No new TestFlight build was uploaded for this UI change. Existing Flags 8.0.8 (116) / Capitals 1.1.3 (14) do not include the compact layout. The server-side news image replacement is already active independently of that next app build.

## Canonical paths
- Flags: .worktrees/flags-804-reminders-maps/World Arena. Flags
- Capitals: Capitals.Repository/ios-capitals/World Arena. Capitals

## Follow-up correction after user feedback — not yet simulator-verified
- The previous compact design left excessive blank space and Capitals still lacked editable creator controls. Both apps now share the same DuelAnnouncementView.
- Added separate Region/Difficulty menu rows with chevrons for creators, read-only lock rows for recipients, larger opponent card and metrics, and centered height-adaptive spacing.
- Capitals now awaits duel creation (preventing double starts/setting changes during submission), uses actual generated question count for small regions, and refreshes the preview count when region changes.
- Added missing Spanish/Catalan Difficulty labels. Added a Capitals UI regression test for menu edits, count/time updates and recipient locking; extended Flags visibility assertions.
- Swift syntax and localization parsing pass. These follow-up changes have NOT been built or UI-tested yet: only ~545 MiB free, user was asked to free 4–5 GB. Earlier screenshots and build success describe the previous design, not this correction. No new TestFlight upload.

## TestFlight release — 2026-12-03
- Flags 8.0.8 (117) and Capitals 1.1.3 (15): Release archives succeeded; uploads succeeded.
- Both builds VALID and IN_BETA_TESTING; internal group membership verified.
- 29 TestFlight localizations configured per build (copy prepared for 30 app languages).
- Native standalone preview used exact shared duel view with sample data. Full automated UI tests not run for these builds; device validation remains the purpose of this TestFlight release.
- Signed archives and upload logs retained in each repository artifacts directory.
