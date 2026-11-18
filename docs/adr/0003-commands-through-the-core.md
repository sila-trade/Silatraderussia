# 0003 · Every change is a command run through the shared actions on a loaded slice

**Context.** The browser changes state through about 65 actions in `store.ts`, each checking `policy.ts` and writing the
file, its history, notices, e-mails and the audit log together.

**Decision.** The actions move into `actions.ts` as pure functions `(st, actor, ...args)`. `POST /api/commands/:name`
authenticates the seat, validates the arguments, loads the slice the command reads (the file and what it references, the
files the cross-file checks compare against, the reference data), runs the action with the session's actor (never the
client's), diffs the slice and writes the difference in one transaction with version checks, the command log and the
outbox. Every command carries an idempotency key.

**Costs.** A slice that misses something an action reads would decide on partial data. Each command's slice is
declared next to it and covered by a test that runs the command on the slice and on the whole state and compares.
