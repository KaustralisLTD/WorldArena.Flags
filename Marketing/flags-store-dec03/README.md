# Flags localized store screenshots — December 2026

The pack uses current native UI captured with the DEBUG simulator gallery. The duel image is the start/setup screen, with region and difficulty controls. Alex/Sofia and their wins are sample data; no real user profile is shown.

## Contents

- 30 app languages, 10 scenes per language.
- iPhone: 1320×2868 and 1206×2622.
- iPad: 2064×2752, separately captured tablet UI.
- 29 matching App Store locales; Filipino assets remain available locally because this app has no Filipino App Store localization.
- Headline order: quiz, duel setup, world progress map, country, regions, quests, achievements, leagues, statistics, avatars.

`headlines.json` contains localized marketing copy. `render.cjs` composes actual captures into the navy/cream/teal template, checks image decoding and headline/frame bounds. It never stretches a phone screenshot into a tablet screen.

Output and raw images: `artifacts/flags-store-dec03/`. Run `audit.py` to validate all 900 output files (PNG signature, CRC, dimensions and SHA-256 manifest).

`upload.py` updates only the version recorded in `asc-version.json`. It preserves prior set metadata, uploads/reorders screenshots, and checks Apple processing state and MD5. `ONLY_FORMATS` optionally limits a run to selected App Store display types. Successful partial runs must not be mistaken for all-format completion; verify all three formats at delivery. No App Review submission is performed.

News images use a separate immutable `/news/duel-setup-v3/` path. Both servers were updated with database backup and migration preserving existing read state. The news button still navigates to Friends.

## Localization corrections found during capture

The source now includes missing translations for “Clear Statistics” and the fact label, plus a short Japan introduction and three geography facts in all 30 languages. `CountryDetailView` requests the bundle language rather than only the base locale language, preserving Traditional Chinese. The existing TestFlight binary 117 predates these text corrections; include the source/resource changes in the next app build before submitting this draft. Simulator resource updates were used to capture those localized texts; the UI layout is the native implementation.

To refresh raw screens after a future build, install the current DEBUG simulator app, dismiss its system permission dialogs, then run `capture.py iphone` or `capture.py ipad`. Optional trailing arguments select languages. `CAPTURE_DEVICE` and `CAPTURE_BUNDLE` override the simulator/device defaults. Capture devices sequentially on a memory-constrained Mac. Inspect the first set before processing the entire batch.

## Delivery verification

Final audit: 900/900 valid, distinct PNG files. Independent App Store check: 29 locales, 87 sets, 870 COMPLETE screenshots, exact file checksums and ordering, version 8.0.8 remains PREPARE_FOR_SUBMISSION. See `file-audit.json`, `asc-final-verification.json`, and `news-verification.json` in the output directory. Open `index.html` there to browse all 30 language packs.
