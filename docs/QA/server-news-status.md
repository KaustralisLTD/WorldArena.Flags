# Server news implementation — verification status

Implemented in both apps: rich news content, localized title/body/button/image selection, same-host image route, map-settings CTA, highlighted map switch, capability/build headers. Server: authenticated existing inbox, local operator CLI, 30-language validation, immutable campaign IDs, audience/build/schedule filtering, withdrawal/expiry, read-receipt preservation and unread badge reconciliation. First campaign is a draft, not sent.

Passed: 10 server tests across Flags and Capitals (including existing duel notification regression), source syntax checks, initial Flags simulator build.

Pending: final client build after the asset-route change; Capitals build; InboxNewsUITests on both apps; 30 actual localized screenshots. Screenshot attempts produced blank screens while the Mac had about 230 MB available, and those invalid files were deleted. The simulator shut down during capture. Publication preview intentionally refuses a campaign without its PNG files. Do not publish this draft until those checks and screenshots are complete.

Future client versions: Flags 8.0.7 (115), Capitals 1.1.2 (12). No server deployment, news publication, TestFlight upload, or App Store submission was performed for this feature. Previously submitted releases are unchanged.
