# 21 · AI scope

AI has two jobs in Sila: reading an uploaded document into fields, and reading a change at a source of law for Sila's reviewer (section 1a, the owner, December 2026). Everything else stays fixed rules, so that a check gives the same answer every time and can be explained by the rule and the source it cites.

**Current setting (October 2026): fixed rules, with an OCR model for scans.**
- **Reader:** Sila reads uploads with its own reader, by fixed rules, on its server (`server/src/reader/rules.ts`).
  - A field is the value printed beside or under its label.
  - A goods line is a row of the table under its headings.
  - A value with its own check is sure only when it passes: a container's check digit, an air waybill's, a date, a
    currency code, an Incoterms rule, a line's quantity times price.
- **Scans and photos:** their text comes from Sila's OCR inside the app: Tesseract 5 with its Russian and English models
    (`infra/ocr/README.md`; the RapidOCR service in `infra/ocr` is an alternative, used only where `READER_OCR_URL` is
    set; ADR 0023).
  - The OCR only turns pixels into text; the same rules decide which text is which field.
  - A value is no surer than the OCR was of its words.
  - Without the OCR, a scan is typed by the sender.
- **Autofill:** the sender presses it to fill the form. Every filled field stays tinted until they check it against
  the document shown beside the form.
- **The model reader** below stays off unless configured; the same measurement applies to both.
- **Supplier checks** read registry extracts and bank letters the same way (`server/src/diligence/extract.ts`).

## 1. What AI does

**Read a document into fields**, the same fields a sender would otherwise type.

| | |
|---|---|
| **Documents** | Invoice, packing list, transport document (bill of lading, air waybill, road consignment note), certificate of origin, and the regulated-goods certificates (health certificate, inspection report, conformity certificate) |
| **Output** | Each field with where on the page it was read, and how sure the reader is |
| **On the form** | Filled only when the sender presses Autofill; every filled field tinted for the sender to check against the document beside it |
| **Below the confidence threshold** | The field is marked on the form; after signing, it goes to the sender to confirm or correct, in its own file. It shows in their "Needs you" and at the top of their documents |
| **Nobody else edits it** | What a document says is for its sender to state. Sila's staff see only how the reader performs (Admin › Uncertain reads), never a field to change |

## 1a. Reading a change at a source of law

The regulation watcher finds each change at the sources Sila's rules cite (ADR 0016). A model reads every change whose
text the watcher read, beside the rules that cite the source (`server/src/regulation/analyse.ts`):

| | |
|---|---|
| **Output** | What the source now says, what changes for each rule that cites it, and a draft of the rule as it would read |
| **Who decides** | Sila's reviewer confirms the reading or rejects it. "No change to the rules" closes a change only after that (`policy.ts canSayNoChange`) |
| **How a rule changes** | Only in Sila's code, with its tests, in a release. The model's draft is text for the reviewer, never applied |
| **What it is sent** | The source's public wording and Sila's rules. No company's data |
| **Switched** | `REG_ANALYSIS=claude` with the server's own `ANTHROPIC_API_KEY`; off, a change waits for its reading |

## 2. What AI does not do

- **Classify goods.** HS codes come from the trader and the broker, and are checked by rule against the ТН ВЭД ЕАЭС tariff.
- **Check compliance.** Every check is a rule (section 3). There's no AI review of documents.
- **Score risk or raise signals.** Customs' signals, an agency's suggested plan and duty at stake are all rules.
- **Decide or approve anything**, or file anything on anyone's behalf.
- **Change a confirmed value.**
- **Write to people.** Messages, questions, corrections and decisions come from people.

## 3. Rules, not AI

Each rule runs on confirmed fields and codes, cites its source and gives the same answer for the same file.

- **Complete:** the documents Russia and the EAEU require for the route, origin, goods, mode and terms (the checklist rules).
- **Consistent:**
  - the documents agree with each other (weights, packages, values, origin, parties);
  - the documents agree with what the file declares (goods, HS codes, quantities, value).
- **Tariff:** valid codes; prohibited goods; which agencies approve; duty.
- **Origin:** the same country on the file, the invoice and the certificate; a tariff preference backed by its certificate (form A, СТ-1 or the free trade agreement's), for goods and a country on the Commission's lists.
- **Valuation:** value per unit against benchmarks, the invoice against the exporting country's export declaration, and the duty at stake.
- **Reuse:** an invoice or an inspection report already used on another file.
- **Controlling bodies' rules:** the EAEU's veterinary, plant quarantine and sanitary requirements (Decisions 317, 318, 299) and the conformity rules (Decision 130/2021).
- **The exporter:** registry and signatory checks (repeated every 30 days); daily sanctions screening. (The chamber check and the registry watch were removed on 8 Oct 2026, commit 8e8c954.)

## 4. Keeping it safe

- **Fallback:** if the reader is down or unsure, the sender types the fields. Nothing downstream changes.
- **Traceable:** each reading is logged with the document's fingerprint and the reader's version.
- **On for every document type, and kept good:** Autofill is on from the first document of every type. The sender checks each field before signing and corrects what is wrong; that check is theirs. Sila measures every type (fields confirmed against fields corrected) and improves the reader where it falls short, rather than switching a type off.
- **Hosting:** in Russia in production; documents are never used to train a model.

## 5. Decided

| Topic | Decision |
|---|---|
| Classifying goods from their description with AI | No. The trader's and broker's codes are checked by rule; AI would add little and make a stable check unstable |
| AI compliance review of documents | No |
| Who confirms an uncertain field | The sender only. The earlier Sila review queue, where Sila's staff confirmed or corrected fields, is withdrawn |
| When Autofill is on | For every document type from the first document (owner, 16 Oct 2026). The earlier rule, a type read only once it cleared an accuracy bar, is withdrawn |
| Reading a change at a source of law for the reviewer | Yes (owner, December 2026, c105): the reviewer confirms or rejects every reading; the rules change only through code and tests |
| Anything else for AI | Needs its own decision first: the job, the measured accuracy, and the fallback |
