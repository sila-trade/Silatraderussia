# The text each party reads (22 Oct)

How Sila's text is audited, what the first pass found, and what is fixed. The aim: every party reads the trade's own
words, addressed to it, in English and in Arabic of the same weight, with nothing Sila didn't mean to say.

## The framework

### What is read

Every text a party reads as it works a file, taken from the walks: each party's step (title, explanation, buttons),
every notice and e-mail, the file's checks and customs' signals, in both languages and with whom each is for. The walks
cover every payment, every carriage, every turn the platform knows, so the corpus is the product as each party meets it,
not the source code. Beside it, every bilingual pair in the source (screens, forms, link pages), for the text the walks
never print.

- Corpus: `TEXT_OUT=<dir> SILA_WALKS=quick npx vitest run test/journeys-*.test.ts` (in `server/`): each text once, with
  the first walk that shows it, and the companies' names in both languages.
- Rules: `node scripts/text-audit.mjs <dir>` lists the findings by rule. A finding is a text to read; the rules are
  wide on purpose and a reader drops the false ones.
- Reading: each party's steps, collapsed to their distinct shapes (names, dates, numbers and document lists as
  placeholders), read in full as that party would: the importer's about 1,000 shapes, the broker's 600, the seller's 300,
  the banks', the forwarder's, the line's and the shipping agent's.

### The lenses

| Lens | The rule | How it is checked |
|---|---|---|
| Address | The reader is "you". Every other party is named by its name. A company is "it", never "they". Sila is "Sila", never "we". | A1: the reader's own name in its own text. A2: the reader called by its role ("released to the importer", read by the importer). A3: "they/their/them" for a company. A4: "we". |
| Vocabulary | Every document, act and body carries the name the trade and its rules use (UCP 600, URC 522, ISBP, Incoterms, the carriers', the controlling bodies', the customs code), one name each, in full in a sentence. | Short names that aren't names ("origin", "halal", "analysis", "health cert."), abbreviations, agencies left as bare initials, "e-mail". |
| Decisions | A decision stays with whoever owns it: Sila checks and records; the bank examines (credit) or presents (collection); customs and the agencies decide in their own systems. | D1: Sila approving, releasing, clearing or refusing. Bank acts read against UCP and URC terms. |
| Arabic | The Arabic says what the English says, in the trade's Arabic, with grammar that agrees. Every reader is addressed in the plural of respect, on screen as in a notice or an e-mail (owner, 22 Oct). | P1–P3: missing, untranslated or English left in. P4: a masculine verb on a feminine document. P5: the reader addressed in the singular. Values in one language only. |
| Mechanics | No doubled spaces or full stops, no sentence starting lower case, no proper name lowercased, no unfilled value, quoted words end with their own full stop. | M1–M5. |
| Register | Professional and direct: no exclamations, no casual or internal words, AI never named except where the AI scope is the subject. | R1–R3. |
| Logic in text | What the text claims is true: due dates, who waits on what, what comes next. | Read by hand: each party's steps against the trade's order (TRADE-FLOWS.md). |

## What the first pass found and fixed

Found in the corpus of 668 walks (16,923 distinct texts) and the 10,376 bilingual pairs in the source, then in the corpus regenerated from the fixed code (3,826 walks).

| # | Lens | Found | Fixed |
|---|---|---|---|
| 1 | Address | Companies called "they" across the steps: "Meanwhile Origin Freight is sending theirs", "The request went to them today" (on 208 waiting steps), "Sila e-mailed them their link", "You're told when they answer", "Sign their appointment; the shipment goes to them once they accept", "with their proforma". | "it", "its", "its documents", "Requested today"; the broker's appointment texts on the file and the declaration sheet too. |
| 2 | Address | Notices that name their own reader: the importer read "documents released to the importer", "endorsed the bill of lading to Gorizont Trading", "It presents them to Gorizont Trading", "Title held by Gorizont Trading"; the seller "proceeds remitted to the seller"; the eBL's holder "eBL, held by Ningbo Everbright". | Each of these is now said to its reader as "you" (the bank's own record keeps "to the importer"); the new holder of an eBL gets its own notice only. |
| 3 | Address | Account screens speaking as "we" beside "Sila's reviewer". | "Sila e-mails you", "the link Sila sent you"; the verifier says the browser checks the file, which it does. |
| 4 | Vocabulary | Document short names that aren't names: "origin", "halal", "analysis", "inspection", "phytosanitary", "health cert.", "insurance cert.", "policy", "contract", "appointment", in lists and notice titles ("Insurance cert. needs correction"). | Each is its practice name: certificate of origin, halal certificate, certificate of analysis, inspection certificate, phytosanitary certificate, health certificate, insurance certificate, insurance policy, sales contract, broker appointment. B/L stays: it is the trade's own abbreviation. |
| 5 | Vocabulary | Bodies left as initials where they decide, beside another spelled out. | "the Federal Service for Veterinary and Phytosanitary Surveillance (Rosselkhoznadzor) decides…", in full. |
| 6 | Vocabulary | Request titles naming the asker twice: "Rosselkhoznadzor asks for the veterinary certificate, asked by Rosselkhoznadzor". | "Rosselkhoznadzor asks for the veterinary certificate". |
| 7 | Mechanics | "eaeu certificate of conformity": the name lowercased mid-sentence. | Lowercasing never touches a proper name (EAEU, Russian, Chinese, …); every document name goes through the one helper. |
| 8 | Mechanics | Missing or doubled stops: "as you received itDue within the free time", "Gorizont Trade LLC..", "Nevsky Shipping Agency Co.. Tamozhenny Partner…", "with no original.  Then 1 more.", customs' quoted question running into the next sentence ("…line by line" Due…). | Every step's text is tidied at the one place it leaves the rules (one space, one full stop); quoted words end with their own stop; the carrier's-agent step has its stop. |
| 9 | Mechanics | E-mail subjects listing documents in Title Case ("Invoice, Packing list, Origin"). | Sentence case after the first. |
| 10 | Logic | The proforma invoice shown "due within the free time after arrival": it is the deal's first document, due before the goods ship. | A document due before shipping, while the shipping day isn't known, is "due before the goods ship"; the free time is said only of what the declaration is made from. |
| 11 | Logic | The issuing bank told its letter of credit comes "once the goods are loaded". | A document made from another waits for that one: "once the proforma invoice is in". |
| 12 | Arabic | "شهادة التأمين يحتاج تصحيحاً": a masculine verb on every document, feminine or not; "أُعيد" likewise. | "بحاجة إلى تصحيح" and "إعادة … للتصحيح", which agree with any document. |
| 13 | Arabic | The importer's payment step mixed singular and plural in one text ("وقّع قبولك … سدّدوا"); the supplier's step to pass its eBL on spoke to it in the plural ("انقلوا البوليصة"), its every other step in the singular. | Singular, as every other step to a company's person. |
| 14 | Arabic | Fallback names with no Arabic ("the supplier", "the importer" when the company isn't named yet). | المورد، المستورد. |
| 15 | Walks | The walker's late-insurance turn stalled a seller with its own air waybill until arrival, so the waybill was dated after the credit's latest shipment date. | The seller sends its own transport document at loading, then the late certificate. |
| 16 | Mechanics | Six other places lowercased a name with their own helper: "arab certificate of origin (GAFTA) isn't in yet" on the broker's approval, and the same risk in the requests, the agencies' texts, the due diligence and customs' signals. | All go through the one helper that leaves proper names alone. |
| 17 | Address | The seller attaching an eBL its carrier issued from its own system read "with Ningbo Everbright Lighting as shipper": itself. "Correct the document and they go to the bank" left "they" with nothing to refer to. | "with you as shipper"; "the documents go to the bank". |
| 18 | Arabic | "إذن التسليم … يستخدمها": a feminine verb on a masculine document, in every "who uses it" line. | "لاستخدام …", which agrees with any document. |
| 19 | Logic | Under a credit refused "returning the documents" (UCP 600 Art. 16(c)(iii)(c)), the seller was told to correct and present again at once: the corrected documents went to the bank before it had sent the first ones back, the seller was asked to courier originals the bank still held, and the bank never recorded the return. After the return the bank read "Your part on this file is done" though corrected documents may still come under the credit. | The documents go again only once the bank records them returned; meanwhile the seller corrects what was found. After the return the seller's step leads with the documents, and the bank waits for a new presentation until the credit's last day for presenting. |
| 20 | Address | A supplier, shipping line or forwarder named on a file got its own request, then the notice the other parties get about it: "Supplier: Ningbo Everbright Lighting. Named by Gorizont Trading; its request is sent", read by Ningbo. | It gets its own request only. |
| 21 | Address | The importer's notice that a transport document went back read "the B/L names another consignee, not Gorizont Trading": the consignee check's finding, read by every party on the file, named the importer. | "The consignee on the B/L isn't the holder of import licence IL-…": the fact, by the licence's number, naming no one. Its Arabic took a masculine verb on the bill ("البوليصة يذكر"), gone with it. |
| 22 | Address | PAAF, EPA and the Ministry of Health, sent a new file, read their own names in its documents' names: "Import permit (PAAF)", "Import approval (EPA)", "Release request letter (Ministry of Health)". | The body a document is named after reads it without its own name: "Import permit". |
| 23 | Mechanics | Goods named from the tariff kept its closing full stop before a colon or a comma: "Tomatoes, fresh or chilled.: HS 070200", "…chilled., of China". | A line's name drops it. |

## Each notice for its reader (23 Oct)

Every notice and e-mail Sila sends goes through one function (`notify`), to one reader. The walks now check, at
every step of every walk, that none of them names its own reader: in English or Arabic, in the title, the body or a
line of the day's e-mail, by its name or short name standing as itself (not inside a longer name: customs reading
"Najm Customs Brokerage" is a broker's name). Sila's own staff read "Sila", the product's name. A notice composed
once and sent to several readers is therefore written so that it reads right to each of them; one that can't be says
the fact without naming the party (21), or goes to the party named in its own words. Over the 4,229 walks the check
found rows 21 and 22; with them fixed, none.

## Before and after

The rules over the same 668 walks, on the code before the fixes and after them. The wide rules (A3, A4, P2, P3) keep
false positives a reader drops: what is left is reasons and notes people typed (shown as typed), company names
registered only in English, and references.

| Rule | Before | After | What is left |
|---|---|---|---|
| A1 the reader named in its own text | 645 | 28 | Mostly the reader's name inside a document's or a party's label ("Supplier: …"). |
| A2 the reader called by its role | 1,274 | 3 | A cancellation reason the importer typed. |
| A3 a company as "they" (the rule reading the whole step) | 111 | 7 | "Every document … released them". |
| M2 doubled space or full stop | 12 | 0 | |
| M3 sentence starting lower case | 121 | 2 | A sanctions list's reference ("QDe.161"). |
| M4 proper name lowercased | 52 | 2 | Fixed since (16). |
| M5 abbreviated name | 489 | 0 | |
| P4 masculine verb on a feminine document | 16 | 0 | |
| P5 the reader addressed in the singular (was: singular and plural in one text) | (new) | 0 | |

## Checked and right

- Banks: "complying presentation, honoured", "discrepant, refused", "holding the documents pending further instructions
  from the presenter" (UCP 600 Art. 16(c)(iii)), "presented to the importer for acceptance", release of documents
  against payment or acceptance (URC 522 Art. 7), "remit the proceeds less your charges": the rules' own words. A
  collecting bank presents; only a credit's bank examines.
- Carriers: delivery order against an endorsed original bill of lading, against the eBL surrendered, or to the consignee
  a sea waybill names with no original; charges settled first.
- Customs and agencies: each decides in its own system; Sila's part ends at "Filed in the customs system"; outcomes are the
  agency's words with its reference.
- No text says Sila approves, releases or clears anything.

## The gate in CI (23 Oct)

CI's server job writes the corpus as it runs every walk (`TEXT_OUT`), and `text-audit.mjs --gate` fails the run on any
finding of the rules that have no false positives: an unfilled value, a doubled space or stop, an abbreviated name, no
Arabic, the Arabic left as the English, a feminine document with a masculine verb, the reader addressed in the singular in
Arabic, Sila deciding or saying "we", an exclamation, AI named. It reads around what the walks' parties type
(a supplier's "We can't make the goods by the date asked" is the supplier's, shown as written), which the corpus now
carries. The wide rules (a company as "they", English left in the Arabic, names in the third person) stay a report:
each finding is a text to read. The walks themselves already fail on a notice naming its reader and on English left in
an Arabic step.

## Left open

- **Arabic address (settled 22 Oct).** The owner chose the plural of respect for every reader, as formal Gulf business
  correspondence does: every step, notice, e-mail, page and error now speaks in the plural (أرسلوا، دوركم، تدفعون), and
  P5 in the gate fails on the singular wherever it shows.
- **Companies' gender in Arabic.** Verbs for a company follow its name's gender case by case (تصحّح، تفويضه). A rule for
  it needs a native reader's call.
- **Goods named the same in Arabic.** A correction from one subheading to another can read the same on both sides of the
  arrow in Arabic, because the Arabic short name stops at the heading. The tariff's Arabic names need the subheading's
  qualifier.
- **The seller's own records** still say "documents released to the importer" in its list of the bank's acts (the
  bank's record, as the bank words it); naming the importer there is a small change if wanted.
- **Reasons typed by people** (a bank's decline, a cancellation's reason) show as typed, in one language. Sila doesn't
  translate what someone wrote.
