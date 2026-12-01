# CA-A09 source governance — second pilot increment

Reviewed 30 November 2026. Entries are linked public metadata, not fetched incident data. The 28 directory entries in serviceAwareness.ts have distinct source IDs, category, geographical association, review date and limitations. All source links require an explicit user action. No provider receives workspace coordinates from this feature. Search indexing or public HTML discovery does not verify live feed operation. IHK and Telenor were found in official search results but direct fetch failed in the research environment; their links are retained with no live-access claim. Public duty contacts checked against the linked municipal pages; Halden's page explicitly warns it may be outdated. Contacts are not copied into private workspace contacts.

| Source | Interface / geography | Acquisition decision | Licence / constraints |
|---|---|---|---|
| Oslo, Lillestrøm, Eidfjord, Halden, Bergen | Official municipal HTML, municipal area; notice and advice pages differ | Directory / manual summaries of notices only | Automated access, redistribution, cadence and completeness not established |
| Elvia, BKK, IHK | Official outage/works websites, regional candidates | Manual only | Structured interface permission, exact service polygons, cadence and completeness not established |
| Telenor, Telia, ice | Official disruption sites, national links with actual service footprint unknown | Manual only | No supported public incident API verified; avoid customer-specific URLs and account data |
| Nkom | Coverage references and periodic statistics | Directory only | Coverage is not live availability; no address data acquisition |
| Kartverket | Administrative units REST, WFS and GeoJSON | Documented static boundary candidate | Confirm exact dataset licence, CRS and release; use local spatial joins after acquisition |
| NVE/RME | Public area-concession information | Directory only, static concession dataset candidate | Confirm dataset metadata/licence; not service state |
| MET | CAP XML and RSS, national/coastal warning areas; beta GeoJSON | Structured candidate, disabled | CC BY 4.0/NLOD per API licence; identifying user agent, expiry/cache headers, rate handling, backend proxy; no direct browser polling |
| Varsom | Natural-hazard warning service and API references | Directory only pending product-specific review | Verify licence, update/cancellation semantics, access terms and geographic precision |
| Statens vegvesen | Public traffic portal, DATEX II XML | Directory only; structured requires access registration | NLOD per catalogue; do not automate without required registration |
| Public transport, district heating, digital services | Not yet independently qualified | Further investigation | No acquisition |

Reference documentation:
- https://kartverket.no/api-og-data/grensedata
- https://ws.geonorge.no/kommuneinfo/v1/static/openapi_doc.json
- https://data.norge.no/en/datasets/601a115b-c20c-3bc1-a8e9-53f9ea718230/administrative-enheter-kommuner
- https://api.met.no/weatherapi/metalerts/2.0/documentation
- https://api.met.no/doc/TermsOfService
- https://api.met.no/doc/License
- https://www.met.no/vaer-og-klima/ekstremvaervarsler-og-andre-farevarsler/deling-av-farevarsel
- https://dataut.vegvesen.no/dataset/trafikkmeldinger
- https://www.varsom.no/om-varsom/dette-er-varsom/

No incident acquisition enabled. Last verified source-page review is not a last successful incident retrieval timestamp. No active reports is not inferred from lack of data.

## Local service library
Explicit saved-source IDs and user-transcribed reports use a separate versioned browser store, bounded to 100 reports and 400,000 characters. Original source URL, source ID and user-entered status are retained; local recorded/edited times never masquerade as provider publication, retrieval or observation time. No provider incident ID or geometry invented. Restoration and cancellation statuses are user transcriptions only. Failed and stale writes retain prior storage. Reports do not automatically create workspace markers; bookmark and report stores are intentionally separate from workspace backup/reset and portable packages. The service library has its own validated backup, clear and restore actions; these do not modify existing map records. To delete a report, use Remove report. Explicit marker creation uses the chosen map centre or saved location, not provider geometry. Source snapshots can be attached to existing markers and areas. Full metadata and notes export can preserve the report snapshot; when notes or metadata are excluded, only the qualified public directory source identity is retained, not report content or arbitrary same-origin paths. Five pilot municipalities can be resolved locally using qualified administrative boundaries; this does not establish provider territory or impact geometry. No live report layer or official incident lifecycle. Browser coverage is controlled synthetic validation, not verified availability of public sites.


## Further structured source qualification — 30 November 2026
- MET MetAlerts: documented current RSS index and immutable CAP messages. Current terms https://api.met.no/doc/TermsOfService and product https://api.met.no/weatherapi/metalerts/2.0/documentation require application identification, expiry and conditional cache handling; each CAP file acquired once. Beta GeoJSON is explicitly unsuitable for high-volume production. No client polling or live adapter enabled. A durable shared cache and cache-aware backend must be verified before activation.
- NVE flood and landslide warnings: documented versioned JSON APIs, NLOD, official documentation https://api.nve.no/doc/flomvarsling/ and https://api.nve.no/doc/jordskredvarsling/. Qualify specific current-warning endpoint, schema and municipality identity semantics before enabling; not the Regobs observation feed.
- Entur: open SIRI SX / GTFS-RT service alerts and Journey Planner, see https://developer.entur.no/open-data/realtime and https://developer.entur.no/terms-of-service. NLOD attribution and identifying client header; scope transport service reporting rather than service availability. No acquisition enabled.
- NVE public concession area information: https://www.nve.no/konsesjon/konsesjonsbehandling-av-nettanlegg/soeke-om-omraadekonsesjon/ and https://kartkatalog.nve.no/. Investigate only administrative provider responsibility, not technical infrastructure layers. No geometry acquisition or provider assignment in this increment.

### NVE warning adapter candidate
The versioned flood and landslide Warning/1/{start}/{end} endpoints are documented public JSON GET operations. A bounded one-day national probe is added with a 20-second timeout per source. No geographic user data, credentials, polling, runtime integration or persistence of provider responses. NLOD and original source/Varsom links are required. The documentation prefers presenting all warning information; candidate normalisation is not a substitute for the full official warning. Records are warning predictions, not reported infrastructure failures. No empty-response safety claim. Timestamp strings without explicit timezone remain raw; unsupported or contradictory response shapes fail. Probe and fixture validation are separate. Source availability, browser CORS, cache and publication semantics need validation before activation.

Source probe 46410441391 returned HTTP 404 for both endpoints. Candidate isolated in draft PR #27; no runtime integration or source check dependency on this directory branch. The failed source does not establish that no warnings exist.


### Independent source qualification — 30 November 2026

- NVE's published [flood](https://api.nve.no/doc/flomvarsling/) and [landslide](https://api.nve.no/doc/jordskredvarsling/) documentation points to API01 hydrology forecast v1.0.10 Swagger. The published `/Warning/{language}/{start}/{end}` operation is identical to the two previously failed probes, so this is not a new endpoint and no repeat request was made. NVE documents NLOD/CC BY 3.0 Norway-compatible licensing and expressly disclaims data accuracy and timeliness. This is not proof of working acquisition, browser CORS, freshness or incident-geometry semantics. Retain draft PR #27 and qualify the specific operation before enabling it.
- MET [MetAlerts 2.0](https://api.met.no/weatherapi/metalerts/2.0/documentation) exposes CAP warnings and RSS discovery. Its [current terms](https://api.met.no/doc/TermsOfService) require responsible human acceptance, identification and cache-conscious request behaviour. No automated acquisition added. Do not substitute municipality boundaries for CAP warning geometry.
- Entur [real-time data](https://developer.entur.org/pages-real-time-intro/) describes Situation Exchange (SX); [access](https://developer.entur.org/pages-intro-setup-and-access/) and [identification](https://developer.entur.org/pages-intro-authentication/) require separate qualification. Transit alerts are not utility outages. No integration enabled.

The manual directory release is independent of these candidates. External authoritative impact polygons/layers remain gated on source-specific permitted, validated geometry. User-created areas and approximate markers remain local, with source snapshots attached explicitly.
