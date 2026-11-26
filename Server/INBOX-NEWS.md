# Inbox news

Server-managed news is delivered through the existing authenticated notification inbox. It uses the same per-account read receipts and badge. News is inserted once per campaign/account with a stable hashed ID; reopening the inbox or switching language does not reset its read state.

## First prepared campaign

`news-drafts/map-guide-v1.json` contains 30 localized titles, explanations, CTA labels and screenshot paths. It targets Flags build 115+ and Capitals build 13+, and the new inbox capability header. The CTA is the allowlisted `country-facts-settings` action; it opens the country-card settings and highlights the Map switch without enabling it automatically.

The draft is not published and no push is sent. Existing App Store submissions 8.0.6 (114) and 1.1.1 (11) do not support this news UI. Ship the new client before publishing the campaign.

## Server operator workflow

Run inside the appropriate app's server directory over the normal authenticated server shell:

```sh
node manage-inbox-news.js preview news-drafts/map-guide-v1.json
node manage-inbox-news.js publish news-drafts/map-guide-v1.json
node manage-inbox-news.js list
node manage-inbox-news.js withdraw map-guide-v1
```

Preview validates all translations, allowlisted action and local PNG files without touching the database. Publish stores an immutable campaign; eligible signed-in users receive it on their next inbox refresh. Publishing the same document again is idempotent. Use a new ID for new content. Withdrawn IDs cannot be reopened: use a new ID deliberately if necessary.

Optional `users` selects exact usernames; omit it for all eligible signed-in users. `apps`, per-app `minimumBuild`, optional Unix-millisecond `startsAt` and `expiresAt` control delivery. Old clients do not receive new news; unknown actions and unsafe image paths are rejected. There is no public admin API and no ability for a regular user to read another user's inbox.

Images live under `public/news/map-guide-v1/` and are served from each app's own HTTPS host at `/api/v1/news-assets/map-guide-v1/`. The existing API reverse-proxy route handles them. Deployment scripts package the module, draft and images, but never publish a draft automatically. Retraction/expiry takes effect on the next inbox refresh; offline clients retain their cached view until reconnecting.

Push delivery is intentionally separate and is not implemented by this news command. No notifications are sent during tests. Validate on a test account before a future broad publication.

## Owner test deployment — 2026-11-26

A separate test campaign `map-guide-v1-test` is active only for `sspilberg`. The original `map-guide-v1.json` remains the unpublished general-audience draft. Withdraw the test campaign before a later broad publication to avoid showing the owner two copies. No push was sent.

## Public-release gate

The authenticated inbox checks the public Apple lookup service for the matching app ID, bundle ID and minimum store version in US and Spain. Results are cached for 15 minutes; errors fail closed and never interrupt inbox delivery. On the first compatible inbox request after release is confirmed, the general campaign is published transactionally and the owner pilot is withdrawn. Other compatible signed-in users receive it on their next inbox refresh. No push is sent. There is no background watcher or App Store credential on the server. `news-release-policy.json` controls the release thresholds; `enabled: false` disables a pending check. An already published or withdrawn general campaign is never automatically recreated. Capitals requires build 13 after fixing the actual capital-card reverse side.
