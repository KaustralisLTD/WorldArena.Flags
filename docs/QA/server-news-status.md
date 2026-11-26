# Server news — preparation complete (2026-11-26)

The first map-guide campaign is prepared in both repositories, not published or sent.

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

No server deployment, news publication, push, TestFlight upload, or App Store submission was performed for this feature. Previously submitted Flags 8.0.6 (114) and Capitals 1.1.1 (11) remain unchanged and do not support the news UI. Release the compatible clients and deploy the server feature before publishing this campaign.
