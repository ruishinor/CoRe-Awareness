# CA-A06 — Civilian field workflow

Base: CA-A03 merged main (1d1782d). Scope: a small civilian volunteer exercise; no new shared service.

## Implemented on branch
Map-first layout, prominent local workspace identity and browser connectivity hint (not proof of a working connection), device observation age, readable field inventory and record editor, civilian labels, native modal focus and Escape, reduced motion, larger controls, local resolution and deletion recovery, deliberate checked-sector and alarm actions, local handover export with explicit no receipt or sharing. Android source is secondary under developer tools. Browser viewport zoom is not disabled.

Observation review threshold: 30 minutes, a deliberately provisional exercise convention, not a safety guarantee. Device staleness remains the existing 60 seconds. Import without observation time is unknown. Edits do not refresh observation time. Only marker deletion is recoverable here; sector deletion remains audited. Handover contains local workspace records and change history, not a network transfer or confirmation. Review personal information before sharing. Full workspace backup remains separate; map GeoJSON is not a complete backup.

Persistence: schema v2 explicitly covers resolvedAt, edit and restore. Valid v1 snapshots (including pre-release CA-A06 extended v1 snapshots) are validated and migrated in memory without rewriting storage; the next successful write or restore persists v2 in the existing storage slot. Unknown versions and shared snapshots are rejected. Keeping the storage slot prevents an older client from opening an apparently empty workspace. Older v1 builds fail closed on v2; rollback must retain the raw data and use a v2-capable forward repair, not a destructive downgrade. Export the raw recovery data before any reset. Local handover envelopes are accepted by explicit replacement restore, preserving ID, resolution and audit records, never enrolling in shared sessions. CA-A04 uses a separate server contract. No shared acknowledgement or real team tracking is implemented in local mode.

## Validation
Existing workspace and map validation retained. New Playwright scenario uses synthetic data, blocked external requests, desktop 1280x800 and mobile 390x844. It checks locating a resource, adding an observation, identifying stale observations, changing a sector, handover export, resolution and recovery. Screenshots show interface states with no live tiles by design. Results are only valid once the run succeeds. No human task timings, misunderstanding rates, or physical device field outcomes have been measured.

## Remaining acceptance
Physical Android/iOS device checks in bright sun, pinch zoom and increased browser text size, actual touch accuracy, keyboard focus order and screen reader announcements, low-connectivity real map behavior (CA-A05), actual human pilot. Record task success, wrong interpretation, recovery success, time/interaction friction for each of the five tasks; do not treat scripted checks as field acceptance. Verify CA-A04 local/shared distinctions before enabling sharing. Reconcile with current main before merge. CA-A05 has a separate branch; do not claim offline availability until its implementation is integrated and validated.

## Reconciliation
CA-A04 merged during CA-A06 development. The branch incorporates its exact server, shared UI, tests and feature gate from d72a606; map selection now opens the appropriate existing local or shared record panel directly. Shared-mode read-only, no-basemap default and separate local/manual position controls are preserved. Shared record actions remain revision-checked by CA-A04; local resolution/recovery is not presented as a shared operation. Combined CI must be checked before merge.

## CA-A05 reconciliation
CA-A05 merged at cf31acc during final review. Preserve its offline shell, bounded pilot, coverage status, shared-mode privacy, removal and cache repair. Local header now separately reports application preparation, map source and communications; the field help reflects bounded coverage. Combined CI includes offline, local field and shared pilot scenarios. Real package acquisition is not repeated here; CA-A05 retains its source artifact and provenance.
