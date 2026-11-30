# Core Awareness — integration and release register

## Latest consolidation checkpoint — 30 November 2026

**Read this before historical entries.** Canonical/production verified at `41d637f284cc56a81e0ecee13b6834101c823283` (PR #24), READY deployment `dpl_GRRgmvQFTEde7TX3yzVB2y12kUWn`. Full historical PR inventory: #1–24 merged; #25 active consolidation; #26 ancestor of #25, retained until acceptance; #27 independent draft, blocked by live-source HTTP 404. No branches deleted. This entry records a candidate, not a production release. Exact final head is the current [PR #25](https://github.com/ruishinor/CoRe-Awareness/pull/25) head; retrieve its workflow results before merging. Automatic Vercel deployment disabled only for this consolidation branch. No new preview requested.

| Milestone / requirement | Evidence and remaining gate |
| --- | --- |
| R01 | Repository/PR history and production reconciled. Main currently unprotected, rulesets empty, detailed protection HTTP 403, no administrative write operation. Space access absent. |
| R02 | Source identity and redacted directory fallback, separate validated service library backup/clear/restore, stable original provenance. Workspace schema 6 migrates v1–5 without write-on-read; version 2 portable packages prevent older readers dropping structured service fields; unaffected packages remain version 1. |
| R03 | Compact status header, settings grouping, explicit basemap, search and map menus dismiss competing controls; favicon. |
| R04 | #25 includes #26 geographical work. Five pilot municipality source checks passed; directory and manual saved report workflows preserved. |
| R05 | Controlled desktop/mobile map container 84.4%/84.2%; sampled unobstructed map on 320×568 narrow phone 37.2% resting, 43.2% placement; 844×390 landscape 32.2% resting; 768×1024 tablet 52.6% resting. These are approximate scripted viewport samples, not physical acceptance. Narrow resting overlay footprint remains a concern. Actual screenshot review found the floating message log overlapping manual position at 844×390; moved the local log to workspace settings, arranged remaining floating navigation actions horizontally and added a bounding-box collision regression. Revalidate on final head. [Captures](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46518403852/artifacts/15426535753). |
| R06 | Manual report snapshots attach/detach on existing markers and areas, preserve geometry and original observation source, history includes edit; portable redaction retains only registry source identity when notes or metadata excluded. No authoritative source-backed affected areas or live layers invented. |
| R07 | Prior exact head `bd550b297a86ecfbafa41ae384085a2a3b5d5333` passed [workspace](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46518755398), [assurance](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46518755274), [Kartverket](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46518755261). Schema/migration and integrated browser extension: 39 unit tests, typecheck/build passed in [46519583536](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46519583536), but new assertion compared the whole original observation including legitimately changed modifiedAt. Corrected in `2874082d6d4a5b8c0a10f6bcb763d736e2002daa`; [validation](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46519699714) must be checked, followed by exact final head. |
| Independent live sources | NVE documented v1.0.10 path matches failed probe, not a new verified alternative. MET CAP/RSS and Entur SX documentation reviewed; source-specific gates remain. No acquisition enabled. |

**Resume:** read current PR #25 head, exact CI and logs, resolve any failure without weakening assertions. If all candidate gates pass and main still matches the verified base, merge preserving #26 ancestry and close #26 as superseded if GitHub does not do so automatically. Verify canonical push CI and Vercel alias SHA; no redundant preview builds or quota retries. Record actual release in PR thread or release record without triggering a redundant deployment merely for a status update. If a material gate remains, retain candidate and resume first outstanding action. Physical Android/iOS, assistive technology, human exercise and qualified live-source/geometry acceptance remain open; no operational readiness claim. GitHub settings administrator action required for branch protection. Project Space not accessible to this integration. Do not rerun the historical audit from scratch.


Snapshot: 2026-11-30. Canonical `main` and the [public production alias](https://core-awareness.vercel.app/) matched [`d2d275ee4137555ad60b7fc62b2b7549b9fd7364`](https://github.com/ruishinor/CoRe-Awareness/commit/d2d275ee4137555ad60b7fc62b2b7549b9fd7364) when checked. Vercel reported deployment `dpl_DyGCoS8csEETu7EqBMWePd9vb7E3` ready and assigned to the production alias. The earlier build-rate-limit incident no longer blocks this release. This is a dated verification snapshot.

| Assignment | Canonical merge | State | Remaining action |
|---|---|---|---|
| CA-A01 / M0 | 9b9ff281cec57cba6ba82a69714c81100546bd0c | Public prototype integrity changes live in the verified production build | Retain capability boundaries and inert-text checks |
| CA-A02 / M1 | 5201b6ae45712057ffc3a908c522cbe10bde0cd8 | Map and geospatial integrity live in the verified production build | Retain geometry regression checks |
| CA-A03 / M1 | 1d1782ddf90a3d90c608a3da650fd4841f332ea2 | Local workspace and backups live in the verified production build | Preserve schema-v2 recovery and use a v2-capable forward repair |
| CA-A04 / M2 | d72a606ff893d3b5f41ea6f35f532f31f144719a | Merged; isolated authenticated loopback pilot | Keep disabled on public hosting |
| CA-A05 / M3 | cf31accaf4c2d6a39eb13e658e86f9e80e678e53 | Verified offline shell. Separate bounded OSM package. | Test device retention and real coverage in the field |
| CA-A06 / M3 | e96460cd23d984d74ba5c1d8053932a21d36abb1 | Field workflow live. Exact-main CI passed desktop and touch-emulated scenarios. | Human exercise and physical accessibility checks |
| CA-A07 / M0–3 | 0d7876c49aac5ebd51e6190cb614d4551497ba71 | Live alias correspondence, response headers and historical image review verified | Effective branch protection and distribution notices |
| CA-A07 / PR #8 | 9292a449d6b44bba9d8873f86dbc434b612b7cab | Merged; CI consolidation | Keep main push validation |
| CA-A07 / PR #9 | c421bab55c260d00644dff5efbd1864a582a7d89 | Merged; unused scaffold dependencies removed | Review remaining distribution notices |
| CA-A06 / PR #10 | 507890b91d49cfff28fb56f782792f6b7c4e9f91 | Merged; modal accessibility and touch emulation | Physical touch and assistive technology |
| CA-A06 / PR #11 | d1053f0e2dc8f1a4a1631b49c8f8acb9a8a49ab8 | Merged; immediate freshness display corrected | Retain regression |
| CA-A07 / PR #12 | 67cb5b9f2a9cd1ed5e305b99dd5f74acf19813b9 | Release register and exercise protocol merged | Capture results from an authorized exercise |
| CA-A07 / PR #13 | d2d275ee4137555ad60b7fc62b2b7549b9fd7364 | Installed-package notice artifact available | Resolve bundled and native scaffold notice scope |
| M4 | Exercise protocol below | Prepared for synthetic data | Capture human observations on the verified production revision or an isolated equivalent |
| M5 | Deferred | No justified new implementation requirement | Review after pilot |

## Validation

- GitHub job `141613836262` completed on `d2d275e`. Its steps and logs confirm frozen Bun install, 20 passing tests, TypeScript, Vite build, local workspace and storage-failure handling, isolated two-client synchronization and revocation, synthetic offline startup and storage recovery, and desktop and touch-emulated field workflows. This run used a synthetic geographical package. [Exact-main run 46347712577](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46347712577)
- Direct production request returned HTTP 200. Observed HSTS, same-origin framing, MIME sniffing protection, strict-origin-when-cross-origin referrer policy and a permissions policy limiting geolocation to the same origin and disabling camera and microphone. The CSP sets `frame-ancestors`, `object-src` and `base-uri`. The public `/api/shared/config` returned 404, consistent with the loopback-only pilot.
- Fresh Chrome profiles at 1280 × 800 and 390 × 844 opened the production map, displayed the dispatch limitation and activated the same-origin service worker. After blocking browser network access, a new page at the same origin opened and rendered the map in both profiles. Third-party requests were blocked and no geographical package was imported. This verifies reopening the prepared application shell. Physical devices, real offline map coverage and long-term cache retention remain untested in this check.
- PR #13 assurance produced an inventory with 81 installed package roots and 80 notice files. Every direct and development package was represented. Four roots had no package-root notice file, including `isarray@1.0.0` and three build binary packages. The run reported Bun audit exit 0. Distribution review still needs to cover the actual browser bundle and the Android source export. [Assurance run 46347548474](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46347548474), [notice inventory](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46347548474/artifacts/15345087344)

- Exact combined-main push [46346573561](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46346573561), SHA d1053f0e: actual job 141610120332 steps/logs inspected. Frozen install, 20 Bun tests passed/0 failed, typecheck, build, workspace browser, inert input and failed-save recovery, offline synthetic cache eviction/recovery, desktop and touch-emulated mobile field workflow, keyboard focus containment/return and isolated two-client browser passed. Real package retrieval skipped by design on main; prior actual acquisition [46342612282](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46342612282) remains documented in CA-A05. No new physical acceptance.
- PR #8 [46344739568](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46344739568) and [46344739570](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46344739570) passed. Independent history screen: 117 reachable commits, 192 text blobs, 3 binary blobs, 3 credential candidates previously classified as placeholder/test fixtures, no oversize text blobs; not proof of absence of secrets. Bun audit exit 0; old production HTTP 200 and read-only browser smoke. That run predates the current production headers observed above.
- PR #9 [46346067426](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46346067426) and [46346067480](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46346067480) succeeded after removal of Google GenAI, Express, dotenv and Express types.
- PR #10 [46346202193](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46346202193) passed; PR #11 [46346449553](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46346449553) succeeded. The exact combined-main run above supersedes the need to infer integration from separate PR results.

## Independent assurance follow-up

- At `d2d275e`, GitHub reported `main` unprotected, with no required checks and no repository rulesets. The detailed protection endpoint required administrative access. A repository administrator can require pull requests and the stable `Validate local workspace / validate` check after confirming its name in settings, prevent force pushes and deletion, and verify the effective rule. The independent assurance job is path filtered.
- All three historical PNGs were extracted from baseline `078014c` in an isolated canonical checkout and visually reviewed. One shows an API-key-required map placeholder. Two show the old prototype over a public basemap. They display the historical demo interface and scenario labels. No API key, token or personal contact details were visible. The images were removed from the current source tree and remain in Git history.
- Notice inventory starting point (exact lockfile): React/React DOM 19.3.1, Leaflet 1.9.4, JSZip 3.10.2, Lucide React 0.546.0, Motion 12.43.0, Tailwind CSS and Vite plugin 4.3.3, Vite 8.3.5. Presence in lockfile does not establish bundling or distribution. Retain first-party rights-reserved notice, and separately inspect actual package LICENSE/NOTICE files, bundled transitive code and icon notices; record exact versions and include required texts with distributed output. Android source ZIP contains separate declared Gradle dependencies (AndroidX, osmdroid, OSMBonusPack, Gson, GraphHopper, Google Play Services, Paho, HiveMQ, Room, Hilt, Kotlin and Accompanist); source export is not a built APK, and its third-party notices remain unverified. No licensing compliance claim.
- Offline geography: OSM raw ways under ODbL, separate package with attribution and provenance; see CA-A05. No bulk offline acquisition from public raster tile service.

## Release decision

1. Keep the verified public release in local and demo mode. Recheck exact source correspondence, response headers and browser startup after promotion. On a regression, preserve raw workspace data and use a v2-capable forward repair. Earlier v1-only deployments cannot safely serve a recovered v2 workspace.
2. Resolve distribution notices and have a repository administrator enable and verify branch protection. The installed-package inventory and historical media review are available for this follow-up.
3. The exercise protocol is ready for an authorized synthetic session. Revisit a remote shared service, native tracking and other strategic extensions when the exercise or another supported use case establishes a requirement.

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

## Follow-up release verification — 30 November 2026, 08:34 UTC

PRs #14, #15 and #16 merged in sequence at `3663656f9b59ad704458eea6846387508aeb97b0`, `b86be6ba3fe88768000bf08269510ddc18ec3eec` and `e1bb53d5ec0763e6909b28fabbd07b92ca79c419`. Their changed paths were disjoint. All exact-head hosted checks passed before merge; combined main [run 46382691480](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46382691480), job 141725330761, passed frozen install, 21 tests/0 failures, TypeScript/build, local, offline, field and isolated two-client browser checks. This is the verified application release snapshot, not a promise of the future alias revision.

- **Production:** Vercel deployment `dpl_9mpaVdUd9Wxeqc94ad9b7g3r3GXB` READY, public alias matched `e1bb53d5ec0763e6909b28fabbd07b92ca79c419`. Direct production fetch returned HTTP 200 for root, HTTP 404 for /api/shared/config, and baseline response security headers remained present.
- **Browser notices:** live [third-party-notices.txt](https://core-awareness.vercel.app/third-party-notices.txt) returned HTTP 200 text/plain UTF-8, 47,780 bytes. SHA-256 calculated from the fetched UTF-8 body: `33344db763b4bbdecb1f2446abf6e350324988c4d4dc596785dc0490533a4b52`, equal to the live /sw.js digest; shell version `42afb9157daf8f51e3e9cf75` includes the notice in its asset list. Text includes JSZip, Leaflet, Lucide React, React/React DOM, scheduler, Tailwind, pako, zlib, lie, immediate and setimmediate. The hosted offline browser scenario checks notice navigation while disconnected. This verifies delivery and integrity, not comprehensive licensing compliance.
- **Android source export:** PR #15 disables automatic foreground-service startup, background location permission, cleartext traffic and cloud backup; corrects false communication and routing claims. Source export regression passed. Native build and separate Android dependency notice assessment remain open.
- **Branch protection:** GitHub main metadata reports protected=false, enforcement off, zero required checks; rulesets list empty. Detailed protection read returns HTTP 403 (resource not accessible by integration). Available GitHub integration has no administration write operation. No rule was created. An administrator must require pull requests, the stable `validate` check (verify displayed name in GitHub), up-to-date branches, no force pushes or deletion, and apply the rule to administrators; zero mandatory external approvals for a single-maintainer repository unless a reviewer is available. Verify effective policy afterwards. Do not substitute a CI convention for enforcement.
- **Remaining gates:** physical Android/iOS and assistive technology, human civilian exercise, native export and notice review. No remote shared or operational readiness claim.


## CA-A08 continuation — 2026-11-30

- CA-A08.1 / PR #18: merged at 550df965d519976bd3e077c6aa859e5bb56bdf86; production alias previously verified at that revision.
- CA-A08.2 / PR #19: merged at ddee121a2e94551467daaf45bdb599e91918ce36; exact PR head hosted [46392691047](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46392691047), 22 tests and browser regressions passed. Local schema v3.
- CA-A08.3 / PR #20: merged at 3f00c84e65abace85722671c5f01f8a98a56f80d; exact PR head hosted [46394177173](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46394177173), 24 tests and browser regressions passed. Local schema v4, area coverage editable. Mobile map container 82.2% of viewport in controlled emulation (overlays not deducted).
- CA-A08.4: portable workspace candidate, schema v5; acceptance and production correspondence must be recorded against the final merged revision. See [CA-A08 workflows](CA-A08-field-workspace.md).

The earlier production and schema-v2 statements above describe historical release snapshots, not the latest canonical state. Preserve raw data and repair forward using a schema-compatible build. Continuous online typeahead remains gated; physical and human exercise acceptance remains open.


## CA-A09 initial slice (candidate)
See [CA-A09 services](CA-A09-services.md). Link-only pilot and deliberate approximate information-marker incorporation; no live outage acquisition. Acceptance and production correspondence pending.


## CA-A09 pilot release — 2026-11-30
PR #24 merged at `41d637f284cc56a81e0ecee13b6834101c823283`; exact PR run [46407115056](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46407115056) passed 30 unit tests, lint/build and browser scenarios. Canonical main run [46407569049](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46407569049) succeeded. Vercel alias resolved to READY deployment `dpl_GRRgmvQFTEde7TX3yzVB2y12kUWn` with matching Git SHA. This verifies deployed revision metadata, not real incident acquisition or physical field acceptance. Second increment candidate: source governance, public duty contacts and local saved report library; validation pending.

## CA-A09 continuation candidate — 2026-11-30
PR #25 exact head 36ac7c0: 31 unit tests and full browser suite passed on workflow 46408410411 attempt 2, following a shared-location timeout on attempt 1. PR #26 exact head 68ea2ab: hosted validation 46409072816 and live-source probe 46409072986 passed; all five municipality point checks matched, 28,372 vertices retrieved. Both Vercel statuses explicitly report deployment rate limiting, retry in 24 hours. No merge or promotion of either candidate performed. Integrate the independently tested geographical domain into the expanded directory branch with an ancestry-preserving merge commit, then validate the combined candidate. PR #26 retained until combined release is accepted. Production remains at verified 41d637f. Project Space editing not available in this integration.

Combined candidate `006365deefc97e3478faea63d0590e969dab3289` passed full hosted validation [46410053036](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46410053036) and repeated Kartverket source acquisition [46410053839](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46410053839). Subsequent source and privacy refinement adds a disabled NVE warning adapter and explicit live-source verification, plus exact directory allowlist for redacted exports. Production promotion remains gated by exact-head checks and Vercel rate limit.

Source candidate split: NVE source probe [46410441391](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46410441391) failed HTTP 404 for both endpoints. Draft [PR #27](https://github.com/ruishinor/CoRe-Awareness/pull/27) retains adapter and fixtures. Removed adapter/probe files from the directory release branch; retain stricter portable export privacy. Do not mark source availability verified.

## Current consolidation checkpoint — 2026-11-30

**State:** candidate branch only; do not mistake this for a released milestone. Canonical and production both `41d637f284cc56a81e0ecee13b6834101c823283`; Vercel READY `dpl_GRRgmvQFTEde7TX3yzVB2y12kUWn`. Main run [46407569049](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46407569049) retrieved and successful. PR [#25](https://github.com/ruishinor/CoRe-Awareness/pull/25), branch `feat/ca-a09-2-source-directory`, last code checkpoint `d399509e7673278b5469bdbe37ac879932d55dd7`. PR #26 is ancestral (four commits ahead of #26 before this round); retain until integrated candidate accepted. PR #27 remains a disabled independent warning candidate. No production promotion or new preview requested. Branch-specific automatic Git deployment disabled in vercel.json; main behaviour unchanged; verify deployment history rather than assume suppression. Latest retrieved preview is the historical `006365d` candidate, not this checkpoint.

| Work package | Current state / next gate |
| --- | --- |
| R01 | Canonical/production and #25/#26 ancestry verified; historical inventory, branch protection and Space reconciliation open. Repository metadata reports admin permission but no branch protection management endpoint exposed by current integration. |
| R02 | Optional stable service source identity; metadata-redacted package retains fixed public directory URL while omitting unqualified incident path; original reference retained only in full metadata. Separate service library backup, recovery, restore and clear controls; workspace lifecycle disclaimers. Exact integrity checkpoint `6dea86376bd7c3b5a74aa0494bfb7b8c040dadae` passed [46517310148](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46517310148), [46517310051](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46517310051), [46517310177](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46517310177). 37 tests, no failures. Real browser recovery journey and cross-feature export still require targeted coverage. |
| R03 | Grouped settings/storage/status and external information, direct basemap selection, compact header, outside-pointer/focus dismissal of competing menus, favicon link. Exact code checkpoint passed [46517634029](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46517634029), [46517634007](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46517634007), [46517634051](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46517634051). Visual and expanded-state acceptance open. |
| R04 | Integrated directory and bounded municipal lookup on #25; preserve previously validated source acquisition and manual report library. Recheck current exact head before merge. |
| R05 | Next: add expanded-state interaction/visible-map measurements, library recovery browser coverage, narrow and landscape checks. Physical device and human acceptance remain open. |
| R06 | Next: deliberately attach a validated manual report to existing workspace records without replacing original provenance; source-backed area/layers remain conditional on qualified geometry. |
| R07 | No merge/deployment yet; require a coherent completed release and exact-head CI, verify canonical and production separately. |
| Independent | NVE #27 blocked by unqualified endpoints; investigate supported sources without enabling automatic live calls. |

Local git DNS fails in execution environment; use GitHub API and Actions. Space tools unavailable in this execution environment; preserve current record here. Do not restart from historical audit baseline: fetch current branch head and PR, inspect exact changes and workflows, continue first incomplete task. No native/physical-device acceptance claimed.
