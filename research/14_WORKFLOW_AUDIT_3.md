# 14 — Workflow audit 3: the demo, seat by seat

Written 2026-10-02, after the customs refinements went live. The question: does the demo hold together for every party, on every route, from the first click to the last?

**Method:**
- **Sweeps** run by machine:
  - every link each of ten people can reach from their home page (importer and colleague, licensed broker and colleague, the head of each customs post, an officer, the pre-arrival desk, Sila admin), in English and Arabic, plus every request link as its party opens it;
  - every button on those pages, clicked from a fresh demo.
- **Walks** of the routes the regression tests don't take:
  - dates by road from Riyadh through Nuwaiseeb (GCC origin, food approvals, the road consignment note, pre-clearance);
  - gearbox parts by air with no forwarder;
  - a customs question that becomes a document request and comes back answered;
  - a broker inviting a client company;
  - Sila's reading queue, an officer's look-up and scan, and the public verify page.
- **Reading** of what each seat is told at each step.

---

## 1. What holds end to end

| Party | Walked or swept |
|---|---|
| Importer | New file by sea, air and road; the right posts and checklists per mode; requests e-mailed and opened; the next step at every stage; dates; duty; the broker appointment |
| Supplier (link) | Uploads, checks, ship date; the transport document only once it can exist |
| Forwarder, line, agent (links) | Bill of lading issued in Sila, arrival notice, delivery order (earlier walks, regression) |
| Broker | Pre-clearance and food release on a road file, prepare, approve, file, record the check; release waits for arrival; invites a client and opens their first file |
| Customs | Signals, arrivals by day, assignment, post rules, questions answered by the document owner, look-up, scan; notices only for the post concerned |
| Sila admin | Verification of a new company, the reading queue, organisations, rules |
| Public | Verify by fingerprint and by number; a changed file shows "Not found on Sila" |

The link sweep found no broken page, no link into another workspace and no leaked code text on 152 workspace pages and every request link (with its bill of lading editor) in both languages. The button sweep clicked 672 buttons from a fresh demo: no errors; the only buttons with no effect were a tab already selected, a removal behind a confirmation, "start this file again" on an untouched file, and the two below (P4, P5). The same file shows the same stage and dates to the importer, the broker and customs.

The walks are now regression tests: the customs refinements (42 checks), the client invitation with Sila admin, look-up and verify (10), and the road, air and customs-question routes (10), alongside the earlier suites.

---

## 2. Gaps found and fixed

### Wrong

| # | Where | Gap and fix |
|---|---|---|
| W1 | Customs, notices | Every customs notice went to every customs person: the airport's head saw Shuwaikh's assignments and duplicate-invoice alerts. **Fixed:** notices carry their post (and an assignment its officer); the pre-arrival desk still sees every post. |
| W2 | Road files | The journey on a road file read like the sea: "the shipping agent issues the delivery order…", "the empty container goes back to the shipping line". **Fixed:** the journey's titles and texts follow the transport (pre-clearance before the border by road; the airline's cargo agent and terminal by air). |
| W3 | Air and road, no forwarder | The importer was told the supplier "names the shipping line" for an air waybill or a road consignment note. **Fixed:** the airline issues the air waybill and the supplier adds it; the road note is made out when the truck is loaded. |
| W4 | Air, delivery order | The broker's guide for an air delivery order asked for "the endorsed original bill of lading with a Civil ID copy". **Fixed:** by air it comes from the airline's cargo agent against the air waybill. |
| W5 | No duty | GCC-origin goods declared with no duty still asked the importer to "approve the duty payment". **Fixed:** a declaration with no duty has nothing to pay; the release follows the customs check. |
| W6 | Deadlines on short trips | "Before arrival" meant two days before arrival, which on a one-day flight falls before departure: the air waybill showed overdue before the goods had left. **Fixed:** a before-arrival deadline is never earlier than the departure date. |
| W7 | Customs menu | The arrivals count in a head's menu counted files at every post (6) while the post had 3 to review. **Fixed:** each person's own post; the desk still counts every post. |
| W8 | Verification notices | A brokerage or importer Sila verified was told "every Kuwaiti buyer now sees your documents as verified" and sent to a trading company's settings. **Fixed:** each company's own words and workspace. |
| W9 | Demo data | The turmeric flight had its delivery order out while "in the air" until tomorrow; Al-Dhow's files were shared with customs under an appointment without that consent. **Fixed:** the flight landed this morning; the appointment carries the consent. A check over every seeded file now finds no file shared without consent, released before arrival or with its delivery order before arrival. |

### Missing

| # | Where | Gap and fix |
|---|---|---|
| M1 | Broker invites a client | The invitation promised a link to register and appoint the broker, but registering made a separate company and the appointment stayed pending for ever. **Fixed:** the invitation link opens a pre-filled registration that completes the invited company, the broker hears they registered, and the client signs the appointment from Partners. The broker can see the invitation from the client's page. |
| M2 | Customs, pre-arrival desk | The desk that covers every post couldn't be reached from the demo's menus, so the all-posts view was never seen. **Fixed:** it's in the workspace chooser and the post switcher. |

### Polish

| # | Where | Fix |
|---|---|---|
| P1 | New file, dates | An arrival date before the departure left Continue disabled without a word; now it says so. The hint names who updates the dates for each transport. |
| P2 | Notices | "Origin submitted" and similar used the documents' short names; now their full names, and Arabic titles that don't depend on the document's gender. |
| P3 | Sila admin, Arabic | The reading queue showed the field names in English. |
| P4 | New file | The steps not yet open looked like buttons and did nothing; they are no longer buttons until they can be opened. |
| P5 | Customs look-up | "Look up" with an empty box did nothing; it waits for a number. |
| P6 | Customs home | In the narrower card, a long signal pushed over the document progress ("7/11" over the text); the row now keeps room for both. |
| P7 | Customs naming | The same list was "Before arrival" in the menu, "Arrivals" on the page and "Queue" on the home card: now "Arrivals" throughout. The officers page lists what a head of post now does (rules, notice, assigning files). |
| P8 | Importer, duty step | The journey told the importer "waiting for the importer to approve and pay"; it now addresses them, and says "No duty to pay" when there is none. |
| P9 | Sila admin | A shipping line that issued bills of lading in Sila showed 0 files. |

---

## 3. Still open

- **Example documents for goods without HS codes** use a placeholder code for the goods type (dates read as 0400…), which the duty card flags as "not in the tariff extract". Honest, but a real supplier's invoice would carry the right code.
- **The blockchain decision** (research/13 and the eBL question) is still with you: the public pages describe records anchored to a public blockchain, which is option A of the three.
