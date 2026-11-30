# CA-A05 — bounded offline application and geography

## Scope and source rights

Pilot: Oslo north, Storo / Grefsen, [west 10.72, south 59.94, east 10.76, north 59.96], WGS84 longitude/latitude. Selected OSM roads, paths and water lines/outlines; no terrain, buildings, labels, administrative features, water relations, route graph, imagery, navigation or completeness guarantee. Feature selection and clipping do not establish positional accuracy or safety. Outside the rectangle is blank; operational records are independent of coverage.

Source: OpenStreetMap raw ways via one bounded Overpass query (not raster/vector tiles). ODbL 1.0: https://www.openstreetmap.org/copyright and https://opendatacommons.org/licenses/odbl/1-0/. Attribution remains visible on map and in controls; generated package data may be redistributed under ODbL, preserving attribution and share-alike obligations. Keep database separate from application licensing and operational observations. Public raster tile policy: https://operations.osmfoundation.org/policies/tiles/ — no offline prefetch or bulk download. No third-party tile requests from offline view. Overpass is a shared best-effort service, subject to availability and limits. One explicitly requested fixed-area query; no location or observations transmitted in that request.

## Package and preparation

Version 1 JSON: source/license, snapshot timestamp from the OSM response, fixed bounds and typed WGS84 LineString features with OSM way IDs. Geometry clipped to bounds, structural validation and size/feature/coordinate limits; imported source claims are not cryptographically authenticated. Source response limited to 16 MiB, package to 8 MiB. Nonempty package required. No arbitrary HTML, links or feature labels from imports are rendered.

1. Build with `bun install --frozen-lockfile` then `bun run build` and `bun run preview --host 127.0.0.1 --port 4173` (HTTPS on deployed origin, or localhost).
2. Open Workspace and map files. Wait for application cache verification. Click Prepare pilot while connected; source bytes are measured as received. Cancel before validation/save to retain the previous package. Alternatively run `bun scripts/prepare-pilot.ts oslo-north-pilot.json` while connected and import the resulting JSON. This CLI does not overwrite an existing file. Keep the source and license attached when redistributing.
3. Confirm snapshot, feature count and stored payload bytes. Close modal, Show pilot. Browser may grant persistent storage on explicit request; this is not a guarantee.
4. Disconnect, close the tab and reopen the same origin root in the same profile. Offline map mode is selected on browser-reported disconnect; select it manually if the browser incorrectly reports connectivity. Inspect saved observations and add local observations. There is no transmission or synchronization in CA-A05.
5. Remove coverage in the modal; storage entry is checked after deletion. This does not reset the workspace.

## Implementation and failure behavior

Build-time content-versioned service worker precaches all emitted local assets, never remote maps, operational API calls or observations. Install fails if any asset cannot be cached; existing controlled tabs keep their matching build until closed. Root and /index.html without query strings supported; no arbitrary navigation fallback. A cache inventory is checked from the controlling service worker; its result is not itself proof of offline launch. Browser may evict origin data, including application and geography; application checks cache inventory and package on mount, focus, connectivity change and periodically. Recovery requires connectivity/reloading and re-preparation or import. Invalid imports and interrupted source transfers do not replace an existing valid package; one CacheStorage entry commits geography separately from CA-A03 localStorage. No claim of encryption at rest, cross-device durability, field readiness, or guaranteed browser storage retention. Stored byte count is serialized payload, not browser quota overhead.

## Validation

Deterministic tests use explicitly synthetic operational records and synthetic geographical fixtures, not claimed source data. Run `bun test tests/offline-geography.test.js` and existing workspace checks; hosted browser test `tests/offline-browser.cjs` logs browser version, OS and viewport. Optional `CA_REAL_PILOT=/absolute/path/to/oslo-north-pilot.json` tests import of a genuinely acquired package. Validate actual network loss and recovery, invalid imports, cancellation, fresh offline tab, refresh, retained and newly created observations, removal. A mobile-sized desktop Chrome context is not a physical Android device or complete browser matrix. No release acceptance before real acquisition, browser results and physical-device verification as applicable. Actual source availability and test results must be recorded separately; this document defines procedure, not a claim of execution.
