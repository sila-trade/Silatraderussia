# The developers' Figma "Sila · User Flow", reviewed (15 December 2026)

Their file maps their build at d5beafe (11 December), which this branch already holds. Its header lists what their manual
run of 9 December left open and nine questions to the owner. Each is checked here against this branch as it stands.

## The nine questions

| # | Question | Answer, and its basis | Code |
|---|---|---|---|
| 1 | Must the importer confirm a change of mode the supplier makes, or is a notice enough? | A notice. Under C and D terms the seller contracts the carriage (Incoterms 2020 CPT/CIP/CFR/CIF A4); everyone on the file hears it. Under a credit already in, the transport document is the credit's and changes only by an amendment (UCP 600 Art. 10). | As built (`actions.ts setCarriage`) |
| 2 | An invoice over what is left on the credit: two outs for both sides, or who acts first? | Both outs. The beneficiary presents and may reissue its invoice; only the applicant can have the credit amended, with the beneficiary's consent (UCP 600 Art. 10, 18(a), 30). Neither goes first by rule. | As built (`engine.ts` credit check, "either" wording) |
| 3 | The law's conditions on veterinary goods: all "for information", or only those needing action? | They are all the importer's to act on or to know as a bar: a licence or registration it must hold, a ban, the veterinary document to close in FGIS Mercury after release (`engine.ts lawConditions`). They stay "worth a check". The bodies' own tests and inspections, which the importer can't act on, are now the file's Tests tab, as a note. | As built; Tests tab b90772ab |
| 4 | Batch numbers on the veterinary certificate and the packing list differ: block approval, or warn? | Warn. Sila blocks no import (the owner); the broker may approve over a flag, never without the document (WL-09). Rosselkhoznadzor decides at the border. | As built (`procedure.ts approveBlockers`) |
| 5 | Under DDP, who sends the contract and the conformity documents? | The importer. Only an EAEU person party to the contract may declare (ТК ЕАЭС ст. 83), and a declaration of conformity is registered by an applicant registered in the EAEU (Решение Коллегии ЕЭК № 44). The supplier sends what it issues abroad. | As built (`catalog.ts` B-CONTRACT, `requirements.ts` DOCONF by importer) |
| 6 | The phone's "Suggestions" button: label or round icon? | Screen choice: the screen pass (below). | Open |
| 7 | Declaration of conformity: drop "basis", "laboratory", "test report", or make them optional? | Optional. They are the declaration's own and in Rosaccreditation's register; no rule reads them; box 44 needs its number and date. | Fixed (`doc-fields.ts`) |
| 8 | A middle "warning" for a price above the export price, from 130–150%? | Not added. An invoice above the export declaration costs no duty; the over-invoicing risk (money out) is the banks' currency control (173-ФЗ). The signal stays at far above (`valuation.ts FAR_ABOVE`). The owner may set a threshold. | Owner's call if wanted |
| 9 | Bans still only told to every party, never blocking? | Yes: a bar is told to every party and blocks nothing (the owner, 6 December; "we don't block imports"). | As built |

## The open cards

| Card | What it was | Now |
|---|---|---|
| A-02 | Under a credit, the importer's own documents in "Later" | Right as built: only the supplier's and forwarder's documents wait for the credit (`bank.ts heldForCredit`); the importer's credit application waits, by practice, for the proforma it cites, and may go now. |
| C-02 | Samples of no value: the purpose of import (Решение Совета ЕЭК № 130 п. 6) not asked at opening | Open: it is set on the file before the declaration (`setPurpose`); asking it in the wizard is a screen change for the screen pass. |
| C-05 | Insurance certificate for goods of no value under CIP/CIF | Fixed: not asked. Incoterms bind a sale; goods supplied free carry no seller's duty to insure (`catalog.ts` T-INSCERT). |
| C-06 | Customs' "No signals" followed by a run of the checks' notes joined by "; " | Fixed: the notes are listed one to a line (`customs-words.ts noSignalsWords`, `customs-card.ts signalsCard`). |
| C-07 | Box 31 names the model twice | Fixed: a maker, trademark or model the description already names isn't named again (`filing.ts box31`). |
| C-08 | An invoice without Incoterms | Right as built: a flag, not a mandatory field. Box 20's terms come from the contract (Решение КТС № 257); the file states them. |
| D-01 | Each of the law's conditions on its own line | Done in d5beafe; the status is question 3. |
| D-05 | "Reference to verify it with" (veterinary, health certificate) and "attached documents" (CMR) | Kept, optional: both are real entries on those documents (the certificate's number in the exporting country's system; CMR box 5). |
| E-07 | The country of the supplier's new forwarder | Not needed: nothing reads it. Closed. |
| F-09, M-01, M-05, M-07, remarks 2.2, 3.1, 5.1 | Buttons greyed without a reason, the phone's floating button, cut-off lists, the declaration's length on the phone, a requirement card's line, moving a file into a certificate's row, the phone's dialog footer | Screen items: the screen pass on a phone, with the run packs. |
| remark 1.1 | The conformity declaration's fields | Question 7: fixed. |
| remark 4.1 | Price above the export price | Question 8. |

## The screens (1,053 frames, read as text, 15 December)

Every screen's text was pulled from the file and scanned: no placeholders, unfilled values or leftovers from another
market. Three wording defects, all fixed at their source:

| Where | Defect | Fix |
|---|---|---|
| Library and customs post settings: a rule's trigger with alternatives | The Russian joined them with the English "or" | `regulation/words.ts` `join`: its own Russian separator, "или". |
| Customs post settings, "Вид товаров" (ТАМ-36), and every rule's scope | "Товары товары видов приложения I СИТЕС…", "Товары позиции, по которым…" | `process.ts` `whenOf`: the trigger names the goods in its own words and stands beside "Товары …", not under it. |
| Library, the bodies' headings | "Федеральная таможенная служба (FCS)": the English initials in Russian | `law.ts` `bodyName`: the Russian short name in brackets ("ФТС России", "ЕЭК"). |

Left as they are: English file names on the demo companies' documents (demo data), and the length of the library and
the customs post's "Происхождение" and "Вид товаров" tabs (reference pages, opened on demand).
