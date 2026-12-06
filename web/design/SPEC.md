# World Arena — October 2026
Three coordinated concepts: hero.png, explore.png, app-footer.png.
White #fff; ink #101629; cobalt #3155f5; lime #dfff6b; muted #626778.
Container 1280px, desktop gutters 60px, mobile 20px. Hero 50/50 editorial heading + playable setup panel. Headlines geometric sans 76/64px desktop, 42/36px mobile; UI 16px, labels 14px. Panel border 1px ink, radius 12; buttons 12px, hero primary pill. No gradients, fake counters, reviews or claims. Motion only 180ms transform/opacity, reduced-motion disables.
Country section open three-column photography, descriptive facts dialog with attribution. Mobile single column. Final blue app promotion, open white footer. Native controls, actual game engine and on-device saved progress.
Intentional implementation differences: retain fourth mistakes mode and all existing languages; retain existing Statistics, Leaderboard, About, Settings navigation in secondary menu/footer. Country images are actual sourced photographs rather than generated concept approximations. Additional countries available via search. No invented decorative 'A more curious world' label.

## Implementation comparison — 13 October
Compared hero.png, explore.png and app-footer.png with the browser-rendered live page (1505×1045 viewport, full page capture) using view_image. Mobile checked at 390×844 in IAB.
- Layout: retained editorial two-column hero, setup panel, three-column photography and blue app section; mobile becomes one column.
- Typography: large heavy sans headlines retained; native control text kept smaller for five levels and four actual game modes. Responsive line breaks differ from raster concept intentionally.
- Palette: white/ink/cobalt retained with lime icon accents; no generated background imagery used.
- Assets: generated example landscapes replaced with licensed real photos of Giza, Fuji and Amalfi. Japan flag uses actual flag artwork. Gallery images now clip to their tiles in the native app.
- Controls and spacing: live selectors, full-width start button, modal gallery and search verified; mode selector is 2×2 to preserve the fourth existing mode.
- Above-fold copy differences: navigation labels expanded from Play/Explore to Play the quiz/Explore countries for clarity. Timed/Practice concept language replaced with existing Time Attack/Mistakes Review names. Hero headline and explanatory copy retained. No invented metrics or testimonials.
- Footer deviations: retained existing Leaderboard destination; App Store uses a clear text link rather than reproducing an unofficial generated badge. Decorative concept eyebrows omitted intentionally.
Functional evidence: production build/typecheck passed; live quiz started and correct answer increased score; Egypt gallery and source links loaded; mobile search/dialog had no horizontal overflow. Final production navigation had no newly recorded console warnings/errors. Native Debug build and first-FBuck-to-shop UI test passed. Other browsers and every recording were not manually auditioned.
