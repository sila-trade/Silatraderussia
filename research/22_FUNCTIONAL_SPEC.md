# 22 · Consolidated functionality and backend readiness

Written 3 October 2026, after a readiness audit of the whole platform. It is the one reference for building the back end: who uses Sila, what it holds, every action with who may take it and what it changes, the rules, and what the prototype only simulates. Where 07 and 17 §2 list functions differently, this note is current.

The code it describes: `web/src/lib/sila/`. `store.ts` holds every action, `policy.ts` the permission rules every action checks, `engine.ts`, `agency.ts`, `signals.ts`, `valuation.ts` and `tariff.ts` the rules, `types.ts` the data.

## 1. Readiness in brief

| Area | Where it stands |
|---|---|
| **Functions** | Stage 1 (documents) is complete, with the parts of stages 2 and 3 listed in §4: customs desk, agency desk, eBL, bank link. Every action works end to end in the browser, in English and Arabic, on phone and desktop. |
| **Rules** | Fixed and deterministic, about 2,700 lines of TypeScript: 28 checklist rules, 9 file checks, 9 agency checks, customs signals, valuation, origin, export declaration, monitoring. No AI decides anything (21). |
| **Permissions** | One table (`policy.ts`, §4), now checked inside every action, not only by the screens. |
| **Data** | Shaped for a database (ids, references, versions, histories), but held in one browser, with some parts simulated (§7). |
| **Back end** | Not started. §9 sets out the boundary, the order and the decisions it needs. |

## 2. Who uses Sila

| Who | Organisation kind | Works in | Notes |
|---|---|---|---|
| Importer | trading (importer) | Trade workspace | Opens files, keeps company papers, appoints brokers, shares with customs |
| Exporter or forwarder on Sila | trading (exporter, forwarder) | Trade workspace, or its request link | Sees the files it is on and what it owes |
| Supplier not on Sila, shipping line, shipping agent | trading, carrier | Request link per file, e-mailed | Works from its links, or finishes a pre-filled sign-up from one and works from an account (its files in one place). Where the file's bill is an eBL (by sea, when the importer recorded that the buyer and seller agreed on one; paper or a sea waybill needs nobody on Sila) and the eBL passes through it (the shipper, the bill's issuer, the banks, the ship agent), it registers from its link before it does anything on the file (research/26 §2) |
| Importer's bank | bank | Request link per file | Letters of credit and collections |
| Customs broker | broker | Broker workspace | Clients by appointment; a licensed broker approves declarations |
| Customs | customs (one administration) | Customs workspace | Officers belong to a post; the head of a post is its admin; the pre-arrival desk has no post and sees every post |
| Agencies | agency (PAFN, PAI) | Agency workspace | See the files that reached them, whose goods they approve |
| Sila | operator | Admin workspace | Verification, monitoring, rules, organisations, audit |

Two switches on a person: **admin** (adds and removes people; at customs, the head of the post) and **licensed** (a broker's own licence, checked by Sila, needed to approve a declaration).

Verification has two forms. Kuwaiti companies are checked once on registration, from the papers they give in its second step: an importer its commercial registration, import licence (Ministry of Commerce and Industry), signature authentication and chamber membership (KCCI); a brokerage its commercial registration, customs broker licence (General Administration of Customs), signature authentication and chamber membership. Until they are on the account, and then until Sila has verified it, the company acts on no shipment: it adds its papers and its team and keeps its own details, and every other command is refused. Foreign suppliers carry four checks (registry, signatory, bank account, chamber of commerce), each with where it was made, and are monitored all the time: sanctions screening every morning, registry watched daily, a new bank account or signer holds that check, and patterns across files go to Sila's reviewers (20 §2).

**Screens.** Trade: home (next steps), shipments, a file (overview, documents, goods and duty, checks, messages, customs, history), a document set for a bank, new shipment, messages, sent and received, company papers, partners and broker, company and team. Broker: desk, client files and the declaration sheet with its filing package, a document set for a bank, clients, messages, government questions, team. Customs: overview, a shared file (review, documents, goods and value, checks, questions, history), arrivals, look up and verify, questions to brokers, the integrity brief, officers, post settings. Agency: overview, a file (before arrival, documents, goods, questions, history), look up and verify, measures, questions. Sila: overview, verifications, monitoring, uncertain reads, organisations, document rules, audit log. Request link: one file's items for a supplier, forwarder, shipping agent, line or bank, with the bill of lading editor for the issuer and the supplier's document set for its bank. Public: verify a document by its number (or a document set by its reference), the eBL page, and the website.

## 3. What Sila holds

| Object | What it is | Key states |
|---|---|---|
| Organisation | A company, the customs administration, an agency, Sila | verified, pending, unverified; member or link-only; suspended |
| Person | Someone at an organisation (or a customs post) | invited, active, left; admin; licensed (checking, confirmed) |
| Appointment (mandate) | An importer appointing a broker, with consent to share files with customs | pending (invited), requested (signed, waiting for the broker), active, ended (declined when the broker said no) |
| Company paper | Commercial registration, import or customs broker licence, signature authentication, chamber membership: given once when the company registers, kept on its account; no file lists them, its checks and declaration sheet read them from the account | valid until; renewed as a new version |
| Shipment file | One import: parties, route, post, dates, terms, payment, goods lines, references | stage (derived, §5): collecting, problems, ready, declared, released, done, cancelled |
| Checklist item | A document the file needs, with who owes it and by when, from the rules (or a customs or agency question) | to submit, to confirm, checked, needs correction |
| Document | A submitted, signed document with what was read from it; corrections make new versions | version chain; fingerprint |
| Request | A link to a party for the items it owes on one file, e-mailed when it isn't on Sila | open, done; sent, opened |
| Check | The result of one file check (§6.2), with the documents it read | pass, warn, fail, pending |
| Declaration | The broker's declaration, prepared and approved in Sila, then filed in MicroClear from the sheet (ADR 0024) | not ready, draft, approved (declared; Sila's last step) |
| Duty estimate | Worked out by Sila from the tariff and the CIF value in the checked documents | amount |
| Originals | Where the paper bills of lading are | courier, bank, telex; received |
| Bank case | A letter of credit or documentary collection at the importer's bank | waiting, examining, discrepant, payable, released; waiver |
| Document set for a bank | The documents picked for a bank, each at its version then, with Sila's pre-check against the terms (16 §5.1) | reference; documents; pre-check; maker; a bank outside the case and its reference |
| Bill of lading | Prepared, checked by the shipper and issued in Sila | draft, checking, changes, approved, issued; amendment |
| eBL | Title record of an electronic bill of lading | active, surrendered, paper; holder; endorsement chain |
| Customs side | The importer's consent, when the file reached the post and each agency, review before arrival, questions, views | consented; reached; reviewed |
| Question | From customs or an agency: in words, answered in words; about a document, a checklist item with the importer (an amended invoice or packing list, a replacement certificate), which it passes on to the issuer or answers without the document; a reply in the conversation keeps it open | open, answered |
| Agency side | An agency's work on a file: checked, plan, expected day, warehouse request, outcome | each recorded with the agency's reference |
| Measure | An agency's precautionary measure on a product, by country or company | in force, lifted |
| Uncertain read | A field read with low confidence, for the uploader to confirm | open, confirmed, corrected |
| Verification | A company's or a broker's licence check, for Sila to decide | pending review, verified, rejected |
| Rule, post settings | The checklist rules; each post's notice period and rules, signed by its head | active; approved |
| Message, notice, e-mail | Between organisations; in-app notices; e-mails Sila sent with their links | read |
| File history | Every event on a file, hash-chained | append-only |
| Audit log | Every action, by whom, in which workspace (and post) | append-only |

## 4. Who may do what

Every action below checks its rule before it changes anything (`policy.ts` and the action in `store.ts`). "On the file" means its supplier, forwarder, shipping agent, importer or broker, or the line asked to issue its bill of lading. "Importer's side" means the importer and its broker.

### Accounts and companies

| Action | Who | When | What it changes, and who hears |
|---|---|---|---|
| Register a company | Anyone | Trading company or brokerage | Company and signatory, then its papers (registering's second step); Sila's verification queue. An invited client completes the company its broker created |
| Finish sign-up from a link | The party the link was sent to | Company not yet a member | Member; verification pending; Sila hears |
| Add, change, remove a person | Admin of the same company (head of post at customs) | Not themselves; customs: own post's officers | Person invited or removed; a broker licence goes to Sila to check |
| Appoint a broker | Trading company | Its papers in; broker registered on Sila | Signed appointment, valid a year; the broker hears and answers it in Requests. The shipments it was signed for wait for the answer. A brokerage that invited the importer, or an appointment in force being renewed, takes effect as signed |
| Accept an appointment | The brokerage it names | Signed, not answered; its papers in | Active; the shipments it was signed for go to the broker; the importer hears |
| Decline an appointment | The brokerage it names, with an optional reason | Signed, not answered | Ended; the shipments have no broker again; the importer hears, with the reason |
| Change customs-sharing consent | The importer on the appointment | | Appointment |
| End an appointment | The importer or the broker on it | | Ended. Files keep their broker until the importer changes it on each |
| Invite a client | Broker | | Company and a pending appointment; e-mail with a link to register |
| Invite a supplier | Whoever opens the file (importer or its broker) | Same e-mail invited once | Link-only company |
| Renew a company paper | The company | | New version read by its files not yet declared |
| Change bank account or signer | The foreign supplier | It has verification | That check held; Sila's reviewers alerted; buyers see it |

### The file

| Action | Who | When | What it changes, and who hears |
|---|---|---|---|
| Open a file | Importer; or a broker for a client who appointed it | The importer's papers in (and the broker's) | File, checklist from the post's rules (no company papers), broker appointment attached, requests to supplier and forwarder, bank case; the importer's consent to customs before arrival recorded; nobody at customs or an agency is told yet |
| Submit a document (its form starts empty: the sender types or confirms what this document says, nothing is taken from the file or another document) | The company that owes the item | Item open; file not cancelled | New document or version, seen by the importer only until released (ADR 0014); checks run; importer told; a customs question answered when the asker sees it; bank told when its documents are complete |
| Release documents (Update parties), or send them automatically (the file's setting) | Importer; its broker to customs and the agencies, with the appointment's consent. Not signed: kept in the history with who and when; set to send automatically, each document goes to the parties that use it as it comes in | Documents on the file it sees; parties the file names | Each tagged party sees those documents at their version, and is told; customs and the agencies get nothing before the supplier's invoice is in. The first documents sent to customs, or to an agency, are when the file reaches it: one notice (customs' e-mail goes at once only when the goods arrive within the post's notice window, otherwise in the officers' daily e-mail), none per later document; questions they answer are answered |
| Confirm or correct an uncertain read | The company that uploaded the document | Read open | Value applied; checks run |
| Add a document from the library | Anyone on the file | | Document added; checks run |
| Name its forwarder | The supplier, under C and D terms (it books the transport) | No forwarder yet; transport document still to send | The forwarder gets its own link and owes the transport document; the importer is told. Under E and F terms the importer names its forwarder when opening the file |
| Remind a party | Importer's side | Items open | One open request per party, added to; e-mail or notice |
| Pass on what customs or an agency asked for | Importer's side | A request still with it, naming who issues the document | The issuer owes it (its open request added to); one e-mail with what was asked, by whom in full, and why; the history says who asked whom |
| Answer a request without the document | Importer's side | Request open | Answered with its words (an inspection in Kuwait instead); the item leaves the checklist; the asker told, and decides in its own system |
| Ask for a document good to add | Importer's side | It applies to the goods; not asked yet | On the checklist and the issuer's request, with what it is for |
| Send back a document | The importer, or the broker once it is released to it | Document submitted | Needs correction with the reason; owner told |
| Move dates | Anyone on the file | Until released | Due dates move; everyone told |
| Correct details, cancel | Importer, or the broker who opened it | Until the declaration is approved | Goods, payment, supplier or forwarder (while they've sent nothing), broker, type of goods (checklist rebuilt); cancel closes links |
| Consent to customs before arrival, or withdraw it | Importer; or its broker with consent | | Consent only: the file reaches customs and each agency with the documents later sent to them (from the supplier's invoice). Withdrawn, a desk it had reached is told and the file leaves it |
| (Automatic) goods no longer an agency's | Sila | The supplier's invoice, or a correction of the goods, drops all goods an agency approves after the file reached it | The agency is told once; the file leaves its desk. An agency the file never reached hears nothing |
| Track an agency approval | Importer's side | Item open | Applied (reference), inspection day |
| Confirm the codes | The file's broker | Once | Codes confirmed, by whom |
| Message | Companies on the same file, or a broker and its client | | Message; e-mail if the other side works by link |

### Bill of lading and eBL

| Action | Who | When | What it changes |
|---|---|---|---|
| Name the shipping line | The supplier who owes the bill of lading | Item open | The line gets its own link and owes the item |
| Start, edit, send for check | The issuer (forwarder or line) | Draft or changes asked | Draft; the shipper checks it |
| Approve or ask for changes | The shipper | Draft sent for check | Approved or changes |
| Issue as eBL, sea waybill or paper | The issuer | Approved (eBL: issuer and holder verified) | Document in the file; title record for an eBL; the agent who issues the delivery order set |
| Endorse the eBL to the importer | The holder | Active | Holder changes |
| Surrender the eBL for delivery | The holder | Active | Holder is the agent; delivery order asked |
| Switch the eBL to paper | The holder | Active | Paper originals |
| Ask for an amendment | The holder (eBL) or importer's side | Issued | Back to draft; the issuer's link reopens |

### Declaration

| Action | Who | When | What it changes |
|---|---|---|---|
| Prepare the declaration sheet | The file's broker | Every item checked | Draft |
| Approve and sign | A licensed broker at the file's brokerage | Draft | Approved: the file is declared and archived; the broker files it in MicroClear from the sheet (ADR 0024) |
| Download the declaration data (WCO) | The broker; customs | | Nothing: a file to take into a customs system |

### Bank

| Action | Who | When | What it changes |
|---|---|---|---|
| (Automatic) documents complete | Sila | Every document the credit or collection calls for is checked | Bank gets its link; a credit to examine, a collection payable |
| Documents comply, or discrepancies; accept a waiver | The bank | Letter of credit, examining (or discrepant and waived) | Payable, or discrepant (exporter told) |
| Waive the discrepancies | The importer | Discrepant | Waiver for the bank to accept |
| Release the documents | The bank | Payable | Released; paper originals received |
| Name the bank it presents through (optional) | The seller | Paid by letter of credit or collection. Offered beside an eBL (before it is endorsed on; the bank the credit is available with first) and as one optional field when it makes its set | With an eBL, that bank is endorsed to next once Sila has verified it; otherwise its name goes on the set |
| Make a document set for a bank | The seller, the importer or its broker | Paid by letter of credit or collection; not cancelled; only current documents of the kinds a bank takes | A set with its reference and pre-check, verifiable by anyone; history entry. Seen by its maker and the importer's side |
| (Automatic) the credit's documents | Sila | A letter of credit goes in, or a new version of it | Each document it calls for that the checklist doesn't hold goes on the seller's list, due by the last day to present (21 days after shipment, never after expiry); one a new version no longer calls for, not sent yet, comes off. Only the bank gets them (in the seller's set), the broker only what customs uses too |
| Refuse with the documents named | The bank the set was presented to | Its refusal, with the discrepancies | The documents named go back to their sender as returned for correction, with the bank's words; the importer may waive or wait for corrected ones |
| Present a corrected set | The seller | The earlier set refused or not taken up yet | The earlier set is closed ("replaced by"); a set the bank took up is never presented again |
| Release goods consigned to it | The bank the transport document names as consignee | Not released yet | Recorded with the bank's reference (also by releasing the documents of a set, endorsing an eBL to the importer, or handing over the endorsed originals); until then the delivery order and the collection are flagged |

### Customs

| Action | Who | When | What it changes |
|---|---|---|---|
| Open a file that reached the post | An officer at the file's post, or the pre-arrival desk | Reached the post | View in the access log the trader sees |
| Mark reviewed before arrival | Same | Not yet reviewed | Reviewed; parties told |
| Ask a question, or ask for documents again (all at once) | Same, or an agency for its files | Reached it | One checklist item per document, with the importer to decide (its broker's own document stays the broker's), naming who issues it; in the step of the document it replaces; the history names what was asked; the importer and its broker are told once, the asker named in full. The supplier hears only once the importer passes it on |
| Post settings: notice, rules; sign the rules | Head of the post | Baseline rules can't be turned off | Rules for new files at the post |
| Shift-start e-mail | Any officer, for themselves | | Counts and a link only |

### Agencies

| Action | Who | When | What it changes |
|---|---|---|---|
| Open, check the documents, plan the goods' check with the expected day | The agency | A file that reached it, whose goods it approves | Importer and broker see it; the appointment itself is made in the agency's system |
| Ask the warehouse release (importer) | The importer | Agency plans samples | Request to the agency |
| Record the warehouse decision | The agency | Request open | Agreed or declined, with the agency's reference |
| Record the outcome | The agency | Goods arrived; once | Released, re-test, re-export or destruction, with reference; a refusal goes on the supplier's record |
| Add or lift a precautionary measure | The agency (PAFN) | Reference given | Files it covers show it; a suspension raises a customs signal |

### Sila

| Action | Who | What it changes |
|---|---|---|
| Decide a verification | Sila | Company verified or not; a broker's licence confirmed or not |
| Make a check, clear or confirm an alert | Sila | The supplier's check stands; or the company is suspended and its files show it |
| Suspend or reinstate a company, fix its details | Sila | Its people can't act while suspended |
| Remove a company (registered by mistake, a duplicate, a test) | Sila | Gone from every list; its people's sign-ins and links end, its own files are cancelled and their parties told; the record stays for the audit |
| Remove someone Sila added at customs, an agency, a line or a bank | Sila | Their access and sign-in end |
| Add or turn rules on and off | Sila | Applies to new files (and waits for each post head's next approval) |
| Review a change at a source the rules cite | Sila | Records that the rules don't change, or which rules changed for it, and why; the watcher only notices (ADR 0016) |
| Uncertain reads, audit log | Sila | Read-only: only the sender confirms what Sila read |

## 5. States of a file

- **Stage** is derived, never set: cancelled; released once customs released it; declared once filed; problems while an item needs correction or a check fails; ready when every item is checked; otherwise collecting. A file is done once released, the goods collected and, by sea in a container, the container returned.
- **Items** move to submit → checked, or → needs correction (a failed check names the document to correct; the broker can send one back by hand) → checked after the corrected version; to confirm while a field read with low confidence waits for its sender.
- **Declaration** moves one way: not ready → draft → approved → filed → audited → released. Duty paid sits between filing and release.
- **Bank case:** waiting → examining (credit) or payable (collection) → discrepant ⇄ waived → payable → released.
- **Bill of lading:** draft → checking → changes or approved → issued; an amendment goes back to draft and issues a new version. **eBL:** active (holder changes by endorsement) → surrendered, or → paper.

## 6. Rules

### 6.1 Checklist (27 rules)

Built per file from the post's approved rules, in layers: baseline (invoice, packing list, broker appointment; the importer's papers are its account's), transport (bill of lading, air waybill, road note, land pre-clearance, arrival notice, delivery order), origin (general, GCC or Arab certificate of origin), terms (insurance), and goods. Goods rules read Kuwait's 12-digit tariff once every line is a tariff line: the agencies whose release each line needs, prohibitions, PAI's conformity list; until then the type of goods the importer chose stands in (15).

### 6.2 File checks (each party sees those on the documents released to it; the importer sees all)

| Check | Compares | A failure goes back to |
|---|---|---|
| Weights and packages agree | Invoice, packing list, transport document | The document that disagrees |
| HS codes are in Kuwait's tariff | Each invoice line: 12 digits, a tariff line, not prohibited | Invoice |
| Invoice adds up | Lines and total | Invoice |
| Licence holder is the consignee | Transport document, the importer's import licence (from its account) and its validity | Transport document |
| Invoice not used on another file | Invoice number across files | Invoice |
| Documents match what the file declares | Each line's code and quantity on invoice, packing list, certificate | The documents that differ |
| Origin agrees and is certified | Country on file, invoice, certificate; a duty-free GCC or Arab origin backed (form, issuing country, producer registered to make goods, chamber confirmed, not out of a free zone); boycott | The documents that differ, or the certificate |
| Invoice matches the export declaration | Quantity and value per product, when there is one | Invoice |
| Senders verified, documents signed | Each document's sender | Warning only |

### 6.3 Customs signals (customs only, advisory)

Failed checks; the supplier's verification (suspended, on hold, pending); value under Kuwait's imports of the same product from the same country (UN Comtrade benchmark, CIF; the line counts at its share of the file's CIF value, so an FOB or EXW price is compared once its freight invoice is in); value per kilo far under other files at the same post; the invoice under the export declaration; a duty-free origin not backed; an approval missing near arrival; notice shorter than the post asks; an agency's suspension. Each carries the duty at stake where there is one (18 §7–9).

### 6.4 Agency rules

PAFN (Resolution 6/2023): batches and expiry on the packing list, the health certificate covering them and verifiable, issued after production and before shipping, halal where needed, shelf life on arrival, precautionary measures; the risk by type, first import and the supplier's record. PAI (KUCAS): inspection report from an approved body, covering this consignment, technical evaluation valid, inspected before shipping; the product class (20).

No warnings in advance. What the law requires a document to state is a required field on its form, starred, and red with the reason and the article while it is empty; the form doesn't sign without it (food on the file: each food line's batch and expiry on the packing list, Art. 15; the health certificate's reference to verify it, Art. 19). What helps without being required is marked "good to add" with what it is for (the batches a health certificate covers). A document no rule requires is never on the checklist unless the importer asks for it: KUCAS takes regulated goods either on an approved inspection report or through PAI's own inspection at the port, so the inspection report shows as good to add (at opening, and on the Documents tab) with what it gets the importer, and without it PAI's plan is the local route.

## 7. What the prototype simulates

| In the prototype | In the back end |
|---|---|
| All data in one browser (`localStorage`), one shared state for every workspace | A database; each workspace reads only what its organisation may see |
| Sign-in by choosing a workspace and person | Accounts with real sign-in (decision: national ID for Kuwaiti users, §9.4) |
| Documents generated from the file's goods lines, carrying demo flaws until corrected | Uploads stored in object storage; AI reads them into fields (21); the sender confirms low-confidence fields |
| A shipment's goods lines double as the source for generated documents | Goods lines are what the importer declares, or what the invoice says |
| Fingerprints and the file history's hash chain from a short non-cryptographic hash | SHA-256 of each file's bytes; SHA-256 chain on the server; optional anchoring (03 §2) |
| Ids from time and random digits | Server-issued ids |
| E-mails listed on the file, never sent | Sent, with signed, expiring request links |
| Events, notices and audit stored as finished English and Arabic sentences | An event type with its values, rendered in the reader's language |
| Text typed by a user stored twice (as English and Arabic) | The text and its language |
| The tariff downloaded by each browser | Loaded on the server, versioned, with its source date |
| The browser's clock | The server's clock, Kuwait time |
| "Start over" and restoring one file | Not in production |
| Customs as one organisation (`kgac`) named in code | Customs posts and the pre-arrival desk as configured units |

## 8. This audit

**Fixed in this pass:**
- Every action now checks who is acting (§4). Before, about half relied on the screens alone: any company could submit into another's checklist slot; anyone could prepare, approve or file a declaration; a declaration could be prepared again after filing, which reset it to draft; customs and agency actions didn't check the officer could see the file; Sila's admin actions didn't check the actor was Sila.
- The declaration moves one way only, and the release waits for the duty to be paid (the screen says so).
- Port steps happen in order and once: goods collected after release, container returned after collection.
- Reminders add to the party's open request instead of opening a second one, and name the documents properly.
- Messages only between companies on the same file, or a broker and its client.
- An invited supplier is one record per e-mail.
- Customs hears when a file stops being shared, where the file had reached it.
- Consent and delivery are two things: the importer's consent at opening tells nobody; the file reaches the post and each agency with the first documents sent to it, from the supplier's invoice on, with one notice (FIXES #4).
- The audit log now records the audit result and the release.
- A missing file makes an action do nothing instead of failing.
- The GCC and Arab certificates of origin are forms of the certificate of origin, not separate documents in the library (they could be added but nothing read them).
- Unused code removed.

**Open, for the back end or a decision:**
- Ending a broker's appointment doesn't take the broker off open files; the importer changes the broker on each file. Decide whether ending an appointment should do it for files not yet declared.
- Registering a company doesn't refuse a commercial registration already on Sila.
- Finishing a sign-up from a link isn't bound to the link's token (the server must bind it).
- A suspended company's people are blocked by the screens, not by each action (the server must check it on every request).

## 9. Building the back end

### 9.1 The boundary

The server owns everything in `store.ts`, `policy.ts` and the rules: each action becomes one request, checked against §4, applied in one transaction, with its history event, audit entry, notices and e-mails. The browser keeps display only, and reads per workspace: an importer's files, a broker's clients, a post's shared files, an agency's files, a request link's one file. The rules run on the server when a document arrives or the file changes, and their results are kept with the document versions they read.

### 9.2 One language for the rules

03 §10 recommends Python and Django. Since then the rules have grown to about 2,700 lines of TypeScript, used by every screen. Two ways:

- **Keep the rules in TypeScript and run them on a Node server** (the same modules in the browser and on the server). Nothing is rewritten, and the browser and server can't disagree. Recommended.
- **Port the rules to Python** and keep 03's stack. Two copies of every rule to keep in step, or the browser stops computing them and asks the server.

### 9.3 Order

1. **Accounts and companies:** organisations, people, sign-in, the admin and licensed switches, verification, appointments, company papers.
2. **Files and documents:** files, checklist rules, document upload, storage and fingerprint, versions, requests and links, e-mail, the file history.
3. **Checks:** the file checks on the server, uncertain reads confirmed by the sender.
4. **The broker's desk:** declaration sheet, its steps, duty and port, messages, notices.
5. **Customs and agencies:** sharing, every file to every officer (the desk filtered by arrival post, their own by default), signals, questions, review, post rules, brief; the agency desk, measures, outcomes.
6. **Title and money:** bills of lading and eBLs, the bank link.
7. **Monitoring:** sanctions screening and registry watch feeds, alerts.
8. **AI reading** (21), behind the same "sender confirms" step.

The seed data in `seed.ts` doubles as the first fixtures and the test suite's scenarios.

### 9.4 Decisions needed

| Decision | Options |
|---|---|
| Server language | TypeScript on Node (recommended, §9.2) or Python |
| Sign-in | National ID (PACI Mobile ID) for people in Kuwait; e-mail and a second factor for suppliers abroad |
| Hosting | In Kuwait from day one (05) |
| E-mail | A sender that can show Sila's domain and keep delivery records |
| Sanctions and registry data | Which screening provider and which registries |
| Ending an appointment | Leave files with the broker, or move undeclared files back to the importer (§8) |
