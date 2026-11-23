# 0001 · The rules run unchanged in the browser and on the server

**Context.** About 6,000 lines of TypeScript decide Sila's behaviour: the checklist from Russia's and the EAEU's rules, the checks,
who may do what, agencies, bank terms, valuation and signals. The demo runs them in the browser. A server that
re-implemented them would drift from the screens within weeks.

**Decision.** The rules stay one codebase (`web/src/lib/sila`). They are pure: no React, no browser APIs, no I/O. Time,
identifiers and hashing come from `env.ts`, which the server sets to the real clock, CSPRNG identifiers and SHA-256.
The server imports the same files; the browser uses them for instant feedback and the server's answer wins.

**Costs.** The rules work on a `State` object, so the server must load the right slice for each command (0003). A
CI check keeps React and browser APIs out of the core.
