# 0017 · A sandbox: Sila's admins open any party's seat, and read the mail Sila sent

> **Superseded (October 2026).** The workflow simulation is gone from the hosted product: its companies, people,
> officers and files were removed (with a deletion recorded in the ledger for each row it held; the log and signatures
> stay), and so were seat opening, the mail reader, resets and starting points, and the two-world rules. Running two
> worlds in one database leaked the simulation into real customs and agency desks. The demo site shows Sila with
> made-up parties; the hosted product holds only real ones. `SANDBOX=on` now only marks a test deployment: Sila's test
> bank is listed, and a tester signed in at one company can act through another party's link, recorded at the keys.

**Context.** The owner tests the live product end to end with made-up companies, goods and documents, and wants to
reach every party in that scenario the way the demo's chooser opened every workspace. On a real deployment no one can
do that: each person works only in the seats their own account holds. The scenario's parties also have no mailboxes,
so the invitations, confirmations and request links Sila sends them can't be read anywhere.

**Decision.**
- **A deployment says it runs the workflow simulation.** `SANDBOX=on` turns on the simulation inside the deployment.
  It is off by default. The server warns at start when it is on.
- **Sila's admins open any seat there.** A person with Sila's admin switch sees every company and body of the
  simulation, its people and a link-only party's open links (`/sandbox/`), and opens any of those people's seats. The session works in that seat, through
  the same rules as its owner, until the admin comes back to their own; a bar on every screen says whose seat it is.
  Nobody else sees the sandbox, and an admin who loses the switch loses the seat with it.
- **What they do there is theirs.** The command log keeps the admin's account; the audit entry reads "Elena Sokolova
  (Gorizont Trade) · opened by Anna Grigorieva (Sila) in the sandbox"; the evidence ledger records the admin's seat beside
  the person's; a signature is the admin's own sign-in at Keycloak, for the person's statement. Opening a seat is in the
  audit too.
- **The mail Sila sent.** The sandbox lists every e-mail Sila sent (from the outbox), newest first, with its links, so
  each party's link can be followed as its recipient would.
- **The workflow simulation.** `npm run simulation -- start` puts in imaginary parties, one person each, for every
  workspace a party works in (a trading company, a customs brokerage, the heads of customs' four posts and the
  pre-arrival desk, Rosselkhoznadzor and Rospotrebnadzor) through the commands production uses, and nothing else: no files, documents or
  papers. Suppliers, forwarders, lines, agents and banks come in through the files' request links. That state is saved
  as the simulation's start (a copy of Sila's tables in a schema of the same database). The admin page is the workflow
  simulation: open any seat (an imaginary person has no sign-in of their own), read the mail, and one button resets
  the simulation to its start: Sila's tables go back to the start in one transaction, the sign-ins at Keycloak made since are
  removed, and whoever is signed in stays, in their own seat.

- **Two worlds, one deployment** (`server/src/core/world.ts`). The simulation is detached from the real world beside
  it. Its world: every company there when the rule came in (`sila_simulation.real_since`, kept outside the reset), the
  parties its setup adds, and whatever its parties bring in (a company or officer takes the world of whoever made it,
  so a brokerage a simulated importer invites, and registers from that invitation, is the simulation's). Everything
  else is real: a company registering itself, and what real companies bring in. Customs, the agencies and Sila are in
  both; their officers are one or the other. Each world sees only its own companies and officers; a command that would
  tie the two together is refused (`other_world`). The admin page lists, opens and reads the mail of the simulation's
  parties only, and its reset keeps the real world as it is: its rows, its ledger histories, accounts, links, keys,
  files and mail still to go come back after the tables are restored.

**Costs.** Sila's admins act for the simulation's companies and reset them: what decides a company's world is the
rule above, kept on the server, and the audit shows every seat opened. Signatures made in a sandbox are the
admin's, not the person's: they prove the flow, not the person's consent.
