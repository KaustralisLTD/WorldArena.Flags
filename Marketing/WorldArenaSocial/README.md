# World Arena campaign sources

Install the locked dependencies with `npm ci` in `Marketing/RegionMotion`. Run the
campaign scripts under `WorldArenaSocial` from the repository root. Paths starting
with `Marketing/` in campaign data and calendars are relative to that root.
The standalone `RegionMotion/render-*.cjs` scripts run from `Marketing/RegionMotion`.

The compositions use audio from `RegionMotion/public` and campaign-specific
`render-assets` directories. For example, the weekly and December batches use
their own mixed M4A files. The final MP4s, preview bundles, local model downloads,
raw recording takes and account activity are excluded. Review pages that refer
to exports require those local files. Create the campaign's output directories
(e.g. `mp4` and `qa`) before rendering on a new machine.

The audio generation scripts can make paid requests. They are separate from
rendering with the included audio. For new narration, use a local `.env.local`
in this directory with `OPENAI_API_KEY` and export `OPENAI_PROJECT_ID`.
Legacy voice tools also support `WORLD_ARENA_ENV_FILE` for the path to the
credential file. Keep credentials and request receipts out of version control.
