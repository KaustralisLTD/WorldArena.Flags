# Map study pause — 2026-11-26

Opening the expanded map pauses the game timer and the answer transition. Closing it resumes the remaining transition delay. Timeout-driven transitions are deferred until dismissal; reset/stop cancels map pause state. The map presentation callback is wired from CountryFactMap through FlagCardView into the current GameState.

Validated on iPhone 16 Pro simulator, iOS 18.5: four MapStudyPauseTests per app, zero failures. Includes a real GameViewModel answer held beyond the three-second transition, resumption on close, cancellation, and reset. Release archives succeeded. Physical-device testing is requested through TestFlight.

Builds: Flags 8.0.6 (114), Capitals 1.1.1 (11).
