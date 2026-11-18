# 0026 · Every party to an eBL is a verified company with a role in law, and title moves only along the path the bill and the payment set

**Context.** Sila issued eBLs and let their holder endorse them to the buyer, and nothing else: no bank could hold one,
no ship agent or carrier had papers to be verified on, and the move was the same whatever the payment. A bill of
lading passed through banks under a credit or a collection is the common case on Kuwait's imports, and an eBL that
passes between companies Sila hasn't verified, or along a path no rule sets, is not one a carrier, a bank or a court
should rely on.

**Decision.**
- **Roles from the law.** `parties.ts` names each party by what the law makes it (Maritime Commercial Law 28/1980,
  Art. 136–139, 176–178, 184–185; UCP 600; URC 522): supplier (shipper), forwarder, shipping line, NVOCC, ship agent,
  bank, importer, broker; a company's role follows from what Sila holds about it (`roleOf`).
- **Papers by role, each with its article.** `partyPapers` lists what each gives to be verified and `PAPER_BASIS` why:
  who it is and who signs for it (Law 20/2014, Art. 9, 11, 19), and what its role adds: a carrier's terms of carriage
  with its SMDG code or SCAC, a ship agent's register entry (Art. 139) and its carrier's appointment, a bank's licence
  with its BIC and LEI (Law 106/2013, Art. 8). The identifiers are checked in their standard's form; the registers are
  for due diligence and the reviewer. These parties join through a request link, claim the account and give their
  papers; the reviewer decides. Sign-up is unchanged.
- **Title along one path.** `titleNext` gives who may take the eBL next from its holder: none for a straight bill;
  under a credit the nominated bank, the issuing bank, the applicant; under a collection the remitting bank, the
  collecting bank, the drawee; on open account the buyer; a bank the goods are consigned to always before the buyer.
  The holder may skip ahead, never past such a bank. `transferEbl` refuses any other move; a bank's move carries its own
  reference, and a bank that refuses returns the bill to its presenter with the reasons (UCP 600, Art. 16). Both
  companies must be verified and have accepted Sila's eBL terms, the agreement the eBL rests on while Kuwait has no
  MLETR (Law 20/2014, Art. 2, 4). The seller names its own bank on the file (`nameSellerBank`).
- **Seats.** A carrier, ship agent or bank registered on Sila works in the trade workspace, which opens on its bills of
  lading: what it holds and passes on, what it is named on, what it issued or passed on.
- **Held together by tests.** `ebl-title.test.ts` runs each path, the refusals and the papers; `law-corpus.test.ts`
  checks every citation the parties, papers and paths make against the corpus.

**Costs.** A bank or carrier that only uses its link can pass title only once Sila verified it, which needs its papers
and a reviewer. Beneficial-owner papers are not asked (the owner's call; research/26 §5). Whether a bank honours,
releases or refuses stays its own decision in its own system; Sila records only its word and reference.
