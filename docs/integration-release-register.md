# Core Awareness — integration and release register

Snapshot: 2026-11-30, baseline canonical main e96460cd23d984d74ba5c1d8053932a21d36abb1. Production alias points to 5201b6ae45712057ffc3a908c522cbe10bde0cd8 (deployment dpl_2VCvayUn2nRVF2MoodVpa14kdb9m, READY). Canonical Vercel status reports build-rate-limit failure. Do not confuse source integration with release.

| Assignment | Canonical merge | State and validation | Remaining action |
|---|---|---|---|
| CA-A01 / M0 | 9b9ff281cec57cba6ba82a69714c81100546bd0c | Merged; previously deployed; full suite includes prototype tests | Retain honest capability boundaries |
| CA-A02 / M1 | 5201b6ae45712057ffc3a908c522cbe10bde0cd8 | Merged; current production | Recheck on new release |
| CA-A03 / M1 | 1d1782ddf90a3d90c608a3da650fd4841f332ea2 | Merged; local browser workspace and backups | Preserve schema-v2 recovery; no destructive downgrade |
| CA-A04 / M2 | d72a606ff893d3b5f41ea6f35f532f31f144719a | Merged; isolated authenticated loopback pilot | Keep disabled on public hosting; remote architecture/policy not accepted |
| CA-A05 / M3 | cf31accaf4c2d6a39eb13e658e86f9e80e678e53 | Merged; bounded OSM package and offline shell | Physical-device retention, recovery and rights verification |
| CA-A06 / M3 | e96460cd23d984d74ba5c1d8053932a21d36abb1 | Merged; synthetic desktop/mobile workflow | Physical devices, daylight, touch, accessibility and human exercise |
| CA-A07 / M0–3 | 0d7876c49aac5ebd51e6190cb614d4551497ba71 | Merged; follow-up remains | Production correspondence, branch protection, remaining media/rights, dependency review |

## Actual validation inspected
Final PR #7 head 8da2ef661b32b182136f66136a42d6d60bbe2072, not a newly executed run on the merge SHA:
- [46344257945](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46344257945): full Bun suite 20 pass, 0 fail; frozen install, typecheck, build succeeded.
- [46344257924](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46344257924): targeted 18 pass, 0 fail (subset, not additive); local, offline, field and isolated shared browser steps succeeded. Real-package acquisition step skipped for this PR; separate CA-A05 acquisition documented. Field captures retained.
- [46344257958](https://github.com/ruishinor/CoRe-Awareness/actions/runs/46344257958): diagnostic and local browser regression succeeded; 112 reachable commits, 189 text blobs, 3 binary blobs, 0 oversize, 3 credential candidates previously classified as placeholders/test fixtures. Not an absence-of-secrets guarantee. Bun audit exit 0; production HTTP 200, map visible and zero observed page errors on synthetic desktop/mobile smoke against old CA-A02 deployment. New response headers not yet production-verified.

## Follow-up candidate
Consolidate the primary validation workflow: full Bun suite, existing typecheck/build, local workspace, release assurance rendering/state regression, offline, field and shared pilot browsers; run on PR, main push and manual dispatch. Retire duplicate prototype workflow; keep independent history/advisory/production diagnostics and trigger on lockfile/package/header changes. No application runtime, schema, dependency, licence or deployment mutation in this candidate. Candidate validation is pending until exact-head checks run. Check required contexts before changing branch protection; do not bypass Vercel or material concerns. No test counts promised.

## Release decision and next steps
1. Verify candidate CI and merge through normal process when eligible. Recheck canonical SHA.
2. Once Vercel allows a legitimate production build, deploy canonical main with shared service disabled; verify production alias, HTTP headers, desktop/mobile smoke, and storage recovery. Do not use a stale ready preview as a substitute. Preserve raw v2 data; prefer forward repair over downgrade.
3. Verify effective branch protection; inspect remaining binary media and third-party notices; review unused scaffold dependencies separately with a locked change and validation.
4. Prepare a low-consequence synthetic civilian exercise: locate resource, add observation, identify stale information, change sector status, export/restore handover. Record errors, task completion, recovery, time and misunderstood states. Existing communications remain authoritative. No real location data or emergency reliance.
5. No remote shared service or native tracking expansion until explicit needs, privacy policy, infrastructure and validation justify it.

This register supplements historical CA-A07 findings; it does not replace their evidence or certify operational readiness.
