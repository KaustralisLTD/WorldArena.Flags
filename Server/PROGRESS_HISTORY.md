# Offline calendar synchronization

Deploy `progress-history.js` together with `server.js` before distributing the new iOS build. No manual data migration is required: the authenticated route creates `progress_calendar` and `progress_devices` in the existing application database. Keep the two applications on their own databases as before.

`POST /api/v1/progress/calendar` accepts a bearer session (including an anonymous guest session), device ID, monotonically increasing revision, and the complete local played/frozen calendar plus current streak/game/XP snapshot and timezone. Dates are original local calendar days, not upload dates. The database transaction unions calendar entries and keeps the newest snapshot per device. It acknowledges only committed revisions. No rewards or freezes are granted/consumed by this endpoint.

The client persists pending snapshots across restarts, uploads on profile saves/foreground/reconnection, and retries transient failures. An old response cannot acknowledge a newer snapshot. Calendar history is not subject to the 28-day marketing outbox retention or email consent. The client never replaces its local streak with a stale server value.

This endpoint backs up calendar days and aggregate progress; it is not a per-question event log or a cross-device profile restore API. A frozen day preserves continuity but does not count as a played day. Existing legacy streak reconciliation retains larger counters when old daily history is incomplete.

Validation: `node --test tests/progress-history.test.js`; iOS `FreezeRepairTests` in both apps covers durable pending state, late acknowledgements, account isolation, offline days, freezes and local reload.
