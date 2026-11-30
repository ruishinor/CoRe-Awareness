# CA-A08 — local field workspace

## Information model
A primary marker purpose defines its map symbol; supporting purposes are independently searchable. Urgency is independent of purpose. Information points, turnaround points and reference locations use the same record model. Planned and historical references are manually classified, not detected movement events. Named markers are saved locations rather than a duplicate coordinate directory. Contacts are stored locally and referenced by ID; deleting a contact removes active associations, although historical records/backups may retain identifiers or prior information. Notes retain selections separately from free text. Use synthetic records only.

## Areas and search
Open Areas to create a general-purpose polygon, add vertices at the map centre, select and move vertices, insert/remove vertices, or manipulate map handles. Save only after validation. Visibility and fill opacity are independent; a zero-opacity fill retains the outline. Operational sectors remain distinct. Changing sector coverage resets its checked state. Simple single-ring geometry only; no holes, complex multipolygons or comprehensive GIS editor. GeoJSON is geographical exchange, not a complete workspace backup.

Search locally named places without connectivity. Deliberate online Norwegian address/place search sends the query to Kartverket, not device position or contact records. The source uses the public address and place-name APIs (https://api.kartverket.no/adresser/v1/ and https://api.kartverket.no/stedsnavn/v1/); retain Kartverket attribution under CC BY 4.0. Continuous external typeahead is disabled by default; only enable VITE_CA_KARTVERKET_TYPEAHEAD after confirming provider-specific conditions and limits. Controlled response tests are not live external service verification.

## Portable workspaces
The complete JSON backup remains a recovery/migration operation and may contain private records, contacts, messages, manual position and history. Selective sharing uses a distinct version-1 core-awareness-package envelope, with selection or view mode. Select records and optionally notes, metadata and map view. Contacts default to none; choose associated, manual or all explicitly. Review the package before download. Selective files exclude local messages, device/manual position and change history. Names and notes can still disclose sensitive information: these files are not encrypted.

Import previews counts and existing IDs. Add preserves existing marker/sector/area records, skips duplicate IDs, and rejects conflicting contacts. Replace requires explicit confirmation. View-only restores the map view and display preferences for matching areas without replacing records. Imported observations retain source context with import provenance and are unverified. Package validation bounds bytes (5 MB), records (500), and total vertices (10,000), reuses canonical workspace validation and commits the result as a single local write. No synchronization or delivery acknowledgement.

## Compatibility and acceptance
Schema v5 accepts valid v1–v4 snapshots, adding defaults without changing stable record identifiers. Older builds may reject newer saved data; retain backups and use a compatible forward repair rather than reverting a browser with new data to an older application. One editing tab; browser storage unencrypted, subject to clearing and eviction. Shared-session pilot remains isolated and disabled on public hosting; local schema extensions are not a remote shared-service upgrade.

Hosted unit/integration and controlled browser scenarios do not establish physical-device, human usability, live geocoder availability, or operational acceptance. Verify exact production revision before claiming deployment. 
