# CoRe Awareness

**Community Response Awareness**

A map-based workspace for small civilian teams to organise information during preparedness exercises and field activities. The aim is to help people develop a shared understanding of what is happening, where it is happening and what still needs attention.

[Try the public prototype](https://core-awareness.vercel.app/) · [Project source](https://github.com/ruishinor/CoRe-Awareness)

**Current status:** An experimental browser application. Use fictional or synthetic data only. This is not an operational emergency communications, dispatch, navigation or personnel tracking service. Always use established emergency channels.

## The problem

When several people are working in the field, important information can end up scattered across paper maps, messages, notes and conversations. It becomes difficult to remember which observations are current, which areas have been checked and what needs to be handed over to the next team.

I wanted to explore how a simple map-first workspace could bring that information together without requiring everyone to learn a complex specialist system.

## Who it is for

The intended users are small civilian response teams, volunteer organisations, NGOs, search and rescue groups and people preparing or conducting coordination exercises. The current prototype is for demonstration and controlled exercises, not real incident operations.

The design focuses on clear information, familiar map symbols, mobile use and deliberate actions. People should be able to understand where information came from, how old it is and whether it has been confirmed.

## What works today

The canonical source includes the following local browser workflows:

- Place and edit map markers with a primary purpose, supporting purposes, urgency, notes and source information. Save named locations and reference points.
- Create search sectors and general areas, edit their coverage, and adjust area visibility and fill opacity. Sector coverage changes reset the checked state.
- Record manual or browser-provided location, with explicit stale and unavailable states. Show straight-line distance and initial bearing, not a navigable route.
- Search saved locations locally and deliberately look up Norwegian addresses and place names online. Continuous external autocomplete is disabled by default.
- Maintain local contacts, observation history, messages and map-view preferences.
- Save, restore, reset or delete a local workspace. Import and export supported GeoJSON or selected workspace records, and transfer a saved map view. A complete JSON backup serves a different purpose from a selective package.
- Look up pilot municipalities, review public service directories, save source links and manually record reports. Deliberately create a local information marker or attach a source snapshot to an existing marker or area. No live disruption feed is enabled.
- Prepare a bounded offline map package and reopen the cached application without connectivity, subject to coverage and storage limits.

A separate development-only shared-session pilot allows two or more authenticated participants to work with the same test session on a local server. It is disabled by default and has not been deployed as a public shared service.

The public demo can be behind the source repository. The [release register](docs/integration-release-register.md) and [CA-A08 workflow notes](docs/CA-A08-field-workspace.md) describe source capabilities and acceptance separately.

## How it works

The frontend uses React, TypeScript, Vite and Leaflet. The map and controls use a common workspace model. User actions update validated records, which are saved in browser storage with a versioned format. The interface reads that state to display markers, sectors, areas and their current status.

```text
Map and field controls
        |
        v
Validated workspace records
        |
        +--> Map, lists and field overview
        +--> Local browser storage
        +--> Backup and selective file exchange
```

The offline application shell and map coverage are stored separately. Online basemaps and deliberate address searches use external providers.

The isolated shared-session pilot uses a Bun HTTP server and SQLite. It checks membership, roles and record revisions before accepting changes. It does not turn the public local workspace into a synchronized multi-user system.

## Why I made these choices

The idea comes from my background in preparedness and coordination. I wanted a map that ordinary volunteers could use without needing specialist training. Familiar map symbols, clear placement of observations, quick access to notes and a simple handover matter more here than adding more tools.

## Development approach

The application uses existing mapping and interface libraries. Features are developed in small steps, with browser checks for the actual field workflows. Local use comes first; sharing and offline coverage have separate requirements and limitations.

## Testing

On 30 November 2026, the [CA-A08.4 candidate checks](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46396044634) passed 28 tests, TypeScript checking, the production build and controlled local, field, offline and isolated shared-session browser scenarios. That candidate was merged in [PR #21](https://github.com/ruishinor/CoRe-Awareness/pull/21).

The browser scenarios include persistence, import and export, offline reopening and two separate participant profiles. These checks do not establish real-device or operational acceptance. Physical Android and iOS testing, assistive technology testing, live address-search connectivity and a controlled human coordination exercise remain outstanding.

The consolidated CA-A08/09 release was verified at commit `01b76c6` on 1 December 2026. See the [release reconciliation](https://github.com/ruishinor/CoRe-Awareness/pull/25#issuecomment-7292956180) and release register for deployment and validation evidence. Later development candidates are not automatically available publicly.

## Limitations

- Workspace schema 6 reads older v1–5 snapshots without silently discarding new source attachments. Portable packages containing structured service references use version 2; ordinary packages remain version 1. Saved service reports and bookmarks have their own backup and recovery workflow. Local browser storage and exported files are not encrypted. Use synthetic records only. Browser clearing or eviction can remove local records. One editing tab is supported; history is not tamper-proof.
- Offline coverage is limited to prepared geography. The application does not provide offline raster tiles, terrain elevation, routing, arrival estimates or guaranteed storage retention.
- Geometry supports simple single-ring polygons, not holes or complex multipolygons. GeoJSON is geographical exchange, not a complete backup.
- File exchange is not synchronization or a delivery acknowledgement. Local alerts and messages do not dispatch help.
- The shared pilot is loopback-only and disabled by default. There is no public shared backend, background tracking or emergency message delivery.
- The Android source export is illustrative, not a tested native application.

## What I'm learning

Working on CoRe has made me pay more attention to the information behind the interface: what an observation means, how old it is, who recorded it and what happens when it is edited or imported. I am learning about data models, geometry validation and browser storage, especially how changes to one part of a system affect the others.

## Explore

- [Public prototype](https://core-awareness.vercel.app/) — previously verified public demo; feature availability depends on the deployed revision.
- [Map integrity](docs/CA-A02-map-integrity.md), [local storage](docs/CA-A03-local-workspace.md), [shared-session pilot](docs/CA-A04-shared-sessions.md) and [offline preparation](docs/CA-A05-offline.md).
- [Field workflows](docs/CA-A06-field-workflow.md), [workspace extensions](docs/CA-A08-field-workspace.md), [release assurance](docs/CA-A07-release-assurance.md) and [release register](docs/integration-release-register.md).

### Run locally

Use Bun and the committed lockfile.

```sh
bun install --frozen-lockfile
bun run dev
bun run lint
bun test
bun run build
```

The development server uses port 3000. GitHub Actions runs isolated browser checks. The shared pilot has separate [setup instructions and boundaries](docs/CA-A04-shared-sessions.md); do not enable it on public Vercel or use ephemeral server storage as a durable database.

Map attribution is shown in the interface: [OpenStreetMap](https://www.openstreetmap.org/copyright), [tile usage policy](https://operations.osmfoundation.org/policies/tiles/), [OpenTopoMap](https://opentopomap.org/). The bounded Oslo north offline road/path/water package uses OpenStreetMap data under ODbL. No bulk download from the public OSM raster service. Norwegian online address search uses Kartverket data under CC BY 4.0.

## Rights

Public source visibility is not an open-source licence grant. See [first-party rights notice](LICENSE). No additional first-party usage grant is made. Third-party components and data retain their respective terms and notices. Production browser builds provide a **Browser notices** link under **Field overview → Developer and demonstration tools**. The file combines Vite's bundle report with Tailwind CSS and supplemental notices for the JSZip browser distribution. Map attribution and the status of the Android source export are documented separately.
