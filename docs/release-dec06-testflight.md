# Flags 8.0.10 (120)

Uploaded December 6, 2026; Apple processing VALID and internal TestFlight state IN_BETA_TESTING.

Includes retroactive single-day freeze repair, full recorded-history repair for three freezes, delayed completion calendar repair, server-issued guest identity and permanent friend code, and unique Player/Player01 guest names. Also preserves accumulated map, social-login, news navigation, duel presentation, localization and marketing source updates.

Validation: 12 freeze model tests and two calendar UI tests passed per app; signed archive built with iOS 27.2 SDK. Guest session integration tests passed. Production HTTPS checks covered guest creation, stable identity, friend requests/acceptance and complete guest duel; temporary test data removed. Server code and database backups created before deployment.

Known non-blocking upload warnings: missing dSYM files in third-party Google/Firebase frameworks.

Generated archives, private analytics and production databases are intentionally not versioned.
