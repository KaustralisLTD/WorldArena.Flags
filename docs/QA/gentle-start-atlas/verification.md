# First game and country atlas — 2026-11-26

New onboarding: question, answer feedback, Play. No automatic five-step tour. New players get classic/easy/all regions (10 questions), a quieter first-game home and deferred popup presentation. Existing players keep their setup. Social/promotional home blocks appear after three games; the reward explanation remains contextual. Manual guide replay is preserved.

Country map: expand button opens a separate interactive Apple map with the bundled country outline, localized name, country/region/world scopes and free pan/zoom. The flipping card continues to use a static snapshot. Region view opens first; small countries also have a marker. Apple basemap tiles and labels depend on system settings and connectivity.

## Verification
Debug build passed. DiscoveryUITests: 2 tests, 0 failures, 69 seconds. First-launch route and map expand/scope/dismiss in light and dark themes passed on iPhone 16 Pro / iOS 18.5. Screenshots saved here; first-launch and light atlas visually inspected. Strings used by these screens exist in all 30 locales, and all 30 files passed plutil validation.
Result bundle: /private/tmp/flags-discovery-verified.xcresult
The earlier popup regression also passed before the final home visual refinement.

No release upload. Physical device, iPad and large Dynamic Type not checked in this run. Map geometry dataset unchanged; this is not a new all-country boundary audit.
