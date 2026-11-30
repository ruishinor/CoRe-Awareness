# CA-A09 — initial directory and manual incorporation
Baseline 0250bea25489. Candidate first slice, not release acceptance.
## Source registry (reviewed 2026-11-30)
See src/domain/serviceAwareness.ts for the individually discovered official URLs, provider names, service category, pilot association and limitations. Website discovery establishes a human-readable source, not feed permission, completeness, or successful real-time acquisition. All entries are link/manual only; acquisition, caching of external content, redistribution rights, publication cadence and precision remain unverified. Directory metadata is bundled with the app; links require connectivity. Users transcribe short public summaries, not copied reports. No credentials or precise location are sent to providers.
Municipality IDs: https://www.kartverket.no/til-lands/fakta-om-norge/norske-fylke-og-kommunar . No boundary geometry acquired. Electricity links are candidates rather than confirmed concessions: https://www.nve.no/konsesjon/konsesjonsbehandling-av-nettanlegg/soeke-om-omraadekonsesjon/ . Resolve concession areas before asserting responsibility.
MET Norway structured candidate: https://api.met.no/weatherapi/metalerts/2.0/documentation ; https://api.met.no/doc/TermsOfService ; https://docs.api.met.no/doc/License.html . CAP/RSS and CC BY 4.0 documented; application identification, cache policy and browser/backend constraints must be resolved before enabling.
Nkom, Varsom, Statens vegvesen, public transit, district heating and digital services: discovery pending. No automatic provider calls enabled.
## Slice
Status & tools → Services & disruptions. Select one or more pilot municipalities manually and filter by service. Open official sites explicitly. Record a report by deliberate user transcription and placement at current map centre. The resulting INFORMATION marker is an imported, unverified local record with unknown observation time, public source reference and approximate placement in notes. Existing change history and portable workspace remain in use; no schema change. No report geometry invented. No private workspace transmission.
## Remaining work
Complete homepage, contacts, advisories, provider resolution, municipality boundary dataset and local spatial joins; add bookmark support, structured provenance and external incident lifecycle, layers, explicit area and attachment workflows; verify offline shell and portable exports; source-specific integration and acceptance. Manual report draft is transient, not a live report store. Browser and CI acceptance pending. Production alias at 550df965d519 before implementation; do not promote without verifying canonical compatibility.


## Second increment
See [source governance and local service library](CA-A09-source-governance.md). Expanded public directory, public duty contacts, saved source IDs and separately stored manual reports. Geographic selection remains manual; optional saved location can anchor deliberate marker placement. Candidate awaiting exact-revision validation.

## Local geographical lookup and attribution candidate
The independently tested PR #26 boundary domain is integrated in the expanded directory branch. A deliberate preparation action retrieves only five fixed municipality identifiers, caches separately, retains prior data on errors and performs local point or area intersections. No location is sent. Boundary age review threshold is a local 30-day convention, not a source update guarantee. Lookup can use map centre, marker, saved location, area, sector, manual position or a current device fix. Coverage is explicitly limited to the pilot municipalities. Allowlisted public service URLs are retained through portable metadata redaction/import; private query parameters are not retained by the redaction path. Existing manual markers remain unverified; full and map export source provenance extensions remain open.

### Candidate structured source and privacy refinement
NVE natural-hazard warning domain/probe added; disabled in application. Redacted portable packages retain only exact registered public directory URLs, not arbitrary same-origin paths; full metadata sharing remains explicit. This is intentionally more restrictive than manual source transcription. Combined revision 006365d passed the full hosted suite and repeated Kartverket probe; subsequent changes require exact-head revalidation.

NVE candidate separated into draft PR #27 following source HTTP 404; directory release remains independent. No NVE live adapter shipped.
