# Core Awareness

Core Awareness (Community Response Awareness) is a civilian, map-first common operating picture prototype for small coordination exercises. It is not an emergency communications, dispatch, navigation or operational tracking service. Use established emergency channels. Use fictional or synthetic data in this prototype.

## Browser workspace

- Online Leaflet basemaps, provider attribution, classified observations/markers and sector status.
- Explicit pin placement; browser location when available, manual location and labelled stale/unavailable states. Fictional demo data is separate from user-created data.
- Direct distance and initial bearing, not a navigable route; no terrain elevation or ETA.
- Bounded GeoJSON import/export for classified points and simple single-ring polygons. Validates coordinates and supported topology; approximate horizontal sector area. GeoJSON is not a complete workspace backup.
- Versioned local browser workspace with observations, sectors, local message entries, provenance, change history, and complete JSON backup/restore/reset/delete. Storage is unencrypted, one editing tab is supported, and browser clearing or eviction may remove data. The history is not tamper-proof.
- Local audible alert only; no emergency dispatch. Android source export is illustrative, not a tested native application.

## Shared-session pilot (development only)

CA-A04 provides a separate disabled-by-default, loopback-only Bun HTTP/SQLite pilot with authenticated participants, role checks, transactional commands and explicit location sharing. See [pilot instructions and boundaries](docs/CA-A04-shared-sessions.md) on branches containing CA-A04. It is not a deployed remote service, emergency messaging system or background tracking feature. Do not enable it on public Vercel or use ephemeral server storage as a durable database.

## Release and limitations

The public URL may lag canonical source. Check the exact deployment revision before asserting which capabilities are live. Online maps request third-party tiles. CA-A05 adds a versioned offline application shell and separately stored, bounded Oslo north road/path/water coverage from OpenStreetMap under ODbL, not offline raster tiles or navigation. Prepare or import a package while connected; coverage, cache availability and device retention are distinct. Only the pinned release artifact is labelled release-verified. Outside coverage is blank; no completeness or guaranteed storage retention. See [offline preparation, rights and limits](docs/CA-A05-offline.md). CA-A06 adds the civilian field overview, marker editing/resolution/recovery, separate readiness/coverage/communications indicators, and local handover export/restore. CA-A08 extends the local workspace to schema v5, reading valid v1–v4 backups. It adds multi-purpose markers, local contacts and saved places, editable areas, address search, saved map views and selective portable packages. Older builds must not overwrite newer data. See [CA-A08 workflows and limitations](docs/CA-A08-field-workspace.md). See [field workflow, compatibility and remaining acceptance](docs/CA-A06-field-workflow.md). Verify the exact deployed release before making capability claims.

See [geospatial integrity](docs/CA-A02-map-integrity.md), [local workspace](docs/CA-A03-local-workspace.md) and [release assurance](docs/CA-A07-release-assurance.md). Map attribution is shown in the UI: [OpenStreetMap](https://www.openstreetmap.org/copyright), [tile usage policy](https://operations.osmfoundation.org/policies/tiles/), [OpenTopoMap](https://opentopomap.org/). No bulk download from the public OSM raster service.

## Development

Use Bun and the committed lockfile: `bun install --frozen-lockfile`, `bun run lint` (TypeScript), `bun run build`, `bun test`. GitHub Actions contains isolated browser checks. Review exact revision and execution logs; a green build is not operational acceptance.

## Rights

Public source visibility is not an open-source licence grant. See [first-party rights notice](LICENSE). No additional first-party usage grant is made. Third-party components and data retain their respective terms and notices. Production browser builds provide a **Browser notices** link under **Field overview → Developer and demonstration tools**. The file combines Vite's bundle report with Tailwind CSS and supplemental notices for the JSZip browser distribution. Map attribution and the status of the Android source export are documented separately.
