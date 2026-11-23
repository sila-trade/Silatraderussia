// The document checks' spec (FINISH-PLAN stage 1, part A): what each of Sila's checks on a file's documents does, written
// from the law, the trade's rules and the owner's decisions, apart from the app's code. Stage 2's tests compare the
// app's checks with it; a difference means the app or the card is wrong, and each one is decided.
//
// The owner's decision of 18 October (PRACTICE-REVIEW.md, "Checks"): missing documents and plain errors HOLD the licensed
// broker's approval until put right; every other difference FLAGS, and the broker may approve past it, the approval
// recording what it went past (customs reads it where the file stands). A document a person sent back still holds the
// approval. Preparing the declaration is never held. Decisions stay with whoever owns them: where an agency, customs or a
// bank decides, Sila shows what it found and the decision stays theirs (CLAUDE.md).

export type Ref = { law: string; art?: string[] };
const r = (law: string, ...art: string[]): Ref => ({ law, ...(art.length ? { art } : {}) });

/**
 * `holds`: the broker's approval waits until it is put right; `flags`: shown to the broker (and customs, where the file
 * is shared), who may approve past it; `advice`: shown to the parties it concerns, holding nothing (a bank's or an
 * agency's decision stays theirs); `pending`: what the check needs isn't in yet, so it neither passes nor fails.
 */
export type Outcome = "holds" | "flags" | "advice" | "pending";
/** Who puts it right: the sender of the document in question, either sender where two documents disagree. */
export type Corrects = "sender" | "either sender" | "importer" | "carrier" | "body decides";
export type Case = { given: string; then: "passes" | Outcome };
export type CheckCard = { key: string; rule: string; fails: Outcome; corrects: Corrects; cases: Case[]; cite: Ref[]; open?: string };

const TK = (...a: string[]) => r("eaeu-customs-code", ...a);

export const CHECKS: CheckCard[] = [
  {
    key: "hs", rule: "Every invoice line carries a 10-digit line of ТН ВЭД ЕАЭС, and no line is of goods the Union or Russia bars from import.",
    fails: "holds", corrects: "sender",
    cases: [
      { given: "a 10-digit code that is a line of ТН ВЭД ЕАЭС", then: "passes" },
      { given: "a 6- or 8-digit code, or 10 digits that are no line", then: "holds" },
      { given: "a line whose goods are barred from import", then: "holds" },
    ],
    cite: [TK("20", "106"), r("eaeu-tariff"), TK("7")],
  },
  {
    key: "math", rule: "On the invoice, quantity × unit price makes each line's amount, and the lines add up to the total.",
    fails: "holds", corrects: "sender",
    cases: [
      { given: "each line and the total agree to the currency's smallest unit", then: "passes" },
      { given: "a line or the total off by more than the rounding of one line", then: "holds" },
    ],
    cite: [TK("108")],
  },
  {
    key: "weights", rule: "The packages are the same number, and the gross weights differ by under a kilogram (DOCDEX 241, UCP 600 Art. 14(d): the owner's decision of 18 October), on the invoice, the packing list and the transport document.",
    fails: "flags", corrects: "either sender",
    cases: [
      { given: "the same packages; gross weights 1,000.4 and 1,000.9 kg", then: "passes" },
      { given: "gross weights 1,000 and 1,001 kg (a full kilogram apart)", then: "flags" },
      { given: "100 packages on one, 99 on another", then: "flags" },
    ],
    cite: [TK("106", "108"), r("icc-ucp600", "14")],
  },
  {
    key: "consignee", rule: "The goods are consigned to the importer, the declarant, or a bank's order under the importer's credit or collection, the importer the party notified and the one the bill is endorsed to.",
    fails: "holds", corrects: "carrier",
    cases: [
      { given: "consigned to the importer", then: "passes" },
      { given: "to the order of the importer's issuing or collecting bank, the importer notified", then: "passes" },
      { given: "consigned to another company, the bill not endorsed to the importer", then: "holds" },
    ],
    cite: [TK("83"), r("icc-ucp600", "20")],
  },
  {
    key: "licence", rule: "Where the goods are licensed (the EAEU's single list of goods under non-tariff measures), the importer's licence from the Ministry of Industry and Trade is in force on the day the goods arrive.",
    fails: "holds", corrects: "importer",
    cases: [
      { given: "a licence in force past the arrival date", then: "passes" },
      { given: "a licence lapsing before the arrival date", then: "holds" },
    ],
    cite: [r("eec-30-2015")],
  },
  {
    key: "duplicate", rule: "Each consignment's invoice, packing list, transport document and certificates are on no other file, unless the invoice is split across files and each file states its lot.",
    fails: "holds", corrects: "sender",
    cases: [
      { given: "a document on this file only", then: "passes" },
      { given: "the same document number and issuer on another open file", then: "holds" },
      { given: "one invoice split across two files, each with its lot", then: "passes" },
    ],
    cite: [TK("108")],
  },
  {
    key: "required", rule: "Every document the declaration is made from is in, and sent to the customs representative.",
    fails: "holds", corrects: "sender",
    cases: [
      { given: "every required document in and with the customs representative", then: "passes" },
      { given: "a required document missing, or in but not sent to the customs representative", then: "holds" },
      { given: "a document a person sent back for correction, not yet resent", then: "holds" },
    ],
    cite: [TK("108")],
  },
  {
    key: "measures", rule: "No ban the deciding body put on the goods, in its own system or its notice, covers them from where they come.",
    fails: "holds", corrects: "body decides",
    cases: [
      { given: "goods and an origin no ban covers", then: "passes" },
      { given: "an origin a body's ban covers for these goods", then: "holds" },
    ],
    cite: [r("eaeu-treaty", "46"), TK("7")],
  },
  {
    key: "conditions", rule: "A bar the law sets on these goods that turns on what the file doesn't show (a purpose, a licence the body keeps) is shown with its text; the body that applies it decides.",
    fails: "advice", corrects: "body decides",
    cases: [{ given: "goods with such a bar", then: "advice" }],
    cite: [r("eaeu-treaty", "46"), TK("7")],
  },
  {
    key: "entry", rule: "Live animals enter only through a post equipped for veterinary control (Решение КТС № 317): the seaports of Saint Petersburg, Novorossiysk and Vladivostok, Sheremetyevo Airport, and the Pogranichny, Verkhny Lars and Kani-Kurgan road crossings.",
    fails: "flags", corrects: "importer",
    cases: [
      { given: "live animals declared at the Big Port of Saint Petersburg", then: "passes" },
      { given: "live animals declared at a post without veterinary control", then: "flags" },
    ],
    cite: [r("cu-317-2010")],
    // (shown, not held: which post the goods enter at is customs' routing: the owner, 28 October)
  },
  {
    key: "export", rule: "The invoice and the export declaration show the same goods and quantities; their values, in one currency, agree on the same Incoterms basis (the declaration's, else FOB).",
    fails: "flags", corrects: "either sender",
    cases: [
      { given: "the same goods, quantities and value on one basis", then: "passes" },
      { given: "quantities apart", then: "flags" },
      { given: "a price on a rule that includes more, lower than the export value", then: "flags" },
      { given: "two currencies: only goods and quantities compared", then: "passes" },
    ],
    cite: [TK("39", "40")],
  },
  {
    key: "declared", rule: "The invoice, packing list and certificate of origin list the goods the file declares, and agree on their origin.",
    fails: "flags", corrects: "either sender",
    cases: [
      { given: "the same goods and origin on all three", then: "passes" },
      { given: "an origin on the certificate other than the invoice's", then: "flags" },
    ],
    cite: [TK("106", "108")],
  },
  {
    key: "terms", rule: "The invoice states the Incoterms rule and place the file is opened on.",
    fails: "flags", corrects: "sender",
    cases: [
      { given: "the invoice's rule is the file's", then: "passes" },
      { given: "FOB on the invoice, CIF on the file", then: "flags" },
    ],
    cite: [TK("108"), r("icc-incoterms-2020")],
  },
  {
    key: "references", rule: "Container numbers carry a valid ISO 6346 check digit; transport document numbers are in their carrier's form.",
    fails: "flags", corrects: "sender",
    cases: [
      { given: "a container number whose check digit is right", then: "passes" },
      { given: "a container number whose check digit is wrong", then: "flags" },
    ],
    cite: [TK("89")],
  },
  {
    key: "origin", rule: "The invoice states the goods' origin, or a certificate of origin stands for it; a tariff preference rests on a certificate of origin in the form the rules name (form A under the EAEU's system of preferences, the CT-1 under the CIS free trade agreement), from the body they name.",
    fails: "flags", corrects: "sender",
    cases: [
      { given: "a developing country's origin with its certificate on form A", then: "passes" },
      { given: "a preference claimed on an ordinary chamber certificate", then: "flags" },
      { given: "no preference claimed", then: "passes" },
    ],
    cite: [TK("28", "29"), r("eec-60-2018"), r("eec-49-2018")],
  },
  {
    key: "issuer", rule: "Each document was sent in Sila by its sender and is unchanged since; one another party added for its issuer (received outside Sila) is shown as such.",
    fails: "flags", corrects: "sender",
    cases: [
      { given: "sent by its issuer in Sila, unchanged", then: "passes" },
      { given: "added by the importer for its issuer, unsigned by it", then: "flags" },
      { given: "a reading its sender hasn't confirmed", then: "flags" },
    ],
    cite: [r("ru-fz-63-2011", "6"), TK("108")],
  },
  {
    key: "validity", rule: "Each certificate is in force on the day the goods arrive: one that has lapsed is no valid document confirming the declaration (ТК ЕАЭС Art. 108), so it holds like a missing one. Whether customs releases the goods without it, or refuses their release, is customs' decision in its own system (Art. 118, 125).",
    fails: "holds", corrects: "sender",
    cases: [
      { given: "valid past the arrival date", then: "passes" },
      { given: "lapsing before the arrival date", then: "holds" },
    ],
    cite: [TK("108", "118", "125")],
  },
  {
    key: "certificate-goods", rule: "The veterinary certificate is for the goods on the invoice: their batches, and issued after they were produced and before they left. One for other batches, or issued after the goods left, is no certificate for this consignment (Решение КТС № 317), so it holds like a missing one.",
    fails: "holds", corrects: "sender",
    cases: [{ given: "a certificate for other batches, or issued after the goods left", then: "holds" }],
    cite: [r("cu-317-2010")],
  },
  {
    key: "shelf-life", rule: "Each food item's expiry date on the packing list falls after the goods arrive (the packing list gives every item's expiry and batch).",
    fails: "flags", corrects: "sender",
    cases: [
      { given: "every expiry after arrival", then: "passes" },
      { given: "an item expiring before arrival", then: "flags" },
      { given: "a packing list without expiry dates for food", then: "flags" },
    ],
    cite: [TK("108"), r("ru-fz-29-2000")],
    open: "Federal Law No. 29-FZ bars the circulation of food past its expiry date; whether Sila checks a share of the shelf life left on arrival (it needs production dates) is the owner's.",
  },
  {
    key: "invoice-maker", rule: "The invoice names the maker, each batch and its dates.",
    fails: "flags", corrects: "sender",
    cases: [{ given: "an invoice for medicines without batches", then: "flags" }],
    cite: [r("ru-fz-61-2010")],
  },
  {
    key: "analysis-batches", rule: "A certificate of analysis for each batch on the packing list, and none for a batch not shipped. A shipped batch without one lacks a required document, so it holds.",
    fails: "holds", corrects: "sender",
    cases: [
      { given: "one certificate per shipped batch", then: "passes" },
      { given: "a shipped batch without one, or one for a batch not shipped", then: "holds" },
    ],
    cite: [r("ru-fz-61-2010")],
  },
  {
    key: "type-approval", rule: "Radio-electronic equipment comes in on the document of Roskomnadzor or the FSB (notification) for its models.",
    fails: "flags", corrects: "importer",
    cases: [{ given: "a document for other models", then: "flags" }],
    cite: [r("eec-30-2015")],
  },
  {
    key: "credit", rule: "The documents comply with the credit's terms and with each other, as the bank will examine them; the examination and its decision are the bank's.",
    fails: "advice", corrects: "sender",
    cases: [
      { given: "documents that comply", then: "passes" },
      { given: "a document a term of the credit doesn't allow (late, other goods' description)", then: "advice" },
    ],
    cite: [r("icc-ucp600", "14")],
  },
  {
    key: "transfer", rule: "The importer's transfer matches the proforma: the amount and currency it asks before shipment, to the account it names.",
    fails: "advice", corrects: "importer",
    cases: [
      { given: "the amount, currency and account of the proforma", then: "passes" },
      { given: "a lower amount, or another account", then: "advice" },
    ],
    cite: [],
  },
];
