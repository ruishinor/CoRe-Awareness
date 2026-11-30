# CA-A02 — Map and geospatial integrity

**Delivery status:** source-pinned implementation handoff; not pushed, integrated, deployed or browser-accepted.

Baseline requested: `078014cb1d619c39ebe773c226c6a11c77192aee`. Reconciled source: `9b9ff281cec57cba6ba82a69714c81100546bd0c` (CA-A01 changes present; main was one commit ahead). GitHub connector read access succeeded; branch creation returned HTTP 403. Direct Git clone was blocked by DNS in the execution environment. The application integration transforms have been prepared from inspected source but have not been applied to a complete checkout. The installer checks all modified source files against the reconciled commit before writing any file.

## Before/after findings

| Source | Observed before | Proposed after |
|---|---|---|
| `TacticalMap.tsx` | CA-A01 removed actual map rotation but left compass flags, press timers and contextmenu path; gestures can start a marker sheet. Crosshair and device-origin plus action disagree. | Remove pointer-based marker creation and rotation flags. One explicit crosshair placement button uses Leaflet's wrapped map center after stopping movement. Fixed north-up, no claimed device heading. Observe layout resize and invalidate Leaflet size. |
| `App.tsx` / `OfflineManagerModal.tsx` | Silently skips unsupported/invalid features; accepts only closed single-ring polygons; ignores marker points; imports area as null. | Validate complete input before mutating state, indexed error messages, explicit peer skip count. Import classified Points and simple Polygon features. |
| `App.tsx` export | Unclosed demonstration rings, mismatched `assignedTeam`/`assigned_team`, missing priority, markers not restorable. | Explicit GeoJSON longitude/latitude conversion; closed CCW exterior rings; consistent property keys; preserve marker priority and elevation where present. |
| `initialData.ts` | Hardcoded areas 1.4/2.2/1.8 km². | Derive areas from normalized fixture geometry. |
| `SectorDetailsModal.tsx` | Area without method; stale selected status and misleading MQTT copy. | Estimated horizontal area; spherical method disclosed; local-only status and updated selected sector. |
| `MarkerSelectionSheet.tsx` | Confirmation coordinates shown but origin differs between interactions. | Confirm crosshair position; limit remarks to import-compatible length. |
| `types/cop.ts` / `geoUtils.ts` | Internal coordinate order documented but not centralized at import/export. CA-A01 direct distance and initial bearing already implemented. | Keep internal open `[lat,lng]` ring type and existing direct line utility; use `sectorGeoJson.ts` for explicit validation and conversion. |

## Supported geometry contract

RFC 7946 WGS84, two-dimensional coordinates. Leaflet defaults to Web Mercator, so latitude is bounded to ±85.0511287798066°, longitude ±180°. A file must be a FeatureCollection, 1–500 features, max 5 MB via UI. Simple exterior Polygon rings allow 3–500 distinct vertices, and a total of 10,000 vertices per import. Open input rings are normalized; output rings are closed once and counterclockwise. Reject repeated vertices, self-intersections, nonadjacent touching edges, zero area and doubling-back edges. Ring bounding span is limited to 5° per axis; antimeridian-crossing sectors are rejected. This is a bounded field-map implementation, not a general topology library.

Reject holes, MultiPolygons, other geometry types, custom CRS, and coordinates with additional dimensions rather than silently dropping information. Unknown properties are not round-tripped; recognized properties are validated. Missing properties have explicit defaults. Supplied area is never trusted. Marker timestamp defaults to import time if absent; timestamp is non-negative safe-integer Unix milliseconds. Imported IDs are newly allocated session IDs; the original identifiers are not retained. `assignedTeam` and `assigned_team` are accepted, with conflicts rejected. Classified operational marker Points are restorable; exported simulated peer points are explicitly skipped and never imported as live telemetry. A snapshot containing only simulated peers is rejected. Import is append-only, not replacement or deduplication. Multiple successive imports can produce a session snapshot exceeding the per-file import limits; split it into bounded collections for reimport.

Map bearing is fixed 0° north-up; device heading is unavailable; initial true destination bearing remains in the CA-A01 direct line modal. The vertex-average sector measurement target is not a guaranteed interior point and is not a route. No routing or terrain calculations added. The direct line rendering retains existing Leaflet semantics; global/antimeridian line rendering is not validated.

## Area validation

Spherical horizontal area uses mean Earth radius 6,371,008.8 m and integrates the surface along linear longitude/latitude GeoJSON edges. It is not a cadastral, ellipsoidal or terrain-surface calculation. Independent comparison used `pyproj.Geod(ellps='WGS84').polygon_area_perimeter`; the reference uses ellipsoidal geodesic edges. A 1% tolerance is appropriate for these small fixtures (spherical approximation plus edge interpretation); it is not a universal accuracy guarantee.

| Fixture | Previous km² | Spherical km² | WGS84 reference km² | Relative difference |
|---|---:|---:|---:|---:|
| Equator 0.01° square | — | 1.236435 | 1.230907 | +0.449% |
| Alpha | 1.4 | 0.668774 | 0.672513 | −0.556% |
| Bravo | 2.2 | 1.114271 | 1.120503 | −0.556% |
| Charlie | 1.8 | 1.300199 | 1.307469 | −0.556% |

## Executed validation

- Standalone `sectorGeoJson.ts` compiled under local TypeScript 5.8.3 strict mode, against equivalent `MapMarker`, `MarkerType`, and `OperationalSector` declarations inspected on main.
- Seven focused tests passed under Node 22.16.0. Local test harness changed only the test-runner import from `bun:test` to `node:test` and resolved the compiled module path. Actual Bun execution is pending. Cases: ring normalization and coordinate order, area references, concave area, invalid/unsupported geometry, marker round trip and simulated peer handling, mixed-file failure, operational properties and CRS.
- Python installer syntax compiled; full checkout, source anchor dry-run, React/Leaflet typecheck, Vite build, GitHub Actions and browser interaction were not executed here. No visual acceptance claimed.

## Owner integration gates

1. Check the current `main` and open development branches. Reconcile any conflicting CA-A01/CA-A02 edits before applying. Create a separate branch from current reconciled main. Run `python /path/to/ca-a02/apply-ca-a02.py --repo /path/to/repository --check`; if it reports mismatch, review changes manually, not force. Then run without `--check` and review `git diff` plus new files. The installer does not commit or push.
2. Run `bun install --frozen-lockfile`, `bun run lint`, `bun run build`, `bun test`. Use existing `Prototype validation` GitHub workflow for pull request validation. No new dependency or workflow necessary.
3. Desktop: pan to a distinct known location, zoom, wait for movement to settle, place using crosshair button, verify sheet coordinates against independent map position; confirm marker overlaps crosshair. Try drag, long press, right click and sector/marker overlays; no unsolicited marker sheet. Verify popups, tooltip and zoom controls readable and unobstructed.
4. Mobile (portrait and landscape): single-finger drag, pinch zoom, long press, rotation of device and resize. No marker creation without explicit button. Check map fills available viewport, fixed north-up, labels upright, no exposed corners due to rotation. Verify crosshair marker and device-center button behavior. Check that north-up and unknown device heading labels fit at narrow widths.
5. Import a closed polygon, open reversed ring, classified Point and mixed valid/invalid file. Confirm invalid import leaves prior data intact, holes/MultiPolygon rejected with clear message, export valid closed CCW rings and correct marker coordinates, reimport exported snapshot with explicit demo-peer skip count. Validate local status update and measurement overlay. Verify approximate areas shown match the references.
6. Authorized integration owner reviews results, opens/merges PR using protected branch policy, and manages production release. No automatic deployment or operational readiness claim.
