# Core Awareness

Browser-based situational awareness / common operating picture **demonstration**. Not an emergency communications, dispatch, navigation or operational tracking service. Do not rely on it in an incident; use established emergency channels.

## What works
- Online Leaflet basemaps with provider attribution; local markers and scenario sector status.
- Browser-reported location if available; otherwise a labelled demonstration origin. Accuracy and altitude may be unknown. Device heading is not provided.
- Direct distance and initial bearing from the indicated origin, not a walkable route.
- Local message entries and local audible alarm; nothing is sent or dispatched.
- Bounded single-ring Polygon GeoJSON import and demonstration snapshot export. Imported area is unknown. Session state is not durable.
- Downloadable illustrative Android source, not a built or tested application; transport and automatic tracking disabled.

## Limitations
All seeded peers, messages and incident data are fictional. Online map requests go to third-party tile providers. No MQTT, real peer telemetry, terrain routing, elevation profiles, offline tile download, MBTiles mounting, authentication, multi-user synchronization or operational assurance. The direct line can cross impassable terrain; it is a snapshot, not live guidance. Polygon geometry is range-checked, not fully topologically validated. Android package identifiers retain the legacy namespace to avoid unnecessary restructuring.

## Development
`bun install --frozen-lockfile`, `bun run lint`, `bun run build`, `bun test`.
