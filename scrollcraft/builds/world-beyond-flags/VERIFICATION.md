# Preview verification, 14 October 2026
Local URL: http://localhost:3101/landing-preview/
Build: Next production static export passed (includes TypeScript check).
Browser: Codex IAB. Desktop, 390x844 UK, 360x640 RU; temporary viewport reset.
Functional: correct and incorrect discovery answers, country next, automatic rotation observed, pause, motion-off toggle, language changes, source images all loaded, no horizontal overflow, no console errors in inspected log.
Quiz: selected Europe + Easy -> actual /game/ rendered Question 1 of 10, 45 seconds, European answer options. Exit confirmation worked. No completed game or score written.
Visual samples: hero, transitional reveal, answered photo, blue setup, mobile and compact-phone images saved in this folder. Native reduced-motion branch inspected in code; manual motion-off tested. Real iPhone, native OS reduced-motion and formal performance/accessibility scores NOT tested.

## Fidelity ledger
- White/navy/cobalt hierarchy matches hero concept; dark palette added for existing theme support.
- Layered flags/orbit and offset shadow implemented with genuine flag assets. Country varies rather than fixed Japan, as requested earlier.
- Hero type and two actions match; RU/UK type explicitly smaller to fit real translations.
- Discovery uses genuine catalog photos, not concept's synthetic Kyoto photo. This is an intentional factual-content correction.
- Photo/quiz proportion and asymmetric composition match, source attribution retained.
- Closing plate follows concept; fourth Mistakes Review mode retained because it exists in current app. Empty history shows existing error rather than silently switching modes.
- Duplicate header in generated discovery concept omitted; the page has one semantic header.
Above-fold English copy matches concept except nav 'Play' expanded to consistent 'Play the quiz' and accessible pause control added.

## Scrollcraft outcome
Custom playable-atlas grammar; empty fingerprint gate. Curiosity -> anticipation -> discovery -> agency. Initial review found translated headings too wide; reduced their desktop size and made mobile composition independent. Discovery is the largest photographic change. Flow stays short, no dead pinned track. Final blue section resolves to an actual playable quiz.
Generated: three layout reference images only. Country imagery remains real. Shared engine copied unmodified into build documentation; production uses small page-local React scroll progress variables instead of adding a second animation lifecycle to Next. Optional Kie and standalone Playwright not installed; built-in image generation and IAB used.
Status: local reviewable prototype, not deployed to live homepage, not an award-ready certification. Existing full country search/gallery remains on original homepage; this experimental direction focuses on a rotating three-country introduction and play entry.

## About extension — 2026-10-14
- Production build and static export passed.
- Desktop 1440px: real portrait and three accordion chapters rendered.
- All three panels tested, including Enter keyboard activation.
- Ukrainian 390px and Russian 360px: no horizontal overflow; photo loaded.
- Browser console: no warnings/errors observed.
- Reduced-motion support inspected in CSS; no native OS toggle test in this pass.
- Preview only; no production deployment.

## Published — 2026-10-14
New homepage promoted to /. Previous homepage retained at /explore/ with footer link. Preview remains noindex; production canonical is https://flags.worldarena.games/. Release: /var/www/flags-world/releases/oct14-scrollcraft. Previous release: oct14-featured. Atomic symlink switch, previous static chunks preserved for open sessions. Live browser verified quiz launch, exit confirmation, About accordion, loaded photos, no console errors.
