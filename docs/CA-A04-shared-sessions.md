# CA-A04 — bounded shared-session pilot

This is an isolated synthetic coordination exercise, not a public service or incident-management system. The existing local workspace is separate. No production backend, broker or hosted database is provisioned.

## Architecture

Bun HTTP server, explicit loopback binding, same-origin requests and a transactional SQLite database. Accounts have server-generated identities, password hashes and revocable expiring credentials in HttpOnly same-site cookies. Enrollment requires an operator-supplied key; invitations are expiring and one-use. Membership and role checks occur server-side. Commands carry stable IDs, expected object revision, allowlisted payload and observed time. Transactions persist server-stamped actor/receipt time, state, tombstones and idempotent receipts. Conflicting updates reject instead of silently overwriting. Snapshots are polled every three seconds; a single pending command is stored by actor and session, with explicit retry/discard. No background location tracking: a deliberately shared current fix expires after 60 seconds; revocation rotates its generation.

## Local execution

Use Bun and an isolated temporary database outside the repository and web root. Run `bun install --frozen-lockfile`, `bun run build`, then launch `bun server/pilot.js` with environment variables:
- CORE_SHARED_ENABLED=1 (default disabled)
- CORE_SHARED_ENROLLMENT_KEY (operator-generated secret, at least 32 characters)
- CORE_SHARED_DB (absolute local persistent file path)
- CORE_SHARED_PORT (default 4174)

Open http://127.0.0.1:4174/shared in two independent browser profiles. Use only fictional names and observations; leave external basemap off unless deliberately permitted. Enroll, create session, invite second account, place a marker and check both views. Test conflicting revisions, connection loss and retry, one-shot synthetic location sharing and revocation, removal and session deletion. Stop server and remove the temporary database and sidecar files after exercise. Keep the key and database out of Git.

## Boundaries

Coordinator manages invitations, sectors, removal, deletion; participant creates markers/messages and edits own markers; both control only their own position. Session lifetime is seven idle days or 30 days from creation. Retention cleanup occurs on requests; no independent deletion worker. Local storage is not encrypted or atomic across tabs; use one editing tab per identity. Browser pending record is not a general-purpose offline queue. Login/creation rate limits and resource caps are pilot constraints, not a distributed abuse defense. Loopback HTTP is not suitable for remote transport. Optional external tiles disclose viewport to the provider. No actual device-to-device remote deployment, emergency message delivery, background tracking or field readiness claim.

## Release gate

Run `bun test`, typecheck, build and the isolated local/shared browser CI exercises. Review exact head and failures. Before any remote deployment, require independently verified HTTPS/secure cookies, hosted transactional database with migrations and backup/restore, identity and abuse controls, consent and retention policy, access logging/privacy review, deletion/recovery validation, load/failure behavior, mobile/accessibility acceptance, and an authorized synthetic exercise. Do not use ephemeral Vercel filesystem for durable data or enable the pilot publicly.
