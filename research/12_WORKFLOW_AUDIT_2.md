# 12 — Workflow audit 2: every party, every function

Written 2026-10-02, after the arrival-to-collection work. Method: a new import (SF-26-0417, office chairs and desks, sea Foshan → Shuwaikh, cash against documents, CIF, with a forwarder) was opened from nothing and taken through every party on a phone, logging what each person is told at each step; then every page and every store action was read for what it lets each party do. Severity: **blocker** (the flow stops), **wrong** (it says or allows something untrue), **missing** (a real job the party can't do), **polish** (works, reads badly).

---

## 1. What works end to end

| Party | Works |
|---|---|
| Importer | Guided new shipment; one request per party (copy or e-mail it); next step on every file; the guide in date order; documents grouped by what can be done; originals (courier, bank, telex); surrendering the eBL; approvals tracked with reference and inspection date; goods and duty with the estimate; duty paid; container returned; change dates; messages |
| Supplier (link) | Its own checklist with how to get each document; upload, read, confirm, sign; corrections shown straight away; eBL first; ship date; messages with the buyer; optional account |
| Forwarder (link) | Bill of lading or air waybill with the sailing confirmed; by sea also the arrival notice and delivery order; arrival date |
| Shipping agent (link) | Arrival notice with charges and free days; the delivery order once charges are paid and the bill is handed in or surrendered; arrival date |
| Broker | Desk of next steps; client files; codes confirmed against the tariff; charges paid; original handed in; prepare (clerk) and approve (licensed); MicroClear's duty against the estimate; customs check and inspection date; release; collection |
| Customs | One post at a time; files shared before arrival; look up and verify; questions to the broker inside the file; review; the post's numbers and brief |
| Sila admin | Verification queue (registrations, invited suppliers); reading review queue; document rules on and off; audit log |

---

## 2. Gaps

### Blocker (fixed in this pass)

| # | Where | Gap |
|---|---|---|
| B1 | Importer, arrival | With the originals at the bank, the importer's "collect the originals" step was replaced by "the broker pays the charges" once the arrival notice came in, while the broker waited for those originals: nobody could move. **Fixed:** the importer's originals step now comes first. |
| B2 | Forwarder, supplier links | A transport document due today could only be sent from 10:00 that day (the ship's time of day), so for the first hours it was due and couldn't be sent. **Fixed:** "can be sent from" starts at the beginning of the day in Kuwait. |

### Wrong

| # | Where | Gap |
|---|---|---|
| W1 | Broker, after filing | Release and collection can be recorded before the ship arrives, and the journey marks the goods "Arrived" as soon as they are declared. A declaration can be filed before arrival; release and collection can't happen before it. **Fixed:** release only once the goods have arrived (the delivery order is out or the arrival date has passed); the journey no longer marks them arrived when declared. |
| W2 | Supplier, forwarder, agent | They have no workspace any more, yet notices about their documents (a correction asked by the broker, a customs question) go to a workspace inbox nobody reads, and the importer's next step says "they were told inside Sila". They need the e-mail with their link, and the file should show it was sent. **Fixed:** anything for a supplier, forwarder or agent goes out as an e-mail from Sila with their link; each request shows when Sila e-mailed it and when the link was first opened. E-mails people send from their own mailbox aren't tracked: Sila can't see them. |
| W3 | Broker messages | The broker can message the supplier, forwarder or agent from the file, but their link page only shows messages with the buyer, so the broker's messages are never seen. **Fixed:** the link page shows messages with the buyer, its broker and anyone else on the file who wrote. |
| W4 | Importer, documents | The "Remind" button shows on the supplier's group minutes after the request went out, though the next step rightly says it's too soon. **Fixed:** "Asked today" instead of Remind for the first 12 hours. |
| W5 | Declaration sheet | When every document is in, the sheet's next step is headed "Not ready". **Fixed:** "Almost ready" while Sila is still checking what was read. |

### Missing

| # | Where | Gap |
|---|---|---|
| M1 | Broker | A broker can't open a file for a client, or invite a client company to appoint it. Many importers leave all of this to their broker; brokers are the way in (free for brokers). **Fixed:** the broker opens a file for any client who appointed it, and invites client companies by e-mail. |
| M2 | Every company | No team management: a trading company can't add colleagues, a brokerage can't add clerks, and the head of a customs post can't give or remove an officer's access (the page is read-only). Registration tells companies to "add colleagues once you're in". **Fixed:** see §4. |
| M3 | Importer | A file can't be cancelled (opened by mistake, order cancelled) or have its details corrected after opening (supplier, goods, broker); only the dates change. **Fixed:** correct the goods, payment, supplier or forwarder (while they haven't sent anything) and broker; cancel with a reason. Both until the declaration is filed. |
| M4 | New sea files | No container numbers are asked for or read when the bill of lading comes in, so the empty-container return never comes up on a new file. **Fixed:** container numbers are confirmed from the bill of lading (none for a shared container). |
| M5 | Customs | The officers page lists every customs person, not the post's own officers. **Fixed:** the post's officers and the post's access log only. |
| M6 | Sila admin | Organisations are read-only: no suspending a company or fixing its details; no adding a document rule (only on and off). **Fixed:** edit, suspend and reinstate companies; add document rules. |

### Polish

| # | Where | Gap |
|---|---|---|
| P1 | Forwarder link | When the forwarder also handles arrival, the page is titled "Arrival notice and delivery order" though it owes the bill of lading first. **Fixed.** |
| P2 | Importer, waiting | "Waiting on Al-Wafra: bill of lading, arrival notice and delivery order" lists the delivery order before it can be issued. **Fixed.** |
| P3 | Invited suppliers | Their invoice numbers read "ORG-INV-…" (from an internal id) instead of the supplier's name. **Fixed:** the supplier's initials. |
| P4 | Trader views | Internal terms still show in places (hashes, "anchor batch", "pre-arrival lane"): the plain-language sweep. **Fixed** in the file, the history and the customs card. |

---

## 3. Fix order

1. **Correctness:** W1 (release and collection only after arrival; "Arrived" from the date or the delivery order), W2 (e-mail log for link parties), W3 (the link shows messages from everyone on the file), W4, W5.
2. **Brokers as the way in:** M1, opening a file for a client and inviting a client to appoint them.
3. **Teams:** M2, adding and removing people for companies and brokerages, and officer access for the head of a post (with M5).
4. **Files:** M3 (cancel, correct details), M4 (container numbers from the bill of lading).
5. **Admin and polish:** M6, P1–P4.

---

## 4. Decisions after the audit

**Business to business only, for now.** Every account belongs to a registered company: a trading company (importer) or a customs brokerage, plus customs posts and Sila. A private person importing for themselves doesn't get an account in the first stages; their broker opens the file for them (M1). Suppliers, forwarders and shipping agents keep working through request links.

**One kind of user, two switches** (replaced the two roles per company after review: a clerk and a licensed broker had the same access except approving and running the team). Everyone in a company works all of its files; an **admin** adds and removes people, and at a brokerage a **licensed broker** (own licence, checked by Sila) approves declarations. At customs the head of a post is its admin. The table below is kept for the record.

**Before that: two roles per company, one runs the team.**

| Company | Runs the team | Works files |
|---|---|---|
| Trading company | Signatory: signs documents and broker appointments, adds and removes people | Staff: opens files, requests and checks documents, uploads, pays, messages |
| Brokerage | Licensed broker: approves declarations, answers customs, adds and removes people; needs their own licence | Clerk: works client files, prepares declaration sheets, pays charges, hands in originals |
| Customs post | Head of post: the post's numbers and brief, gives and removes officer access at the post; appointed by the administration | Officer: looks up, verifies, reviews shared files for the post, asks brokers |

How it works (built):
- Adding someone sends an invitation; they show as **Invited** until they first sign in.
- A new signatory, or a new licensed broker (with their licence number), goes to Sila's verification queue and shows as **Being checked**; until Sila confirms them they work as staff or clerk, so an unchecked person can't sign or approve a declaration. If Sila doesn't confirm them, they stay in the other role.
- Nobody changes or removes themselves, and a company always keeps at least one person who runs the team.
- Removing someone ends their access; their name stays on what they did.
- A head of post adds officers to their own post only and sees only that post's officers and access log.
- The account menu lists the real team (and, for customs, the other posts).

**Customs, without integration** (approved after the audit; the decision always stays in MicroClear; builds on 10 A5–A7):
- **Signals on each shared file**, most serious first: a failed check (a reused invoice or an invoice that doesn't add up is high), a sender Sila hasn't verified, a line value per kilo under half the median of other shipments with the same 6-digit HS code (needs at least two others), invoice line origins that differ from the certificate of origin, an approval still missing within a week of arrival, and less notice than the post asks for. Advisory only, and never another trader's file. "First shipment on Sila" was tried and dropped: early on it flags nearly every trader, and their real history is in MicroClear.
- **The arrivals list** groups shared files by arrival day (due already, today, tomorrow, this week, later), the files to look at closely first within each day. Officers can switch on a shift-start e-mail carrying counts and a link only.
- **The head of a post owns its rules**: turns off rules beyond the legal baseline, sets the notice it asks for, and signs. New files at the post get the signed rules; a rule Sila adds later waits there for the head's next signature. Sila's rules page shows where a rule is off or waiting.
- **The head assigns files** to the post's officers; an officer sees "Assigned to you". Assignments are in the post's access log.
- **The declaration card** shows what the broker recorded from MicroClear (temporary number, duty, declaration number, release). Officers no longer retype MicroClear notes.
- **The integrity brief** (already on live data) adds the signals on shared files.
