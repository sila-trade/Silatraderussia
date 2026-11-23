# 0006 · Neon for development and staging; real data only in Russia

**Context.** We have a Neon database (Frankfurt). Production data must be hosted in Russia (gate G1; 152-ФЗ, ст. 18 п. 5).

**Decision.** Neon serves development and staging with synthetic data and the demo scenario only. The server talks to
Postgres through one adapter with two drivers: `pg` over TCP (Render, a server in Russia, CI, local) and Neon's WebSocket driver
for environments where only HTTPS leaves the network. The connection string lives in environment variables and never
in git.

**Costs.** Neon's pooled endpoint does not keep session state (no `LISTEN`); SSE fan-out stays in-process until there
is more than one instance, then uses the direct endpoint.
