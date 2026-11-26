# Server news — preparation complete (2026-11-26)

The general-audience campaign remains a draft. A separate test campaign is deployed for the owner account only (see inbox-news-deployment.json).

## Verified

- 30 localized titles, bodies, CTA labels, image descriptions and real iOS screenshots. Both CLI previews pass with all PNG files present. Screenshots were captured from the shared settings screen in Flags; all eight settings labels were compared against Capitals for all 30 languages and match.
- Flags 8.0.7 (115): simulator build, two unit tests, screenshot test across 30 languages, and news → settings → enable Map → close → reopen → still enabled all pass.
- Capitals 1.1.2 (12): simulator build, two unit tests, and the same CTA/persistence UI test all pass.
- 10 server tests pass across both apps: validation, audience/build/capability gating, idempotence, read-state preservation, expiry/withdrawal, authentication, account isolation, existing duel-notification regression.
- Swift localization files parse; settings translations match in both apps; source checks and git diff whitespace checks pass.

Final test evidence on this Mac: `/private/tmp/flags-news-complete.xcresult`, `/private/tmp/capitals-news-complete.xcresult`, `/private/tmp/inbox-news-tests-final.log`. Captured PNGs are committed with the draft, so they do not depend on temporary test results.

## Corrections made during verification

Added six missing settings labels to 27 Capitals locales. Removed a standalone semicolon that caused the Dutch strings parser to silently stop before later translations. Normalized simplified Chinese (`zh`) to the campaign locale (`zh-Hans`). The map highlight ignores touches; the close button uses a checkmark with a localized accessibility label to fit long translations. UI tests tap the actual trailing switch control, rather than the label area exposed in the same accessibility element.

## Delivery boundary

Server-managed news uses the existing authenticated inbox, per-account read receipts and badge. The CLI validates the draft without database writes. Deployment packages include draft and assets but do not publish automatically. The first campaign requires compatible clients: Flags 8.0.7 (115)+ or Capitals 1.1.2 (12)+ and the news capability header.

On 2026-11-26 both servers were updated with backups and health/asset/authentication checks. A separate campaign `map-guide-v1-test` is active only for `sspilberg`. Both signed archives were uploaded to App Store Connect for TestFlight; individual TestFlight readiness records are saved separately. The general-audience draft is not published; no push was sent. No App Store submission was made for these new builds. Existing submissions remain unchanged. Authenticated production inbox testing with live session tokens was rejected by automatic approval review and was not performed; the user will verify through TestFlight. Four isolated news tests passed on each server runtime.
