# Every scenario a file can take

The owner's bar for step 2 (21 Oct): no scenario or workflow a file can take is left unrun. This is the list the walks
are held to: every choice a file is opened with, every party's way of taking part, every act on a file with each of
its options, every turn, and every regulatory requirement. Two measures keep it honest:

- `server/scripts/walk-coverage.mjs` runs every walk with coverage and lists what no walk reached in the rules core:
  each step a party can be shown (plan.ts), each command and each branch of one (actions.ts), and the rules beside them.
  Anything it lists is a scenario still to walk, or code shown unreachable and removed.
- The generated walks cover every pair of the values below (and the deal's structure in full); the coverage run shows
  whether the pairs were enough.

Before this step (21 Oct, 239 walks): 34 of the steps in plan.ts were never shown to anyone, and 99 functions of
actions.ts never ran.

## 1. Opening the file

| Choice | Values |
|---|---|
| Payment | letter of credit, documents against payment, documents against acceptance, open account, paid in advance |
| Incoterms rule | EXW, FCA, FAS, FOB, CFR, CIF, CPT, CIP, DAP, DPU, DDP (FAS, FOB, CFR, CIF by sea only) |
| Carriage and post | sea to Saint Petersburg, Novorossiysk or Vladivostok; air to Sheremetyevo; road through Pogranichny or Kani-Kurgan (from China) or Verkhny Lars (from Georgia and Türkiye) |
| Bill, by sea | paper bill of lading (to order, released by telex at origin), sea waybill, eBL (to order, straight to the importer) |
| Who books the carriage | the importer's forwarder named at opening; one named later; the importer itself, no forwarder; the supplier itself; the supplier's forwarder; the supplier's shipping line |
| Goods | one file per set of regulatory requirements (section 5), a file mixing regimes, prohibited goods (refused at opening) |
| Origin | China and Saudi Arabia (the ЕТТ's rate), Egypt through a trader in Jebel Ali (a developing country under the EAEU's preferences: 75 % of the rate on its certificate of origin), Iraq by road, a country the food embargo names |
| Broker | appointed and signed for the shipment as the file opens; a brokerage invited by e-mail the file waits for; none until later; the broker opening the file for its client |
| Customs before arrival | sent (as the appointment allows), not sent |
| Release | automatic, by hand |
| Dates | known at opening, given later by the booking |
| Optional documents | none asked, asked at opening, asked later |

## 2. The parties and how they take part

| Party | Ways in |
|---|---|
| Supplier | its account on Sila; its link only; a new company named by its e-mail; not yet verified (an eBL waits for it) |
| Forwarder | the importer's, on Sila or by e-mail; the supplier's, by e-mail |
| Shipping line | on Sila; by e-mail; declines |
| Agent at arrival | the line's on Sila; not on Sila (its link); another the importer asks |
| Importer's bank | with its account; its link only |
| Seller's bank | none; named by the seller (presents for it, holds title on an eBL) |
| Broker | as in section 1; declines the shipment; declines the appointment; appointment ended mid-file |
| Customs | reviews before arrival; asks a question; asks documents; records after filing |
| Agencies | on Sila (each body) or not; checks, plans, asks documents, records each outcome |

## 3. Every act on a file, with its options

Every command in `server/src/core/registry.ts` that touches a file, and each value its arguments can take:

- Bank acts: complying, discrepant (holding, waiver, returning, instructions), presented, released, accepted, unpaid,
  returned, paid, dishonoured, remitted, delivered.
- Collection instruction: hold, return, protest, amend, deliver; terms (charges drawer or drawee, protest or not, on
  unpaid hold, return or protest, tenor from sight or from the bill).
- Agency path: documents, inspection, sample; outcome: released, re-export, destroy, re-test, refused, temporary.
- Bill: an eBL issued in Sila; a sea waybill or a paper bill uploaded as the line or forwarder issued it; originals
  by courier, through the bank, by telex.
- eBL: transfer, endorse, surrender, to paper, amendment asked, sent to and received from another platform, issued
  outside Sila and attached, surrendered elsewhere.
- After filing: examination (matches, differs), release.
- Corrections: goods codes, payment, collection, bill, supplier, forwarder, broker, agent, terms.

## 4. Turns

Each taken at every stage where it can happen: a party declining (supplier, forwarder, line, agent, broker, bank,
seller refusing a credit or an amendment); a document sent back (each sender); customs or an agency asking; a measure
or a ban published while the file runs; a rule changed; the importer cancelling (before anything, after the supplier's
documents, once the credit is issued, after loading, after arrival) or deleting the file; the details corrected; the
dates moved; a party's e-mail changed; messages; a company suspended, refused verification or losing a licence; the
broker's appointment ended, also while the file waits for that broker's answer; the importer's consent to customs
withdrawn before its broker accepts, and a withdrawn file sent in again; the broker preparing the declaration before
the documents are in (the approval waits for them) and filing with the customs system's printout; the supplier's invoice
stating other quantities or fewer lines than the file declares; under advance payment, the transfer in another currency
or short of what the proforma asks; under D/A, the bank recording a maturity other than the tenor, on paper and as it
endorses the eBL; under a credit, the insurance certificate issued after loading without cover from shipment, and the
invoice made out to another buyer, each holding the presentation until the seller corrects it.

## 5. Regulatory requirements

Every requirement in `web/src/lib/sila/regulation/requirements.ts` is brought in by the goods of some walked file
(chosen by set cover over the tariff), with its body on Sila and not.

## 6. Not walked as files

Commands that change accounts and not a file (a company's contact, its customs code, people and access, digests, the
monthly brief, clearing the sandbox) have their own tests; they are listed by walk-coverage as never called by a walk.
