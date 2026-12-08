# Continuity: backups, restore, recovery

## What has to survive

Everything Sila holds is in one PostgreSQL database: the files, the documents themselves (`blobs`, `blob_chunks`), the
ledger, the audit log, the chain's records and keys' state. Sign-in lives in Keycloak's own database. The code, the
contracts and the configuration are in the repository; secrets in the provider's environment variables, with a sealed
copy kept by the owner. The anchors are on a public chain and need no backup: they are how a restored database is
proven unaltered.

## Objectives

| | Sandbox (today) | Production |
|---|---|---|
| Recovery point (data lost at most) | 24 hours | 15 minutes |
| Recovery time (back in service) | 8 hours | 4 hours |
| Restore drill | Every 6 months | Every 6 months, and after any change of host |

## Backups

| What | How | Kept | Status |
|---|---|---|---|
| Database | The provider's point-in-time restore (Neon, Frankfurt) | The plan's window | In place |
| Database, apart from the provider | A daily encrypted logical export (`pg_dump`, AES-256), to storage under a different account | 35 days, the first of each month for 1 year | Waiting on the owner: storage under another account |
| Keycloak | Realm configuration in the repository (`infra/keycloak/realm-sila.json`); its users with the database export above | As above | Configuration in place |
| Secrets | The owner's sealed copy (password manager), never the repository | Current and the previous one | The owner's |
| Code, contracts, infrastructure | GitHub, and every clone | Permanent | In place |

A backup is encrypted before it leaves the database's host, readable only with a key the owner holds apart from the
hosting accounts.

## Restore

1. Declare the incident (`incident-response.md`) and stop writes: suspend the app service.
2. Restore the database to a new branch or instance at the chosen point; never over the damaged one.
3. Check it: `npm run --silent check-order` (every file in the procedure's order), then the ledger against the chain
   (`npm run ledger -- check` in `server/`, with the restored database's `DATABASE_URL` and the `APP_SECRET` of the
   deployment): every anchored batch must match. A mismatch means the restore point is wrong or the data was
   altered: stop and investigate.
4. Point the app at it (`DATABASE_URL`), start, run the health checks (`/api/health`, `/api/health/jobs`).
5. Anything after the restore point: the parties are told which steps to repeat; documents re-sent through Sila keep
   their fingerprints, so duplicates are recognised.
6. Write the review within 10 working days.

## Loss of a provider

| Lost | Effect | Recovery |
|---|---|---|
| The app host (Render) | Site and product down; data safe | Deploy the same image (`Dockerfile`) to another host with the same environment; DNS to it |
| The database host (Neon) | Product down | The independent export restored to another PostgreSQL 16 |
| Keycloak | No one signs in; links still work | Keycloak from `infra/keycloak` on another host with its database restored |
| The chain or its RPC | Records keep being kept and signed; publishing waits and catches up (ADR 0022) | Another RPC endpoint (`ANCHOR_RPC_URL`); nothing lost |
| E-mail (Gmail API) | Notices queue in the outbox and are retried while Gmail refuses them or can't be reached; one Gmail may have taken without answering is never sent twice | Another sender; the outbox delivers the backlog |

## Drill record

Each drill: date, restore point chosen, time to service, the ledger check result, what went wrong, actions. Kept with
this system.
