# 0002 · PostgreSQL with file aggregates in JSONB, indexed columns and optimistic versions

**Context.** A shipment file is a deep object (checklist, checks, declaration, customs and agency sides, history) that
the rules read and change as a whole. Several parties change the same file at once.

**Decision.** PostgreSQL. Each object kind the rules use is a table: key, object as JSONB, `version`, and real columns
for everything a query filters on (parties, post, agencies, stage, dates), written from the object on each save and
indexed. Updates check the version they read (`WHERE version = $read`); a conflict re-runs the command on fresh data.
Accounts, sessions, the command log, the outbox, uploads and reference data are ordinary relational tables. Drizzle
defines the schema and generates migrations; migrations are plain SQL files in git.

**Costs.** Reporting across fields inside the JSON needs a column or a read table written on save. Schema changes to
the object are code changes in `types.ts`, migrated by a backfill when the shape changes.
