# Core Awareness — integration and release register

Snapshot: 2026-11-30. Exact verified runtime baseline: [d1053f0e](https://github.com/ruishinor/CoRe-Awareness/commit/d1053f0e2dc8f1a4a1631b49c8f8acb9a8a49ab8), after PR #11. Production alias remains 5201b6ae45712057ffc3a908c522cbe10bde0cd8 (deployment dpl_2VCvayUn2nRVF2MoodVpa14kdb9m, READY). Vercel reports build-rate-limit failure. Source integration, candidate validation, deployed code and human acceptance are separate states.

| Assignment | Canonical merge | State | Remaining action |
|---|---|---|---|
| CA-A01 / M0 | 9b9ff281cec57cba6ba82a69714c81100546bd0c | Merged; previously deployed | Retain honest capability boundaries |
| CA-A02 / M1 | 5201b6ae45712057ffc3a908c522cbe10bde0cd8 | Merged; current production | Recheck on new release |
| CA-A03 / M1 | 1d1782ddf90a3d90c608a3da650fd4841f332ea2 | Merged; local workspace and backups | Preserve schema-v2 recovery; no destructive downgrade |
| CA-A04 / M2 | d72a606ff893d3b5f41ea6f35f532f31f144719a | Merged; isolated authenticated loopback pilot | Keep disabled on public hosting |
| CA-A05 / M3 | cf31accaf4c2d6a39eb13e658e86f9e80e678e53 | Merged; bounded OSM package and offline shell | Physical-device retention/recovery |
| CA-A06 / M3 | e96460cd23d984d74ba5c1d8053932a21d36abb1 | Merged; synthetic field workflow | Actual human exercise |
| CA-A07 / M0–3 | 0d7876c49aac5ebd51e6190cb614d4551497ba71 | Merged; assurance | Live correspondence, protection and notices |
| CA-A07 / PR #8 | 9292a449d6b44bba9d8873f86dbc434b612b7cab | Merged; CI consolidation | Keep main push validation |
| CA-A07 / PR #9 | c421bab55c260d00644dff5efbd1864a582a7d89 | Merged; unused scaffold dependencies removed | Review remaining distribution notices |
| CA-A06 / PR #10 | 507890b91d49cfff28fb56f782792f6b7c4e9f91 | Merged; modal accessibility and touch emulation | Physical touch and assistive technology |
| CA-A06 / PR #11 | d1053f0e2dc8f1a4a1631b49c8f8acb9a8a49ab8 | Merged; immediate freshness display corrected | Retain regression |
| M4 | Not a code merge | Exercise prepared below; not conducted | Human observations on verified candidate |
| M5 | Deferred | No justified new implementation requirement | Review after pilot |

## Validation

- Exact combined-main push [46346573561](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46346573561), SHA d1053f0e: actual job 141610120332 steps/logs inspected. Frozen install, 20 Bun tests passed/0 failed, typecheck, build, workspace browser, inert input and failed-save recovery, offline synthetic cache eviction/recovery, desktop and touch-emulated mobile field workflow, keyboard focus containment/return and isolated two-client browser passed. Real package retrieval skipped by design on main; prior actual acquisition [46342612282](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46342612282) remains documented in CA-A05. No new physical acceptance.
- PR #8 [46344739568](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46344739568) and [46344739570](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46344739570) passed. Independent history screen: 117 reachable commits, 192 text blobs, 3 binary blobs, 3 credential candidates previously classified as placeholder/test fixtures, no oversize text blobs; not proof of absence of secrets. Bun audit exit 0; old production HTTP 200 and read-only browser smoke. New response headers not production-verified.
- PR #9 [46346067426](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46346067426) and [46346067480](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46346067480) succeeded after removal of Google GenAI, Express, dotenv and Express types.
- PR #10 [46346202193](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46346202193) passed; PR #11 [46346449553](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46346449553) succeeded. The exact combined-main run above supersedes the need to infer integration from separate PR results.

## Independent assurance follow-up

- GitHub branch metadata at d1053f0e explicitly reports main protected=false, protection.enabled=false, no required contexts. Rulesets list empty. Detailed protection endpoint returns HTTP 403, and no administration write action is available in the connected integration. Recommended owner/admin action: require pull requests and the stable `Validate local workspace / validate` check (confirm actual GitHub check name in settings), prevent force pushes and deletion; do not require path-filtered diagnostic workflows universally. Confirm effective protection after change; no bypass or claim of configured protection.
- Historical baseline PNG f79258ad25a64d6f38b0fd53b6aefe7f523207e3 re-inspected: old prototype interface with fictional-looking callsigns, simulated indicators and API-key-required map placeholders; no actual key visible. Two PNG blobs 791fde399943c0fded648eb49a0dbad8d64af5f2 and d606fe7349beb6d13e59442c4d990dc61454b696 remain visually unreviewed: contents API returns empty binary payload, blob reader rejects binary UTF-8, local clone DNS fails. Current recursive source tree confirms historical development artifacts absent; history remains accessible. Do not rewrite history on unconfirmed suspicion.
- Notice inventory starting point (exact lockfile): React/React DOM 19.3.1, Leaflet 1.9.4, JSZip 3.10.2, Lucide React 0.546.0, Motion 12.43.0, Tailwind CSS and Vite plugin 4.3.3, Vite 8.3.5. Presence in lockfile does not establish bundling or distribution. Retain first-party rights-reserved notice, and separately inspect actual package LICENSE/NOTICE files, bundled transitive code and icon notices; record exact versions and include required texts with distributed output. Android source ZIP contains separate declared Gradle dependencies (AndroidX, osmdroid, OSMBonusPack, Gson, GraphHopper, Google Play Services, Paho, HiveMQ, Room, Hilt, Kotlin and Accompanist); source export is not a built APK, and its third-party notices remain unverified. No licensing compliance claim.
- Offline geography: OSM raw ways under ODbL, separate package with attribution and provenance; see CA-A05. No bulk offline acquisition from public raster tile service.

## Release decision

1. Retain the current ready CA-A02 deployment while Vercel refuses builds. Once a legitimate build is available, deploy the latest validated canonical revision, shared service disabled; verify exact alias/commit, HTTP headers, browser smoke, local migration and recovery. Never promote a stale preview or downgrade v2 data destructively. Preserve raw workspace data and prefer forward repair. No paid upgrade assumed.
2. Obtain missing media and package notice evidence; configure effective branch protection through authorized administration. Do not block independent synthetic pilot preparation.
3. No remote shared service or native tracking expansion until actual needs, privacy policy, infrastructure and validation justify it.

## Milestone 4 — bounded civilian usability exercise (prepared, not executed)

Purpose: assess whether the local workspace improves observation, resource awareness, sector status and handover relative to an existing voice/paper workflow. Two to four volunteers plus facilitator; tabletop or low-consequence site; synthetic records only, disposable browser profiles, established communications authoritative. Use a verified v2-capable candidate on an isolated origin; record exact commit, browser/OS/device, coverage source and whether network requests are blocked. Never rely on this prototype for actual emergency response or navigation.

Setup: facilitator provides a fictional resource, an unchecked sector and an old observation. Prepare a backup and, if testing real offline coverage, use the pinned OSM package in CA-A05. Run the same tasks with existing voice/paper methods and Core Awareness; record ordering and prior familiarity as potential bias. No personal or real incident data.

| Task | Observable result |
|---|---|
| Locate fictional resource | Correct record/location; source and age understood |
| Report new observation | Deliberate pin, category, notes and current observation time |
| Review old or unknown report | Correctly distinguishes stale/unknown from confirmed current |
| Change sector status | Correct sector and deliberate action; no accidental change |
| Local handover | Export, review and explicitly restore in independent recipient profile; IDs, records and history retained; no false receipt |
| Disconnect/reconnect | Distinguishes app availability, map coverage and communications; retains committed records |
| Device and accessibility | Physical Android/iOS touch, daylight, pinch zoom, larger text, keyboard and screen-reader behaviour |

Recording template (one row per participant/task): anonymous ID; exact revision; device/browser; scenario/mode; task; completed independently / assisted / failed; elapsed seconds (descriptive only); interpretation; errors/friction; recovery outcome; severity; recommended fix. Record observed behaviour rather than conjecture. Stop for data loss, wrong coordinates/sector, false delivery, unintended disclosure or interference with real activity. Prioritize fixes by consequence and repeat affected tasks. Do not treat CI, emulation or this protocol as human field acceptance.

This register supplements historical CA-A07 findings and does not certify operational readiness.
