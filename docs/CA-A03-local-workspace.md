# CA-A03 — persistent local operational workspace

Base: 5201b6ae45712057ffc3a908c522cbe10bde0cd8 (CA-A02 merged). Scope: single device/browser profile, one editing tab. No live peers, shared messaging, dispatch, offline tiles or Android background tracking.

## Schema v1 and lifecycle

- Key: core-awareness.workspace.v1. One JSON snapshot contains schemaVersion, kind (local), UUID workspace id, revision, markers, sectors, messages, changes, and optional manualPosition (null by default). The local workspace begins empty; fictional fixtures are displayed separately in read-only demo mode and never written to this key.
- Markers, sectors, messages have stable IDs within native backup/restore. New UUIDs are generated for user-created records; CA-A02 GeoJSON imports allocate UUID-prefixed IDs per import. Full JSON export includes all records and history. Map-only GeoJSON is a limited interchange format, not a backup.
- observation contains creator (local actor label, not authenticated identity), source (manual/import/local), observedAt (Unix ms or null), modifiedAt (Unix ms), uncertainty (unverified), optional import reference. Original marker createdBy and timestamp remain on the object. A missing imported timestamp is unknown in observation metadata even if the legacy marker timestamp is populated by the map parser. Sector status edits update modifiedAt; the audit event records actor and time.
- Marker creation/import/deletion and sector import/status/deletion append before/after audit records in the same snapshot as the mutation. This is a local editable history, not a tamper-proof audit log.
- Source of truth is the active workspace; inspector resolves selection by ID, overview derives from sector collection. Routes, selection, alarm and UI state are transient. No real peer ingest is supported; demo peers are exclusively fixture data.
- Device location is in memory only. No fix means no user marker; default map center is not a fix. Fixes become stale after 60 seconds (UI checks every 5s). Manual pin position is deliberate, persisted, labelled non-GPS with unknown altitude/accuracy; resume device location clears it. Demo origin is simulated. Direct lines require a current, manual or demo origin and remain measurements, not navigation.
- Synchronous localStorage is selected for bounded small JSON datasets and single-key commit. Validation and setItem precede UI state replacement; storage errors retain previous committed state and display errors. Draft marker/message inputs remain on failed writes. Corrupt or unknown-version snapshots block ordinary edits; export raw recovery data, restore a validated backup, reset or delete explicitly. No automatic migration or overwrite. Revision comparison detects already-observed cross-tab changes but is not an atomic cross-tab lock: single editing tab only. Storage can be cleared or evicted; browser persistence is not a guaranteed backup or encrypted store.
- Reset creates a fresh empty workspace; delete removes the storage key. Both require confirmation and remove history too. Deleting an individual object retains its prior content in local history; delete the entire workspace to remove that history.

## CA-A04 handover

Treat Workspace and StorageBoundary as the local snapshot contract, not a network protocol. Introduce authenticated actor IDs, immutable command/event envelopes, conflict policy, tombstones and a transactional transport/outbox before multi-client writes. Do not synchronize demo fixtures or infer missing telemetry. Keep geometry normalization from CA-A02. Consider IndexedDB if volume, multi-tab coordination or async outbox needs exceed this bounded contract.

## Validation

Run bun test tests/local-workspace.test.js tests/map-integrity.test.js; npm run lint; npm run build using repository dependencies. Browser acceptance: start empty, enter Add marker mode, pan to the temporary location pin, cancel without creating a record, enter again and confirm placement, import one valid sector, change status and inspect map/overview, add local entry, reload, export full JSON, delete object and verify history, restore backup, deny GPS and set manual origin, switch demo and back, induce quota/denied storage and confirm failed mutations do not appear. No claim of field readiness or real emergency functionality.
