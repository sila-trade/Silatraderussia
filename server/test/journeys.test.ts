import { createHash } from "node:crypto";
import fs from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS as ACTS, isSigned, type Entered, type NewParty, type NewShipment } from "@core/actions";
import { HOME } from "@core/home";
import { SIM, throughDocument } from "./sim-docs";
import { productsFor, withProducts } from "./products";
import { dtNo, formOf } from "./form";
import { type EndStep, endingOf, stepNow } from "@core/ending";
import { creditPending, actName, docsWithBank, againstTerms, bankSetDocs, creditOf, dueFrom, heldBack, importerAsk, maturityFrom, maturityOf, nextActs, notIn, presentationDue, presentBy, eblWithPresentation, returnFreeFrom, setFooter, setTransport, titleNextNow, unpaidInstruction } from "@core/bank";
import { collectionStepList } from "@core/bank-card";
import { EBL_RULEBOOK_VERSION } from "@core/parties";
import { entryKind } from "@core/catalog";
import { extrasFor } from "@core/library";
import { kindOf } from "@core/entry-rules";
import { askedOnly, collectingOf, importersAsk, meant, plainError, containerDigit, docOf, houseBillExpected, fileParties, goodToAdd, handable, hasArrived, isActionable, isDeclared, isOpen, isReleased, partiesOf, shippedOn as boardedOn } from "@core/engine";
import { fileMeets, REQUIREMENTS } from "@core/regulation";
import { DEVICE_ROW, FX_CBR, lineOf, setRates, setTariff, tariffLines, type TariffData } from "@core/tariff";
import { agenciesAct, clock, resetEnv, setEnv, withEnv } from "@core/env";
import { paidAbroad } from "@core/money";
import { fileContacts, planFor, type Plan } from "@core/plan";
import { originalsOwed } from "@core/originals";
import { eblLive, guaranteeStage, originalsAt } from "@core/bills";
import { fileViewHere, guideSteps, pageNames, pageThings, partyFilePage } from "@core/file-page";
import { fileSteps } from "@core/workflow/act-plan";
import { verifiedAccounts } from "@core/kyb";
import { ownFilePage } from "@core/own-page";
import { customsFilePage } from "@core/customs-page";
import { declarationSheetPage } from "@core/declaration-page";
import { registeringPostOf } from "@core/declared";
import { bankSetPage } from "@core/set-page";
import { agencyFilePage, agencyRowCard } from "@core/agency-page";
import { deskPage } from "@core/desk-page";
import { lookupPage } from "@core/lookup";
import { blForms, blIssuePage } from "@core/bl-page";
import { requestsPage } from "@core/requests-card";
import { brokerQuestions, customsQuestions, documentsPage, fileList } from "@core/list-page";
import { brokerFiles } from "@core/broker-words";
import { agencyDesk, customsDesk } from "@core/desk-groups";
import { ALL_POSTS, packRowCard } from "@core/customs-card";
import { isOpenForCustoms, sharedAt } from "@core/brief";
import { cardWords, pageSeen, pageWords, type PageBlock } from "@core/page";
import { wentKind } from "@core/went-ahead";
import { fmtDate, homeDay, homeStart } from "../../web/src/lib/format";
import { OTHER_MODES_WORDS } from "@core/mode-words";
import { creditCancelWords } from "@core/acts-words";
import { agencyChecks, agencyFiles, agencyItems, agencyScope, checkSummary, finalFor, forAgency, isRefusal, needsBooking, outcomesOf, suggestPath } from "@core/agency";
import { applicationComplete, atCustoms, canAnswerPresentation, canDate, canDeclineOrder, canSendAdvice, creditStands, declinableAs } from "@core/policy";
import * as rules from "@core/policy";
import { DOC, docAs, docOn, incotermOf, onByRail, originGroup, papersFor, paymentOf, postBy, POSTS, postTakes, RULES, termsWords, TRANSPORT_ITEMS } from "@core/catalog";
import { AGENCY_BODIES, authority } from "@core/law";
import { handChecks, highOn } from "@core/review";
import { isLicensed } from "@core/roles";
import { sellerCarries } from "@core/incoterms";
import { agencyDecides, approveBlockers, flags, outcomeBlockers, prepareBlockers, refusals, submitBlockers } from "@core/procedure";
import { signalsOf } from "@core/signals";
import { PURPOSES, type DocType, type Shipment, type State, type UnpaidInstruction } from "@core/types";
import { stepsAfter, stepsOf } from "@core/process";
import { wcoDataset } from "@core/wco";
import { seed } from "@core/seed";
import { boxesToFill, reportIdOf, sheetDuty } from "@core/filing";
import { owns, plainText, ruOf } from "../../web/src/lib/i18n";
import { bankAtWork, bankSpace, CUSTOMS, govShare, importerSide, needsDoc, releasePlan, seesDoc, toRelease, usersOf, viewFor } from "@core/view";
import { breaches, record, type Trace } from "@core/workflow/check";
import { holds, ORDERS } from "@core/workflow/flows";
import { choicesOf, observe } from "@core/workflow/trace";
import { type Combo, type Valid, complete, every, pairwise, unmet } from "@core/workflow/combos";
import { leaks } from "@core/workflow/sees";
import { messageProblems } from "@core/workflow/messages";
import { changedToItself, dayRepeated, dayTwice, eblCalledBill, lowerStart, namedAgain, repeatedSentence, saidTwiceOnPage, strangersNamed, tenseSlips } from "@core/workflow/text-props";
import { flagsFor, flagsOnFile } from "@core/open";
import { signableSheetFault } from "@core/workflow/sheet-props";
import { mailKind } from "@core/mail";
import { actsNow, leadAct, stepsNow, type ActNow } from "@core/workflow/acts";
import { ACT_RULES, sendRule } from "@core/workflow/act-rules";
import { actNotices, leadWords } from "@core/workflow/act-words";
import { orderAnswered } from "@core/stage";
import { render as renderMsg } from "@core/msg";
import { fileFacts, workflowMail } from "../src/mail/templates";
import { catalogueProblems, flushRecorded } from "./catalogue";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { REGISTRY } from "../src/core/registry";

// Every way a file runs, walked from opening to the end of Sila's part, each step taken by the party Sila tells to take
// it. At every step each party's next step is recorded (what it is told, and the action it is given), with what it
// hears. What must hold whatever the configuration: a party told to do something is given a way to do it in Sila (not
// only a message); whoever acts was told to; the file never stops with nobody able to move it; nobody is left with
// something to do at the end. JOURNEY_OUT=<dir> writes each configuration's journey there, to read.

type Pay = "lc" | "dp" | "da" | "open" | "advance" | "ncv";
type Form = "paper" | "swb" | "ebl" | "eblfob" | "air" | "land" | "rail";
const PAYS: Record<Pay, Partial<NewShipment>> = { lc: { payment: "lc" }, dp: { payment: "cad", collection: "dp" }, da: { payment: "cad", collection: "da" }, open: { payment: "open" }, advance: { payment: "advance" }, ncv: { payment: "ncv" } };
// each transport with its own goods, terms and origin: lamps by sea on a bill of lading (EAEU conformity conformity), rice by sea on
// a waybill bought FOB (the buyer's forwarder; food), routers by air (conformity and telecoms), biscuits by road from
// Türkiye (food); lamps by rail from China through Zabaikalsk
const FORMS: Record<Form, Partial<NewShipment> & { label: string }> = {
  paper: { label: "sea, bill of lading, CIF, lamps from China", mode: "sea", billKind: "paper", post: "spb", country: "CN", incoterm: "CIF Saint Petersburg", exporter: "ningbo", codes: ["9405420039"] },
  swb: { label: "sea, sea waybill, FOB (buyer's forwarder named at opening), rice from China", mode: "sea", billKind: "swb", post: "spb", country: "CN", incoterm: "FOB Ningbo", exporter: "ningbo", forwarder: "severput", codes: ["1006302100"] },
  ebl: { label: "sea, eBL, CIF (the supplier names the line, which issues it in Sila), lamps from China", mode: "sea", billKind: "ebl", post: "spb", country: "CN", incoterm: "CIF Saint Petersburg", exporter: "ningbo", codes: ["9405420039"] },
  eblfob: { label: "sea, eBL, FOB (the buyer's forwarder issues its house eBL in Sila), rice from China", mode: "sea", billKind: "ebl", post: "spb", country: "CN", incoterm: "FOB Ningbo", exporter: "ningbo", forwarder: "severput", codes: ["1006302100"] },
  air: { label: "air, air waybill, CIP, routers from China", mode: "air", post: "airport", country: "CN", incoterm: "CIP Russia", exporter: "ningbo", codes: ["8517620002"] },
  land: { label: "road, consignment note, DAP, biscuits from Türkiye", mode: "land", post: "verkhny_lars", country: "TR", incoterm: "DAP Verkhny Lars", exporter: "toros", codes: ["1905311100"] },
  // by rail from China through Zabaikalsk, on the СМГС consignment note (docs/build/RAIL.md)
  rail: { label: "rail, SMGS consignment note, CPT, lamps from China", mode: "rail", post: "zabaikalsk", country: "CN", incoterm: "CPT Zabaikalsk", exporter: "ningbo", codes: ["9405420039"] },
};
// Beside the walks picked above, generated ones (journeys-pairs-<k>.test.ts run them): every choice a file is opened
// with (docs/build/SCENARIOS.md), and every pair of their values met by some walk (workflow/combos.ts)
const CARRIAGE: Record<string, Partial<NewShipment>> = {
  "sea-paper": { mode: "sea", billKind: "paper" }, "sea-swb": { mode: "sea", billKind: "swb" }, "sea-ebl": { mode: "sea", billKind: "ebl" }, air: { mode: "air" }, land: { mode: "land" }, rail: { mode: "rail" },
};
// a maker in China (by sea, by air, or by road through Pogranichny or Kani-Kurgan), a maker in Türkiye (by road through
// Verkhny Lars, across Georgia), a trader in Jebel Ali selling goods of Egyptian origin (a developing country's
// preference), a maker in Iran new to Sila (the EAEU–Iran free trade agreement; by road through Verkhny Lars, across
// Armenia and Georgia): `country` the goods' origin, `from` the seller's
const SELLERS: Record<string, { exporter: string; country: string; from: string; city: string; locode: string }> = {
  ningbo: { exporter: "ningbo", country: "CN", from: "CN", city: "Ningbo", locode: "CNNBO" }, toros: { exporter: "toros", country: "TR", from: "TR", city: "Mersin", locode: "TRMER" },
  jebel: { exporter: "jebel", country: "EG", from: "AE", city: "Jebel Ali", locode: "AEJEA" }, tabriz: { exporter: "tabriz", country: "IR", from: "IR", city: "Tabriz", locode: "IRTBZ" },
};
// lamps (EAEU conformity), rice (Rospotrebnadzor), tomatoes (Rospotrebnadzor and Rosselkhoznadzor's plant quarantine), lipstick (EAEU conformity), routers
// (EAEU conformity and Roskomnadzor), beef (Rospotrebnadzor, halal), biscuits (Rospotrebnadzor); every other requirement in the registry comes with REGULATED
const GOODS: Record<string, string[]> = { lamps: ["9405420039"], rice: ["1006302100"], tomatoes: ["0702000001"], lipstick: ["3304100000"],
  routers: ["8517620002"], beef: ["0201300004"], biscuits: ["1905311100"],
  // a conformity product, chilled meat and a cosmetic on one file
  mixed: ["9405420039", "0201300004", "3304100000"] };
/** each goods line as the broker corrects its classification, within its heading: the tomatoes are in pieces, preserved
 * (no plant quarantine then), the lamps are glass parts of lamps (no conformity scheme), the beef frozen, the lipstick an
 * eye make-up */
const RECLASS: Record<string, string> = { "0702000001": "2002101000", "9405420039": "9405911000", "0201300004": "0202309008", "3304100000": "3304200000" };
/** each goods line as its supplier's invoice may classify it, under the same goods' name: another subheading of the same
 * heading (the code-differs turn; manual run E1, D803: the matt tiles moved from 6907.21 to 6907.22) */
const SIBLING: Record<string, string> = { "9405420039": "9405410011", "1006302100": "1006400000", "0201300004": "0201209008", "1905311100": "1905320500", "8517620002": "8517691000" };
/** the turn's accounts: the one the proforma names, and the one the importer's transfer went to instead */
// (a Chinese account in its plain form, China using no IBAN; the other one an IBAN whose check digits hold, as a sender
// can only type one: entry-rules.ts validIban)
const SELLER_ACCT = "6222 0212 3456 7890", OTHER_ACCT = "AE07 0331 2345 6789 0123 456";
const TERMS = ["EXW", "FCA", "FAS", "FOB", "CFR", "CIF", "CPT", "CIP", "DAP", "DPU", "DDP"];
const SEA_ONLY = ["FAS", "FOB", "CFR", "CIF"], BUYER_BOOKS = ["EXW", "FCA", "FAS", "FOB"];
const TIMINGS: Pace[] = ["as-told", "bank-late", "takes-late", "pays-late"];
const TURNS: Pace[] = ["returns-invoice", "broker-declines", "customs-asks", "waived", "not-waived", "unpaid-again", "dishonoured", "bank-declines", "amended",
  "supplier-declines", "forwarder-declines", "cancelled", "arrival-moves", "credit-cancelled", "credit-kept"];
// the bill's own forms, where no bank holds title (open account, paid in advance): a paper bill released by telex at
// origin (no originals travel), and a straight eBL naming the importer as consignee (it passes by hand, unendorsed)
const FORMS_OF_BILL: Pace[] = ["telex", "straight"];
/** a collection the importer doesn't pay (or whose draft it doesn't accept), and what the seller does then */
const UNPAID: Pace[] = ["unpaid-held", "unpaid-lapsed", "unpaid-delivered", "unpaid-returned", "unpaid-protested", "unpaid-delivered-free", "held-returned"];
/**
 * The turns walked in their own suite (journeys-turns-<k>.test.ts), each paired with every payment, carriage, way of
 * booking, broker and the other choices: the shipping line the supplier named declines the bill and the supplier names
 * another; the agent at arrival declines the delivery order and the importer asks another; a brokerage new to Sila
 * declines the importer's appointment and the importer appoints another; the bank asked for the credit declines to issue
 * it and the importer applies to another by its e-mail; the importer asks its bank to amend the credit, and the bank
 * declines to, or amends it and the seller rejects the amendment (the credit stands as issued). Every document sent
 * back once for correction as it comes in, by the importer, or by its broker; customs asking for the invoice again and
 * for a document not on the file, the importer passing on what another issues; a document asked for answered in words,
 * customs insisting, the document then asked of its issuer; customs replying to the importer's answer, and the importer
 * answering again; the importer's bank asking the importer for its own documents; the importer and its broker
 * reminding the parties late with theirs. (No agency on Sila and nothing after the filing in the MVP: docs/build/MVP-PLAN.md
 * §1.) Rospotrebnadzor's measure on the goods from their origin taken while the file runs, a test or a
 * ban, then lifted; a body's ban Sila records from its circular, lifted, or the file cancelled under it; a document rule
 * Sila's staff add from a change the watcher found, which the post's head signs; a rule Sila turns off, or the post's
 * head turns off at the post, while its document is still to come. The file deleted as it opens (opened by mistake);
 * cancelled as it opens, once it reached customs, once its declaration is prepared, once the goods are in, once an eBL
 * is issued on it. Its details corrected while it runs: the goods (another line), the payment, the Incoterms rule (who
 * books the carriage changes), the bill's form, the broker; the sailing moved by the party that books it; and its
 * parties writing to each other about it. The eBL between platforms (DCSA): sent by its holder to a party on another
 * platform, which refuses it (it stays with the holder), or takes it and transfers it back to the importer on Sila; one a
 * carrier on another platform issued, reaching the importer from there (placed on its file, or attached by the importer)
 * and surrendered to that carrier there; one a carrier connected to Sila issues into it, surrendered back to that carrier
 * for delivery, or for paper originals. The banks: the seller making a set for its own bank outside Sila, or presenting
 * a set of what it has before the rest (the bank refuses it, and the full set follows); Sila's check holding the
 * presentation (an invoice in another currency than the credit's), the seller presenting as they are or correcting the
 * invoice; the importer closing its bank's space once the bank's part is done; a collecting bank finding a document the
 * collection instruction lists missing from the originals, advising the seller, which sends it. A body's exemption from a document its law lets it lift (Rosselkhoznadzor on plants); documents the
 * parties add beyond the checklist, and a new version of one; the broker confirming the codes. The companies and people:
 * the importer or the broker ending the appointment (the importer appoints another); the importer's consent to send
 * files to customs withdrawn; the supplier or the broker suspended and reinstated; the forwarder or the supplier removed
 * from Sila (another named in its place); the person who acted for the importer leaving (a colleague made admin
 * first); the authorised signatory's licence lapsing (a colleague's recorded); the supplier's name corrected, the importer's
 * contact, taxpayer number and a person's own e-mail changed; the supplier's account changed; every file cleared in a
 * sandbox. The importer's choices as the file runs: sent to customs after all, or withdrawn; its documents switched to
 * go automatically, or held for it to send. Sila's monitoring:
 * a possible sanctions match and a news report on the supplier, cleared, or confirmed (a flag on the supplier, the sale
 * called off); a supplier's application refused once and given again; the bank's people changed by Sila's team. The
 * transport document covering two invoices, the importer adding the second as the file opens. The goods in before the
 * original bills, still with the importer's bank: the importer records the bank's shipping guarantee, the delivery order
 * is issued and the declaration filed against it, and an original goes to the agent once the bank releases them. The
 * importer brings in process equipment: it gives Minpromtorg's conclusion on its account and records the VAT exemption for
 * the shipment, which its broker claims.
 */
const MORE_TURNS: Pace[] = ["line-declines", "agent-declines", "appointment-declined", "credit-declined", "amendment-declined", "amendment-rejected",
  "paper-amended", "returns-every", "broker-returns", "customs-asks-docs", "answered-in-words", "question-follow-up", "bank-asks", "reminders",
  "measure-test", "measure-ban", "ban-lifted", "ban-cancels", "rule-added", "rule-off",
  "deleted", "cancel-at-opening", "cancel-shared", "cancel-drafted", "cancel-arrived", "cancel-ebl", "corrects-goods", "corrects-payment", "corrects-terms", "corrects-bill", "corrects-broker", "dates-moved", "messages",
  "ebl-away-refused", "ebl-away-back", "ebl-from-platform", "ebl-attached", "ebl-from-carrier", "ebl-carrier-paper", "set-made", "set-presented", "presents-as-is", "corrects-for-bank", "presents-short", "space-closed",
  "adds-document", "codes-confirmed", "broker-ended", "broker-quits", "sharing-off", "supplier-suspended", "broker-suspended", "forwarder-removed", "supplier-removed",
  "person-leaves", "licence-lapsed", "details-changed", "account-changed", "files-cleared", "shared-later", "withdrawn", "auto-later", "auto-off", "monitoring-cleared", "monitoring-confirmed", "verification-refused", "bank-staff", "tariff-changed", "originals-short",
  "corrects-codes", "broker-removed", "line-removed", "agent-removed", "importer-removed", "release-adds-rule", "tariff-adds", "unshared-early", "resent", "prepares-early", "transfer-currency", "transfer-account", "invoice-differs", "unappointed-waiting", "insurance-late", "invoice-other-buyer",
  "unpaid-held", "unpaid-lapsed", "unpaid-delivered", "refused-returning", "returning-named", "refused-instructions", "maturity-differs", "flawed",
  "waiver-declined", "not-waived-returned", "instructions-honoured", "refused-twice", "waived-holding",
  "unpaid-returned", "unpaid-protested", "unpaid-delivered-free", "held-returned", "unpaid-again-refused", "dishonoured-held", "named-bill", "two-invoices", "shipping-guarantee", "industry-exemption", "duty-exempt", "drawn-under-credit", "bulk", "multimodal", "parts-several", "seller-forwarder", "carriage-stated", "mode-moved", "telex-agreed", "telex-released", "draws-later", "corrects-origin", "arranges-later", "asks-extra", "origin-uncertified", "invoice-undetailed", "asks-around", "hands-some", "forwarder-hands", "shared-container", "two-suppliers", "trust-receipt", "opened-arrived", "opened-shipped", "presents-late", "broker-after-docs", "broker-at-arrival", "broker-after-release", "broker-ended-prepared",
  // (docs/build/FACTS-PLAN.md step 5: the exceptions manual run E1 met by hand, each now met by every payment and carriage)
  "origin-differs", "price-differs", "code-differs", "wrong-slot", "returned-late"];
/**
 * Who books the carriage and sends its document: the party that books it (the importer under E and F terms, the
 * supplier under C and D) through its forwarder, through its shipping line (the supplier, by sea: Sila's screens give the
 * importer no line to name), or itself; or the importer's forwarder named on the file once booked.
 */
type Books = "forwarder" | "line" | "self" | "later";
/**
 * The broker: named in the opening itself (an API client's way), appointed and signed for the shipment as the file opens
 * (the screen's), a brokerage new to Sila the importer invites by e-mail and the file waits for, none until the importer
 * chooses one on the file, or the broker opening the file for its client, who names the supplier. Chosen on the file:
 * one it appointed before, a brokerage new to Sila it invites from there (the file waits for it), one on Sila it finds by
 * its e-mail there, or the brokerage it invited before the file opened, the file set to wait for it. Or the clearance
 * left to another party, which names the brokerage for the importer to sign: its forwarder, the shipping line's agent
 * (by sea), or the supplier (under D terms).
 */
type BrokerWay = "api" | "signed" | "invited" | "later" | "client" | "alone" | "in-file" | "known-in-file" | "waits" | "forwarder-names" | "line-names" | "supplier-names";
/**
 * The credit's own terms, as the issuing bank sets them (the walks' plain credit: available with any bank, UCP 600, 21
 * days to present, no tolerance, no list of its own): its own period to present, an "about" amount, an insurance cover
 * above 110%, the documents it calls for (an inspection certificate among them) and the seller's bank it is available
 * with; or one subject to eUCP, presented electronically with the eBL.
 */
type CreditTerms = "plain" | "terms" | "eucp";
/**
 * How the file is opened and who takes part, beyond what the opening carries: also whether the importer's bank works in
 * its account or from its link, whether the seller presents through its own bank (named by its e-mail), the credit's
 * and the collection's own terms, the agent at arrival (on Sila,
 * from its link, or another the importer asks), and the line a supplier names (on Sila, or by its e-mail).
 */
type Setup = { books: Books; broker: BrokerWay; supplier: "account" | "new"; release: "auto" | "hand"; share: boolean; dates: boolean;
  /** the bodies on Sila: the seeded desks, or every body (each only viewing: docs/build/MVP-PLAN.md §1) */
  agencies: "seed" | "all";
  bank: "account" | "link"; sellerBank: boolean; credit: CreditTerms; collect: "plain" | "terms"; agent: "sila" | "link" | "asked"; line: "sila" | "email";
  /** the documents no rule requires that help the goods through: none asked, asked as the file opens, or later */
  optional: "none" | "opening" | "later";
  /** what the opening gives beyond the goods and the deal: where the goods leave from, the terms' place by its code, the
   * approximate value and the booking's reference */
  details: boolean };
const SETUP: Setup = { books: "self", broker: "api", supplier: "account", release: "auto", share: true, dates: true, agencies: "seed",
  bank: "account", sellerBank: false, credit: "plain", collect: "plain", agent: "sila", line: "sila", optional: "none", details: false };
const DIMS = { pay: Object.keys(PAYS), term: TERMS, carriage: Object.keys(CARRIAGE), post: Object.keys(POSTS), goods: Object.keys(GOODS), seller: Object.keys(SELLERS),
  books: ["forwarder", "line", "self", "later"], broker: ["api", "signed", "invited", "later", "alone", "in-file", "known-in-file", "waits", "forwarder-names", "line-names", "supplier-names"], supplier: ["account", "new"], release: ["auto", "hand"],
  share: ["yes", "no"], dates: ["known", "later"], agencies: ["seed", "all"], bank: ["account", "link"], sellerBank: ["none", "named"], credit: ["plain", "terms", "eucp"],
  collect: ["plain", "terms"], agent: ["sila", "link", "asked"], line: ["sila", "email"], optional: ["none", "opening", "later"], details: ["plain", "full"],
  pace: [...TIMINGS, ...TURNS, ...FORMS_OF_BILL] };
/** the paces a payment's parties may keep (the picked walks keep these) */
const timingsOf = (pay: string): Pace[] => (pay === "dp" || pay === "da" ? ["as-told", "bank-late", "takes-late", "pays-late"] : pay === "lc" ? ["as-told", "pays-late"] : ["as-told"]);
/** and the turns its file may take (the generated walks take these too) */
const pacesOf = (pay: string): Pace[] => ([...timingsOf(pay), "returns-invoice", "broker-declines", "customs-asks", "supplier-declines", "forwarder-declines", "cancelled", "arrival-moves",
  ...(pay === "open" || pay === "advance" || pay === "ncv" ? [...FORMS_OF_BILL, "paper-amended" as Pace] : []),
  "line-declines", "agent-declines", "appointment-declined", "returns-every", "broker-returns", "customs-asks-docs", "answered-in-words", "question-follow-up", "reminders",
  "measure-test", "measure-ban", "ban-lifted", "ban-cancels", "rule-added", "rule-off",
  "deleted", "cancel-at-opening", "cancel-shared", "cancel-drafted", "cancel-arrived", "cancel-ebl", "corrects-goods", "corrects-payment", "corrects-terms", "corrects-bill", "corrects-broker", "dates-moved", "messages",
  "ebl-away-refused", "ebl-from-carrier", "ebl-carrier-paper", "adds-document", "codes-confirmed", "broker-ended", "broker-quits", "sharing-off",
  "supplier-suspended", "broker-suspended", "forwarder-removed", "supplier-removed", "person-leaves", "licence-lapsed", "details-changed", "account-changed", "files-cleared",
  "shared-later", "withdrawn", "auto-later", "auto-off", "monitoring-cleared", "monitoring-confirmed", "verification-refused", "tariff-changed",
  "corrects-codes", "broker-removed", "line-removed", "agent-removed", "importer-removed", "release-adds-rule", "tariff-adds", "unshared-early", "resent", "prepares-early", "invoice-differs", "unappointed-waiting", "flawed", "two-invoices", "industry-exemption", "duty-exempt",
  // (title passes from the seller to the buyer itself only where no bank holds it; a bank takes no eBL from another platform)
  ...(pay === "open" || pay === "advance" || pay === "ncv" ? ["ebl-away-back", "ebl-from-platform", "ebl-attached"] as Pace[] : []),
  // (a further shipment under a credit already on another file)
  ...(pay === "lc" ? ["drawn-under-credit"] as Pace[] : []),
  // (bulk on a chartered vessel, under a charter party bill of lading; by sea and road, under one multimodal bill)
  "bulk" as Pace, "multimodal" as Pace,
  // (one item in parts in several consignments, said at the opening: customs' classification decision and the notification)
  "parts-several" as Pace,
  // (another company sends a party's documents for it: the supplier's forwarder at origin, all of them or some; the
  // importer's forwarder's agent at origin, its transport document)
  "seller-forwarder" as Pace, "hands-some" as Pace, "forwarder-hands" as Pace,
  // (the importer's forwarder consolidates the goods in a shared container: its house bill lists no container of their
  // own, and it gives the delivery order at arrival)
  "shared-container" as Pace,
  // (goods bought from two suppliers and loaded together: the second sends its own invoice and packing list, and the
  // certificate the importer has it send)
  ...(pay === "open" || pay === "advance" || pay === "ncv" ? ["two-suppliers"] as Pace[] : []),
  // (the importer's bank finances the goods, through a credit or a collection against payment: an import loan against a
  // trust receipt)
  ...(pay === "lc" || pay === "dp" ? (["trust-receipt"] as Pace[]).filter(() => HOME.financing.includes("trust_receipt")) : []),
  // (the file opened once the goods had arrived, or had shipped and were at sea: the deal struck and paid where it was
  // paid in advance, the documents asked at once; or, under a credit, the seller presenting after its last day, the bank refusing and the applicant
  // waiving: UCP 600 Art. 14(c), 16(b))
  ...(pay === "lc" ? ["presents-late"] as Pace[] : ["opened-arrived", "opened-shipped"] as Pace[]),
  // (choices made or corrected after opening: how the goods travel, stated by the party contracting the carriage or moved
  // by the importer; the country of origin; the clearance left to another party; the telex release agreed later or chosen
  // at release; drawn under a credit already issued)
  "carriage-stated" as Pace, "mode-moved" as Pace, "corrects-origin" as Pace, "arranges-later" as Pace,
  // (no broker chosen at opening, the importer chooses one once the supplier's documents are in, once the goods are in, or
  // once the delivery order is in too)
  "broker-after-docs" as Pace, "broker-at-arrival" as Pace, "broker-after-release" as Pace,
  // (the importer ends its broker's appointment once the declaration is prepared, and appoints another)
  "broker-ended-prepared" as Pace,
  // (a document beyond the law's, asked of the supplier: an inspection certificate)
  "asks-extra" as Pace,
  // (ТК ЕАЭС ст. 29, Решение Совета ЕЭК № 49 п. 23; графы 31, 35 и 38 ДТ, Решение КТС № 257: the supplier's invoice not
  // certifying the goods' origin, so a certificate of origin is
  // asked of it; or giving no line's packages and weights, so the packing list stays. The parties asking each other for
  // what each holds, and the importer a company not on the file by its e-mail: an inspection company, the owner, 31 October)
  "origin-uncertified" as Pace, "invoice-undetailed" as Pace, "asks-around" as Pace,
  // (docs/build/FACTS-PLAN.md step 5, the exceptions manual run E1 met by hand: the invoice's origin, or its codes, other
  // than the file's; the supplier's packing list sent in the invoice's place; a document sent back once its deadline had
  // passed; and where the sale has a proforma, the invoice's prices other than the proforma's)
  "origin-differs" as Pace, "code-differs" as Pace, "wrong-slot" as Pace, "returned-late" as Pace,
  ...(pay === "open" || pay === "advance" || pay === "dp" || pay === "da" ? ["price-differs"] as Pace[] : []),
  ...(pay === "open" || pay === "advance" || pay === "ncv" ? ["telex-agreed", "telex-released"] as Pace[] : []),
  ...(pay === "lc" ? ["draws-later"] as Pace[] : []),
  // (paid in advance, the importer's transfer in another currency than the proforma asks, or short of it)
  ...(pay === "advance" ? ["transfer-currency", "transfer-account"] as Pace[] : []),
  ...(["lc", "dp", "da"].includes(pay) ? ["bank-asks", "set-made", "bank-staff"] as Pace[] : []),
  // (the goods in before the original bills: still with the importer's bank, or on their way by courier)
  "shipping-guarantee",
  // (a collecting bank checks the documents against the collection instruction; under a credit, the bank examines them)
  ...(pay === "dp" || pay === "da" ? ["originals-short"] as Pace[] : []),
  // (under D/A the bank's space has run out by the draft's maturity: there is nothing left to close)
  ...(pay === "lc" || pay === "dp" ? ["space-closed"] as Pace[] : []),
  ...(pay === "lc" ? ["set-presented", "presents-as-is", "corrects-for-bank", "presents-short", "insurance-late", "invoice-other-buyer"] as Pace[] : []),
  ...(pay === "lc" ? ["waived", "not-waived", "amended", "credit-cancelled", "credit-kept", "credit-declined", "amendment-declined", "amendment-rejected"] as Pace[] : []), ...(pay === "dp" ? ["unpaid-again", "bank-declines"] as Pace[] : []), ...(pay === "da" ? ["dishonoured", "bank-declines", "maturity-differs"] as Pace[] : []),
  // (a collection unpaid, or its draft not accepted: the seller has the bank hold the documents, gives no instruction in
  // the 60 days, or has them released to another buyer; a credit's documents refused, returned to the seller (the
  // invoice named, corrected while they come back, or nothing named) or acted on as its instructions with the
  // presentation said)
  ...(pay === "dp" || pay === "da" ? ["unpaid-held", "unpaid-lapsed", "unpaid-delivered"] as Pace[] : []), ...(pay === "lc" ? ["refused-returning", "returning-named", "refused-instructions"] as Pace[] : []),
  // (the banks' acts after a refusal in the other orders the rules allow: a credit's refused documents where the
  // applicant waives and the bank still returns them, or it doesn't waive and the bank returns them, honoured on a
  // waiver the applicant gave the bank itself, a corrected presentation refused again, or waived while held for the
  // presenter's instructions; a collection unpaid where the seller has the documents returned, the draft protested, released to
  // another party free of payment, held then returned, presented again on new terms and unpaid again, or an accepted
  // draft unpaid at maturity held until the importer pays it)
  ...(pay === "lc" ? ["waiver-declined", "not-waived-returned", "instructions-honoured", "refused-twice", "waived-holding", "named-bill"] as Pace[] : []),
  ...(pay === "dp" || pay === "da" ? ["unpaid-returned", "unpaid-delivered-free", "held-returned"] as Pace[] : []), ...(pay === "dp" ? ["unpaid-again-refused"] as Pace[] : []), ...(pay === "da" ? ["unpaid-protested", "dishonoured-held"] as Pace[] : [])] as Pace[]);
const buyerBooks = (c: Combo) => BUYER_BOOKS.includes(c.term);
/** what can be opened at all, and what each turn needs to happen: each rule read once what it reads is chosen */
const VALID: [string[], (c: Combo) => boolean][] = [
  [["term", "carriage"], (c) => !SEA_ONLY.includes(c.term) || c.carriage.startsWith("sea")],
  // (by sea, a port, or a station inland the goods go on to by rail from the port: catalog.ts postBy)
  [["post", "carriage"], (c) => postBy(c.post, CARRIAGE[c.carriage].mode!)],
  // by road from China at Pogranichny or Kani-Kurgan; from Türkiye and Iran through Verkhny Lars; nothing by road from
  // Jebel Ali (its goods come by sea or air)
  [["post", "seller", "carriage"], (c) => c.carriage !== "land" || (c.seller === "ningbo" ? c.post === "pogranichny" || c.post === "kani_kurgan" : c.seller !== "jebel" && c.post === "verkhny_lars")],
  // by rail from China at Zabaikalsk or Pogranichny, or to Moscow's stations through Kazakhstan; from Türkiye and Iran
  // to Moscow's stations; nothing by rail from Jebel Ali
  [["post", "seller", "carriage"], (c) => c.carriage !== "rail" || (c.seller === "ningbo" ? ["zabaikalsk", "grodekovo", "moscow_rail"].includes(c.post) : c.seller !== "jebel" && c.post === "moscow_rail")],
  // stated after opening by the party contracting the carriage: rice in bulk by sea, or from China under one multimodal bill
  [["pace", "carriage", "goods", "seller"], (c) => c.pace !== "carriage-stated" || (c.carriage === "sea-paper" && c.goods === "rice") || (c.carriage === "land" && c.seller === "ningbo")],
  // moved from sea to air by the importer, under terms for any mode, the clearance not left to the line
  [["pace", "carriage", "term", "broker"], (c) => c.pace !== "mode-moved" || (c.carriage.startsWith("sea") && !SEA_ONLY.includes(c.term) && c.broker !== "line-names")],
  [["pace", "carriage"], (c) => (c.pace !== "telex-agreed" && c.pace !== "telex-released") || c.carriage === "sea-paper"],
  [["pace", "supplier"], (c) => c.pace !== "draws-later" || c.supplier === "account"],
  // (a brokerage running its client's file alone: on any payment, recording the client's word to its bank and the bank's
  // acts under its reference (the owner, 18 December); title by an eBL passes only between companies Sila has verified,
  // as the opening holds (policy.ts opensOn, docs/build/CONSOLIDATION.md step 8))
  [["carriage", "broker"], (c) => c.broker !== "alone" || c.carriage !== "sea-ebl"],
  [["pace", "broker"], (c) => c.broker !== "alone" || !c.pace.includes("ebl")],
  [["pace", "broker"], (c) => c.pace !== "arranges-later" || c.broker === "later"],
  [["pace", "broker"], (c) => !["broker-after-docs", "broker-at-arrival", "broker-after-release"].includes(c.pace) || c.broker === "later"],
  [["pace", "carriage", "seller"], (c) => c.pace !== "multimodal" || (c.carriage === "land" && c.seller === "ningbo")],
  [["seller", "supplier"], (c) => c.seller !== "tabriz" || c.supplier === "new"],
  // the line is named by the supplier that books, by sea; a forwarder booked with is named later only by the importer
  // that books; an eBL is issued in Sila by a line or a forwarder, never by the party itself
  [["books", "term", "carriage"], (c) => c.books !== "line" || (!BUYER_BOOKS.includes(c.term) && c.carriage.startsWith("sea"))],
  [["books", "term"], (c) => c.books !== "later" || BUYER_BOOKS.includes(c.term)],
  [["books", "carriage"], (c) => c.books !== "self" || c.carriage !== "sea-ebl"],
  // a further shipment under the credit on the importer's earlier file to the same supplier: under a credit, opened by
  // the importer itself, to a supplier on Sila that drew on it
  [["pace", "pay"], (c) => c.pace !== "drawn-under-credit" || c.pay === "lc"],
  [["pace", "supplier"], (c) => c.pace !== "drawn-under-credit" || c.supplier === "account"],
  // bulk on a chartered vessel: rice, by sea on a charter party bill of lading (on paper)
  [["pace", "carriage"], (c) => c.pace !== "bulk" || c.carriage === "sea-paper"],
  // the supplier on Sila hands its request to its forwarder at origin
  [["pace", "supplier"], (c) => (c.pace !== "seller-forwarder" && c.pace !== "hands-some") || c.supplier === "account"],
  // the importer's forwarder, which books the carriage, hands its documents to its agent at origin
  [["pace", "term", "books"], (c) => (c.pace !== "forwarder-hands" && c.pace !== "shared-container") || (BUYER_BOOKS.includes(c.term) && c.books === "forwarder")],
  // (an eBL is issued in Sila by its carrier's side only: the forwarder hands a bill on paper, a waybill or an air waybill)
  [["pace", "carriage"], (c) => c.pace !== "forwarder-hands" || c.carriage !== "sea-ebl"],
  [["pace", "carriage"], (c) => c.pace !== "shared-container" || c.carriage.startsWith("sea")],
  [["pace", "carriage"], (c) => c.pace !== "opened-arrived" || c.carriage !== "land"],
  [["pace", "goods"], (c) => c.pace !== "shared-container" || c.goods !== "rice"],
  [["pace", "goods"], (c) => c.pace !== "bulk" || c.goods === "rice"],
  // one item in parts in several consignments: the routers, whose chapter customs gives the decision on (289-ФЗ ст. 392 ч. 3)
  [["pace", "goods"], (c) => c.pace !== "parts-several" || c.goods === "routers"],
  // (Minpromtorg's VAT exemption is on equipment, chapters 84 to 90: the routers)
  [["pace", "goods"], (c) => c.pace !== "industry-exemption" || c.goods === "routers"],
  // the clearance is left to the shipping line's agent by sea, and to the supplier under D terms
  [["broker", "carriage"], (c) => c.broker !== "line-names" || c.carriage.startsWith("sea")],
  [["broker", "term"], (c) => c.broker !== "supplier-names" || c.term.startsWith("D")],
  [["pay", "pace"], (c) => pacesOf(c.pay).includes(c.pace as Pace)],
  [["pace", "term", "books"], (c) => c.pace !== "forwarder-declines" || (BUYER_BOOKS.includes(c.term) && (c.books === "forwarder" || c.books === "later"))],
  [["pace", "broker"], (c) => c.pace !== "broker-declines" || ["api", "signed", "later"].includes(c.broker)],
  [["pace", "share"], (c) => c.pace !== "customs-asks" || c.share === "yes"],
  [["pace", "carriage"], (c) => (c.pace !== "telex" || c.carriage === "sea-paper") && (c.pace !== "straight" || c.carriage === "sea-ebl")],
  // a line declines only where the supplier named one; an agent at arrival only by sea or air; an appointment only a
  // brokerage new to the importer answers
  [["pace", "books"], (c) => c.pace !== "line-declines" || c.books === "line"],
  // (an agent apart from the importer's forwarder, which issues the delivery order on its own transport document)
  [["pace", "carriage", "books"], (c) => c.pace !== "agent-declines" || (c.carriage.startsWith("sea") && (c.books === "self" || c.books === "line"))],
  [["pace", "broker"], (c) => c.pace !== "appointment-declined" || ["invited", "in-file", "waits"].includes(c.broker)],
  // customs and the agencies ask only of a file shared with customs
  [["pace", "share"], (c) => !["customs-asks-docs", "answered-in-words", "question-follow-up", "agency-asks-docs", "agency-undertaking", "agency-retest", "agency-refuses", "agency-other-path", "measure-test", "measure-ban"].includes(c.pace) || c.share === "yes"],
  // Rospotrebnadzor's measures on the food among mixed goods; a post's head at the post (Verkhny Lars has none named)
  [["pace", "goods"], (c) => !["measure-test", "measure-ban"].includes(c.pace) || c.goods === "mixed"],
  // a file reaches customs only shared with it; an eBL only by sea; a bill's form is changed only by sea, before it is
  // issued (an eBL drafted in Sila switches as its own path walks); the Incoterms rule changed while nobody but the
  // parties themselves books (no forwarder or line named for it)
  [["pace", "share"], (c) => c.pace !== "cancel-shared" || c.share === "yes"],
  [["pace", "carriage"], (c) => c.pace !== "cancel-ebl" || c.carriage === "sea-ebl"],
  [["pace", "carriage"], (c) => c.pace !== "corrects-bill" || c.carriage === "sea-paper" || c.carriage === "sea-swb"],
  [["pace", "books"], (c) => c.pace !== "corrects-terms" || c.books === "self"],
  // (by land the file is declared before the goods arrive; under D/A the bank's part runs to maturity, past the
  // declaration, so the file isn't cancelled from under it; a sailing moved once it is known)
  [["pace", "carriage"], (c) => c.pace !== "cancel-arrived" || c.carriage !== "land"],
  [["pace", "pay"], (c) => !["cancel-arrived", "cancel-drafted", "cancel-ebl"].includes(c.pace) || c.pay !== "da"],
  [["pace", "dates"], (c) => c.pace !== "dates-moved" || c.dates === "known"],
  // the eBL's turns by sea with an eBL; one issued by the carrier itself, from its own system or another platform, to a
  // supplier on Sila that books with the line
  [["pace", "carriage"], (c) => !c.pace.startsWith("ebl-") || c.carriage === "sea-ebl"],
  [["pace", "books"], (c) => !["ebl-from-platform", "ebl-attached", "ebl-from-carrier", "ebl-carrier-paper"].includes(c.pace) || c.books === "line"],
  [["pace", "supplier"], (c) => !["ebl-from-platform", "ebl-attached", "ebl-from-carrier", "ebl-carrier-paper", "account-changed"].includes(c.pace) || c.supplier === "account"],
  // the brokerage on the file from the start, with the appointment the importer signed (and its colleagues, to make
  // admin or record a licence for); a file shared with customs for the consent withdrawn; a forwarder on the file to
  // remove; the supplier's account kept on Sila (a supplier abroad, verified)
  [["pace", "broker"], (c) => !["broker-ended", "broker-ended-prepared", "broker-quits", "sharing-off", "licence-lapsed"].includes(c.pace) || c.broker === "api" || c.broker === "signed"],
  [["pace", "share"], (c) => c.pace !== "sharing-off" || c.share === "yes"],
  [["pace", "books"], (c) => c.pace !== "forwarder-removed" || c.books === "forwarder"],
  [["pace", "seller"], (c) => c.pace !== "account-changed" || c.seller === "ningbo"],
  // a paper bill corrected once its originals reached the importer by courier (outside the banks): the full set goes back
  [["pace", "carriage", "pay"], (c) => c.pace !== "paper-amended" || (c.carriage === "sea-paper" && (c.pay === "open" || c.pay === "advance" || c.pay === "ncv"))],
  // a file not sent to customs at opening, to send later; one sent, to withdraw; documents sent by hand to switch to
  // automatic, and the other way; a supplier new to Sila verifying itself for an eBL; the bank's people on its account
  // (each rule reads only the choices it needs, so a pair that can't be opened is refused as soon as the two are chosen)
  [["pace", "share"], (c) => c.pace !== "shared-later" || c.share === "no"],
  [["pace", "share"], (c) => !["withdrawn", "resent"].includes(c.pace) || c.share === "yes"],
  [["pace", "broker"], (c) => !["withdrawn", "resent"].includes(c.pace) || ["api", "invited"].includes(c.broker)],
  // (the consent given at opening, to send the file as the broker accepts: withdrawn before it does)
  // (the appointment of the broker a file waits for, ended before the broker answers)
  // (the importer's other broker, already appointed, isn't the one it finds again by e-mail)
  [["pace", "broker"], (c) => c.pace !== "corrects-broker" || c.broker !== "known-in-file"],
  // (the seller's insurance certificate issued after loading, under a credit: where the seller insures)
  [["pace", "term"], (c) => c.pace !== "insurance-late" || c.term === "CIF" || c.term === "CIP"],
  [["pace", "broker"], (c) => c.pace !== "unappointed-waiting" || ["api", "invited", "in-file", "known-in-file", "waits"].includes(c.broker)],
  [["pace", "share"], (c) => c.pace !== "unshared-early" || c.share === "yes"],
  [["pace", "broker"], (c) => c.pace !== "unshared-early" || ["api", "invited", "in-file", "known-in-file", "waits"].includes(c.broker)],
  [["pace", "release"], (c) => c.pace !== "auto-later" || c.release === "hand"],
  [["pace", "release"], (c) => c.pace !== "auto-off" || c.release === "auto"],
  [["pace", "supplier"], (c) => c.pace !== "verification-refused" || c.supplier === "new"],
  [["pace", "carriage"], (c) => c.pace !== "verification-refused" || c.carriage === "sea-ebl"],
  [["pace", "bank"], (c) => c.pace !== "bank-staff" || c.bank === "account"],
  // the goods' lines reclassified (each to a line its heading has), a brokerage removed from the file it has from the
  // start, a line the supplier named, an agent apart from the importer's forwarder, the importer before a bank holds
  // anything of its file
  [["pace", "goods"], (c) => c.pace !== "corrects-codes" || Object.keys(GOODS).filter((g) => GOODS[g].some((x) => !!RECLASS[x])).includes(c.goods)],
  // (the supplier's invoice classifies the goods under another subheading of their heading, the goods' name the same)
  [["pace", "goods"], (c) => c.pace !== "code-differs" || Object.keys(GOODS).filter((g) => GOODS[g].some((x) => !!SIBLING[x])).includes(c.goods)],
  [["pace", "broker"], (c) => c.pace !== "broker-removed" || c.broker === "api" || c.broker === "signed"],
  [["pace", "books"], (c) => c.pace !== "line-removed" || c.books === "line"],
  [["pace", "carriage", "books"], (c) => c.pace !== "agent-removed" || (c.carriage.startsWith("sea") && (c.books === "self" || c.books === "line"))],
  // (an eBL reaches the bank on the register, the set received with it: no originals on paper to find one missing from)
  [["pace", "carriage"], (c) => c.pace !== "originals-short" || c.carriage !== "sea-ebl"],
  // (a shipping guarantee stands in for an original bill of lading on paper, through the banks)
  [["pace", "carriage"], (c) => c.pace !== "shipping-guarantee" || c.carriage === "sea-paper"],
  // (an eBL is issued before the declaration is drafted, and while it is live it is title to the goods: the file can't be
  // cancelled then, which cancel-ebl walks; cancel-drafted is a file on another transport document)
  [["pace", "carriage"], (c) => c.pace !== "cancel-drafted" || c.carriage !== "sea-ebl"],
  // the banks' choices on files paid through them; a credit's own terms under a credit (eUCP with the eBL), a
  // collection's under a collection
  [["bank", "pay"], (c) => c.bank === "account" || ["lc", "dp", "da"].includes(c.pay)],
  [["sellerBank", "pay"], (c) => c.sellerBank === "none" || ["lc", "dp", "da"].includes(c.pay)],
  [["credit", "pay"], (c) => c.credit === "plain" || c.pay === "lc"],
  [["credit", "carriage"], (c) => c.credit !== "eucp" || c.carriage === "sea-ebl"],
  [["collect", "pay"], (c) => c.collect === "plain" || c.pay === "dp" || c.pay === "da"],
  // an agent at arrival by sea or air; a line by e-mail only for a bill the line issues outside Sila
  [["agent", "carriage"], (c) => c.agent === "sila" || c.carriage.startsWith("sea") || c.carriage === "air"],
  [["line", "books", "carriage"], (c) => c.line === "sila" || (c.books === "line" && (c.carriage === "sea-paper" || c.carriage === "sea-swb"))],
];
const validCombo: Valid = (c: Combo) => VALID.every(([ks, f]) => ks.some((k) => c[k] === undefined) || f(c));
// (the pace is chosen last and read by most rules: the search looks ahead to it, with the choices its rules read)
validCombo.ahead = { pace: [...new Set(VALID.filter(([ks]) => ks.includes("pace")).flatMap(([ks]) => ks))].filter((k) => k !== "pace") };
/** What a generated combination opens the file with, and how. */
function openingOf(c: Combo): [Partial<NewShipment>, Setup] {
  const x = SELLERS[c.seller], place = buyerBooks(c) ? x.city : POSTS[c.post].name.en.replace(/ (Port|border)$/, "").replace("Sheremetyevo Airport", "Russia");
  const named = buyerBooks(c) ? x.locode : POSTS[c.post].locode;
  const full = c.details === "full" ? { locode: x.locode, ...(named ? { termsCode: named } : {}), value: 1000, transportRef: "BK-778120" } : {};
  return [{ ...PAYS[c.pay as Pay], ...CARRIAGE[c.carriage], post: c.post, exporter: x.exporter, country: x.country, from: x.from, incoterm: `${c.term} ${place}`, codes: GOODS[c.goods], ...full },
    { books: c.books as Books, broker: c.broker as BrokerWay, supplier: c.supplier as Setup["supplier"], release: c.release as Setup["release"], share: c.share === "yes", dates: c.dates === "known", agencies: c.agencies as Setup["agencies"],
      bank: c.bank as Setup["bank"], sellerBank: c.sellerBank === "named", credit: c.credit as CreditTerms, collect: c.collect as Setup["collect"], agent: c.agent as Setup["agent"], line: c.line as Setup["line"],
      optional: c.optional as Setup["optional"], details: c.details === "full" }];
}
// the picked walks, as combinations: what they meet counts toward the pairs
const PICKED: Record<Form, Omit<Combo, "pay" | "pace">> = {
  paper: { term: "CIF", carriage: "sea-paper", post: "spb", goods: "lamps", seller: "ningbo", books: "self" }, swb: { term: "FOB", carriage: "sea-swb", post: "spb", goods: "rice", seller: "ningbo", books: "forwarder" },
  ebl: { term: "CIF", carriage: "sea-ebl", post: "spb", goods: "lamps", seller: "ningbo", books: "line" }, eblfob: { term: "FOB", carriage: "sea-ebl", post: "spb", goods: "rice", seller: "ningbo", books: "forwarder" },
  air: { term: "CIP", carriage: "air", post: "airport", goods: "routers", seller: "ningbo", books: "self" }, land: { term: "DAP", carriage: "land", post: "verkhny_lars", goods: "biscuits", seller: "toros", books: "self" },
  rail: { term: "CPT", carriage: "rail", post: "zabaikalsk", goods: "lamps", seller: "ningbo", books: "self" },
};
const PLAIN = { broker: "api", supplier: "account", release: "auto", share: "yes", dates: "known", agencies: "seed", bank: "account", sellerBank: "none", credit: "plain", collect: "plain", agent: "sila", line: "sila", optional: "none", details: "plain" };
const picked = (Object.keys(PAYS) as Pay[]).flatMap((pay) => (Object.keys(FORMS) as Form[]).flatMap((form) => timingsOf(pay).map((pace) => ({ pay, pace, ...PICKED[form], ...PLAIN }) as Combo)));
// which walks this file runs: the files beside it set it before loading this one, so the walks share the machine's cores
// (journeys-pairs-<k>.test.ts each a share of the generated combinations, journeys-paths.test.ts the paths that go wrong);
// left unset, the picked walks. SILA_FOCUS='[{"pay":"dp","pace":"unpaid-lapsed"}]' runs only the walks it names, each
// completed as the turns' are, whichever of the files is run
const FOCUS = process.env.SILA_FOCUS;
const PART = FOCUS ? "focus" : (globalThis as { journeys?: string }).journeys ?? "picked";
const [SHARE, SHARES] = PART.includes(":") ? PART.split(":")[1].split("/").map(Number) : [0, 0];
// (each file generates only the walks it runs: the generation is costly, and every file loads this one)
const running = PART.split(":")[0];
const SAMPLE = process.env.SILA_WALKS === "quick" && !process.env.TEXT_OUT && !process.env.BANK_OUT && !process.env.NOTICES_OUT;
// (before a commit the sample of the pairs, and of the regulated goods, is walked in their first file alone: the
// others would generate the same whole list only to take a share of a fifth of it)
const sampleElsewhere = SAMPLE && SHARE > 1;
const PAIRS = running === "pairs" && !sampleElsewhere ? pairwise(DIMS, validCombo, picked) : [];
// the turns' own walks: each turn under every payment and carriage it can be taken with (pairwise among the three), the
// rest of the opening completed in the order the trade most often has it (CIF or FOB, lamps, the supplier on Sila, ...).
// The opening's other choices meet each other pair by pair in the pairs' walks; a turn met with each of them too took
// a thousand walks more for defects no pair missed (the owner, 11 November: a few walks per configuration)
const TURN_DIMS = { pace: MORE_TURNS, pay: DIMS.pay, carriage: DIMS.carriage };
const USUAL = { ...DIMS, term: ["CIF", "FOB", "CIP", "FCA", "DAP", "CFR", "CPT", "EXW", "FAS", "DPU", "DDP"] };
// (a pair counts only where the whole opening can be completed around it: the rules on the choices left out hold too;
// an opening already found that has the choices answers at once, the latest first, as the generation asks choice by choice)
const openings: Combo[] = [], dead = new Set<string>();
const turnValid = (c: Combo) => {
  if (!validCombo(c)) return false;
  const has = Object.entries(c);
  for (let i = openings.length - 1; i >= 0; i--) if (has.every(([k, v]) => openings[i][k] === v)) return true;
  const key = JSON.stringify(has.sort());
  if (dead.has(key)) return false;
  const w = complete(USUAL, validCombo, c);
  if (w) openings.push(w); else dead.add(key);
  return !!w;
};
// before a commit (scripts/test.mjs: SILA_WALKS=quick) the turns, the deals and the triples walk one of each (sampled,
// below): only that one is generated, not the whole list it is taken from (the proofs that the lists meet every pair,
// every deal and every turn run on the whole lists: at the release gate and in CI)
const TURN_PAIRS = running !== "turns" ? []
  : SAMPLE ? MORE_TURNS.map((pace) => complete(TURN_DIMS, turnValid, { pace })).filter((c): c is Combo => !!c).map((c) => complete(USUAL, validCombo, c)!)
  : pairwise(TURN_DIMS, turnValid).map((c) => complete(USUAL, validCombo, c)!);
// The deal: every payment with every Incoterms rule, every carriage and whoever books it, pair by pair, as far as they
// go together. The rest of each opening is completed as above.
const DEAL_DIMS = { pay: DIMS.pay, term: TERMS, carriage: DIMS.carriage, books: DIMS.books };
/** the first valid combination of `xs` for each value of `key`, in order, stopping once each value has one */
const firstEach = (xs: Combo[], key: (c: Combo) => string, valid: (c: Combo) => boolean, values: number) => {
  const seen = new Set<string>(), out: Combo[] = [];
  for (const c of xs) { if (seen.size === values) break; const k = key(c); if (!seen.has(k) && valid(c)) { seen.add(k); out.push(c); } }
  return out;
};
// (and one multimodal bill, by sea then road, under every Incoterms rule the road goes with: who books the carriage
// changes who issues it)
const MULTIMODAL = () => TERMS.filter((t) => !SEA_ONLY.includes(t)).map((term) => complete(USUAL, validCombo, { pay: "open", term, carriage: "land", seller: "ningbo", pace: "multimodal" })).filter((c): c is Combo => !!c);
// (every pair of them, as for the opening's other choices: walking every combination of the four, and every turn under
// every payment and carriage, took most of the release run for defects no pair missed; who books, insures and pays
// under each Incoterms rule is the core spec's table, core-spec.test.ts. The owner, 11 November: a few walks per
// configuration, the rules in tables)
const DEALS = running !== "deals" ? []
  : (SAMPLE ? firstEach(every(DEAL_DIMS).map((c) => ({ ...c, pace: "as-told" })), (c) => c.term, turnValid, TERMS.length) : pairwise(DEAL_DIMS, (c) => turnValid({ ...c, pace: "as-told" })).map((c) => ({ ...c, pace: "as-told" }))).map((c) => complete(USUAL, validCombo, c)!)
    .concat(SAMPLE ? [] : MULTIMODAL());
// Goods that bring in every requirement of the registry (regulation/requirements.ts), chosen over the tariff's marks,
// each walked pairwise with the carriage, the seller's origin, the payment, every agency on Sila or not, and an arrival
// before or after 1 January 2027; and files that mix regimes. Food of an origin the embargo names opens a file its
// origin check bars, line by line (law-bars.test.ts).
const REGULATED: Record<string, string[]> = {
  orangutans: ["0106110010"], "pesticide (Rotterdam)": ["3808590009"], methanol: ["2905110000"], "ivory handles": ["8211910001"], bees: ["0106410001"],
  tobacco: ["2401103500"], "radioactive compounds": ["2844430000"], fireworks: ["3604100000"], HBFC: ["3827120000"], "radio transmitters": ["8517711100"],
  "vehicle parts": ["8708922001"], drones: ["8806230001"], antiques: ["9706100000"], locusts: ["0106490001"], trout: ["0302111000"], "animal guts": ["0504000000"],
  "ground pepper": ["0904220000"], "frankincense seeds": ["1207992000"], turkey: ["1602311100"], caviar: ["1604310000"], oranges: ["2008301100"],
  "pet food": ["2309101100"], sulphur: ["2503001000"], peat: ["2703000000"], "cinema film": ["3706102000"], "printed cards": ["4901100000"], pearls: ["7101100000"],
  coins: ["7118100000"], fans: ["8414510000"], printers: ["8443312000"], buses: ["8702101110"], "armoured vehicles": ["8710000000"], "clinical waste": ["3825300000"],
  // several regimes on one file: a conformity product, chilled meat and toothpaste (Rospotrebnadzor's state registration);
  // a food, a chemical and a vehicle; a plant, an animal product and telecoms equipment
  "lamps, beef and toothpaste": ["9405420039", "0201300004", "3306100000"], "biscuits, methanol and buses": ["1905311100", "2905110000", "8702101110"],
  "tomatoes, guts and routers": ["0702000001", "0504000000", "8517620002"],
  // each desk's own goods, walked with every desk on Sila: the Ministry of Health's release to the warehouse and its
  // permission to circulate, EPA's release on the licence, Rosselkhoznadzor's veterinary quarantine
  medicines: ["3004100001"], "caustic soda": ["2815110000"], "live sheep": ["0104103000"],
  // a medical device: its registration certificate (Росздравнадзор)
  syringes: ["9018311009"],
  // wine: the importer's licence and the federal special marks (Росалкогольтабакконтроль, 171-ФЗ ст. 12, 18)
  wine: ["2204210600"],
};
// goods each free trade agreement's partner sells at a rate its decision sets at nothing: degras of Vietnam and Serbia,
// fluorspar of Mongolia, molasses of the UAE (ru-tariff.json "fta")
// (and the CIS free trade area's, degras of Uzbekistan; and Russia's own agreements', degras of Azerbaijan, Georgia and
// Turkmenistan, QA4, Abkhazia and South Ossetia, RC-13)
const FTA_WALKS: [string, string][] = [["VN", "1522001000"], ["RS", "1522001000"], ["MN", "2529210001"], ["AE", "1703900000"], ["UZ", "1522001000"],
  ["AZ", "1522001000"], ["GE", "1522001000"], ["TM", "1522001000"], ["AB", "1522001000"], ["OS", "1522001000"]];
const REG_DIMS = { goods: Object.keys(REGULATED), carriage: Object.keys(CARRIAGE), seller: Object.keys(SELLERS), pay: Object.keys(PAYS), agencies: ["seed", "all"], arrival: ["2026", "2027"] };
// (a credit is issued for a shipment in this walk's months: a 2027 arrival is walked on the other payments)
// (the post is the one regPost gives, so the rules that read it hold here too: nothing by road or rail from Jebel Ali, the
// release run's "methanol, lc, land, from jebel" opened at Verkhny Lars and was refused, 8 December)
const regValid = (c: Combo) => { const cc: Combo = { ...c, post: c.post ?? regPost(c) };
  return VALID.slice(0, 4).every(([ks, f]) => ks.some((k) => cc[k] === undefined) || f(cc)) && !(c.arrival === "2027" && c.pay === "lc"); };
/** the post a regulated walk's goods come in at: by its carriage, and by road from Iraq through Verkhny Lars */
function regPost(c: Combo) { const m = c.carriage ? CARRIAGE[c.carriage].mode : undefined; return !m ? undefined : m === "sea" ? "spb" : m === "air" ? "airport" : m === "rail" ? (c.seller === "ningbo" ? "zabaikalsk" : c.seller ? "moscow_rail" : undefined) : c.seller === "ningbo" ? "pogranichny" : c.seller ? "verkhny_lars" : undefined; }
const REG_PAIRS = running === "regulated" && !sampleElsewhere ? pairwise(REG_DIMS, regValid) : [];
/** a regulated walk's opening: CIF by sea, CIP by air, DAP by road, the goods as they are named */
function regOpening(c: Combo): [Partial<NewShipment>, Setup] {
  const x = SELLERS[c.seller], post = regPost(c)!, mode = CARRIAGE[c.carriage].mode, term = mode === "sea" ? "CIF" : mode === "air" ? "CIP" : mode === "rail" ? "CPT" : "DAP";
  const place = POSTS[post].name.en.replace(/ (Port|border)$/, "").replace("Sheremetyevo Airport", "Russia");
  const dates = c.arrival === "2027" ? { etd: "2027-01-05T09:00:00.000Z", eta: "2027-01-25T09:00:00.000Z" } : {};
  return [{ ...PAYS[c.pay as Pay], ...CARRIAGE[c.carriage], post, exporter: x.exporter, country: x.country, from: x.from, incoterm: `${term} ${place}`, codes: REGULATED[c.goods], ...dates },
    { ...SETUP, agencies: c.agencies as Setup["agencies"] }];
}
/** what a combination's file reads in the registry's triggers: its goods lines, carriage, origin and arrival day */
// (a device is asked its registration once the declarant says the goods are one, RG-08: every walk says it)
const factsOfCombo = (c: Combo, codes: string[]) => ({ kw: tariffLines(codes.map((hs) => ({ hs })), codes.map((hs) => ({ hs, row: DEVICE_ROW, by: "", at: "" }))), facts: { mode: CARRIAGE[c.carriage].mode, origin: SELLERS[c.seller].country,
  originGroup: originGroup(SELLERS[c.seller].country), on: c.arrival === "2027" ? "2027-01-25" : "2026-10-31" } });
const on = (part: string) => (part === PART.split(":")[0] ? describe : describe.skip);
const DAY = 86_400_000, AT = Date.parse("2026-10-01T09:00:00.000Z"), ETD = AT + 10 * DAY, ETA = AT + 30 * DAY;
const iso = (t: number) => new Date(t).toISOString();
// (a day typed in a date field, as the field sends it: the start of that Moscow day, sailing.tsx onDay; manual run 2,
// 15 November: the walks gave the sailing a time of day and never met the form the screens keep it in)
const field = (t: number) => homeStart(homeDay(t));
const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
/** the same, as the Russian screens read it (the text audit's Russian: server/scripts/text-audit.mjs) */
const russian = { L: (b: { en: string; ru?: string }) => b.ru ?? b.en, lang: "ru" as const, tx: (en: string, ru?: string) => ru ?? en };
const TRANSPORT = ["BL", "SWB", "EBL", "AWB", "CMR", "HAWB", "HBL", "FBL", "CIM"];
// (the step that books the carriage: by rail the carriage is requested of the railway, not booked; audit Obs-7c)
const BOOK = /^(Book the carriage|Request the carriage from the railway)$/;
/** an order the file records someone went past on purpose, Sila's flag on it (the step of the file's `wentAhead`) */
const WENT: Record<string, string[]> = { "set:sent": ["bank:present"] };
const OUT = process.env.JOURNEY_OUT;
// TEXT_OUT=<dir>: every text each party is told, once per walk, in English and Russian with whom it is for (its step, its
// notices and e-mails, the file's checks, customs' signals), one JSON line each, for auditing what each reader is told:
// each text once, with the first walk that shows it, and every walk taken (without the screens' checks, unless full)
const TEXT = process.env.TEXT_OUT;
/** where each walk writes which checks on the documents failed or warned at some step (a line per walk), to see which
 * checks no walk raises */
const CHECKS_OUT = process.env.CHECKS_OUT;
const raised = () => {
  if (!CHECKS_OUT) return;
  // (and what still warns or fails at the end, in its words)
  const left = (file()?.checks ?? []).filter((c) => c.state === "warn" || c.state === "fail").map((c) => `${c.key}:${c.state}: ${c.detail.en}`);
  fs.appendFileSync(CHECKS_OUT, `${JSON.stringify({ walk: config, pace, failed: [...failed], warned: [...warned], left })}\n`);
};
let texts: string[] = [];
const textSeen = new Set<string>();
// BANK_OUT=<dir>: each walk's documents presented to the banks, with what each bank recorded on them in its order (and
// the applicant's waiver, the seller's instruction), one JSON line each, for telling which orders of the banks' acts the
// walks take: every walk taken, without the screens' checks unless full
const BANK_OUT = process.env.BANK_OUT;
// SAME_OUT=<dir>: what each party is told at every step, its companies' and people's names masked, one file per walk; run
// for the walks in the cast of Russia's practice (inCast) and the others, to lay the same scenario's words side by side
const SAME = process.env.SAME_OUT;
let same: string[] = [];
const sameLast = new Map<string, string>();
let masks = { n: -1, pairs: [] as [string, string][] };
/** a text with every company's and person's name put as whose it is ({gorizont}), the possessive and a name's own stop alike */
function mask(t: string): string {
  const n = Object.keys(st.orgs).length + Object.keys(st.people).length;
  if (masks.n !== n) {
    const pairs: [string, string][] = [];
    // (customs, the agencies and Sila keep their names whichever companies take part: "Customs broker" is a word, not a name)
    for (const o of Object.values(st.orgs).filter((x) => !["customs", "agency", "operator"].includes(x.kind))) for (const x of [o.short.en, o.name.en]) if (x && x.length > 2) pairs.push([x, `{${o.id}}`]);
    for (const p of Object.values(st.people)) for (const x of [p.name.en]) if (x && x.length > 2) pairs.push([x, `{${p.id}}`]);
    masks = { n, pairs: pairs.sort((a, b) => b[0].length - a[0].length) };
  }
  for (const [x, k] of masks.pairs) t = t.split(x).join(k);
  return t.replace(/\}'s?/g, "}'s").replace(/\}\./g, "}");
}
/**
 * The cast of Russia's practice: half the walks (by a fixed hash of the walk's name, in every lane) run with every seeded
 * company under another name, as its people type it in: a Russian company in Cyrillic with its legal form (ООО «…», АО,
 * ПАО, ИП and the owner's name), one with quotes inside its name («ТД „Граница“»), a foreign supplier in its own form
 * (Co., Ltd., GmbH, A.Ş., S.L., FZE, Pvt. Ltd.), and their people in their own script. The rules' words then carry
 * guillemets, Cyrillic and foreign letters through every sentence and check a walk reaches, as on a live sandbox
 * (docs/build/CONSOLIDATION.md, RC-E); a sentence that names a company by hand, or a check that reads a company's
 * quotes as its own, fails on the walk.
 */
const CAST: Record<string, [name: string, short: string]> = {
  gorizont: ["ООО «Восток-Импорт»", "Восток-Импорт"], dalprodukt: ["ИП Кравцов Андрей Петрович", "ИП Кравцов А. П."],
  yugstroy: ["АО «Стройресурс Юг»", "Стройресурс Юг"], kap: ["ООО «АвтоКомплект»", "АвтоКомплект"],
  severput: ["ООО «Транзит-Логистик»", "Транзит-Логистик"], gma: ["ООО «Балтийское морское агентство»", "Балтийское морское агентство"],
  tpartner: ["ООО «Брокер-Сервис»", "Брокер-Сервис"], deklarant: ["ООО «ТД „Граница“»", "ТД „Граница“"],
  yugbroker: ["АО «Южный таможенный брокер»", "Южный таможенный брокер"], severny: ["ПАО «Банк Уральский»", "Банк Уральский"],
  ningbo: ["Zhejiang Mingguang Electric Co., Ltd.", "Zhejiang Mingguang Electric"], mumbai: ["Kerala Pepper Traders Pvt. Ltd.", "Kerala Pepper Traders"],
  izmir: ["Ege Çelik Profil A.Ş.", "Ege Çelik Profil"], toros: ["Anadolu Gıda Ltd. Şti.", "Anadolu Gıda"],
  jebel: ["Gulf Bridge General Trading FZE", "Gulf Bridge General Trading"], hansa: ["Rheintal Getriebebau GmbH", "Rheintal Getriebebau"],
  siam: ["Chao Phraya Rubber Co., Ltd.", "Chao Phraya Rubber"], levante: ["Azulejos del Turia S.A.", "Azulejos del Turia"],
  pearl: ["Caspian Eurasia Shipping Ltd.", "Caspian Eurasia Shipping"],
};
/** a walk runs in the cast of Russia's practice: half of them, fixed by the walk's name */
const inCast = (name: string) => [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 2 === 1;
/** the seeded companies' names, and whose they are: a path's expectation is said in the names of whoever plays each part,
 * so the same scenario holds whichever companies take part (the cast of Russia's practice, inCast) */
const SEEDED = new Map<string, [string, "name" | "short"]>();
const recastIn = (x: string, esc = false) => [...SEEDED].sort((a, b) => b[0].length - a[0].length).reduce((acc, [seeded, [k, which]]) => {
  const now = st.orgs[k]?.[which].en ?? seeded;
  return acc.split(esc ? seeded.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : seeded).join(esc ? now.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : now);
}, x);
/** an expected sentence, in the current cast's names */
const as = (x: string) => recastIn(x);
/** an expected pattern, in the current cast's names */
const asRe = (re: RegExp) => new RegExp(recastIn(re.source, true), re.flags);
const RU_PEOPLE = ["Нина Белова", "Олег Тарасенко", "Дарья Юсупова", "Тимур Абдуллаев", "Галина Ершова", "Захар Лыков", "Маргарита Сёмина", "Фёдор Гущин",
  "Алия Хабибуллина", "Святослав Рябов", "Ольга Щербак", "Эдуард Цой", "Варвара Лосева", "Ильдар Шайхутдинов", "Жанна Мельник", "Пётр Ёлкин"];
const ABROAD_PEOPLE = ["Zhang Min", "Priya Nair", "Mehmet Öztürk", "Ayşe Doğan", "Omar Haddad", "Jürgen Weiß", "Somchai Prasert", "Núria Ferrer", "Chen Jing", "Ravi Menon"];
function recast(st: State) {
  for (const [k, [name, short]] of Object.entries(CAST)) { const o = st.orgs[k]; if (o) { SEEDED.set(o.name.en, [k, "name"]); SEEDED.set(o.short.en, [k, "short"]); o.short = { en: short }; o.name = { en: name }; } }
  let ru = 0, abroad = 0;
  for (const p of Object.values(st.people)) if (!p.unnamed && CAST[p.org]) {
    const home = st.orgs[p.org]?.country === "RU";
    p.name = { en: home ? RU_PEOPLE[ru++ % RU_PEOPLE.length] : ABROAD_PEOPLE[abroad++ % ABROAD_PEOPLE.length] };
  }
}
// JOURNEY_STATES=<dir>: the whole state at every step, one file each, for walking each party's screens through it
const STATES = process.env.JOURNEY_STATES;
// SILA_WALKS=quick (the quick lane before a commit, scripts/test.mjs): every walk and what must hold at its end, without
// the checks on every party's screen at every step; the release gate (scripts/check.sh --full) and CI run those too
const QUICK = process.env.SILA_WALKS === "quick";
// (the picked walks, run as this file stands, only walk: every party's screen at every step of each, and every act a
// screen offers, is checked in the outsiders' four files (journeys-outsiders-<k>.test.ts), each a share of the same
// walks, beside who may act; here, what they reach together, every order of the trade. The main file took 14 minutes,
// the release run's longest, walking every screen the four files walked again. SILA_PICKED_SCREENS=1 checks them here)
const SCREENS_ELSEWHERE = running === "picked" && !SHARES && !process.env.SILA_PICKED_SCREENS;
// (and what each party is told, for the text audit, is written where the screens are checked: the same walks, the same
// files, never written over here with nothing)
const TEXT_HERE = SCREENS_ELSEWHERE ? undefined : TEXT;
/**
 * the generated walks a run takes: all of them at the release gate (scripts/check.sh --full, CI); before a commit, to
 * keep that gate quick, a fixed fifth of them, or one walk for each value of `key` (each turn once). The pairs and the
 * requirements they meet are checked in full either way.
 */
const sampled = <T,>(xs: T[], key?: (x: T) => string) => (!QUICK || TEXT || BANK_OUT || process.env.NOTICES_OUT ? xs : key ? xs.filter((x, i) => xs.findIndex((y) => key(y) === key(x)) === i) : xs.filter((_, i) => i % 5 === 0));
let config = "";
// the order things happened in (workflow/trace.ts), checked against the trade's (workflow/flows.ts)
let trace: Trace = new Map();
// the orders some walk reached (what they order happened on a file they hold for): an order no walk reaches is dead
const exercised = new Set<string>();
// how the parties time what is theirs to time: as soon as they're told, or (a collection) the importer naming its bank, or
// the bank taking the collection on, only once the seller's documents are in, or (through the banks) the importer paying,
// accepting or settling only once the goods have arrived. And the turns a file takes when someone says no, each taken
// once where it falls, the walk then following what Sila tells each party: the importer sends the supplier's invoice
// back for correction; the broker asked declines the shipment and the importer asks another; customs asks a question
// before arrival; the bank refuses a credit's documents and the importer waives the discrepancies, or doesn't and the
// seller presents corrected ones; the importer doesn't pay a collection and the seller has it presented again for less;
// the importer doesn't pay an accepted draft at maturity and the seller has it protested; the bank named for a
// collection declines it and the importer names one again; the importer asks its bank to amend the credit, the bank
// amends it and the seller accepts the amendment; the supplier declines the order and the importer names another; the
// importer's forwarder declines the booking and the importer names another; the importer cancels the file once the
// supplier's first document is in (the order fell through); the carrier's side moves the arrival ten days later once the
// goods are loaded; the importer cancels a file whose credit is issued, its bank sends the cancellation and the seller
// agrees (the file closes) or keeps the credit (it stands, and the file runs on).
type Pace = "as-told" | "bank-late" | "takes-late" | "pays-late" | "returns-invoice" | "broker-declines" | "customs-asks" | "waived" | "not-waived" | "unpaid-again" | "dishonoured" | "bank-declines"
  | "amended" | "supplier-declines" | "forwarder-declines" | "cancelled" | "arrival-moves" | "credit-cancelled" | "credit-kept" | "telex" | "straight"
  | "line-declines" | "agent-declines" | "appointment-declined" | "credit-declined" | "amendment-declined" | "amendment-rejected"
  | "paper-amended" | "returns-every" | "broker-returns" | "customs-asks-docs" | "answered-in-words" | "question-follow-up" | "agency-asks-docs" | "bank-asks" | "reminders"
  | "agency-undertaking" | "agency-retest" | "agency-refuses" | "agency-other-path" | "measure-test" | "measure-ban" | "ban-lifted" | "ban-cancels" | "rule-added" | "rule-off"
  | "deleted" | "cancel-at-opening" | "cancel-shared" | "cancel-drafted" | "cancel-arrived" | "cancel-ebl" | "corrects-goods" | "corrects-payment" | "corrects-terms" | "corrects-bill"
  | "corrects-broker" | "dates-moved" | "messages"
  | "ebl-away-refused" | "ebl-away-back" | "ebl-from-platform" | "ebl-attached" | "ebl-from-carrier" | "ebl-carrier-paper"
  | "set-made" | "set-presented" | "presents-as-is" | "corrects-for-bank" | "presents-short" | "space-closed"
  | "after-filing" | "exemption" | "adds-document" | "codes-confirmed"
  | "broker-ended" | "broker-quits" | "sharing-off" | "supplier-suspended" | "broker-suspended" | "forwarder-removed" | "supplier-removed"
  | "person-leaves" | "licence-lapsed" | "details-changed" | "account-changed" | "files-cleared"
  | "shared-later" | "withdrawn" | "auto-later" | "auto-off" | "monitoring-cleared" | "monitoring-confirmed" | "verification-refused" | "bank-staff" | "tariff-changed"
  | "originals-short" | "corrects-codes" | "broker-removed" | "line-removed" | "agent-removed" | "importer-removed" | "release-adds-rule" | "tariff-adds" | "unshared-early" | "resent" | "prepares-early" | "transfer-currency" | "transfer-account" | "invoice-differs" | "unappointed-waiting" | "insurance-late" | "invoice-other-buyer"
  | "unpaid-held" | "unpaid-lapsed" | "unpaid-delivered" | "refused-returning" | "returning-named" | "refused-instructions" | "maturity-differs" | "flawed"
  | "waiver-declined" | "not-waived-returned" | "instructions-honoured" | "refused-twice" | "waived-holding"
  | "unpaid-returned" | "unpaid-protested" | "unpaid-delivered-free" | "held-returned" | "unpaid-again-refused" | "dishonoured-held" | "named-bill" | "two-invoices" | "shipping-guarantee" | "industry-exemption" | "duty-exempt" | "drawn-under-credit" | "bulk" | "multimodal" | "parts-several" | "seller-forwarder"
  | "carriage-stated" | "mode-moved" | "telex-agreed" | "telex-released" | "draws-later" | "corrects-origin" | "arranges-later" | "broker-after-docs" | "broker-at-arrival" | "broker-after-release" | "broker-ended-prepared" | "asks-extra"
  | "origin-uncertified" | "invoice-undetailed" | "asks-around"
  | "origin-differs" | "price-differs" | "code-differs" | "wrong-slot" | "returned-late"
  | "hands-some" | "forwarder-hands" | "shared-container" | "two-suppliers" | "trust-receipt" | "opened-arrived" | "opened-shipped" | "presents-late" | "says-paid";
/** the EAEU tariff changed by a walk, put back before the next */
let tariffMoved = false;
/** the importer a broker opens its file for, where it isn't Gorizont (a client the broker invited to Sila) */
let client: string | undefined;
/** the importer's earlier file under a credit, for a file drawn under it after opening */
let earlier: string | undefined;
/** the step up to which the file was of no commercial value, where the walk turned it into a sale: the supplier was asked
 * for its documents at once then, as no deal comes first, and the sale's order holds from the switch */
let ncvUntil: number | undefined;
let lineOrigin: string | undefined, pace: Pace = "as-told", turned = false, how: Setup = SETUP, supplier: string | undefined, declined = new Set<string>();
/** what the walk did once and doesn't again: documents sent back, reminders sent, a question replied to */
let once = new Set<string>();
/** the checks on the documents that failed at some step of the walk, and those that warned */
let failed = new Set<string>(), warned = new Set<string>();
/** the companies on the file before the step just taken (one it took off the file may hear so) */
let wasParties: string[] = [];
/** every company that has had a part in the file at any step: a text may name it */
let everParties = new Set<string>();
/** a document the walk's party added beyond the checklist, or an eBL it received to attach */
let extra = "";
/** a supplier new to Sila, in the seller's country, named by its e-mail */
const newSupplier = (country: string) => COMMANDS.inviteOrg(st, actor("gorizont"), country === "IR" ? "Tabriz Dried Fruit Co" : "Fresh Source Trading", country, country === "IR" ? "sales@tabriz-fruit.example" : "sales@fresh-source.example") as string;

let st: State, now = AT, n = 1, id = "", log: string[] = [], problems: string[] = [];
const file = () => st.shipments.find((x) => x.id === id)!;
// each party's view of the state, worked out once within a step of the walker until a command changes the state or the
// clock moves (the checks at every step ask for it many times over); a test's own edits to the state, outside a step,
// are always seen
let changes = 0, stepping = 0, viewsOf: { changes: number; now: number } = { changes: -1, now: -1 }, views = new Map<string, State>(), plans = new Map<string, Plan | undefined>(), pagesKept = new Map<string, unknown>();
// (SILA_RECORD=<dir>: each command's first use is recorded for the server to run again, test/record-setup.ts)
const COMMANDS = new Proxy(ACTS, { get: (t, k) => { const f = (t as Record<string | symbol, unknown>)[k]; return typeof f === "function" ? (...a: unknown[]) => { changes++; try { return (f as (...x: unknown[]) => unknown)(...a); } finally { changes++; } } : f; } });
// (a sender sends a document through its form, which the walk counts like every other command: form.ts)
const FORM = formOf(COMMANDS);
/** The place a step's link names (its "#anchor") on a page of the party's own: its file's page (a bare anchor, its request
 * link, its file's address), or a document set's page (`set`); nothing for a link elsewhere (the declaration sheet, a desk). */
function landsOn(href: string, file: string): { at: string; set?: string } | undefined {
  const m = /^([^#]*)#([a-z-]+)$/.exec(href);
  if (!m) return undefined;
  const path = m[1], at = m[2];
  if (!path) return { at };
  const set = /\/bank-set\/\?.*[?&]set=([^&]+)/.exec(path)?.[1];
  if (set) return { at, set };
  if (/^\/request\/\?t=[^&]+$/.test(path) || path === `/trade/shipment/?id=${file}` || path === `/broker/file/?id=${file}`) return { at };
  return undefined;
}
function fresh() { if (viewsOf.changes !== changes || viewsOf.now !== now) { views = new Map(); plans = new Map(); pagesKept = new Map(); viewsOf = { changes, now }; } }
/** A party's page at this step, built once for the page checks and the words read on it (as its view is) */
function pageOf<T>(key: string, make: () => T): T { if (!stepping) return make(); fresh(); if (!pagesKept.has(key)) pagesKept.set(key, make()); return pagesKept.get(key) as T; }
function cached<T>(f: () => T): T { if (!stepping) viewsOf = { changes: -1, now: -1 }; stepping++; try { return f(); } finally { stepping--; } }
const view = (org: string) => { if (!stepping) return viewFor(st, org); fresh(); let v = views.get(org); if (!v) { v = viewFor(st, org); views.set(org, v); } return v; };
/** when the goods arrive, as the file has it now (the carrier's side may move it) */
const arrival = () => Date.parse(file()?.eta ?? iso(ETA));
// (a company Sila removed has nobody left: its acts are refused as Sila refuses them)
const person = (org: string) => (Object.values(st.people).find((p) => p.org === org && !p.left) ?? Object.values(st.people).find((p) => p.org === org))?.id ?? "";
const actor = (org: string) => ({ org, person: person(org) });
/** the brokerage's authorised signatory, who approves its declarations */
const licensed = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left && !!p.licence)?.id ?? person(org) });
const nm = (org?: string) => (org ? st.orgs[org]?.short.en ?? org : "");
// (the sets presented to the importer's bank: one the seller made for its own bank outside Sila isn't among them)
const sets = () => (st.bankSets ?? []).filter((x) => x.shipment === id && !x.replacedBy && !!x.to);

function planOf(org: string, w: typeof words | typeof russian = words, at = now): Plan | undefined {
  if (!stepping) return planAt(org, w, at);
  fresh();
  const k = `${org}|${w.lang}|${at}`;
  if (!plans.has(k)) plans.set(k, planAt(org, w, at));
  return plans.get(k);
}
function planAt(org: string, w: typeof words | typeof russian, at: number): Plan | undefined {
  const v = view(org), s = v.shipments.find((x) => x.id === id), o = v.orgs[org];
  if (!s || !o) return undefined;
  // (at its seat, whoever is there to act: the brokerage's authorised signatory where it has one)
  const team = Object.values(v.people).filter((x) => x.org === org);
  const p = team.find((x) => !x.left && isLicensed(x)) ?? team.find((x) => !x.left) ?? team[0];
  if (!p) return undefined;
  const me = { ws: o.kind === "broker" ? "broker" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: isLicensed(p), st: v } as unknown as Parameters<typeof planFor>[1];
  try { return planFor(s, me, at, w as never); } catch (e) { problems.push(`${org}'s plan throws: ${(e as Error).message}`); return undefined; }
}
/** whom a party is to this file, as the audit of what it is told reads it */
const roleOf = (org: string): string => { const s = file(); return !s ? "?" : org === s.importer ? "importer" : org === s.broker || org === s.awaitingBroker ? "broker" : org === s.exporter ? "seller" : s.suppliers?.includes(org) ? "other supplier" : org === s.forwarder ? "forwarder" : s.handedTo?.some((h) => h.to === org) ? `${roleOf(s.handedTo.find((h) => h.to === org)!.from)}'s agent` : org === s.bank ? "importer's bank" : org === s.sellerBank ? "seller's bank" : org === s.agent ? "shipping agent" : org === s.line ? "line" : org === CUSTOMS ? "customs" : st.orgs[org]?.kind ?? org; };
const parties = () => { const s = file(); return [...new Set([s.importer, s.broker, s.awaitingBroker, s.exporter, ...(s.suppliers ?? []), s.forwarder, ...(s.handedTo ?? []).map((h) => h.to), s.bank, s.sellerBank, s.agent, s.line,
  // (and a company asked for a document, on the file by that alone)
  ...s.checklist.filter((i) => i.addedBy === "asked").map((i) => i.owner)].filter((x): x is string => !!x && !!st.orgs[x]
  // (a client off Sila whose broker runs the file sees nothing in Sila: no page, no step; view.ts importerSide)
  && !(x === s.importer && importerSide(st, s) !== s.importer)))]; };
/** the companies the walks name by their e-mail, not on Sila: the seller's bank, an agent at arrival, another agent the
 * importer asks for the delivery order, a line the supplier books with */
const SELLER_BANK = { name: "Bank of Ningbo Co., Ltd.", email: "tradefinance@bankofningbo.example" };
const LINK_AGENT = { name: "ООО «Балтийские судовые агентства»", email: "do@baltic-shipping-agencies.example", country: "RU" };
const ASKED_AGENT = { name: "ООО «Колос Шиппинг»", email: "do@kolos-shipping.example", country: "RU" };
const EMAIL_LINE = { name: "Arabian Sea Line L.L.C.", email: "docs@arabian-sea-line.example", country: "AE" };
/** a party on another eBL platform (DCSA PINT): the buyer's holding company, and the carrier that issues eBLs there */
const WAVE_PARTY = { name: "Gorizont Holding", platform: "WAVE", code: "GHH-01", codeList: "WAVE" };
/** a transport document's checksum, as the eBL exchange gives it (a SHA-256 of the document) */
const tdOf = (x: string) => createHash("sha256").update(x).digest("hex");
const fromWave = (holder: string, number: string, shipper: string, td: string, lines = 1, eta?: string) => ({ number, holder, platform: "WAVE", td, toOrder: true, issuedAt: iso(now), ...(eta ? { eta } : {}),
  carrier: { name: "Ocean Network Express", code: "ONEY" }, carrierParty: { name: "Ocean Network Express", platform: "WAVE", code: "ONEY", codeList: "SMDG" }, shipper,
  vessel: "ONE Harmony", voyage: "042W", containers: ["ONEU1234566"], packages: 10 * lines, grossKg: 110 * lines,
  history: [{ action: "ISSU", by: "Ocean Network Express", to: shipper, on: "WAVE", at: iso(ETD) }, { action: "TRNS", by: shipper, to: nm(holder), on: "WAVE", at: iso(ETD + DAY) }] });
/** a bank licensed in Russia the importer applies to by its e-mail, once the first declined its credit */
const SECOND_BANK = { name: "ПАО Сбербанк", email: "tf@sberbank.example", country: "RU" };
/** the line the supplier names: the walk's own, or (once one declined) the other */
const lineFor = () => ((how.line === "email") !== declined.has("line") ? EMAIL_LINE : "pearl");
/** the agent at arrival the transport document names */
// (a consolidator gives the delivery order for the goods it consolidated itself)
const agentNamed = () => (pace === "shared-container" && file()?.forwarder ? file().forwarder! : how.agent === "link" ? LINK_AGENT : "gma");
/** customs and the agencies with someone at their desks */
/** customs, as it reads a file shared with it: its view and the file in it (customs-card.ts), or nothing */
const customsSeen = () => { const s = file(), a = actor(CUSTOMS); if (!st.orgs[CUSTOMS] || !rules.customsSees(st, a, s)) return undefined; const v = view(CUSTOMS), seen = v.shipments.find((x) => x.id === s.id); return seen ? { v, seen, a } : undefined; };
const regulators = () => [CUSTOMS, ...Object.values(st.orgs).filter((o) => o.kind === "agency").map((o) => o.id)].filter((o) => !!st.orgs[o] && Object.values(st.people).some((p) => p.org === o && !p.left));
/** an agency's approval on the file (its food release, its conformity certificate) already issued: nothing left to plan */
const releasedBy = (s: ReturnType<typeof file>, org: string) => { const { approvals } = agencyItems(s, st.orgs[org]); return approvals.length > 0 && approvals.every((i) => !isOpen(i)); };
const act = (a?: Plan["primary"]) => (a ? `${a.label} [${a.kind}]` : "-");
const line = (p?: Plan) => (p ? `${p.tone}${p.offline ? " (outside Sila)" : ""} | ${p.title} | ${p.body} | ▶ ${act(p.primary)}${p.secondary ? ` · ${act(p.secondary)}` : ""}` : "(no step)");

let seenPlans: Record<string, string> = {}, seenNotices = 0, seenMails = 0, step = 0;

type Rule = (x: State, s: ReturnType<typeof file>, a: { org: string; person: string }) => boolean;
const R = rules as unknown as Record<string, (...x: unknown[]) => boolean>;
/** the rules a party's screen asks of the file, each as Sila asks it */
const FILE_RULES: [string, Rule][] = [
  ...["canMakeBankSet", "canNameBank", "canNameSellerBank", "canPresentNow", "canDeclineCredit", "canAnswerCollection", "canSetCollectionTerms",
    "canReleaseGoods", "canConfirmPayment", "canMarkPaid", "canCheckCredit", "canAmend", "canDelete", "canSendCreditCancel", "canAnswerCreditCancel"].map((k) => [k, (x, s, a) => R[k](x, s, a)] as [string, Rule]),
  ...["canRecordAfterFiling", "canRecordRelease", "canShare", "canSetDistribution", "canNameSupplier", "canPlanAgency"].map((k) => [k, (x, s, a) => R[k](x, a, s)] as [string, Rule]),
  ...["canAcceptOrder", "canDeclineOrder", "canDeclineRequest", "canAddDocument", "canDate", "canAskForOrder", "canNameForwarder"].map((k) => [k, (_x, s, a) => R[k](s, a)] as [string, Rule]),
  ["canRecordCreditCancel", (x, s, a) => R.canRecordCreditCancel(x, s, a, true)], ["canRecordCreditCancel standing", (x, s, a) => R.canRecordCreditCancel(x, s, a, false)],
];
/** the ones it asks of a document set, a document, an item on the checklist */
const SET_RULES = ["canSendSetOriginals", "canReceiveOriginals", "canSendAdvice", "canAnswerWaiver", "canAnswerPresentation", "canInstructCollection"];
const ITEM_RULES: [string, (x: State, s: ReturnType<typeof file>, a: { org: string; person: string }, it: ReturnType<typeof file>["checklist"][number]) => boolean][] = [
  ["canReturn", (x, s, a, it) => R.canReturn(x, a, s, it)], ["canPassOn", (_x, s, a, it) => R.canPassOn(s, a, it)],
  ["canRecordExemption", (x, s, a, it) => R.canRecordExemption(x, s, a, it)], ["canDeclineAmendment", (x, s, a, it) => R.canDeclineAmendment(x, s, a, it)],
  // (under a credit, the broker's request to the importer on a document presented to the bank, and the importer's answers)
  ["canAskImporter", (x, s, a, it) => R.canAskImporter(x, a, s, it)], ["canAnswerBrokerAsk", (x, s, a, it) => R.canAnswerBrokerAsk(x, a, s, it)],
  ["canAskSellerFor", (x, s, a, it) => R.canAskSellerFor(x, a, s, it)],
];
// an act a step that waits or is done never leads with
const ACTING = ["submit", "surrender", "details", "bank", "broker", "supplier", "release", "send", "passOn", "askSeller", "confirm"];
// what the walk's parties type in their own words (a reason, an instruction): shown as they wrote it, in any language
const TYPED = ["No capacity this month", "The notify party differs from the declaration", "Invoice description differs from the credit", "Presented later than 21 days after the date of shipment", "The price is above what we agreed", "Cash flow", "No relationship with the remitting bank",
  "The order fell through", "We can't make the goods by the date asked", "No space on the sailings in that window", "Agreed with the buyer", "Operations desk",
  "The goods are made; we ship as agreed", "The sale is off: the collection ended unpaid", "Goods of a barred origin", "We don't call at that port", "We don't act for that line",
  "The applicant's credit line is fully used", "The new date runs past the applicant's facility", "The marks and numbers differ from the packing list",
  "Show the discount line by line", "The contract of sale, for the price agreed", "The invoice in the file already shows the discount", "We need the corrected invoice itself",
  "Then what list price is the discount taken from?", "The list price is USD 12; the discount is 2 a piece for the volume", "The certificate of conformity for the model shipped",
  "Imports of these goods are suspended", "A document the credit calls for was not presented", "The supplier is on a sanctions list", "The registry extract doesn't name the signatory", "Another company of the same name", "The same company, listed by the Security Council", "A report names a company of this name", "A pre-shipment inspection is now asked for these goods", "Its commercial registration lapsed", "Registered twice by mistake",
  "Starting the trial again", "The invoice is in euros; the credit is in US dollars", "Two cartons more than declared", "Hold them: the buyer says it pays next week",
  "Its customs power of attorney was revoked", "Its commercial registration was cancelled", "The buyer won't pay after all", "Packing list does not show the credit number",
  "Applicant waived the discrepancies", "Bill of lading does not show the credit number", "eBL does not show the credit number", "Sea waybill does not show the credit number", "Show the credit number",
  "Legal representative"];
/**
 * Each party's screen at this step: its lead action fits its step (a step that waits or is done leads with nothing to
 * act on, and the two actions differ); what its own view of the file lets it do is what Sila lets it do, rule by rule.
 */
/**
 * What is wrong with the order of the importer's steps on the file (process.ts stepsOf): a step above one the trade runs
 * before it for this file's choices (workflow/flows.ts), or a finished step above one that finished before it where the
 * trade leaves the two in either order.
 */
function stepOrderProblems(s: Shipment): string[] {
  const steps = stepsOf(s, now, !creditPending(st, s), st.bankSets ?? [], st.docs).filter((x) => x.key !== "declaration");
  const next = stepsAfter(s, steps), pos = new Map(steps.map((x, i) => [x.key, i])), out: string[] = [];
  const reach = (a: string, b: string) => {
    const todo = [a], seen = new Set<string>();
    while (todo.length) { const k = todo.pop()!; if (k === b) return true; if (!seen.has(k)) { seen.add(k); todo.push(...(next.get(k as never) ?? [])); } }
    return false;
  };
  for (const [a, later] of next) for (const b of later) if (pos.get(a)! > pos.get(b)!) out.push(`the importer's steps put ${b} above ${a}, which the trade runs first on this file`);
  // a step under way is one someone on it has been asked to act on (or the importer's own): not before the deal, the
  // credit or the payment lets them
  const asked = new Set(st.requests.filter((r) => r.shipment === s.id).flatMap((r) => r.keys));
  // (the deal's steps: the arrival is under way with the goods, whatever is asked)
  for (const x of steps.filter((y) => y.state === "now" && y.items.length && ["proforma", "supplier", "shipping", "approvals"].includes(y.key)))
    if (!x.items.some((i) => isOpen(i) && (asked.has(i.key) || i.owner === s.importer || i.state === "needs_correction" || ["do", "fix"].includes(planOf(i.owner)?.tone ?? ""))))
      out.push(`the importer's steps show ${x.key} under way, but nobody on it has been asked yet`);
  const done = steps.filter((x) => x.state === "done" && x.when);
  for (let i = 0; i < done.length; i++) for (let j = i + 1; j < done.length; j++)
    if (Date.parse(done[i].when!) > Date.parse(done[j].when!) && !reach(done[i].key, done[j].key)) out.push(`the importer's steps list ${done[i].key} (finished ${done[i].when!.slice(0, 16)}) above ${done[j].key} (finished ${done[j].when!.slice(0, 16)})`);
  return out;
}

/**
 * What a step says is true on the day it is shown (the readiness sweep's scanner, made a check: findings 31 to 36 and
 * 52): nothing said to happen "when the goods arrive" once they are in, or "once the goods are loaded" a day after they
 * were, nor "before arrival" after it; "your broker" only to the importer, whose broker it is; and, after a refusal
 * under a credit, nothing held once waived or returned, nor found complying (43, 44).
 */
function staleWords(s: Shipment, org: string, text: string): string[] {
  const out: string[] = [], arrived = hasArrived(s, now);
  const kw = (t: number) => new Date(t + 3 * 3_600_000).toISOString().slice(0, 10);
  if (arrived && /(when|once) the goods arrive/.test(text)) out.push("speaks of the goods arriving after they arrived");
  if (s.etd && kw(now) > kw(Date.parse(s.etd)) && /(when|once) the goods are loaded/.test(text)) out.push("speaks of the goods being loaded a day after they were");
  // (a review done before arrival is a record, as is the day the file was sent to customs; a client's consent on its
  // appointment speaks of its files in general)
  if (arrived && /before (the goods )?arriv|before the truck reaches/i.test(text) && !/reviewed[^.]*before arrival|\b(their|its) files\b[^.]*before arrival|\bsent to customs \d+ days? before arrival/i.test(text)) out.push("speaks of before arrival after it");
  if (org !== s.importer && /your broker/.test(text)) out.push(`says "your broker" to a party whose broker it isn't`);
  // how long a bank takes to examine is its own to answer for under its credit: Sila prints no day of its own, only the
  // outer limit UCP 600 sets, five banking days after receipt, with its rule (the owner, 6 November; the founder's answer to QA CF-02)
  if (/\b(examines?|examined|Examine|Decide|decision,?) (them |the documents |presented [^,.]*)?by \d/.test(text) && !/UCP 600 Art\. 14\(b\)/.test(text)) out.push("prints a day for the bank to examine by");
  // a bank's refusal answered by the applicant's waiver, or the documents returned: they aren't held any more; and, taken
  // up on the waiver, they stay discrepant (UCP 600 Art. 16(b); findings 43, 44)
  const refused = (st.bankSets ?? []).filter((x) => x.shipment === s.id && !x.replacedBy && x.acts?.some((a) => a.kind === "discrepant"));
  if (refused.length && refused.every((x) => x.waiver?.waive || x.acts?.at(-1)?.kind === "returned") && /Holding the documents (until the applicant waives|pending further instructions)/.test(text)) out.push("repeats how the bank held the documents after the applicant waived, or once they were returned");
  if (refused.length && /accepted the documents as complying/.test(text)) out.push("says the bank found complying the documents it took up on a waiver");
  // where the original bills are and where the bank's shipping guarantee stands, against the one reading of them every
  // screen takes (bills.ts; the run of 5 November found them told seven ways, four wrong at some point: D185–D188)
  const at = originalsAt(st, s), stage = guaranteeStage(s);
  if (/original (bills of lading|documents) are still with/.test(text) && at !== "bank") out.push(`says the original bills are still with the bank, where they are ${at ?? "not on paper"}`);
  if (/original bills of lading haven't been sent/.test(text) && at !== "seller") out.push(`says the original bills haven't been sent, where they are ${at ?? "not on paper"}`);
  if (/original bills of lading are on their way/.test(text) && at !== "toBank" && at !== "toImporter") out.push(`says the original bills are on their way, where they are ${at ?? "not on paper"}`);
  if (stage && /If the goods arrive first/.test(text)) out.push("speaks of the goods arriving first, with the shipping guarantee on the file");
  if ((stage === "delivered" || stage === "handedIn") && /issues the delivery order against [^.]*shipping guarantee/.test(text)) out.push("says the delivery order is to be issued against the guarantee after it was");
  const handed = stage === "handedIn" || stage === "returned" || stage === "cancelled";
  if (handed && /(stands in for|stands until) an original bill/.test(text)) out.push("says the guarantee stands after an original was handed in");
  if (stage && !handed && /guarantee[^.]*(goes back to|went back to|gave [^.]* back|returned once)/.test(text)) out.push("says the guarantee went back before an original was handed in");
  if (handed && org === s.agent && /^Nothing needed from you/.test(text)) out.push("tells the agent nothing is needed, with the original in its hands against the bank's guarantee");
  // (the agent gives it back to the importer, which returns it to its bank: never the agent to the bank)
  if (handed && /(agent|it) returns [^.]*guarantee[^.]* to (you|the bank)|return the guarantee to the bank/.test(text)) out.push("says the agent returns the guarantee to the bank, where it gives it back to the importer");
  if (stage !== "cancelled" && /cancelled (its|your) shipping guarantee|You cancelled your shipping guarantee/.test(text)) out.push("says the guarantee was cancelled before the bank recorded it");
  // (an eBL switched to paper is no longer endorsed or transferred: its paper originals travel instead; D292, R22b)
  const switched = s.docs.some((id) => st.docs[id]?.ebl?.state === "paper");
  if (switched && /(endorsing|endorses|endorse|transfers?|transferring) the eBL to/.test(text)) out.push("speaks of passing the eBL on after it was switched to paper");
  // (a bank's one act releases the goods consigned to it with the documents: endorsing the eBL, or recording the release;
  // never a second act after it; D299, R22a)
  if (/, and release the goods consigned to you/.test(text)) out.push("asks the bank for the goods' release as an act apart from the one that releases them");
  // (under a credit the seller is paid on the bank's honour: the documents' release to the applicant is the bank's and the
  // applicant's, never the seller's last word on its payment; D300)
  // (the set's history may list the release; the seller's step never makes its payment follow it)
  if (s.payment === "lc" && org === s.exporter && /Documents released to the importer[^]*Payment comes to you/.test(text)) out.push("tells the seller under a credit its payment follows the documents' release to the importer");
  // (a credit's request is settled, as the importer's step and the set name it; D299)
  if (s.payment === "lc" && /marked your request as paid/.test(text)) out.push("calls a credit's request paid where the importer settled it");
  // (with an eBL, endorsing it is the bank's release: nothing tells of a release apart from it, nor names a paper bill
  // endorsed; D304)
  const eblLive = s.docs.some((id) => st.docs[id]?.ebl?.state === "active");
  if (eblLive && /gave its release|endorsed the bill of lading to/.test(text)) out.push("tells of the bank's release apart from endorsing the eBL");
  // (the goods released: nothing waits on their release; D189)
  if (isReleased(s) && /until the goods are released/.test(text)) out.push("speaks of the goods' release after it");
  // (the declaration filed: nothing is confirmed or added before it, and a finished file sends nothing on; S pass, 5 Nov)
  if ((isDeclared(s) || s.declaration.state === "approved") && /before declaring|If the goods are insured, add/.test(text)) out.push("speaks of what comes before the declaration after it was approved");
  if ((isDeclared(s) || s.cancelled) && /Not sent on yet/.test(text)) out.push(`says a document isn't sent on yet on a ${s.cancelled ? "cancelled" : "declared"} file`);
  // (documents returned under a collection with the draft protested: the seller and the importer are told so; D184)
  const back = (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === s.bank).flatMap((x) => x.acts ?? []).find((a) => a.kind === "returned");
  if (back?.protested && (org === s.exporter || org === s.importer) && /returned the documents[^.]*unpaid/.test(text) && !/protest/.test(text)) out.push("says the documents went back unpaid without the protest the bank recorded");
  return out;
}

/**
 * Offered but refused (the owner, 31 October, from hosted: "The change wasn't saved: It is already asked of them on this
 * file"): at a step, every option a party's screens offer it is taken, each on a copy of the state, and Sila taking it
 * is the test. A refusal is a screen offering what Sila won't do: a person presses and reads that it wasn't done. Run at
 * every step of the picked walks (every payment, form of transport document and timing), and of every walk with
 * SILA_OFFERED=all.
 */
const OFFERED = process.env.SILA_OFFERED === "all" || running === "picked";
/** what the screens offer and the commands they call, by the rules that show them (policy.ts) */
const NEW = (k: string) => ({ name: `Offered Test ${k}`, email: `offered-${k}@test.example`, country: k === "fwd" ? "RU" : "CN" });
function offeredTries(s: Shipment): [string, string, (c: State, a: { org: string; person: string }) => unknown][] {
  const out: [string, string, (c: State, a: { org: string; person: string }) => unknown][] = [];
  for (const org of parties()) {
    if (!st.orgs[org] || !Object.values(st.people).some((p) => p.org === org && !p.left)) continue;
    const a = actor(org);
    const add = (what: string, f: (c: State, a: { org: string; person: string }) => unknown) => out.push([org, what, f]);
    // "Request a document" (checklist.tsx RequestDocument): each company it lists, a document named by hand, and each one
    // of Sila's documents it offers for that company (askOffer: those not asked of it already)
    if (rules.canAskDocument(st, s, a)) for (const from of rules.askableOf(st, s, a)) {
      add(`"Request a document": a test report from ${nm(from)}`, (c, x) => ACTS.askDocument(c, x, id, "OTHER", from, "Test report"));
      for (const t of [...new Set([...s.checklist.filter((i) => i.owner === from && i.type !== "OTHER").map((i) => i.type), "COO", "INSCERT", "PL"] as DocType[])])
        if (!rules.askRefusal(st, s, a, t, from)) add(`"Request a document": the ${t} from ${nm(from)}`, (c, x) => ACTS.askDocument(c, x, id, t, from));
    }
    // and a company that isn't on the file, by its name and e-mail
    if (rules.canAskDocument(st, s, a) && !askedOnly(s, org)) add('"Request a document": a test report from another company by its e-mail', (c, x) => ACTS.askDocument(c, x, id, "OTHER", { name: "Offered Inspection Co", email: "tests@offered-inspection.example", country: "AE" }, "Test report"));
    // the order and a change to it, on the supplier's screen
    if (rules.canAcceptOrder(s, a)) add('"Accept the order"', (c, x) => ACTS.answerOrder(c, x, id, true));
    if (rules.canDeclineOrder(s, a)) add('"Decline it" (the order)', (c, x) => ACTS.answerOrder(c, x, id, false, "Offered test"));
    if (rules.canAnswerOrderChange(s, a)) { add('"Accept the change"', (c, x) => ACTS.answerOrderChange(c, x, id, true)); add('"Decline the change"', (c, x) => ACTS.answerOrderChange(c, x, id, false, "Offered test")); }
    if (rules.canWithdrawOrderChange(st, s, a)) add('"Withdraw the change"', (c, x) => ACTS.withdrawOrderChange(c, x, id));
    // a link's party turning down what it was asked
    if (rules.canDeclineRequest(s, a)) add('"Decline" (what it was asked)', (c, x) => ACTS.declineRequest(c, x, id, "Offered test"));
    // naming the agent at arrival, the forwarder, the company that sends a party's documents
    if (rules.canAskForOrder(s, a)) add('"Ask an agent for the delivery order"', (c, x) => ACTS.askForOrder(c, x, id, NEW("agent")));
    if (rules.canNameForwarder(s, a)) add('"Name the forwarder"', (c, x) => ACTS.nameForwarder(c, x, id, NEW("fwd")));
    if (rules.canHandOver(st, s, a) && !s.handedTo?.some((h) => h.from === org)) {
      add('"Hand them over" (a new company)', (c, x) => ACTS.handOver(c, x, id, NEW("hand")));
      for (const o of rules.handTargets(st, s, a)) add(`"Hand them over" to ${nm(o)}`, (c, x) => ACTS.handOver(c, x, id, o));
    }
    // the bank, the way documents go out, another invoice, a telex release, who sends a document
    // (from the banks licensed in Russia, as the picker lists them)
    if (rules.canNameBank(st, s, a) && !s.bank) add('"Name your bank"', (c, x) => ACTS.nameBank(c, x, id, { name: "АО «Альфа-Банк»", email: "tf@alfabank.ru", country: "RU" }));
    if (rules.canSetDistribution(st, a, s)) add(`"Send documents automatically" ${s.autoRelease ? "off" : "on"}`, (c, x) => ACTS.setDistribution(c, x, id, !s.autoRelease));
    if (rules.canAddInvoice(st, a, s)) add('"Add an invoice"', (c, x) => ACTS.addInvoice(c, x, id));
    if (rules.canReleaseByTelex(st, s, a)) add('"Released by telex"', (c, x) => ACTS.releaseByTelex(c, x, id, "TLX-OFFERED"));
    if (rules.canChooseSender(st, a, s)) for (const it of s.checklist.filter((i) => rules.senderChoosable(s, i)))
      for (const o of [s.exporter, ...(s.suppliers ?? [])].filter((x) => x !== it.owner)) add(`"Who sends it": ${nm(o)} (${it.label.en})`, (c, x) => ACTS.chooseSender(c, x, id, it.key, o));
    // on the checklist: passed on, sent back, an ask withdrawn
    for (const it of s.checklist) {
      if (rules.canPassOn(s, a, it)) add(`"Ask ${nm(it.from)} for it" (${it.label.en})`, (c, x) => ACTS.passOn(c, x, id, [it.key]));
      if (rules.canReturn(st, a, s, it)) add(`"Send back" (${it.label.en})`, (c, x) => ACTS.returnItem(c, x, id, it.key, { en: "Offered test" }));
      if (rules.canAskImporter(st, a, s, it)) add(`"Ask the importer for a correction" (${it.label.en})`, (c, x) => ACTS.askImporter(c, x, id, it.key, { en: "Offered test" }));
      if (rules.canAnswerBrokerAsk(st, a, s, it)) add(`"Answer the broker" (${it.label.en})`, (c, x) => ACTS.answerBrokerAsk(c, x, id, it.key, { text: "Offered test" }));
      if (rules.canAskSellerFor(st, a, s, it)) add(`"Ask the seller for the correction" (${it.label.en})`, (c, x) => ACTS.answerBrokerAsk(c, x, id, it.key, { seller: true }));
      if (it.addedBy === "asked" && it.asker === org && !it.doc && isOpen(it)) add(`"Withdraw" (${it.label.en})`, (c, x) => ACTS.withdrawAsk(c, x, id, it.key));
    }
    if (rules.canConfirmPayment(st, s, a)) add('"Confirm the payment arrived"', (c, x) => ACTS.confirmPayment(c, x, id));
    // the buyer's own word that it has paid, with no document (advance-payment.tsx, the importer's side)
    if (rules.canMarkPaid(st, s, a)) add('"I have paid"', (c, x) => ACTS.markPaid(c, x, id));
    // once filed, the importer or its broker marks the goods released by customs
    if (rules.canRecordRelease(st, a, s)) add('"Mark as released"', (c, x) => ACTS.recordRelease(c, x, id, s.declaration.state === "filed" ? undefined : { no: dtNo(s, "0000009") }));
    // a document it asked for, in: it opens it from its step or its "Requested by you" row
    for (const it of s.checklist.filter((i) => rules.canOpenAsked(st, s, a, i.key))) add(`"Open it" (${it.label.en})`, (c, x) => ACTS.openAsked(c, x, id, it.key));
    // the file's messages (messages.tsx, as fileContacts lists whom it writes to), on a live file
    if (!s.cancelled) for (const o of fileContacts(st, s, org)) add(`"Message" ${nm(o.id)}`, (c, x) => ACTS.sendMessage(c, x, o.id, { en: "Offered test" }, id));
    // the file's own controls (file-view.tsx): closing it, deleted while nobody else has worked on it, else cancelled
    // (where its dialog lets it be sent); customs seeing it turned on (sending what customs and the agencies use, as the
    // switch does) or off
    // (offered while the goods aren't yet here for the importer to clear: policy.ts canClose, the owner, 6 November)
    if (rules.canAmend(st, s, a) && !(s.creditCancel && !s.creditCancel.outcome) && rules.canClose(st, s, a)) {
      if (rules.closeDeletes(st, s, a)) add('"Close this file" (deleted)', (c, x) => ACTS.deleteShipment(c, x, id));
      else if (!rules.bankHolds(st, s) && !rules.bankKeepsGoods(st, s) && !eblLive(st, s) && !(rules.creditStands(st, s) && org !== s.importer)) add('"Close this file" (cancelled)', (c, x) => ACTS.cancelShipment(c, x, id, "Offered test", paidBack(c, id)));
    }
    if (rules.canShare(st, a, s)) add(`"Customs sees this file" ${s.customs.shared || s.customs.shareOnAccept ? "off" : "on"}`, (c, x) => {
      if (s.customs.shared || s.customs.shareOnAccept) return ACTS.setShared(c, x, id, false);
      const share = govShare(c, c.shipments.find((y) => y.id === id)!, org);
      if (!share.docs.length) return ACTS.setShared(c, x, id, true);
      ACTS.releaseDocuments(c, x, id, share.to, share.docs);
      if (!share.to.includes(CUSTOMS)) ACTS.setShared(c, x, id, true);
    });
    // "Correct the details" (file-view.tsx), as the form offers each choice: the delivery terms (FAS, FOB, CFR, CIF by sea
    // only), the payment unless it is fixed, the way the goods travel unless it is, the transport document by sea until
    // it is in, the originals by telex where open, no forwarder, another origin
    if (rules.canAmend(st, s, a)) {
      const was = s.incoterm.split(" ")[0], SEA = ["FAS", "FOB", "CFR", "CIF"];
      for (const rule of ["EXW", "FCA", "FAS", "FOB", "CFR", "CIF", "CPT", "CIP", "DAP", "DPU", "DDP"].filter((r) => r !== was && (s.mode === "sea" || !SEA.includes(r))))
        add(`"Correct the details": delivery terms ${rule}`, (c, x) => ACTS.correctDetails(c, x, id, { terms: { rule } }));
      if (!rules.paymentFixed(st, s)) for (const pay of ["open", "advance", "lc", "cad", "ncv"].filter((p) => p !== s.payment))
        add(`"Correct the details": payment ${pay}`, (c, x) => ACTS.correctDetails(c, x, id, { payment: pay as Shipment["payment"] }));
      const wayFixed = !!s.checklist.find((i) => TRANSPORT_ITEMS.includes(i.type) && !!i.doc) || s.bl?.state === "issued" || (s.payment === "lc" && !!creditOf(st, s));
      const modeFixed = s.mode === "sea" && SEA.includes(was);
      if (!wayFixed) {
        // (a crossing takes the goods of the neighbour it faces, or of a country whose roads reach it through that neighbour: catalog.ts postTakes)
        const leaves = s.origin.from ?? s.origin.country, fromHere = (k: string) => postTakes(k, leaves);
        for (const [k, p] of Object.entries(POSTS).filter(([k, p]) => k !== s.post && fromHere(k) && (p.mode === s.mode || (!modeFixed && Object.entries(POSTS).find(([j, q]) => q.mode === p.mode && fromHere(j))?.[0] === k))))
          add(`"Correct the details": arrives ${k}${p.mode !== s.mode ? ` by ${p.mode}` : ""}`, (c, x) => ACTS.setCarriage(c, x, id, { ...(p.mode !== s.mode ? { mode: p.mode } : {}), post: k }));
      }
      const billFixed = !!s.checklist.find((i) => (i.type === "BL" || i.type === "EBL") && !!i.doc) || s.bl?.state === "issued";
      if (s.mode === "sea" && !billFixed) for (const k of (["paper", "swb", "ebl"] as const).filter((x) => x !== s.billKind))
        add(`"Correct the details": transport document ${k}`, (c, x) => ACTS.correctDetails(c, x, id, { billKind: k }));
      const telexOpen = s.mode === "sea" && (s.billKind ?? "paper") === "paper" && !!s.payment && s.payment !== "lc" && s.payment !== "cad" && !billFixed;
      if (telexOpen) add(`"Correct the details": originals ${s.originals?.how === "telex" ? "by courier" : "by telex"}`, (c, x) => ACTS.correctDetails(c, x, id, { telex: s.originals?.how !== "telex" }));
      // (the forwarder fixed once it has sent documents, as the form shows it)
      if (s.forwarder && !s.checklist.some((i) => i.owner === s.forwarder && !!i.doc)) add('"Correct the details": no forwarder', (c, x) => ACTS.correctDetails(c, x, id, { forwarder: null }));
      add('"Correct the details": origin Germany', (c, x) => ACTS.correctDetails(c, x, id, { origin: s.origin.country === "DE" ? "FR" : "DE" }));
    }
  }
  return out;
}
function offered(where: string) {
  const s = file();
  if (!s || s.cancelled) return;
  const before = footprint(st);
  for (const [org, what, f] of offeredTries(s)) {
    const c = structuredClone(st);
    try { f(c, actor(org)); } catch (e) { problems.push(`${where}: ${owns(nm(org))} screen offers ${what} and Sila refuses it: ${(e as Error).message}`); continue; }
    // nothing is offered that the facts make pointless: taken, it changes something on the file beyond its history
    // (docs/build/FACTS-PLAN.md step 4: "Record the originals received" offered with one already handed to the agent, D804)
    if (footprint(c) === before) problems.push(`${where}: ${owns(nm(org))} screen offers ${what}, which changes nothing on the file`);
  }
}
/** What a step leaves, its history and the news of it aside: the whole state, but the file's events, the notices, the
 * e-mails and the audit trail (a message a party writes is a step: it is kept in the messages), and what no party on a
 * file changes (the rules, the tariff's figures and the benchmarks). */
function footprint(c: State): string {
  const { notices: _n, mails: _m, audit: _a, rules: _r, benchmarks: _b, benchmarkStates: _bs, regulation: _g, fx: _f, countryRisk: _c, regChanges: _rc, ...rest } = c;
  return JSON.stringify({ ...rest, shipments: rest.shipments.map(({ events: _e, ...x }) => x) });
}
/**
 * What holds on any screen, whatever the file and whatever its state, held to every sentence a party's screens say (not
 * a list of wrong phrases found before: those catch only what was seen, and the reviews kept finding new ones of the same
 * kinds; the review of 10 November):
 * - nothing is listed twice running (a tariff code once per invoice line under it, D313);
 * - a file travelling one way never reads in another's words (an air waybill's form asked for "the agent at the arrival
 *   port"; the review of 10 November): mode-words.ts holds each mode's.
 */
/**
 * Every sentence of the cards a party's page carries in its model, as the page draws them: the importer's or its broker's
 * own file, tab by tab (own-page.ts), every other party's page (file-page.ts partyFilePage); page.ts pageWords. What the
 * walks hold to what every text must hold,, what it draws and what it opens (page-opens.ts): no list of a screen's words kept apart.
 */
function ownWords(org: string): { screen: string; words: { en: string; ru?: string } }[] {
  const v = view(org), seen = v.shipments.find((x) => x.id === file().id), p = planOf(org);
  if (!seen) return [];
  const lead = p ? { title: { en: p.title }, body: { en: typeof p.body === "string" ? p.body : "" }, step: p.step, links: [p.primary, p.secondary].flatMap((x) => x?.kind === "link" ? [x.href] : []),
    pays: [p.primary, p.secondary].some((x) => x?.kind === "payment") } : undefined;
  // (its cards, and the originals sent back: what the list of the screen's words held; the step leading the page and the
  // guide's steps are held to the page's own checks, saidTwiceOnPage, and to the file, staleWords, as they were)
  // (and each document set's page it sees: set-page.ts bankSetPage, the set as printed carrying its card)
  const sheet = [...(org === seen.broker ? carriedWords(pageOf(`sheet|${org}`, () => declarationSheetPage(v, seen, actor(org))), "its declaration sheet") : []),
    ...(v.bankSets ?? []).filter((x) => x.shipment === seen.id).flatMap((set) => carriedWords(pageOf(`set|${org}|${set.id}`, () => bankSetPage(v, seen, set, org, actor(org))) ?? [], "a set's page"))];
  if (!fileViewHere(seen, org)) return [...carriedWords(pageOf(`party|${org}`, () => partyFilePage(v, seen, org, actor(org), lead)), "its page on the file"), ...sheet];
  const own = pageOf(`own|${org}`, () => ownFilePage(v, seen, org, actor(org), lead, undefined, org === seen.broker ? "broker" : "trade"));
  return [...(["overview", "documents", "customs"] as const).flatMap((tab) => carriedWords(own[tab], `its file's ${tab} tab`, ["the originals back"])), ...sheet];
}
/** The cards a page's blocks carry, each card's words (page.ts cardWords), and the words of the blocks named: what the
 * list of the screen's words held, read where the page has it. */
function carriedWords(blocks: PageBlock[], page: string, whole: string[] = []): { screen: string; words: { en: string; ru?: string } }[] {
  const names = new Set(Object.values(st.orgs).flatMap((o) => [o.name.en, o.short.en]));
  // (and what the page opens, the dialogs and sheets, its head: page-opens.ts)
  return [...blocks.filter((b) => (b.shown || b.opens) && b.card !== undefined).flatMap((b) => cardWords(b.opens ? b.id : `${page}, ${b.id}`, b.card, names)), ...pageWords(blocks.filter((b) => whole.includes(b.id)), page, names)];
}
/** What every page a party reads is held to, in both languages (page.ts): nothing said twice on it, no company named in
 * a heading and again under it, no day said in a row's heading and again on its line. One check, every page the walks read. */
function pageFaults(where: string, whose: string, blocks: PageBlock[] | undefined, seen: Shipment | undefined) {
  if (!blocks) return;
  // (a company's name, and a document's, each one word, as the page measures it: file-page.ts pageNames)
  const names = seen ? pageNames(st, seen) : [], things = seen ? pageThings(seen) : [];
  for (const lang of ["en"] as const) {
    const items = pageSeen(blocks, lang), again = saidTwiceOnPage(items, names, things);
    if (again) problems.push(`${where}: ${whose} says one thing twice (${lang}): ${again}`);
    const twice = namedAgain(items, companies());
    if (twice) problems.push(`${where}: ${whose} names a company in a heading and again under it (${lang}): ${twice}`);
    for (const it of items) { const d = dayTwice(it, it.at ? fmtDate(it.at, lang) : undefined) ?? dayRepeated(it); if (d) problems.push(`${where}: ${whose}, ${it.where}, ${d}`); }
  }
}
/** Every sentence of the cards the file as customs reads it carries in its model (customs-page.ts), tab by tab, with where
 * it stands: what the walks hold to what every text must hold, as they do a party's (ownWords). */
function customsWords(c: NonNullable<ReturnType<typeof customsSeen>>): { screen: string; words: { en: string; ru?: string } }[] {
  return Object.entries(pageOf("customs", () => customsFilePage(c.v, c.seen, c.a))).flatMap(([tab, bs]) => carriedWords(bs, `its file's ${tab} tab`, ["where it stands"]));
}
/**
 * What every text a party reads must hold, wherever it reads it (its pages and desks, its step, its notices and e-mails):
 * the text properties (screenProps, workflow/text-props.ts) and true on the day (staleWords, for `reader`). One check, every text: the step, the notices and the e-mails had their own copies of these.
 */
function textFaults(where: string, who: string, texts: { screen: string; words: { en: string; ru?: string } }[], o: { self?: string; reader?: string } = {}) {
  const s = file(), at = (w: { screen: string }) => [who, w.screen].filter(Boolean).join(" ");
  screenProps(where, who, texts, o.self);
  if (o.reader) for (const w of texts) for (const x of staleWords(s, o.reader, w.words.en)) problems.push(`${where}: ${at(w)} ${x}: "${w.words.en.slice(0, 200)}"`);
  // (and where it speaks Russian, the Russian holds no English sentence: listed for review where RU_AUDIT names a file,
  // as the walks' own record of what is left to translate, never failing the walk)
  if (RU_AUDIT && HOME.language === "ru") for (const w of texts) {
    const ru = w.words.ru ?? w.words.en, left = ru.match(/(?:[A-Za-z][a-z']*[ ,]+){2,}[a-z][a-z']+/g)?.filter((x) => x.trim().split(/\s+/).length >= 3) ?? [];
    if (left.length) ruAudit.add(`${at(w).replace(/SF-[\d-]+/g, "SF")}\t${left[0]}\t${ru.slice(0, 220)}`);
    if (/[\u0600-\u06FF]/.test(ru)) ruAudit.add(`${at(w).replace(/SF-[\d-]+/g, "SF")}\tARABIC\t${ru.slice(0, 220)}`);
  }
}
const RU_AUDIT = process.env.RU_AUDIT, ruAudit = new Set<string>();
afterAll(() => { if (RU_AUDIT && ruAudit.size) fs.appendFileSync(RU_AUDIT, [...ruAudit].join("\n") + "\n"); });
function screenProps(where: string, who: string, words: { screen: string; words: { en: string; ru?: string } }[], self?: string) {
  const s = file();
  // a party reads its own acts as "you": its bank set's page said "Khimki Office Furniture marked the draft accepted"
  // to Khimki while its file said "You marked the draft accepted" (the review of 10 November)
  const own = self ? [st.orgs[self]?.name.en, st.orgs[self]?.short.en].filter((x): x is string => !!x && x.length >= 4) : [];
  const opensWithSelf = (t: string) => t.split(/(?<=[.:!?])\s+/).find((x) => own.some((n) => x.startsWith(`${n} `) && /^[a-z]/.test(x.slice(n.length + 1))));
  const askedAs = [...new Set(s.checklist.map((i) => i.type))].map((t) => [t, { specific: docOn(s, t).en, plain: DOC[t]?.name.en ?? "" }] as const)
    .filter(([, n]) => n.plain && n.specific !== n.plain && n.specific.toLowerCase().endsWith(n.plain.toLowerCase()));
  const agencyRows = s.checklist.filter((i) => i.type === "AGENCY" && i.label);
  const twice = (t: string) => { const parts = t.split(/[,;·]\s*|\s+and\s+/).map((x) => x.trim()).filter((x) => x.length >= 4); return parts.find((x, i) => i > 0 && x === parts[i - 1]); };
  const names = Object.values(st.orgs).filter((o) => o.kind !== "operator").flatMap((o) => [o.name.en, o.short.en]);
  // (who reads it and where, as one phrase: "customs' its file's overview tab", "a notice to Prostor")
  const at = (w: { screen: string }) => [who, w.screen].filter(Boolean).join(" ");
  // (docs/build/FACTS-PLAN.md step 4: a deadline that no longer applies, a row sent back after it, D800; and a document
  // the file never asked, called needed, D802)
  // (the oracle restated from the record, not the fact function it checks: a document sent back for correction after
  // the day it was due; the day as the screens write it, "11 Oct 2026", where no other open row is still due that day)
  const backLate = (i: (typeof s.checklist)[number]) => i.state === "needs_correction" && !!i.returnedAt && !!i.dueAt && homeDay(Date.parse(i.returnedAt)) > homeDay(Date.parse(i.dueAt));
  const inForce = new Set(s.checklist.filter((i) => isOpen(i) && !!i.dueAt && !backLate(i)).map((i) => fmtDate(i.dueAt, "en")));
  const lapsed = s.checklist.filter(backLate).map((i) => ({ label: i.label.en.toLowerCase(), day: fmtDate(i.dueAt, "en") })).filter((x) => !inForce.has(x.day));
  // (nor is the file late for it: "overdue" on every party's desk, D800's other face, while no deadline in force has passed)
  const lateFor = s.checklist.some(backLate) && !s.checklist.some((i) => isOpen(i) && !!i.dueAt && !backLate(i) && homeDay(Date.parse(i.dueAt)) < homeDay(now))
    ? s.checklist.filter(backLate).map((i) => i.label.en.toLowerCase()).join(", ") : undefined;
  // (asked: a row of its kind, or the row that holds it: the transport row takes the bill the file is carried on, a sea
  // waybill or an eBL as much as a bill of lading; the importer's "Send the sea waybill … It is needed" read as unasked)
  const unasked = [...new Set(Object.values(st.docs).filter((d) => d.shipment === s.id && !s.checklist.some((i) => i.type === d.type || i.doc === d.id)).map((d) => docAs(s, d).en.toLowerCase()))];
  for (const w of words) {
    // (said as a deadline, however worded: "Due 28 Oct 2026 · 20 days ago", "Before shipping · 28 Oct 2026 (20 days ago)",
    // "Needed by", "Present by", "overdue", "late"; a day said of what happened then is no deadline)
    for (const sentence of w.words.en.split(/(?<=[.!?])\s+/)) for (const x of lapsed)
      if (new RegExp(`\\b(due|due by|overdue|late|needed by|present by)\\b\\W{0,3}${x.day}|\\bbefore (shipping|arrival|loading) · ${x.day}|${x.day}[^.\\n]{0,40}\\b(overdue|late)\\b`, "i").test(sentence)) problems.push(`${where}: ${at(w)} gives the ${x.label} a deadline that no longer applies (${x.day}, sent back after it): "${sentence.slice(0, 200)}"`);
    if (lateFor && /\boverdue\b/i.test(w.words.en)) problems.push(`${where}: ${at(w)} says the file is overdue, though the ${lateFor} was sent back after its deadline and nothing else is late: "${w.words.en.slice(0, 160)}"`);
    { const lower = w.words.en.toLowerCase(), i = lower.indexOf("needed for this shipment");
      if (i > 0) for (const name of unasked) if (lower.slice(Math.max(0, i - 160), i).includes(name)) problems.push(`${where}: ${at(w)} calls the ${name} needed, which the file doesn't ask: "${w.words.en.slice(Math.max(0, i - 160), i + 30)}"`); }
    // what every text must hold (workflow/text-props.ts): nothing said twice, a day in its tense, no stranger named
    // (a company's name and a document's each one word, as the page checks count them: page.ts pageThings)
    const again = repeatedSentence(w.words.en, [...names, ...pageThings(s)], w.screen.endsWith(", its heading and line"));
    if (again) problems.push(`${where}: ${at(w)} says one thing twice: ${again}`);
    for (const x of [...tenseSlips(w.words.en, now), ...tenseSlips(w.words.ru ?? "", now)]) problems.push(`${where}: ${at(w)} ${x}: "${w.words.en.slice(0, 200)}"`);
    for (const x of strangersNamed(st, s, `${w.words.en}\n${w.words.ru ?? ""}`, everParties)) problems.push(`${where}: ${at(w)} names ${x}, which has no part in the file: "${w.words.en.slice(0, 200)}"`);
    for (const lang of ["en"] as const) { const d = twice(w.words[lang]); if (d) problems.push(`${where}: ${at(w)} lists "${d}" twice running: "${w.words[lang].slice(0, 200)}"`); }
    // a change is said only where the value changed (docs/build/FACTS-PLAN.md step 4: "Goods: tiles → tiles" in the
    // importer's e-mail above a code's change, manual run E1, D803)
    for (const lang of ["en"] as const) { const same = changedToItself(w.words[lang]); if (same) problems.push(`${where}: ${at(w)} says a change where nothing changed, "${same}": "${w.words[lang].slice(0, 200)}"`); }
    // an eBL file's bill is the eBL in any one text, never a bill of lading as well (run L12, 11 November: the supplier read
    // "… issues its bill of lading, Sila sends them to the bank. Then you pass the eBL to the bank", D474)
    if (s.billKind === "ebl" && eblCalledBill(w.words.en))
      problems.push(`${where}: ${at(w)} calls the eBL a bill of lading too: "${w.words.en.slice(0, 220)}"`);
    // a document the file's rules ask for by its own name is called that on every screen (run D, 10 November: "EAEU
    // certificate of origin" and "Certificate of origin" on the opening form), unless a copy sent under the plain name is there
    for (const [t, n] of askedAs) { const bare = w.words.en.replace(new RegExp(n.specific, "gi"), "").match(new RegExp(`\\b${n.plain}\\b`, "i"));
      if (bare && !Object.values(st.docs).some((d) => d.shipment === s.id && d.type === t && docAs(s, d).en !== n.specific)) problems.push(`${where}: ${at(w)} names the ${n.specific} "${bare[0]}": "${w.words.en.slice(0, 200)}"`); }
    // an agency's approval is called as its row names it ("Roskomnadzor type approval"), never by the library's plain name for
    // any approval (manual run 4, M55: one approval went by three names on one file)
    for (const plain of agencyRows.length ? [DOC.AGENCY.name.en, DOC.AGENCY.short.en] : []) { const m = new RegExp(`\\b${plain}\\b`, "i").exec(w.words.en);
      if (m) problems.push(`${where}: ${at(w)} names an agency's approval "${m[0]}", not as its row names it (${agencyRows.map((i) => i.label!.en).join(", ")}): "${w.words.en.slice(0, 200)}"`); }
    // a file under a sea waybill names its transport document so, never a bill of lading (the two differ in law: a
    // waybill is no document of title, docOn); a sentence setting the two apart names both, as does a change from one
    // to the other ("Transport document: Bill of lading → Sea waybill")
    const bill = s.mode === "sea" && s.billKind === "swb" ? /\bbills? of lading\b|\bB\/L\b/i.exec(w.words.en.replace(/[^.:;]*\b(?:not|no|nor|instead of|rather than)\b[^.:;]*\bbills? of lading\b[^.:;]*|[^.:;\n]*\bbills? of lading\b[^.:;\n]*→[^.:;\n]*/gi, "")) : null;
    if (bill) problems.push(`${where}: ${at(w)} says "${bill[0]}" on a file under a sea waybill: "${w.words.en.slice(0, 200)}"`);
    // (a sea file may go on by rail from the port to a station inland, declared there, QA WL-08: the sentences that say so
    // (the rail leg, the station, the post's own name) keep the rail words; the rest of a sea file's texts do not)
    // (a change of carriage says which documents it no longer needs: those are the old mode's, named so)
    // (and the goods' own name, the tariff's words: "Unmanned aircraft, for remote-controlled flight only" by road)
    const said = [s.goods?.en, ...s.lines.map((l) => l.desc?.en)].filter((g): g is string => !!g && g.length > 3)
      .reduce((x, g) => x.split(g).join(""), w.words.en.replace(/No longer needed: [^.\n]*/gi, ""));
    const other = OTHER_MODES_WORDS[s.mode]?.exec(onByRail(s) ? said.split(/(?<=[.!?])\s+/).filter((x) => !/\b(by rail|rail leg|railway|station of destination)\b/i.test(x)).join(" ") : said);
    if (other) problems.push(`${where}: ${at(w)} says "${other[0]}" on a file by ${s.mode}: "${w.words.en.slice(0, 200)}"`);
    // (a record that names every party by name, the reader too: the eBL's chain of title, as printed with it)
    const selfLine = w.screen === "the eBL's chain of title" ? undefined : opensWithSelf(w.words.en);
    if (selfLine) problems.push(`${where}: ${at(w)} names its reader as someone else: "${selfLine.slice(0, 200)}"`);
  }
}
/**
 * Every desk and list a party reads the file on, as their models give them (desk-page.ts deskPage, requests-card.ts
 * requestsPage, list-page.ts, desk-groups.ts customsDesk, agency-page.ts agencyDesk; the rows customs' and an agency's
 * desks draw per file, customs-card.ts packRowCard and agency-page.ts agencyRowCard): the file's row on each, held to the
 * page checks (pageFaults) and the text checks (screenProps) as its own page is. Read on a view holding this file alone:
 * what its row says is its own, whatever else the desk holds.
 */
function deskPages(org: string): { whose: string; blocks: PageBlock[]; part?: { tone: string; text: { en: string; } } }[] {
  const v0 = view(org), o = v0.orgs[org];
  if (!o || !v0.shipments.some((x) => x.id === id)) return [];
  const v = { ...v0, shipments: v0.shipments.filter((x) => x.id === id) }, whose = owns(nm(org));
  const asCard = (name: string, card: unknown): PageBlock => ({ id: name, shown: true, card });
  // (a list of questions as its screen lays each out: what it is about or who asked, then where it stands, what it waits
  // on and by when; list-page.ts questionRow)
  type QRow = { about?: { en: string; }; asker?: { en: string; }; state?: { en: string; }; waiting?: { en: string; }; due?: { en: string; } };
  const asked = (name: string, rows: QRow[]): PageBlock => ({ id: name, shown: true,
    rows: rows.map((r) => ({ heading: r.about ?? r.asker ?? { en: "" }, line: r.waiting, more: [r.state, r.due].filter((x): x is { en: string; } => !!x) })) });
  if (org === CUSTOMS) {
    const files = sharedAt(v, ALL_POSTS).filter(isOpenForCustoms), desk = customsDesk(v, files, now), q = customsQuestions(v, files);
    return [{ whose: "customs' desk", blocks: [...desk.groups("all"), ...files.map((s) => asCard("a file's row", packRowCard(v, s, now)))] },
      { whose: "customs' questions", blocks: [asCard("its questions", { title: q.title, tabs: q.tabs }), asked("waiting", q.rows("open")), asked("answered", q.rows("answered"))] }];
  }
  if (o.kind === "agency") {
    const files = agencyFiles(v, o), desk = agencyDesk(v, files, o, now);
    return (["todo", "planned", "finished"] as const).map((tab) => ({ whose: `${whose} desk, ${tab}`,
      blocks: [...desk.groups(tab), ...desk.lists[tab].map((s) => asCard("a file's row", agencyRowCard(v, s, o, tab === "todo")))] }));
  }
  const team = Object.values(v.people).filter((x) => x.org === org), p = team.find((x) => !x.left && isLicensed(x)) ?? team.find((x) => !x.left);
  if (!p) return [];
  const me = { ws: o.kind === "broker" ? "broker" : o.kind === "bank" ? "bank" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: isLicensed(p), st: v } as unknown as Parameters<typeof deskPage>[0];
  const docs = documentsPage(v, org);
  // (its list of files, as table.tsx lays it out: a brokerage's every client's, anyone else's its own, by its own part
  // where it is off the importer's side; list-page.ts fileList)
  const broker = o.kind === "broker", mine = broker ? brokerFiles(v, org) : v.shipments.filter((x) => partiesOf(x).includes(org));
  const list = fileList(v, mine, broker ? undefined : me, now), row = mine.length ? list.row(mine[0]) : undefined;
  return [{ whose: `${whose} desk`, blocks: deskPage(me, now) },
    ...(row ? [{ whose: `${whose} list of files`, blocks: [{ id: "a file's row", shown: true, rows: [{ key: row.key, heading: row.heading, line: row.badge.text }] }],
      part: list.data.away.has(row.key) ? row.badge : undefined }] : []),
    { whose: `${whose} documents`, blocks: [asCard("its documents", { tabs: docs.tabs, rows: docs.rows, loose: docs.loose })] },
    ...(o.kind === "broker" ? [{ whose: `${whose} requests`, blocks: requestsPage(v, org) },
      { whose: `${whose} questions`, blocks: ((q) => [asCard("its questions", { title: q.title, empty: q.empty }), asked("its questions", q.rows)])(brokerQuestions(v, org)) }] : [])];
}
/** each desk and list a party reads, held to what its file page is held to */
function deskFaults(where: string) {
  const s = file(), names = new Set(Object.values(st.orgs).flatMap((x) => [x.name.en, x.short.en]));
  // customs and each agency find the file by any number on it they see, on their look-up page (lookup.ts lookupPage):
  // the file's own references, the declaration's, the numbers of the documents it holds
  for (const org of regulators()) {
    const v = view(org), o = v.orgs[org], seen = v.shipments.find((x) => x.id === s.id);
    if (!seen || !o) continue;
    const files = org === CUSTOMS ? sharedAt(v, ALL_POSTS) : agencyFiles(v, o);
    if (!files.some((x) => x.id === s.id)) continue;
    const nums = [seen.id, seen.refs.invoice, seen.refs.bl, seen.refs.awb, seen.refs.cmr, seen.declaration.tempNo, seen.declaration.finalNo, ...seen.docs.map((d) => v.docs[d]?.number)];
    for (const n of new Set(nums.filter((x): x is string => !!x?.trim())))
      if (!lookupPage(v, files, n, org !== CUSTOMS)?.data.files.includes(s.id)) problems.push(`${where}: ${owns(nm(org))} look-up doesn't find the file by ${n}`);
  }
  // the bill's page for its issuer, as its link or its own file opens it, whether or not it has a seat (bl-page.ts)
  { const org = s.bl?.issuer, v = org ? view(org) : undefined, seen = v?.shipments.find((x) => x.id === s.id);
    if (org && v && seen?.bl) { const bl = { ...seen, bl: seen.bl }, blocks = pageOf(`bill|${org}`, () => blIssuePage(v, bl, org, { early: false, ...blForms(v, bl, org), pay: paymentOf(bl)?.k }));
      pageFaults(where, `${owns(nm(org))} page for the bill`, blocks, s);
      screenProps(where, `${owns(nm(org))} page for the bill`, pageWords(blocks, "", names).map((w) => ({ ...w, screen: w.screen.replace(/^, /, "") })), org); } }
  for (const org of [...parties(), ...regulators()].filter((x, i, xs) => xs.indexOf(x) === i)) {
    if (!Object.values(st.people).some((x) => x.org === org && !x.left)) continue;
    for (const d of pageOf(`desks|${org}`, () => deskPages(org))) {
      pageFaults(where, d.whose, d.blocks, s);
      // a company off the importer's side reads on its list where its own part stands: never everything sent or nothing
      // needed while its step on the file asks it to act, nor something to send or answer while its step says nothing is
      // needed
      const p = d.part && planOf(org);
      if (d.part && p && (((d.part.tone === "ok" || d.part.tone === "neutral") && (p.tone === "do" || p.tone === "fix")) || ((d.part.tone === "warn" || d.part.tone === "bad") && p.tone === "done")))
        problems.push(`${where}: ${d.whose} shows the file as "${d.part.text.en}" while its step on it says "${p.tone} | ${p.title}"`);
      screenProps(where, d.whose, pageWords(d.blocks, "", names).map((w) => ({ ...w, screen: w.screen.replace(/^, /, "") })), org === CUSTOMS ? undefined : org);
    }
  }
}
// the companies a page may name, in both languages: a heading that names one says "it" under it (namedAgain)
// (customs by the word the trade uses for it, "customs releases the goods" under "Customs release": a common noun, no name)
const companies = () => Object.values(st.orgs).filter((o) => o.kind !== "operator" && o.kind !== "customs").flatMap((o) => [o.name.en, o.short.en]);
/**
 * What the file's checks leave the importer to settle (open.ts flagsOnFile) is in its step and in the authorised signatory's
 * signing step, whatever the finding (docs/build/FACTS-PLAN.md step 4: the invoice's origin reached the checks alone in
 * manual run E1, D797 and D798, and a code that differs from the file's reached nothing, D805). One a document already
 * asked for correction carries is said with that document's row.
 */
function openFlags(where: string) {
  const s = file();
  if (s.cancelled || isDeclared(s) || !s.importer) return;
  const out = new Set(s.checklist.filter((i) => i.state === "needs_correction" && !!i.doc).map((i) => i.doc!));
  const flags = flagsOnFile(st, s).filter((f) => !f.holds && f.settles === s.importer && !f.check.docs.some((d) => out.has(d)));
  if (!flags.length) return;
  const p = planOf(s.importer), said = p ? [p.title, typeof p.body === "string" ? p.body : "", ...(p.also ?? []).map((x) => (typeof x === "string" ? x : ""))].join("\n") : "";
  const MARK: Record<string, RegExp> = { price: /prices differ from the proforma/, reference: /check digit|should be \d/, origin: /origin differs from the file/, codes: /codes on the documents differ/ };
  for (const f of flags) {
    const mark = MARK[f.kind === "difference" ? (f.check.key === "origin" ? "origin" : "codes") : f.kind];
    if (mark && !mark.test(said)) problems.push(`${where}: the importer's step leaves out what the checks leave it to settle (${f.kind}, ${f.check.key}): "${f.check.detail.en.slice(0, 160)}"`);
  }
  const broker = s.broker && st.orgs[s.broker] ? licensed(s.broker) : undefined;
  if (broker && (s.declaration.state === "not_ready" || s.declaration.state === "draft")) {
    const flagged = new Set(approveBlockers(st, { ...s, declaration: { ...s.declaration, state: "draft" } }, broker).map((x) => x.check).filter(Boolean));
    for (const f of flags) if (!flagged.has(f.check.key)) problems.push(`${where}: the broker's signing step leaves out what the checks flag (${f.kind}, ${f.check.key}): "${f.check.detail.en.slice(0, 160)}"`);
  }
}

/**
 * A party waiting on another reads what the file waits on now: never a document of a step that hasn't begun (manual run 1
 * of round 2, D894: the broker read "Waiting for Ningbo Everbright Lighting's proforma invoice" while the supplier hadn't
 * accepted the order, its own step list showing Order acceptance under way). The lead and the step list are drawn apart
 * (plan.ts, process.ts stepsOf); this holds them to one another for every party at every step of every walk.
 */
let lastActs: { config: string; acts: ActNow[] } | undefined;
function screens(where: string, notices: State["notices"], mails: State["mails"]) {
  if (OFFERED) offered(where);
  // (ACTS_OUT=<file>: every party's lead as the screens give it, beside the act table's (workflow/acts.ts), one JSON line
  // each: the comparison the switch-over is proved by, docs/build/PROCESS-MODEL.md step 4)
  if (process.env.ACTS_OUT) {
    const s = file(), old = stepsOf(s, now, !creditPending(st, s), st.bankSets ?? [], st.docs).map((x) => `${x.key}:${x.state}`);
    fs.appendFileSync(process.env.ACTS_OUT, JSON.stringify({ config, where, steps: { old, new: stepsNow(st, s, now).map((x) => `${x.key}:${x.state}`) } }) + "\n");
  }
  if (process.env.ACTS_OUT) for (const org of parties()) {
    const p = planOf(org), n = leadAct(st, file(), now, org);
    const actOf = (x: ActNow | undefined) => x && { id: x.act.id.startsWith("send.") ? `send.${x.act.doc}` : x.act.id, by: x.org ? nm(x.org) : undefined };
    fs.appendFileSync(process.env.ACTS_OUT, JSON.stringify({ config, where, org: nm(org), old: p ? { tone: p.tone, title: p.title, primary: p.primary && { ...p.primary, label: undefined }, secondary: p.secondary && { ...p.secondary, label: undefined } } : undefined,
      new: { tone: n.tone, act: n.tone === "done" ? undefined : actOf(n.act), on: n.tone === "wait" ? (n.on && "time" in n.on ? n.on.time : actOf(n.on as ActNow | undefined)) : undefined,
        need: n.tone === "wait" ? (n.need && "time" in n.need ? n.need.time : actOf(n.need as ActNow | undefined)) : undefined, ...(n.tone === "wait" ? { pending: n.act.on } : {}) },
      seen: (() => { const v = view(org), vs = v.shipments.find((x) => x.id === id); if (!vs) return undefined; const l = leadAct(v, vs, now, org), w = leadWords(v, vs, now, org); return { tone: l.tone, act: l.tone === "done" ? undefined : actOf(l.act), on: l.tone === "wait" && l.on && !("time" in l.on) ? actOf(l.on) : undefined, title: renderMsg(w.title, "en", { st: v, s: vs, viewer: org }), ...(l.tone === "wait" ? { pending: l.act.on } : {}) }; })(),
      words: (() => { const w = leadWords(st, file(), now, org), ctx = { st, s: file(), viewer: org }; return { title: renderMsg(w.title, "en", ctx), ...(w.body ? { body: renderMsg(w.body, "en", ctx) } : {}) }; })() }) + "\n");
  }
  // (the notices this step sent, beside those the act table sends for it: workflow/act-words.ts actNotices)
  if (process.env.ACTS_OUT) {
    const s = file(), acts = actsNow(st, s, now), prev = lastActs?.config === config ? lastActs.acts : undefined, ctx = { st, s };
    lastActs = { config, acts };
    const was = new Map((prev ?? []).map((a) => [`${a.act.id}|${a.row ?? ""}`, a.state]));
    if (prev) fs.appendFileSync(process.env.ACTS_OUT, JSON.stringify({ config, where, done: acts.filter((a) => a.state === "done" && (was.get(`${a.act.id}|${a.row ?? ""}`) ?? "done") !== "done").map((a) => a.act.id), notices: {
      old: notices.map((n) => ({ to: nm(n.org), role: roleOf(n.org), title: n.title.en })),
      new: actNotices(st, s, prev, acts, parties().find((o) => where.startsWith(`${nm(o)}:`))).map((n) => ({ to: nm(n.to), title: renderMsg(n.title, "en", { ...ctx, viewer: n.to }), act: n.act })) } }) + "\n");
  }
  // (and every act open in the engine, by a company acting in Sila, is one its rule lets it take: workflow/act-rules.ts)
  if (process.env.ACTS_OUT) {
    const s = file();
    // (the other way: a rule letting a company take a required act the engine still has waiting, logged as "early")
    for (const x of actsNow(st, s, now).filter((x) => x.state === "waiting" && !x.offline && !x.act.optional && !!x.org && !!person(x.org!))) {
      const row = x.row ? s.checklist.find((i) => i.key === x.row) : undefined, rule = ACT_RULES[x.act.id];
      if (row ? sendRule(st, s, actor(x.org!), row) : rule?.(st, s, actor(x.org!), now)) fs.appendFileSync(process.env.ACTS_OUT, JSON.stringify({ config, where, rule: x.act.id.startsWith("send.") ? `send.${x.act.doc}` : x.act.id, by: nm(x.org), ok: "early", on: x.on }) + "\n");
    }
    for (const x of actsNow(st, s, now).filter((x) => x.state === "open" && !x.offline && !!x.org && !!person(x.org!))) {
      const row = x.row ? s.checklist.find((i) => i.key === x.row) : undefined, rule = ACT_RULES[x.act.id];
      const ok = row ? sendRule(st, s, actor(x.org!), row) : rule ? rule(st, s, actor(x.org!), now) : undefined;
      const why = ok === false && x.act.id === "declaration.approve" ? refusals(approveBlockers(st, s, licensed(x.org!))).map((b) => b.code) : undefined;
      if (ok !== true) fs.appendFileSync(process.env.ACTS_OUT, JSON.stringify({ config, where, rule: x.act.id.startsWith("send.") ? `send.${x.act.doc}` : x.act.id, by: nm(x.org), ok: ok ?? "unmapped", why }) + "\n");
    }
  }
  openFlags(where);
  const s = file();
  // a document the checks send back is one a failing check names: never a supplier's for what is the file's own to
  // correct (run E on Test, D350: the invoice sent back for the file's goods line)
  for (const it of s.checklist) {
    if (it.state !== "needs_correction" || !it.doc || it.returnedBy || it.bankReturn || it.question || it.addedBy === "customs") continue;
    // (by the row a named document is on: a sea waybill sent on the bill of lading's row is that row's)
    if (!s.checks.some((c) => c.state === "fail" && c.docs.some((id) => id === it.doc || s.checklist.find((i) => i.doc === id)?.type === it.type || st.docs[id]?.type === it.type))) problems.push(`${where}: the ${it.type} is sent back to its sender ("${it.reason?.en.slice(0, 160) ?? ""}"), and no failing check names it`);
  }
  // customs' own cards on a file shared with it (customs-card.ts), held to the file as every party's are
  { const c = customsSeen(); if (c) textFaults(where, "customs'", customsWords(c), { reader: CUSTOMS }); }
  // every desk and list each party reads the file on (deskPages)
  deskFaults(where);
  // the file as customs reads it, tab by tab (customs-page.ts), as the page draws it: nothing said twice on a tab
  { const c = customsSeen(); if (c) for (const page of Object.values(pageOf("customs", () => customsFilePage(c.v, c.seen, c.a)))) pageFaults(where, "customs' file page", page, c.seen); }
  // each agency's file as it reads it, tab by tab (agency-page.ts), held to the same checks
  for (const org of regulators().filter((o) => o !== CUSTOMS)) {
    const v = view(org), seen = v.shipments.find((x) => x.id === s.id), o = v.orgs[org];
    if (!seen || !o || !rules.atAgency(seen, org) || !forAgency(v, seen, o)) continue;
    for (const page of Object.values(agencyFilePage(v, seen, o, now))) pageFaults(where, `${owns(nm(org))} file page`, page, seen);
  }
  for (const org of parties()) {
    const p = planOf(org);
    // the agent an original was handed to against the bank's shipping guarantee: its step says it gave the guarantee
    // back, whatever the declaration's state (RUN-PLAN D191: once filed, its page led with the filing instead)
    if (org === s.agent && guaranteeStage(s) === "handedIn" && p && !/guarantee/.test(`${p.title} ${typeof p.body === "string" ? p.body : ""}`)) problems.push(`${where}: ${owns(nm(org))} step leaves out the bank's guarantee it gave back: "${p.title} | ${String(p.body).slice(0, 200)}"`);
    // and every other sentence its screens say about the file, its page draws and opens (page.ts, page-opens.ts)
    { const v = view(org), seen = v.shipments.find((x) => x.id === s.id);
      // (its step too, in both languages, as the page leads with it: D474's eBL named a bill of lading in a step)
      if (seen) { const step = p ? [{ screen: "step, its heading and line", words: { en: `${p.title}\n${typeof p.body === "string" ? p.body : ""}` } }] : [];
        textFaults(where, owns(nm(org)), [...step, ...ownWords(org)], { self: org, reader: org }); } }
    // its steps in the one order the whole file has them, whatever it is not shown (manual runs 1 and 2, 15 November:
    // the broker, shown neither the proforma nor when the documents came in, read the loading above the order's acceptance)
    { const v = view(org), seen = v.shipments.find((x) => x.id === s.id);
      if (seen) {
        const whole = fileSteps(st, s, now).map((x) => x.key), mine = guideSteps(v, seen, org, now).map((x) => x.key);
        const at = mine.map((k) => whole.indexOf(k)).filter((i) => i >= 0);
        if (at.some((i, n) => n > 0 && i < at[n - 1])) problems.push(`${where}: ${owns(nm(org))} steps run ${mine.join(" > ")}; the file's ${whole.join(" > ")}`);
      } }
    // its file's page as data (file-page.ts), as it reads it in each language: nothing said twice on the page, no row
    // saying its day in its heading and again on its line (run K3 on Test, 10 November)
    { const v = view(org), seen = v.shipments.find((x) => x.id === s.id);
      if (seen && p) {
        const lead = { title: { en: p.title }, body: { en: typeof p.body === "string" ? p.body : "" }, step: p.step,
          links: [p.primary, p.secondary].flatMap((x) => x?.kind === "link" ? [x.href] : []), pays: [p.primary, p.secondary].some((x) => x?.kind === "payment") };
        // (the importer's and its broker's own file, tab by tab, as file-view.tsx draws it: own-page.ts; every other
        // party's page as party-screen.tsx draws it: file-page.ts)
        const own = fileViewHere(seen, org) ? pageOf(`own|${org}`, () => ownFilePage(v, seen, org, actor(org), lead, undefined, org === seen.broker ? "broker" : "trade")) : undefined;
        // (each tab a page of its own: what one tab says, another may say again)
        const pages = own ? [own.overview, own.documents, own.customs] : [pageOf(`party|${org}`, () => partyFilePage(v, seen, org, actor(org), lead))];
        // every step taken past something still open that this party reads is on its pages, with what was open
        // (went-ahead.ts; docs/build/FACTS-PLAN.md step 3: eleven of the twelve kinds were kept and said in the history
        // alone, manual run E6, D877)
        { const all = pages.flatMap((pg) => pageWords(pg, "")).map((w) => w.words.en).join("\n");
          // (a step whose open things came in since is settled: its history's, no longer the page's, went-ahead.ts)
          for (const w of seen.wentAhead ?? []) if (!w.settled && !wentKind(w.step)?.withAct) for (const o of w.open)
            if (!all.includes(o.reason.en)) problems.push(`${where}: ${owns(nm(org))} pages don't say what was still open as it went ahead (${w.step}): "${o.reason.en}"`); }
        // every link the step leading it gives to a place on this same page lands on a block the page shows (D593): the
        // step's button takes the party to the act it names, never to a card that isn't there
        { const placesOn = (pg: PageBlock[]) => new Set(pg.filter((b) => b.shown).flatMap((b) => [...(b.anchor ? [b.anchor] : []), ...(b.places ?? [])]));
          const shown = new Set(pages.flatMap((pg) => [...placesOn(pg)]));
          if (own) for (const [tab, bs] of Object.entries(own)) if (bs.some((b) => b.shown)) shown.add(tab);
          for (const href of lead.links ?? []) {
            const to = landsOn(href, seen.id);
            if (!to) continue;
            // (a document set's page: the set's own, as the party reads it; set-page.ts)
            const setOf = to.set ? (v.bankSets ?? []).find((x) => x.id === to.set && x.shipment === seen.id) : undefined;
            const there = to.set ? (setOf ? placesOn(pageOf(`set|${org}|${setOf.id}`, () => bankSetPage(v, seen, setOf, org, actor(org))) ?? []) : undefined) : shown;
            if (!there) problems.push(`${where}: ${owns(nm(org))} step "${p.title}" links to set ${to.set}, which it can't open`);
            else if (!there.has(to.at)) problems.push(`${where}: ${owns(nm(org))} step "${p.title}" links to #${to.at}${to.set ? ` on set ${to.set}` : ""}, which the page doesn't show (it shows ${[...there].map((x) => `#${x}`).join(", ") || "none"})`);
          } }
        for (const page of pages) pageFaults(where, `${owns(nm(org))} file page`, page, seen);
      }
      // the broker's declaration sheet as data (declaration-page.ts), held to the same checks
      if (seen && org === s.broker) {
        pageFaults(where, `${owns(nm(org))} declaration sheet`, pageOf(`sheet|${org}`, () => declarationSheetPage(v, seen, actor(org))), seen);
        // and its content: a declaration the broker can sign states what the law asks of every item, from the documents
        // the broker sees, with every invoice's seller and number (workflow/sheet-props.ts)
        { const fault = signableSheetFault(st, s, v, seen, actor(org)); if (fault) problems.push(`${where}: ${owns(nm(org))} declaration: ${fault}`); }
      }
      // each document set it sees, its own page (set-page.ts), held to the same checks
      for (const set of seen ? (v.bankSets ?? []).filter((x) => x.shipment === seen.id) : []) {
        pageFaults(where, `${owns(nm(org))} page for set ${set.id}`, pageOf(`set|${org}|${set.id}`, () => bankSetPage(v, seen!, set, org, actor(org))), seen!);
      } }
    // what the importer still waits on or owes is on its file, said one way (run C, 10 November): the broker it named
    // and hasn't heard from (D321), its bank's answer to the collection (D323), the draft it accepted until it is paid,
    // whatever leads (D332)
    if (org === s.importer && p && !s.cancelled) {
      const said = [p.title, typeof p.body === "string" ? p.body : "", ...(p.also ?? [])].join(" | ");
      const named = s.awaitingBroker && !s.broker && st.orgs[s.awaitingBroker]?.member ? nm(s.awaitingBroker) : "";
      // (it waits for it to accept the file, or signs a newly registered brokerage's appointment first: either way, named)
      if (named && !said.includes(`Waiting for ${named} to accept the file`) && !(said.includes(named) && /appointment/.test(said))) problems.push(`${where}: the importer's file doesn't say it waits for ${named} to accept the file: "${said.slice(0, 240)}"`);
      if (s.payment === "cad" && s.bank && !collectingOf(s) && !said.includes(`Waiting for ${nm(s.bank)} to agree to handle the collection`) && !/handle the collection/.test(said))
        problems.push(`${where}: the importer's file doesn't say it waits for its bank's answer to the collection: "${said.slice(0, 240)}"`);
      const da = s.collection === "da" ? sets().find((x) => x.to === s.bank) : undefined;
      if (da && da.acts?.[da.acts.length - 1]?.kind === "accepted" && !da.atMaturity && !/draft/i.test(said)) problems.push(`${where}: the importer's file leaves out the draft it accepted, still to pay: "${said.slice(0, 240)}"`);
    }
    // "meanwhile" names only parties still sending documents: the delivery order is issued, not sent (finding 33)
    const meanwhile = p && typeof p.body === "string" ? /Meanwhile (.+?) (?:is|are) sending/.exec(p.body) : null;
    for (const o of meanwhile ? parties().filter((x) => meanwhile[1].includes(nm(x))) : [])
      if (!s.checklist.some((i) => i.owner === o && isOpen(i) && i.type !== "DO" && i.type !== "MANDATE")) problems.push(`${where}: ${owns(nm(org))} step says ${nm(o)} is sending its documents, with none to send but the delivery order: "${String(p!.body).slice(0, 200)}"`);
    // (the importer told all is done while a check holds the file: D351)
    if (p?.tone === "done" && org === s.importer && !isDeclared(s) && !s.cancelled && s.checks.some((c) => c.state === "fail" && plainError(c) && !meant(c).parties)) problems.push(`${where}: the importer is told "${p.title}" while ${s.checks.filter((c) => c.state === "fail" && plainError(c)).map((c) => c.key).join(", ")} fails: "${String(p.body).slice(0, 200)}"`);
    if (p && (p.tone === "wait" || p.tone === "done") && p.primary && ACTING.includes(p.primary.kind)) problems.push(`${where}: ${nm(org)} is told "${p.tone} | ${p.title}" but its step leads with "${act(p.primary)}"`);
    if (p?.primary && p.secondary && p.primary.label === p.secondary.label && p.primary.kind === p.secondary.kind) problems.push(`${where}: ${owns(nm(org))} step offers "${act(p.primary)}" twice`);
    // the broker told to approve and sign can: its sheet holds nothing its step doesn't say (the test platform, 2
    // November: a collection by road, every document in, the seller's collection instruction not given)
    if (org === s.broker && p?.tone === "do" && /^Approve and sign the declaration/.test(p.title)) {
      // (as the sheet holds it: signing prepares and approves in one go, so what would hold either holds the signing)
      const a = licensed(org), d = s.declaration;
      const held = (d.state === "not_ready" ? [...refusals(prepareBlockers(st, s, a)), ...refusals(approveBlockers(st, { ...s, declaration: { ...d, state: "draft" } }, a))]
        : refusals(approveBlockers(st, s, a))).filter((b) => b.code !== "not_licensed");
      if (held.length) problems.push(`${where}: ${nm(org)} is told "${p.title}" and its sheet holds it: ${held.map((b) => b.reason.en).join("; ")}`);
    }
    // a transport document is issued once the carrier has the goods: nobody is told it is their turn to submit one before
    const bill = p?.primary?.kind === "submit" ? s.checklist.find((i) => i.key === (p.primary as { key?: string }).key && TRANSPORT_ITEMS.includes(i.type)) : undefined;
    const homeDay = (t: number) => new Date(t + 3 * 3_600_000).toISOString().slice(0, 10);
    if (bill && /^Submit /.test(p!.title) && !/once the goods are loaded$/.test(p!.title) && bill.state !== "needs_correction" && !s.shippedAtOpening && s.etd && homeDay(now) < homeDay(Date.parse(s.etd)))
      problems.push(`${where}: ${nm(org)} is told "${p!.title}" before the goods are loaded (${s.etd.slice(0, 10)})`);
    // (a company invited by e-mail has no screen until it registers)
    if (!Object.values(st.people).some((x) => x.org === org && !x.left)) continue;
    const a = actor(org), v = view(org), vs = v.shipments.find((x) => x.id === id);
    if (!vs) continue;
    const differ = (rule: string, mine: boolean, sila: boolean) => { if (mine !== sila) problems.push(`${where}: ${owns(nm(org))} screen says ${rule} is ${mine ? "open" : "closed"} to it, Sila says ${sila ? "open" : "closed"}`); };
    const safe = (f: () => boolean) => { try { return f(); } catch { return false; } };
    for (const [k, f] of FILE_RULES) differ(k, safe(() => f(v as State, vs, a)), safe(() => f(st, s, a)));
    // (the importer's cancel holds while its bank holds the documents)
    if (org === s.importer) { differ("bankHolds", rules.bankHolds(v, vs), rules.bankHolds(st, s)); differ("creditStands", creditStands(v, vs), creditStands(st, s)); }
    for (const x of (v.bankSets ?? []).filter((y) => y.shipment === id)) {
      const full = (st.bankSets ?? []).find((y) => y.id === x.id);
      if (full) for (const k of SET_RULES) differ(`${k} (${x.id})`, safe(() => R[k](v, vs, a, x)), safe(() => R[k](st, s, a, full)));
    }
    for (const it of vs.checklist) {
      const full = s.checklist.find((y) => y.key === it.key);
      if (full) for (const [k, f] of ITEM_RULES) differ(`${k} (${it.label.en})`, safe(() => f(v as State, vs, a, it)), safe(() => f(st, s, a, full)));
    }
    for (const d of vs.docs.map((x) => v.docs[x]).filter((x) => !!x)) {
      if (d.type === "LC") differ(`canAnswerAmendment (${d.number})`, safe(() => R.canAnswerAmendment(v, vs, a, d.id)), safe(() => R.canAnswerAmendment(st, s, a, d.id)));
      if (d.ebl && st.docs[d.id]?.ebl) {
        const e = st.docs[d.id];
        differ("canTransferEbl", safe(() => R.canTransferEbl(v, a, d.ebl)), safe(() => R.canTransferEbl(st, a, e.ebl)));
        differ("canAnswerSurrender", safe(() => R.canAnswerSurrender(v, a, d)), safe(() => R.canAnswerSurrender(st, a, e)));
      }
    }
  }
  // customs and each agency at its desk: the file is on the desk exactly while Sila lets that body see it, and what the
  // desk's own view of the file holds each act for is what Sila holds it for (its signals, its plan, its outcome)
  for (const org of regulators()) {
    // (the server puts the file on the desk by the same rules: projection.ts, rows.ts)
    const a = actor(org), gov = org === CUSTOMS, sees = gov ? rules.customsSees(st, a, s) : rules.agencySees(st, a, s);
    const v = view(org), vs = sees ? v.shipments.find((x) => x.id === id) : undefined;
    if (!vs) continue;
    const differ = (rule: string, mine: unknown, sila: unknown) => { if (JSON.stringify(mine) !== JSON.stringify(sila)) problems.push(`${where}: ${owns(nm(org))} desk has ${rule} ${JSON.stringify(mine)}, Sila ${JSON.stringify(sila)}`); };
    const codes = (x: { code: string }[]) => [...new Set(x.map((b) => b.code))].sort();
    differ("canRecordAfterFiling", rules.canRecordAfterFiling(v, a, vs), rules.canRecordAfterFiling(st, a, s));
    const signals = (x: State, y: typeof s) => signalsOf(x, y, now).map((g) => `${g.key}:${g.level}`).sort();
    // (what the desk shows reads the documents it has: those still to reach it aren't on its desk yet, where the
    // importer sends them on by hand, and one back with its sender until it is corrected)
    const sending = toRelease(st, s).some((x) => x.to.includes(org));
    // (and only the checks on documents it receives: the agencies' certificates are theirs, viewFor)
    const seen = { ...s, checks: s.checks.filter((c) => c.key === "issuer" || c.docs.every((d) => seesDoc(st, s, org, d))) };
    if (gov) { if (!sending) differ("the signals", signals(v, vs), signals(st, seen)); continue; }
    differ("agencySees", rules.agencySees(v, a, vs), rules.agencySees(st, a, s));
    differ("canPlanAgency", rules.canPlanAgency(v, a, vs), rules.canPlanAgency(st, a, s));
    differ("agencyDecides", agencyDecides(vs, org), agencyDecides(s, org));
    differ("the outcome held for", codes(outcomeBlockers(v, vs, org, "-")), codes(outcomeBlockers(st, s, org, "-")));
    const sum = (x: State, y: typeof s) => { const c = checkSummary(agencyChecks(x, y, x.orgs[org])); return { fail: c.fail, pending: c.pending }; };
    if (!sending) differ("its document check", sum(v, vs), sum(st, s));
    // the decision is on the filed declaration, in the agency's own system: the desk never leads with recording it before
    if (!outcomeBlockers(v, vs, org, "-").length && !["filed", "audited", "released"].includes(s.declaration.state)) problems.push(`${where}: ${owns(nm(org))} desk offers to record its outcome before the declaration is filed`);
  }
}
/** what each party is told now (only what changed), and what it heard since the last step */
const snapshot = (where: string) => cached(() => snapshotOf(where));
function snapshotOf(where: string) {
  const s = file();
  log.push(`\n[${++step}] ${where}  (declaration ${s.declaration.state}${now >= arrival() ? ", arrived" : ""})`);
  for (const c of s.checks) if (c.state === "fail") failed.add(c.key); else if (c.state === "warn") warned.add(c.key);
  record(trace, observe(st, s, now), step);
  // nobody sees a document the trade's routing says it never should (TRADE-FLOWS §7, §8; workflow/sees.ts)
  for (const l of leaks(st, s)) problems.push(`${where}: ${nm(l.org)} (${l.role}) sees the ${st.docs[l.doc].type} ${st.docs[l.doc].number}: ${l.rule.why} (${l.rule.ref})`);
  // (with each party's step, as its screen should lead with it: the app works it out for today's
  // date, so that one too)
  const today = Date.now(), stepOf = (o: string, at: number) => { const e = planOf(o, words, at); return { en: e?.title, act: e?.primary?.label }; };
  if (STATES) fs.writeFileSync(`${STATES}/${config}-${String(step).padStart(2, "0")}.json`, JSON.stringify({ where, now, id, parties: parties(),
    plans: Object.fromEntries(parties().map((o) => [o, { ...stepOf(o, now), today: stepOf(o, today) }])), st }));
  const notices = st.notices.slice(0, st.notices.length - seenNotices).reverse(), mails = st.mails.slice(0, st.mails.length - seenMails).reverse();
  seenNotices = st.notices.length; seenMails = st.mails.length;
  // (NOTICES_OUT=<file>: every notice and link e-mail this step sent, one JSON line per step, in an order of their own:
  // what proves a family of acts moved onto the act table tells everyone as its commands did, docs/build/PROCESS-MODEL.md)
  if (process.env.NOTICES_OUT) fs.appendFileSync(process.env.NOTICES_OUT, JSON.stringify({ config, where, said: [
    ...notices.map((n) => JSON.stringify([nm(n.org), n.title.en, n.body.en, n.title.ru, n.body.ru, n.href, !!n.mailed])),
    ...mails.filter((m) => !m.notice).map((m) => JSON.stringify([nm(m.to), m.kind, m.subject.en, m.body?.en, m.subject.ru, m.body?.ru]))].sort() }) + "\n");
  for (const o of [...parties(), ...wasParties]) everParties.add(o);
  // each goes once, to a company with a part in the file, and is true for the one it tells (workflow/messages.ts)
  for (const x of messageProblems(st, s, notices, mails, wasParties)) problems.push(`${where}: ${x}`);
  // and holds what every text holds (workflow/text-props.ts), the e-mail as its reader gets it: its line, its facts and
  // the request its kind adds (mail/templates.ts), in each language
  for (const x of notices.filter((y) => y.href.includes(id) || y.title.en.includes(id) || y.body.en.includes(id))) {
    textFaults(where, `a notice to ${nm(x.org)}`, [{ screen: "its heading and line", words: { en: `${x.title.en}\n${x.body.en}`, ru: `${x.title.ru ?? x.title.en}\n${x.body.ru ?? x.body.en}` } }], { self: x.org, reader: x.org });
    { const w = lowerStart(x.body.en); if (w) problems.push(`${where}: a notice to ${nm(x.org)} "${x.title.en}" ${w}`); }
  }
  for (const m of mails.filter((y) => y.shipment === id)) {
    const to = st.orgs[m.to]?.name ?? { en: "" };
    // (rendered as the outbox sends it, its box of the file's facts and all: fileFacts, manual run 1 of round 2, D895)
    const box = fileFacts(st.docs, file(), m.to);
    const r = workflowMail({ kind: mailKind(m), subject: m.subject, body: m.body, lines: m.lines, url: "https://sila.example/x", to, link: !!m.token, file: box }, "en");
    // the box names the file's goods: nothing above or below it in the same language names them again (in either case;
    // a line saying what changed, "before → after", says them as the change)
    for (const block of r.text.split("— — —")) {
      const l = "en" as const, key = plainText(box.goods[l]).replace(/…$/, "").slice(0, 30).toLowerCase();
      const said = plainText(block).split("\n").filter((x) => !/[→←]/.test(x)).join("\n").toLowerCase();
      if (key.length >= 12 && said.split(key).length - 1 > 1) problems.push(`${where}: an e-mail to ${nm(m.to)} (${mailKind(m)}) names the goods again beside its box, in English: "${m.subject[l].slice(0, 120)}" / "${(m.body?.[l] ?? "").slice(0, 160)}"`);
    }
    // (as its reader gets it, each block of it on its own)
    // (its subject is a heading over its line, as a step's title is over its body: the line goes on from it, so only the
    // same sentence again counts there; below the subject, every sentence against every other)
    const [en, ...rest] = r.text.split("— — —");
    textFaults(where, `an e-mail to ${nm(m.to)} (${mailKind(m)})`, [{ screen: "its subject, its heading and line", words: { en: `${m.subject.en}\n${m.body?.en && m.body.en !== m.subject.en ? m.body.en : ""}`, ru: `${m.subject.ru ?? m.subject.en}\n${m.body ? m.body.ru ?? m.body.en : ""}` } },
      // (with its box, the heading drops the file's number the subject carries: the heading is the subject either way)
      // (the e-mail is read in English first here: its Russian half after it, read as Russian)
      { screen: "", words: { en: en.replace(m.subject.en, "").replace(m.subject.en.replace(` · ${id}`, ""), ""), ru: "" } },
      ...rest.map((block) => ({ screen: "", words: { en: "", ru: block } })),
      { screen: "", words: { en: "", ru: "" } }], { self: m.to, reader: m.to });
    { const w = m.body?.en ? lowerStart(m.body.en) : undefined; if (w) problems.push(`${where}: an e-mail to ${nm(m.to)} "${m.subject.en}" ${w}`); }
  }

  // each is one the message catalogue lists, to a part it names, in both languages (catalogue.ts)
  for (const x of catalogueProblems(st, s, notices, mails)) problems.push(`${where}: ${x}`);
  wasParties = parties();
  // nothing is due before the file was opened: a file opened after the goods left asks for its documents from that day
  const opened = new Date(Date.parse(s.createdAt) + 3 * 3_600_000).toISOString().slice(0, 10);
  for (const i of s.checklist.filter((x) => s.shippedAtOpening && isOpen(x) && x.dueAt && new Date(Date.parse(x.dueAt) + 3 * 3_600_000).toISOString().slice(0, 10) < opened))
    problems.push(`${where}: the ${i.type} is due ${i.dueAt!.slice(0, 10)}, before the file was opened (${opened})`);
  if (!QUICK && !SCREENS_ELSEWHERE) screens(where, notices.filter((x) => x.href.includes(id) || x.title.en.includes(id) || x.body.en.includes(id)), mails.filter((m) => m.shipment === id));
  // the importer's steps follow the order the trade runs this file's choices in, and run forward in time
  for (const x of stepOrderProblems(s)) problems.push(`${where}: ${x}`);
  // a declaration waiting for approval was prepared by the file's own broker: never one an earlier broker's people
  // prepared under an appointment that has ended (finding 48)
  const prepared = s.declaration.state === "draft" && s.declaration.preparedBy ? st.people[s.declaration.preparedBy]?.org : undefined;
  if (prepared && prepared !== s.broker) problems.push(`${where}: the declaration waiting for approval was prepared by ${nm(prepared)}, ${s.broker ? `not the file's broker ${nm(s.broker)}` : "and the file has no broker"}`);
  // (in the trace, as the importer's file lists them: done, under way, to come)
  if (OUT) log.push(`  steps: ${stepsOf(s, now, !creditPending(st, s), st.bankSets ?? [], st.docs).map((x) => `${x.key}${x.state === "done" ? " ✓" : x.state === "now" ? " ◉" : ""}${x.when ? ` ${x.when.slice(5, 10)}` : ""}`).join(" · ")}`);
  // what each party is told speaks of the payment the file was opened with: a credit only under a credit, a
  // collection only under a collection
  const said = (who: string, text: string) => {
    // (a correction of the payment says what it was: "Payment: Letter of credit → Open account"; and a company's name is
    // a name, whatever words it is made of: "Collection Finance Bank" under a credit)
    text = text.replace(/Payment: [^.]*→[^.]*\./g, "");
    for (const n of Object.values(st.orgs).flatMap((o) => [o.name.en, o.short.en]).filter(Boolean).sort((x, y) => y.length - x.length)) text = text.split(n).join("‹name›");
    if (s.payment !== "lc" && /letter of credit|the credit\b/i.test(text)) problems.push(`${where}: ${who} is told of a letter of credit on a file paid ${s.payment}: "${text.slice(0, 140)}"`);
    if (s.payment !== "cad" && /\bcollection\b|collecting bank/i.test(text)) problems.push(`${where}: ${who} is told of a collection on a file paid ${s.payment}: "${text.slice(0, 140)}"`);
  };
  for (const x of notices) if (x.href.includes(id) || x.title.en.includes(id) || x.body.en.includes(id)) { log.push(`  ✉ ${nm(x.org)}: ${x.title.en} — ${x.body.en}`); said(nm(x.org), `${x.title.en} — ${x.body.en}`); }
  for (const m of mails) if (m.shipment === id && !st.orgs[m.to]?.member && m.token) { log.push(`  ✉ ${nm(m.to)} (link e-mail, ${m.kind ?? ""}): ${m.subject.en}${m.body ? ` — ${m.body.en}` : ""}`); said(nm(m.to), `${m.subject.en} ${m.body?.en ?? ""}`); }
  if (TEXT_HERE) {
    // (what the parties type, shown as they wrote it, and the companies' names in both languages, each once, to read
    // the texts by)
    if (!textSeen.has("typed")) { textSeen.add("typed"); texts.push(JSON.stringify({ k: "typed", texts: TYPED })); }
    // (and the name an asker gave a document Sila doesn't know: its own words, shown as it wrote them)
    for (const i of file()?.checklist.filter((y) => y.type === "OTHER" && y.addedBy === "asked") ?? [])
      if (!textSeen.has(`typed:${i.label.en}`)) { textSeen.add(`typed:${i.label.en}`); texts.push(JSON.stringify({ k: "typed", texts: [i.label.en, i.label.en[0].toLowerCase() + i.label.en.slice(1)] })); }
    // (and the named place of the file's terms as the party picked it: a place the list has no Russian name for reads the
    // same in both languages, "FOB Ningbo" on the Russian facts card too, as the owner settled)
    // (and a foreign place the party wrote into the terms itself, "FOB Ningbo": kept as written, termsIn)
    const tf = file(), tp = tf?.termsPlace ?? (tf?.incoterm ? { en: incotermOf(tf.incoterm).place } : undefined);
    if (tf && tp?.en && (termsWords(tf).ru ?? termsWords(tf).en) === termsWords(tf).en && !textSeen.has(`typed:${tp.en}`)) { textSeen.add(`typed:${tp.en}`); texts.push(JSON.stringify({ k: "typed", texts: [tp.en] })); }
    // (and a company's address as it registered it: a city it gave in one language only reads the same in both, on the
    // order the supplier answers too, "Registered address: Russia")
    for (const o of Object.values(st.orgs)) for (const x of [(o.city?.ru ?? o.city?.en) === o.city?.en ? o.city?.en : undefined, o.address?.street, o.address?.postCode])
      if (x && !textSeen.has(`typed:${x}`)) { textSeen.add(`typed:${x}`); texts.push(JSON.stringify({ k: "typed", texts: [x] })); }
    for (const o of Object.values(st.orgs)) if (!textSeen.has(`org:${o.id}:${o.short.en}`)) { textSeen.add(`org:${o.id}:${o.short.en}`); texts.push(JSON.stringify({ k: "org", id: o.id, kind: o.kind, short: o.short, name: o.name })); }
    const put = (r: object) => { const k = JSON.stringify(r); if (!textSeen.has(k)) { textSeen.add(k); texts.push(JSON.stringify({ step, ...r })); } };
    for (const org of parties()) { const e = planOf(org), r = planOf(org, russian); if (e) put({ k: "plan", role: roleOf(org), who: nm(org), tone: e.tone, en: [e.title, e.body, e.primary?.label, e.secondary?.label], ru: [r?.title, r?.body, r?.primary?.label, r?.secondary?.label] }); }
    // (and every other sentence the party's screens say about the file, its page draws and opens: page.ts, page-opens.ts)
    for (const org of parties()) { const v = view(org), seen = v.shipments.find((x) => x.id === id); if (seen) for (const w of ownWords(org)) put({ k: "screen", role: roleOf(org), who: nm(org), screen: w.screen.replace(/ set \S+ /, " set "), en: [w.words.en], ru: [w.words.ru] }); }
    { const c = customsSeen(); if (c) for (const w of customsWords(c)) put({ k: "screen", role: "customs", who: nm(CUSTOMS), screen: w.screen, en: [w.words.en], ru: [w.words.ru] }); }
    for (const x of notices) put({ k: "notice", role: roleOf(x.org), who: nm(x.org), en: [x.title.en, x.body.en], ru: [x.title.ru, x.body.ru] });
    for (const m of mails) put({ k: "mail", role: roleOf(m.to), who: nm(m.to), en: [m.subject.en, m.body?.en], ru: [m.subject.ru, m.body?.ru] });
    for (const c of s.checks) put({ k: "check", state: c.state, en: [c.label.en, c.detail.en, ...Object.values(c.why ?? {}).map((w) => w.en)], ru: [c.label.ru, c.detail.ru, ...Object.values(c.why ?? {}).map((w) => w.ru)] });
    for (const g of signalsOf(st, s, now)) put({ k: "signal", role: "customs", level: g.level, en: [g.text.en, g.why.en, g.more?.en], ru: [g.text.ru, g.why.ru, g.more?.ru] });
  }
  if (SAME) {
    // (each party's step and every sentence its screens say, its notices and e-mails, the names masked by whose they are:
    // a line when one changes, so the same walk with other companies (inCast) can be laid beside it)
    // (each step's name, and who plays which part on the file when that changes: to read the words by)
    same.push(JSON.stringify({ step, role: "", part: "step", text: mask(where) }));
    const cast = mask(JSON.stringify(Object.fromEntries(parties().map((o) => [`{${o}}`, roleOf(o)]))));
    if (sameLast.get("cast") !== cast) { sameLast.set("cast", cast); same.push(JSON.stringify({ step, role: "", part: "cast", text: cast })); }
    for (const org of parties()) {
      const role = roleOf(org), e = planOf(org), r = planOf(org, russian), v = view(org), seen = v.shipments.find((x) => x.id === id);
      const parts: Record<string, string[][]> = { plan: [[e?.title, e?.body, e?.primary?.label, e?.secondary?.label, r?.title, r?.body, r?.primary?.label, r?.secondary?.label].map((x) => (typeof x === "string" ? x : ""))] };
      if (seen) for (const w of ownWords(org)) (parts[`screen:${w.screen.replace(/ set \S+ /, " set ")}`] ??= []).push([w.words.en]);
      for (const [part, xs] of Object.entries(parts)) {
        const text = mask(JSON.stringify(xs)), key = `${role}|${part}`;
        if (sameLast.get(key) !== text) { sameLast.set(key, text); same.push(JSON.stringify({ step, role, part, text })); }
      }
    }
    { const c = customsSeen(); if (c) { const parts: Record<string, string[][]> = {};
      for (const w of customsWords(c)) (parts[`screen:${w.screen}`] ??= []).push([w.words.en]);
      for (const [part, xs] of Object.entries(parts)) { const text = mask(JSON.stringify(xs)), key = `customs|${part}`; if (sameLast.get(key) !== text) { sameLast.set(key, text); same.push(JSON.stringify({ step, role: "customs", part, text })); } } } }
    for (const x of notices) if (x.href.includes(id) || x.title.en.includes(id) || x.body.en.includes(id)) same.push(JSON.stringify({ step, role: roleOf(x.org), part: "notice", text: mask(JSON.stringify([x.title.en, x.body.en, x.title.ru ?? "", x.body.ru ?? ""])) }));
    for (const m of mails) if (m.shipment === id) same.push(JSON.stringify({ step, role: roleOf(m.to), part: "mail", text: mask(JSON.stringify([m.subject.en, m.body?.en ?? "", m.subject.ru ?? "", m.body?.ru ?? ""])) }));
  }
  for (const org of parties()) {
    const p = planOf(org), l = line(p);
    if (seenPlans[org] !== l) { log.push(`  ${nm(org)}: ${l}`); seenPlans[org] = l; said(nm(org), l); }
    // told to do something, with no way to do it in Sila but a message
    // (a step taken at a counter or in another system is marked so: Sila records what comes of it)
    if (p && (p.tone === "do" || p.tone === "fix") && !p.offline && (!p.primary || p.primary.kind === "message") && (!p.secondary || p.secondary.kind === "message"))
      problems.push(`${where}: ${nm(org)} is told "${p.title}" with nothing to do it with but a message`);
  }
  // what a party's own screen holds a step for is what Sila holds it for: its view of the file, which leaves out what
  // isn't its to see (the banks' records, the credit), still says when the step can be taken
  if (s.broker) {
    const v = view(s.broker), vs = v.shipments.find((x) => x.id === id);
    const codes = (x: string[]) => [...new Set(x)].sort().join(", ");
    const server = codes(approveBlockers(st, s, actor(s.broker)).map((b) => b.code)), screen = vs ? codes(approveBlockers(v, vs, actor(s.broker)).map((b) => b.code)) : "";
    if (vs && server !== screen) problems.push(`${where}: approving, the broker's screen holds for [${screen}], Sila for [${server}]`);
  }
  for (const it of s.checklist.filter((i) => isOpen(i) && !!st.orgs[i.owner] && st.orgs[i.owner].kind !== "customs")) {
    const v = view(it.owner), vs = v.shipments.find((x) => x.id === id), vi = vs?.checklist.find((x) => x.key === it.key);
    if (!vs || !vi) continue;
    const codes = (x: { code: string }[]) => [...new Set(x.map((b) => b.code))].sort().join(", ");
    const server = codes(submitBlockers(st, s, actor(it.owner), it)), screen = codes(submitBlockers(v, vs, actor(it.owner), vi));
    if (server !== screen) problems.push(`${where}: sending the ${it.label.en}, ${owns(nm(it.owner))} screen holds for [${screen}], Sila for [${server}]`);
  }
}
/**
 * Customs and the agencies at their desks, each act when the desk's own view of the file leads with it: customs reviews
 * the file before the goods arrive. Where agencies act on Sila (env.ts), an agency checks the documents once they are
 * all in and right, plans the goods' check on arrival, and records the outcome its own system gave on the filed
 * declaration; in the MVP they only view.
 */
function regulate(): boolean {
  for (const org of regulators()) {
    const a = actor(org), sees = org === CUSTOMS ? rules.customsSees(st, a, file()) : rules.agencySees(st, a, file());
    const v = view(org), vs = sees ? v.shipments.find((x) => x.id === id) : undefined;
    if (!vs) continue;
    const at = (what: string, f: () => void) => { f(); snapshot(`${nm(org)}: ${what}`); return true; };
    if (org === CUSTOMS) {
      if (!vs.customs.reviewed && !hasArrived(vs, now) && !isDeclared(vs)) return at("marks the file reviewed before arrival", () => COMMANDS.markReviewed(st, a, id));
      continue;
    }
    // (agencies only view on Sila: none acts, and the file goes on without them; their acts are walked where turned on)
    if (!agenciesAct() || !agencyDecides(vs, org, v) || releasedBy(vs, org)) continue;
    const side = vs.agencies?.[org], c = checkSummary(agencyChecks(v, vs, v.orgs[org])), paths = agencyScope(st.orgs[org])?.paths ?? [];
    // an agency asks for a document before it checks the file: the certificate of conformity
    if (pace === "agency-asks-docs" && !turned && !side?.checked) { turned = true; return at("asks for the certificate of conformity", () => COMMANDS.askDocuments(st, a, id, [{ type: "COC", text: { en: "The certificate of conformity for the model shipped" } }], iso(now + 10 * DAY))); }
    if (!side?.checked && !c.fail && !c.pending) return at("checks the documents before arrival", () => COMMANDS.markAgencyChecked(st, a, id));
    if (paths.length && !side?.plan && (side?.checked || hasArrived(vs, now))) {
      // (or another way than the one Sila suggests: the agency's to choose)
      const usual = suggestPath(v, vs, v.orgs[org])?.path ?? paths[0], other = pace === "agency-other-path" ? paths.find((x) => x !== usual) : undefined;
      if (other) turned = true;
      const path = other ?? usual, on = vs.eta ?? iso(arrival());
      return at(`plans the goods' check on arrival (${path})`, () => COMMANDS.planAgency(st, a, id, path, needsBooking(st.orgs[org], path) ? { on, place: { en: "Inspection yard" } } : undefined));
    }
    const o = side?.outcome, kinds = outcomesOf(st.orgs[org]);
    if ((!o || !finalFor(st.orgs[org], o.kind)) && !outcomeBlockers(v, vs, org, "-").length) {
      // first released under undertaking, or re-tested, or refused, where the turn has it and the agency decides so
      const first = o ? undefined : pace === "agency-undertaking" ? "temporary" : pace === "agency-retest" ? "retest" : pace === "agency-refuses" ? kinds.find(isRefusal) : undefined;
      if (first && kinds.includes(first)) { turned = true; return at(`records the outcome from its system (${first})`, () => COMMANDS.recordOutcome(st, a, id, first, `${st.orgs[org].short.en}-${step}`)); }
      // (after a decision that doesn't end its part, the one that does: the Ministry of Health's permission to circulate
      // after its release to the licensed warehouse)
      const kind = o && kinds.includes("circulation") ? "circulation" : kinds.includes("released") ? "released" : kinds.find((k) => finalFor(st.orgs[org], k))!;
      return at(`records the outcome from its system (${kind})`, () => COMMANDS.recordOutcome(st, a, id, kind, `${st.orgs[org].short.en}-${step}`));
    }
  }
  return false;
}
/** a party working from its link opens it before it first acts on it */
function opens(org: string) {
  if (!st.orgs[org] || st.orgs[org].member) return;
  for (const r of st.requests.filter((x) => x.shipment === id && x.to === org && !x.opened)) COMMANDS.openedLink(st, actor(org), r.token);
}
/**
 * Sila's daily round, as the server runs it each morning (main.ts): the reminders of what is due, then the day's e-mail
 * of what is new (the importer has read its notices). Each digest says what is new in both languages, and only that.
 */
function dailyRound(where: string) {
  const imp = file().importer, mails = st.mails.length;
  if (st.orgs[imp]?.member) COMMANDS.markRead(st, actor(imp), "trade");
  COMMANDS.remindDue(st, null as never);
  COMMANDS.sendDigests(st, null as never);
  for (const m of st.mails.slice(0, st.mails.length - mails).filter((x) => x.kind === "digest")) {
    if (m.to === imp && m.lines?.some((l) => /·/.test(l.en) && st.notices.some((n) => n.org === imp && n.read && l.en.startsWith(n.title.en)))) problems.push(`${where}: ${nm(imp)}'s digest repeats what it has read`);
  }
}
/** the party about to act was told to (Sila's own acts aside) */
function told(org: string, what: string) {
  const p = planOf(org);
  if (p && p.tone !== "do" && p.tone !== "fix") problems.push(`${what}: ${nm(org)} acts, but its step said "${p.tone} | ${p.title}"`);
}
function doing(org: string, what: string, f: () => void) {
  told(org, what);
  opens(org);
  recorded(org, what, f);
  snapshot(`${nm(org)}: ${what}`);
}
/**
 * A party's act leaves its entry: in the file's History (an act on the file), or in the company's audit (an act on a
 * company or a person); a message is its own record, in its thread, and Sila's scheduled jobs keep theirs (a screening's
 * alert, a tariff's version), writing to a file's History only what they change on it. Each entry is in English and
 * Russian with who acted, and one act never writes the same entry twice.
 */
function recorded(org: string, what: string, f: () => void) {
  const was = st.shipments.find((s) => s.id === id), open = !!was && !was.cancelled;
  const before = was?.events.length ?? 0, audits = st.audit.length, messages = st.messages.length;
  f();
  const s = st.shipments.find((x) => x.id === id);
  if (open && (!s || s.cancelled)) leftovers(what);
  if (!s) return; // (deleted: nothing of it is kept)
  const added = s.events.slice(before);
  if (!added.length && st.audit.length === audits && st.messages.length === messages && org !== "sila") problems.push(`${what}: leaves no entry in the file's History or the company's audit`);
  for (const e of added) if (!e.action.en.trim() || !e.actor.en.trim()) problems.push(`${what}: a History entry without its words or who acted: "${e.action.en}"`);
  for (let i = 1; i < added.length; i++) if (added[i - 1].action.en === added[i].action.en && added[i - 1].actor.en === added[i].actor.en) problems.push(`${what}: the History says it twice: "${added[i].action.en}"`);
}
/**
 * A file cancelled or deleted leaves nothing of it open on anyone's home (the owner's run of 29 October: a cancelled
 * file's unsigned broker appointment stayed): no unsigned appointment named on it that no other open file of the
 * importer's waits for, no request on it still open, and no brokerage still asked to take it on.
 */
function leftovers(what: string) {
  const waits = (imp: string, broker: string) => st.shipments.some((o) => o.id !== id && o.importer === imp && o.awaitingBroker === broker && !o.broker && !o.cancelled);
  for (const m of st.mandates) if (m.file === id && m.state === "pending" && !m.invitedBy && !waits(m.importer, m.broker)) problems.push(`${what}: the unsigned appointment of ${nm(m.broker)} named on it stays on ${nm(m.importer)}'s home`);
  for (const r of st.requests) if (r.shipment === id && r.state === "open") problems.push(`${what}: the request to ${nm(r.to)} on it stays open`);
  for (const x of st.shipments) if (x.id === id && x.awaitingBroker && !x.cancelled) problems.push(`${what}: ${nm(x.awaitingBroker)} is still asked to take it on`);
}
/**
 * Opened after the goods shipped (at sea, or arrived), the supplier is asked for its shipping documents at once, and its
 * step leads with them, not its proforma: the deal is behind it.
 */
function askedAtOnce() {
  const s = file();
  if ((pace !== "opened-arrived" && pace !== "opened-shipped") || !s.exporter) return;
  const inv = s.checklist.find((i) => i.type === "INV" && i.owner === s.exporter && isOpen(i));
  const asked = st.requests.filter((r) => r.shipment === id && r.to === s.exporter).flatMap((r) => r.keys);
  if (inv && !asked.includes(inv.key)) problems.push("opened after the goods shipped, the supplier isn't asked for its invoice at once");
  // (by the document asked, not its name: goods of no commercial value travel on an invoice named a proforma)
  const p = planOf(s.exporter), key = p?.primary && "key" in p.primary ? p.primary.key : undefined;
  if (s.checklist.find((i) => i.key === key)?.type === "PROFORMA") problems.push(`opened after the goods shipped, the supplier is told "${p!.title}" first`);
}
/**
 * The supplier on Sila hands its document request to its forwarder at origin, which sends its documents for it; or only
 * its packing list (or another of its documents), and sends the rest itself. As the file opens, or once the importer
 * names it on a file its broker opened.
 */
function handsOver() {
  const s = file(), to = { name: "Ningbo Ocean Link Logistics", email: "ops@oceanlink.example", country: s.origin.country };
  if (!s.exporter || turned) return;
  // (its documents are asked once it accepts the order, as the order says: it reads the order and accepts it first; a
  // supplier that hasn't answered hands nothing over, policy.ts offOrder)
  if ((pace === "seller-forwarder" || pace === "hands-some") && rules.canAcceptOrder(s, actor(s.exporter))) ofItsOwn(s.exporter, "reads the order and accepts it", () => COMMANDS.answerOrder(st, actor(s.exporter!), id, true));
  if (pace === "seller-forwarder") ofItsOwn(s.exporter, "hands its documents to its forwarder", () => COMMANDS.handOver(st, actor(s.exporter!), id, to));
  if (pace === "hands-some") {
    const own = s.checklist.filter((i) => i.owner === s.exporter && handable(s, i) && isOpen(i) && !i.doc);
    // (the packing list once the invoice is in and it is still owed: an invoice giving each line's packages and weights
    // stands for one still to send, графы 31, 35 и 38 ДТ, Решение КТС № 257; never the transport document, which goes
    // to whoever
    // books the carriage)
    const invoiced = s.checklist.some((i) => i.type === "INV" && !i.part && !!i.doc);
    const kept = own.filter((i) => !TRANSPORT_ITEMS.includes(i.type) && (i.type !== "PL" || invoiced));
    const one = kept.find((i) => i.type === "PL") ?? kept.find((i) => i.type === "COO") ?? kept.find((i) => i.type !== "INV") ?? kept[0];
    if (one) ofItsOwn(s.exporter, `hands its ${one.label.en.toLowerCase()} to its forwarder`, () => COMMANDS.handOver(st, actor(s.exporter!), id, to, [one.key]));
  }
  turned = !!file().handedTo?.length;
}
/** an act a party takes of its own accord, as a matter of course (a correction it knows of first): nobody tells it to */
function ofItsOwn(org: string, what: string, f: () => void) {
  recorded(org, what, f);
  snapshot(`${nm(org)}: ${what}`);
}
/** a turn a party takes of its own accord (sends a document back, declines, asks): nobody tells it to, once per walk */
function taking(org: string, what: string, f: () => void) {
  turned = true;
  opens(org);
  recorded(org, what, f);
  snapshot(`${nm(org)}: ${what}`);
}

/** an air waybill's number as IATA forms it: the airline's prefix, then a serial whose eighth digit is the first seven's
 * remainder by seven (or, the flawed turn's first air waybill, mistyped in its last digit; not a forwarder's house air
 * waybill, which it numbers itself with no check digit to catch the typo: manual run M1210 C-01) */
function awbNumber(k: number): string {
  const seven = String(1_000_000 + (k % 9_000_000)).slice(-7), right = Number(seven) % 7;
  const bad = pace === "flawed" && !once.has("refs-bad") && !houseBillExpected(st, file());
  if (bad) once.add("refs-bad");
  return `176-${seven}${bad ? (right + 3) % 10 : right}`;
}

function entered(type: string, part?: number): Entered {
  // (the transport document dated the day the goods shipped, and the health certificate issued by then once they have:
  // on a file opened after they arrived, or where the seller presents late, whenever they are sent)
  const s = file(), shippedOn = (s.shippedAtOpening || pace === "presents-late") && s.etd ? s.etd : undefined;
  const day = (shippedOn && (TRANSPORT.includes(type) || (type === "HEALTH" && Date.parse(shippedOn) <= now)) ? shippedOn : iso(now)).slice(0, 10), base = { number: type === "AWB" ? awbNumber(n) : `${type}-${n}`, date: day } as Entered;
  // (the turn: two invoices, each with half of every line the file opened with, as are their packing lists and
  // certificates of origin; the transport document carries all of it)
  const two = pace === "two-invoices" && s.checklist.some((i) => i.type === "INV" && !!i.part), half = two && ["INV", "PL", "COO"].includes(type) ? 2 : 1;
  // (or two suppliers in one shipment: each invoices its own goods, as do its packing list and certificate of origin, the
  // first the lines the file opened with, the second one of its own (food where the file has any: its certificates travel
  // as originals, sent by it); the transport document carries both, whichever of their documents comes first)
  const both = pace === "two-suppliers" && !!s.suppliers?.length, opening = s.opened ?? s.lines;
  const second = opening.find((l) => /^(0[1-9]|1\d|2[0-4])/.test(l.hs ?? "")) ?? opening[0];
  const own = both && ["INV", "PL", "COO"].includes(type) ? (part ? [second] : opening) : undefined;
  const lines = (two ? opening : own ?? s.lines).map((l) => ({ ...l, desc: l.desc ?? { en: "Goods" }, qty: 100 / half, unit: "pcs", unitPrice: 10, value: 1000 / half, netKg: 100 / half, grossKg: 110 / half, packages: 10 / half, origin: lineOrigin ?? s.origin.country,
    // (a vehicle's year of manufacture, which the law asks on its invoice: made last year)
    year: new Date(now).getUTCFullYear() - 1 }));
  const total = lines.reduce((x, l) => x + l.value, 0);
  // (the turn: the first version of each of the seller's documents carries a defect Sila's checks find, and its sender
  // puts it right; Sila sends back what it can't accept, and flags the rest)
  const owner = s.checklist.find((i) => i.type === type)?.owner;
  const flaw = pace === "flawed" && !once.has(`flaw-${type}`) && (owner === s.exporter || (TRANSPORT.includes(type) && s.billKind !== "ebl"));
  const planted = <T,>(x: T): T => { once.add(`flaw-${type}`); turned = true; return x; };
  const yearOn = iso(now + 365 * DAY).slice(0, 10), ranOut = iso(now - DAY).slice(0, 10);
  // (the walk where Sila's check holds the presentation: the invoice made out in euros, under a credit in dollars, until corrected)
  const euros = type === "INV" && (pace === "presents-as-is" || pace === "corrects-for-bank" || pace === "set-presented") && !once.has("inv-corrected");
  // (or, the turn, the supplier's first invoice states 90 of the first line, and leaves out the last of several: Sila's
  // check sends it back, and the supplier sends it put right)
  const off = type === "INV" && pace === "invoice-differs" && !once.has("inv-differs");
  if (off) { once.add("inv-differs"); turned = true; }
  // (each line's batch and its production and expiry dates on the invoice: food and perishable goods are identified by
  // them, ТР ТС 022/2011 ст. 4)
  const dated = type === "INV" ? lines.map((l) => ({ ...l, batch: "B-1", produced: iso(now - 30 * DAY).slice(0, 10), expires: iso(now + 365 * DAY).slice(0, 10) })) : lines;
  // (the exceptions, docs/build/FACTS-PLAN.md step 5: the supplier's first invoice puts all the goods in another country
  // than the file, or classifies them elsewhere in their heading, or prices them under the proforma's. What the checks
  // leave open is the importer's to settle: it takes the invoice's, or asks for a corrected one, which states the file's)
  const first = (k: string, when = true) => { const yes = type === "INV" && pace === k && when && !once.has(k); if (yes) once.add(k); return yes; };
  const elsewhere = first("origin-differs") ? (s.origin.country === "VN" ? "TH" : "VN") : undefined;
  const recoded = first("code-differs", s.lines.some((l) => !!SIBLING[l.hs ?? ""]));
  const cheaper = first("price-differs", !!s.checklist.find((i) => i.type === "PROFORMA" && !!i.doc));
  const stated = (off ? dated.map((l, i) => (i ? l : { ...l, qty: 90, value: 900 })).slice(0, Math.max(1, dated.length - 1)) : dated)
    .map((l) => ({ ...l, ...(elsewhere ? { origin: elsewhere } : {}), ...(recoded && SIBLING[l.hs ?? ""] ? { hs: SIBLING[l.hs!] } : {}), ...(cheaper ? { unitPrice: 9, value: l.qty * 9 } : {}) }));
  // (under a credit, the invoice made out to the importer by its legal name; or, the turn, to another buyer until corrected)
  const buyerName = type === "INV" && s.payment === "lc" ? (pace === "invoice-other-buyer" && !once.has("buyer-corrected") ? "Kolos Foods Co." : st.orgs[s.importer].name.en) : undefined;
  // (flawed: the first line's amount isn't its quantity times its price, its code is no line of the EAEU tariff (a code
  // with the same six digits would take the file's own), and the invoice states another Incoterms rule than the file's)
  if (type === "INV" && flaw) {
    const bad = planted(stated.map((l, i) => (i ? l : { ...l, value: l.value + 50, hs: "9999999999" })));
    return { ...base, currency: euros ? "EUR" : "USD", incoterm: s.incoterm.replace(/^[A-Z]{3}/, s.incoterm.startsWith("FOB") ? "CFR" : "FOB"), lines: bad, total: bad.reduce((x, l) => x + l.value, 0),
      ...(buyerName ? { buyerName } : {}) };
  }
  // (the invoice gives each line's origin, which its sender's signature certifies, and stands for the certificate of
  // origin; or, the turn, a line leaves it out, or it gives no line's packages and weights: ТК ЕАЭС ст. 29, Решение
  // Совета ЕЭК № 49 п. 23; графы 31, 35 и 38 ДТ, Решение КТС № 257)
  if (type === "INV" && (pace === "origin-uncertified" || pace === "invoice-undetailed")) turned = true;
  // (goods in bulk are weighed, not packed: their invoice states no packages or weights, the weight certificate does;
  // the walks' documents as real ones come, 13 November: D507)
  const given = type === "INV" && (pace === "invoice-undetailed" || s.bulk) ? stated.map((l) => ({ ...l, packages: 0, grossKg: 0, netKg: 0 }))
    : type === "INV" && pace === "origin-uncertified" ? stated.map((l, i) => (i ? l : { ...l, origin: "" })) : stated;
  // (the invoice states the marks on the packages, as a detailed invoice does: with each line's packages and weights, it
  // stands for the packing list; the turn's invoice without its packages and weights doesn't state them either)
  const marks = type === "INV" && pace !== "invoice-undetailed" ? { marks: `${st.orgs[s.importer]?.short.en.toUpperCase() ?? "IMPORTER"} / RUSSIA / ${s.id}` } : {};
  if (type === "INV" || type === "PROFORMA") return { ...base, ...marks, currency: euros ? "EUR" : "USD", incoterm: s.incoterm, lines: given, total: given.reduce((x, l) => x + l.value, 0),
    // (the turn: the account the proforma names, which the importer's transfer then misses)
    ...(type === "PROFORMA" && pace === "transfer-account" ? { payAccount: SELLER_ACCT } : {}), ...(buyerName ? { buyerName } : {}) } as Entered;
  // paid in advance: the transfer the importer sends against the proforma. How much is the sale's own terms: Sila asks
  // for no figure and checks none (the owner, 1 November)
  // (or, the turn, in euros, or into another account than the proforma's)
  if (type === "SETTLE" && s.payment === "advance") {
    if (pace === "transfer-currency" || pace === "transfer-account") turned = true;
    return { ...base, currency: pace === "transfer-currency" ? "EUR" : "USD", total,
      ...(pace === "transfer-account" ? { payAccount: OTHER_ACCT } : {}) };
  }
  // food's batch and expiry on the list, and the health certificate's reference to verify it: the law asks both
  // (flawed: the packing list states another gross weight than the invoice and the transport document)
  if (type === "PL") return { ...base, lines: lines.map((l) => ({ ...l, batch: "B-1", expires: iso(now + 365 * DAY).slice(0, 10), ...(flaw ? planted({ grossKg: 125 }) : {}) })) };
  // a certificate states how long it is in force, and a health certificate or a certificate of analysis the batches it is
  // for (flawed: one that has run out, for another batch than the packing list's)
  // (flawed: the certificate of origin gives another country of origin for the first line than the file and the invoice)
  if (type === "COO" && flaw) return { ...base, lines: planted(lines.map((l, i) => (i ? l : { ...l, origin: l.origin === "VN" ? "TH" : "VN" }))) };
  // (a health certificate sent before the packing list: only the batch is wrong, its dates right, so it is taken in and
  // caught once the packing list shows the batches; one returned for having run out comes back right in every way)
  if (type === "HEALTH") {
    const packedIn = !!docOf(st, s, "PL");
    if (flaw && !packedIn) once.add("flaw-HEALTH-batch");
    return { ...base, verifyRef: `V-${n}`, validUntil: flaw && packedIn ? ranOut : yearOn, covers: { batches: [flaw ? planted("B-9") : "B-1"] } };
  }
  // the weight certificate (a draft survey) of goods in bulk: each line's weights, and the cargo's (D507)
  if (type === "WEIGHT") return { ...base, validUntil: yearOn, lines: lines.map((l) => ({ ...l, packages: 0 })),
    netKg: lines.reduce((x, l) => x + (l.netKg ?? 0), 0), grossKg: lines.reduce((x, l) => x + (l.grossKg ?? 0), 0) } as Entered;
  // (a certificate of analysis sent before the packing list, as the health certificate: only its batch wrong)
  if (type === "COA" && flaw && !docOf(st, s, "PL")) { once.add("flaw-COA-batch"); return { ...base, validUntil: yearOn, covers: { batches: [planted("B-7")] } }; }
  // (a vehicle's: a type approval, ОТТС, buses brought in by the series)
  if (entryKind(type as DocType) === "certificate") return { ...base, validUntil: flaw ? planted(ranOut) : yearOn, ...(type === "COA" ? { covers: { batches: [flaw ? "B-7" : "B-1"] } } : {}), ...(type === "TYPE" ? { form: "otts" as const } : {}) };
  // the insurance: the sum insured (110 % of the invoice, or the 120 % a credit of its own terms asks), in dollars, its
  // cover effective from the planned shipment, over the voyage the transport document gives (or, the turn, issued after
  // loading and stating no such cover, until the seller has it corrected: UCP 600 Art. 28(e))
  if (type === "INSCERT" || type === "INSPOL") {
    const late = pace === "insurance-late" && !once.has("ins-corrected");
    // (from the day the goods were shipped, as the bank reads it: the on-board date, else the transport document's date)
    const tr = s.checklist.map((i) => (TRANSPORT.includes(i.type) && i.doc ? st.docs[i.doc] : undefined)).find(Boolean), shipped = tr ? boardedOn(tr) : undefined;
    return { ...base, currency: "USD", total: Math.round(total * (how.credit === "terms" ? 1.2 : 1.1)), ...(late ? {} : { effective: (shipped ?? iso(ETD)).slice(0, 10) }),
      ...(how.details && s.origin.locode ? { polCode: s.origin.locode } : {}), ...(how.details && POSTS[s.post].locode ? { podCode: POSTS[s.post].locode } : {}) };
  }
  // (flawed: the transport document names another consignee than the importer, its bank or the seller's own order).
  // A paper bill under a credit is made out to the shipper's order and endorsed through the banks, or to the order of
  // the credit's bank, which endorses it to the importer as it releases the documents: both common, so the walks take
  // one where the bank works on its account, the other where it works from its link. (A collecting bank isn't made
  // consignee without its prior agreement, URC 522 Art. 10(a): the shipper's order.)
  const carried = both ? opening.length + 1 : lines.length;
  if (TRANSPORT.includes(type)) return { ...base, consignee: flaw ? planted("dalprodukt") : s.payment === "lc" || s.payment === "cad"
    ? (s.billKind === "paper" ? (s.payment === "lc" && how.bank === "link" && s.bank ? s.bank : s.exporter) : s.bank ?? s.importer) : s.importer, grossKg: 110 * carried, pol: "Origin", pod: "Russia",
    // (bulk has no packages; its charter party bill says it is subject to the charter party)
    ...(s.bulk ? { charterParty: iso(AT - 20 * DAY).slice(0, 10) } : { packages: 10 * carried }),
    // (opened with its full details, the ports are picked from UN/LOCODE's list)
    ...(how.details && s.origin.locode ? { polCode: s.origin.locode } : {}), ...(how.details && POSTS[s.post].locode ? { podCode: POSTS[s.post].locode } : {}) };
  if (type === "LC") {
    // available with the seller's bank where the seller presents through it, else with any bank
    const plain = { ...base, currency: "USD", total: 100_000, latestShipment: iso(ETD + 10 * DAY).slice(0, 10), validUntil: iso(ETA + 30 * DAY).slice(0, 10), availableWith: how.sellerBank ? SELLER_BANK.name : "Any bank" };
    if (how.credit === "eucp") return { ...plain, rules: "EUCP LATEST VERSION" };
    // (a seller that presents short holds back a document the credit lists: the packing list, which a credit listing it
    // keeps on the file whatever the invoice gives, графы 31, 35 и 38 ДТ, Решение КТС № 257)
    if (pace === "presents-short" && how.credit !== "terms") return { ...plain, calls: ["INV", "PL", ...s.checklist.filter((i) => TRANSPORT.includes(i.type) || i.type === "INSCERT").map((i) => i.type)] as Entered["calls"] };
    if (how.credit !== "terms") return plain;
    // its own terms: 10 days to present, an "about" amount, 120% cover under CIF and CIP, and its own list of documents,
    // an inspection certificate among them (which goes on the seller's list)
    const tr = s.checklist.find((i) => TRANSPORT.includes(i.type))?.type, insured = /^(CIF|CIP)\b/.test(s.incoterm);
    return { ...plain, presentationDays: 10, tolerance: 10, ...(insured ? { cover: 120 } : {}), calls: ["INV", "PL", ...(tr ? [tr] : []), "COO", ...(insured ? ["INSCERT"] : []), "INSPECTION", "BENCERT"] as Entered["calls"] };
  }
  return base;
}
function submit(key: string, by?: string) {
  const it = file().checklist.find((i) => i.key === key)!, o = by ?? it.owner;
  // (the turn: the seller sends the last of its documents under the credit after the last day to present them)
  if (pace === "presents-late" && !once.has("late") && file().payment === "lc" && !file().bankSettled) {
    const calls = creditOf(st, file())?.calls;
    const left = file().checklist.filter((i) => i.owner !== file().importer && isOpen(i) && !i.doc && i.type !== "PROFORMA" && (!calls || calls.includes(i.type) || TRANSPORT.includes(i.type)) && (i.owner === file().exporter || TRANSPORT.includes(i.type)));
    const by = presentBy(st, file());
    if (by && left.length === 1 && left[0].key === key) { once.add("late"); now = Math.max(now, Date.parse(by) + 2 * DAY); dailyRound("two days after the last day to present under the credit"); }
  }
  if (pace === "shared-container" && TRANSPORT.includes(it.type) && o === file().forwarder) turned = true;
  // (the simulated runs: the document drawn as its sender's paper from what the sender states, and read by Sila's reader;
  // the walk sends what the sender states, test/sim-docs.ts)
  const stated = entered(it.type, it.part);
  if (SIM) throughDocument(st, file(), it.type, o, stated, config);
  doing(o, `sends the ${it.label.en}`, () => FORM.submitDocument(st, actor(o), id, key, { name: `${it.type}.pdf`, size: 1000, sha256: (n++).toString(16).padStart(64, "0") }, st.orgs[o].member ? "member" : "link",
    TRANSPORT.includes(it.type) ? { dates: { etd: (file().shippedAtOpening || pace === "presents-late") && file().etd ? file().etd! : iso(now), eta: file().eta ?? iso(ETA) }, ...(file().mode !== "land" && file().mode !== "rail" ? { agent: agentNamed() } : {}),
      // (the containers the bill lists, opened with its full details)
      ...(how.details && file().mode === "sea" && !file().bulk && pace !== "shared-container" ? { containers: boxes() } : {}) } : undefined, stated));
}

/** the containers a bill lists, each with its ISO 6346 check digit (or, the flawed turn's first bill, the first one
 * mistyped in it) */
function boxes(): string {
  const bad = pace === "flawed" && !once.has("refs-bad");
  if (bad) once.add("refs-bad");
  return ["MSKU123456", "TGHU765432"].map((x, i) => `${x}${(containerDigit(`${x}0`) + (bad && !i ? 3 : 0)) % 10}`).join(", ");
}

/** a document someone is told to send: sent, by the party told to */
/** the seller's last open document the credit calls for, while the transport document is still to come */
const holdsBack = (it: { type: string; owner: string }) => {
  const s = file(), calls: string[] = notIn(st, s, []), mine = (i: { type: string; owner: string }) => i.owner === s.exporter && i.type !== "INV" && !TRANSPORT.includes(i.type) && calls.includes(i.type);
  return mine(it) && s.checklist.filter((i) => mine(i) && isOpen(i)).length === 1 && s.checklist.some((i) => TRANSPORT.includes(i.type) && isOpen(i));
};

function sendTold(): boolean {
  for (const org of parties()) {
    const p = planOf(org), a = [p?.primary, p?.secondary].find((x) => x?.kind === "submit") as { kind: "submit"; key: string } | undefined;
    if (!p || (p.tone !== "do" && p.tone !== "fix") || !a) continue;
    // booking the carriage: the carrier issues its document once it has the goods, loaded on the day they leave
    if (p.offline && p.primary?.kind !== "submit" && now < Date.parse(file().etd ?? iso(ETD))) continue;
    const it = file().checklist.find((i) => i.key === a.key);
    if (!it || !isOpen(it) || refusals(submitBlockers(st, file(), actor(org), it)).length) { problems.push(`step ${step}: ${nm(org)} is told to send the ${it?.label.en ?? a.key}, which Sila refuses from it`); continue; }
    // (the seller that presents late dates its transport document the day the goods leave: it issues it once they have,
    // as a seller that issues its own does, by road or by rail under C terms)
    if (pace === "presents-late" && TRANSPORT.includes(it.type) && now < Date.parse(file().etd ?? iso(ETD))) continue;
    // (a seller that presents short holds its last document the credit calls for back until it has presented the rest,
    // sending its own transport document, where it has one, once the goods are loaded)
    if (pace === "presents-short" && !turned && org === file().exporter && holdsBack(it)) {
      const tr = file().checklist.find((i) => TRANSPORT.includes(i.type) && isOpen(i) && i.owner === org && !refusals(submitBlockers(st, file(), actor(org), i)).length);
      if (tr && now >= Date.parse(file().etd ?? iso(ETD))) { submit(tr.key, org); return true; }
      continue;
    }
    // (paid in advance without a document: the buyer pays at its bank and says so here, its transfer confirmation
    // never sent; the seller confirms what reached its account all the same)
    if (pace === "says-paid" && !turned && it.type === "SETTLE" && it.rule === "P-SETTLE" && rules.canMarkPaid(st, file(), actor(org))) {
      turned = true; doing(org, "says it has paid, without its bank's transfer confirmation", () => COMMANDS.markPaid(st, actor(org), id)); return true;
    }
    // (the broker that prepares early has the file before the seller's documents are all in: the seller sends them once
    // a broker has it, its invoice too, which may stand for the packing list, графы 31, 35 и 38 ДТ, Решение КТС № 257)
    if (pace === "prepares-early" && !turned && !file().broker && org === file().exporter && !["PROFORMA", "SETTLE"].includes(it.type) && !TRANSPORT.includes(it.type)) continue;
    // (the insurance certificate issued once the goods are loaded, the day after: a seller with its own transport
    // document sends that first, once the goods are loaded)
    if (pace === "insurance-late" && it.type === "INSCERT" && !once.has("ins-corrected")) {
      const shipped = file().checklist.map((i) => (TRANSPORT.includes(i.type) && i.doc ? st.docs[i.doc] : undefined)).find(Boolean);
      if (!shipped) {
        const tr = file().checklist.find((i) => TRANSPORT.includes(i.type) && isOpen(i) && i.owner === org && !refusals(submitBlockers(st, file(), actor(org), i)).length);
        if (tr && now >= Date.parse(file().etd ?? iso(ETD))) { submit(tr.key, org); return true; }
        continue;
      }
      now = Math.max(now, Date.parse(shipped.date) + DAY);
    }
    submit(it.key, org); return true;
  }
  return false;
}

/** what a party is told, in one line, for the checks below */
const toldLine = (org: string) => { const p = planOf(org); return p ? `${p.tone} | ${p.title}${p.primary ? ` ▶ ${act(p.primary)}` : ""}` : "(no step)"; };
const isDo = (org: string) => { const p = planOf(org); return !!p && (p.tone === "do" || p.tone === "fix"); };
const BL_FORM = (s: ReturnType<typeof file>, k: number) => ({ number: `EBL-${k}`, booking: `BK-${k}`, vessel: "MSC Aurora", voyage: "AR241E", pol: "Ningbo",
  // (a file opened once the goods had shipped, or presented late: loaded on the day it sailed, before it arrived)
  onBoard: (s.shippedAtOpening || pace === "presents-late") && s.etd ? s.etd : iso(ETD), eta: s.eta ?? iso(ETA),
  // (opened with its full details: the port picked from UN/LOCODE's list, and the originals it is issued in)
  ...(how.details ? { polCode: "CNNBO" } : {}),
  // (under two invoices, the goods the file opened with: each invoice has half of them)
  goods: (pace === "two-invoices" ? s.opened ?? s.lines : s.lines).map((l) => ({ desc: l.desc?.en ?? "Goods", packages: 10, kind: "cartons", grossKg: 110, cbm: 2, hs: (l.hs ?? "940542").slice(0, 6) })),
  // (consolidated in a shared container: none of their own)
  ...(pace === "shared-container" ? { containers: [], shared: true } : { containers: [{ no: "TCLU1234568", seal: "SL0042" }] }) });

/**
 * The eBL, as the parties work it in Sila: the supplier names the line (where the bill is its own), the line or the
 * forwarder drafts it from the file and sends it to the shipper to check, issues it once the goods are on board, each
 * holder passes title on as the file's path has it, and the importer surrenders it for the delivery order. Each act is
 * taken by the party it falls to; where that party's step doesn't lead to it, the gap is recorded.
 */
function eblMove(): boolean {
  const s = file();
  if (s.billKind !== "ebl") return false;
  const it = s.checklist.find((i) => i.type === "BL" || i.type === "EBL");
  const issuer = (o?: string) => !!o && (st.orgs[o]?.kind === "carrier" || st.orgs[o]?.profile === "forwarder");
  const shipper = st.orgs[s.exporter]?.name.en ?? "", elsewhere = ["ebl-from-platform", "ebl-attached", "ebl-from-carrier", "ebl-carrier-paper"].includes(pace);
  // an eBL its carrier issues outside Sila's own issuing, once the goods are on board: on another platform, reaching the
  // importer from there (placed on its file where it names the file's supplier, else among its eBLs to attach); or from
  // the carrier's own system, connected to Sila, to the supplier
  if (elsewhere && !turned && it && isOpen(it) && !s.bl && it.owner === s.exporter && now >= Date.parse(s.etd ?? iso(ETD))) {
    turned = true;
    if (pace === "ebl-from-carrier" || pace === "ebl-carrier-paper") {
      const r = COMMANDS.eblIssuedByCarrier(st, null, "pearl", { number: `PRL-${step}`, holder: s.exporter, td: tdOf(`td-pearl-${step}`), toOrder: true, issuedAt: iso(now), shipper, vessel: "Pearl Star", voyage: "PS118E", containers: ["PRLU1234563"], packages: 10 * s.lines.length, grossKg: 110 * s.lines.length, ...(pace === "ebl-from-carrier" ? { eta: iso(now + 20 * DAY) } : {}) });
      if (!r) problems.push(`step ${step}: the eBL ${nm("pearl")} issued from its own system to ${nm(s.exporter)} was refused`);
      snapshot(`${nm("pearl")}: issues the eBL from its own system to ${nm(s.exporter)}`);
    } else {
      const r = COMMANDS.receiveEbl(st, null, fromWave(s.importer, `ONEY-${step}`, pace === "ebl-attached" ? "Ningbo Global Export Co" : shipper, tdOf(`td-wave-${step}`), s.lines.length, pace === "ebl-attached" ? undefined : iso(now + 20 * DAY)));
      if (!r) problems.push(`step ${step}: the eBL from WAVE was refused for ${nm(s.importer)}`);
      if (pace === "ebl-attached" && r) extra = r;
      snapshot(`WAVE: the eBL ${nm(s.exporter)} holds there passes to ${nm(s.importer)} on Sila`);
    }
    return true;
  }
  // (one Sila couldn't place on one file: its holder attaches it here, as its step says; one that named another shipper,
  // the importer attaches of its own accord, from the notice it had)
  for (const org of [s.importer, s.exporter]) {
    const p = planOf(org), loose = Object.values(st.docs).find((d) => d.type === "EBL" && !d.shipment && d.ebl?.holder === org);
    if (loose && p?.primary?.kind === "link" && p.primary.href === "/trade/documents/") { doing(org, `attaches eBL ${loose.number} to this file`, () => COMMANDS.attachEbl(st, actor(org), loose.id, id)); return true; }
  }
  if (pace === "ebl-attached" && extra && st.docs[extra] && !st.docs[extra].shipment) { ofItsOwn(s.importer, "attaches the eBL it received to this file", () => COMMANDS.attachEbl(st, actor(s.importer), extra, id)); return true; }
  // the supplier owes the bill (it books the carriage): it names the line, which issues it
  // (when its step says so: what it is told first, as accepting the order, comes first; never told, the walk sticks)
  if (!elsewhere && it && isOpen(it) && !s.bl && it.owner === s.exporter && isActionable(it, s, now) && !heldBack(st, s, it) && /line|issue/i.test(`${planOf(s.exporter)?.title} ${planOf(s.exporter)?.body}`)) {
    doing(s.exporter, "names the line that issues the eBL", () => COMMANDS.askLine(st, actor(s.exporter), id, lineFor()));
    return true;
  }
  // the line or forwarder drafts it from the file and sends it to the shipper to check (once Sila has verified both)
  if (it && isOpen(it) && !s.bl && issuer(it.owner) && isActionable(it, s, now) && !heldBack(st, s, it) && !/verif/i.test(planOf(it.owner)?.title ?? "")) {
    const p = planOf(it.owner);
    if (!isDo(it.owner) || !/eBL|bill of lading/i.test(p?.title ?? "") || (p?.primary?.kind === "submit")) problems.push(`step ${step}: ${nm(it.owner)} issues the eBL, but is told "${toldLine(it.owner)}"`);
    doing(it.owner, "drafts the eBL from the file and sends it to the shipper to check", () => {
      COMMANDS.startBl(st, actor(it.owner), id, "form");
      COMMANDS.saveBl(st, actor(it.owner), id, { ...BL_FORM(file(), n++), ...(pace === "straight" ? { consignee: file().importer, toOrder: false } : {}) });
      if (pace === "shared-container" && it.owner === file().forwarder) turned = true;
      COMMANDS.sendBlForCheck(st, actor(it.owner), id);
    });
    return true;
  }
  const bl = file().bl;
  // a draft sent back to revise (the goods changed under it): its issuer redrafts it from the file and sends it to check again
  if (bl && bl.state === "changes" && !bl.doc && isDo(bl.issuer)) {
    doing(bl.issuer, "revises the draft eBL from the file and sends it to the shipper to check again", () => {
      COMMANDS.saveBl(st, actor(bl.issuer), id, { goods: BL_FORM(file(), n++).goods });
      COMMANDS.sendBlForCheck(st, actor(bl.issuer), id);
    });
    return true;
  }
  if (bl && bl.state === "checking" && isDo(bl.shipper) && /draft/i.test(planOf(bl.shipper)?.title ?? "")) {
    doing(bl.shipper, "approves the draft eBL", () => COMMANDS.answerBl(st, actor(bl.shipper), id, true));
    return true;
  }
  // an eBL a bank refused, returned to the seller: it asks the issuer to amend it, when its step says so
  if (bl?.doc && !bl.amend && isDo(file().exporter) && /^Ask .+ to amend the eBL$/.test(planOf(file().exporter)?.title ?? "")) {
    doing(file().exporter, "asks for the eBL to be amended", () => COMMANDS.askAmendment(st, actor(file().exporter), id, "Show the credit number"));
    return true;
  }
  // an amendment its holder asked: the issuer amends the bill and reissues it, the holder keeping it
  if (bl?.amend && bl.doc) {
    if (!isDo(bl.issuer) || !/^Amend/.test(planOf(bl.issuer)?.title ?? "")) problems.push(`step ${step}: an amendment to the eBL waits for ${nm(bl.issuer)}, but it is told "${toldLine(bl.issuer)}"`);
    doing(bl.issuer, "amends the eBL as asked and reissues it", () => { COMMANDS.saveBl(st, actor(bl.issuer), id, { voyage: "AR250E" }); COMMANDS.issueBl(st, actor(bl.issuer), id, "ebl", true); });
    return true;
  }
  if (bl && bl.state === "approved" && !bl.doc) {
    // issued once the goods are on board (a file opened once they had shipped: on board already)
    const sailed = (file().shippedAtOpening || pace === "presents-late") && file().etd ? Date.parse(file().etd!) : ETD;
    if (now < sailed) return false;
    if (!isDo(bl.issuer) || !/issue/i.test(planOf(bl.issuer)?.title ?? "")) problems.push(`step ${step}: the approved draft waits for ${nm(bl.issuer)} to issue it, but it is told "${toldLine(bl.issuer)}"`);
    doing(bl.issuer, "issues the eBL, naming the agent at the port", () => COMMANDS.issueBl(st, actor(bl.issuer), id, "ebl", true, agentNamed()));
    return true;
  }
  // surrendered, or paper asked: the line or its agent it was asked of answers when its step says so
  const asked = file().docs.map((d) => st.docs[d]).find((d) => d?.ebl?.state === "surrendering" && !!d.ebl.ask);
  if (asked?.ebl?.ask) {
    const { to, why } = asked.ebl.ask, p = planOf(to);
    if (p?.tone !== "do" || !/surrender|paper/i.test(p.title)) problems.push(`step ${step}: ${nm(to)} is asked to take the eBL back, but is told "${toldLine(to)}"`);
    doing(to, why === "paper" ? "issues paper originals in place of the eBL" : "accepts the eBL's surrender", () => COMMANDS.answerSurrender(st, actor(to), id, asked.id, true));
    return true;
  }
  // what another platform, or the carrier's own system, answers for an eBL that left Sila: taken (held there, or the
  // surrender accepted) or refused (back with its holder); and the eBL a party there passes back to the importer on Sila
  const out = file().docs.map((d) => st.docs[d]).find((d) => d?.ebl?.state === "transferring");
  if (out?.ebl) {
    const surrender = out.ebl.dcsa?.purpose === "surrender", take = surrender || pace !== "ebl-away-refused";
    ofItsOwn("WAVE", take ? (surrender ? "the carrier there takes the surrender" : `${out.ebl.dcsa?.to?.name} takes the eBL there`) : "refuses the eBL: it can't take it for that party",
      () => COMMANDS.eblAnswered(st, null, out.id, take, take ? (surrender ? "SURR" : "RECE") : "BENV", take && !surrender ? `td-away-${step}` : undefined));
    return true;
  }
  const back = file().docs.map((d) => st.docs[d]).find((d) => d?.ebl?.state === "surrendering" && !!d.ebl.dcsa?.api);
  if (back?.ebl) { ofItsOwn(back.ebl.carrier, back.ebl.dcsa?.asked === "paper" ? "takes the eBL back in its own system and issues paper originals" : "accepts the surrender in its own system", () => COMMANDS.surrenderAnswered(st, null, back.id, true)); return true; }
  const there = file().docs.map((d) => st.docs[d]).find((d) => d?.ebl?.state === "elsewhere");
  if (there?.ebl?.dcsa && pace === "ebl-away-back") { const td = there.ebl.dcsa.td; ofItsOwn("WAVE", `${there.ebl.dcsa.to?.name} transfers the eBL back to ${nm(s.importer)} on Sila`, () => COMMANDS.receiveEbl(st, null, fromWave(s.importer, there.number ?? "", shipper, td, s.lines.length))); return true; }
  const e = file().docs.map((d) => st.docs[d]).find((d) => d?.ebl?.state === "active");
  if (!e?.ebl) return false;
  const holder = e.ebl.holder, s2 = file();
  // its holder sends it to a party on another platform: refused there; or (the seller, paid outside the banks) taken
  // there, and transferred back to the importer on Sila
  if ((pace === "ebl-away-refused" || (pace === "ebl-away-back" && holder === s2.exporter)) && !turned && rules.canSendEblAway(st, actor(holder), e)) {
    taking(holder, `sends the eBL to ${WAVE_PARTY.name} on ${WAVE_PARTY.platform}`, () => COMMANDS.sendEblAway(st, actor(holder), id, e.id, WAVE_PARTY)); return true;
  }
  const dlv = s2.checklist.find((i) => i.type === "DO" && isOpen(i));
  // the importer surrenders it for the delivery order once the goods are in
  if (holder === s2.importer) {
    // (one the carrier issued from its own system: paper originals asked of it in its place)
    const d = e.ebl.dcsa;
    if (pace === "ebl-carrier-paper" && d?.api && !once.has("paper")) { once.add("paper"); taking(holder, "asks the carrier for paper originals in place of the eBL", () => COMMANDS.askSurrender(st, actor(holder), id, e.id, "paper")); return true; }
    if (!dlv || now < arrival()) return false;
    const p = planOf(holder);
    if (p?.primary?.kind !== "surrender" && p?.secondary?.kind !== "surrender") problems.push(`step ${step}: ${nm(holder)} holds the eBL with the goods in, but is told "${toldLine(holder)}"`);
    // (as its screen sends it: to the carrier's own system, to the carrier on its platform, or to the agent or line on Sila)
    doing(holder, d?.api ? "asks the carrier to take the eBL back for delivery" : d?.carrier ? `surrenders the eBL to ${d.carrier.name} on ${d.carrier.platform}` : "surrenders the eBL for the delivery order",
      () => (d?.api ? COMMANDS.askSurrender(st, actor(holder), id, e.id, "delivery") : d?.carrier ? COMMANDS.surrenderElsewhere(st, actor(holder), id, e.id) : COMMANDS.surrenderEbl(st, actor(holder), id, e.id)));
    return true;
  }
  // a holder before the importer passes it on, when its step says so
  const next = titleNextNow(st, s2, e.ebl, e.consignee).find((x) => x.expected)?.to;
  const p = planOf(holder);
  const says = !!p && (p.tone === "do" || p.tone === "fix") && (/eBL/.test(`${p.title} ${p.body}`) || (p.primary?.kind === "link" && p.primary.href.includes("#titles")));
  if (says && next) {
    const bank = st.orgs[holder]?.kind === "bank";
    // (against acceptance, the bank endorsing it to the importer gives the draft's maturity: the tenor's, or, the turn, five
    // days past it)
    const tenor = s2.collection === "da" && bank && next === s2.importer ? maturityFrom(st, s2, iso(now)) : undefined;
    const other = pace === "maturity-differs" && !!tenor && !turned;
    const maturity = s2.collection === "da" ? (other ? iso(Date.parse(tenor!) + 5 * DAY) : tenor ?? iso(Math.max(now, arrival()) + 60 * DAY)) : undefined;
    (other ? taking : doing)(holder, other ? `passes the eBL to ${nm(next)}, the draft maturing other than the tenor gives` : `passes the eBL to ${nm(next)}`, () => COMMANDS.transferEbl(st, actor(holder), id, e.id, next, bank ? `QB-T${step}` : "", "", true, maturity));
    return true;
  }
  return false;
}

const PDF = (name: string) => ({ name, size: 48_000, sha256: (n++).toString(16).padStart(64, "0"), mime: "application/pdf" });
/** what a company new to Sila gives with each of its papers */
const PAPER: Record<string, Entered> = { CR: { number: "1127847445120", validUntil: iso(AT + 400 * DAY) } as Entered, SIG: { number: "SIG-2026-118" } as Entered };
/**
 * Sila's verification, where an eBL passes only between companies Sila has verified: a company new to Sila gives what
 * verifies it when its step says so (a supplier abroad its checklist; one in Russia registers from its link and gives its
 * papers), Sila's checks run on a supplier's application, and Sila's reviewer checks each paper with its issuer and decides.
 */
function verifyMove(): boolean {
  for (const org of parties()) {
    const o = st.orgs[org], p = planOf(org);
    // (a company verified from its link registers there before it passes an eBL on: its step says so, R22b)
    if (o && p?.tone === "do" && /^Register on Sila/.test(p.title) && !o.member) { doing(org, "registers from its link", () => COMMANDS.claimAccount(st, actor(org), org, "Operations desk")); return true; }
    if (!o || o.verified === "verified" || !p || (p.tone !== "do" && p.tone !== "fix")) continue;
    if (/^Verify your company on Sila/.test(p.title) && o.kyb && !o.kyb.given) {
      // (given from a link, Sila carries where it stands to the supplier's other files: api.ts)
      doing(org, "gives what verifies it, on its link", () => { COMMANDS.giveKyb(st, actor(org), { registryNo: "91330212MA2H000077", authority: "Market Regulation Administration", signatory: "Li Na", title: "Legal representative", iban: "6222 0210 0112 3456 777", bank: "Bank of Ningbo, BKNBCN2N" }, PDF("extract.pdf"), PDF("letter.pdf")); if (!o.member) COMMANDS.kybCarried(st, null, org); });
      return true;
    }
    // (refused: it gives again, with what was wrong put right)
    if (/^Sila couldn't verify your company/.test(p.title) && o.kyb) {
      doing(org, "gives what verifies it again, corrected", () => { COMMANDS.giveKyb(st, actor(org), { registryNo: "91330212MA2H000077", authority: "Market Regulation Administration", signatory: "Li Na", title: "Legal representative", iban: "6222 0210 0112 3456 777", bank: "Bank of Ningbo, BKNBCN2N" }, PDF("extract-2.pdf")); if (!o.member) COMMANDS.kybCarried(st, null, org); });
      return true;
    }
    if (/^Register on Sila/.test(p.title) && !o.member) { doing(org, "registers from its link", () => COMMANDS.claimAccount(st, actor(org), org, "Operations desk")); return true; }
    // a brokerage new to Sila completes its registration with its company's papers before it answers
    if (/finish registering$/.test(p.title) && o.member) {
      doing(org, "adds its company's papers", () => { for (const t of rules.papersMissing(st, org)) COMMANDS.addPaper(st, actor(org), t, PDF(`${t}.pdf`), PAPER[t] ?? ({ number: `${t}-1`, validUntil: iso(AT + 400 * DAY) } as Entered), t === "SIG" ? { signatories: ["Grigory Zvezdin"] } : t === "CARRIAGE" ? { code: "ASLU" } : undefined); });
      return true;
    }
    if (/^Complete your verification on Sila/.test(p.title) && o.member && !o.kyb) {
      doing(org, "gives its company's papers", () => { for (const t of papersFor(o)) COMMANDS.addPaper(st, actor(org), t, PDF(`${t}.pdf`), PAPER[t] ?? ({ number: `${t}-1` } as Entered), t === "SIG" ? { signatories: ["Operations desk"] } : t === "CARRIAGE" ? { code: "ASLU" } : undefined); });
      return true;
    }
  }
  // Sila's team opens a bank's account where an eBL waits for it: the bank got in touch, and its first person opens it
  const s = file();
  for (const bank of [s.sellerBank, s.bank]) {
    if (!bank || st.orgs[bank]?.verified === "verified" && st.orgs[bank]?.member) continue;
    if (!parties().some((o) => /account on Sila/.test(planOf(o)?.title ?? ""))) continue;
    COMMANDS.addPersonAt(st, actor("sila"), bank, { name: "Trade finance desk", email: `tf@${bank}.example` });
    snapshot(`Sila's team opens ${owns(nm(bank))} account`);
    return true;
  }
  // Sila's reviewer checks a power of attorney recorded for someone at a party, with customs
  const lic = st.verifications.find((x) => x.state === "pending_review" && !!x.person && parties().includes(x.org));
  if (lic) { COMMANDS.decideVerification(st, actor("sila"), lic.id, true, "Checked with customs"); snapshot(`Sila's reviewer checks ${owns(st.people[lic.person!]?.name.en ?? "")} power of attorney`); return true; }
  // Sila: its checks on a supplier's application (the server's, once the extract is read), then its reviewer's decision
  const v = st.verifications.find((x) => x.state === "pending_review" && !x.person && parties().includes(x.org) && applicationComplete(st, x));
  if (!v) return false;
  const o = st.orgs[v.org], sila = actor("sila");
  if (o.kyb?.given && o.kyb.checks.registry.state !== "ok") {
    COMMANDS.diligenced(st, null, o.id, { checks: [{ key: "papers", state: "clear", at: iso(now), source: { en: "" }, note: { en: "" }, read: [] }], extract: { read: true, number: true, name: true, signatory: true }, letter: { read: true, account: true, name: true } } as never);
    snapshot(`Sila's checks run on ${owns(nm(o.id))} application`);
    return true;
  }
  for (const c of handChecks(st, v)) if (!c.done) COMMANDS.checkByHand(st, sila, v.id, c.key);
  // (or refuses it once: what it gave doesn't verify it, and it gives again)
  if (pace === "verification-refused" && !turned && o.kyb) {
    turned = true;
    COMMANDS.decideVerification(st, sila, v.id, false, "The registry extract doesn't name the signatory");
    snapshot(`Sila's reviewer refuses ${owns(nm(o.id))} application`);
    return true;
  }
  COMMANDS.decideVerification(st, sila, v.id, true, highOn(st, v) ? "Checked with its issuer" : "", o.kyb ? "maker" : undefined);
  snapshot(`Sila's reviewer verifies ${nm(o.id)}`);
  return true;
}

/** the next step anyone can take, in the order the file runs; false when nothing is left */
const move = () => cached(moveOnce);
function moveOnce(): boolean {
  const s = file();
  // a cancelled (or deleted) file is at its end: nothing more is done on it
  if (!s || s.cancelled) return false;
  // (whoever stands for the importer: its broker on a client's file it runs off Sila, view.ts)
  const imp = importerSide(st, s);
  // ---- the turns taken on the file as a whole: deleted as it opens; cancelled at a stage; its details corrected; the
  // sailing moved; its parties writing to each other
  if (pace === "deleted" && !turned) { turned = true; COMMANDS.deleteShipment(st, actor(s.createdBy), id); log.push(`[${++step}] ${nm(s.createdBy)}: deletes the file`); return false; }
  // (in a sandbox, Sila's staff clear every file once the supplier's first document is in: trying Sila starts again)
  const started = s.checklist.some((i) => i.owner === s.exporter && !!i.doc);
  if (pace === "files-cleared" && !turned && started) {
    turned = true; setEnv({ sandbox: true });
    try { COMMANDS.clearFiles(st, actor("sila"), "Starting the trial again"); } finally { setEnv({ sandbox: false }); }
    log.push(`[${++step}] Sila: clears every file in the sandbox`); return false;
  }
  // an eBL issued on the file is title to goods on board: cancelling the sale doesn't end it, and the file can't be
  // closed until it does (the owner, 5 November)
  if (pace === "cancel-ebl" && !turned && eblLive(st, s) && !isDeclared(s) && !rules.bankHolds(st, s) && !s.creditCancel) {
    turned = true;
    let code = "";
    try { COMMANDS.cancelShipment(st, actor(imp), id, "The order fell through", paidBack(st, id)); } catch (e) { code = (e as { code?: string }).code ?? ""; }
    if (code !== "ebl_live") problems.push(`step ${step}: ${nm(imp)} closed the file while its eBL was live (${code || "closed"})`);
    log.push(`[${++step}] ${nm(imp)}: can't close the file while its eBL is live`); return true;
  }
  const stage: Partial<Record<Pace, boolean>> = { "cancel-at-opening": true, "cancel-shared": atCustoms(s), "cancel-drafted": s.declaration.state === "draft", "cancel-arrived": hasArrived(s, now) };
  // the goods here for the importer to clear: calling the deal off is refused, and the file runs to its end (the owner,
  // 6 November: they are cleared, sent back or given up to customs, which closing the file doesn't change)
  if (stage[pace] && !turned && !isDeclared(s) && !rules.bankHolds(st, s) && !eblLive(st, s) && !s.creditCancel && rules.goodsHere(st, s)) {
    turned = true;
    let code = "";
    try { COMMANDS.cancelShipment(st, actor(imp), id, "The order fell through", paidBack(st, id)); } catch (e) { code = (e as { code?: string }).code ?? ""; }
    if (code !== "arrived") problems.push(`step ${step}: ${nm(imp)} closed the file once its goods were here (${code || "closed"})`);
    if (rules.canClose(st, s, actor(imp))) problems.push(`step ${step}: ${nm(imp)} is offered "Close this file" once its goods are here`);
    log.push(`[${++step}] ${nm(imp)}: can't close the file once its goods are here`); return true;
  }
  if (stage[pace] && !turned && !isDeclared(s) && !rules.bankHolds(st, s) && !eblLive(st, s) && !s.creditCancel) { taking(imp, `cancels the file (${pace.replace("cancel-", "")})`, () => COMMANDS.cancelShipment(st, actor(imp), id, "The order fell through", paidBack(st, id))); return true; }
  const proforma0 = s.checklist.find((i) => i.type === "PROFORMA");
  const before = !proforma0 || !proforma0.doc, transportIn = s.checklist.some((i) => TRANSPORT.includes(i.type) && !!i.doc);
  // the goods corrected once the supplier's proforma lists them (another line), before its invoice (with nothing sold, no
  // proforma comes first: before the invoice)
  if (pace === "corrects-goods" && !turned && (!before || s.payment === "ncv") && !s.checklist.some((i) => i.type === "INV" && !!i.doc)) {
    const extra = s.lines.some((l) => l.hs === "0201300004") ? "9405420039" : "0201300004";
    taking(imp, "adds a line to the goods", () => COMMANDS.correctDetails(st, actor(imp), id, { codes: [...s.lines.map((l) => l.hs!), extra] })); return true;
  }
  // the transport document covers two invoices: the importer adds the second, with its packing list, once the supplier is
  // asked for the first and before it sends it (the second goes on the same request, and the supplier is told)
  const inv1 = s.checklist.find((i) => i.type === "INV" && !i.part && !i.question);
  if (pace === "two-invoices" && !turned && inv1 && !inv1.doc && st.requests.some((r) => r.shipment === id && r.to === inv1.owner && r.state === "open" && r.keys.includes(inv1.key)) && s.declaration.state === "not_ready") {
    taking(imp, "adds a second invoice", () => COMMANDS.addInvoice(st, actor(imp), id)); return true;
  }
  // the goods' lines reclassified once the supplier's invoice lists them, before the declaration is prepared: each keeps
  // its line on the invoice, with its new code
  if (pace === "corrects-codes" && !turned && s.checklist.some((i) => i.type === "INV" && !!i.doc) && s.declaration.state === "not_ready" && s.lines.some((l) => !!RECLASS[l.hs ?? ""])) {
    taking(imp, "corrects the goods' codes", () => COMMANDS.correctDetails(st, actor(imp), id, { codes: s.lines.map((l) => RECLASS[l.hs!] ?? l.hs!) })); return true;
  }
  // the payment changed before the deal stands (the proforma in): open account and advance swap, D/P and D/A, a credit not
  // yet asked for becomes open account
  // (goods of no commercial value become a sale only while the supplier has sent nothing: after, the sale is a file of its own)
  if (pace === "corrects-payment" && !turned && before && !s.checklist.some((i) => i.type === "LC" && !!i.doc) && (s.payment !== "ncv" || !started)) {
    if (s.payment === "ncv") ncvUntil = step;
    const c = s.payment === "open" ? { payment: "advance" as const } : s.payment === "advance" ? { payment: "open" as const } : s.payment === "cad" ? { payment: "cad" as const, collection: s.collection === "dp" ? "da" as const : "dp" as const } : { payment: "open" as const };
    taking(imp, `changes the payment (${c.payment}${"collection" in c ? ` ${c.collection}` : ""})`, () => COMMANDS.correctDetails(st, actor(imp), id, c)); return true;
  }
  // how the goods travel, stated after opening by the party contracting the carriage, before the transport document is in:
  // the seller under C and D terms, the forwarder issuing the document, or the importer
  if (pace === "carriage-stated" && !turned && !transportIn) {
    const t = s.checklist.find((i) => TRANSPORT.includes(i.type));
    const who = sellerCarries(s.incoterm) ? s.exporter : t && t.owner !== s.exporter && st.orgs[t.owner] ? t.owner : imp;
    if (st.orgs[who] && rules.canSetCarriage(st, s, actor(who))) { taking(who, s.mode === "sea" ? "says the goods go in bulk on a chartered vessel" : "says the goods go under one multimodal bill from origin", () => COMMANDS.setCarriage(st, actor(who), id, s.mode === "sea" ? { bulk: true } : { multimodal: true })); return true; }
  }
  // the importer moves the goods from sea to air before the bill is in
  if (pace === "mode-moved" && !turned && !transportIn && s.mode === "sea" && !(s.payment === "lc" && creditOf(st, s))) { taking(imp, "moves the goods to air freight", () => COMMANDS.setCarriage(st, actor(imp), id, { mode: "air", post: "airport" })); return true; }
  // a telex release agreed with the supplier after opening, before the bill is in
  if (pace === "telex-agreed" && !turned && !transportIn) { taking(imp, "agrees a telex release with the supplier", () => COMMANDS.correctDetails(st, actor(imp), id, { telex: true })); return true; }
  // the country of origin corrected before the invoice and the certificate of origin are in
  if (pace === "corrects-origin" && !turned && s.declaration.state === "not_ready" && !s.checklist.some((i) => (i.type === "INV" || i.type === "COO") && !!i.doc)) {
    const to = s.origin.country === "IN" ? "VN" : "IN";
    taking(imp, `corrects the country of origin (${to})`, () => COMMANDS.correctDetails(st, actor(imp), id, { origin: to })); return true;
  }
  // a document the law doesn't require, asked of the supplier once it is named
  if (pace === "asks-extra" && !turned && st.orgs[s.exporter] && !s.checklist.some((i) => i.type === "INSPECTION")) { taking(imp, "asks the supplier for an inspection certificate", () => COMMANDS.askDocument(st, actor(imp), id, "INSPECTION", s.exporter)); return true; }
  // the parties ask each other for what each holds (the owner, 31 October): the importer a company not on the file, by
  // its e-mail (an inspection company at origin), the supplier the importer, the broker the importer, the forwarder the
  // supplier; each as soon as it is on the file, while the file is still to be declared
  if (pace === "asks-around" && st.orgs[s.exporter] && s.declaration.state === "not_ready") {
    const asks: [string | undefined, DocType, string | NewParty, string][] = [
      [imp, "INSPECTION", { name: "Origin Inspection Services", email: "ops@origin-inspection.example", country: s.origin.country }, ""],
      [s.exporter, "OTHER", imp, "Copy of the warehouse lease"],
      [s.broker, "OTHER", imp, "Product catalogue"],
      [s.forwarder, "OTHER", s.exporter, "Shipper's letter of instruction"],
    ];
    for (const [by, type, from, name] of asks) {
      const k = `ask-${name || type}`;
      if (!by || !st.orgs[by] || once.has(k) || !rules.canAskDocument(st, s, actor(by)) || (typeof from === "string" && (!st.orgs[from] || from === by))) continue;
      once.add(k); turned = true;
      taking(by, `asks ${typeof from === "string" ? nm(from) : from.name} for the ${name || "inspection certificate"}`, () => COMMANDS.askDocument(st, actor(by), id, type, from, name)); return true;
    }
    // and what came in is shared on (the owner, 31 October): the broker its catalogue with the forwarder, as its asker;
    // the importer the licence copy it sent the supplier with its broker, as its sender
    const shares: [string | undefined, string, string | undefined][] = [[s.broker, "Product catalogue", s.forwarder], [imp, "Copy of the import licence", s.broker]];
    for (const [by, name, to] of shares) {
      const it = s.checklist.find((i) => i.addedBy === "asked" && i.label.en === name && !!i.doc), k = `share-${name}`;
      if (!by || !to || !it || once.has(k) || !st.orgs[by] || !rules.shareTargets(st, s, actor(by), it).includes(to)) continue;
      once.add(k);
      taking(by, `shares the ${name.charAt(0).toLowerCase()}${name.slice(1)} with ${nm(to)}`, () => COMMANDS.shareAsk(st, actor(by), id, it.key, [to])); return true;
    }
  }
  // on a file its broker opened, the importer asks its bank for the financing itself, once its supplier is named
  if (pace === "trust-receipt" && !s.financing && s.exporter && rules.canAskFinancing(st, s, actor(imp))) {
    ofItsOwn(imp, "asks its bank for the financing", () => COMMANDS.askFinancing(st, actor(imp), id, "trust_receipt")); return true;
  }
  // the importer's bank decides the financing asked, once it has the file
  if (pace === "trust-receipt" && s.bank && st.orgs[s.bank] && rules.canAnswerFinancing(st, s, actor(s.bank)) && isDo(s.bank)) {
    const bk = s.bank;
    doing(bk, "grants the financing", () => COMMANDS.answerFinancing(st, actor(bk), id, true, `FIN-${n++}`, iso(now + 120 * DAY))); turned = true; return true;
  }
  // goods from a second supplier, loaded with the first's: the importer adds its invoice, then has it send a certificate
  // its goods need
  if (pace === "two-suppliers" && !turned && st.orgs[s.exporter] && rules.canAddSupplier(st, actor(imp), s)) {
    taking(imp, "adds a second supplier's invoice", () => COMMANDS.addInvoice(st, actor(imp), id, { name: "Yiwu Sunrise Trading Co., Ltd.", email: "sales@sunrise-trading.example", country: s.origin.country })); return true;
  }
  const cert = s.suppliers?.length ? s.checklist.find((i) => i.owner === s.exporter && rules.senderChoosable(s, i)) : undefined;
  if (pace === "two-suppliers" && turned && cert && !once.has("sender")) {
    once.add("sender");
    const b = s.suppliers![0];
    taking(imp, `has ${nm(b)} send the ${cert.label.en}`, () => COMMANDS.chooseSender(st, actor(imp), id, cert.key, b)); return true;
  }
  // the importer's forwarder hands its transport document to its agent at origin, which issues it for it
  const tr = s.forwarder ? s.checklist.find((i) => TRANSPORT.includes(i.type) && i.owner === s.forwarder && isOpen(i) && !i.doc && handable(s, i)) : undefined;
  if (pace === "forwarder-hands" && !turned && tr && s.forwarder !== s.exporter && st.orgs[s.forwarder!] && rules.canHandOver(st, s, actor(s.forwarder!))) {
    const fw = s.forwarder!;
    taking(fw, `hands its ${tr.label.en.toLowerCase()} to its agent at origin`, () => COMMANDS.handOver(st, actor(fw), id, { name: "Harbour Line Shipping Agency", email: "docs@harbourline.example", country: s.origin.country }, [tr.key])); return true;
  }
  // the clearance left to its forwarder after opening, while the file has no broker
  if (pace === "arranges-later" && !turned && !s.broker && !s.awaitingBroker && !s.clearance) { taking(imp, "leaves the clearance to its forwarder", () => COMMANDS.arrangeClearance(st, actor(imp), id, { as: "forwarder", org: "severput" })); return true; }
  // drawn under its earlier credit once the supplier is named, while its own credit isn't in
  if (pace === "draws-later" && !turned && earlier && s.exporter && s.payment === "lc" && !s.drawnUnder && !s.checklist.some((i) => i.type === "LC" && !!i.doc)) { taking(imp, "draws the file under its earlier credit", () => COMMANDS.correctDetails(st, actor(imp), id, { credit: earlier })); return true; }
  // the Incoterms rule changed before the deal stands: who books the carriage changes with it
  if (pace === "corrects-terms" && !turned && before) {
    const rule = sellerCarries(s.incoterm) ? (s.mode === "sea" ? "FOB" : "FCA") : s.mode === "sea" ? "CIF" : s.mode === "air" ? "CIP" : "DAP";
    const place = sellerCarries(s.incoterm) ? SELLERS[Object.keys(SELLERS).find((k) => SELLERS[k].country === s.origin.country) ?? "ningbo"].city : POSTS[s.post].name.en.replace(/ (Port|border)$/, "").replace("Sheremetyevo Airport", "Russia");
    taking(imp, `changes the Incoterms rule to ${rule}`, () => COMMANDS.correctDetails(st, actor(imp), id, { terms: { rule, place } })); return true;
  }
  // the bill's form changed by sea before it is issued
  if (pace === "corrects-bill" && !turned && !transportIn) { const k = s.billKind === "paper" ? "swb" as const : "paper" as const; taking(imp, `changes the bill to ${k}`, () => COMMANDS.correctDetails(st, actor(imp), id, { billKind: k })); return true; }
  // the broker changed to another the importer appointed, before the declaration is prepared
  if (pace === "corrects-broker" && !turned && s.broker && s.broker !== "deklarant" && s.declaration.state === "not_ready") { taking(imp, "gives the file to its other broker", () => COMMANDS.correctDetails(st, actor(imp), id, { broker: "deklarant" })); return true; }
  // the party that books the carriage moves the sailing a week later before the goods are loaded
  const booker = sellerCarries(s.incoterm) ? s.exporter : s.forwarder ?? imp;
  if (pace === "dates-moved" && !turned && s.etd && s.eta && !transportIn && now < Date.parse(s.etd) && st.orgs[booker] && canDate(s, actor(booker))) {
    taking(booker, "moves the sailing a week later", () => COMMANDS.updateDates(st, actor(booker), id, field(Date.parse(s.etd!) + 7 * DAY), field(Date.parse(s.eta!) + 7 * DAY))); return true;
  }
  // the parties write to each other about the file: the importer to its supplier, which answers; then to its broker
  if (pace === "messages" && st.orgs[s.exporter]) {
    const say = (en: string) => ({ en });
    if (!once.has("m1")) { once.add("m1"); taking(imp, "writes to its supplier", () => COMMANDS.sendMessage(st, actor(imp), s.exporter, say("Please confirm the packing"), id)); return true; }
    if (!once.has("m2")) { once.add("m2"); ofItsOwn(s.exporter, "answers, and the importer reads it", () => { COMMANDS.sendMessage(st, actor(s.exporter), imp, say("Confirmed: 10 cartons"), id); COMMANDS.readMessages(st, actor(imp), s.exporter, id); }); return true; }
    if (s.broker && !once.has("m3")) { once.add("m3"); ofItsOwn(imp, "writes to its broker, who reads it", () => { COMMANDS.sendMessage(st, actor(imp), s.broker!, say("Please confirm the packing"), id); COMMANDS.readMessages(st, actor(s.broker!), imp, id); }); return true; }
  }
  // ---- the companies and people on the file change while it runs: the appointment ended, by the importer or its
  // broker; the importer's consent to send files to customs withdrawn; the supplier or the broker suspended, then
  // reinstated; the forwarder or the supplier removed from Sila; the person who acted for the importer leaving; the
  // authorised signatory's licence lapsing; the details on record corrected; the supplier's account changed
  const mandate = s.broker ? st.mandates.find((m) => m.importer === imp && m.broker === s.broker && m.state === "active") : undefined;
  if (pace === "broker-ended-prepared" && !turned && mandate && s.declaration.state === "draft") { declined.add(s.broker!); taking(imp, "ends its broker's appointment, the declaration prepared", () => COMMANDS.endMandate(st, actor(imp), mandate.id)); return true; }
  if ((pace === "broker-ended" || pace === "broker-quits") && !turned && started && mandate && s.declaration.state === "not_ready") {
    const by = pace === "broker-ended" ? imp : s.broker!; declined.add(s.broker!);
    taking(by, pace === "broker-ended" ? "ends its broker's appointment" : "ends its appointment by the importer", () => COMMANDS.endMandate(st, actor(by), mandate.id)); return true;
  }
  // (or the appointment of the broker the file waits for, ended before it answers: the file waits for another)
  const waitsOn = s.awaitingBroker && !s.broker ? st.mandates.find((m) => m.importer === imp && m.broker === s.awaitingBroker && m.state !== "ended") : undefined;
  if (pace === "unappointed-waiting" && !turned && waitsOn) { const k = waitsOn.broker; declined.add(k); taking(imp, `ends ${owns(nm(k))} appointment before it answers`, () => COMMANDS.endMandate(st, actor(imp), waitsOn.id)); return true; }
  if (pace === "unappointed-waiting" && turned && s.awaitingBroker && declined.has(s.awaitingBroker)) problems.push(`step ${step}: the file still waits for ${nm(s.awaitingBroker)}, whose appointment ended`);
  if (pace === "sharing-off" && !turned && started && mandate && atCustoms(s)) { taking(imp, "withdraws its consent to send files to customs through its broker", () => COMMANDS.setMandateSharing(st, actor(imp), mandate.id, false)); return true; }
  const suspends = pace === "supplier-suspended" ? s.exporter : pace === "broker-suspended" ? s.broker : undefined;
  if (suspends && st.orgs[suspends] && !turned && started) { taking("sila", `suspends ${nm(suspends)}: its commercial registration lapsed`, () => COMMANDS.suspendOrg(st, actor("sila"), suspends, "Its commercial registration lapsed")); return true; }
  if (suspends && turned && st.orgs[suspends]?.suspended && !once.has("reinstated")) { once.add("reinstated"); ofItsOwn("sila", `reinstates ${nm(suspends)}: its registration renewed`, () => COMMANDS.suspendOrg(st, actor("sila"), suspends, null)); return true; }
  if (pace === "forwarder-removed" && !turned && s.forwarder && st.orgs[s.forwarder] && !s.checklist.some((i) => i.owner === s.forwarder && !!i.doc)) {
    const f = s.forwarder; taking("sila", `removes ${nm(f)}: registered twice`, () => COMMANDS.removeOrg(st, actor("sila"), f, "Registered twice by mistake")); return true;
  }
  if (pace === "forwarder-removed" && turned && s.forwarder && st.orgs[s.forwarder]?.removed) {
    // (whoever named it names another: the importer that books, or the supplier)
    const by = sellerCarries(s.incoterm) ? s.exporter : imp;
    doing(by, "names another forwarder in its place", () => (by === imp
      ? COMMANDS.correctDetails(st, actor(imp), id, { forwarder: COMMANDS.inviteOrg(st, actor(imp), "Second Line Freight", "RU", "ops@second-line.example", "forwarder") as string })
      : COMMANDS.nameForwarder(st, actor(by), id, { name: "Second Line Freight", email: "ops@second-line.example", country: st.orgs[by].country })));
    return true;
  }
  if (pace === "supplier-removed" && !turned && started) { const x = s.exporter; taking("sila", `removes ${nm(x)}: registered twice`, () => COMMANDS.removeOrg(st, actor("sila"), x, "Registered twice by mistake")); return true; }
  if (pace === "supplier-removed" && turned && st.orgs[s.exporter]?.removed) {
    doing(imp, "names another supplier in its place, by its e-mail", () => COMMANDS.correctDetails(st, actor(imp), id, { exporter: COMMANDS.inviteOrg(st, actor(imp), "Second Source Trading", st.orgs[s.exporter].country, "sales@second-source.example") as string }));
    return true;
  }
  // a brokerage, the line the supplier named or the agent at arrival removed from Sila while the file runs (struck off,
  // or registered twice): the importer appoints another broker, the supplier sends its bill itself, the importer asks
  // another agent for the delivery order; or the importer itself removed (its registration cancelled): its file is
  // cancelled, before any bank holds anything of it
  if (pace === "broker-removed" && !turned && started && s.broker && s.declaration.state === "not_ready") { const k = s.broker; declined.add(k); taking("sila", `removes ${nm(k)}: its licence was revoked`, () => COMMANDS.removeOrg(st, actor("sila"), k, "Its customs power of attorney was revoked")); return true; }
  if (pace === "line-removed" && !turned && s.line && st.orgs[s.line] && !s.checklist.some((i) => i.owner === s.line && !!i.doc)) { const l = s.line; declined.add("line"); taking("sila", `removes ${nm(l)}: registered twice`, () => COMMANDS.removeOrg(st, actor("sila"), l, "Registered twice by mistake")); return true; }
  if (pace === "agent-removed" && !turned && s.agent && st.orgs[s.agent] && s.agent !== s.forwarder && s.agent !== s.line && !s.checklist.some((i) => i.owner === s.agent && !!i.doc)) { const g = s.agent; declined.add(g); taking("sila", `removes ${nm(g)}: registered twice`, () => COMMANDS.removeOrg(st, actor("sila"), g, "Registered twice by mistake")); return true; }
  if (pace === "importer-removed" && !turned && started && !isDeclared(s) && !rules.bankHolds(st, s)) { taking("sila", `removes ${nm(imp)}: its commercial registration was cancelled`, () => COMMANDS.removeOrg(st, actor("sila"), imp, "Its commercial registration was cancelled")); return true; }
  if (pace === "person-leaves" && !turned && started) {
    const [first, second] = Object.values(st.people).filter((p) => p.org === imp && !p.left);
    if (first && second) {
      // (a colleague added in their place first, who signs in and joins)
      taking(imp, `${first.name.en} adds a colleague, who joins; then leaves: ${second.name.en} is made admin, and removes ${owns(first.name.en)} access`, () => {
        const joins = COMMANDS.addMember(st, { org: imp, person: first.id }, { name: "Наталья Савельева", email: "ivanova@gorizont-trade.ru" })!;
        COMMANDS.joined(st, { org: imp, person: joins });
        COMMANDS.setAccess(st, { org: imp, person: first.id }, second.id, { admin: true }); COMMANDS.removeMember(st, { org: imp, person: second.id }, first.id);
      });
      return true;
    }
  }
  if (pace === "licence-lapsed" && !turned && s.broker && s.declaration.state === "draft") {
    const team = Object.values(st.people).filter((p) => p.org === s.broker && !p.left), lic = team.find((p) => !!p.licence && p.admin), other = team.find((p) => p !== lic);
    if (lic && other) {
      taking(s.broker, `${owns(lic.name.en)} licence lapses: ${other.name.en}, licensed too, is made admin and records it`, () => {
        COMMANDS.setAccess(st, { org: s.broker!, person: lic.id }, other.id, { admin: true, licence: "0384/00-02" }); COMMANDS.setAccess(st, { org: s.broker!, person: other.id }, lic.id, { licence: null });
      });
      return true;
    }
  }
  if (pace === "details-changed" && !turned && started) {
    taking("sila", `corrects ${owns(nm(s.exporter))} name; ${nm(imp)} updates its contact, its taxpayer number and a person's own e-mail`, () => {
      COMMANDS.editOrg(st, actor("sila"), s.exporter, { name: `${st.orgs[s.exporter].name.en} Ltd`, email: st.orgs[s.exporter].email });
      COMMANDS.setContact(st, actor(imp), "trade@gorizont-trade.ru"); COMMANDS.setCustomsCode(st, actor(imp), "7810612879"); COMMANDS.setOwnEmail(st, actor(imp), "sokolova.m@gorizont-trade.ru");
    });
    return true;
  }
  if (pace === "account-changed" && !turned && started && st.orgs[s.exporter]?.kyb && st.orgs[s.exporter].member) { taking(s.exporter, "adds an account its invoices may be paid to, with its bank's letter", () => COMMANDS.addAccount(st, actor(s.exporter), "6222021001129876543", "Bank of China, BKCHCNBJ", { name: "account-letter.pdf", size: 48_000 })); return true; }
  // ---- what the importer chooses as the file runs: to send it to customs after all, or to withdraw it; its documents
  // sent automatically from now, or held for it to send
  if (pace === "shared-later" && !turned && started && !s.customs.shared && rules.canShare(st, actor(imp), s)) { taking(imp, "sends the file to customs before arrival", () => COMMANDS.setShared(st, actor(imp), id, true)); return true; }
  if ((pace === "withdrawn" || pace === "resent") && !turned && atCustoms(s) && s.declaration.state === "not_ready") { taking(imp, "withdraws the file from customs", () => COMMANDS.setShared(st, actor(imp), id, false)); return true; }
  // (and sends it in again: customs, which had it, hears so)
  if (pace === "resent" && turned && !s.customs.shared && s.customs.reachedAt && !once.has("resent") && s.declaration.state === "not_ready") { once.add("resent"); ofItsOwn(imp, "sends the file to customs again", () => COMMANDS.setShared(st, actor(imp), id, true)); return true; }
  // (its consent to send the file as the broker accepts, withdrawn before the broker does: the broker's acceptance sends nothing)
  if (pace === "unshared-early" && !turned && s.customs.shareOnAccept && !s.customs.shared && rules.canShare(st, actor(imp), s)) { taking(imp, "decides the file goes to customs only if it sends it itself", () => COMMANDS.setShared(st, actor(imp), id, false)); return true; }
  if (pace === "unshared-early" && turned && s.customs.shared) problems.push(`step ${step}: the file went to customs though ${nm(imp)} withdrew its consent before the broker accepted`);
  // the broker prepares the declaration as soon as the sheet lets it, past what it flags (documents not in yet, to
  // confirm, or back for correction): the approval waits for them
  const early = s.broker ? prepareBlockers(st, s, actor(s.broker)) : [];
  if (pace === "prepares-early" && !turned && s.broker && s.declaration.state === "not_ready" && !refusals(early).length && flags(early).length) { const k = s.broker; taking(k, `prepares the declaration early, past ${flags(early).length} flags`, () => COMMANDS.prepareDeclaration(st, actor(k), id)); return true; }
  if (pace === "auto-later" && !turned && started && !s.autoRelease && rules.canSetDistribution(st, actor(imp), s)) { taking(imp, "sets the file to send its documents automatically", () => COMMANDS.setDistribution(st, actor(imp), id, true)); return true; }
  if (pace === "auto-off" && !turned && started && s.autoRelease) { taking(imp, "sets the file to hold its documents for it to send", () => COMMANDS.setDistribution(st, actor(imp), id, false)); return true; }
  // ---- Sila's monitoring: its daily screening finds a possible match for the supplier on a sanctions list, and its due
  // diligence a news report; Sila's reviewer looks at both: another company of that name (cleared), or the same company
  // (confirmed: the supplier is flagged, not suspended, and the importer calls the sale off while no bank is bound to it:
  // its own decision on a flag (B-06), never a step its plan set it)
  const watch = pace === "monitoring-cleared" || pace === "monitoring-confirmed" ? s.exporter : undefined;
  if (watch && st.orgs[watch] && !turned && started && !rules.bankHolds(st, s) && !isDeclared(s)) {
    const o = st.orgs[watch];
    taking("sila", `Sila's daily screening finds a possible sanctions match for ${nm(watch)}, and its due diligence a news report`, () => {
      COMMANDS.screened(st, null, watch, { name: o.name.en, matches: [{ list: "un", ref: "QDe.161", listed: o.name.en.toUpperCase(),
      words: o.name.en.split(/\s+/).slice(0, 20).map((w) => ({ ours: w.slice(0, 80), listed: w.toUpperCase().slice(0, 80), how: "same" as const })), unmatched: { ours: [], listed: [] } }] });
      COMMANDS.diligenced(st, null, watch, { checks: [{ key: "media", state: "found", at: iso(now), source: { en: "News search" }, note: { en: "A report names a company of this name" }, read: [] }] } as never);
    });
    return true;
  }
  const alert = watch ? [...(st.orgs[watch]?.kyb?.alerts ?? []), ...(st.orgs[watch]?.alerts ?? [])].find((x) => x.state === "open") : undefined;
  if (watch && turned && alert) {
    const clear = pace === "monitoring-cleared", note = clear ? "Another company of the same name" : "The same company, listed by the Security Council";
    ofItsOwn("sila", clear ? "Sila's reviewer clears the match and the report: another company of that name" : `Sila's reviewer confirms the match: ${nm(watch)} is flagged`, () => {
      COMMANDS.decideAlert(st, actor("sila"), watch, alert.id, clear, note);
      if (st.orgs[watch]?.dd?.checks.some((c) => c.key === "media" && c.state === "found" && !c.review)) COMMANDS.reviewFinding(st, actor("sila"), watch, "media", !clear, note);
    });
    return true;
  }
  if (pace === "monitoring-confirmed" && turned && [...(st.orgs[s.exporter]?.kyb?.alerts ?? []), ...(st.orgs[s.exporter]?.alerts ?? [])].some((x) => x.state === "confirmed") && !st.orgs[s.exporter]?.suspended && !rules.bankHolds(st, s) && !eblLive(st, s)) { ofItsOwn(imp, "calls the sale off: the file is cancelled", () => COMMANDS.cancelShipment(st, actor(imp), id, "The supplier is on a sanctions list", paidBack(st, id))); return true; }
  // ---- the bank's people, kept by Sila's team (a bank joins by getting in touch): someone added, their name corrected,
  // and the person who acted for it until now removed
  if (pace === "bank-staff" && !turned && s.bank && st.orgs[s.bank]?.member && started) {
    const k = s.bank, was = Object.values(st.people).find((p) => p.org === k && !p.left);
    if (was) {
      taking("sila", `adds a person at ${nm(k)}, who joins; corrects their name, and removes ${owns(was.name.en)} access`, () => {
        const p = COMMANDS.addPersonAt(st, actor("sila"), k, { name: "Trade Finance Desk", email: `tfdesk@${k}.example` })!;
        COMMANDS.joined(st, { org: k, person: p });
        COMMANDS.renamePersonAt(st, actor("sila"), k, p, { en: "Trade finance operations" });
        COMMANDS.removePersonAt(st, actor("sila"), k, was.id);
      });
      return true;
    }
  }
  // ---- the tariff in a new version: the goods' line no longer needs any body's control (the server imports the
  // version on start and the files not yet declared take it: main.ts, retariffFiles)
  if (pace === "tariff-changed" && !turned && started && !isDeclared(s) && s.checklist.some((i) => i.type === "INV" && !!i.doc)) {
    const d = JSON.parse(fs.readFileSync(tariffPath(), "utf8")) as TariffData, code = s.lines[0]?.hs;
    const line = d.lines.find((l) => l[0] === code);
    if (line && (line[5].length || (line[8] ?? -1) >= 0)) {
      const was = s.checklist.map((i) => i.type).join(", ");
      taking("sila", `the tariff in a new version: ${code} no longer needs a body's control or a document of conformity`, () => { line[5] = []; line[8] = -1; setTariff(d); tariffMoved = true; COMMANDS.retariffFiles(st, { org: "sila", person: "system" }); });
      log.push(`  checklist ${was} → ${file().checklist.map((i) => i.type).join(", ")}`);
      return true;
    }
  }
  // and in another version a line's goods come under another body (Rospotrebnadzor's state registration, or
  // Rosselkhoznadzor's veterinary control): what it needs is asked
  if (pace === "tariff-adds" && !turned && started && !isDeclared(s) && s.checklist.some((i) => i.type === "INV" && !!i.doc)) {
    const d = JSON.parse(fs.readFileSync(tariffPath(), "utf8")) as TariffData, code = s.lines[0]?.hs;
    const line = d.lines.find((l) => l[0] === code);
    if (line) {
      const add = line[5].includes(4) ? 1 : 4, was = s.checklist.map((i) => i.type).join(", ");
      taking("sila", `the tariff in a new version: ${code} also comes under ${add === 4 ? "Rospotrebnadzor" : "Rosselkhoznadzor"}`, () => { line[5] = [...line[5], add]; setTariff(d); tariffMoved = true; COMMANDS.retariffFiles(st, { org: "sila", person: "system" }); });
      log.push(`  checklist ${was} → ${file().checklist.map((i) => i.type).join(", ")}`);
      return true;
    }
  }
  // ---- the goods in before the original bills: the importer records its bank's shipping guarantee (offered beside its
  // step), and hands an original to the agent once the bank releases them
  if (pace === "shipping-guarantee" && !turned && rules.canRecordGuarantee(st, s, actor(imp))) { taking(imp, "records its bank's shipping guarantee to the carrier", () => COMMANDS.recordGuarantee(st, actor(imp), id, `SG-${step}`)); return true; }
  // the importer brings in process equipment: Minpromtorg's conclusion recorded on the file, for its equipment lines
  // (the owner's answer 9, 21 December: on the file, not the company)
  if (pace === "industry-exemption" && !turned && st.orgs[imp]?.member && !!s.broker && !isDeclared(s) && s.lines.length && rules.canRecordDutyExempt(st, s, actor(imp), "industry")) {
    taking(imp, "records Minpromtorg's conclusion for this shipment's equipment", () => COMMANDS.recordDutyExempt(st, actor(imp), id, "industry", `MPT-ZK-${step}`, iso(now)));
    return true;
  }
  // the importer exempt from duty on another body's decision (a military body, a mission, a charity, the Ministry of Economic Development's licensed
  // investment), or the goods returned: it records it with the body's reference (the export declaration's), each walk
  // another basis
  if (pace === "duty-exempt" && !turned && st.orgs[imp]?.member && !!s.broker && !isDeclared(s) && s.lines.length && rules.canRecordDutyExempt(st, s, actor(imp))) {
    const bases = ["investment", "military", "diplomatic", "charity", "returned", "repaired"] as const, basis = bases[[...`${s.payment}${s.collection ?? ""}${s.mode}${s.billKind ?? ""}${s.incoterm}${s.exporter}`].reduce((a, c) => a + c.charCodeAt(0), 0) % bases.length];
    taking(imp, `records the ${basis} exemption`, () => COMMANDS.recordDutyExempt(st, actor(imp), id, basis, `EX-${step}`, basis === "returned" || basis === "repaired" ? iso(now - 30 * DAY) : iso(now), undefined, basis === "repaired" ? 250 : undefined));
    return true;
  }
  // outside the banks, the original bills by courier: the importer records them received (taking the goods against its
  // bank's shipping guarantee first, they reach it after)
  if (planOf(imp)?.tone === "do" && planOf(imp)?.primary?.kind === "billsIn" && !(pace === "shipping-guarantee" && !turned) && rules.canReceiveBills(st, s, actor(imp))) { doing(imp, "records the original bills of lading received", () => COMMANDS.receiveBills(st, actor(imp), id)); return true; }
  // (sent by a carrier off the file, from its own system: no sending is recorded, the importer records them as they come)
  { const from = originalsOwed(st, s)?.from;
    if (planOf(imp)?.primary?.kind === "billsIn" && from && !parties().includes(from) && now >= arrival() && rules.canReceiveBills(st, s, actor(imp))) { taking(imp, "records the original bills of lading received from the carrier", () => COMMANDS.receiveBills(st, actor(imp), id)); return true; } }
  if (planOf(imp)?.primary?.kind === "guaranteeBack") { doing(imp, "hands an original bill of lading to the agent for the guarantee", () => COMMANDS.returnGuarantee(st, actor(imp), id)); return true; }
  // the guarantee given back: the importer returns it to its bank, which records it cancelled
  if (planOf(imp)?.primary?.kind === "guaranteeToBank") { doing(imp, "returns the shipping guarantee to its bank", () => COMMANDS.returnGuaranteeToBank(st, actor(imp), id)); return true; }
  { const gb = s.guarantee?.bank;
    if (gb && st.orgs[gb] && planOf(gb)?.primary?.kind === "guaranteeCancel" && planOf(gb)?.tone === "do") { doing(gb, "records its shipping guarantee cancelled", () => COMMANDS.cancelGuarantee(st, actor(gb), id)); return true; } }
  // ---- a body's exemption, documents added beyond the checklist, the codes confirmed
  const lift = pace === "exemption" ? s.checklist.find((i) => rules.canRecordExemption(st, s, actor(imp), i)) : undefined;
  if (lift) { taking(imp, `records Rosselkhoznadzor's exemption from the ${lift.label.en}`, () => COMMANDS.recordExemption(st, actor(imp), id, lift.key, `RSN-EX-${step}`, iso(now))); return true; }
  if (pace === "adds-document" && started) {
    // (a document whose form lists the goods, a packing list the file doesn't ask: its lines as the file has them)
    const linesFor = (t: DocType) => kindOf(t) ? { lines: s.lines.map((l) => ({ ...l, packages: l.packages || 1, grossKg: l.grossKg || 1 })), marks: "SILA / SVO" } : {};
    for (const [org, role] of [[imp, "importer"], [s.exporter, "exporter"]] as const) {
      const x = st.orgs[org]?.member ? extrasFor(s, role, now)[0] : undefined;
      if (!x || once.has(`added ${org}`)) continue;
      once.add(`added ${org}`);
      taking(org, `adds the ${x.name.en} beyond the checklist`, () => { const before = new Set(s.docs); FORM.addDocument(st, actor(org), id, x.type, PDF(`${x.type}.pdf`), { number: `${x.type}-X${step}`, date: iso(now).slice(0, 10), ...linesFor(x.type) } as Entered); if (org === imp) extra = file().docs.find((d) => !before.has(d)) ?? ""; });
      return true;
    }
    if (extra && st.docs[extra] && !once.has("new version")) { once.add("new version"); const was = st.docs[extra]; ofItsOwn(imp, `adds a new version of the ${was.type}`, () => FORM.addDocument(st, actor(imp), id, was.type, PDF(`${was.type}-2.pdf`), { number: `${was.number}-2`, date: iso(now).slice(0, 10) } as Entered, was.id)); return true; }
  }
  if (pace === "codes-confirmed" && !turned && s.broker && !s.codes && s.checklist.some((i) => i.type === "INV" && !!i.doc)) { const k = s.broker; taking(k, "confirms the codes against the tariff", () => COMMANDS.confirmCodes(st, actor(k), id)); return true; }
  // ---- the parties that come in after the opening, as the file was opened (Setup)
  // the brokerage the importer invited registers from Sila's e-mail
  if (s.awaitingBroker && !s.broker && !st.orgs[s.awaitingBroker].member) {
    const b = s.awaitingBroker;
    doing(b, "registers from Sila's e-mail", () => COMMANDS.registerCompany(st, null, { kind: "broker", name: "ООО «Нева Таможенный Брокер»", cr: "1127746100096", city: "Санкт-Петербург", email: "ops@neva-brokerage.example",
      licence: "FCS-BL-4410", person: { name: "Григорий Звездин", role: "Специалист по таможенным операциям", email: "akuznetsov@neva-brokerage.example" } }, b));
    return true;
  }
  // the client names the supplier of the file its broker opened for it
  if (!s.exporter && rules.canNameSupplier(st, actor(imp), s)) {
    const p = planOf(imp);
    if (p?.primary?.kind !== "supplier") problems.push(`step ${step}: ${nm(imp)} names the supplier of the file its broker opened, but is told "${toldLine(imp)}"`);
    doing(imp, "names its supplier", () => COMMANDS.nameSupplier(st, actor(imp), id, how.supplier === "new" ? { name: "Fresh Source Trading", email: "sales@fresh-source.example", country: st.orgs[supplier ?? "ningbo"]?.country ?? "CN" } : supplier ?? "ningbo"));
    handsOver();
    askedAtOnce();
    return true;
  }
  const proformaIn = !s.checklist.some((i) => i.type === "PROFORMA" && isOpen(i));
  // the importer books the carriage under E and F terms, and names the forwarder it booked with on the file: as its step
  // offers, or of its own accord where it gave the dates at opening (its booking made)
  if (how.books === "later" && !sellerCarries(s.incoterm) && !s.forwarder && proformaIn && s.checklist.some((i) => TRANSPORT.includes(i.type) && isOpen(i) && !i.doc)) {
    const p = planOf(imp), offered = BOOK.test(p?.title ?? "") && p?.secondary?.kind === "details";
    if (offered || s.etd) { (offered ? doing : ofItsOwn)(imp, "names the forwarder it booked with", () => COMMANDS.correctDetails(st, actor(imp), id, { forwarder: "severput" })); return true; }
  }
  // whoever is told to book the carriage under E and F terms (the importer, or its forwarder) books it, and gives the
  // file the dates its booking has
  for (const org of [s.forwarder, imp]) {
    if (!org || s.etd || (org === imp && how.books === "later" && !s.forwarder) || !BOOK.test(planOf(org)?.title ?? "")) continue;
    const etd = Math.max(ETD, now + 5 * DAY);
    // (its step offers the booking's dates, the act it is told to take: manual run 11, M143)
    if (org === imp && planOf(imp)?.primary?.kind !== "dates") problems.push(`step ${step}: ${nm(imp)} books the carriage itself, but its step offers no dates: "${toldLine(imp)}"`);
    doing(org, "books the carriage and adds its dates", () => COMMANDS.updateDates(st, actor(org), id, field(etd), field(etd + 20 * DAY))); return true;
  }
  // under C and D terms the supplier books: it names its forwarder, or by sea the shipping line, for its transport document
  const own = s.checklist.find((i) => TRANSPORT.includes(i.type) && i.owner === s.exporter && isOpen(i) && !i.doc);
  if (own && sellerCarries(s.incoterm) && isActionable(own, s, now) && !heldBack(st, s, own) && isDo(s.exporter)) {
    if (how.books === "forwarder" && rules.canNameForwarder(s, actor(s.exporter))) {
      doing(s.exporter, "names its forwarder for the transport document", () => COMMANDS.nameForwarder(st, actor(s.exporter), id, { name: "Origin Freight Ltd", email: "docs@origin-freight.example", country: st.orgs[s.exporter].country })); return true;
    }
    if (how.books === "line" && s.billKind !== "ebl" && (own.type === "BL" || own.type === "SWB")) { doing(s.exporter, "names the shipping line for its bill", () => COMMANDS.askLine(st, actor(s.exporter), id, lineFor())); return true; }
  }
  // the seller presents through its own bank, named by its e-mail, once the credit is taken (the bank it is available
  // with) or the importer's bank is named for the collection; its screen offers it beside its documents
  if (how.sellerBank && !s.sellerBank && rules.canNameSellerBank(st, s, actor(s.exporter)) && (s.payment === "lc" ? creditStands(st, s) : !!s.bank)) {
    ofItsOwn(s.exporter, "names its own bank to present through", () => COMMANDS.nameSellerBank(st, actor(s.exporter), id, { ...SELLER_BANK, country: st.orgs[s.exporter].country })); return true;
  }
  // the importer asks for the documents no rule requires that help the goods through, once the deal stands
  if (how.optional === "later" && proformaIn && goodToAdd(st, s).length) {
    ofItsOwn(imp, "asks for the documents that help the goods through", () => { for (const r of goodToAdd(st, s)) COMMANDS.askOptional(st, actor(imp), id, r.id); }); return true;
  }
  // the importer asks another agent at arrival for the delivery order, once the transport document named the line's
  // (in a shared container the consolidator issues it: there is no other agent to ask)
  if (how.agent === "asked" && s.agent && s.agent !== s.forwarder && ruOf(st.orgs[s.agent]?.name ?? { en: "" }) !== ASKED_AGENT.name && s.checklist.some((i) => TRANSPORT.includes(i.type) && !!i.doc) && rules.canAskForOrder(s, actor(imp))) {
    ofItsOwn(imp, "asks another agent for the delivery order", () => COMMANDS.askForOrder(st, actor(imp), id, ASKED_AGENT)); return true;
  }
  // documents sent on by hand, where the importer chose so: each to the parties that use it, as its step offers
  const hand = planOf(imp);
  if (hand?.primary?.kind === "send") {
    const targets = rules.releaseTargets(st, actor(imp), s);
    const plan = (releasePlan(st, s)?.plan ?? []).map((x) => ({ doc: x.doc, to: x.to.filter((o) => targets.includes(o) && needsDoc(st, s, o, x.doc)) })).filter((x) => x.to.length);
    if (!plan.length) problems.push(`step ${step}: ${nm(imp)} is told "${hand.title}", but has nothing it may send`);
    else { doing(imp, `sends ${plan.length} document(s) on by hand`, () => COMMANDS.releaseDocuments(st, actor(imp), id, [...new Set(plan.flatMap((x) => x.to))], plan.map((x) => x.doc), plan)); return true; }
  }
  // the carrier's side moves the arrival once the goods are under way (the transport document in): whoever knows it best
  // on the file (the agent at arrival, the importer's forwarder, or the supplier that books the carriage), as its screen offers it
  const mover = s.agent ?? s.forwarder ?? (sellerCarries(s.incoterm) ? s.exporter : undefined);
  if (pace === "arrival-moves" && !turned && mover && st.orgs[mover] && s.checklist.some((i) => TRANSPORT.includes(i.type) && !!i.doc) && canDate(s, actor(mover)) && now < arrival()) {
    taking(mover, "moves the arrival ten days later", () => COMMANDS.updateDates(st, actor(mover), id, undefined, field(arrival() + 10 * DAY))); return true;
  }
  // the importer cancels the file once the supplier's first document is in: the order fell through
  if (pace === "cancelled" && !turned && s.checklist.some((i) => i.owner === s.exporter && !!i.doc) && !eblLive(st, s)) { taking(imp, "cancels the file", () => COMMANDS.cancelShipment(st, actor(imp), id, "The order fell through", paidBack(st, id))); return true; }
  // the collection ended without the importer (its documents back with the seller, or released to another party): the
  // sale is off, and the importer cancels the file, as its step says
  const over = planOf(imp);
  // the collection ended with the eBL still live: its holder ends it, so the file can close (the seller, its documents back
  // unpaid; the bank, the documents released to a party not on Sila, as its step says), asking the line for paper originals
  const liveEbl = eblLive(st, s), keeper = liveEbl?.ebl?.state === "active" ? liveEbl.ebl.holder : undefined;
  if (keeper && ((keeper === s.exporter && /returned the documents to .* unpaid|released the documents to another party/.test(over?.title ?? "")) || /^Get the eBL to |for paper originals in place of the eBL$/.test(planOf(keeper)?.title ?? ""))) {
    doing(keeper, "asks the line for paper originals in place of the eBL: the sale is off", () => COMMANDS.eblToPaper(st, actor(keeper), id, liveEbl!.id)); return true;
  }
  // (the old lead's fix, or the engine's own step: what the bank did, with the file's closing offered under it)
  if ((((over?.tone === "fix" || over?.tone === "do") && /returned the documents to .* unpaid|released the documents to another party/.test(over.title)) || (over?.tone === "do" && over.title === "Close the file")) && !rules.bankKeepsGoods(st, s)) { doing(imp, "cancels the file: the sale is off", () => COMMANDS.cancelShipment(st, actor(imp), id, "The sale is off: the collection ended unpaid", paidBack(st, id))); return true; }
  // goods of an origin the law bars, as the supplier's documents state it: the importer cancels the file, as its step says
  if (over?.title === "Imports of these goods are suspended" && pace === "ban-cancels") { ofItsOwn(imp, "cancels the file: the goods are banned", () => COMMANDS.cancelShipment(st, actor(imp), id, "Imports of these goods are suspended", paidBack(st, id))); return true; }
  if (over?.tone === "fix" && over.title === "These goods can't be imported") { doing(imp, "cancels the file: the goods are of a barred origin", () => COMMANDS.cancelShipment(st, actor(imp), id, "Goods of a barred origin", paidBack(st, id))); return true; }
  // the supplier declines the order when first asked for its documents, and the importer names another, invited by its e-mail
  if (pace === "supplier-declines" && !turned && isDo(s.exporter) && canDeclineOrder(s, actor(s.exporter))) { taking(s.exporter, "declines the order", () => COMMANDS.answerOrder(st, actor(s.exporter), id, false, "We can't make the goods by the date asked")); return true; }
  const imPlan = planOf(imp);
  if (imPlan?.primary?.kind === "details" && /declined the order/.test(imPlan.title)) {
    doing(imp, "names another supplier, by its e-mail", () => {
      const next = COMMANDS.inviteOrg(st, actor(imp), "Second Source Trading", st.orgs[s.exporter].country, "sales@second-source.example") as string;
      COMMANDS.correctDetails(st, actor(imp), id, { exporter: next });
    });
    return true;
  }
  // the importer's forwarder declines the booking when first asked, and the importer names another, by its e-mail
  if (pace === "forwarder-declines" && !turned && s.forwarder && isDo(s.forwarder) && declinableAs(s, s.forwarder) === "forwarder") { const f = s.forwarder; taking(f, "declines the booking", () => COMMANDS.declineRequest(st, actor(f), id, "No space on the sailings in that window")); return true; }
  if (imPlan?.primary?.kind === "details" && /declined the booking/.test(imPlan.title)) {
    doing(imp, "names another forwarder, by its e-mail", () => {
      const next = COMMANDS.inviteOrg(st, actor(imp), "Second Line Freight", "RU", "ops@second-line.example", "forwarder") as string;
      COMMANDS.correctDetails(st, actor(imp), id, { forwarder: next });
    });
    return true;
  }
  // the shipping line the supplier named declines the bill (it doesn't call at that port): the supplier names another
  if (pace === "line-declines" && !turned && s.line && isDo(s.line) && declinableAs(s, s.line) === "line") { const l = s.line; declined.add("line"); taking(l, "declines the bill", () => COMMANDS.declineRequest(st, actor(l), id, "We don't call at that port")); return true; }
  // the agent at arrival declines the delivery order (it doesn't act for that line): the importer asks another
  if (pace === "agent-declines" && !turned && s.agent && isDo(s.agent) && declinableAs(s, s.agent) === "agent") { const g = s.agent; declined.add(g); taking(g, "declines the delivery order", () => COMMANDS.declineRequest(st, actor(g), id, "We don't act for that line")); return true; }
  if ((pace === "agent-declines" || pace === "agent-removed") && turned && !s.agent && rules.canAskForOrder(s, actor(imp)) && isDo(imp) && /delivery order/.test(`${imPlan?.title} ${imPlan?.body}`)) {
    doing(imp, "asks another agent for the delivery order", () => COMMANDS.askForOrder(st, actor(imp), id, ASKED_AGENT)); return true;
  }
  // the bank asked for the credit declines to issue it: the importer applies to another, by its e-mail
  const lcAsked = s.checklist.find((i) => i.type === "LC" && isOpen(i) && !i.doc && st.orgs[i.owner]?.kind === "bank");
  if (pace === "credit-declined" && !turned && lcAsked && isDo(lcAsked.owner) && rules.canDeclineCredit(st, s, actor(lcAsked.owner))) { const k = lcAsked.owner; declined.add("bank"); taking(k, "declines to issue the credit", () => COMMANDS.declineCredit(st, actor(k), id, "QB-D1", "The applicant's credit line is fully used")); return true; }
  // the party the importer left the clearance to names the brokerage, when its own next step says so
  const arranger = s.clearance?.by;
  if (arranger && planOf(arranger)?.primary?.kind === "nameBroker") { doing(arranger, "names the customs broker", () => COMMANDS.nameBroker(st, actor(arranger), id, "tpartner")); return true; }
  // the broker answers the shipment its client asked it to take on, from its requests (or declines it)
  if (s.awaitingBroker && s.brokerAskedAt && s.broker !== s.awaitingBroker && !rules.awaitsVerification(st, s.awaitingBroker)) {
    const b = s.awaitingBroker;
    if (pace === "broker-declines" && !turned) { declined.add(b); taking(b, "declines the shipment", () => COMMANDS.declineShipment(st, actor(b), id, "No capacity this month")); return true; }
    doing(b, "accepts the shipment", () => COMMANDS.acceptShipment(st, actor(b), id)); return true;
  }
  // a brokerage the importer appointed for the first time answers the appointment, and takes the file it was signed for
  if (s.awaitingBroker && !s.broker && !rules.awaitsVerification(st, s.awaitingBroker) && st.mandates.some((m) => m.importer === imp && m.broker === s.awaitingBroker && m.state === "requested")) {
    const b = s.awaitingBroker;
    if (pace === "appointment-declined" && !turned) { declined.add(b); taking(b, "declines the appointment", () => COMMANDS.declineAppointment(st, actor(b), imp, "No capacity this month")); return true; }
    doing(b, "accepts the appointment, and the shipment with it", () => COMMANDS.acceptAppointment(st, actor(b), imp)); return true;
  }
  // the importer signs its broker's appointment for this shipment first, as it does on opening the file, when its next
  // step says so
  const signing = planOf(imp);
  // and chooses another broker when the one it asked declined
  // (or holds the choice: until the supplier's documents are in, or the goods are)
  const holds = !s.broker && !s.awaitingBroker && !declined.size && ((pace === "broker-after-docs" && s.checklist.some((i) => i.owner === s.exporter && isOpen(i) && !i.doc)) || (pace === "broker-at-arrival" && !hasArrived(s, now)) || (pace === "broker-after-release" && s.checklist.some((i) => i.type !== "MANDATE" && i.owner !== s.importer && isOpen(i) && !i.doc)));
  if (signing?.tone === "do" && signing.primary?.kind === "broker" && !holds) {
    if ((pace === "broker-after-docs" || pace === "broker-at-arrival" || pace === "broker-after-release") && !s.broker && !s.awaitingBroker) turned = true;
    // from the file itself: a brokerage new to Sila invited by its e-mail (the file waits for it to register), one on
    // Sila found by its e-mail (its appointment to sign), or the brokerage it invited before, the file set to wait for it
    if (how.broker === "in-file" && !s.awaitingBroker && !declined.size) { doing(imp, "invites a brokerage new to Sila from the file", () => COMMANDS.inviteBroker(st, actor(imp), "Neva Customs Brokerage", "ops@neva-brokerage.example", id)); return true; }
    if (how.broker === "known-in-file" && !s.awaitingBroker && !declined.size) { doing(imp, "adds a brokerage on Sila by its e-mail from the file", () => COMMANDS.inviteBroker(st, actor(imp), "Deklarant Servis LLC", "ops@deklarant-servis.ru", id)); return true; }
    const invited = st.mandates.find((m) => m.importer === imp && m.state === "pending" && !st.orgs[m.broker]?.member)?.broker;
    if (how.broker === "waits" && !s.awaitingBroker && invited && !declined.size) { doing(imp, "has the file wait for the brokerage it invited", () => COMMANDS.correctDetails(st, actor(imp), id, { awaiting: invited })); return true; }
    // the brokerage it invited, once registered; else one it appointed before (another, where that one declined)
    const b = s.awaitingBroker && st.orgs[s.awaitingBroker]?.member ? s.awaitingBroker : declined.has("tpartner") ? "deklarant" : "tpartner";
    // (one it appointed already takes the shipment under that appointment, nothing signed: the owner, 7 November)
    if (st.mandates.some((m) => m.importer === imp && m.broker === b && m.state === "active")) { doing(imp, declined.size ? "asks another broker to take the shipment on" : `gives the shipment to ${nm(b)}, its broker`, () => COMMANDS.chooseBroker(st, actor(imp), id, b, how.share && !s.customs.declined)); return true; }
    doing(imp, b === s.awaitingBroker ? "signs the appointment of the brokerage it invited" : `appoints ${nm(b)}`, () => COMMANDS.appointBroker(st, actor(imp), b, how.share && !s.customs.declined, id)); return true;
  }
  // it sends the supplier's invoice back for correction, once it is in
  const inv = s.checklist.find((i) => i.type === "INV");
  // ---- the exceptions (docs/build/FACTS-PLAN.md step 5): what the checks leave the importer to settle, settled by it once
  // the invoice is in, while the declaration isn't prepared: the invoice's origin or codes taken onto the file, or a
  // corrected invoice asked of the supplier (always for prices other than the proforma's)
  const settles = !turned && inv?.doc && inv.state !== "needs_correction" && s.declaration.state === "not_ready"
    ? flagsFor(st, s, imp).find((f) => (pace === "origin-differs" && f.kind === "difference" && f.check.key === "origin")
      || (pace === "code-differs" && f.kind === "difference" && f.check.key === "declared") || (pace === "price-differs" && f.kind === "price")) : undefined;
  if (settles && inv?.doc) {
    // (by sea it takes the invoice's, by air and road it asks for a corrected invoice: every payment meets both)
    const takes = pace !== "price-differs" && s.mode === "sea", sent = st.docs[inv.doc];
    if (takes && pace === "origin-differs") { taking(imp, "takes the invoice's country of origin onto the file", () => COMMANDS.correctDetails(st, actor(imp), id, { origin: sent.lines![0].origin! })); return true; }
    if (takes) { taking(imp, "takes the invoice's codes onto the file", () => COMMANDS.correctDetails(st, actor(imp), id, { codes: s.lines.map((l) => SIBLING[l.hs!] ?? l.hs!) })); return true; }
    if (rules.canReturn(st, actor(imp), s, inv)) { taking(imp, "asks the supplier for a corrected commercial invoice", () => COMMANDS.returnItem(st, actor(imp), id, inv.key, settles.check.detail)); return true; }
  }
  // the supplier's packing list sent in the invoice's place (the form warned of its title, and the supplier signed it):
  // the importer, opening it, sends it back
  if (pace === "wrong-slot" && !turned && inv?.doc && inv.state !== "needs_correction" && rules.canReturn(st, actor(imp), s, inv)) {
    taking(imp, "sends back the packing list sent as the commercial invoice", () => COMMANDS.returnItem(st, actor(imp), id, inv.key, { en: "The file sent is the packing list, not the commercial invoice" })); return true;
  }
  // a document sent back once its deadline had passed: its deadline no longer applies (D800)
  // (where every document came in on its last day and could be filed at once, the importer reads one the day after its
  // deadline: the turn is taken late, never skipped; release run 389, Saudi lamps by road with the broker filing at once)
  const lateable = (i: (typeof s.checklist)[number]) => !!i.doc && !!i.dueAt && i.state !== "needs_correction"
    && !["MANDATE", "LC"].includes(i.type) && st.orgs[i.owner]?.kind !== "bank" && i.owner !== imp && rules.canReturn(st, actor(imp), s, i);
  if (pace === "returned-late" && !turned && !s.checklist.some((i) => lateable(i) && homeDay(now) > homeDay(Date.parse(i.dueAt!)))) {
    const first = s.checklist.filter(lateable).sort((x, y) => x.dueAt!.localeCompare(y.dueAt!))[0];
    if (first) { now = Math.max(now, Date.parse(first.dueAt!) + DAY); dailyRound(`the day after the ${first.label.en.toLowerCase()} was due`); }
  }
  const lateBack = pace === "returned-late" && !turned ? s.checklist.find((i) => lateable(i) && homeDay(now) > homeDay(Date.parse(i.dueAt!))) : undefined;
  if (lateBack) { taking(imp, `sends the ${lateBack.label.en} back for correction after its deadline`, () => COMMANDS.returnItem(st, actor(imp), id, lateBack.key, { en: "The marks and numbers differ from the packing list" })); return true; }
  if (pace === "returns-invoice" && !turned && inv?.doc && inv.state === "checked") { taking(imp, "sends the commercial invoice back for correction", () => COMMANDS.returnItem(st, actor(imp), id, inv.key, { en: "The unit price differs from the proforma" })); return true; }
  // customs asks a question on the file sent to it before arrival
  if (pace === "customs-asks" && !turned && atCustoms(s) && s.declaration.state === "not_ready") { taking(CUSTOMS, "asks the importer a question", () => COMMANDS.askQuestion(st, actor(CUSTOMS), id, { en: "What is the unit price before the discount?" })); return true; }
  // and, once its bank issues the credit, asks the bank to amend it where it reads something to change (its own reading:
  // Sila compares nothing), by sending it back with its reason, once
  const credit = s.checklist.find((i) => i.type === "LC"), issued = credit?.doc ? st.docs[credit.doc] : undefined;
  if (["amended", "amendment-declined", "amendment-rejected"].includes(pace) && !turned && credit && issued && st.orgs[issued.submittedBy]?.kind === "bank" && issued.version === 1 && !credit.amendAsked && issued.amendment?.state !== "pending" && rules.canReturn(st, actor(imp), s, credit)) {
    taking(imp, "asks its bank to amend the credit", () => COMMANDS.returnItem(st, actor(imp), id, credit.key, { en: "Extend the latest shipment date by two weeks" })); return true;
  }
  // the importer cancels the file once its credit is issued and taken: the cancellation goes to the credit's bank, and
  // the credit is cancelled only with its beneficiary's agreement (UCP 600 Art. 10(a)); the seller agrees, or keeps it
  if ((pace === "credit-cancelled" || pace === "credit-kept") && !turned && creditStands(st, s) && !s.creditCancel && !eblLive(st, s)) { taking(imp, "cancels the file, its credit issued", () => COMMANDS.cancelShipment(st, actor(imp), id, "The order fell through", paidBack(st, id))); return true; }
  const cc = s.creditCancel;
  if (cc && !cc.outcome) {
    const bank = st.docs[creditOf(st, s)!.doc].submittedBy;
    if (!cc.sent) {
      if (!isDo(bank) || !/cancel/i.test(planOf(bank)?.title ?? "")) problems.push(`step ${step}: ${nm(bank)} is asked to cancel the credit, but is told "${toldLine(bank)}"`);
      doing(bank, "sends the credit's cancellation to the seller", () => COMMANDS.sendCreditCancel(st, actor(bank), id, "QB-CX-1")); return true;
    }
    if (!cc.answer) {
      if (!isDo(s.exporter) || !/cancel/i.test(planOf(s.exporter)?.title ?? "")) problems.push(`step ${step}: ${nm(s.exporter)} is asked to agree to cancel the credit, but is told "${toldLine(s.exporter)}"`);
      doing(s.exporter, pace === "credit-kept" ? "keeps the credit" : "agrees to cancel the credit", () => COMMANDS.answerCreditCancel(st, actor(s.exporter), id, pace !== "credit-kept", pace === "credit-kept" ? "The goods are made; we ship as agreed" : "")); return true;
    }
    if (!isDo(bank) || !/^Record/.test(planOf(bank)?.title ?? "")) problems.push(`step ${step}: ${nm(bank)} records the credit's cancellation, but is told "${toldLine(bank)}"`);
    const keep = !cc.answer.accept;
    doing(bank, keep ? "records the credit standing" : "records the credit cancelled", () => COMMANDS.recordCreditCancel(st, actor(bank), id, !keep, "QB-CX-2")); return true;
  }
  // the bank amends the credit as asked: a new version with its amendment number, for the seller to accept
  if (credit?.amendAsked && credit.doc) {
    const was = st.docs[credit.doc], bank = credit.owner;
    if (!isDo(bank) || !/amendment/.test(planOf(bank)?.title ?? "")) problems.push(`step ${step}: ${nm(bank)} is asked to amend the credit, but is told "${toldLine(bank)}"`);
    if (pace === "amendment-declined") { doing(bank, "declines the amendment", () => COMMANDS.declineAmendment(st, actor(bank), id, credit.key, "QB-AD1", "The new date runs past the applicant's facility")); return true; }
    doing(bank, "amends the credit (amendment 1)", () => FORM.submitDocument(st, actor(bank), id, credit.key, { name: "LC-amendment-1.pdf", size: 1000, sha256: (n++).toString(16).padStart(64, "0") }, "member", undefined,
      { ...entered("LC"), number: was.number, latestShipment: iso(Date.parse(was.latestShipment ?? iso(ETD + 10 * DAY)) + 14 * DAY).slice(0, 10), amendment: "1" } as Entered));
    return true;
  }
  // the seller answers the amendment: it accepts it
  const amendment = s.docs.map((d) => st.docs[d]).find((d) => d?.type === "LC" && d.amendment?.state === "pending");
  if (amendment) {
    const p = planOf(s.exporter);
    if (p?.tone !== "do" || p.primary?.kind !== "link" || p.primary.href !== "#amendment") problems.push(`step ${step}: amendment ${amendment.amendment!.no} waits for ${nm(s.exporter)}, but it is told "${toldLine(s.exporter)}"`);
    const accept = pace !== "amendment-rejected";
    doing(s.exporter, `${accept ? "accepts" : "rejects"} amendment ${amendment.amendment!.no} to the credit`, () => COMMANDS.answerAmendment(st, actor(s.exporter), id, amendment.id, accept));
    return true;
  }
  // a credit: the importer asks its bank for it, with the supplier's proforma, when its next step says so
  const lc = s.checklist.find((i) => i.type === "LC");
  const proforma = s.checklist.find((i) => i.type === "PROFORMA");
  if (s.payment === "lc" && lc && isOpen(lc) && (lc.owner === imp || lc.owner === s.importer) && proforma?.doc && signing?.primary?.kind === "bank") { doing(imp, declined.has("bank") ? "applies to another bank for the credit" : "asks its bank for the credit", () => COMMANDS.shareWithBank(st, actor(imp), id, declined.has("bank") ? SECOND_BANK : "severny", [proforma.doc!], [lc.key])); return true; }
  // a collection: the importer names its bank, which takes it on (at once, or once the seller's documents are in)
  const sellerDone = () => !s.checklist.some((i) => i.owner === s.exporter && isOpen(i));
  if (s.payment === "cad" && !s.bank && (pace !== "bank-late" || sellerDone())) { doing(imp, "names its bank for the collection", () => COMMANDS.nameBank(st, actor(imp), id, "severny")); return true; }
  if (s.payment === "cad" && s.bank && !s.collecting && pace === "bank-declines" && !turned) { taking(s.bank, "declines the collection", () => COMMANDS.answerCollection(st, actor(s.bank!), id, false, "QB-X", "No relationship with the remitting bank")); return true; }
  if (s.payment === "cad" && s.bank && !s.collecting && (pace !== "takes-late" || sellerDone())) { doing(s.bank, "takes on the collection", () => COMMANDS.answerCollection(st, actor(s.bank!), id, true)); return true; }
  // Rosselkhoznadzor's measure on the meat among the goods, from their origin, in a directive published while the file
  // runs and recorded by Sila's reviewer: a ban, lifted at once, or every consignment sampled (enhanced laboratory
  // control), lifted once the goods are in, each by its next directive (a measure comes onto Sila only from the body's own text)
  const invoiced = s.checklist.some((i) => i.type === "INV" && !!i.doc);
  const rsn = Object.values(st.orgs).find((o) => o.kind === "agency" && !o.removed && authority(o) === "ru-rsn");
  const food = s.lines.find((l) => l.hs?.startsWith("0201"));
  if ((pace === "measure-test" || pace === "measure-ban") && !turned && rsn && food && invoiced && !isDeclared(s)) {
    taking("sila", `records Rosselkhoznadzor's directive on the goods from their origin (${pace === "measure-ban" ? "a ban" : "every consignment sampled"})`, () => COMMANDS.publishBan(st, actor("sila"), { body: rsn.id, ref: "RSN-M-26-114", issued: iso(now), hs: [food.hs!.slice(0, 6)],
      product: { en: "Chilled beef", ru: "Говядина охлажденная" }, countries: [s.origin.country], action: pace === "measure-ban" ? "ban" : "test", hazard: { en: "Foot-and-mouth disease reported", ru: "Сообщение о ящуре" } }));
    return true;
  }
  const measure = (st.measures ?? []).find((m) => m.ref === "RSN-M-26-114" && !m.lifted);
  if (measure && (measure.action === "ban" || now >= arrival())) { ofItsOwn("sila", "records Rosselkhoznadzor's directive lifting its measure", () => COMMANDS.liftBan(st, actor("sila"), { body: measure.org, lifts: [measure.ref], ref: "RSN-M-26-131", issued: iso(now) })); return true; }
  // a body's ban on the goods from their origin, recorded by Sila from its circular: lifted, or the file cancelled under it
  if ((pace === "ban-lifted" || pace === "ban-cancels") && !turned && invoiced && !isDeclared(s)) {
    taking("sila", "records a customs circular banning the goods from their origin", () => COMMANDS.publishBan(st, actor("sila"), { body: CUSTOMS, ref: "FCS-C-26-31", issued: iso(now),
      product: { en: "These goods" }, hazard: { en: "Pending a safety review of the origin's exports" }, hs: [s.lines[0].hs!], countries: [s.origin.country] }));
    return true;
  }
  if (pace === "ban-lifted" && turned && (st.measures ?? []).some((m) => m.ref === "FCS-C-26-31" && !m.lifted)) { ofItsOwn("sila", "records the ban lifted", () => COMMANDS.liftBan(st, actor("sila"), { body: CUSTOMS, lifts: ["FCS-C-26-31"], ref: "FCS-C-26-44", issued: iso(now) })); return true; }
  // a document rule Sila's staff add for these goods from a change the watcher found; the post's head signs it
  if (pace === "rule-added" && !turned && proformaIn && !isDeclared(s)) {
    taking("sila", "adds a document rule from a change the watcher found", () => {
      COMMANDS.regulationChanged(st, actor("sila"), { source: "fts-news", publisher: { en: "FCS" }, title: { en: "Announcements" }, url: "https://www.customs.gov.ru/CustomAnnouncement", rules: [], added: ["Circular 32/2026: pre-shipment inspection"], removed: [] });
      COMMANDS.addRule(st, actor("sila"), { layer: "goods", type: "INSPECTION", owner: "exporter", due: "before_shipping", when: { hs: [s.lines[0].hs!.slice(0, 4)] },
        source: { en: "FCS letter № 32/2026" }, note: { en: "A pre-shipment inspection certificate" } });
      COMMANDS.decideRegChange(st, actor("sila"), st.regChanges![0].id, "rules_changed", "A pre-shipment inspection is now asked for these goods", [st.rules.at(-1)!.id]);
    });
    return true;
  }
  // a new release of Sila carries a document rule the running one didn't have (for other goods): the server publishes it
  // on start, and it applies at every post at once
  if (pace === "release-adds-rule" && !turned && proformaIn && !isDeclared(s)) {
    const r = st.rules.find((x) => x.active && x.layer === "goods" && !s.checklist.some((i) => i.rule === x.id) && RULES.some((y) => y.id === x.id));
    if (r) {
      // (the running release as it was: without the rule)
      taking("sila", `a new release of Sila carries rule ${r.id}`, () => { st.rules = st.rules.filter((x) => x.id !== r.id); COMMANDS.publishRules(st, actor("sila")); });
      return true;
    }
  }
  // a rule Sila turns off while its document is still to come
  // (a rule about the goods or their origin, else the packing list's, which the invoice may stand for anyway (ТК ЕАЭС
  // ст. 29, Решение Совета ЕЭК № 49 п. 23; графы 31, 35 и 38 ДТ, Решение КТС № 257): not the transport document's or
  // the payment's, which the file can't go on without)
  const ruledBy = (ok: (r: (typeof st.rules)[number]) => boolean) => s.checklist.find((i) => i.owner === s.exporter && i.state === "to_submit" && st.rules.some((r) => r.id === i.rule && r.active && ok(r)));
  const ruled = ruledBy((r) => r.layer === "goods" || r.layer === "origin") ?? ruledBy((r) => r.id === "B-PL");
  // (or, where nothing such is to come yet, the packing list's before its invoice decides it: the commercial invoice
  // decides it, графы 31, 35 и 38 ДТ, Решение КТС № 257, and with the rule off it isn't asked whatever the invoice
  // gives)
  const plRule = !ruled ? st.rules.find((r) => r.id === "B-PL" && r.active) : undefined;
  if (pace === "rule-off" && !turned && (ruled || plRule)) { taking("sila", `turns off the rule asking the ${ruled ? ruled.label.en : "packing list"}`, () => COMMANDS.toggleRule(st, actor("sila"), ruled ? ruled.rule! : plRule!.id)); return true; }
  // a paper bill the importer sends back once its originals reached it: the full set goes back to the bill's sender, and
  // the corrected bill is issued against it (its own originals then travel again)
  const billIn = s.checklist.find((i) => i.type === "BL" && !!i.doc && i.state !== "needs_correction");
  if (pace === "paper-amended" && !turned && billIn && s.originalsSent && !isDeclared(s) && rules.canReturn(st, actor(imp), s, billIn)) {
    taking(imp, `sends the ${billIn.label.en} back for correction once its originals reached it`, () => COMMANDS.returnItem(st, actor(imp), id, billIn.key, { en: "The notify party is not ours" }));
    return true;
  }
  // every document from another party sent back once for correction as it comes in: by the importer, or its broker
  const returner = pace === "returns-every" ? imp : pace === "broker-returns" ? s.broker : undefined;
  const back = returner && s.checklist.find((i) => !!i.doc && !once.has(i.key) && i.state !== "needs_correction" && !["MANDATE", "LC"].includes(i.type) && st.orgs[i.owner]?.kind !== "bank"
    && rules.canReturn(st, actor(returner), s, i));
  if (returner && back) { once.add(back.key); taking(returner, `sends the ${back.label.en} back for correction`, () => COMMANDS.returnItem(st, actor(returner), id, back.key, { en: "The marks and numbers differ from the packing list" })); return true; }
  // customs asks for documents on the file sent to it: the invoice again, and one not on the file
  const invIn = s.checklist.some((i) => i.type === "INV" && !!i.doc);
  if (pace === "customs-asks-docs" && !turned && atCustoms(s) && !isDeclared(s) && invIn) {
    taking(CUSTOMS, "asks for the invoice again and the contract of sale", () => COMMANDS.askDocuments(st, actor(CUSTOMS), id, [{ type: "INV", text: { en: "Show the discount line by line" } }, { type: "CONTRACT", text: { en: "The contract of sale, for the price agreed" } }], iso(now + 7 * DAY))); return true;
  }
  // customs asks for the invoice again; the importer answers in words, customs insists, and the invoice is asked of its issuer
  if (pace === "answered-in-words" && !turned && atCustoms(s) && !isDeclared(s) && invIn) {
    taking(CUSTOMS, "asks for the invoice again", () => COMMANDS.askDocuments(st, actor(CUSTOMS), id, [{ type: "INV", text: { en: "Show the discount line by line" } }])); return true;
  }
  const askedQ = s.customs.questions.find((q) => !!q.type && q.state === "open" && !q.thread?.length);
  if (pace === "answered-in-words" && askedQ && !once.has("words") && isDo(imp)) {
    once.add("words"); doing(imp, "answers in words instead of the document", () => COMMANDS.replyQuestion(st, actor(imp), id, askedQ.id, { en: "The invoice in the file already shows the discount" })); return true;
  }
  const worded = s.customs.questions.find((q) => !!q.type && q.state === "answered" && q.thread?.length === 1);
  if (pace === "answered-in-words" && worded && !once.has("insists")) {
    once.add("insists"); ofItsOwn(CUSTOMS, "insists on the document", () => COMMANDS.replyQuestion(st, actor(CUSTOMS), id, worded.id, { en: "We need the corrected invoice itself" })); return true;
  }
  // customs asks a question, the importer answers, customs replies, and the importer answers again
  if (pace === "question-follow-up" && !turned && atCustoms(s) && !isDeclared(s)) { taking(CUSTOMS, "asks the importer a question", () => COMMANDS.askQuestion(st, actor(CUSTOMS), id, { en: "What is the unit price before the discount?" })); return true; }
  const answered = s.customs.questions.find((q) => !q.type && q.state === "answered" && !q.thread?.length);
  if (pace === "question-follow-up" && answered && !once.has("follow-up")) {
    once.add("follow-up"); ofItsOwn(CUSTOMS, "replies to the importer's answer", () => COMMANDS.replyQuestion(st, actor(CUSTOMS), id, answered.id, { en: "Then what list price is the discount taken from?" })); return true;
  }
  // the importer's bank asks the importer for a document of the deal, as every party asks ("Request a document")
  if (pace === "bank-asks" && !turned && s.bank && bankSpace(st, s, s.bank) && !rules.askRefusal(st, s, actor(s.bank), "CONTRACT", s.importer)) {
    const k = s.bank; taking(k, "asks the importer for the sales contract", () => COMMANDS.askDocument(st, actor(k), id, "CONTRACT", s.importer)); return true;
  }
  // a document left past its last day, once the importer has reminded the supplier: the morning round sends the overdue
  // reminder (manual run 1 of round 2, D895: no walk let a document run late, so no test read that e-mail)
  if (pace === "reminders" && once.has(`remind ${imp}`) && !once.has("overdue")) {
    const late = s.checklist.filter((i) => i.owner === s.exporter && isOpen(i) && !i.doc && !!i.dueAt && !heldBack(st, s, i)).sort((x, y) => x.dueAt!.localeCompare(y.dueAt!))[0];
    if (late) { once.add("overdue"); now = Math.max(now, Date.parse(late.dueAt!) + DAY); dailyRound(`the day after the ${late.label.en.toLowerCase()} was due`); snapshot(`the day after the ${late.label.en.toLowerCase()} was due`); return true; }
  }
  // the importer reminds the supplier of what it owes now, and its broker reminds whoever else is late
  if (pace === "reminders") for (const [by, to] of [[imp, s.exporter], [s.broker, s.forwarder ?? s.line ?? s.agent]] as const) {
    if (!by || !to || !st.orgs[to] || once.has(`remind ${by}`)) continue;
    const keys = s.checklist.filter((i) => i.owner === to && isOpen(i) && !i.doc && isActionable(i, s, now) && !heldBack(st, s, i)).map((i) => i.key);
    if (!keys.length) continue;
    once.add(`remind ${by}`);
    taking(by, `reminds ${nm(to)} of ${keys.length} document(s)`, () => COMMANDS.requestItems(st, actor(by), id, to, keys)); return true;
  }
  // what customs or an agency asked for, that another party issues: the importer's side asks it of that party
  for (const org of [imp, s.broker]) {
    const p = org ? planOf(org) : undefined;
    if (org && p?.tone === "do" && p.primary?.kind === "passOn") { const keys = (p.primary as { keys: string[] }).keys; doing(org, `asks ${nm(s.checklist.find((i) => i.key === keys[0])?.from)} for what was asked`, () => COMMANDS.passOn(st, actor(org), id, keys)); return true; }
  }
  // under a credit, the bank refused the transport document: the broker, which reads it as sent, asks the importer for a
  // correction to it (its own send back isn't offered there), and the importer asks the seller (manual run E5, D854)
  const billRefused = pace === "named-bill" && s.broker && s.broker !== imp && !once.has("broker-asks")
    ? s.checklist.find((i) => TRANSPORT.includes(i.type) && i.state === "needs_correction" && !!i.bankReturn && rules.canAskImporter(st, actor(s.broker!), s, i)) : undefined;
  if (billRefused) { once.add("broker-asks"); taking(s.broker!, `asks ${nm(imp)} for a correction to the ${billRefused.label.en}`, () => COMMANDS.askImporter(st, actor(s.broker!), id, billRefused.key, { en: "The notify party differs from the declaration" })); return true; }
  { const p = planOf(imp);
    if (p?.tone === "do" && p.primary?.kind === "askSeller") { const key = (p.primary as { key: string }).key; doing(imp, `asks ${nm(s.checklist.find((i) => i.key === key)?.owner)} for the correction its broker asked`, () => COMMANDS.answerBrokerAsk(st, actor(imp), id, key, { seller: true })); return true; } }
  // the seller makes a set for its own bank, to present outside Sila (Sila makes its PDF); or presents a set of what it
  // has so far to the buyer's bank, before the rest is in
  if (pace === "set-made" && !turned && s.bank && rules.canMakeBankSet(st, s, actor(s.exporter))) {
    const docs = bankSetDocs(st, s).map((d) => d.id).filter((d) => seesDoc(st, s, s.exporter, d));
    const inv = docs.find((d) => st.docs[d]?.type === "INV");
    if (pace === "set-made" && inv) {
      taking(s.exporter, "makes a set for its own bank, to present outside Sila", () => {
        const x = COMMANDS.makeBankSet(st, actor(s.exporter), id, docs, { bank: SELLER_BANK.name, ref: creditOf(st, s)?.ref ?? "OC-26-118" })!;
        COMMANDS.recordSetPdf(st, null, id, x, { sha256: (n++).toString(16).padStart(64, "0"), size: 90_000, pages: docs.length + 1 });
      });
      return true;
    }
  }
  // or presents a set of the credit's documents with one called for still missing: its call, on the file; the bank refuses it
  if (pace === "presents-short" && !turned && s.bank && rules.canMakeBankSet(st, s, actor(s.exporter))) {
    const docs = bankSetDocs(st, s).map((d) => d.id).filter((d) => seesDoc(st, s, s.exporter, d));
    const tr = docs.some((d) => TRANSPORT.includes(st.docs[d]?.type));
    if (docs.some((d) => st.docs[d]?.type === "INV") && tr && notIn(st, s, docs).length) {
      taking(s.exporter, "presents the documents it has, one the credit calls for still missing", () => { const x = COMMANDS.makeBankSet(st, actor(s.exporter), id, docs)!; COMMANDS.presentBankSet(st, actor(s.exporter), id, x, SELLER_BANK.name); });
      return true;
    }
  }
  // documents: whoever is told to send one
  if (sendTold()) return true;
  // the eBL: drafted, checked, issued, passed on, surrendered (between companies Sila verified)
  if (verifyMove()) return true;
  if (eblMove()) return true;
  // the originals on paper: whoever is told to send them records the courier
  for (const org of parties()) {
    const p = planOf(org);
    if (p?.tone === "do" && p.primary?.kind === "link" && p.primary.href.endsWith("#set-originals")) { const x = sets()[0]; doing(org, "sends the set's originals to the bank by courier", () => COMMANDS.sendSetOriginals(st, actor(org), id, x.id, "DHL", `DHL-S${step}`)); return true; }
    // the order, before anything the supplier sends: it reads it and accepts it (declining is its own walk)
    if (p?.tone === "do" && p.primary?.kind === "link" && p.primary.href === "#order" && org === file().exporter) { doing(org, "reads the order and accepts it", () => COMMANDS.answerOrder(st, actor(org), id, true)); return true; }
    // a change to the order it accepted, put to it by the importer's side: it reads the change and accepts it
    if (p?.tone === "do" && p.primary?.kind === "link" && p.primary.href === "#order-change" && org === file().exporter) { doing(org, "reads the change to the order and accepts it", () => COMMANDS.answerOrderChange(st, actor(org), id, true)); return true; }
    // paid in advance: the seller confirms the importer's payment reached its account
    if (p?.tone === "do" && p.primary?.kind === "payment" && p.primary.act === "arrived") { doing(org, "confirms the payment reached it", () => COMMANDS.confirmPayment(st, actor(org), id)); return true; }
    // approved or filed: customs releases the goods in its system, and the importer marks it (the owner, 6 November);
    // as in practice, after its broker filed the declaration where the broker still has that to do
    if (p?.primary?.kind === "released" && org === importerSide(st, file()) && (file().declaration.state === "filed" || !file().broker || org === file().broker || planOf(file().broker!)?.tone !== "do")) { doing(org, "marks the goods released by customs", () => COMMANDS.recordRelease(st, actor(org), id, file().declaration.state === "filed" ? undefined : { no: dtNo(file(), "0000009") })); return true; }
    // the arrival date the transport document didn't give: the importer adds it from the carrier's notice
    if (p?.tone === "do" && p.primary?.kind === "link" && p.primary.href === "#dates" && org === importerSide(st, file())) { doing(org, "adds when the goods arrive", () => COMMANDS.updateDates(st, actor(org), id, undefined, field(Math.max(ETA, Date.parse(file().etd ?? iso(ETD)) + 20 * DAY)))); return true; }
    if (p?.tone === "do" && p.primary?.kind === "link" && p.primary.href === "#originals") {
      // (or has the bill released by telex at origin, in place of a courier)
      if (pace === "telex-released" && !turned && rules.canReleaseByTelex(st, file(), actor(org))) { turned = true; doing(org, "has the bill released by telex", () => COMMANDS.releaseByTelex(st, actor(org), id, `TLX-${step}`)); return true; }
      doing(org, "sends the originals by courier", () => COMMANDS.sendOriginals(st, actor(org), id, "DHL", `DHL-${step}`)); return true;
    }
    if (p?.tone === "do" && p.primary?.kind === "link" && p.primary.href === "#originals-back") { doing(org, "sends the original bills of lading back by courier", () => COMMANDS.returnOriginals(st, actor(org), id, "Aramex", `ARX-${step}`)); return true; }
    // the seller's documents all in for the bank but not presented with the last of them (Sila's check held them, or they
    // were in before the bank was): it corrects the document held, or presents them as they are
    if ((p?.tone === "do" || p?.tone === "fix") && p.primary?.kind === "link" && p.primary.href === "#bank" && org === file().exporter) {
      const due = presentationDue(st, file(), iso(now));
      // (Sila's check held them: the turn of the paces that plant what it finds; a late presentation's turn is the bank's refusal)
      if (due?.held.length && pace !== "presents-late") turned = true;
      if (due?.held.length && pace === "corrects-for-bank" && !once.has("inv-corrected")) { once.add("inv-corrected"); submit(file().checklist.find((i) => i.type === "INV")!.key, org); return true; }
      // (the invoice made out to another buyer: the seller reissues it to the applicant)
      if (due?.held.length && pace === "invoice-other-buyer" && !once.has("buyer-corrected")) {
        if (!due.held.some((r) => r.label.en === "Invoice made out to the applicant")) problems.push(`step ${step}: the presentation is held on ${due.held.map((r) => r.label.en).join(", ")}, not the invoice made out to another buyer`);
        once.add("buyer-corrected"); submit(file().checklist.find((i) => i.type === "INV")!.key, org); return true;
      }
      // (the insurance certificate issued after loading: the seller has the insurer state its cover effective from shipment)
      if (due?.held.length && pace === "insurance-late" && !once.has("ins-corrected")) {
        if (!due.held.some((r) => r.label.en === "Insurance" && /after the goods were shipped/.test(r.detail.en))) problems.push(`step ${step}: the presentation is held on ${due.held.map((r) => r.label.en).join(", ")}, not the insurance dated after shipment`);
        once.add("ins-corrected"); submit(file().checklist.find((i) => i.type === "INSCERT")!.key, org); return true;
      }
      // (or makes its own set of them and presents that, through its bank)
      if (due?.held.length && pace === "set-presented") {
        doing(org, "makes its own set of the documents and presents it", () => { const x = COMMANDS.makeBankSet(st, actor(org), id, due.docs)!; COMMANDS.presentBankSet(st, actor(org), id, x, SELLER_BANK.name); });
        return true;
      }
      if (((pace === "insurance-late" && once.has("ins-corrected")) || (pace === "invoice-other-buyer" && once.has("buyer-corrected"))) && due?.held.length) problems.push(`step ${step}: the corrected document still leaves the presentation held on ${due.held.map((r) => r.label.en).join(", ")}`);
      doing(org, due?.held.length ? "presents its documents as they are" : "presents its documents to the bank", () => COMMANDS.presentAsTheyAre(st, actor(org), id)); return true;
    }
    // a credit's documents refused and not waived: the seller sends a corrected commercial invoice, presented again
    if (p?.tone === "fix" && org === file().exporter && ["not-waived", "set-presented", "refused-returning", "returning-named", "refused-instructions", "waiver-declined", "not-waived-returned", "refused-twice"].includes(pace) && /discrepanc|refused the documents|returned the documents|Correct the refused documents/.test(p.title) && p.primary?.kind === "link"
      // (refused with notice of return, or returned after the applicant's answer: the seller corrects them once they are back)
      && !(["refused-returning", "waiver-declined", "not-waived-returned"].includes(pace) && !/returned the documents|Correct the refused documents/.test(p.title))
      // (held for the applicant's answer, it corrects once the applicant said it doesn't waive; refused twice, only once)
      && !(pace === "not-waived" && !sets()[0]?.waiver) && !(pace === "refused-twice" && once.has("inv-corrected"))) { once.add("inv-corrected"); submit(file().checklist.find((i) => i.type === "INV")!.key, org); return true; }
    // a question from customs: answered in words, in the file
    if (p?.tone === "do" && p.primary?.kind === "link" && p.primary.href.endsWith("#questions")) {
      const q = file().customs.questions.find((x) => x.state === "open")!, again = !!q.answer || !!q.thread?.length;
      doing(org, again ? "replies in the question's conversation" : "answers customs' question", () => (again ? COMMANDS.replyQuestion : COMMANDS.answerQuestion)(st, actor(org), id, q.id, again ? { en: "The list price is USD 12; the discount is 2 a piece for the volume" } : { en: "USD 10 a piece; there is no discount" }));
      return true;
    }
    // the collection unpaid: the seller instructs its bank, as the turn has it: hold the documents while the buyer may
    // still pay (and, held, have them returned after all), present them again for less (and, unpaid again, have them
    // returned), release them to another buyer it found (against its payment, or free of it), have them returned, or the
    // draft protested; an accepted draft unpaid at maturity protested, or held while the buyer may still pay it; or, its
    // 60 days let run, no instruction at all
    const x = sets()[0], held = pace === "held-returned" && x?.instruction?.kind === "hold" && !once.has("held-then-returned");
    // (held, the seller changes its instruction of its own: from its bank card, whatever its step says)
    if ((((p?.tone === "do" || p?.tone === "fix") && p?.primary?.label === "Instruct the bank") || (held && org === s.exporter)) && x && pace !== "unpaid-lapsed") {
      const second = pace === "unpaid-again-refused" && (x.acts ?? []).filter((k) => k.kind === "unpaid").length > 1;
      const [what, kind, note, terms]: [string, UnpaidInstruction, string, Parameters<typeof COMMANDS.instructCollection>[6]] =
        held ? ["instructs the bank to return the documents after all", "return", "The buyer won't pay after all", {}]
        : pace === "unpaid-held" || pace === "held-returned" || pace === "dishonoured-held" ? [`instructs the bank to hold ${pace === "dishonoured-held" ? "the accepted draft" : "the documents"} while the buyer may still pay`, "hold", "Hold them: the buyer says it pays next week", {}]
        : pace === "unpaid-delivered" ? ["instructs the bank to release the documents to another buyer, against payment", "deliver", "", { to: "Kolos Foods, Russia", against: 800 }]
        : pace === "unpaid-delivered-free" ? ["instructs the bank to release the documents to another buyer, free of payment", "deliver", "", { to: "Kolos Foods, Russia" }]
        : pace === "unpaid-returned" || second ? ["instructs the bank to return the documents", "return", "", {}]
        : pace === "dishonoured" || pace === "unpaid-protested" ? ["instructs the bank to have the draft protested", "protest", "", {}]
        : ["instructs the bank to present the documents again for less", "amend", "Agreed with the buyer", { amount: 900 }];
      if (held) once.add("held-then-returned");
      (held ? ofItsOwn : doing)(org, what, () => COMMANDS.instructCollection(st, actor(org), id, x.id, kind, note, terms)); return true;
    }
    // (the proceeds account: one Sila verified for the seller where it has any, picked as the form offers them; else typed)
    if (p?.tone === "do" && p.primary?.kind === "link" && p.primary.href === "#collection") { const account = verifiedAccounts(st.orgs[org])[0]?.iban ?? "CN12 3456 7890"; doing(org, "gives its collection instruction", () => COMMANDS.setCollectionTerms(st, actor(org), id, how.collect === "terms"
      // its own terms: the drawee bears the charges, protest if unpaid, the documents back if refused, a draft at 90 days from the bill's date
      ? { account, charges: "drawee", protest: true, onUnpaid: "return", ...(file().collection === "da" ? { tenor: { days: 90, from: "bl" as const } } : {}) }
      : { account, charges: "drawer", protest: false, onUnpaid: "hold", ...(file().collection === "da" ? { tenor: { days: 60, from: "sight" as const } } : {}) })); return true; }
  }
  // the banks: what the bank records next on the documents presented to it, the importer's answer first
  const set = sets()[0];
  // the originals reach the importer's bank: it records them under its reference before it examines or presents
  if (set && s.bank && set.to && set.originalsSent && !set.received && !set.acts?.length) {
    // the turn: the invoice's original isn't among those that reached the collecting bank, which advises the seller at
    // once (URC 522 Art. 12(a)) and presents the documents as received
    const lacking = pace === "originals-short" && !turned && s.payment === "cad" && set.docs.length > 1 ? set.docs.find((d) => st.docs[d]?.type === "INV") : undefined;
    if (lacking) { told(set.to, "records the originals received"); taking(set.to, "records the originals received without the invoice, and advises the seller", () => COMMANDS.receiveOriginals(st, actor(set.to!), id, set.id, `QB-IN-${step}`, [{ doc: lacking, how: "missing" }])); return true; }
    doing(set.to, "records the originals received", () => COMMANDS.receiveOriginals(st, actor(set.to!), id, set.id, `QB-IN-${step}`)); return true;
  }
  if (set?.to && set.short?.sent && !set.short.in && /missing documents received/.test(planOf(set.to)?.title ?? "")) { doing(set.to, "records the documents it advised of received", () => COMMANDS.receiveOriginals(st, actor(set.to!), id, set.id, `QB-IN2-${step}`)); return true; }
  if (set && s.bank) {
    // the bank's advice to the importer, its own document: under a collection, sending it presents the documents (again,
    // on the seller's new terms); under a credit, it follows the documents taken up as complying
    if (canSendAdvice(st, s, actor(s.bank), set) && (!set.advice || nextActs(s, set, st.bankSets).includes("presented"))) {
      const d = dueFrom(st, set);
      doing(s.bank, "uploads its advice to the importer", () => COMMANDS.sendAdvice(st, actor(s.bank!), id, set.id, { name: "advice.pdf", size: 10 }, { number: `QB-ADV-${step}`, currency: (d?.currency ?? "USD").toUpperCase(), total: d?.total ?? 1000 })); return true;
    }
    // a credit's documents refused: the importer answers whether it waives the discrepancies
    const waives = ["waived", "waiver-declined", "waived-holding", "refused-twice", "presents-late"].includes(pace);
    if (planOf(imp)?.primary?.label === "Answer the refusal") { doing(imp, waives ? "waives the discrepancies" : "doesn't waive the discrepancies", () => COMMANDS.answerWaiver(st, actor(imp), id, set.id, waives)); return true; }
    const ask = importerAsk(s, set);
    // it doesn't pay a collection when asked, or an accepted draft at maturity
    // (or, presented again on the seller's new terms, it doesn't pay them either)
    const again = pace === "unpaid-again-refused" && turned && ask === "pay" && set.instruction?.kind === "amend" && set.acts?.at(-1)?.kind === "presented" && !once.has("refused-again");
    if (again) once.add("refused-again");
    if (ask && canAnswerPresentation(st, s, actor(imp), set) && (again || (!turned && (((pace === "unpaid-again" || pace === "unpaid-again-refused") && ask === "pay") || (UNPAID.includes(pace) && (ask === "pay" || ask === "accept")) || ((pace === "dishonoured" || pace === "dishonoured-held") && ask === "maturity" && now > Date.parse(maturityOf(set)!)))))) {
      (again ? doing : taking)(imp, ask === "pay" ? "refuses to pay the collection" : ask === "accept" ? "refuses to accept the draft" : "doesn't pay the accepted draft at maturity", () => COMMANDS.refuseCollection(st, actor(imp), id, set.id, ask === "pay" ? "The price is above what we agreed" : "Cash flow")); return true;
    }
    // (or, the documents held on the seller's instruction, it pays after all, of its own: it may while the bank holds them)
    if (ask && canAnswerPresentation(st, s, actor(imp), set) && pace === "unpaid-held" && turned && set.instruction?.kind === "hold" && !once.has("paid after all")) {
      once.add("paid after all"); ofItsOwn(imp, "pays the collection after all, while the bank holds the documents", () => COMMANDS.honourCollection(st, actor(imp), id, set.id)); return true;
    }
    // (an accepted draft: paid when it falls due, the importer told a week ahead)
    // (one that won't pay the draft at maturity doesn't pay it ahead)
    if (ask && canAnswerPresentation(st, s, actor(imp), set) && isDo(imp) && !((pace === "dishonoured" || pace === "dishonoured-held") && ask === "maturity" && !turned) && !((pace === "unpaid-lapsed" || pace === "unpaid-delivered") && turned) && (ask !== "maturity" || now >= Date.parse(maturityOf(set)!) - 7 * DAY) && (pace !== "pays-late" || now > arrival()) && (pace !== "shipping-guarantee" || !!s.checklist.find((i) => i.type === "DO")?.doc)) { doing(imp, { pay: "pays the collection", accept: "accepts the draft", settle: "settles the credit with its bank", maturity: "pays the accepted draft when it falls due" }[ask], () => COMMANDS.honourCollection(st, actor(imp), id, set.id)); return true; }
    const next = nextActs(s, set, st.bankSets);
    const matures = set.acts?.find((x) => x.kind === "accepted")?.maturity;
    // what the importer refused is recorded first; documents (or a draft) go back when the seller's instruction says so;
    // refused under a credit and not waived, the bank holds them for the seller's corrected ones
    const refused = set.atMaturity && !set.atMaturity.pay && next.includes("dishonoured") ? "dishonoured" : set.drawee && !set.drawee.pay && next.includes("unpaid") ? "unpaid" : undefined;
    const back = next.includes("returned") && /^(Return the documents to|Return the accepted draft|Have the draft protested|Act on)/.test(planOf(s.bank)?.title ?? "") ? "returned"
      // (released to the buyer the seller named instead, on its instruction)
      : next.includes("delivered") && set.instruction?.kind === "deliver" ? "delivered" : undefined;
    // (documents it is told to return go back, though the importer could still pay while the bank holds them)
    // (refused under a credit, the turn's bank returns them though the applicant waived (it doesn't accept the waiver),
    // or once it didn't; or, refused acting on the presenter's earlier instructions, honours them on a waiver the
    // applicant gave it directly, outside Sila: UCP 600 Art. 16(b), (c)(iii))
    const refusedLast = s.payment === "lc" && set.acts?.at(-1)?.kind === "discrepant";
    // (or refused naming the eBL it holds, not waived: it returns them, and the seller has the eBL amended)
    const eblNamed = refusedLast && (set.acts!.at(-1)!.docs ?? []).some((d) => st.docs[d]?.ebl?.state === "active" && st.docs[d]?.ebl?.holder === s.bank);
    const after = !refusedLast ? undefined : (pace === "waiver-declined" && set.waiver?.waive) || ((pace === "not-waived-returned" || (pace === "named-bill" && eblNamed)) && set.waiver && !set.waiver.waive) ? "returned" as const
      : pace === "instructions-honoured" && next.includes("complying") ? "complying" as const : undefined;
    const pick = after ?? (set.waiver && !set.waiver.waive ? undefined : refused ?? back ?? next.find((k) => ["complying", "released", "accepted", "remitted"].includes(k)) ?? (next.includes("paid") && matures && now > Date.parse(matures) ? "paid" : undefined));
    // the set the seller made, with the invoice in euros: the bank refuses it and holds the documents for corrected ones
    if (pace === "set-presented" && !set.auto && !set.acts?.length && next.includes("discrepant") && planOf(s.bank)?.tone === "do") {
      doing(s.bank, "refuses the set: the invoice is in euros", () => COMMANDS.recordBankAct(st, actor(s.bank!), id, set.id, "discrepant", `QB-R${step}`, "The invoice is in euros; the credit is in US dollars", [], { disposal: "holding" })); return true;
    }
    // the set presented short: the bank refuses it for the document not presented, and holds the rest
    if (pace === "presents-short" && !set.auto && !set.acts?.length && notIn(st, s, set.docs).length && next.includes("discrepant") && planOf(s.bank)?.tone === "do") {
      doing(s.bank, "refuses the set: a document the credit calls for wasn't presented", () => COMMANDS.recordBankAct(st, actor(s.bank!), id, set.id, "discrepant", `QB-R${step}`, "A document the credit calls for was not presented", [], { disposal: "holding" })); return true;
    }
    // the bank refuses a credit's documents, held for the applicant's waiver or for corrected ones
    // (held for the applicant's waiver, or for corrected documents; returned to the seller; or dealt with as the seller's
    // instructions with the presentation said: UCP 600 Art. 16(c)(iii))
    // (the corrected presentation refused again: held this time for the applicant's waiver)
    const twice = pace === "refused-twice" && turned && once.has("inv-corrected") && !once.has("refused-again") && !set.acts?.length;
    const disposal = twice ? "waiver" as const : ({ waived: "waiver", "not-waived": "holding", "refused-returning": "returning", "returning-named": "returning", "refused-instructions": "instructions",
      "waiver-declined": "waiver", "not-waived-returned": "holding", "instructions-honoured": "instructions", "refused-twice": "holding", "waived-holding": "holding", "named-bill": "holding", "presents-late": "waiver" } as const)[pace as "waived"];
    // (refused naming the invoice, with notice of return: the seller corrects it while the documents come back)
    // (or naming the transport document its carrier's side issued: asked of its issuer in the seller's name)
    const named = pace === "returning-named" ? set.docs.filter((d) => st.docs[d]?.type === "INV") : pace === "named-bill" ? set.docs.filter((d) => TRANSPORT.includes(st.docs[d]?.type ?? "")) : [];
    if (pick === "complying" && s.payment === "lc" && disposal && (!turned || twice) && planOf(s.bank)?.tone === "do") {
      if (twice) once.add("refused-again");
      (twice ? doing : taking)(s.bank, twice ? "refuses the corrected documents too" : "refuses the documents", () => COMMANDS.recordBankAct(st, actor(s.bank!), id, set.id, "discrepant", `QB-R${step}`, twice ? "Packing list does not show the credit number" : pace === "named-bill" ? `${s.billKind === "ebl" ? "eBL" : s.billKind === "swb" ? "Sea waybill" : "Bill of lading"} does not show the credit number` : pace === "presents-late" ? "Presented later than 21 days after the date of shipment" : "Invoice description differs from the credit", named, { disposal })); return true;
    }
    // (when its step says so: a bank may record a payment made at its counter, but the walk follows what it is told)
    if (pick && planOf(s.bank)?.tone === "do") {
      const tenor = maturityFrom(st, s, iso(now));
      // (or, the turn, a maturity five days past the one the collection instruction's tenor gives)
      const other = pace === "maturity-differs" && pick === "accepted" && !!tenor && !turned;
      const extra = pick === "accepted" ? { maturity: other ? iso(Date.parse(tenor!) + 5 * DAY) : tenor ?? iso(Math.max(now, arrival()) + 60 * DAY) } : {};
      (other ? taking : doing)(s.bank, other ? `records "accepted" with a maturity other than the tenor gives` : `records "${pick}"`, () => COMMANDS.recordBankAct(st, actor(s.bank!), id, set.id, pick, `QB-${step}`, "", [], extra)); return true;
    }
  }
  // the bank's part done, the importer closes the space it opened for it
  if (pace === "space-closed" && !turned && s.bank && s.bankSettled && bankSpace(st, s, s.bank) && !bankAtWork(st, s, s.bank)) { const k = s.bank; taking(imp, `closes ${owns(nm(k))} space`, () => COMMANDS.closeBankSpace(st, actor(imp), id, k)); return true; }
  // the documents back unpaid, the goods consigned to the bank: the seller instructs it on them, and the bank releases
  // them where it names (owner, 13 November)
  if (rules.instructsBankOnGoods(st, s, actor(s.exporter)) && !s.bankHold!.instruction) { doing(s.exporter, "instructs the bank to release the goods to another buyer", () => COMMANDS.instructBankOnGoods(st, actor(s.exporter), id, "release", "Kolos Foods, Russia")); return true; }
  if (s.bankHold?.instruction?.kind === "release" && !s.bankHold.released && rules.canReleaseGoods(st, s, actor(s.bankHold.bank))) { doing(s.bankHold.bank, "releases the goods where the seller instructed", () => COMMANDS.releaseGoods(st, actor(s.bankHold!.bank), id, `QB-G-${step}`, s.bankHold!.instruction!.to)); return true; }
  // goods consigned to the bank: it releases them once it released the documents
  if (s.bankHold && !s.bankHold.released && set?.acts?.some((x) => x.kind === "released" || x.kind === "accepted")) { doing(s.bankHold.bank, "releases the goods", () => COMMANDS.releaseGoods(st, actor(s.bankHold!.bank), id, `QB-G-${step}`)); return true; }
  // customs and the agencies, each when its desk leads with it
  if (regulate()) return true;
  // the broker: prepares the declaration, has it approved, files it in the customs system, each when its step says so
  if (s.broker) {
    const d = s.declaration, p = planOf(s.broker), go = !!p && (p.tone === "do" || p.tone === "fix");
    // (an authorised signatory's "Approve and sign" prepares and approves in one go, the clerk's sends it to one: each is the
    // same two acts, prepare then approve; the owner, 2 November)
    if (go && d.state === "not_ready" && /prepare|approve|send the declaration/i.test(p!.title) && !refusals(prepareBlockers(st, s, actor(s.broker))).length) { doing(s.broker, "prepares the declaration", () => COMMANDS.prepareDeclaration(st, actor(s.broker!), id)); return true; }
    // (the walks whose importer calls the deal off once the goods are in, or whose agent declines the delivery order: its
    // broker hasn't approved before they arrive, where the customs system would take it before, home.ts)
    const holdForArrival = (pace === "cancel-arrived" || pace === "agent-declines") && !hasArrived(s, now);
    // (goods sent free of charge have no sale: the broker chooses the valuation method before it approves, WL-10)
    if (go && d.state === "draft" && s.payment === "ncv" && !d.method) { doing(s.broker, "chooses the valuation method", () => COMMANDS.chooseValuationMethod(st, actor(s.broker!), id, 6)); return true; }
    // (what no document gives, the broker preparing the declaration fills in: the office of entry and, by road, the
    // preliminary information's number; the owner, 21 December 2026)
    const fill = boxesToFill(st, s).filter((b) => !d[b]);
    if (go && fill.length && /^Complete the/i.test(p!.title)) { doing(s.broker, "fills in the declaration what no document gives", () => COMMANDS.stateDeclarationBoxes(st, actor(s.broker!), id, { ...(fill.includes("entryPost") ? { entryPost: "10702030" } : {}), ...(fill.includes("preNo") ? { preNo: `RU/${iso(now).slice(8, 10)}${iso(now).slice(5, 7)}${iso(now).slice(2, 4)}/${String(step).padStart(9, "0")}` } : {}) })); return true; }
    if (go && d.state === "draft" && /approve/i.test(p!.title) && !holdForArrival && !refusals(approveBlockers(st, s, licensed(s.broker))).length) { doing(s.broker, "approves the declaration", () => COMMANDS.approveDeclaration(st, licensed(s.broker!), id)); return true; }
    // (with the filing package Sila made on the server for the file's check report: api.ts)
    // (where the walk records what the customs system shows after, the broker keeps the customs system's printout on the file with the number)
    const printout = pace === "after-filing" ? { name: "dt-printout.pdf", size: 120_000, sha256: (n++).toString(16).padStart(64, "0") } : undefined;
    if (go && d.state === "approved") {
      doing(s.broker, `downloads the filing package and records the filing in the customs system${printout ? ", with its printout" : ""}`, () => { COMMANDS.recordPackagePdf(st, null, id, reportIdOf(file()), { sha256: (n++).toString(16).padStart(64, "0"), size: 240_000, pages: 12 }); COMMANDS.recordFiled(st, actor(s.broker!), id, dtNo(file(), "0000001"), printout); });
      const decl = printout && file().docs.find((x) => st.docs[x]?.type === "DECL");
      if (printout && (!decl || !seesDoc(st, file(), imp, decl))) problems.push(`step ${step}: the customs system's printout isn't on the file for ${nm(imp)}`);
      return true;
    }
    // what the customs system shows after filing, recorded on the file: the broker the examination (the goods differed), and
    // customs (or the broker, on a file customs doesn't see) the release
    if (pace === "after-filing" && d.state === "filed" && !d.examination) { const k = s.broker; taking(k, "records the examination: the goods differed", () => COMMANDS.recordAfterFiling(st, actor(k), id, "examination", { result: "differs", note: "Two cartons more than declared", on: iso(now) })); return true; }
    if (pace === "after-filing" && d.state === "filed" && d.examination && !d.release) {
      const by = rules.customsSees(st, actor(CUSTOMS), s) ? CUSTOMS : s.broker;
      ofItsOwn(by, "records the release the customs system shows", () => COMMANDS.recordAfterFiling(st, actor(by), id, "release", { ref: "RL-26-0001", on: iso(now) })); return true;
    }
    // goods an agency refused: the broker files their re-export (or destruction) in the customs system, and records its reference
    const refused = Object.values(s.agencies ?? {}).find((x) => !!x.outcome && isRefusal(x.outcome.kind))?.outcome;
    if (go && d.state === "filed" && refused && !d.disposal && /refused the goods/.test(p!.title)) {
      const how = refused.kind === "destroy" ? "destroy" : "reexport";
      doing(s.broker, `records the ${how === "destroy" ? "destruction" : "re-export"} filed in the customs system`, () => COMMANDS.recordAfterFiling(st, actor(s.broker!), id, how, { ref: "RX-26-0001" })); return true;
    }
  }
  // what follows the filing, to the goods free to sell (ending.ts): the importer and its broker record each step the
  // file tells them, with the reference the body or system gave it, a body's decision from its notice. (Where a desk
  // that has the file acts in this walk, its notice follows its own record: the broker records what it hasn't.)
  {
    const end = endingOf(st, s, now), cur = stepNow(end);
    const deskFirst = (x: EndStep) => agenciesAct() && !!x.org && rules.agencySees(st, actor(x.org), file());
    const by = cur?.who === "importer" ? imp : s.broker;
    const p = by ? planOf(by) : undefined;
    if (cur && by && !(cur.id.startsWith("decision:") && deskFirst(cur)) && p?.tone === "do" && p.title === cur.name.en) {
      const ref = `${cur.id.replace(/[^a-z]/gi, "").toUpperCase().slice(0, 8)}-${step}`;
      if (cur.id === "release") { doing(by, "records the release the customs system shows", () => COMMANDS.recordAfterFiling(st, actor(by), id, "release", { ref, on: iso(now) })); return true; }
      // refused goods: the re-export the broker filed in the customs system
      if (cur.id === "disposal") { doing(by, "records the re-export filed in the customs system", () => COMMANDS.recordAfterFiling(st, actor(by), id, "reexport", { ref, on: iso(now) })); return true; }
      // a body's decision as its notice reads: where the turn has it, a refusal, or a release under undertaking where the
      // body's law has one; otherwise its release
      const said = !cur.says ? undefined : pace === "agency-refuses" && !turned ? "refused" as const
        : pace === "agency-undertaking" && !turned && cur.says.some((x) => x.kind === "temporary") ? "temporary" as const : "released" as const;
      if (said && said !== "released") turned = true;
      doing(by, `records ${cur.name.en.toLowerCase()}${said && said !== "released" ? ` (${said})` : ""}`, () => COMMANDS.recordStep(st, actor(by), id, cur.id, { ...(cur.id === "delivered" ? {} : { ref }), on: iso(now), ...(said ? { kind: said } : {}) }));
      return true;
    }
    // held by a body's decision until its next one (its results, its permission to circulate): recorded from its notice
    // when it comes, as the file tells the broker it is held (of its own: the notice comes from the body's system)
    const held = !cur && s.broker ? end.find((x) => x.state === "held" && !!x.says && !deskFirst(x)) : undefined, bp = held ? planOf(s.broker!) : undefined;
    if (held && bp?.tone === "wait" && /^Held/.test(bp.title)) {
      ofItsOwn(s.broker!, `records ${held.name.en.toLowerCase()} from its notice`, () => COMMANDS.recordStep(st, actor(s.broker!), id, held.id, { ref: `${held.id.replace(/[^a-z]/gi, "").toUpperCase().slice(0, 8)}-${step}`, on: iso(now), kind: "released" }));
      return true;
    }
  }
  // a party that times its own step late does it once nothing else moves
  if (s.payment === "cad" && !s.bank) { doing(imp, "names its bank for the collection", () => COMMANDS.nameBank(st, actor(imp), id, "severny")); return true; }
  if (s.payment === "cad" && s.bank && !s.collecting) { doing(s.bank, "takes on the collection", () => COMMANDS.answerCollection(st, actor(s.bank!), id, true)); return true; }
  // time: the goods are loaded, then arrive; a draft accepted falls due
  // (on the day the booking has them loaded, where it is later than planned)
  // (a file opened after the goods shipped: they were loaded already)
  const loading = s.shippedAtOpening ? Date.parse(s.etd ?? iso(now)) - DAY : Math.max(ETD, Date.parse(s.etd ?? iso(ETD)));
  if (now < loading + DAY) { now = loading + DAY; dailyRound("the goods are loaded"); snapshot("the goods are loaded"); return true; }
  // (the day the goods were first due, when the carrier's side moved their arrival: nothing that waits for them is asked yet)
  if (pace === "arrival-moves" && turned && now < ETA + DAY && arrival() > ETA + DAY) { now = ETA + DAY; dailyRound("the day the goods were first due"); snapshot("the day the goods were first due"); return true; }
  if (now < arrival() + DAY) { now = arrival() + DAY; dailyRound("the goods arrive"); snapshot("the goods arrive"); return true; }
  // a collection unpaid with no instruction from the seller: 30 and 7 days before the 60 days from the bank's advice run
  // out the seller is reminded, and on the day the bank is told it may return the documents (URC 522 Art. 26(c)(iii))
  const lapsing = pace === "unpaid-lapsed" ? (st.bankSets ?? []).find((x) => x.shipment === id && x.to === s.bank && x.acts?.at(-1)?.kind === "unpaid" && !unpaidInstruction(x)) : undefined;
  const free = lapsing && returnFreeFrom(lapsing) ? Date.parse(returnFreeFrom(lapsing)!) : undefined;
  if (free) for (const [left, when] of [[30, "30 days before the 60 days after the bank's advice run out"], [7, "a week before they run out"], [0, "60 days after the bank's advice of non-payment, with no instruction"]] as const)
    if (now < free - left * DAY) { now = free - left * DAY; dailyRound(when); snapshot(when); return true; }
  // a document due that nobody is told to send
  for (const it of s.checklist) {
    if (!isOpen(it) || it.type === "MANDATE" || !st.orgs[it.owner] || !isActionable(it, s, now)) continue;
    if (refusals(submitBlockers(st, s, actor(it.owner), it)).length) continue;
    problems.push(`step ${step}: the ${it.label.en} is due from ${nm(it.owner)}, but nobody is told to send it`);
    submit(it.key, it.owner); return true;
  }
  // a draft accepted falls due
  const maturity = set?.acts?.find((x) => x.kind === "accepted")?.maturity;
  if (maturity && now < Date.parse(maturity) - 7 * DAY && nextActs(s, set, st.bankSets).includes("paid")) { now = Date.parse(maturity) - 7 * DAY; dailyRound("a week before the draft falls due"); snapshot("a week before the draft falls due"); return true; }
  if (maturity && now <= Date.parse(maturity) && nextActs(s, set, st.bankSets).includes("paid")) { now = Date.parse(maturity) + DAY; dailyRound("the draft falls due"); snapshot("the draft falls due"); return true; }
  return false;
}

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); if (OUT) fs.mkdirSync(OUT, { recursive: true }); if (STATES) fs.mkdirSync(STATES, { recursive: true }); if (TEXT) fs.mkdirSync(TEXT, { recursive: true }); if (SAME) fs.mkdirSync(SAME, { recursive: true }); });
// (recording the message catalogue: what this file's walks sent)
afterAll(() => flushRecorded());
beforeEach(() => {
  if (tariffMoved) { loadTariffFile(tariffPath()); tariffMoved = false; }
  // (the server's rate feed: without the Bank of Russia's rate no declaration is signed, DT-10)
  setRates({ USD: 80, EUR: 92 }, { date: new Date(AT).toISOString().slice(0, 10), source: FX_CBR });
  resetEnv(); now = AT; n = 1; step = 0; changes = 0; viewsOf = { changes: -1, now: -1 }; views = new Map(); plans = new Map(); pagesKept = new Map(); log = []; texts = []; problems = []; seenPlans = {}; trace = new Map(); pace = "as-told"; turned = false; how = SETUP; lineOrigin = undefined; supplier = undefined; client = undefined; earlier = undefined; ncvUntil = undefined; declined = new Set(); once = new Set(); failed = new Set(); warned = new Set(); wasParties = []; everParties = new Set(); extra = ""; setEnv({ fabricate: false, now: () => now });
  st = seed(iso(AT));
  if (inCast(expect.getState().currentTestName ?? "")) recast(st);
  st.orgs.severny = { ...st.orgs.severny, member: true };
  same = []; sameLast.clear(); masks = { n: -1, pairs: [] };
  alone(st);
  seenNotices = st.notices.length; seenMails = st.mails.length;
});

/**
 * The walk works on its own file: the seed's files only slow every step (each command, view and check reads every file),
 * so they go, the companies keeping the partners those files gave them, as a company keeps its suppliers.
 */
function alone(st: State) {
  for (const s of st.shipments) { const on = fileParties(s); for (const o of on) if (st.orgs[o]) st.orgs[o].partners = [...new Set([...(st.orgs[o].partners ?? []), ...on.filter((x) => x !== o)])]; }
  const gone = new Set(st.shipments.map((s) => s.id));
  st.shipments = [];
  for (const [k, d] of Object.entries(st.docs)) if (d.shipment && gone.has(d.shipment)) delete st.docs[k];
  st.requests = st.requests.filter((r) => !gone.has(r.shipment));
  st.bankSets = (st.bankSets ?? []).filter((x) => !gone.has(x.shipment));
}

/** Sila's staff put every body that releases goods on Sila, each with an officer at its desk (made as the seed makes its
 *  agencies, with them switched on; set aside in the MVP, their desks stay closed: docs/build/MVP-PLAN.md §1). */
function everyBody() {
  const sila = actor("sila");
  for (const b of AGENCY_BODIES) {
    if (Object.values(st.orgs).some((o) => o.kind === "agency" && !o.removed && authority(o) === b.id)) continue;
    const org = withEnv({ agencies: true }, () => COMMANDS.addOrg(st, sila, { kind: "agency", body: b.id, email: `desk@${b.id}.gov.ru` })) as string;
    COMMANDS.addPersonAt(st, sila, org, { name: `${b.id.toUpperCase()} officer`, email: `officer@${b.id}.gov.ru` });
  }
}
/** What a clearance system couldn't take from the file's WCO dataset: a goods item per line, each with a code of Russia's
 *  tariff, an origin and a value, adding up to the invoice; the importer's state registration and taxpayer number; the transport
 *  document; the office. */
function wcoProblems(s: ReturnType<typeof file>): string[] {
  const w = JSON.parse(JSON.stringify(wcoDataset(st, s))) as ReturnType<typeof wcoDataset>, d = w.Declaration, items = d.GoodsShipment.GovernmentAgencyGoodsItem;
  const out: string[] = [];
  if (!items.length || d.GoodsItemQuantity !== items.length) out.push(`${d.GoodsItemQuantity} goods items declared, ${items.length} given`);
  for (const [i, x] of items.entries()) {
    const hs = x.Commodity.Classification[0]?.ID ?? "";
    if (!/^\d{10}$/.test(hs) || !lineOf(hs)) out.push(`item ${i + 1}: ${hs || "no code"} isn't a line of ТН ВЭД ЕАЭС`);
    if (!/^[A-Z]{2}$/.test(x.Origin.CountryCode ?? "")) out.push(`item ${i + 1}: no country of origin`);
    if (!(x.StatisticalValueAmount.value > 0) || !/^[A-Z]{3}$/.test(x.StatisticalValueAmount.currencyID ?? "")) out.push(`item ${i + 1}: no value in a currency`);
  }
  const sum = items.reduce((a, x) => a + x.StatisticalValueAmount.value, 0);
  if (!(d.InvoiceAmount.value > 0) || Math.abs(sum - d.InvoiceAmount.value) > 0.01 * Math.max(1, items.length)) out.push(`the items add up to ${sum}, the invoice to ${d.InvoiceAmount.value}`);
  if (!d.Importer?.ID || !d.Importer.RegistrationID) out.push("the importer's INN or OGRN is missing");
  if (!d.Exporter?.Name) out.push("no exporter");
  if (s.checklist.some((i) => TRANSPORT.includes(i.type) && !!i.doc) && !d.GoodsShipment.Consignment.TransportContractDocument?.ID) out.push("no transport document");
  // (the office is the post that registered it, from its number: none before, В-24)
  if (registeringPostOf(s) && !d.DeclarationOffice?.Name) out.push("no office");
  return out;
}
/** One file opened with these choices, walked to the end of Sila's part, and what must hold checked. */
/** Money gone abroad on a file cancelled: said as come back that day (173-ФЗ ст. 19 ч. 1 п. 2; QA CF-09). */
const paidBack = (x: State, id: string) => { const f = x.shipments.find((y) => y.id === id); return f && paidAbroad(f) ? { kind: "refunded" as const, on: homeDay(new Date(clock()).toISOString()), amount: 1 } : undefined; };

function walk(name: string, opening: Partial<NewShipment>, p: Pace, setup: Setup = SETUP) {
  config = name;
  pace = p;
  how = setup;
  if (setup.agencies === "all") everyBody();
  // (the importer keeps a second brokerage appointed, to give the file to)
  if (p === "corrects-broker") st.mandates.push({ id: "MDT-GORIZONT-DEKLARANT", importer: "gorizont", broker: "deklarant", state: "active", from: iso(AT - 100 * DAY), shareWithCustoms: true } as State["mandates"][number]);
  // the importer's bank working from its link, Sila's team not having opened its account
  if (setup.bank === "link") st.orgs.severny = { ...st.orgs.severny, member: false };
  const o: Partial<NewShipment> = { currency: "USD", share: setup.share, ...(setup.optional === "opening" ? { asked: st.rules.filter((r) => r.optional).map((r) => r.id) } : {}), ...(setup.release === "auto" ? { autoRelease: true } : {}), ...(setup.dates ? { etd: iso(ETD), eta: iso(ETA) } : {}), ...opening };
  // a supplier new to Sila is named by its e-mail (a maker in Iraq always is)
  if (o.exporter && (setup.supplier === "new" || o.exporter === "tabriz")) o.exporter = newSupplier(o.from ?? o.country!);
  // the importer's forwarder named at opening, under E and F terms, only where it booked with one already
  if (!sellerCarries(o.incoterm) && setup.books === "forwarder") o.forwarder = "severput"; else delete o.forwarder;
  let by = "gorizont";
  if (setup.broker === "api") o.broker = "tpartner";
  else if (setup.broker === "invited") o.awaitingBroker = COMMANDS.inviteBroker(st, actor("gorizont"), "Neva Customs Brokerage", "ops@neva-brokerage.example") as string;
  // (a brokerage invited from the importer's directory before the file opens: the file is set to wait for it later)
  else if (setup.broker === "waits") COMMANDS.inviteBroker(st, actor("gorizont"), "Neva Customs Brokerage", "ops@neva-brokerage.example");
  // the clearance left to another party, which names the brokerage
  else if (setup.broker === "forwarder-names") o.clearance = { as: "forwarder", org: "severput" };
  else if (setup.broker === "line-names") o.clearance = { as: "line", org: "gma" };
  else if (setup.broker === "supplier-names") o.clearance = { as: "supplier" };
  // a client the broker invited to Sila opens its own file, naming the broker it appointed (a broker opens no shipment for
  // its client: the owner, 3 November)
  // a brokerage runs the file for a client off Sila alone: it records the client from their contract and opens the file
  // itself (the owner, 15 December; ТК ЕАЭС ст. 405)
  else if (setup.broker === "alone") {
    client = COMMANDS.recordClient(st, actor("tpartner"), { name: "ООО «Балтика Фудс Трейдинг»", inn: "7801234564", kpp: "780101001", ogrn: "1027800000018", address: "Санкт-Петербург, Невский пр., д. 1", contract: { no: "ТП-17/26", on: iso(AT - 60 * DAY).slice(0, 10) } });
    by = "tpartner"; Object.assign(o, { importer: client, broker: "tpartner" });
  }
  else if (setup.broker === "client") { by = client ?? "gorizont"; Object.assign(o, { broker: "tpartner", share: setup.share && !!st.mandates.find((m) => m.importer === by && m.broker === "tpartner")?.shareWithCustoms }); }
  // signed as the file opens, or chosen later: the opening names no broker, so nothing goes to customs until one is
  // (left to another party to name, the opening asks it, for the broker it names: the owner, 7 November)
  if (["signed", "later", "in-file", "known-in-file", "waits"].includes(setup.broker)) o.share = false;
  // a paper bill surrendered at origin (a telex release), as the importer agreed it with the supplier at opening
  if (p === "telex") o.telex = true;
  if (p === "bulk") o.bulk = true;
  // financing asked as the file opens
  if (p === "trust-receipt") o.financing = "trust_receipt";
  if (p === "multimodal") o.multimodal = true;
  if (p === "parts-several") o.parts = "several";
  // opened once the goods had arrived: shipped 25 days ago, in two days ago
  if (p === "opened-arrived") Object.assign(o, { etd: iso(AT - 25 * DAY), eta: iso(AT - 2 * DAY) });
  // opened once the goods had shipped, still at sea: shipped 10 days ago, in in 10
  if (p === "opened-shipped") Object.assign(o, { etd: iso(AT - 10 * DAY), eta: iso(AT + 10 * DAY) });
  // a further shipment under the credit on the importer's earlier file to the same supplier: its bank issued it there,
  // and the supplier drew on it (partial shipments, UCP 600 Art. 31 a)
  if (p === "drawn-under-credit" || p === "draws-later") {
    id = COMMANDS.createShipment(st, actor("gorizont"), withProducts({ ...o, importer: undefined, exporter: o.exporter ?? supplier, share: false, broker: undefined, awaitingBroker: undefined, clearance: undefined, autoRelease: undefined }) as NewShipment) as string;
    const lc = file().checklist.find((i) => i.type === "LC")!, ex = file().exporter;
    COMMANDS.shareWithBank(st, actor("gorizont"), id, "severny", [], [lc.key]);
    FORM.submitDocument(st, actor("severny"), id, lc.key, { name: "LC.pdf", size: 1000, sha256: (n++).toString(16).padStart(64, "0") }, st.orgs.severny.member ? "member" : "link", undefined, { ...entered("LC"), number: "ILC-26-0410" });
    const inv = file().checklist.find((i) => i.type === "INV")!;
    FORM.submitDocument(st, actor(ex), id, inv.key, { name: "INV.pdf", size: 1000, sha256: (n++).toString(16).padStart(64, "0") }, st.orgs[ex].member ? "member" : "link", undefined, { number: "INV-FIRST", currency: "USD", total: 40_000 });
    if (p === "drawn-under-credit") o.credit = id; else earlier = id;
  }
  // (what the goods are, where the code doesn't settle it, said with the codes: each device-coded line a medical device, as
  // the registration walks need, RG-08; none of the lists' products elsewhere, a row's products: conformity-rows.test)
  const named = [...((o.lines as { hs: string }[] | undefined)?.map((l) => l.hs) ?? (o.codes as string[] | undefined) ?? []), ...((o.others as { codes: string[] }[] | undefined) ?? []).flatMap((x) => x.codes)];
  if (!o.products) o.products = productsFor(named, true);
  id = COMMANDS.createShipment(st, actor(by), withProducts(o) as NewShipment) as string;
  if (p === "drawn-under-credit" && file().drawnUnder) turned = true;
  if (p === "bulk" && file().bulk) turned = true;
  if (p === "multimodal" && file().multimodal) turned = true;
  if (p === "parts-several" && file().parts === "several") turned = true;
  if (p === "opened-arrived" || p === "opened-shipped") { askedAtOnce(); turned = !!file().shippedAtOpening; }
  handsOver();
  if (setup.broker === "signed") COMMANDS.chooseBroker(st, actor("gorizont"), id, "tpartner", setup.share);
  log.push(`# ${name}`, `checklist: ${file().checklist.map((i) => `${i.type}(${nm(i.owner)})`).join(", ")}`);
  snapshot(`${nm(by)} opens the file`);
  let guard = 0;
  while (guard++ < 160) {
    let went = false;
    try { went = move(); } catch (e) { problems.push(`refused at step ${step}: ${(e as { code?: string }).code ?? ""} ${(e as Error).message}`); break; }
    if (!went) break;
  }
  const s = file();
  // (a deleted file leaves nothing: no link to it, no notice or e-mail pointing into it beyond the one saying so)
  if (!s) {
    for (const r of st.requests.filter((x) => x.shipment === id)) problems.push(`the file is deleted, but ${owns(nm(r.to))} link is kept`);
    if (st.docs && Object.values(st.docs).some((d) => d.shipment === id)) problems.push("the file is deleted, but its documents are kept");
    log.push("", "## Checks", ...(problems.length ? [...new Set(problems)].map((x) => `- ${x}`) : ["- none"]));
    if (OUT) fs.writeFileSync(`${OUT}/${config}.md`, log.join("\n"));
    if (TEXT_HERE) fs.writeFileSync(`${TEXT_HERE}/${config}.jsonl`, texts.join("\n"));
    if (SAME) fs.writeFileSync(`${SAME}/${config}.jsonl`, same.join("\n"));
    raised();
    if (process.env.PROBLEMS_OUT && problems.length) fs.appendFileSync(process.env.PROBLEMS_OUT, [...new Set(problems)].map((x) => `${config} | ${x}`).join("\n") + "\n");
    if (!OUT) expect([...new Set(problems)]).toEqual([]);
    return;
  }
  // (a cancelled file ends there: its links stop, and nobody is asked for anything more on it)
  // (filed, the file goes on to the goods free to sell, or to their re-export or destruction: ending.ts)
  const ended = endingOf(st, s, now).at(-1);
  // (filed, or marked released by the importer straight after the approval: the number is the broker's to record if it
  // wants, and the file closes on the release; the owner, 6 November)
  const finished = !!s.cancelled || ((s.declaration.state === "filed" || (s.declaration.state === "approved" && isReleased(s))) && (!s.bank || !!s.bankSettled || s.payment === "open" || s.payment === "advance"));
  if (s.cancelled) for (const r of st.requests.filter((x) => x.shipment === id && x.state === "open")) problems.push(`the file is cancelled, but ${owns(nm(r.to))} link still asks for ${r.keys.length} document(s)`);
  // (on its desk, or on its link by e-mail)
  const heard = (org: string) => st.notices.some((x) => x.org === org && x.title.en === `Cancelled · ${id}`) || st.mails.some((m) => m.to === org && m.subject.en === `Cancelled · ${id}`);
  // (the credit's bank that recorded the credit cancelled closed the file itself)
  const closer = s.creditCancel?.outcome?.cancelled ? s.creditCancel.outcome.by : undefined;
  // (a bank that never joined the file heard nothing of it from Sila: its customer tells it)
  if (s.cancelled) for (const org of parties()) if (org !== importerSide(st, s) && st.people[closer ?? ""]?.org !== org && !heard(org) && rules.remindable(st, s, org)) problems.push(`the file is cancelled, but ${nm(org)} isn't told`);
  // an eBL ends surrendered to the carrier's side, the delivery order issued on it
  const e = s.docs.map((d) => st.docs[d]).find((d) => !!d?.ebl);
  if (s.billKind === "ebl" && !s.cancelled && (!e?.ebl || e.ebl.state !== "surrendered")) problems.push(`the eBL ended ${e?.ebl ? `${e.ebl.state}, held by ${nm(e.ebl.holder)}` : "never issued"}`);
  if (pace !== "as-told" && (TURNS.includes(pace) || MORE_TURNS.includes(pace)) && !turned) problems.push(`the walk never took its turn (${pace})`);
  // (the invoice that differed from the file: sent back by Sila's check, and in as the file declares by the end)
  // (the exceptions, docs/build/FACTS-PLAN.md step 5: what the importer settled is settled by the end; the documents sent
  // back are back in)
  if (["origin-differs", "code-differs", "price-differs"].includes(pace) && !s.cancelled && turned) {
    const open = flagsOnFile(st, s).filter((f) => (pace === "price-differs" ? f.kind === "price" : f.kind === "difference" && f.check.key === (pace === "origin-differs" ? "origin" : "declared")));
    if (open.length) problems.push(`what the importer settled is still open at the end: ${open.map((f) => f.check.detail.en).join("; ")}`);
  }
  if ((pace === "wrong-slot" || pace === "returned-late") && !s.cancelled && turned) for (const i of s.checklist.filter((x) => x.state === "needs_correction" && !x.question))
    problems.push(`the ${i.label.en} sent back is still to be corrected at the end`);
  if (pace === "invoice-differs" && s.checks.find((x) => x.key === "declared")?.state !== "pass") problems.push(`the documents still differ from what the file declares: ${s.checks.find((x) => x.key === "declared")?.detail.en}`);
  // (two invoices: both in by the end, and the documents read together agree)
  if (pace === "two-invoices" && turned && !s.cancelled) {
    if (!s.checklist.some((i) => i.type === "INV" && i.part === 2 && !!i.doc)) problems.push("the second invoice never came in");
    for (const k of ["weights", "declared", "math"]) if (s.checks.find((x) => x.key === k)?.state === "fail") problems.push(`with two invoices, the "${k}" check fails: ${s.checks.find((x) => x.key === k)?.detail.en}`);
  }
  // (each defect planted in a document's first version failed its check once, and was put right by the end)
  // (the mistyped container or air waybill number warned, and the corrected document's hold)
  if (pace === "flawed" && !s.cancelled && once.has("refs-bad")) {
    if (!warned.has("references")) problems.push("the mistyped transport reference never warned");
    const r = s.checks.find((c) => c.key === "references");
    if (r && r.state !== "pass") problems.push(`the transport references still read ${r.state} at the end: ${r.detail.en}`);
  }
  if (pace === "flawed" && !s.cancelled) {
    const of: Record<string, string[]> = { INV: ["math", "hs", "terms"], PL: ["weights"], HEALTH: once.has("flaw-HEALTH-batch") ? ["certificate-goods"] : ["certificate-goods", "validity"], "HEALTH-batch": [], COA: once.has("flaw-COA-batch") ? ["analysis-batches"] : ["analysis-batches", "validity"], "COA-batch": [], COO: ["origin"] };
    const keys = [...new Set([...once].filter((x) => x.startsWith("flaw-")).map((x) => x.slice(5)).flatMap((t) => of[t] ?? (TRANSPORT.includes(t) ? ["consignee"] : ["validity"])))];
    for (const k of keys) {
      // (a supplier's code that isn't a line of the EAEU tariff is flagged, never sent back: the file declares its own,
      // the owner, 8 November; run E on Test, 10 November)
      if (k === "hs") { if (!warned.has(k) && !failed.has(k)) problems.push(`the code planted on the invoice was never flagged`); continue; }
      if (!failed.has(k)) problems.push(`the defect planted for "${k}" never failed its check`);
      // (and the file keeps what was caught, for the post's integrity brief)
      else if (k !== "credit" && !s.caught?.[k]) problems.push(`the defect caught by "${k}" isn't kept on the file once put right`);
      if (s.checks.find((c) => c.key === k)?.state === "fail") problems.push(`"${k}" still fails at the end: ${s.checks.find((c) => c.key === k)?.detail.en}`);
    }
  }
  // (the transfer that differs from the proforma: flagged to both parties, never a hold, and the goods still went)
  if (pace === "transfer-currency" || pace === "transfer-account") {
    const c = s.checks.find((x) => x.key === "transfer"), want = pace === "transfer-currency" ? /^The transfer is in EUR, but the proforma asks USD$/ : /^It went to account .+, not the proforma's .+$/;
    if (c?.state !== "warn" || !want.test(c.detail.en)) problems.push(`the transfer check reads ${c?.state ?? "nothing"}: ${c?.detail.en ?? ""}`);
    for (const o of [importerSide(st, s), s.exporter]) if (!viewFor(st, o).shipments.find((x) => x.id === s.id)?.checks.some((x) => x.key === "transfer" && x.state === "warn")) problems.push(`${nm(o)} isn't shown the transfer that differs from the proforma`);
  }
  // (filed, the file downloads on the WCO Data Model as a clearance system would take it: government page, wco.ts)
  if (!s.cancelled && ["filed", "audited", "released"].includes(s.declaration.state)) for (const x of wcoProblems(s)) problems.push(`the WCO dataset: ${x}`);
  // (a plant's inputs under Minpromtorg's exemption: the estimate charges nothing on the lines it covers; goods of EAEU or Arab
  // origin owe none anyway)
  // (an exemption from duty leaves no covered line in the duty estimate; the process equipment's is from VAT: its lines
  // keep their duty, НК РФ ст. 150 п. 7)
  if ((pace === "industry-exemption" || pace === "duty-exempt") && turned && !s.cancelled && s.dutyExempt?.basis !== "repaired" && s.dutyExempt?.basis !== "industry" && sheetDuty(st, s).each.some((x) => !x.exempt && !x.free && s.dutyExempt?.codes.some((c) => x.tariff?.code.startsWith(c)))) problems.push(`the ${s.dutyExempt?.basis} exemption leaves a line it covers in the duty estimate`);
  if (pace === "industry-exemption" && turned && !s.cancelled && s.dutyExempt?.basis === "industry" && sheetDuty(st, s).each.some((x) => x.exempt)) problems.push("the VAT exemption for process equipment took the duty off its lines");
  if (pace === "duty-exempt" && !turned) problems.push("the walk never recorded the exemption");
  // drawn under the earlier file's credit: what it drew comes off what the credit has left
  // the financing granted by the bank under its reference
  if (pace === "trust-receipt" && isDeclared(s) && !s.cancelled) {
    if (!s.financing?.answer?.granted) problems.push("the financing asked was never decided");
  }
  // the second supplier sent its own invoice and packing list
  if (pace === "two-suppliers" && turned && isDeclared(s)) {
    const b = s.suppliers?.[0];
    for (const i of s.checklist.filter((x) => x.part && x.owner === b)) if (!i.doc || st.docs[i.doc]?.submittedBy !== b) problems.push(`the second supplier's ${i.label.en} didn't come from it`);
    if (!b) problems.push("the second supplier left the file");
  }
  // consolidated in a shared container: no container of their own to return, and the consolidator's delivery order
  if (pace === "shared-container" && turned && isDeclared(s)) {
    if (s.refs.container) problems.push(`a shared container lists containers of the goods' own: ${s.refs.container}`);
    const dlv = s.checklist.find((i) => i.type === "DO");
    if (dlv?.doc && st.docs[dlv.doc]?.submittedBy !== s.forwarder) problems.push(`the delivery order came from ${nm(st.docs[dlv.doc]?.submittedBy ?? "")}, not the consolidator`);
  }
  // what was handed to another company was sent by it, for its owner
  if (["seller-forwarder", "hands-some", "forwarder-hands"].includes(pace) && turned && !s.cancelled && isDeclared(s)
    && !Object.values(st.docs).some((d) => s.docs.includes(d.id) && !!d.addedFor && d.submittedBy !== d.addedFor && (s.handedTo ?? []).some((h) => h.to === d.submittedBy && h.from === d.addedFor))) problems.push("no document handed to another company was sent by it");
  if (pace === "asks-extra" && turned && !s.cancelled && !s.checklist.some((i) => i.addedBy === "asked" && !!i.doc)) problems.push("the document asked beyond the law's never came in");
  // (each document a party asked another for came in; under ТК ЕАЭС ст. 29, Решение Совета ЕЭК № 49 п. 23; графы 31, 35
  // и 38 ДТ, Решение КТС № 257, the certificate of origin an
  // invoice not certifying the origin calls for, and the packing list an invoice without packages and weights keeps)
  if (pace === "asks-around" && !s.cancelled) for (const i of s.checklist.filter((x) => x.addedBy === "asked" && !x.doc)) problems.push(`${nm(i.asker ?? "")} asked ${nm(i.owner)} for the ${i.label.en}, and it never came in`);
  if (pace === "asks-around" && !s.cancelled && !s.checklist.some((i) => i.addedBy === "asked" && askedOnly(s, i.owner))) problems.push("no company was asked by its e-mail");
  // a document asked for is seen by its asker, its sender and whoever they shared it with, by no other company; the
  // importer's own also by the companies it sent it on to as its other documents, those that use it (engine.ts
  // importersAsk; the owner, 13 November)
  if (pace === "asks-around" && !s.cancelled) for (const i of s.checklist.filter((x) => x.addedBy === "asked" && !!x.doc)) {
    for (const o of i.sharedWith ?? []) if (!seesDoc(st, s, o, i.doc!)) problems.push(`${nm(o)} doesn't see the ${i.label.en} shared with it`);
    const sentOn = importersAsk(st, s, i.doc!) ? usersOf(st, s, i.type, i.doc!) : [];
    for (const o of fileParties(s).filter((x) => x !== i.asker && x !== i.owner && !i.sharedWith?.includes(x) && !sentOn.includes(x))) if (seesDoc(st, s, o, i.doc!)) problems.push(`${nm(o)} sees the ${i.label.en}, asked by ${nm(i.asker ?? "")} of ${nm(i.owner)}`);
  }
  if (pace === "origin-uncertified" && !s.cancelled && docOf(st, s, "INV") && !s.checklist.some((i) => i.type === "COO" && i.owner === s.exporter && !!i.doc)) problems.push("the invoice didn't give each line's origin, and no certificate of origin came in from the supplier");
  if (pace === "invoice-undetailed" && !s.cancelled && !s.bulk && docOf(st, s, "INV") && !s.checklist.some((i) => i.type === "PL" && !!i.doc)) problems.push("the invoice gave no line's packages and weights, and no packing list came in");
  if (pace === "drawn-under-credit" || (pace === "draws-later" && turned)) {
    const row = againstTerms(st, s).find((r) => r.label.en === "Amount");
    if (!s.drawnUnder || s.checklist.some((i) => i.type === "PROFORMA")) problems.push("the file wasn't opened under the earlier credit");
    else if (!s.cancelled && docOf(st, s, "INV") && !/USD 40,000 drawn on /.test(row?.detail.en ?? "")) problems.push(`the credit's amount drawn on the earlier file isn't in the check: ${row?.detail.en}`);
  }
  if ((pace === "telex" || ((pace === "telex-agreed" || pace === "telex-released") && turned)) && !s.cancelled && s.checklist.some((i) => i.type === "BL" && !!i.doc) && s.originals?.how !== "telex") problems.push(`the bill was never released by telex (its originals: ${s.originals?.how ?? "none"})`);
  if (pace === "straight" && e?.ebl?.form !== "straight") problems.push(`the eBL was issued ${e?.ebl?.form ?? "never"}, not straight to the importer`);
  // (each open document with what Sila refuses it on, if anything)
  const why = (i: (typeof s.checklist)[number]) => { const r = st.orgs[i.owner] ? refusals(submitBlockers(st, s, actor(i.owner), i)).map((x) => x.code) : ["no party"]; return r.length ? ` [${r.join(", ")}]` : ""; };
  if (!finished) problems.push(`stuck: declaration ${s.declaration.state}${ended && ended.state !== "done" ? ` (to the goods free to sell: ${endingOf(st, s, now).filter((x) => x.state !== "done" && !x.keep).map((x) => `${x.id} ${x.state}`).join(", ")})` : ""}, bank ${s.bank ? (s.bankSettled ? "settled" : "not settled") : "none"}; open: ${s.checklist.filter(isOpen).map((i) => `${i.type}(${nm(i.owner)})${why(i)}`).join(", ")}${(() => {
    // (and what holds the broker's signing, where nothing is open: the declaration's own gaps among them)
    if (!s.broker || !["not_ready", "draft"].includes(s.declaration.state)) return "";
    const held = refusals(approveBlockers(st, { ...s, declaration: { ...s.declaration, state: "draft" } }, actor(s.broker))).filter((x) => x.code !== "not_licensed");
    return held.length ? `; signing held: ${held.map((x) => x.reason.en).join(" | ")}` : "";
  })()}`);
  for (const org of parties()) { const pl = planOf(org); if (pl && (pl.tone === "do" || pl.tone === "fix")) problems.push(`at the end ${nm(org)} is still told "${pl.title}"`); }
  // the original bills travel from the shipper the carrier issued them to: the supplier, or the company it handed its
  // documents to (TRADE-FLOWS S9, S11); the line itself only for an eBL it switched to paper for the importer
  const sentBy = s.originalsSent ? st.people[s.originalsSent.by]?.org : undefined;
  if (sentBy && ![s.exporter, s.importer, ...(s.suppliers ?? [])].includes(sentBy) && !s.handedTo?.some((h) => h.from === s.exporter && h.to === sentBy)
    && !s.checklist.some((i) => i.doc && st.docs[i.doc]?.ebl?.state === "paper")) problems.push(`the original bills were sent by ${nm(sentBy)}, not the shipper the carrier issued them to`);
  // the order it all happened in, against the trade's (TRADE-FLOWS.md, workflow/flows.ts)
  for (const b of breaches(trace, choicesOf(s)).filter((x) => !(WENT[x.order.does] ?? []).some((w) => s.wentAhead?.some((y) => y.step === w)))
    .filter((x) => !(ncvUntil !== undefined && x.at <= ncvUntil && !(x.order.when?.payment ?? []).includes("ncv")))) problems.push(`out of order at step ${b.at}: ${b.order.does} (${b.order.step}, ${b.order.id}) before ${b.missing.join(", ")}. ${b.order.why}`);
  for (const o of ORDERS) if (holds(o, choicesOf(s)) && o.does.split("|").some((x) => trace.has(x))) exercised.add(o.id);
  log.push("", "## Checks", ...(problems.length ? [...new Set(problems)].map((x) => `- ${x}`) : ["- none"]));
  if (OUT) fs.writeFileSync(`${OUT}/${config}.md`, log.join("\n"));
  if (TEXT_HERE) fs.writeFileSync(`${TEXT_HERE}/${config}.jsonl`, texts.join("\n"));
  if (SAME) fs.writeFileSync(`${SAME}/${config}.jsonl`, same.join("\n"));
  if (BANK_OUT && (s.payment === "lc" || s.payment === "cad")) fs.appendFileSync(`${BANK_OUT}/${process.pid}.jsonl`, `${JSON.stringify({ config, pace, pay: s.collection ?? s.payment,
    sets: (st.bankSets ?? []).filter((x) => x.shipment === id && x.to).map((x) => ({ to: x.to === s.bank ? "bank" : x.to, acts: (x.acts ?? []).map((k) => `${k.kind}${k.disposal ? `(${k.disposal})` : ""}`),
      ...(x.waiver ? { waiver: x.waiver.waive } : {}), ...(x.instruction ? { instruction: x.instruction.kind } : {}), ...(x.replacedBy ? { replaced: true } : {}), ...(x.declined ? { declined: true } : {}) })) })}\n`);
  raised();
  if (process.env.PROBLEMS_OUT && problems.length) fs.appendFileSync(process.env.PROBLEMS_OUT, [...new Set(problems)].map((x) => `${config} | ${x}`).join("\n") + "\n");
  if (!OUT) expect([...new Set(problems)]).toEqual([]);
}

// (a share of the picked walks, "picked:k/n", for a file that sweeps them otherwise: each walk taken by one share)
let pickedN = 0;
const pick = ((...args: Parameters<typeof it>) => (SHARES && pickedN++ % SHARES !== SHARE - 1 ? it.skip : it)(...args)) as typeof it;
on("picked")("every configuration, walked by whoever Sila tells to act", () => {
  // Every choice a file is opened with is a dimension these walks vary, a turn they take, or says why it shapes no step.
  // A choice no walk takes is never checked for who acts, what each party is told or what the server lets in: the
  // broker opening a file for a client off Sila ran by hand only, and its defects came up by hand (docs/build/
  // CONSOLIDATION.md, RC-B). A new field on the opening fails here until it is walked.
  it("every choice at the opening is walked", () => {
    const OPENING: Record<string, string> = {
      goods: "goods", category: "goods", codes: "goods", lines: "goods", value: "details", mode: "carriage", billKind: "carriage",
      telex: "pace:telex", bulk: "pace:bulk", multimodal: "pace:multimodal", parts: "pace:parts-several", country: "seller", from: "seller", place: "seller", locode: "details",
      freeZone: "seller", post: "post", etd: "dates", eta: "dates", exporter: "supplier", forwarder: "books", broker: "broker",
      awaitingBroker: "broker", importer: "broker", clearance: "broker", currency: "seller", incoterm: "term", termsCode: "details",
      invoice: "details", share: "share", transportRef: "details", payment: "pay", collection: "collect", credit: "pace:drawn-under-credit",
      financing: "pace:trust-receipt", autoRelease: "release", asked: "agencies", others: "pace:two-suppliers", products: "goods",
      fee: "why: the price the wizard showed; the file opens only at it, and no step reads it after",
    };
    const shape = (REGISTRY.createShipment!.args as unknown as { _zod: { def: { items: { _zod: { def: { shape: object } } }[] } } })._zod.def.items[0]._zod.def.shape;
    expect(Object.keys(shape).filter((k) => !(k in OPENING)).sort()).toEqual([]);
    const paces = new Set((Object.keys(PAYS) as Pay[]).flatMap(pacesOf));
    const dims = new Set(Object.keys(DIMS));
    expect(Object.entries(OPENING).filter(([, v]) => (v.startsWith("pace:") ? !paces.has(v.slice(5) as Pace) : !v.startsWith("why: ") && !dims.has(v))).map(([k, v]) => `${k} → ${v}`)).toEqual([]);
  });

  // (before a commit, as told only: the other paces are walked among the pairs)
  for (const pay of Object.keys(PAYS) as Pay[]) for (const form of Object.keys(FORMS) as Form[]) for (const p of QUICK ? ["as-told" as Pace] : timingsOf(pay)) pick(`${pay}, ${form}${p === "as-told" ? "" : `, ${p}`}`, () => {
    const { label: _l, ...d } = FORMS[form];
    walk(`${pay}-${form}${p === "as-told" ? "" : `-${p}`}`, { ...PAYS[pay], ...d }, p, { ...SETUP, books: PICKED[form].books as Books });
  });

  // the credit's turns, whose orders no timing reaches: amended, cancelled by agreement, and the goods taken against the
  // bank's shipping guarantee before the original bills
  for (const p of ["amended", "credit-cancelled", "shipping-guarantee"] as Pace[]) pick(`lc, paper, ${p}`, () => {
    const { label: _l, ...d } = FORMS.paper;
    walk(`lc-paper-${p}`, { ...PAYS.lc, ...d }, p, { ...SETUP, books: "self" });
  });

  // paid in advance with nothing to upload: the buyer says it has paid, and the seller confirms what reached its account
  pick("advance, paper, says paid", () => {
    const { label: _l, ...d } = FORMS.paper;
    walk("advance-paper-says-paid", { ...PAYS.advance, ...d }, "says-paid", { ...SETUP, books: "self" });
  });

  // one multimodal bill from China by sea to a EAEU port, then by road: declared at the first EAEU port once there
  pick("advance, multimodal", () => walkCombo({ pay: "advance", pace: "multimodal", ...PICKED.land, post: "pogranichny", term: "CIP", seller: "ningbo", goods: "lamps", books: "forwarder", ...PLAIN } as Combo));

  // live sheep from outside the EAEU: the exporting country's veterinary certificate after Rosselkhoznadzor's import permit
  pick("open, paper, live sheep", () => {
    const { label: _l, ...d } = FORMS.paper;
    walk("open-paper-live-sheep", { ...PAYS.open, ...d, exporter: "jebel", country: "EG", from: "AE", codes: ["0104103000"] }, "as-told", { ...SETUP, agencies: "all" });
  });

  // (after every walk above: run alone, with a name filter, it has nothing to go on)
  (SHARES ? it.skip : it)("reaches every order of the trade on some walk", () => {
    if (!exercised.size) return;
    expect(ORDERS.map((o) => o.id).filter((x) => !exercised.has(x))).toEqual([]);
  });
});

/** a generated walk's name: its choices, the plain ones left out */
const label = (c: Combo) => [c.pay, c.term, c.carriage, c.post, c.goods, `from ${c.seller}`, `books ${c.books}`, `broker ${c.broker}`, `supplier ${c.supplier}`, `release ${c.release}`,
  c.share === "no" ? "not shared" : "", c.dates === "later" ? "dates later" : "", c.agencies === "all" ? "every agency" : "", c.bank === "link" ? "bank by link" : "",
  c.sellerBank === "named" ? "seller's bank" : "", c.credit === "plain" ? "" : `credit ${c.credit}`, c.collect === "terms" ? "collection terms" : "",
  c.agent === "sila" ? "" : `agent ${c.agent}`, c.line === "email" ? "line by e-mail" : "", c.optional === "none" ? "" : `optional ${c.optional}`, c.details === "full" ? "full details" : "",
  c.pace === "as-told" ? "" : c.pace].filter(Boolean).join(", ");
const walkCombo = (c: Combo) => { const [opening, setup] = openingOf(c); walk(label(c).replace(/, /g, "-").replace(/ /g, "_"), opening, c.pace as Pace, setup); };

on("pairs")("every pair of choices a file is opened with, walked", () => {
  (SHARE === 1 ? it : it.skip)("the walks meet every pair of choices some file can be opened with", () => {
    expect(unmet(DIMS, [...picked, ...PAIRS], validCombo)).toEqual([]);
  });
  for (const c of sampled(PAIRS).filter((_, i) => SAMPLE || i % SHARES === SHARE - 1)) it(label(c), () => walkCombo(c));
});

on("turns")("every turn a file can take, paired with every other choice", () => {
  (SHARE === 1 && !SAMPLE ? it : it.skip)("the walks meet every turn with every value of the other choices it can be taken with", () => {
    expect(unmet(TURN_DIMS, TURN_PAIRS, turnValid)).toEqual([]);
    expect(TURN_PAIRS.every((c) => validCombo(c) && Object.keys(DIMS).every((k) => c[k] !== undefined))).toBe(true);
  });
  for (const c of sampled(TURN_PAIRS, (x) => x.pace).filter((_, i) => i % SHARES === SHARE - 1)) it(label(c), () => walkCombo(c));
});

on("focus")("the walks asked for", () => {
  for (const x of JSON.parse(FOCUS ?? "[]") as Combo[]) {
    const c = complete(USUAL, validCombo, x);
    if (c) it(label(c), () => walkCombo(c)); else it(`opens ${JSON.stringify(x)}`, () => expect.fail("no opening goes with these choices"));
  }
});

on("deals")("every deal a file can be opened on, walked", () => {
  (SHARE === 1 && !SAMPLE ? it : it.skip)("the walks take every payment with every Incoterms rule, carriage and way of booking they go with, pair by pair", () => {
    expect(DEALS.length).toBeGreaterThan(0);
    expect(DEALS.every((c) => validCombo(c) && Object.keys(DIMS).every((k) => c[k] !== undefined))).toBe(true);
    // every Incoterms rule and every carriage is walked under every payment
    for (const pay of DIMS.pay) expect([new Set(DEALS.filter((c) => c.pay === pay).map((c) => c.term)).size, new Set(DEALS.filter((c) => c.pay === pay).map((c) => c.carriage)).size]).toEqual([TERMS.length, DIMS.carriage.length]);
    // and one multimodal bill under every Incoterms rule the road goes with, the buyer's own among them
    expect(DEALS.filter((c) => c.pace === "multimodal").map((c) => c.term).sort()).toEqual(TERMS.filter((t) => !SEA_ONLY.includes(t)).sort());
  });
  for (const c of sampled(DEALS, (x) => x.term).filter((_, i) => i % SHARES === SHARE - 1)) it(label(c), () => walkCombo(c));
});

// ---- the paths that go wrong: a credit's refusal, waiver and return; a collection unpaid, instructed and returned; a
// draft dishonoured at maturity; a bank re-named after declining. Each party's step is checked as the file goes.
function upTo(done: () => boolean) {
  let guard = 0;
  while (!done() && guard++ < 80) if (!move()) break;
  if (!done()) throw new Error(`never reached: ${done.toString()}`);
}
const titleOf = (org: string) => planOf(org)?.title ?? "";
const bodyOf = (org: string) => planOf(org)?.body ?? "";
function openFile(pay: Pay, form: Form) {
  const { label: _l, ...d } = FORMS[form];
  id = COMMANDS.createShipment(st, actor("gorizont"), withProducts({ share: true, broker: "tpartner", currency: "USD", autoRelease: true, etd: iso(AT + 10 * DAY), eta: iso(ETA), ...PAYS[pay], ...d }) as NewShipment) as string;
  // the importer's broker takes the shipment on, under its appointment in force
  COMMANDS.acceptShipment(st, actor("tpartner"), id);
  // and the importer has the goods' document of conformity in hand as it opens the file (its own, as the applicant in
  // the EAEU): what these paths try is the carriage and the money, not the goods' papers
  for (const i of st.shipments.find((s) => s.id === id)!.checklist.filter((x) => x.owner === "gorizont" && ["COC", "DOCONF", "SGR"].includes(x.type) && !x.doc))
    FORM.submitDocument(st, actor("gorizont"), id, i.key, PDF(`${i.type}.pdf`), "member", undefined, { number: `ЕАЭС N RU ${i.type}-${id}`, validUntil: iso(ETA + 700 * DAY) } as Entered);
}
const presented = () => { const x = sets()[0]; return !!x?.to && !!x.received && !x.acts?.length; };

on("regulated")("goods bringing in every requirement of the registry, walked", () => {
  (SHARE === 1 ? it : it.skip)("the walks bring in every requirement: by their goods, origin, carriage and arrival; a prohibited line refused at opening, a barred origin's file", () => {
    installServerEnv(); loadTariffFile(tariffPath());
    const walked = [...REG_PAIRS.map((c) => [c, REGULATED[c.goods]] as const), ...[...picked, ...PAIRS].map((c) => [{ ...c, arrival: "2026" }, GOODS[c.goods]] as const)];
    const hit = new Set(REQUIREMENTS.filter((r) => walked.some(([c, codes]) => { const { kw, facts } = factsOfCombo(c, codes); return !!kw && fileMeets(r.when, kw, facts) === true; })).map((r) => r.id));
    // (the embargo by the walk of food of an origin it names, below; each agreement by the walk of its partner's goods)
    for (const r of REQUIREMENTS) if (fileMeets(r.when, tariffLines([{ hs: "0201300004" }]), { mode: "sea", origin: "DE", originGroup: "other", on: "2026-10-31" }) === true) hit.add(r.id);
    // (the purposes of Решение Совета ЕЭК № 130, п. 6, by shoes a conformity list names, the declarant having said they
    // are its products: the code alone doesn't settle shoes, regulation/rows.ts)
    const shoes = "6403999300", said = (lineOf(shoes)?.listed ?? []).map((x) => ({ hs: shoes, row: x.key, by: "p-sokolova", at: "2026-10-31", yes: true as const }));
    for (const purpose of PURPOSES) for (const r of REQUIREMENTS) if (fileMeets(r.when, tariffLines([{ hs: shoes }], said), { mode: "sea", origin: "DE", originGroup: "other", on: "2026-10-31", purpose }) === true) hit.add(r.id);
    for (const [cc, code] of FTA_WALKS) for (const r of REQUIREMENTS) if (fileMeets(r.when, tariffLines([{ hs: code }]), { mode: "sea", origin: cc, originGroup: originGroup(cc), on: "2026-10-31" }) === true) hit.add(r.id);
    // (the trademark by a line whose invoice names one, a fact of the line the walks' invoices don't give: licences.test.ts)
    for (const r of REQUIREMENTS) if (fileMeets(r.when, tariffLines([{ hs: "8516500000" }]), { mode: "sea", origin: "CN", originGroup: originGroup("CN"), on: "2026-10-31", branded: true }) === true) hit.add(r.id);
    // (a species CITES lists by the words of the line, and a drone whose invoice names its transmitter: facts of the line
    // the walks' invoices don't give, licences.test.ts)
    for (const l of [{ hs: "0106320090", desc: { en: "Scarlet macaw, Ara macao, live", ru: "Ара красный" } }, { hs: "8806210009", desc: { en: "Quadcopter with a 5.8 GHz FPV transmitter", ru: "Квадрокоптер с передатчиком FPV 5,8 ГГц" } }])
      for (const r of REQUIREMENTS) if (fileMeets(r.when, tariffLines([l]), { mode: "sea", origin: "CN", originGroup: originGroup("CN"), on: "2026-10-31" }) === true) hit.add(r.id);
    // (the bars on Ukraine's goods, Decree 1716-83, by chocolate and plastic articles of its origin; Japan's fish,
    // Rosselkhoznadzor's; the DPRK's coal, copper and arms, Decrees 729, 484 and 665 (QA RC-04): each said on the file
    // as law-bars.test.ts walks it, never held)
    for (const [cc, code] of [["UA", "1806321000"], ["UA", "3926909200"], ["JP", "0303110000"], ["KP", "2701121000"], ["KP", "7403110000"], ["KP", "9303201000"]]) for (const r of REQUIREMENTS)
      if (fileMeets(r.when, tariffLines([{ hs: code }]), { mode: "sea", origin: cc, from: cc, through: [], originGroup: originGroup(cc), on: "2026-10-31" }) === true) hit.add(r.id);
    expect(REQUIREMENTS.filter((r) => !hit.has(r.id)).map((r) => r.id)).toEqual([]);
  });
  (SHARE === 1 ? it : it.skip)("food of an origin the embargo names opens a file the origin check bars, its decree named; walked, the importer closes it, as its step says", () => {
    lineOrigin = "DE";
    walk("reg-embargo-origin", { ...PAYS.open, mode: "sea", billKind: "paper", post: "spb", exporter: "ningbo", country: "DE", incoterm: "CIF Saint Petersburg", codes: ["0201300004"] }, "as-told", SETUP);
    const c = file().checks.find((x) => x.key === "origin");
    expect([c?.state, file().cancelled ? "closed" : "open"]).toEqual(["fail", "closed"]);
    expect(c?.detail.ru).toMatch(/№ 778/);
  });
  // goods of each free trade agreement's partner, at a rate its decision sets below the ЕТТ's: the certificate on the form
  // the agreement sets is asked, and the walk goes to the end (Iran's comes with the walks from Tabriz)
  for (const [cc, code] of FTA_WALKS) (SHARE === 1 ? it : it.skip)(`goods of ${cc} under its free trade agreement ask the certificate on its form; walked to the end`, () => {
    lineOrigin = cc;
    walk(`reg-fta-${cc}`, { ...PAYS.open, mode: "sea", billKind: "paper", post: "spb", exporter: "ningbo", country: cc, incoterm: "CIF Saint Petersburg", codes: [code] }, "as-told", SETUP);
    expect(file().checklist.find((i) => i.type === "COO")?.rule).toBe(`O-COO-${cc}`);
  });
  const label = (c: Combo) => [c.goods, c.pay, c.carriage, `from ${c.seller}`, c.agencies === "all" ? "every agency" : "", c.arrival === "2027" ? "arrives 2027" : ""].filter(Boolean).join(", ");
  for (const c of sampled(REG_PAIRS).filter((_, i) => SAMPLE || i % SHARES === SHARE - 1)) it(label(c), () => {
    const [opening, setup] = regOpening(c);
    walk(`reg-${label(c).replace(/, /g, "-").replace(/ /g, "_")}`, opening, "as-told", setup);
  });
});

on("paths")("the paths that go wrong", () => {
  it("a client its broker invites to Sila registers, gives its papers, is verified, signs the appointment, and opens its first file with that broker", () => {
    const k = COMMANDS.inviteClient(st, actor("tpartner"), "Volga Trading", "ops@severput-trading.example")!;
    const reg = COMMANDS.registerCompany(st, null, { kind: "trading", name: "ООО «Волга Трейдинг»", cr: "1127746100107", city: "Москва", email: "ops@severput-trading.example", licence: "", customsCode: "7701055120",
      person: { name: "Наталья Волкова", role: "Генеральный директор", email: "ivanova@severput-trading.example" } }, k);
    const me = { org: k, person: reg.person };
    for (const t of rules.papersMissing(st, k)) COMMANDS.addPaper(st, me, t, PDF(`${t}.pdf`), { number: t === "CR" ? "1127746100107" : `${t}-55120`, validUntil: iso(AT + 400 * DAY) } as Entered, t === "SIG" ? { signatories: ["Natalia Volkova"] } : undefined);
    const v = st.verifications.find((x) => x.org === k && !x.person && x.state === "pending_review")!;
    for (const c of handChecks(st, v)) if (!c.done) COMMANDS.checkByHand(st, actor("sila"), v.id, c.key);
    COMMANDS.decideVerification(st, actor("sila"), v.id, true, "Papers match their issuers");
    expect(COMMANDS.appointBroker(st, me, "tpartner", true)).toBe("active");
    client = k;
    const { label: _l, ...d } = FORMS.paper;
    walk("open-paper-invited-client", { ...PAYS.open, ...d }, "as-told", { ...SETUP, broker: "client", books: PICKED.paper.books as Books });
  });

  it("a file whose bank acts on its credit isn't cancelled from under it", () => {
    openFile("lc", "paper");
    upTo(presented);
    expect(() => COMMANDS.cancelShipment(st, actor("gorizont"), id, "The order fell through", paidBack(st, id))).toThrow(expect.objectContaining({ code: "bank_at_work" }));
    expect(file().cancelled).toBeUndefined();
  });

  it("a file whose credit is issued is cancelled through its bank, with the seller's agreement (UCP 600 Art. 10(a))", () => {
    openFile("lc", "paper");
    upTo(() => creditStands(st, file()));
    COMMANDS.cancelShipment(st, actor("gorizont"), id, "The order fell through", paidBack(st, id));
    // the file stays open: the credit's bank is asked to cancel it, and the seller hears nothing until the bank sends it
    expect(file().cancelled).toBeUndefined();
    expect(file().creditCancel?.sent).toBeUndefined();
    const toldOf = (org: string) => [...st.notices.filter((x) => x.org === org).map((x) => x.title.en), ...st.mails.filter((m) => m.to === org).map((m) => m.subject?.en ?? "")];
    expect(toldOf("severny").some((x) => /asks you to cancel letter of credit/.test(x))).toBe(true);
    expect(viewFor(st, "ningbo").shipments.find((x) => x.id === id)?.creditCancel).toBeUndefined();
    expect(() => COMMANDS.cancelShipment(st, actor("gorizont"), id, "Again", paidBack(st, id))).toThrow(expect.objectContaining({ code: "cancelling" }));
    expect(() => COMMANDS.answerCreditCancel(st, actor("ningbo"), id, true)).toThrow(expect.objectContaining({ code: "not_now" }));
    COMMANDS.sendCreditCancel(st, actor("severny"), id, "QB-CX-1");
    expect(toldOf("ningbo").some((x) => /asks to cancel letter of credit/.test(x))).toBe(true);
    COMMANDS.answerCreditCancel(st, actor("ningbo"), id, true);
    expect(file().cancelled).toBeUndefined();
    COMMANDS.recordCreditCancel(st, actor("severny"), id, true, "QB-CX-2");
    expect(file().cancelled).toBeTruthy();
    expect(file().creditCancel?.outcome).toMatchObject({ cancelled: true, ref: "QB-CX-2" });
    // and customs, the forwarder or the broker never read the credit's cancellation
    expect(viewFor(st, "tpartner").shipments.find((x) => x.id === id)?.creditCancel).toBeUndefined();
  });

  it("the seller keeps the credit: its bank records it standing, and the file runs on", () => {
    openFile("lc", "paper");
    upTo(() => creditStands(st, file()));
    COMMANDS.cancelShipment(st, actor("gorizont"), id, "The order fell through", paidBack(st, id));
    COMMANDS.sendCreditCancel(st, actor("severny"), id, "SV-C1");
    COMMANDS.answerCreditCancel(st, actor("ningbo"), id, false, "The goods are made; we ship as agreed");
    // each reads the cancellation's card as it concerns it: its own company is "you" (B1)
    const card = (org: string) => creditCancelWords(st, file(), org)!.where.en;
    expect(card("severny")).toMatch(/You sent it to Ningbo .* on /);
    expect(card("ningbo")).toMatch(asRe(/Severny Kapital Bank sent it to you on .*You keep the credit: "The goods are made; we ship as agreed"\.$/));
    expect(card("gorizont")).toMatch(/^You asked on /);
    // the seller that kept it ships and presents under it: its own documents lead, not the bank's record (B1)
    expect(planOf("ningbo")?.title).not.toMatch(/record the outcome/);
    // a beneficiary that kept the credit isn't recorded as agreeing
    expect(() => COMMANDS.recordCreditCancel(st, actor("severny"), id, true, "SV-C2")).toThrow(expect.objectContaining({ code: "not_now" }));
    COMMANDS.recordCreditCancel(st, actor("severny"), id, false, "QB-CX-3");
    expect(file().cancelled).toBeUndefined();
    expect(creditStands(st, file())).toBe(true);
    expect([...st.notices.filter((x) => x.org === "gorizont").map((x) => x.title.en), ...st.mails.filter((m) => m.to === "gorizont").map((m) => m.subject?.en ?? "")].some((x) => /stands/.test(x))).toBe(true);
  });

  it("a file whose credit has expired, nothing presented under it, is cancelled at once", () => {
    openFile("lc", "paper");
    upTo(() => creditStands(st, file()));
    now = Date.parse(creditOf(st, file())!.expiry!) + 2 * DAY;
    COMMANDS.cancelShipment(st, actor("gorizont"), id, "The order fell through", paidBack(st, id));
    expect(file().cancelled).toBeTruthy();
    expect(file().creditCancel).toBeUndefined();
  });

  it("credit refused without naming a document: the applicant doesn't waive, the seller corrects and presents again", () => {
    openFile("lc", "paper");
    upTo(presented);
    const set = sets()[0];
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "discrepant", "QB-R1", "Invoice description differs from the credit", [], { disposal: "holding" });
    expect(titleOf("gorizont")).toMatch(/found discrepancies|whether you waive the discrepancies/);
    expect(planOf("gorizont")?.primary?.label).toBe("Answer the refusal");
    expect(planOf("ningbo")?.tone).toBe("fix");
    expect(bodyOf("ningbo")).toMatch(/Send corrected versions of the documents/);
    expect(planOf("severny")?.tone).toBe("wait");
    COMMANDS.answerWaiver(st, actor("gorizont"), id, set.id, false);
    expect(`${titleOf("severny")} ${bodyOf("severny")}`).toMatch(/doesn't waive|chose not to waive/);
    expect(`${titleOf("ningbo")} ${bodyOf("ningbo")}`).toMatch(/doesn't waive/);
    expect(st.mails.some((m) => m.to === "ningbo" && m.kind === "bank_decision")).toBe(true);
    // the corrected invoice goes in as a new version, and the documents are presented again
    const inv = file().checklist.find((i) => i.type === "INV")!;
    expect(refusals(submitBlockers(st, file(), actor("ningbo"), inv))).toEqual([]);
    submit(inv.key, "ningbo");
    expect(sets()[0].id).not.toBe(set.id);
    // presented again, as scans: the bank holds the first originals, so only the corrected invoice's original goes
    // (UCP 600 Art. 16(c)(iii)(a))
    expect(sets()[0].to).toBe("severny");
    expect(planOf("ningbo")?.tone).toBe("do");
    expect(titleOf("ningbo")).toMatch(asRe(/^Send Severny Kapital Bank the corrected original$/));
    expect(bodyOf("ningbo")).toMatch(/holds the originals of the .* from your first presentation\. Send the original of the corrected commercial invoice/);
    upTo(presented);
  });

  it("credit refused and held for the waiver: the applicant waives, the bank honours on it, the applicant settles, then release", () => {
    openFile("lc", "paper");
    upTo(presented);
    const set = sets()[0];
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "discrepant", "QB-W1", "Late shipment", [], { disposal: "waiver" });
    // the applicant's answer leads its page over the documents still to send on
    expect(planOf("gorizont")?.primary?.label).toBe("Answer the refusal");
    COMMANDS.answerWaiver(st, actor("gorizont"), id, set.id, true);
    // accepting the waiver is honouring the presentation (UCP 600 Art. 16 (b)); the bank may still return them
    expect(nextActs(file(), sets()[0], st.bankSets)).toEqual(["complying", "returned"]);
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "complying", "QB-W2");
    expect(actName(file(), "complying", sets()[0].acts).en).toBe("Honoured on the applicant's waiver");
    // the seller reads where its documents stand with the bank, and its payment: not a bare "nothing needed"
    expect(titleOf("ningbo")).toBe("Honoured on the applicant's waiver");
    expect(bodyOf("ningbo")).toMatch(/QB-W2.*Payment comes to you through your bank\./);
    expect(importerAsk(file(), sets()[0])).toBe("settle");
    expect(nextActs(file(), sets()[0], st.bankSets)).toEqual(["released"]);
  });

  it("credit refused with notice of return: the waybill's issuer is asked, the bank returns them, nobody is told to settle", () => {
    openFile("lc", "swb");
    upTo(presented);
    const set = sets()[0], swb = file().checklist.find((i) => i.type === "BL")!;
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "discrepant", "QB-R2", "Waybill does not name the bank as consignee", [swb.doc!], { disposal: "returning" });
    expect(st.mails.some((m) => m.to === swb.owner && m.kind === "correction")).toBe(true);
    expect(titleOf("severny")).toMatch(/^Return the documents to/);
    expect(planOf("gorizont")?.tone).toBe("wait");
    expect(planOf("gorizont")?.primary?.label).not.toBe("Answer the refusal");
    expect(() => COMMANDS.answerWaiver(st, actor("gorizont"), id, set.id, true)).toThrow(expect.objectContaining({ code: "not_held" }));
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "returned", "QB-R3");
    // (the importer reads that its bank returned them, or what it waits on for them to come again: never to settle)
    expect(titleOf("gorizont")).toMatch(/returned the documents|^Waiting for/);
    expect(titleOf("gorizont")).not.toMatch(/^Settle/);
    expect(titleOf("ningbo")).toMatch(/returned the documents|refused the documents|^Correct the refused documents/);
  });

  it("against acceptance with an eBL: the draft goes to the bank on paper, which waits for it; holding the eBL for the collection, the bank never surrenders it itself (the owner, 6 November)", () => {
    openFile("da", "ebl");
    upTo(() => !!sets()[0]?.to);
    const set = () => sets()[0];
    // the buyer accepts by signing the draft itself, and Russia's electronic transactions law leaves bills of exchange to
    // paper: the seller sends it by courier, and the bank has the presentation in hand once the draft reaches it
    expect(originalsOwed(st, file())).toMatchObject({ how: "bank", to: "severny", certs: expect.arrayContaining(["BOE"]) });
    expect(set().received).toBeUndefined();
    upTo(() => !!set().originalsSent);
    expect(set().received).toBeUndefined();
    upTo(() => !!set().received);
    // the eBL with the collecting bank: it hands it to the buyer once accepted, or returns it, never takes delivery
    const bl = () => file().docs.map((d) => st.docs[d]).find((d) => !!d?.ebl)!;
    upTo(() => bl()?.ebl?.holder === "severny");
    expect(rules.takesDelivery(st, file(), "severny")).toBe(false);
    expect(() => COMMANDS.surrenderEbl(st, actor("severny"), id, bl().id)).toThrow(expect.objectContaining({ code: "collecting_bank" }));
    expect(rules.takesDelivery(st, file(), "gorizont")).toBe(true);
  });

  it("released free of payment on the seller's instruction, the importer has the documents (manual run E6, F21)", () => {
    openFile("dp", "paper");
    upTo(() => sets()[0]?.acts?.at(-1)?.kind === "presented");
    const set = sets()[0];
    COMMANDS.refuseCollection(st, actor("gorizont"), id, set.id, "The goods are damaged");
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "unpaid", "QB-U");
    COMMANDS.instructCollection(st, actor("ningbo"), id, set.id, "deliver", "", { drawee: true });
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "delivered", "QB-REL");
    // (the importer was told "Pay Severny Kapital Bank to receive the documents" over the bank's release to it)
    expect(titleOf("gorizont")).not.toMatch(/to receive the documents/);
    expect(bodyOf("gorizont")).not.toMatch(/once you pay/);
    expect(docsWithBank(st, file())).toBeUndefined();
    // the bank's step reads as the release it recorded, not as the importer's payment that never came (F10)
    const settle = collectionStepList(st, file(), "severny", actor("severny"))?.find((x) => x.key === "settle");
    expect(settle).toMatchObject({ state: "done", done: { en: "Released on the seller's instruction" } });
    // the set's page lists the seller's instruction in its place: after the refusal it answers, before the release (F19)
    const rows = (bankSetPage(st, file(), sets()[0], "severny", actor("severny")) ?? []).flatMap((x) => x.rows ?? []).map((r) => r.kind);
    expect(rows.indexOf("instruction")).toBeGreaterThan(-1);
    expect(rows.indexOf("instruction")).toBeLessThan(rows.lastIndexOf("act"));
  });

  it("an accepted draft's maturity shows on the set's page, as on the bank's steps (manual run E6, F14)", () => {
    openFile("da", "paper");
    upTo(() => sets()[0]?.acts?.at(-1)?.kind === "presented");
    const set = sets()[0];
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "accepted", "QB-ACC", "", [], { maturity: "2027-01-10T00:00:00.000Z" });
    const row = (bankSetPage(st, file(), sets()[0], "severny", actor("severny")) ?? []).flatMap((x) => x.rows ?? []).find((r) => r.meta?.ref === "QB-ACC");
    expect(row?.meta?.extra?.en).toMatch(/matures 10 Jan 2027/);
  });

  it("presented again with the charges waived, the importer is no longer told they are its (manual run E6, F18)", () => {
    openFile("dp", "paper");
    upTo(() => sets()[0]?.acts?.at(-1)?.kind === "presented");
    const set = sets()[0];
    file().collectionTerms!.charges = "drawee";
    expect(bodyOf("gorizont")).toMatch(asRe(/The collection charges are yours under .+ collection instruction: the request states them\./));
    COMMANDS.refuseCollection(st, actor("gorizont"), id, set.id, "The price is under discussion");
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "unpaid", "QB-U");
    COMMANDS.instructCollection(st, actor("ningbo"), id, set.id, "amend", "", { waiveCharges: true });
    const due = dueFrom(st, set)!;
    COMMANDS.sendAdvice(st, actor("severny"), id, set.id, { name: "b.pdf", size: 10 }, { number: "QB-ADV-2", currency: (due.currency ?? "USD").toUpperCase(), total: due.total! });
    expect(bodyOf("gorizont")).toMatch(/^Presented again on .* new terms\./);
    expect(bodyOf("gorizont")).not.toMatch(/collection charges are yours/);
    // the bank's page says where it stands now: the request it presented last, not the first (F20)
    expect(collectionStepList(st, file(), "severny", actor("severny"))?.find((x) => x.key === "present")?.meta?.ref).toBe("QB-ADV-2");
    // refused again: waived once, there is nothing left to waive
    COMMANDS.refuseCollection(st, actor("gorizont"), id, set.id, "Still under discussion");
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "unpaid", "QB-U2");
    expect(() => COMMANDS.instructCollection(st, actor("ningbo"), id, set.id, "amend", "", { waiveCharges: true })).toThrow(expect.objectContaining({ code: "not_charges" }));
  });

  it("a collection unpaid: the seller instructs the bank to return the documents, and the file says the collection ended", () => {
    openFile("dp", "paper");
    upTo(() => sets()[0]?.acts?.at(-1)?.kind === "presented");
    const set = sets()[0];
    COMMANDS.refuseCollection(st, actor("gorizont"), id, set.id, "The goods arrived short");
    expect(titleOf("severny")).toMatch(/Record the documents unpaid/);
    // (the bank's act is recorded under its own reference: none given is refused, FD-05)
    expect(() => COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "unpaid", " ")).toThrow(expect.objectContaining({ code: "no_ref" }));
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "unpaid", "SV-UNP-1");
    for (const org of ["gorizont", "ningbo", "severny"]) expect(`${titleOf(org)} ${bodyOf(org)}`).not.toMatch(/\(\)|Reference \.|Reference ,|reference ·/);
    expect(st.mails.filter((m) => m.shipment === id).map((m) => `${m.subject.en} ${m.body?.en ?? ""}`).join("\n")).not.toMatch(/\(\)|Reference \.|Reference ,/);
    expect(st.mails.some((m) => m.to === "ningbo" && m.kind === "bank_decision" && /arrived short/.test(m.body?.en ?? ""))).toBe(true);
    expect(`${titleOf("ningbo")} ${bodyOf("ningbo")}`).toMatch(/didn't pay|Its reason|The importer's reason/);
    expect(bodyOf("ningbo")).toMatch(/Your collection instruction tells the bank to hold the documents while the importer may still pay/);
    expect(titleOf("severny")).toMatch(/^Holding the documents|^Waiting for .* to give instructions on the documents/);
    COMMANDS.instructCollection(st, actor("ningbo"), id, set.id, "return", "Return them to us");
    expect(titleOf("severny")).toMatch(/^Return the documents to/);
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "returned", "QB-U2");
    // (its step reads as the return, not as the importer's payment and the release: manual run E6, F10)
    expect(collectionStepList(st, file(), "severny", actor("severny"))?.find((x) => x.key === "settle")).toMatchObject({ state: "done", done: { en: expect.stringMatching(/returned/i) } });
    // (settled between the parties outside Sila; the importer may close the file)
    expect(planOf("gorizont")?.tone).toMatch(/^(fix|do)$/);
    expect(titleOf("gorizont")).toMatch(/returned the documents .* unpaid/);
    // (the seller settles the goods with its buyer outside Sila: nothing more in it)
    expect(planOf("ningbo")?.tone).toMatch(/^(fix|done)$/);
    expect(planOf("severny")?.tone).toBe("done");
  });

  it("the issued credit: Sila compares nothing; the importer reads it and, where it wants it changed, asks its bank to amend it (UCP 600 Art. 10)", () => {
    openFile("lc", "swb");
    upTo(() => { const lc = file().checklist.find((i) => i.type === "LC"); return !!lc && lc.owner === "severny" && isOpen(lc); });
    const lc = file().checklist.find((i) => i.type === "LC")!;
    // the bank issues it short of the pro-forma, and with a latest shipment date before the planned sailing
    FORM.submitDocument(st, actor("severny"), id, lc.key, { name: "LC.pdf", size: 1000, sha256: "f".repeat(64) }, "member", undefined,
      { number: "LC-77", date: iso(now).slice(0, 10), currency: "USD", total: 600, latestShipment: iso(ETD - 3 * DAY).slice(0, 10), validUntil: iso(ETA + 30 * DAY).slice(0, 10), availableWith: "Any bank" } as Entered);
    // (no card setting the credit against the application: the importer reads its credit, as with any document)
    expect(titleOf("gorizont")).not.toMatch(/against your application/);
    // it asks the bank to amend it, sending the credit back with its reason
    COMMANDS.returnItem(st, actor("gorizont"), id, lc.key, { en: "Amount: USD 1,000. Latest shipment after the sailing." });
    expect(titleOf("severny")).toMatch(/asks for an amendment to the credit|^Issue the amendment to the letter of credit/);
  });

  it("goods consigned to a bank: it agrees by taking on the collection, and a bank that declines leaves the seller to change the consignee", () => {
    openFile("dp", "swb");
    COMMANDS.nameBank(st, actor("gorizont"), id, "severny");
    const swb = file().checklist.find((i) => i.type === "BL")!;
    now = ETD + DAY;
    submit(swb.key);
    expect(file().bankHold?.bank).toBe("severny");
    // the seller and the importer hear it plainly: the bank agrees by taking on the collection
    expect(st.notices.some((n) => n.org === "ningbo" && asRe(/consigns the goods to Severny Kapital Bank/).test(n.title.en) && /agrees by taking on the collection/.test(n.body.en))).toBe(true);
    expect(bodyOf("severny")).toMatch(/The goods are consigned to you, so the carrier delivers them only on your release, and handling the collection means agreeing to that\./);
    // it declines: the goods stay consigned to a bank that hasn't agreed, and the seller has the carrier change it
    COMMANDS.answerCollection(st, actor("severny"), id, false, "", "Not our customer");
    expect(st.mails.some((m) => m.to === "ningbo" && m.kind === "correction" && /hasn't agreed to them and need not take delivery/.test(m.body?.en ?? ""))).toBe(true);
    expect(planOf("ningbo")).toMatchObject({ tone: "fix", offline: true, title: "Have the carrier name another consignee" });
  });

  it("the bank's advice is its own document: it presents the documents; the importer pays through the bank, marks it paid, and the bank confirms and releases", () => {
    openFile("dp", "paper");
    upTo(() => sets()[0]?.acts?.at(-1)?.kind === "presented");
    const set = sets()[0], adv = set.advice!;
    // the advice is the bank's upload, kept on the file as its document, with what it states
    const doc = st.docs[adv.doc!];
    expect(doc).toMatchObject({ type: "BANKADV", issuer: "severny", number: adv.ref });
    expect(set.acts!.at(-1)!.ref).toBe(adv.ref);
    expect(isSigned("sendAdvice")).toBe(true);
    expect(isSigned("honourCollection")).toBe(false);
    // the importer sees it; the broker doesn't
    expect(seesDoc(st, file(), "gorizont", doc.id)).toBe(true);
    if (file().broker) expect(seesDoc(st, file(), file().broker!, doc.id)).toBe(false);
    // the importer's step: what the advice asks, paid through the bank, then marked here
    expect(titleOf("gorizont")).toMatch(asRe(/^Pay Severny Kapital Bank USD [\d,]+ for the documents$/));
    expect(bodyOf("gorizont")).toContain(`with its request for payment ${adv.ref}.`);
    // (the title names the bank: the line says "the bank", D570)
    expect(bodyOf("gorizont")).toContain("through the bank, at the branch or in its online banking, as its request says. Then mark it paid on the request");
    // (the lead links to the request, where the act is: it never says "here" for a button it doesn't carry; manual run E6, F13)
    expect(planOf("gorizont")?.primary).toMatchObject({ kind: "link", label: "Open the request" });
    expect(bodyOf("gorizont")).not.toMatch(/debit|transfer|IBAN|account/i);
    expect(st.mails.some((m) => m.to === "gorizont" && m.kind === "presented" && /asks you to pay USD/.test(m.subject.en) && new RegExp(`documents with its request for payment ${adv.ref}\\.`).test(m.body?.en ?? "") && /Then mark it paid in Sila/.test(m.body?.en ?? ""))).toBe(true);
    // not a day ahead, nor before the bank asked
    expect(() => COMMANDS.honourCollection(st, actor("gorizont"), id, set.id, iso(now + 2 * DAY), "")).toThrow(expect.objectContaining({ code: "bad_day" }));
    expect(() => COMMANDS.honourCollection(st, actor("gorizont"), id, set.id, iso(now - 40 * DAY), "")).toThrow(expect.objectContaining({ code: "bad_day" }));
    COMMANDS.honourCollection(st, actor("gorizont"), id, set.id, iso(now));
    expect(sets()[0].drawee).toMatchObject({ pay: true });
    expect(st.mails.some((m) => m.to === "severny" && m.kind === "bank_act" && /marked your request .* as paid/.test(m.subject.en) && /Once the funds are with you/.test(m.body?.en ?? ""))).toBe(true);
    expect(titleOf("severny")).toMatch(asRe(/^Confirm Gorizont Trade's payment and release the documents$/));
    expect(planOf("gorizont")?.tone).toBe("wait");
    expect(titleOf("gorizont")).toMatch(asRe(/^Severny Kapital Bank confirms your payment$|^Waiting for Severny Kapital Bank to confirm your payment/));
    expect(bodyOf("gorizont")).toMatch(/^You marked it paid on .*\. Once the bank has the funds/);
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "released", "QB-R");
    expect(titleOf("severny")).toMatch(/^Remit the proceeds/);
  });

  it("a collection is presented by sending the advice: recording it apart is refused, and the advice states what it asks", () => {
    openFile("dp", "air");
    upTo(() => sets()[0]?.to !== undefined && !!sets()[0]?.received && (sets()[0]?.acts?.length ?? 0) === 0 && file().collecting?.answer === "accepted");
    const set = sets()[0];
    expect(planOf("severny")).toMatchObject({ tone: "do", title: as("Present the documents to Gorizont Trade") });
    expect(planOf("severny")?.primary).toMatchObject({ kind: "link", label: "Send the request for payment" });
    expect((planOf("severny")?.primary as { href: string }).href).toMatch(/#advice$/);
    expect(() => COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "presented", "QB-P")).toThrow(expect.objectContaining({ code: "advice_first" }));
    // its number and what it asks, as the bank confirmed them; the importer can't send it
    expect(() => COMMANDS.sendAdvice(st, actor("severny"), id, set.id, { name: "a.pdf", size: 10 }, { number: "QB-ADV", currency: "USD" })).toThrow(expect.objectContaining({ code: "incomplete" }));
    expect(() => COMMANDS.sendAdvice(st, actor("severny"), id, set.id, { name: "a.pdf", size: 10 }, { number: "QB-ADV", currency: "USD", total: 1000, validUntil: "the end of the month" })).toThrow(expect.objectContaining({ code: "bad_day" }));
    expect(() => COMMANDS.sendAdvice(st, actor("gorizont"), id, set.id, { name: "a.pdf", size: 10 }, { number: "QB-ADV", currency: "USD", total: 1000 })).toThrow(expect.objectContaining({ code: "not_now" }));
    // (the seller's instruction puts the collection charges on the importer: its lead says so; D521, M9 F95)
    file().collectionTerms!.charges = "drawee";
    COMMANDS.sendAdvice(st, actor("severny"), id, set.id, { name: "a.pdf", size: 10 }, { number: "QB-ADV", currency: "USD", total: 1000, validUntil: iso(now + 3 * DAY) });
    expect(sets()[0].acts?.at(-1)).toMatchObject({ kind: "presented", ref: "QB-ADV" });
    expect(titleOf("gorizont")).toBe(as("Pay Severny Kapital Bank USD 1,000 for the documents"));
    expect(bodyOf("gorizont")).toMatch(asRe(/The collection charges are yours under .+ collection instruction: the request states them\./));
    expect(bodyOf("gorizont")).toMatch(/Pay USD 1,000 by .* through the bank, at the branch or in its online banking, as its request says\./);
    // a new advice in its place while the importer hasn't answered; none once it has
    COMMANDS.sendAdvice(st, actor("severny"), id, set.id, { name: "b.pdf", size: 10 }, { number: "QB-ADV-2", currency: "USD", total: 1010 });
    expect(sets()[0].advice).toMatchObject({ ref: "QB-ADV-2", amount: 1010 });
    expect(st.docs[sets()[0].advice!.doc!]).toMatchObject({ version: 2 });
    expect(sets()[0].acts?.filter((x) => x.kind === "presented")).toHaveLength(1);
    expect(st.mails.some((m) => m.to === "gorizont" && /^A new request in place of the last\./.test(m.body?.en ?? ""))).toBe(true);
    COMMANDS.honourCollection(st, actor("gorizont"), id, set.id);
    expect(() => COMMANDS.sendAdvice(st, actor("severny"), id, set.id, { name: "c.pdf", size: 10 }, { number: "QB-ADV-3", currency: "USD", total: 1 })).toThrow(expect.objectContaining({ code: "not_now" }));
  });

  it("under a credit, the bank sends its advice once it takes the documents up: the importer settles on it", () => {
    openFile("lc", "paper");
    upTo(() => sets()[0]?.acts?.at(-1)?.kind === "complying" && !sets()[0]?.advice);
    const set = sets()[0];
    expect(planOf("gorizont")?.tone).toBe("wait");
    expect(titleOf("gorizont")).toMatch(asRe(/^Waiting for Severny Kapital Bank('s| to send its) request for payment$/));
    expect(() => COMMANDS.honourCollection(st, actor("gorizont"), id, set.id)).toThrow(expect.objectContaining({ code: "no_advice" }));
    expect(titleOf("severny")).toMatch(asRe(/^Send Gorizont Trade your request for payment$|^Present the documents to Gorizont Trade$/));
    COMMANDS.sendAdvice(st, actor("severny"), id, set.id, { name: "a.pdf", size: 10 }, { number: "QB-BILL", currency: "USD", total: 1000 });
    expect(titleOf("gorizont")).toBe(as("Settle USD 1,000 with Severny Kapital Bank"));
    expect(bodyOf("gorizont")).toMatch(/Then mark it settled on the request\.$/);
  });

  it("paid through the banks, the original certificates go with the documents to the importer's bank, never straight to the importer", () => {
    openFile("dp", "swb");
    const told: string[] = [];
    upTo(() => { const t = titleOf("ningbo"); if (t) told.push(t); return presented(); });
    expect(told).not.toContain(as("Send the originals to Gorizont Trade"));
    expect(told).toContain(as("Send the originals to Severny Kapital Bank"));
    expect(originalsOwed(st, file())).toMatchObject({ how: "bank", to: "severny" });
  });

  it("on open account, the originals go by courier once the goods are shipped, with the transport document", () => {
    openFile("open", "swb");
    upTo(() => !!file().checklist.find((i) => i.type === "PHYTO")?.doc);
    expect(titleOf("ningbo")).not.toMatch(/^Send the originals/);
    expect(originalsOwed(st, file())).toBeUndefined();
    upTo(() => !!file().checklist.find((i) => i.type === "BL")?.doc);
    expect(titleOf("ningbo")).toMatch(asRe(/^Send the originals to Gorizont Trade$|^Send the original (health certificate and the original )?phytosanitary certificate to Gorizont Trade$/));
  });

  it("a credit's originals that reach the bank after the last day for presenting are on the file for the bank to decide", () => {
    openFile("lc", "paper");
    upTo(() => !!sets()[0]?.originalsSent);
    const set = sets()[0];
    expect(planOf("severny")).toMatchObject({ tone: "do", title: "Record the originals received" });
    now = Date.parse(presentBy(st, file())!) + 2 * DAY;
    COMMANDS.receiveOriginals(st, actor("severny"), id, set.id, "QB-IN-L");
    expect(file().wentAhead?.some((w) => w.step === "bank:received" && w.open.some((x) => x.code === "received_late"))).toBe(true);
    expect(nextActs(file(), sets()[0], st.bankSets)).toEqual(["complying", "discrepant"]);
    expect(() => COMMANDS.receiveOriginals(st, actor("severny"), id, set.id, "IN-1")).toThrow(expect.objectContaining({ code: "not_now" }));
  });

  // (the founder's answer to QA CF-02: Sila says the outer limit UCP 600 sets, and marks only a refusal past it)
  it("how long the bank takes to examine is its own to answer for: the day said is UCP 600's outer limit, and a late honour carries no mark (the owner, 6 November)", () => {
    openFile("lc", "paper");
    upTo(() => !!sets()[0]?.originalsSent);
    const set = sets()[0];
    COMMANDS.receiveOriginals(st, actor("severny"), id, set.id, "QB-IN-X");
    expect(planOf("severny")?.tone).toBe("do");
    expect(titleOf("severny")).toMatch(/^Examine the documents( presented)?$/);
    expect(planOf("severny")?.body).toMatch(/Record your decision, with your reference, by \d{1,2} \w{3} \d{4}: the fifth banking day after you received them \(UCP 600 Art\. 14\(b\)\)\.$/);
    expect(st.notices.filter((n) => n.title.en.includes("received the originals")).map((n) => n.body.en).join(" ")).toMatch(/examines them by \d{1,2} \w{3} \d{4}, five banking days after receipt \(UCP 600 Art\. 14\(b\)\)/);
    // three weeks on, long past five banking days: the bank honours, recorded as it is, with no mark on it
    now += 21 * DAY;
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "complying", "QB-OK-X", "");
    expect(file().wentAhead?.some((w) => w.open.some((x) => x.code === "examined_late" || x.code === "late_refusal")) ?? false).toBe(false);
  });

  it("documents presented before advices were kept: the importer waits for the bank's advice, which the bank uploads", () => {
    openFile("dp", "air");
    upTo(() => sets()[0]?.acts?.at(-1)?.kind === "presented");
    const set = sets()[0];
    delete set.advice;
    expect(planOf("gorizont")?.tone).toBe("wait");
    expect(titleOf("gorizont")).toMatch(asRe(/^Waiting for Severny Kapital Bank('s| to send its) request for payment$/));
    expect(() => COMMANDS.honourCollection(st, actor("gorizont"), id, set.id)).toThrow(expect.objectContaining({ code: "no_advice" }));
    expect(titleOf("severny")).toMatch(asRe(/^Send Gorizont Trade your request for payment$|^Present the documents to Gorizont Trade$/));
    COMMANDS.sendAdvice(st, actor("severny"), id, set.id, { name: "a.pdf", size: 10 }, { number: "QB-ADV-L", currency: "USD", total: 1000 });
    expect(sets()[0].acts?.filter((x) => x.kind === "presented")).toHaveLength(1);
    expect(titleOf("gorizont")).toBe(as("Pay Severny Kapital Bank USD 1,000 for the documents"));
    expect(st.mails.some((m) => m.to === "gorizont" && m.kind === "presented" && /asks you to pay USD 1,000/.test(m.subject.en))).toBe(true);
  });

  it("unpaid, presented again on new terms: the seller lowers the amount, and the importer is asked the new one", () => {
    openFile("dp", "swb");
    upTo(() => sets()[0]?.acts?.at(-1)?.kind === "presented");
    const set = sets()[0];
    COMMANDS.refuseCollection(st, actor("gorizont"), id, set.id, "The price is above what we agreed");
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "unpaid", "QB-U");
    // no instruction yet: the bank holds them, and may not return them before 60 days (Art. 26(c)(iii))
    expect(nextActs(file(), sets()[0], st.bankSets, iso(now))).not.toContain("returned");
    expect(nextActs(file(), sets()[0], st.bankSets, iso(now + 61 * DAY))).toContain("returned");
    expect(bodyOf("ningbo")).toMatch(/present them again on new terms, release them to a party you name, or have them returned/);
    expect(() => COMMANDS.instructCollection(st, actor("ningbo"), id, set.id, "amend", "", {})).toThrow(expect.objectContaining({ code: "no_terms" }));
    expect(() => COMMANDS.instructCollection(st, actor("ningbo"), id, set.id, "amend", "", { amount: 9_999_999 })).toThrow(expect.objectContaining({ code: "bad_amount" }));
    COMMANDS.instructCollection(st, actor("ningbo"), id, set.id, "amend", "Agreed with the buyer", { amount: 900 });
    expect(titleOf("severny")).toMatch(/^Present the documents again on .*new terms$/);
    expect(bodyOf("severny")).toMatch(/present the documents again for USD 900/);
    COMMANDS.sendAdvice(st, actor("severny"), id, set.id, { name: "a2.pdf", size: 10 }, { number: "QB-P2", currency: "USD", total: 900 });
    expect(sets()[0].acts?.at(-1)).toMatchObject({ kind: "presented", ref: "QB-P2" });
    expect(sets()[0].drawee).toBeUndefined();
    expect(titleOf("gorizont")).toBe(as("Pay Severny Kapital Bank USD 900 for the documents"));
    expect(bodyOf("gorizont")).toMatch(/^Presented again on .*new terms/);
    expect(st.mails.some((m) => m.to === "gorizont" && /asks you to pay USD 900/.test(m.subject.en))).toBe(true);
    COMMANDS.honourCollection(st, actor("gorizont"), id, set.id);
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "released", "QB-R");
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "remitted", "QB-M");
    expect(file().bankSettled).toBeTruthy();
  });

  it("unpaid, released to another party the seller names: against payment, the proceeds follow; the importer hears the collection ended", () => {
    openFile("dp", "paper");
    upTo(() => sets()[0]?.acts?.at(-1)?.kind === "presented");
    const set = sets()[0];
    COMMANDS.refuseCollection(st, actor("gorizont"), id, set.id, "We cancelled the order");
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "unpaid", "QB-U");
    expect(() => COMMANDS.instructCollection(st, actor("ningbo"), id, set.id, "deliver", "", {})).toThrow(expect.objectContaining({ code: "no_party" }));
    COMMANDS.instructCollection(st, actor("ningbo"), id, set.id, "deliver", "", { to: "Kolos Foods, Russia", against: 800 });
    expect(titleOf("severny")).toBe("Release the documents to Kolos Foods, Russia");
    expect(nextActs(file(), sets()[0], st.bankSets)).toContain("delivered");
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "delivered", "QB-D");
    // the importer may cancel only once the proceeds are with the seller
    expect(planOf("gorizont")).toMatchObject({ tone: "wait", title: as("Severny Kapital Bank released the documents to another party") });
    expect(planOf("gorizont")?.offline).toBeUndefined();
    expect(st.mails.some((m) => m.to === "gorizont" && /released the documents to another party/.test(m.subject.en))).toBe(true);
    expect(titleOf("ningbo")).toMatch(asRe(/^Released to Kolos Foods, Russia$|^Waiting for Severny Kapital Bank to remit the proceeds/));
    expect(titleOf("severny")).toMatch(/^Remit the proceeds/);
    expect(bodyOf("severny")).toMatch(/^Kolos Foods, Russia paid/);
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "remitted", "QB-M");
    expect(file().bankSettled).toBeTruthy();
    expect(planOf("gorizont")?.tone).toMatch(asRe(/^(fix|do)$/));
    expect(titleOf("gorizont")).toBe(as("Severny Kapital Bank released the documents to another party"));
  });

  it("unpaid, released to the importer itself free of payment on the seller's word: it has the documents and clears the goods", () => {
    openFile("dp", "air");
    upTo(() => sets()[0]?.acts?.at(-1)?.kind === "presented");
    const set = sets()[0];
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "unpaid", "QB-U");
    COMMANDS.instructCollection(st, actor("ningbo"), id, set.id, "deliver", "It pays us directly", { drawee: true });
    expect(sets()[0].instruction).toMatchObject({ kind: "deliver", drawee: true, to: st.orgs.gorizont.short.en });
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "delivered", "QB-D");
    // the goods consigned to the bank go to the importer, as on payment: no collection ended, nothing left to remit
    expect(file().bankHold?.released).toMatchObject({ ref: "QB-D" });
    expect(file().bankHold?.released?.to).toBeUndefined();
    expect(docsWithBank(st, file())).toBeUndefined();
    expect(planOf("gorizont")?.title ?? "").not.toMatch(/another party|ended/);
    expect(nextActs(file(), sets()[0], st.bankSets)).toEqual([]);
    expect(file().bankSettled).toBeTruthy();
  });

  it("a draft dishonoured at maturity: the bank holds it for the seller's instruction, then protests and returns it", () => {
    openFile("da", "swb");
    upTo(() => sets()[0]?.acts?.some((x) => x.kind === "accepted") ?? false);
    const set = sets()[0], matures = Date.parse(set.acts!.find((x) => x.kind === "accepted")!.maturity!);
    now = matures + DAY;
    COMMANDS.refuseCollection(st, actor("gorizont"), id, set.id, "Cash flow");
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "dishonoured", "QB-D1");
    expect(file().bankSettled).toBeUndefined();
    expect(titleOf("severny")).toMatch(/Holding the accepted draft|instructions on the accepted draft/);
    expect(titleOf("ningbo")).toMatch(/didn't pay the draft at maturity|instructions on the accepted draft/);
    COMMANDS.instructCollection(st, actor("ningbo"), id, set.id, "protest");
    expect(titleOf("severny")).toMatch(/^Have the accepted draft protested and return it/);
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "returned", "QB-D2");
    expect(file().bankSettled).toBeTruthy();
    expect(planOf("severny")?.tone).toBe("done");
  });

  it("a bank that declined a collection, named again, is asked again", () => {
    openFile("dp", "air");
    COMMANDS.nameBank(st, actor("gorizont"), id, "severny");
    COMMANDS.answerCollection(st, actor("severny"), id, false, "QB-X", "No relationship with the remitting bank");
    COMMANDS.nameBank(st, actor("gorizont"), id, "severny");
    expect(titleOf("severny")).toMatch(/^Handle the collection/);
  });
});

// ---- the eBL's paths that go wrong: the draft sent back, an amendment, refused and unpaid documents, the bill switched
// to paper or changed while drafting, a port agent not on Sila, an unverified shipper, the seller's own bank in the chain
on("paths")("the eBL's paths that go wrong", () => {
  const ebl = () => file().docs.map((d) => st.docs[d]).find((d) => d?.ebl?.state === "active") ?? file().docs.map((d) => st.docs[d]).find((d) => !!d?.ebl);
  /** the line drafts the eBL from the file and sends it to the supplier to check */
  const draft = () => { COMMANDS.startBl(st, actor("pearl"), id, "form"); COMMANDS.saveBl(st, actor("pearl"), id, BL_FORM(file(), n++)); COMMANDS.sendBlForCheck(st, actor("pearl"), id); };
  /** named by the supplier, drafted, approved, and issued to it once the goods are on board */
  // (the deal first, as on any file: the order accepted and the seller's proforma in before the bill is drafted)
  const deal = () => { if (!orderAnswered(file())) COMMANDS.answerOrder(st, actor("ningbo"), id, true);
    const pf = file().checklist.find((i) => i.type === "PROFORMA"); if (pf && !pf.doc) submit(pf.key); };
  const issue = () => { deal(); COMMANDS.askLine(st, actor("ningbo"), id, "pearl"); draft(); COMMANDS.answerBl(st, actor("ningbo"), id, true); now = ETD + DAY; COMMANDS.issueBl(st, actor("pearl"), id, "ebl", true, "gma"); };

  it("the draft: the supplier asks for a change, the line makes it, and issues it once the goods are on board", () => {
    openFile("open", "ebl");
    // the order first, then the deal: the seller's proforma, then the line it books
    expect(titleOf("ningbo")).toMatch(/^Accept or decline .* order$|^Accept the purchase order$/);
    COMMANDS.answerOrder(st, actor("ningbo"), id, true);
    expect(titleOf("ningbo")).toMatch(/^Send (your|the) proforma invoice$/);
    submit(file().checklist.find((i) => i.type === "PROFORMA")!.key);
    expect(titleOf("ningbo")).toMatch(/^Name the line that issues the eBL( in Sila)?$/);
    COMMANDS.askLine(st, actor("ningbo"), id, "pearl");
    expect(planOf("pearl")).toMatchObject({ tone: "do", title: expect.stringMatching(asRe(/^Draft the eBL in Sila$|^Send the draft eBL to Ningbo Everbright Lighting$/)) });
    draft();
    expect(planOf("ningbo")).toMatchObject({ tone: "do", title: as("Check the draft eBL from Pearl Eurasia Line") });
    COMMANDS.answerBl(st, actor("ningbo"), id, false, "The consignee must be to order");
    expect(planOf("pearl")).toMatchObject({ tone: "fix", title: as("Ningbo Everbright Lighting asked for a change") });
    COMMANDS.saveBl(st, actor("pearl"), id, { voyage: "AR242E" });
    COMMANDS.sendBlForCheck(st, actor("pearl"), id);
    COMMANDS.answerBl(st, actor("ningbo"), id, true);
    expect(() => COMMANDS.issueBl(st, actor("pearl"), id, "ebl", true, "gma")).toThrow(expect.objectContaining({ code: "not_on_board" }));
    expect(planOf("pearl")?.tone).toBe("wait");
    now = ETD + DAY;
    expect(planOf("pearl")).toMatchObject({ tone: "do", title: expect.stringMatching(/^Issue the eBL( from its approved draft)?$/) });
  });

  it("loaded earlier than the draft planned: the line states the day on board as it issues, never a day to come", () => {
    openFile("open", "ebl");
    COMMANDS.answerOrder(st, actor("ningbo"), id, true);
    submit(file().checklist.find((i) => i.type === "PROFORMA")!.key);
    COMMANDS.askLine(st, actor("ningbo"), id, "pearl");
    draft();
    COMMANDS.answerBl(st, actor("ningbo"), id, true);
    expect(() => COMMANDS.issueBl(st, actor("pearl"), id, "ebl", true, "gma", new Date(now + 3 * DAY).toISOString())).toThrow(expect.objectContaining({ code: "not_on_board" }));
    const day = new Date(now).toISOString();
    COMMANDS.issueBl(st, actor("pearl"), id, "ebl", true, "gma", day);
    expect(ebl()?.onBoard).toBe(day);
    expect(file().etd).toBe(day);
  });

  it("an amendment asked by the holder keeps the eBL where it is until the line reissues it", () => {
    openFile("open", "ebl");
    issue();
    expect(() => COMMANDS.askAmendment(st, actor("gorizont"), id, "Port of discharge Novorossiysk")).toThrow(expect.objectContaining({ code: "not_holder" }));
    COMMANDS.askAmendment(st, actor("ningbo"), id, "Port of discharge Novorossiysk");
    expect(planOf("pearl")?.tone).toBe("do");
    expect(titleOf("pearl")).toMatch(asRe(/^Amend the (eBL|electronic bill of lading \(eBL\) as asked, and reissue it)$/));
    expect(() => COMMANDS.endorseEbl(st, actor("ningbo"), id, ebl()!.id, true)).toThrow(expect.objectContaining({ code: "amendment_open" }));
    // (the reissued bill's containers are what the file's checks read from then on: D163)
    const refs = () => file().checks.find((c) => c.key === "references");
    expect(refs()?.state).toBe("pass");
    // (its consignee and its form stay as issued: D164)
    expect(() => COMMANDS.saveBl(st, actor("pearl"), id, { toOrder: !file().bl!.toOrder })).toThrow(expect.objectContaining({ code: "title_fixed" }));
    COMMANDS.saveBl(st, actor("pearl"), id, { voyage: "AR250E", containers: [{ no: "TCLU1234560", seal: "SL0042" }] });
    COMMANDS.issueBl(st, actor("pearl"), id, "ebl", true);
    expect(ebl()?.container).toBe("TCLU1234560");
    expect(refs()?.detail.en).toMatch(/TCLU1234560/);
    expect(ebl()?.ebl?.holder).toBe("ningbo");
    COMMANDS.endorseEbl(st, actor("ningbo"), id, ebl()!.id, true);
    expect(ebl()?.ebl?.holder).toBe("gorizont");
  });

  it("an amendment ends without a new version: the line declines it with its reason, or the holder withdraws it; the bill stands as issued (Rulebook 11.3)", () => {
    openFile("open", "ebl");
    issue();
    const voyage = file().bl!.voyage;
    COMMANDS.askAmendment(st, actor("ningbo"), id, "Port of discharge Novorossiysk");
    // the line starts on it, then declines: its reason is required, and its draft change is dropped
    COMMANDS.saveBl(st, actor("pearl"), id, { voyage: "AR250E" });
    expect(() => COMMANDS.endBlAmendment(st, actor("pearl"), id, "")).toThrow(expect.objectContaining({ code: "no_reason" }));
    expect(() => COMMANDS.endBlAmendment(st, actor("gorizont"), id)).toThrow(expect.objectContaining({ code: "not_yours" }));
    COMMANDS.endBlAmendment(st, actor("pearl"), id, "Novorossiysk isn't on this service");
    expect(file().bl).toMatchObject({ state: "issued", voyage });
    expect(file().bl!.amend).toBeUndefined();
    expect(file().events.some((x) => /declined the amendment asked \(Port of discharge Novorossiysk\): Novorossiysk isn't on this service/.test(x.action.en))).toBe(true);
    // asked again, then withdrawn by the holder: the eBL passes on as before
    COMMANDS.askAmendment(st, actor("ningbo"), id, "Notify our broker");
    COMMANDS.endBlAmendment(st, actor("ningbo"), id);
    expect(file().bl).toMatchObject({ state: "issued" });
    COMMANDS.endorseEbl(st, actor("ningbo"), id, ebl()!.id, true);
    expect(ebl()?.ebl?.holder).toBe("gorizont");
  });

  it("presenting to the bank is one act: the documents and the eBL go under one signature, which accepts the eBL Rulebook (owner, 3 Nov)", () => {
    openFile("lc", "ebl");
    st.orgs.ningbo.eblRulebook = undefined;
    // up to the eBL issued to the seller; the presentation then waits for the seller's own step (as when its documents
    // were all in before the credit stood: PresentToBank), with the eBL still with it
    upTo(() => ebl()?.ebl?.holder === "ningbo");
    st.bankSets = (st.bankSets ?? []).filter((x) => x.shipment !== id);
    expect(presentationDue(st, file(), iso(now))).toBeTruthy();
    expect(eblWithPresentation(st, file(), "ningbo")).toMatchObject({ to: "severny" });
    // without the Rulebook accepted by the signature, nothing goes: neither the documents nor the eBL
    expect(() => COMMANDS.presentAsTheyAre(st, actor("ningbo"), id, true, false)).toThrow(expect.objectContaining({ code: "no_terms" }));
    expect(sets().some((x) => !!x.to)).toBe(false);
    COMMANDS.presentAsTheyAre(st, actor("ningbo"), id, true, true);
    const set = sets().find((x) => !!x.to)!;
    expect(set).toMatchObject({ to: "severny", received: expect.anything() });
    expect(ebl()?.ebl?.holder).toBe("severny");
    expect(st.orgs.ningbo.eblRulebook).toMatchObject({ version: EBL_RULEBOOK_VERSION, by: actor("ningbo").person });
  });

  it("a credit's documents refused and returned: the eBL goes back to the seller, and the goods consigned to the bank with it", () => {
    openFile("lc", "ebl");
    upTo(presented);
    const set = sets()[0];
    expect(ebl()?.ebl?.holder).toBe("severny");
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "discrepant", "QB-R1", "Invoice description differs from the credit", [], { disposal: "returning" });
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "returned", "QB-R2");
    expect(ebl()?.ebl).toMatchObject({ holder: "ningbo", state: "active" });
    expect(ebl()?.ebl?.steps.at(-1)).toMatchObject({ kind: "returned", by: "severny", to: "ningbo" });
    expect(!file().bankHold || !!file().bankHold?.released).toBe(true);
    expect(titleOf("severny")).not.toMatch(/eBL|Release the goods/);
    expect(titleOf("gorizont")).not.toMatch(/^Settle|^Surrender/);
  });

  it("a collection unpaid and returned: the eBL goes back to the seller, never on to the buyer that didn't pay", () => {
    openFile("dp", "ebl");
    upTo(() => sets()[0]?.acts?.at(-1)?.kind === "presented");
    const set = sets()[0];
    COMMANDS.refuseCollection(st, actor("gorizont"), id, set.id, "The goods arrived short");
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "unpaid", "QB-U1");
    expect(titleOf("severny")).not.toMatch(/Pass the eBL/);
    COMMANDS.instructCollection(st, actor("ningbo"), id, set.id, "return", "Return them to us");
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "returned", "QB-U2");
    expect(ebl()?.ebl).toMatchObject({ holder: "ningbo", state: "active" });
    expect(planOf("severny")?.tone).toBe("done");
  });

  it("the collecting bank holding the eBL asks for paper originals before the buyer pays: the buyer's step no longer speaks of the eBL, and the delivery order is collected against an original (R22b)", () => {
    openFile("dp", "ebl");
    upTo(() => sets()[0]?.acts?.at(-1)?.kind === "presented");
    expect(ebl()?.ebl).toMatchObject({ holder: "severny", state: "active" });
    expect(bodyOf("gorizont")).toMatch(/endorsing the eBL to you/);
    COMMANDS.eblToPaper(st, actor("severny"), id, ebl()!.id);
    COMMANDS.answerSurrender(st, actor(ebl()!.ebl!.ask!.to), id, ebl()!.id, true);
    expect(ebl()?.ebl?.state).toBe("paper");
    expect(bodyOf("gorizont")).toMatch(/releases the documents to you once it has the funds/);
    expect(bodyOf("gorizont")).not.toMatch(/eBL/);
    // the set as presented, its footer: title passes with the paper originals now, not by the eBL
    const set = sets()[0], transport = setTransport(set.docs.map((d) => st.docs[d]));
    expect(setFooter(file(), transport, set.id, "sila.example/verify").en).toMatch(/switched to paper since: title passes with the paper originals the carrier issued in its place\.$/);
    // paid and released: the delivery order is collected against an original handed in, as for any paper bill
    COMMANDS.honourCollection(st, actor("gorizont"), id, set.id);
    COMMANDS.recordBankAct(st, actor("severny"), id, set.id, "released", "QB-P1");
    now = Math.max(now, ETA + DAY);
    expect(titleOf("tpartner")).not.toMatch(/eBL/);
    // (the declaration filed first, ТК ЕАЭС ст. 104, 114: the order then collects the goods)
    Object.assign(file().declaration, { state: "approved", approvedAt: new Date(now).toISOString() });
    COMMANDS.recordFiled(st, actor("tpartner"), id, dtNo(file(), "0012347"));
    const collect = [planOf("gorizont"), planOf("tpartner")].find((p) => /^Collect the delivery order/.test(p?.title ?? ""));
    expect(collect?.body).toMatch(/hand in an original bill of lading endorsed by/);
    // the agent reads them released too: not "with the bank until the importer pays"
    expect(`${titleOf(file().agent!)} ${bodyOf(file().agent!)}`).not.toMatch(/until .* pays for the documents/);
  });

  it("paper originals asked by the holder: the line answers; once it agrees the file runs on a paper bill, and the delivery order follows an original handed in", () => {
    openFile("open", "ebl");
    issue();
    COMMANDS.endorseEbl(st, actor("ningbo"), id, ebl()!.id, true);
    COMMANDS.eblToPaper(st, actor("gorizont"), id, ebl()!.id);
    // a request the line answers: until then the eBL stays as it was, with its holder
    expect(ebl()?.ebl).toMatchObject({ state: "surrendering", holder: "gorizont", ask: { why: "paper", to: "pearl", by: "gorizont" } });
    expect(file().billKind).toBe("ebl");
    expect(titleOf("pearl")).toMatch(asRe(/^Gorizont Trade asks for paper originals$|^Issue paper originals in place of the eBL$/));
    expect(titleOf("gorizont")).toMatch(asRe(/^Waiting for Pearl Eurasia Line.*answer on paper originals$|^Waiting for Pearl Eurasia Line to issue paper originals in place of the eBL$/));
    expect(() => COMMANDS.answerSurrender(st, actor("gma"), id, ebl()!.id, true)).toThrow(expect.objectContaining({ code: "not_yours" }));
    // kept electronic: back as it was, with the line's reason
    expect(() => COMMANDS.answerSurrender(st, actor("pearl"), id, ebl()!.id, false)).toThrow(expect.objectContaining({ code: "no_reason" }));
    COMMANDS.answerSurrender(st, actor("pearl"), id, ebl()!.id, false, "The credit calls for an eBL");
    expect(ebl()?.ebl).toMatchObject({ state: "active", holder: "gorizont" });
    expect(ebl()?.ebl?.ask).toBeUndefined();
    COMMANDS.eblToPaper(st, actor("gorizont"), id, ebl()!.id);
    COMMANDS.answerSurrender(st, actor("pearl"), id, ebl()!.id, true);
    expect(ebl()?.ebl?.state).toBe("paper");
    expect(file()).toMatchObject({ billKind: "paper", originals: { how: "courier" } });
    now = ETA + DAY;
    const dlv = file().checklist.find((i) => i.type === "DO")!;
    expect(submitBlockers(st, file(), actor("gma"), dlv).map((x) => x.code)).not.toContain("ebl_not_surrendered");
    // (the line's paper set reaches the holder by courier: the agent waits until the importer records it in hand)
    expect(planOf("gma")).toMatchObject({ tone: "wait", title: expect.stringMatching(asRe(/^Waiting for an original bill of lading$|^Waiting for Gorizont Trade to receive the original bills of lading$/)) });
    COMMANDS.receiveBills(st, actor("gorizont"), id);
    expect(bodyOf("gma")).toMatch(/original bill of lading/);
  });

  it("after arrival the importer holding the eBL is asked to surrender it first, ahead of documents still to send (owner, 2 Nov)", () => {
    openFile("open", "ebl");
    issue();
    COMMANDS.endorseEbl(st, actor("ningbo"), id, ebl()!.id, true);
    // at sea: the eBL is with the importer, the surrender waits for the goods
    expect(planOf("gorizont")?.title).not.toBe("Surrender the eBL for the delivery order");
    now = ETA + DAY;
    // a document still with the importer to send on doesn't hide the surrender
    FORM.addDocument(st, actor("ningbo"), id, "PL", { name: "pl2.pdf", size: 10 }, { number: "PL-2" });
    expect(planOf("gorizont")).toMatchObject({ tone: "do", primary: { kind: "surrender" } });
    expect(titleOf("gorizont")).toMatch(asRe(/^Surrender the eBL (to Nevsky Shipping Agency )?for the delivery order$/));
    expect(planOf("gorizont")?.primary?.label).toMatch(asRe(/^Surrender (to Nevsky Shipping Agency|the eBL)$/));
  });

  it("a port agent not on Sila: the surrender goes to the line, which accepts it, and the agent issues the delivery order from its link", () => {
    st.orgs.gma = { ...st.orgs.gma, member: false };
    openFile("open", "ebl");
    issue();
    COMMANDS.endorseEbl(st, actor("ningbo"), id, ebl()!.id, true);
    now = ETA + DAY;
    expect(planOf("gma")?.tone).toBe("wait");
    expect(titleOf("gma")).toMatch(asRe(/^Waiting for the eBL's surrender$|^Waiting for Gorizont Trade to surrender the eBL$/));
    expect(planOf("gorizont")).toMatchObject({ tone: "do", title: expect.stringMatching(asRe(/^Surrender the eBL (to Pearl Eurasia Line )?for the delivery order$/)), primary: { kind: "surrender", label: as("Surrender to Pearl Eurasia Line") } });
    COMMANDS.surrenderEbl(st, actor("gorizont"), id, ebl()!.id);
    expect(ebl()?.ebl?.ask).toMatchObject({ why: "delivery", to: "pearl" });
    expect(planOf("pearl")).toMatchObject({ tone: "do", title: "Accept the eBL's surrender" });
    COMMANDS.answerSurrender(st, actor("pearl"), id, ebl()!.id, true);
    expect(ebl()?.ebl).toMatchObject({ state: "surrendered", holder: "pearl" });
    expect(titleOf("gma")).toMatch(asRe(/^Issue the delivery order( for Gorizont Trade)?$/));
  });

  it("the line that issues the delivery order itself messages the eBL's holder it waits on, not its shipper (M57, manual run 4)", () => {
    openFile("open", "ebl");
    COMMANDS.askLine(st, actor("ningbo"), id, "pearl"); draft(); COMMANDS.answerBl(st, actor("ningbo"), id, true); now = ETD + DAY;
    COMMANDS.issueBl(st, actor("pearl"), id, "ebl", true);
    COMMANDS.endorseEbl(st, actor("ningbo"), id, ebl()!.id, true);
    now = ETA + DAY;
    expect(planOf("pearl")).toMatchObject({ tone: "wait", primary: { kind: "message", org: "gorizont" } });
    expect(titleOf("pearl")).toMatch(asRe(/^Waiting for the eBL's surrender to you$|^Waiting for Gorizont Trade to surrender the eBL$/));
  });

  it("the port agent on Sila takes the surrender, accepts it, and issues the delivery order after it, not before", () => {
    openFile("open", "ebl");
    issue();
    COMMANDS.endorseEbl(st, actor("ningbo"), id, ebl()!.id, true);
    now = ETA + DAY;
    // (the agent doesn't see the eBL until it is surrendered to it: its own view names the holder)
    expect(planOf("gma")?.tone).toBe("wait");
    expect(titleOf("gma")).toMatch(asRe(/^Waiting for the eBL's surrender to you$|^Waiting for Gorizont Trade to surrender the eBL$/));
    expect(bodyOf("gma")).toMatch(asRe(/^Gorizont Trade holds it now|^Next for you: accept the eBL's surrender$/));
    // (its message goes to the holder it waits on, not the shipper the eBL was issued to; manual run 4, M57)
    expect(planOf("gma")).toMatchObject({ primary: { kind: "message", org: "gorizont" } });
    const dlv = file().checklist.find((i) => i.type === "DO")!;
    expect(submitBlockers(st, viewFor(st, "gma").shipments.find((x) => x.id === id)!, actor("gma"), dlv).map((x) => x.code)).toContain("ebl_not_surrendered");
    COMMANDS.surrenderEbl(st, actor("gorizont"), id, ebl()!.id);
    // the agent accepts it first (once its charges are settled), and only then issues the delivery order
    expect(planOf("gma")).toMatchObject({ tone: "do", title: "Accept the eBL's surrender" });
    expect(titleOf("gorizont")).toMatch(/^Waiting for .* to accept the eBL's surrender$/);
    expect(submitBlockers(st, viewFor(st, "gma").shipments.find((x) => x.id === id)!, actor("gma"), dlv).map((x) => x.code)).toContain("ebl_not_surrendered");
    COMMANDS.answerSurrender(st, actor("gma"), id, ebl()!.id, true);
    expect(ebl()?.ebl).toMatchObject({ state: "surrendered", holder: "gma" });
    expect(planOf("gma")).toMatchObject({ tone: "do", title: expect.stringMatching(asRe(/^Issue the delivery order( for Gorizont Trade)?$/)) });
  });

  it("a surrender the agent refuses (its charges unpaid) comes back to the holder with the reason, and nothing passes on meanwhile", () => {
    openFile("open", "ebl");
    issue();
    COMMANDS.endorseEbl(st, actor("ningbo"), id, ebl()!.id, true);
    now = ETA + DAY;
    COMMANDS.surrenderEbl(st, actor("gorizont"), id, ebl()!.id);
    // frozen while it is asked: not passed on, surrendered again or switched
    expect(() => COMMANDS.surrenderEbl(st, actor("gorizont"), id, ebl()!.id)).toThrow(expect.objectContaining({ code: "ebl_not_active" }));
    expect(() => COMMANDS.eblToPaper(st, actor("gorizont"), id, ebl()!.id)).toThrow(expect.objectContaining({ code: "ebl_not_active" }));
    COMMANDS.answerSurrender(st, actor("gma"), id, ebl()!.id, false, "Freight and port charges unpaid");
    expect(ebl()?.ebl).toMatchObject({ state: "active", holder: "gorizont" });
    expect(ebl()?.ebl?.steps.at(-1)).toMatchObject({ kind: "surrendered", by: "gma", to: "gorizont", code: "SREJ", note: "Freight and port charges unpaid" });
    expect(planOf("gorizont")?.primary?.kind).toBe("surrender");
  });

  it("a straight eBL passes to the consignee it names: transferred, not endorsed", () => {
    openFile("open", "ebl");
    COMMANDS.askLine(st, actor("ningbo"), id, "pearl");
    COMMANDS.startBl(st, actor("pearl"), id, "form");
    COMMANDS.saveBl(st, actor("pearl"), id, { ...BL_FORM(file(), n++), consignee: "gorizont", toOrder: false });
    COMMANDS.sendBlForCheck(st, actor("pearl"), id);
    COMMANDS.answerBl(st, actor("ningbo"), id, true);
    now = ETD + DAY;
    COMMANDS.issueBl(st, actor("pearl"), id, "ebl", true, "gma");
    expect(ebl()?.ebl?.form).toBe("straight");
    // (its step says so too, whatever the payment, once its documents are in: D158)
    // (each still asked as it comes: an invoice giving the packages and weights takes the packing list off)
    for (const i of file().checklist.filter((x) => x.owner === "ningbo" && !x.doc)) if (file().checklist.some((x) => x.key === i.key && !x.doc)) submit(i.key);
    expect(titleOf("ningbo")).toMatch(asRe(/^Pass the eBL on$|^Hand over the eBL to Gorizont Trade$/));
    // (said once: by the body under "Pass the eBL on", or by the title that names the consignee itself)
    expect(`${titleOf("ningbo")} ${bodyOf("ningbo")}`).toMatch(asRe(/Transfer the eBL to Gorizont Trade\.$|^Hand over the eBL to Gorizont Trade/));
    expect(`${titleOf("ningbo")} ${bodyOf("ningbo")}`).not.toMatch(/ndorse/);
    // (the shipper holding it can't take the goods with it: only the consignee it names surrenders it: D159)
    expect(() => COMMANDS.surrenderEbl(st, actor("ningbo"), id, ebl()!.id)).toThrow(expect.objectContaining({ code: "not_entitled" }));
    COMMANDS.endorseEbl(st, actor("ningbo"), id, ebl()!.id, true);
    expect(ebl()?.ebl?.holder).toBe("gorizont");
    const said = st.notices.filter((x) => x.href.includes(id) || x.title.en.includes(id)).map((x) => x.title.en);
    // (told as passed to it, never as endorsed: "eBL transferred", or as the act table says it, "handed over the eBL")
    expect(said.some((x) => /^eBL transferred|handed over the eBL to/.test(x))).toBe(true);
    expect(said.some((x) => /^eBL endorsed|endorsed the eBL/.test(x))).toBe(false);
  });

  it("the bill changed while the eBL is drafted: the draft is dropped, and the line uploads the paper bill instead", () => {
    openFile("open", "ebl");
    COMMANDS.askLine(st, actor("ningbo"), id, "pearl");
    COMMANDS.startBl(st, actor("pearl"), id, "form");
    // (the supplier took the order on as it acted: the transport document is the order's, so it accepts the change first)
    COMMANDS.correctDetails(st, actor("gorizont"), id, { billKind: "paper" });
    expect(file().bl).toBeDefined();
    COMMANDS.answerOrderChange(st, actor("ningbo"), id, true);
    expect(file().bl).toBeUndefined();
    // (the paper bill is issued once the goods are loaded: uploaded then, or, on the engine's lead, waited for until then)
    expect(planOf("pearl")?.primary?.kind === "submit" || /issue the bill of lading\.?$/.test(bodyOf("pearl"))).toBe(true);
    COMMANDS.correctDetails(st, actor("gorizont"), id, { billKind: "ebl" });
    COMMANDS.answerOrderChange(st, actor("ningbo"), id, true);
    expect(titleOf("pearl")).toMatch(asRe(/^Draft the eBL in Sila$|^Send the draft eBL to Ningbo Everbright Lighting$/));
  });

  it("a supplier Sila hasn't verified: the line drafts meanwhile, the verification holds only the issue (run L10, D461)", () => {
    // (the line read "Waiting for … verification" before any draft, while its desk offered the draft: SF-26-01247)
    st.orgs.ningbo = { ...st.orgs.ningbo, verified: "unverified" } as typeof st.orgs.ningbo;
    openFile("open", "ebl");
    COMMANDS.askLine(st, actor("ningbo"), id, "pearl");
    expect(planOf("pearl")?.tone).toBe("do");
    expect(titleOf("pearl")).toMatch(asRe(/^Draft the eBL in Sila$|^Send the draft eBL to Ningbo Everbright Lighting$/));
  });

  it("a supplier Sila hasn't verified: the line is told it waits for that, not to issue", () => {
    st.orgs.ningbo = { ...st.orgs.ningbo, verified: "unverified" } as typeof st.orgs.ningbo;
    openFile("open", "ebl");
    COMMANDS.askLine(st, actor("ningbo"), id, "pearl");
    draft();
    COMMANDS.answerBl(st, actor("ningbo"), id, true);
    now = ETD + DAY;
    expect(() => COMMANDS.issueBl(st, actor("pearl"), id, "ebl", true, "gma")).toThrow(expect.objectContaining({ code: "not_verified" }));
    expect(planOf("pearl")?.tone).toBe("wait");
    expect(titleOf("pearl")).toMatch(asRe(/^Waiting for Ningbo Everbright Lighting('s verification| to be verified) on Sila$/));
  });

  it("a straight eBL is issued to its shipper too: a supplier Sila hasn't verified holds none (R22e)", () => {
    // (6 Nov, SF-26-01152: made out straight to the importer, it was issued to the unverified supplier, whose page
    // offered to transfer it, while the issue rule had checked the consignee)
    st.orgs.ningbo = { ...st.orgs.ningbo, verified: "unverified" } as typeof st.orgs.ningbo;
    openFile("open", "ebl");
    COMMANDS.askLine(st, actor("ningbo"), id, "pearl");
    COMMANDS.startBl(st, actor("pearl"), id, "form");
    COMMANDS.saveBl(st, actor("pearl"), id, { ...BL_FORM(file(), n++), toOrder: false });
    COMMANDS.sendBlForCheck(st, actor("pearl"), id);
    COMMANDS.answerBl(st, actor("ningbo"), id, true);
    expect(file().bl?.toOrder).toBe(false);
    now = ETD + DAY;
    expect(() => COMMANDS.issueBl(st, actor("pearl"), id, "ebl", true, "gma")).toThrow(expect.objectContaining({ code: "not_verified" }));
    expect(planOf("pearl")?.tone).toBe("wait");
    expect(titleOf("pearl")).toMatch(asRe(/^Waiting for Ningbo Everbright Lighting('s verification| to be verified) on Sila$/));
    // verified, it is issued to the supplier, which hands it to the importer it names
    st.orgs.ningbo = { ...st.orgs.ningbo, verified: "verified" } as typeof st.orgs.ningbo;
    COMMANDS.issueBl(st, actor("pearl"), id, "ebl", true, "gma");
    const e = st.docs[file().bl!.doc!].ebl!;
    expect([e.form, e.holder]).toEqual(["straight", "ningbo"]);
  });

  it("the seller's own bank in the chain: title passes through it, and the credit's bank examines once the eBL reaches it", () => {
    st.orgs.sino = { ...st.orgs.severny, id: "sino", name: { en: "Sino Trade Bank" }, short: { en: "Sino Bank" }, country: "CN", email: "tf@sino.example", member: true };
    st.people["p-sino"] = { ...Object.values(st.people).find((p) => p.org === "severny")!, id: "p-sino", org: "sino", email: "tf@sino.example" };
    openFile("lc", "ebl");
    COMMANDS.nameSellerBank(st, actor("ningbo"), id, "sino");
    upTo(() => ebl()?.ebl?.holder === "sino");
    const set = sets()[0];
    expect(set.received).toBeFalsy();
    expect(titleOf("ningbo")).toMatch(asRe(/^Sino Bank passes the eBL to Severny Kapital Bank$|^Waiting for Sino Bank to pass the eBL on to Severny Kapital Bank$/));
    expect(planOf("severny")).toMatchObject({ tone: "wait", title: expect.stringMatching(asRe(/^Waiting for the eBL from Sino Bank$|^Waiting for Sino Bank to pass the eBL on to you$/)) });
    expect(planOf("sino")).toMatchObject({ tone: "do", title: expect.stringMatching(asRe(/^Pass the eBL on( to Severny Kapital Bank)?$/)) });
    COMMANDS.transferEbl(st, actor("sino"), id, ebl()!.id, "severny", "SB-1", "", true);
    expect(sets()[0].received).toBeTruthy();
    expect(planOf("severny")?.tone).toBe("do");
    expect(titleOf("severny")).toMatch(/^Examine the documents( presented)?$/);
  });

  it("certificates an agency takes on paper: in a collection they go to the bank by courier beside the eBL", () => {
    openFile("dp", "eblfob");
    upTo(() => ebl()?.ebl?.holder === "severny");
    expect(sets()[0].received).toBeFalsy();
    // (to send, or sent already and on their way to the bank: on the engine's lead the seller sends them as soon as it may)
    expect([as("Send Severny Kapital Bank the original certificates"), as("Waiting for Severny Kapital Bank to receive the originals")]).toContain(titleOf("ningbo"));
    upTo(() => !!sets()[0]?.received);
    expect(sets()[0].docs.map((d) => st.docs[d].type)).toEqual(expect.arrayContaining(["PHYTO"]));
  });
  it("…and under a credit that doesn't call for them, they go to the importer by courier", () => {
    openFile("lc", "eblfob");
    upTo(() => !!file().originalsSent);
    expect(originalsOwed(st, file())).toMatchObject({ how: "courier", to: "gorizont", certs: ["PHYTO"] });
  });
});
