# Detailed small-country land contours

`World Arena. Flags/Resources/country-boundaries-detailed.json` is a separate
OpenStreetMap-derived database, © OpenStreetMap contributors, licensed under
[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). It is distributed as
editable JSON with the app/source repository. The app displays linked attribution
on affected maps. Natural Earth fallback data keeps its public-domain license.

Ten replacements: Jersey, Andorra, San Marino, Monaco, Gibraltar, Vatican City,
Liechtenstein, Malta, Guernsey and Isle of Man. Download provenance and SHA-256
hashes are in `detailed-boundaries-sources.json`. Snapshot date: 2026-11-21.
Geofabrik extracts and the OSM API provide current administrative borders and
coastlines; no runtime download is necessary.

## Rebuild

Install Python `osmium`, `shapely`, `pyproj` in a temporary environment. Download
the listed files into one directory, preserving manifest filenames. Check hashes
when reproducing this exact snapshot; upstream `latest`/API URLs can change.

1. `python scripts/extract_osm_country_land.py INPUT/*.osm.pbf INPUT/JEY.osm INPUT/GIB.osm INPUT/VAT.osm INPUT/SMR.osm`
2. `python scripts/merge_gibraltar_coast.py INPUT`
3. `python scripts/build_detailed_country_boundaries.py INPUT OUTPUT.json`
4. Compare output with the bundled detailed JSON; run
   `python scripts/audit_detailed_boundaries.py` and
   `python scripts/audit_country_boundaries.py OUTPUT_DIRECTORY` (also needs Pillow).

Landlocked states use their administrative polygons. Islands use polygonized
coastlines clipped to their administrative territory. Monaco and Gibraltar select
the land cell bounded by the coastline and international border, using an interior
landmark. This avoids filling territorial waters. Each contour is simplified by
only 5 metres in a local azimuthal metric projection, preserving topology. Islands
and holes remain separate. The main Natural Earth database is not regenerated.

These are educational map overlays, not surveyed legal boundaries. Apple may use
a different coastline date/generalization, particularly around reclamation and
tidal rocks. Validation includes actual Apple snapshot alignment for all ten,
not merely checking that polygons close. The preview runs MapKit on macOS; it is
not a screenshot of the iOS quiz screen.

## 2026-12-02 extension

Five further replacements: Christmas Island, Macau, Nauru, Norfolk Island
(including Phillip Island), and Niue. Sources and hashes are recorded in
`island-boundaries-sources-2026-12-02.json`. Extract each source with
`extract_osm_country_land.py`; for NRU/NFK/NIU write each extracted coast's
coordinates to a matching `CODE-*.coast.json`, then run
`extend_island_boundaries.py INPUT country-boundaries-detailed.json`.
The oriented OSM coastline distinguishes land cells from marine cells; Macau
uses its administrative boundary to close the land border. Regression checks
cover area ranges, land/sea points and Norfolk's southern island.
These five additions have geometry validation; Apple snapshot visual alignment
is still pending and is not included in the earlier ten-country visual claim.

## 2026-12-05 Caribbean extension
Added BLM, SXM, MAF using OSM coastline cells clipped to complete national administrative relations, preserving separate islands and holes. Simplification: 2 metres in local metric projection. All 18 detailed territories visually compared with fresh Apple MapKit snapshots, including Christmas Island and Macau. Small reclaimed-land differences between background dates remain possible; no blanket claim of cadastral precision. Source manifest: caribbean-boundaries-sources-2026-12-05.json.
