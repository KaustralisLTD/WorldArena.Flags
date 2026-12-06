# Navigation from inbox news

News buttons open a destination only after a user tap. They never add a friend, accept a duel, start a purchase, change settings, or authenticate automatically. Existing Premium and account access checks remain in effect.

## Campaign format

```json
{
  "action": "navigate",
  "destination": { "screen": "friends" }
}
```

Include the usual immutable campaign ID, app list, minimumBuild, all 30 localized copies, and bundled public PNG. Validate with `node manage-inbox-news.js preview news-drafts/duel-friends-v1.json`; publish with the same CLI using `publish`. Editing an existing published ID is rejected; use a new ID. `withdraw ID` retires a campaign.

## Destinations

| Group | Screen identifiers |
| --- | --- |
| Main screens | home, quests, learning, leagues, statistics, profile |
| Social | friends, add-friend, friend, friend-requests, duels, duel |
| Settings | settings, notification-settings, country-facts, app-icon, language, theme, profile-edit |
| Profile and rewards | avatar, avatar-shop, fbucks, streak, achievements, premium, world-progress |
| Help and account | help, privacy, privacy-policy, terms, login, account-link, change-password, reset-password |
| Other | notifications, country, continent, game-options, regions |

`friend` requires username in `value`; an existing friend opens their profile, otherwise the add-friend form is prefilled. `add-friend` optionally accepts a username. `duel` requires an existing challenge ID; it opens the filtered duel list and retains normal acceptance checks. `country` requires a supported uppercase ISO alpha-2 code. `continent` requires europe, asia, africa, north-america, south-america, oceania, or antarctica. Other routes reject parameters. Unknown screen names, arbitrary URLs, control characters, and oversized values are rejected.

Main tabs close the news presentation before selecting the tab. Other destinations open a dismissible presentation. Navigation is disabled during an active game. Transient game/results screens require existing game state and are not remote launch targets.

## Compatibility and delivery

Clients must send `X-Inbox-News-Version: 2` and a sufficient `X-App-Build`. Old version-1 clients continue receiving map-setting news but cannot receive navigation campaigns. New binaries must be released before public users can see these campaigns. Delivery happens on authenticated inbox refresh, once per account, preserving read receipts. Publishing does not send an APNs push.

## Deployment 2026-12-02

Deployed only inbox-news.js, news-routes.js, the version-2 header gate in notification-inbox.js, duel-friends-v1 campaign and its PNG to both servers. Auth changes were not deployed. Both health endpoints returned ok after restart. Campaign is published to all eligible signed-in accounts, gated by navigation capability.
