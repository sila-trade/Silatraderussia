# Security backlog

What the security review of 8 October 2026 found, worst first: what is fixed and what is still open, with the fix
proposed for each. The review traced each finding through the code and kept only those it could not refute (120
reports, many of them the same issue seen from different sides; merged here). Written 9 October 2026, updated the same
day after the second batch of fixes.

## Fixed on 9 October

| Finding | What changed | Held by |
|---|---|---|
| Script injection on the signing window's last page | The page reflects only Sila's own codes and a well-formed signature id; its one script is pinned by hash; every HTML answer under `/api/` runs no script | `server/test/http-pages.test.ts` |
| Account takeover from a request link | Asking for an account from a link e-mails a set-up link to the company's address on record; whoever holds the request link gets nothing more | `server/test/api.test.ts` |
| An unconfirmed account catching an invitation | Accepting an invitation sets a new password on an account nobody confirmed, signs out its sessions and detaches its seats | `server/test/api.test.ts` |
| E-mails and links between two parties seen by everyone on the file | A request's link is visible only to the two companies it is between; a company sees only the e-mails Sila sent it | `server/test/projection.test.ts` |
| The importer recording the bank's decisions | A bank is named by an address at that bank's own domain; a bank signs on its link with its full name and a code Sila e-mails to that address (5 tries a code, 10 codes an hour) | `server/test/sign.test.ts`, `bank-space.test.ts` |
| One crafted PDF freezing the server | The active-content check reads the file once, inflates compressed object streams with a 64 MB cap, and refuses what it can't read (encrypted object streams, other filters, unfinished streams) | `server/test/scan.test.ts` |
| The reader's grouping of text lines growing with the square of the words; endless retries | Lines grouped in one pass; pages with more text runs than a document carries are unreadable; a read that stopped the process six times is set aside | `server/test/reader-bounds.test.ts` |
| Client-chosen IP address | `TRUST_PROXY` takes the hop count (2 on the hosted app: Cloudflare, then Render's balancer); the address is the one Cloudflare saw | `server/test/http-pages.test.ts` |
| Every command loading every non-trading company | A command reads the public bodies (customs, the agencies, Sila) and the companies on its files or named in its arguments, nothing else | `server/test/slice-load.test.ts` |
| E-mail bursts | The same e-mail to the same address goes once in 30 minutes; an address gets at most 30 workflow e-mails an hour; a company or link at most 300 sent for it an hour; past these the e-mail is held (the notice stays in Sila). A conversation e-mails once until it is read. Invitations: 20 a day before Sila verifies the company, 100 after; the same address can't join a team twice. Account e-mails: 5 an hour per person, 20 per address | `server/test/mail-burst.test.ts` |
| `claimAccount` callable from a link | System only | `server/src/core/registry.ts` |

## Fixed in the second batch, 9 October

| Finding | What changed | Held by |
|---|---|---|
| Staff idle timeout, sign-out, e-mail change, enumeration, old links (M9, M10, L1–L3, L16, L19) | After 30 idle minutes customs and Sila staff sign in again at Keycloak; sign-out always ends Sila's own session; a new sign-in e-mail waits for the person to sign in again and the old address can take the account back for a week; registration answers the same either way; Keycloak's account console can't change the e-mail; a newer reset or confirmation link ends the older ones; production refuses a non-HTTPS address; starting a sign-in is limited per address | `accounts-hardening.test.ts`, `own-email.test.ts` |
| Tokens in the request log and at rest (M11, L13, L14) | Query strings of token routes are redacted in the log; the Gmail consent state works once; one-time links are dropped from stored e-mails once sent (kept only where the sandbox's mail view or the tests read them) | `accounts-hardening.test.ts`, `gmail.test.ts` |
| Links after a party leaves (M1) | A link works only while its request is open, its file isn't cancelled and its party is still on the file; handing a role over rotates the old party's links and ends what was released to it | `links-keys.test.ts` |
| A supplier's link changing verified details (M2) | Changing the registry, signatory or bank account re-runs the checks on what moved; buyers see that the details changed and when; no hold | `links-keys.test.ts`, `kyb-rules.test.ts` |
| A brokerage's registration link taken by another importer (M6) | Only the importer that alone invited a brokerage gets its link; once a second importer invites it the link is withdrawn and the brokerage registers from the e-mail sent to its own address | `api.test.ts` |
| Who was at the keys (M18) | An act through a link records the link, the typed name, and the signed-in person or sandbox admin who used it | `links-keys.test.ts`, `sandbox.test.ts` |
| A replaced broker amending a file (M3) | Cancelling or correcting needs the broker to still be the file's broker under a live appointment | `links-keys.test.ts` |
| eBL acts on another file; DCSA gaps (M4, M8, L23, L24, L29) | `sendEblAway` and `surrenderElsewhere` act only on the eBL's own file; inbound envelopes attach only bytes they carry, which pass the same active-content and antivirus checks as uploads; a recipient must be verified and not on hold; an issuance manifest must be signed by the carrier's registered key; the partner credential is used only by verified companies not on hold | `dcsa.test.ts` |
| Bank decisions in customs' and the agencies' history (M5) | Bank events go only to the importer and the bank; others see that a step happened, not what it was | `bank-space.test.ts` |
| A signature used for another act (M19) | A signature names its act (the command and the file); the command refuses one made for anything else; pending rows can be withdrawn, signed ones never change | `sign.test.ts`, `signed-acts.test.ts` |
| The public ledger walk (M7, M21) | One event or one document no longer opens the rest: earlier events and a file's history are for its parties; the chain carries a derived digest, not the document's SHA-256 | `api.test.ts`, `chain.test.ts` |
| Resource exhaustion (H2, H3, H4, M12–M16, L11, L18, L26) | PNG dimensions read from the header and capped at upload and before every decode; PDF inflation budgeted; Sila's PDFs wrap text in one pass with a cell cap; bodies checked for a caller before they are read, with route-specific size limits and a request timeout; event streams capped per session and rechecked; state reads limited and shared while in flight; downloads streamed with a concurrency cap; PDF builds once at a time per set; uploads budgeted in bytes and unreferenced ones swept; signature starts limited and swept; refused commands keep a digest of their arguments and commands are counted in bytes; outbound fetches have a total deadline and a size cap; the public verifier, ledger history and health probe are indexed, paged or cached; the OCR service caps page size, needs its token and compares it in constant time. Limits sit well above any day's real work | `resources.test.ts`, `reader.test.ts` |
| Sandbox (M20, L12, L20, L25, L28) | Reset runs in one transaction past the append-only guards and keeps Sila's staff, partners, settings, rules, keys and the admin trail; an admin can't open a colleague's seat or read staff's account e-mails; a simulated officer can't act on a real file | `sandbox.test.ts` |
| Naming any company as a party (H1) | The server takes only what the screens offer: a party named by its id is a company of the kind its role takes (a supplier, a forwarder, a shipping line or agent, a bank), in the namer's world; never customs, an agency, Sila, a brokerage or an importer; anyone else is named by e-mail as a new party. A party is asked only for what it still owes on the file. Acts on an eBL's title through a link take the code Sila e-mails to the company | `naming.test.ts`, `sign.test.ts` |
| Smaller ones (L4–L10, L15, L17, L21, L22, L27, L30, L31) | A supplier's record shows each buyer only its own; one error handler; documents `no-store`; verifying by number shows an eBL's holder only to parties; company e-mails are one address and `mailto:` links encoded; rule conditions capped; the secret scan and `.gitignore` know Sila's secret names; CI's actions pinned to their commits; drafts cleared on sign-out; `TRUNCATE` guarded on the append-only tables; `my-data` complete; live-update events carry no ids; bank-set references with 80 random bits; CI tokens read-only | `api.test.ts`, `sign.test.ts`, `projection.test.ts` |

## Fixed on 25 October

| Finding | What changed | Held by |
|---|---|---|
| O1: the app's database role could disable the append-only triggers (L21) | The app works under its own database login, which reads and writes rows only; the tables, their guards and the migrations belong to the login migrations run under, so the app's login can't alter a table or switch a guard off (`server/src/db/roles.ts`) | `db-roles.test.ts` |
| O4: the daily reminders read every open file in one command (M17) | The round takes the open files 200 at a time, each page its own command (`server/src/ops/round.ts`) | `round-pages.test.ts` |

## Open

| # | Finding | Proposed fix |
|---|---|---|
| O2 | Request-link tokens are kept readable so the importer can copy a party's link again (L14, low) | Hash them and show a link once, as an invitation; until then a link closes with its request and is rotated when its party changes |

## Note

The banks' domains (`web/src/lib/sila/banks.ts`) come from the banks' own sites. A bank whose trade finance desk writes
from another domain is refused until the domain is added there.

A bank not on Sila that works only in its own system releases the documents there. The importer records that release
(`recordBankRelease`, 26 October): its own signed statement, shown as the importer's ("… recorded that the bank
released the documents"), with the bank's reference and the day. It is never written as the bank's act, it is refused
where the bank is on Sila or an eBL is on the file, and the broker sees only that the documents are out of the bank
(`server/test/bank-release-outside.test.ts`).
