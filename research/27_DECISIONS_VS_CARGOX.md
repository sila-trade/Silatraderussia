# 27 · Sila's decisions against CargoX: where the value to customs comes from

16 October 2026. The question: CargoX clearly delivers value to the governments that use it. Do Sila's final
architecture and product decisions deliver the same, and where a decision rests on "the law doesn't require it", does
it cost the value customs and the other parties should get? Sources: research/01, 02, 08 and 18, notes 01–14 (CargoX
and its deployments), the ADRs in `docs/adr`, `docs/build/STATUS.md`, and today's practice decisions
(`docs/build/PRACTICE-REVIEW.md`).

## 1. The short answer

CargoX's value to a customs authority does not come from its officer software, which is thin: an authority account
hides the commercial menus and has three actions (01 §9.4; 18 §2). It comes from four things around the documents:

1. **Coverage.** A law makes the channel compulsory: every sea import into Egypt since October 2021, air since
   January 2026 (Customs Law 207/2020, Decree 38/2021); every containerised import into the UAE before loading (Cabinet
   Resolution 23/2023).
2. **A verified sender.** The foreign exporter is verified before it can file (a bank wire from its own account, a Dun
   & Bradstreet match, renewed yearly; a change of name or number voids it), signs with its own key, and Egypt refuses
   an ACID to an unverified exporter (01 §1, §9.1).
3. **The authority's reference.** NAFEZA issues the ACID before shipping; it goes on every document and into the
   carrier's manifest, so the documents and the declaration are the same shipment by construction (note 11 §6.1).
4. **The authority's own system.** The documents and data go into NAFEZA or NAIC in their formats, and the decisions
   come back: ACID, load or do not load, request for information, Abu Dhabi's 14 declaration states (01 §9.2–9.3).

Sila's decisions match CargoX on timing and go well past it on checks and on the officer's and the agencies' product.
They fall short on 1, 2 and 4. Coverage and integration can't be built by Sila alone (they come with the pilot letter
and the data agreement, 18 §4). **The verified sender can be, and it is the one place where a "not legally required"
decision costs customs real value**: a document from a link is signed with a typed name by whoever holds the link, and
customs today can't tell how much Sila knows about that sender.

## 2. Decision by decision

| What CargoX does | Sila's decision | Value to customs | Keep or change |
|---|---|---|---|
| **Compulsory channel**: every import, by law | Voluntary; sharing with customs on by default for every file on Sila | Customs sees a sample, not the flow | Keep. Earned: the pilot letter (L1), then a KGAC instruction (L3) (18 §4) |
| **Exporter verified before filing**, signs with its key | Importers and brokers verified by Sila. A foreign supplier is asked to verify only when an eBL passes through it (A9). Its documents come from its link, signed with a typed name. Sila already checks every new party on its own (registry and LEI, sanctions daily: ADR 0013, 0021), but customs sees only a confirmed sanctions match | Customs can't tell a document from a supplier Sila found in its registry from one sent by whoever had the link | **Change how it is shown, not what is asked** (§3) |
| **Authority reference** (ACID) on every document and the manifest | Sila's file number; customs looks a file up by declaration, bill, waybill, container or plate; the broker records MicroClear's declaration number and attaches Sila's check report, with its QR, to the declaration in MicroClear | Enough for a pilot: the bill and container numbers tie a file to the manifest line | Keep. A KGAC-issued reference at L3 |
| **Data into the authority's system, decisions back** | Nothing is pushed: the file downloads as a declaration on the WCO Data Model; decisions stay in MicroClear and in each agency's system, and Sila doesn't bring them back (ADR 0024) | The risk engine can't use Sila's data without retyping; the officer looks in two places | Keep ADR 0024. Offer the WCO dataset as an endpoint customs pulls with its consent, ready for the data agreement (L2) |
| **Before loading**: Egypt's documents before departure, UAE 24 hours before loading | The supplier's invoice and packing list are due by the shipping date, the certificate of origin by the shipping date (A11, kept), the transport document when issued (A6); the file reaches the post once the invoice is in | Equal. The weeks at sea are customs' working time | Keep |
| **Content checks**: NAFEZA template validation; an AI pre-check (TradeSun) that is paid and goes to the filer only | Fixed rules on every document, free, shown to customs with the rule and, from today, the reason for each signal's level; value against one published level (B1), origin, export declaration, weights, sanctions as stated word checks (B7) | Sila well ahead: customs sees what was checked and why | Keep |
| **Proof**: every document a token on Polygon since 2020, per-user keys | Ledger with hash chains, Merkle batches and an open verifier; a token per delivery and per eBL title (ADR 0022). Publishing to a public chain is a plug-in; main-network publishing waits for your approval | Until published, the proof holds against everyone except Sila itself | Switch on before the first pilot letter (§4) |
| **Officer product**: three actions | Posts, heads and officers, the pre-arrival desk ranked by signals, questions that land on the importer's checklist with the officer's day, scan to verify, the monthly brief, the access log, rules signed per post | Sila far ahead | Keep |
| **Several agencies in parallel** | PAFN and PAI desks: their own shipments before arrival, their plan by article, their precautionary measures; decisions stay in their systems | Sila ahead | Keep |
| **Fees on the sender** (about USD 165 a shipment in Egypt) | Free for brokers and government | Value before payment (05) | Keep; fees only ever with a mandate |
| **Attestations**: ISO 27001 (certificate SIQ I-153, to 29 Dec 2026), IG P&I approval, an MLETR statement | None yet; hosted outside Kuwait for test data | Government won't put real data on it as is | Plan Kuwait hosting and ISO 27001 before real government data (§4) |
| **eBL**: carrier-issued, PINT live, P&I approved | eBL between verified companies, PINT built; no P&I approval | Not needed by Kuwaiti law today | Keep |
| **Integrators**: v3 API, OAuth "Login with CargoX", webhooks, remote signing | API keys that read and act as a person, never sign; no webhooks | Matters to brokers' and forwarders' systems, not to customs | Later |
| **Customs-to-customs corridors** (Abu Dhabi and Shanghai) | The exporter's export declaration compared with the invoice | A partial stand-in without a memorandum | Later |

## 3. The line between "not legally required" and "needed for the value"

Several of today's decisions turned on whether the law asks for something. The rule that keeps both sides right:

- **Sila asks a party only what the law or the trade's rules ask of it.** No new obligation, no new deadline, no
  verification beyond what the step requires (A9: only for an eBL; A1: the sale sets the credit's day).
- **Sila itself does whatever makes the data trustworthy to the party that relies on it**, without asking anyone
  anything: checks on public registers, sanctions lists, the documents against each other and the law. The burden is
  Sila's, never the trader's.

CargoX puts the second burden on the exporter (verify, pay, sign with a key) because a law forces it to. Sila can't,
and shouldn't, but it can carry the same evidence itself. Applied to the verified sender, the change would be:

> On the customs file, under the supplier: what Sila found on its own. Its registry or LEI record under that name, or
> none; the sanctions screening and its date; how many earlier files it sent on Sila and whether any came back; and
> that the documents came from the link sent to the supplier's own address. Nothing asked of the supplier.

Most of it is already gathered for Sila's own reviewer: every supplier an importer names is checked automatically when
it comes into play and every 30 days (ADR 0021). Customs was taken off it on purpose earlier, because the old card
showed Sila's verification levels, which are Sila's judgement. The facts themselves are not judgement. This is your
decision.

## 4. What I would do, in order

1. **Show customs the sender evidence** (§3): the largest gap against CargoX, closed without adding a step for anyone.
2. **Publish to a public chain before the first pilot letter.** CargoX pays about USD 0.01 of gas per document on
   Polygon (note 11 §3.2). Needs your approval for main-network keys and the spend.
3. **Kuwait hosting and an ISO 27001 path** before any real government data: the first question any government
   security office asks, and CargoX's answer is a certificate.
4. **The WCO dataset as a pull endpoint** for customs, read-only, per post, under its consent: what the data agreement
   (L2) would switch on, shown working before it is asked for.
5. **The pilot letter at one post**, with the baseline the deck already names (release time, questions per
   declaration, documents rejected at the counter, duty at stake found before arrival): coverage is earned there.

## 5. Decisions that stay

Stopping at the declaration (ADR 0024); decisions recorded with their owner's reference, never made in Sila; AI only
reading uploads into fields (research/21); free for brokers and government; the shipment file with Kuwait's checklist
instead of envelopes; no fee model without a mandate; the eBL only between verified companies.
