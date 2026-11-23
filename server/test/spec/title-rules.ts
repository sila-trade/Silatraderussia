// Who may act when on the documents and the title to the goods when the payment runs through banks: a documentary credit
// (UCP 600, eUCP 2.1), a documentary collection against payment or acceptance (URC 522), the electronic bill of lading
// (UNCITRAL MLETR, Sila's eBL Rulebook) and the Merchant Shipping Code of the Russian Federation (КТМ РФ). Written from those rules, apart from
// Sila's code, and nothing here imports the app (the owner, 11 November: a table from the rules, the server tested against
// it, instead of more checks on every screen of every walk).
//
// Each row says, at the stages it names, whether the party may take the act, and the article that says so. The test
// (title-rules.test.ts) takes every file to every stage through Sila's own commands and tries every act by every party:
// what a row forbids must be refused, what a row allows must go through, and what Sila offers on its screens must be
// what it takes. Where the rules leave a choice to the parties (a bank honouring at its own risk, a seller passing title
// straight to the buyer), there is no row: the table holds what the rules decide, nothing else.

export type Pay = "lc" | "dp" | "da";
export type Bill = "ebl" | "paper";
export type Party = "seller" | "bank" | "importer";

/**
 * Where the documents stand. Under a credit: `issued` (the transport document with the seller, nothing presented),
 * `presented` (with the issuing bank, examination not decided), `honoured`, `refused_holding` (refused, held pending the
 * applicant's waiver), `refused_returning` (refused with notice they are being returned), `waived` (refused and held, the
 * applicant waived), `not_waived` (refused and held, the applicant didn't waive), `released` (to the applicant),
 * `returned` (to the presenter), `passed_again` (returned, then the eBL passed to the bank again without a new
 * presentation). Under a collection: `issued`, `presented` (received by the collecting bank),
 * `advised` (presented to the drawee), `unpaid` (advice of non-payment sent, no instruction, within 60 days),
 * `unpaid_return` (the seller instructed their return), `unpaid_lapsed` (60 days on, no instruction), `released`
 * (against payment), `accepted` (the draft accepted, before maturity), `matured` (accepted, maturity reached, unpaid),
 * `paid` (the accepted draft paid).
 */
export type Stage = "issued" | "presented" | "honoured" | "refused_holding" | "refused_returning" | "waived" | "not_waived" | "released" | "returned" | "passed_again"
  | "advised" | "unpaid" | "unpaid_return" | "unpaid_lapsed" | "accepted" | "matured" | "paid";

/**
 * The acts. A bank's: `honour` (takes the documents as complying), `refuse` (notice of refusal, holding them), `release`
 * (the documents to the importer: against payment under a credit or D/P, against acceptance under D/A; with an eBL, by
 * endorsing it to the importer), `return` (the documents to the presenter; with an eBL, the eBL with them), `advise`
 * (presents the documents to the drawee), `unpaid` (advice of non-payment), `paid`, `dishonour` (the accepted draft
 * unpaid at maturity), `remit` (the proceeds to the seller). The importer's: `waive` (the discrepancies) and `surrender`
 * (the eBL to the carrier for delivery). `pass` is any transfer of the eBL, by anyone; `hand_back`, the bank passing
 * the eBL back to whoever passed it to it. A seller or an importer "releasing"
 * or "returning" means recording the bank's act; a seller passing an eBL it holds to the buyer is its own choice under its
 * contract (its title, its risk) and no rule here decides it.
 */
export type Act = "honour" | "refuse" | "release" | "return" | "advise" | "unpaid" | "paid" | "dishonour" | "remit" | "waive" | "surrender" | "pass" | "hand_back";
export const BANK_ACTS: Act[] = ["honour", "refuse", "release", "return", "advise", "unpaid", "paid", "dishonour", "remit"];

export const STAGES: Record<Pay, Stage[]> = {
  lc: ["issued", "presented", "honoured", "refused_holding", "refused_returning", "waived", "not_waived", "released", "returned", "passed_again"],
  dp: ["issued", "presented", "advised", "unpaid", "unpaid_return", "unpaid_lapsed", "released"],
  da: ["issued", "presented", "advised", "accepted", "matured", "paid"],
};

export type Rule = {
  id: string;
  pay: Pay[];
  bill?: Bill[];
  /** "any": every stage of the payment */
  at: Stage[] | "any";
  /** "not the bank": the seller and the importer; "not the holder": every party but the eBL's holder at that stage */
  who: Party | Party[] | "not the bank" | "not the holder";
  acts: Act[];
  may: boolean;
  why: string;
};

const ALL: Pay[] = ["lc", "dp", "da"], COL: Pay[] = ["dp", "da"];

export const RULES: Rule[] = [
  // whoever acts
  { id: "only the bank acts on the documents", pay: ALL, at: "any", who: "not the bank", acts: BANK_ACTS, may: false,
    why: "UCP 600 Art. 14(a), 15, 16; URC 522 Art. 3, 5: the bank the documents were presented to examines or presents them, and releases or returns them" },
  { id: "only the holder moves the eBL", pay: ALL, bill: ["ebl"], at: "any", who: "not the holder", acts: ["pass", "surrender"], may: false,
    why: "UNCITRAL MLETR Art. 11; eBL Rulebook: only the holder in exclusive control transfers or surrenders it" },

  // a documentary credit
  { id: "a credit: no decision before a presentation", pay: ["lc"], at: ["issued"], who: "bank", acts: ["honour", "refuse", "release", "return"], may: false,
    why: "UCP 600 Art. 14(a), 15(a), 16(a): a bank decides on a presentation made to it" },
  { id: "a credit: the bank decides on what was presented", pay: ["lc"], at: ["presented"], who: "bank", acts: ["honour", "refuse"], may: true,
    why: "UCP 600 Art. 14(b), 15(a), 16(a)" },
  { id: "a credit: nothing released before the decision", pay: ["lc"], at: ["presented"], who: "bank", acts: ["release"], may: false,
    why: "UCP 600 Art. 7, 15(a): the documents go to the applicant once the issuing bank honours" },
  { id: "a credit: nothing returned before a refusal", pay: ["lc"], at: ["presented"], who: "bank", acts: ["return"], may: false,
    why: "UCP 600 Art. 16(c)(iii): returning the documents is a disposal stated in a notice of refusal" },
  { id: "a credit: a waiver only after a refusal", pay: ["lc"], at: ["issued", "presented", "honoured", "released"], who: "importer", acts: ["waive"], may: false,
    why: "UCP 600 Art. 16(b): the bank approaches the applicant for a waiver once it determines the presentation doesn't comply" },
  { id: "a credit: honoured, released to the applicant", pay: ["lc"], at: ["honoured"], who: "bank", acts: ["release"], may: true,
    why: "UCP 600 Art. 7(a), 15(a)" },
  { id: "a credit: no refusal or return once honoured", pay: ["lc"], at: ["honoured", "released"], who: "bank", acts: ["refuse", "return"], may: false,
    why: "UCP 600 Art. 7(b), 15(a), 16(a): honouring binds the bank; refusal and return are for a presentation it doesn't honour" },
  { id: "a credit: refused documents aren't released", pay: ["lc"], at: ["refused_holding", "refused_returning", "waived", "not_waived"], who: "bank", acts: ["release"], may: false,
    why: "UCP 600 Art. 16(b), (c)(iii): refused documents are held or returned; they go to the applicant only once the bank honours" },
  { id: "a credit: held documents may be returned", pay: ["lc"], at: ["refused_holding", "waived", "not_waived"], who: "bank", acts: ["return"], may: true,
    why: "UCP 600 Art. 16(c)(iii)(a), (b)" },
  { id: "a credit: the applicant may waive documents held for it", pay: ["lc"], at: ["refused_holding"], who: "importer", acts: ["waive"], may: true,
    why: "UCP 600 Art. 16(b)" },
  { id: "a credit: honoured on the applicant's waiver", pay: ["lc"], at: ["waived"], who: "bank", acts: ["honour"], may: true,
    why: "UCP 600 Art. 16(b)" },
  { id: "a credit: refused with notice of return, they go back", pay: ["lc"], at: ["refused_returning"], who: "bank", acts: ["return"], may: true,
    why: "UCP 600 Art. 16(c)(iii)(c)" },
  { id: "a credit: refused with notice of return, no honour", pay: ["lc"], at: ["refused_returning"], who: "bank", acts: ["honour"], may: false,
    why: "UCP 600 Art. 16(c)(iii)(c): the bank gave notice it is returning the documents" },
  { id: "a credit: no waiver of documents being returned", pay: ["lc"], at: ["refused_returning"], who: "importer", acts: ["waive"], may: false,
    why: "UCP 600 Art. 16(b), (c)(iii)(c): the bank isn't holding them for the applicant's waiver" },
  { id: "a credit: released or returned, the bank's part is over", pay: ["lc"], at: ["released", "returned"], who: "bank", acts: ["honour", "refuse", "release", "return"], may: false,
    why: "UCP 600 Art. 15, 16: the documents are no longer with the bank" },
  { id: "a credit: an eBL passed back after the return is no new presentation: no honour, no release", pay: ["lc"], bill: ["ebl"], at: ["passed_again"], who: "bank", acts: ["honour", "release"], may: false,
    why: "UCP 600 Art. 14(a), 15(a): the bank honours a presentation; the one it refused it returned, and nothing was presented since" },
  { id: "a credit: an eBL passed back after the return can be handed back", pay: ["lc"], bill: ["ebl"], at: ["passed_again"], who: "bank", acts: ["hand_back"], may: true,
    why: "UCP 600 Art. 16(c)(iii): the documents are at the presenter's disposal; the bank holding the eBL outside a presentation gives it back" },
  { id: "a credit: banks don't act as collecting banks", pay: ["lc"], at: "any", who: "bank", acts: ["unpaid", "dishonour"], may: false,
    why: "UCP 600 Art. 7, 15, 16: under a credit the bank honours or refuses; non-payment and dishonour of a draft presented to a drawee are a collection's (URC 522 Art. 26)" },
  { id: "a credit: the bank takes no delivery against documents it hasn't honoured", pay: ["lc"], bill: ["ebl"], at: ["presented", "refused_holding", "refused_returning", "waived", "not_waived"], who: "bank", acts: ["surrender"], may: false,
    why: "UCP 600 Art. 5, 16(c)(iii): banks deal with documents; undecided or refused, it holds them at the presenter's disposal or returns them" },

  // a documentary collection
  { id: "a collection: nothing before the documents are in", pay: COL, at: ["issued"], who: "bank", acts: ["advise", "release", "return", "unpaid", "paid", "remit"], may: false,
    why: "URC 522 Art. 3, 5: the collecting bank acts on the documents it received" },
  { id: "a collection: the bank takes no delivery of the goods", pay: COL, bill: ["ebl"], at: "any", who: "bank", acts: ["surrender"], may: false,
    why: "URC 522 Art. 10(a): banks have no obligation to take delivery of the goods; the collecting bank hands the documents to the drawee or returns them" },
  { id: "a collection: banks don't examine", pay: COL, at: "any", who: "bank", acts: ["honour", "refuse"], may: false,
    why: "URC 522 Art. 4(a), 12: the documents are presented as received; banks don't honour or refuse them" },
  { id: "a collection: the documents are presented to the drawee", pay: COL, at: ["presented"], who: "bank", acts: ["advise"], may: true,
    why: "URC 522 Art. 5" },
  { id: "a collection: not released before they are presented", pay: COL, at: ["presented"], who: "bank", acts: ["release"], may: false,
    why: "URC 522 Art. 7: against payment or acceptance, which follow the presentation" },
  { id: "a collection: not returned before non-payment or non-acceptance", pay: COL, at: ["presented", "advised"], who: "bank", acts: ["return"], may: false,
    why: "URC 522 Art. 26(c): the documents go back after advice of non-payment or non-acceptance, on instructions" },
  { id: "a collection: no proceeds remitted before they are collected", pay: COL, at: ["presented", "advised", "unpaid", "unpaid_return", "unpaid_lapsed", "accepted", "matured"], who: "bank", acts: ["remit"], may: false,
    why: "URC 522 Art. 16(a): the amounts collected are remitted" },
  { id: "D/P: released against payment", pay: ["dp"], at: ["advised", "unpaid", "unpaid_return"], who: "bank", acts: ["release"], may: true,
    why: "URC 522 Art. 7(a): documents against payment; unpaid, the bank holds them and the drawee may still pay" },
  { id: "a collection: advice of non-payment", pay: ["dp"], at: ["advised"], who: "bank", acts: ["unpaid"], may: true,
    why: "URC 522 Art. 26(c)(i)" },
  { id: "D/P: unpaid, no instruction, held 60 days", pay: ["dp"], at: ["unpaid"], who: "bank", acts: ["return"], may: false,
    why: "URC 522 Art. 26(c)(iii): without instructions, the bank may return the documents 60 days after its advice of non-payment" },
  { id: "D/P: unpaid, returned on instruction or after 60 days", pay: ["dp"], at: ["unpaid_return", "unpaid_lapsed"], who: "bank", acts: ["return"], may: true,
    why: "URC 522 Art. 26(c)(iii)" },
  { id: "D/P: paid, the proceeds are remitted", pay: ["dp"], at: ["released"], who: "bank", acts: ["remit"], may: true,
    why: "URC 522 Art. 16(a)" },
  { id: "D/P: paid, nothing returned or unpaid", pay: ["dp"], at: ["released"], who: "bank", acts: ["return", "unpaid", "release"], may: false,
    why: "URC 522 Art. 7(a), 16: paid and released" },
  { id: "D/A: released against acceptance", pay: ["da"], at: ["advised"], who: "bank", acts: ["release"], may: true,
    why: "URC 522 Art. 7(a)" },
  { id: "D/A: the accepted draft is dishonoured only at maturity", pay: ["da"], at: ["accepted"], who: "bank", acts: ["dishonour"], may: false,
    why: "URC 522 Art. 26(c): a draft is dishonoured if unpaid when due" },
  { id: "D/A: unpaid at maturity, dishonoured", pay: ["da"], at: ["matured"], who: "bank", acts: ["dishonour"], may: true,
    why: "URC 522 Art. 26(c)(i)" },
  { id: "D/A: the accepted draft may be paid", pay: ["da"], at: ["accepted", "matured"], who: "bank", acts: ["paid"], may: true,
    why: "URC 522 Art. 7(a), 16(a)" },
  { id: "D/A: documents went on acceptance, they aren't returned", pay: ["da"], at: ["accepted", "matured", "paid"], who: "bank", acts: ["return", "release"], may: false,
    why: "URC 522 Art. 7(a): the documents went to the drawee on its acceptance" },
  { id: "D/A: paid, the proceeds are remitted", pay: ["da"], at: ["paid"], who: "bank", acts: ["remit"], may: true,
    why: "URC 522 Art. 16(a)" },

  // the eBL at the end of its path
  { id: "the importer holding the eBL takes delivery against it", pay: ["lc", "dp"], bill: ["ebl"], at: ["released"], who: "importer", acts: ["surrender"], may: true,
    why: "eBL Rulebook; КТМ РФ ст. 148: the holder entitled surrenders it to the carrier for delivery" },
  { id: "D/A: the importer holding the eBL takes delivery against it", pay: ["da"], bill: ["ebl"], at: ["accepted", "matured", "paid"], who: "importer", acts: ["surrender"], may: true,
    why: "URC 522 Art. 7(a); eBL Rulebook: released on acceptance, the holder takes delivery" },
];

/**
 * What must hold after any sequence of acts, whatever order the parties try them in (title-rules.test.ts walks random
 * ones): the rows above, as consequences.
 */
export const INVARIANTS = [
  "title reaches the importer only once the bank honoured (credit), was paid (D/P) or the draft was accepted (D/A): UCP 600 Art. 7, 15; URC 522 Art. 7",
  "under a credit, nothing is returned after the bank honoured, and nothing released while its last decision is a refusal: UCP 600 Art. 7(b), 16",
  "under a collection, proceeds are remitted only after payment: URC 522 Art. 16(a)",
  "an accepted draft is dishonoured only at or after its maturity: URC 522 Art. 26(c)",
  "every act on a set is the act of the bank it was presented to: UCP 600 Art. 14; URC 522 Art. 5",
] as const;
