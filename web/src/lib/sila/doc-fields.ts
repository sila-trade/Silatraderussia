import type { Bi } from "../i18n";
import type { Entered } from "./actions";
import { financedBy } from "./bank";
import { COUNTRY, DOC_GROUPS, GCC, incotermOf, issuesOriginals, POSTS } from "./catalog";
import { amendmentWaiting, asksBank } from "./engine";
import { ENTRY_UI, originIssuerLabel } from "./entry-ui";
import { formSeller, namesProducerWords, payBankLabels, presentationDaysWords } from "./entry-words";
import { afterImportField } from "./goods-words";
import { BILL_UI } from "./bill-ui";
import { BORDER_OF_ENTRY, craftField, orderIssuerField, SEA_BILL_FIELDS } from "./mode-words";
import type { DocType, Mode, Payment, Shipment, State } from "./types";

// What each document states, one table (docs/build/FACTS-PLAN.md step 7, the owner, 18 November: "ensure that the
// system around it works identically"). Each type's rows: the field, how the form asks it, when it shows, when signing
// needs it and what its sender is told then, and how the reader reads it. The form draws these rows (entry.tsx), signing
// marks and refuses by them (entry-rules.ts entryMissing, entryProblem), the reader reads exactly them
// (server/src/reader/fields.ts scalarsOf) and lays only them over the form (form-reading.ts): a field is in all of them
// or in none. Before, six lists kept by hand held it, and a bill of exchange's amount was read nowhere and asked
// nowhere (D873), an inspection report's day of inspection the same (D874).

const G = DOC_GROUPS as Record<string, DocType[]>;
export const COMMERCIAL = G.commercial, PACKING = G.packing, SEA = G.sea, AIR = G.air, ROAD = G.road, CERTIFICATE = G.certificate,
  PAPER = G.paper, COVERS_GOODS = G.coversGoods, CHARGES = G.charges;
export const TRANSPORT = [...SEA, ...AIR, ...ROAD];
const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/** What a row's rules read: the document's type, what is on its form, and, where the form is open, its file. */
export type FieldCtx = { type: DocType; value: Entered; payment?: Payment;
  /** the company filling the form in is the seller (its own bank, "your account") */ seller?: boolean;
  s?: Shipment; st?: Pick<State, "orgs" | "docs">; by?: string };

/** How the form asks a field: the closed list entry.tsx draws (a new widget is a new case there, the compiler holds it). */
export type Widget = "text" | "number" | "date" | "currency" | "incoterm" | "check" | "choice" | "country" | "port" | "post" | "consignee"
  | "producer" | "body" | "list" | "calls";

export type Row = {
  /** the field on the form (`ter.number`, `covers.models` for a part of one) */
  key: string;
  widget: Widget;
  label: (c: FieldCtx) => Bi;
  /** the reader reads it, as this field of its own (server/src/reader/fields.ts F); none: its sender types or picks it */
  read?: string;
  /** where the sender confirms it if not on this form: in the sending step (the expected arrival and the originals
   * issued, sailing.tsx), or on the company's papers page (a bank's BIC, paper-upload.tsx) */
  confirmed?: "sending" | "papers";
  /** read and kept beside the goods lines, which are the document's own figures (a weight certificate's totals) */
  kept?: true;
  /** shown on the form only so (the file's payment, the goods, another field): the reader reads it whatever */
  show?: (c: FieldCtx) => boolean;
  /** signing needs it, while it is empty, saying this (entryMissing marks it, entryProblem refuses with it) */
  need?: (c: FieldCtx) => Bi | undefined;
  /** empty for `need`: nothing typed (a consignee "someone else" is the empty name, a choice) */
  empty?: (v: unknown) => boolean;
  /** what the blank form holds */
  start?: (c: FieldCtx) => unknown;
  ltr?: true; wide?: true; placeholder?: string;
  /** said under it: a tick's own note, or what a list is good to hold while it is empty */
  hint?: Bi;
  /** its element's id where it isn't `e-<key>` (`c-<part>` for what it covers, `e-ter` for the report it rests on) */
  id?: string;
  /** a choice that says something of its own while nothing is picked ("Not stated"); `none`: one is always picked */
  unpicked?: Bi | "none";
  /** a place of the voyage that ends in Kuwait (its port, airport or border post) */
  home?: true;
  /** where on the form: its grid of fields (the default), what it covers, or after the goods lines */
  place?: "grid" | "calls" | "covers" | "after";
  /** a choice's options, and how the field holds them where it isn't the option itself (a yes or no) */
  options?: (c: FieldCtx) => { value: string; label: Bi }[];
  get?: (e: Entered) => string;
  put?: (v: string, e: Entered) => Partial<Entered>;
};

const text = (key: string, label: (c: FieldCtx) => Bi, more: Partial<Row> = {}): Row => ({ key, widget: "text", label, read: key, ...more });
const num = (key: string, label: (c: FieldCtx) => Bi, more: Partial<Row> = {}): Row => ({ key, widget: "number", label, read: key, ...more });
const day = (key: string, label: (c: FieldCtx) => Bi, more: Partial<Row> = {}): Row => ({ key, widget: "date", label, read: key, ...more });
const ui = (x: Bi) => () => x;
const carried = (c: FieldCtx): Mode => c.s?.mode ?? (SEA.includes(c.type) ? "sea" : AIR.includes(c.type) ? "air" : "land");

/** What a document whose form asks the amount it states, and its currency, is told while either is missing: a credit's
 * (MT700 field 32B), the freight's, a bank's request's (what it asks), a bill of exchange's (a sum certain in money:
 * Geneva Uniform Law on Bills of Exchange, Art. 1(2)), which a collection's amount is taken from (manual run E6, F12). */
export const STATES_AMOUNT: Partial<Record<DocType, Bi>> = {
  LC: b("Enter the credit's currency and amount.", "أدخلوا عملة الاعتماد ومبلغه.", "Введите валюту и сумму аккредитива."),
  FREIGHT: b("Enter the freight's currency and amount.", "أدخلوا عملة أجور الشحن ومبلغها.", "Введите валюту и сумму фрахта."),
  BANKADV: b("Enter the amount the request asks, and its currency.", "أدخلوا المبلغ المطلوب في الطلب وعملته.", "Введите запрашиваемую сумму и ее валюту."),
  BOE: b("Enter the bill of exchange's currency and amount.", "أدخلوا عملة الكمبيالة ومبلغها.", "Введите валюту и сумму переводного векселя."),
};
const ofInvoice = (t: DocType) => COMMERCIAL.includes(t) || t === "EXPORTDECL";
/** the seller's bank where money moves on the document (engine.ts asksBank): what its sender is told while it is missing */
const bankNeed = (c: FieldCtx): Bi | undefined => !asksBank(c.type, c.payment) ? undefined : c.type === "INV"
  ? c.seller ? b("Enter your bank, its SWIFT code and your account, as your invoice states them.", "أدخلوا بنككم ورمز السويفت وحسابكم كما تذكرها فاتورتكم.", "Укажите ваш банк, его код SWIFT и ваш счет так, как они указаны в вашем инвойсе.")
    : b("Enter the seller's bank, its SWIFT code and the account, as the invoice states them.", "أدخلوا بنك البائع ورمز السويفت والحساب كما تذكرها الفاتورة.", "Укажите банк продавца, его код SWIFT и счет так, как они указаны в инвойсе.")
  : c.seller ? b("Enter your bank, its SWIFT code and your account, as your proforma states them.", "أدخلوا بنككم ورمز السويفت وحسابكم كما تذكرها فاتورتكم المبدئية.", "Укажите ваш банк, его код SWIFT и ваш счет так, как они указаны в вашем проформе-инвойсе.")
    : b("Enter the seller's bank, its SWIFT code and the account, as the proforma states them.", "أدخلوا بنك البائع ورمز السويفت والحساب كما تذكرها الفاتورة المبدئية.", "Укажите банк продавца, его код SWIFT и счет так, как они указаны в проформе-инвойсе.");
const currencyRow = (need?: (c: FieldCtx) => Bi | undefined): Row => ({ key: "currency", widget: "currency", label: ui(ENTRY_UI.currency), read: "currency", start: () => "", ...(need ? { need } : {}) });
const amountNeed = (c: FieldCtx) => STATES_AMOUNT[c.type];
const positive = (v: unknown) => !(Number(v) > 0);

/** The element a row's field is drawn in. */
export const fieldId = (r: Row) => r.id ?? (r.key === "ter.number" ? "e-ter" : r.key === "ter.tested" ? "e-ter-tested" : r.key.startsWith("covers.") ? `c-${r.key.slice(7)}` : `e-${r.key}`);
/** A text a part of a field holds (`ter.number`): read and written through its parent. */
export function valueAt(e: Entered, key: string): unknown {
  return key.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], e);
}
const blankish = (v: unknown) => v === undefined || v === null || (typeof v === "string" && !v.trim()) || (Array.isArray(v) && !v.length);

/** Each row a type's form has, in the order the form lays them out. */
export function docFields(type: DocType): Row[] {
  const rows: Row[] = [];
  const add = (...r: Row[]) => rows.push(...r);
  const inv = ofInvoice(type);
  add(text("number", ui(ENTRY_UI.numberOnTheDocument), { ltr: true, need: () => b("Enter the number on the document.", "أدخلوا الرقم الوارد في المستند.", "Укажите номер документа."), start: () => "" }));
  add(day("date", ui(ENTRY_UI.dateOnTheDocument)));
  if (COMMERCIAL.includes(type)) add(currencyRow(() => b("Pick the currency the document is in.", "اختاروا عملة المستند.", "Выберите валюту документа.")),
    { key: "incoterm", widget: "incoterm", label: ui(ENTRY_UI.incotermAndPlace), read: "incoterm", start: () => "" });
  // the total the document prints, which its lines are checked against (engine.ts "Invoice adds up"): shown for its sender
  // to confirm, never kept unseen (manual run 29)
  if (inv) add(num("total", ui(ENTRY_UI.totalAsTheDocumentStates)));
  if (type === "DO") add(day("freeUntil", ui(ENTRY_UI.lastDayOfFreeTime), { start: () => "" }),
    // (uploaded by the importer's side as received, it names who issued it, the agent or the cargo terminal)
    text("issuingBody", (c) => orderIssuerField(carried(c)), { wide: true, start: () => "", show: (c) => c.st?.orgs[c.by ?? ""]?.kind !== "carrier" }));
  if (type === "EXPORTDECL") add(currencyRow(() => b("Pick the currency the document is in.", "اختاروا عملة المستند.", "Выберите валюту документа.")));
  // the marks printed on the packages: the declaration's "marks and numbers"
  if (PACKING.includes(type) && type !== "WEIGHT") add(text("marks", ui(ENTRY_UI.shippingMarksAsPrintedOn), { ltr: true, wide: true, placeholder: "AL-SANABEL / KUWAIT / 1-900", start: () => "" }));
  if (type === "WEIGHT") add(num("packages", ui(ENTRY_UI.packages), { kept: true }), num("grossKg", ui(ENTRY_UI.grossWeightKg), { kept: true }), num("netKg", ui(ENTRY_UI.netWeightKg), { kept: true }));
  if (type === "INV") add(
    text("creditRef", ui(ENTRY_UI.letterOfCreditNumberAs), { ltr: true, show: (c) => c.s?.payment === "lc" }),
    // (under a credit the invoice is made out to the applicant: UCP 600 Art. 18(a)(ii))
    text("buyerName", ui(ENTRY_UI.madeOutToAsThe), { show: (c) => c.s?.payment === "lc" }),
    // (shipped in parts, each on a file of its own: this file's part is what its packing list lists)
    { key: "partial", widget: "check", label: ui(ENTRY_UI.partialShipment), hint: ENTRY_UI.tickIfThisInvoiceCovers, wide: true },
    // (a D-term price: what it includes after import, where the invoice shows it apart; value.ts afterImport)
    { key: "afterImport", widget: "number", label: () => afterImportField, wide: true, show: (c) => /^D/.test(incotermOf(c.value.incoterm || c.s?.incoterm).rule) },
    // (medical, health and cosmetic products: the Ministry of Health releases them on an invoice naming their maker)
    text("producerName", ui(ENTRY_UI.makerAsTheInvoiceNames), { show: (c) => !!c.s?.checklist.some((i) => i.rule === "G-RELREQ") }));
  if (type === "INV" || type === "PROFORMA") add(
    text("payBank", (c) => payBankLabels(c.s, c.by).bank, { wide: true, show: (c) => asksBank(c.type, c.payment ?? c.s?.payment), need: bankNeed }),
    text("payBic", ui(ENTRY_UI.swiftCodeBic), { ltr: true, placeholder: "HDFCINBBDEL", show: (c) => asksBank(c.type, c.payment ?? c.s?.payment), need: bankNeed }),
    text("payAccount", (c) => payBankLabels(c.s, c.by).account, { ltr: true, show: (c) => asksBank(c.type, c.payment ?? c.s?.payment), need: bankNeed }));
  if (TRANSPORT.includes(type)) {
    add(text("issuingBody", (c) => AIR.includes(c.type) ? ENTRY_UI.issuedByTheAirlineOr : ENTRY_UI.issuedByTheCarrierOr, { wide: true }));
    if (SEA.includes(type)) add(text("vessel", ui(SEA_BILL_FIELDS.vessel), { ltr: true, start: () => "" }), text("voyage", ui(SEA_BILL_FIELDS.voyage), { ltr: true, start: () => "" }));
    // (bulk on a chartered vessel: the bill is subject to the charter party, of which date, UCP 600 Art. 22 a)
    if (type === "BL") add(day("charterParty", ui(ENTRY_UI.charterPartyDatedAsThe), { show: (c) => !!c.s?.bulk }));
    if (AIR.includes(type)) add(text("flight", () => craftField("air"), { ltr: true, start: () => "" }));
    if (ROAD.includes(type)) add(text("plate", ui(ENTRY_UI.truckPlate), { ltr: true, start: () => "" }));
    add({ key: "pol", widget: "port", label: ui(ENTRY_UI.loadedAt), read: "pol", start: () => "" },
      // (where the goods come in: the ports by sea, the airport by air, the border posts by land; by air Kuwait's one airport)
      { key: "pod", widget: "post", label: (c) => carried(c) === "land" ? BORDER_OF_ENTRY : carried(c) === "air" ? ENTRY_UI.arrivesAt : ENTRY_UI.dischargedAt, read: "pod",
        start: () => { const air = AIR.includes(type) ? Object.values(POSTS).filter((p) => p.mode === "air") : []; return air.length === 1 ? air[0].name.en : ""; } });
    if (SEA.includes(type)) add(text("container", ui(ENTRY_UI.containerNumbersAsOnThe), { ltr: true, wide: true, placeholder: "MSKU1234565, MSKU7654321", start: () => "" }));
    add(num("packages", ui(ENTRY_UI.packages)), num("grossKg", ui(ENTRY_UI.grossWeightKg)),
      { key: "consignee", widget: "consignee", label: ui(ENTRY_UI.consigneeNamedOnIt), read: "consigneeName", wide: true, empty: (v) => v === undefined,
        need: () => b("Pick the consignee the document names.", "اختاروا المرسل إليه المذكور في المستند.", "Выберите грузополучателя, указанного в документе.") },
      // (the expected arrival, from the carrier's schedule, is confirmed in the sending step: sailing.tsx)
      { key: "eta", widget: "date", label: ui(BILL_UI.expectedArrival), read: "eta", confirmed: "sending" });
    // (a paper bill states how many originals were issued, UCP 600 Art. 20(a)(iv): confirmed in the sending step)
    if (issuesOriginals(type)) add({ key: "originals", widget: "number", label: ui(BILL_UI.originalsIssued), read: "originals", confirmed: "sending" });
  }
  if (type === "ENTRYDECL") add(
    { key: "issuedIn", widget: "choice", label: ui(ENTRY_UI.countryOfTheFirstPoint), read: "issuedIn", start: () => "",
      options: () => GCC.filter((c) => c !== "KW").map((c) => ({ value: c, label: COUNTRY[c] })) },
    // (its customs office is the body it was filed with, never the authority heading the page: read as customsOffice)
    text("issuingBody", ui(ENTRY_UI.customsOffice), { read: "customsOffice", start: () => "" }),
    text("entitlement", ui(ENTRY_UI.entitlementNumberFromTheBarcode), { ltr: true }),
    // (paid there, or carried on in transit under seal and paid in Kuwait: the sender picks, nothing preset)
    { key: "dutyPaid", widget: "choice", label: ui(ENTRY_UI.dutyThere), empty: (v) => v === undefined,
      options: () => [{ value: "paid", label: ENTRY_UI.theDutyWasPaidThere }, { value: "transit", label: ENTRY_UI.inTransitThere }],
      get: (e) => (e.dutyPaid === undefined ? "" : e.dutyPaid ? "paid" : "transit"), put: (v) => ({ dutyPaid: v === "" ? undefined : v === "paid" }),
      need: () => b("Say whether the duty was paid there or the goods passed in transit.", "حدّدوا هل سُدّدت الرسوم هناك أم مرّت البضاعة عبوراً.", "Укажите, была ли там уплачена пошлина или товары следовали транзитом.") });
  if (type === "COO") add(
    { key: "form", widget: "choice", label: ui(ENTRY_UI.form), unpicked: "none", get: (e) => e.form ?? "general", put: (v) => ({ form: v as Entered["form"] }),
      options: () => [{ value: "general", label: ENTRY_UI.generalCertificateOfOrigin }, { value: "gcc", label: ENTRY_UI.gccCertificateOfOrigin }, { value: "arab", label: ENTRY_UI.arabGaftaCertificateOfOrigin }] },
    { key: "issuedIn", widget: "country", label: ui(ENTRY_UI.issuedIn), read: "issuedIn", start: () => "" },
    text("issuingBody", (c) => originIssuerLabel(c.value.form), { start: () => "" }),
    // (the producer the certificate names: the supplier sending it where it made the goods, else its name as printed)
    { key: "producer", widget: "producer", label: (c) => namesProducerWords(c.st?.orgs[formSeller(c.s!, c.by)]?.name), wide: true, show: (c) => !!c.s },
    text("producerName", ui(ENTRY_UI.producerAsTheCertificateNames), { wide: true, show: (c) => !!c.s && c.value.producer !== formSeller(c.s, c.by) }),
    { key: "legalised", widget: "check", label: ui(ENTRY_UI.stampedAndLegalised), read: "legalised" });
  if (CERTIFICATE.includes(type)) add(type === "KTIR"
    ? { key: "body", widget: "body", label: ui(ENTRY_UI.inspectionBody), read: "issuingBody", start: () => "", put: (v) => ({ body: v, issuingBody: v }), need: () => b("Name the inspection body.", "اذكروا جهة الفحص.", "Укажите инспекционный орган.") }
    : text("issuingBody", ui(type === "DOCONF" ? ENTRY_UI.signedByTheManufacturer : ENTRY_UI.issuedBy), { start: () => "" }),
    ...(type !== "DOCONF" ? [day("validUntil", ui(ENTRY_UI.validUntil), { start: () => "" })] : []));
  if (type === "DOCONF") add(
    { key: "basis", widget: "choice", label: ui(ENTRY_UI.whatItRestsOn), put: (v) => ({ basis: (v || undefined) as Entered["basis"] }),
      options: () => [{ value: "ce", label: ENTRY_UI.ceMarkingTheEuDeclaration }, { value: "lab", label: ENTRY_UI.testReportsFromAnIso }, { value: "mra", label: ENTRY_UI.certificateFromAnIsoIec }],
      need: () => b("Pick what the declaration rests on.", "اختاروا ما يستند إليه الإعلان.", "Выберите, на чем основана декларация.") },
    { key: "body", widget: "text", label: (c) => c.value.basis === "lab" ? ENTRY_UI.laboratory : ENTRY_UI.certificationBody, start: () => "",
      show: (c) => !!c.value.basis && c.value.basis !== "ce",
      need: (c) => !c.value.basis || c.value.basis === "ce" ? undefined : c.value.basis === "lab" ? b("Name the laboratory that tested the equipment.", "اذكروا المختبر الذي فحص الجهاز.", "Укажите лабораторию, испытавшую оборудование.") : b("Name the certification body.", "اذكروا جهة الاعتماد.", "Укажите орган по сертификации.") },
    { key: "ter.number", widget: "text", ltr: true, label: (c) => c.value.basis === "mra" ? ENTRY_UI.certificateNumber : c.value.basis === "lab" ? ENTRY_UI.testReportNumber : ENTRY_UI.testReportNumberIfIt,
      show: (c) => !!c.value.basis,
      need: (c) => !c.value.basis || c.value.basis === "ce" ? undefined : c.value.basis === "lab" ? b("Enter the test report's number.", "أدخلوا رقم تقرير الفحص.", "Укажите номер протокола испытаний.") : b("Enter the certificate's number.", "أدخلوا رقم الشهادة.", "Укажите номер сертификата.") },
    { key: "ter.tested", widget: "date", label: (c) => c.value.basis === "mra" ? ENTRY_UI.issuedOn : ENTRY_UI.reportDate, show: (c) => !!c.value.ter?.number?.trim(),
      need: (c) => !c.value.ter?.number?.trim() ? undefined : c.value.basis === "mra" ? b("Enter the date the certificate was issued.", "أدخلوا تاريخ إصدار الشهادة.", "Укажите дату выдачи сертификата.") : b("Enter the date of the test report.", "أدخلوا تاريخ تقرير الفحص.", "Укажите дату протокола испытаний.") });
  if (type === "GTEC") add(text("verifyRef", ui(ENTRY_UI.gctsNumberUnderItsQr), { ltr: true, start: () => "" }));
  if (type === "HEALTH") add(text("verifyRef", ui(ENTRY_UI.referenceToVerifyItWith), { ltr: true, start: () => "" }), day("produced", ui(ENTRY_UI.latestProductionDateItCovers), { start: () => "" }));
  if (type === "KTIR") add(day("inspectedAt", ui(ENTRY_UI.inspectedOn), { start: () => "" }),
    // (KUCAS: the inspection rests on a technical evaluation of the product, or on a GCC conformity certificate instead)
    { key: "ter.number", widget: "text", ltr: true, label: ui(ENTRY_UI.technicalEvaluationReportNumber),
      need: (c) => c.value.gcc?.trim() ? undefined : b("Enter the technical evaluation report it rests on, or the GCC conformity certificate.", "أدخلوا تقرير التقييم الفني الذي يستند إليه، أو شهادة المطابقة الخليجية.", "Укажите отчет о технической оценке, на котором он основан, или сертификат соответствия ССАГПЗ.") },
    { key: "ter.tested", widget: "date", label: ui(ENTRY_UI.testedOn), show: (c) => !!c.value.ter?.number?.trim(),
      need: (c) => c.value.ter?.number?.trim() ? b("Enter the date the technical evaluation was tested.", "أدخلوا تاريخ اختبار التقييم الفني.", "Укажите дату испытаний для технической оценки.") : undefined },
    { key: "gcc", widget: "text", ltr: true, label: ui(ENTRY_UI.orTheGccConformityCertificate), show: (c) => !c.value.ter?.number?.trim() });
  if (PAPER.includes(type)) add(text("issuingBody", ui(ENTRY_UI.issuedBy), { start: () => "" }), day("validUntil", ui(ENTRY_UI.validUntil), { start: () => "" }),
    // (a bank's licence names its BIC, confirmed with the company's identifiers on its papers page)
    ...(type === "BANKLIC" ? [{ key: "bic", widget: "text" as const, label: ui(ENTRY_UI.swiftCodeBic), read: "bic", confirmed: "papers" as const }] : []));
  if (CHARGES.includes(type)) {
    add(text("issuingBody", ui(type === "FREIGHT" ? ENTRY_UI.issuedByTheForwarderOr : ENTRY_UI.insurer), { start: () => "" }),
      currencyRow(type === "FREIGHT" ? amountNeed : undefined),
      num("total", ui(type === "FREIGHT" ? ENTRY_UI.freightToKuwait : ENTRY_UI.sumInsured), type === "FREIGHT" ? { need: amountNeed, empty: positive } : {}));
    // (the voyage the insurance covers, and the day its cover takes effect: UCP 600 Art. 28(e), (f)(iii))
    if (type !== "FREIGHT") add(num("premium", ui(ENTRY_UI.premiumPaidIfItStates)),
      { key: "pol", widget: "port", label: ui(ENTRY_UI.voyageFrom), read: "pol" },
      { key: "pod", widget: "port", label: ui(ENTRY_UI.voyageTo), read: "pod", home: true },
      day("effective", ui(ENTRY_UI.coverEffectiveFromIfIt)));
  }
  if (type === "SETTLE") add(currencyRow(), num("total", ui(ENTRY_UI.amountSent)), text("payAccount", ui(ENTRY_UI.accountPaidIntoAsThe), { ltr: true, wide: true, start: () => "" }));
  if (type === "BANKADV") add(currencyRow(amountNeed),
    // (financed by the bank, its document is the trust receipt the importer signs, or the Murabaha contract)
    num("total", (c) => { const f = c.s ? financedBy(c.s) : undefined; return f === "trust_receipt" ? ENTRY_UI.amountOfTheTrustReceipt : f === "murabaha" ? ENTRY_UI.amountOfTheContract : ENTRY_UI.amountItAsks; }, { need: amountNeed, empty: positive }),
    day("validUntil", (c) => { const f = c.s ? financedBy(c.s) : undefined; return f === "trust_receipt" ? ENTRY_UI.loanRepaidByIfIt : f === "murabaha" ? ENTRY_UI.pricePayableByIfIt : c.s?.payment === "cad" && c.s.collection === "da" ? ENTRY_UI.toAcceptBy : ENTRY_UI.toPayBy; }, { start: () => "" }));
  // (the sum the draft orders paid, which the amount a collection asks is taken from)
  if (type === "BOE") add(currencyRow(amountNeed), num("total", ui(ENTRY_UI.amount), { need: amountNeed, empty: positive }));
  if (type === "LC") add(
    text("amendment", (c) => c.s && c.st && amendmentWaiting(c.st, c.s) ? ENTRY_UI.amendmentNumber : ENTRY_UI.amendmentNumberLeaveEmptyIf, { ltr: true, show: (c) => c.value.amendment !== undefined }),
    text("issuingBody", ui(ENTRY_UI.issuingBank), { start: () => "" }),
    currencyRow(amountNeed),
    num("total", ui(ENTRY_UI.amount), { need: amountNeed, empty: positive }),
    text("availableWith", ui(ENTRY_UI.availableWithTheBankIt), { start: () => "" }),
    { key: "rules", widget: "choice", label: ui(ENTRY_UI.applicableRulesField40e), read: "rules", ltr: true, put: (v) => ({ rules: v || undefined }),
      options: () => [{ value: "UCP LATEST VERSION", label: b("UCP LATEST VERSION", "UCP LATEST VERSION") }, { value: "EUCP LATEST VERSION", label: b("EUCP LATEST VERSION", "EUCP LATEST VERSION") }, { value: "OTHR", label: ENTRY_UI.other }] },
    day("latestShipment", ui(ENTRY_UI.latestShipmentDate), { start: () => "" }),
    day("validUntil", ui(ENTRY_UI.expiry), { start: () => "", need: () => b("Enter the credit's expiry date.", "أدخلوا تاريخ انتهاء الاعتماد.", "Укажите дату истечения аккредитива.") }),
    num("tolerance", ui(ENTRY_UI.toleranceOnTheAmountEither)),
    { key: "partials", widget: "choice", label: ui(ENTRY_UI.partialShipmentsField43p), read: "partials", unpicked: ENTRY_UI.notStatedAllowed, put: (v) => ({ partials: (v || undefined) as Entered["partials"] }),
      options: () => [{ value: "allowed", label: ENTRY_UI.allowed }, { value: "not allowed", label: ENTRY_UI.notAllowed }] },
    { key: "consigneeAsked", widget: "choice", label: ui(ENTRY_UI.consigneeTheCreditAsksFor), read: "consigneeAsked", id: "e-consignee-asked", unpicked: ENTRY_UI.notStated, put: (v) => ({ consigneeAsked: (v || undefined) as Entered["consigneeAsked"] }),
      options: () => [{ value: "order_issuing_bank", label: ENTRY_UI.toTheOrderOfThe }, { value: "issuing_bank", label: ENTRY_UI.theIssuingBank }, { value: "applicant", label: ENTRY_UI.theApplicantTheImporter }, { value: "order_shipper", label: ENTRY_UI.toTheShipperSOrder }] },
    num("presentationDays", () => presentationDaysWords()),
    num("cover", ui(ENTRY_UI.insuranceCoverItCallsFor)),
    { key: "calls", widget: "calls", label: ui(ENTRY_UI.other), read: "calls", place: "calls", start: () => [], need: () => b("Tick the documents the credit calls for.", "حدّدوا المستندات التي يطلبها الاعتماد.", "Отметьте документы, которые требует аккредитив.") });
  // what it covers: a certificate on the consignment its packages, weight and batches; one on equipment its models
  if (COVERS_GOODS.includes(type)) add(
    { key: "covers.packages", widget: "number", label: ui(ENTRY_UI.packages), place: "covers" },
    { key: "covers.netKg", widget: "number", label: ui(ENTRY_UI.netWeightKg), place: "covers", id: "c-net" },
    { key: "covers.batches", widget: "list", label: ui(ENTRY_UI.batches), place: "covers", placeholder: "B-2401, B-2402", ltr: true, ...(type === "HEALTH" ? { hint: ENTRY_UI.goodToAddTheBatches } : {}) });
  if (type === "COA") add({ key: "covers.batches", widget: "list", label: ui(ENTRY_UI.batchesItCovers), place: "covers", placeholder: "B-2401, B-2402", ltr: true, start: () => [] });
  if (type === "DOCONF" || type === "KTIR") add({ key: "covers.models", widget: "list", label: ui(ENTRY_UI.modelsItCovers), place: "covers", placeholder: "FW-AX3000, FW-AX3600", ltr: true, start: () => [] });
  // (a type approval covers every unit of the types it names, CITRA Decision 153/2021, Art. 11: the goods' models are
  // checked against them, 5j)
  if (type === "TYPE") add({ key: "covers.models", widget: "list", label: ui(ENTRY_UI.modelsItApproves), place: "covers", placeholder: "FW-AX3000, FW-AX3600", ltr: true, start: () => [],
    need: () => b("List the models it approves.", "اذكروا الطرازات التي يعتمدها.", "Перечислите одобренные им модели.") });
  if (type === "GTEC") add({ key: "covers.models", widget: "list", label: ui(ENTRY_UI.modelsItLists), place: "covers", placeholder: "FW-AX3000, FW-AX3600", ltr: true, start: () => [] });
  if (type === "KTIR") add({ key: "covers.qty", widget: "number", label: ui(ENTRY_UI.quantityItCovers), place: "covers" });
  // the marks printed on the packages: with each line's packages and weights the invoice stands for the packing list
  // (Customs Instruction 43/2024), and they are the declaration's "marks and numbers"
  if (type === "INV") add(text("marks", ui(ENTRY_UI.shippingMarksAsPrintedOn), { ltr: true, placeholder: "AL-SANABEL / KUWAIT / 1-900", place: "after" }));
  return rows;
}

/** The rows the form shows now, as its file and its own fields have it. */
export const shownRows = (c: FieldCtx) => docFields(c.type).filter((r) => !r.confirmed && !r.kept && (!r.show || r.show(c)));

/** What signing still needs, field by field, in the form's order: each row needed and empty, with what its sender is told. */
export function stillNeeded(c: FieldCtx): { key: string; say: Bi }[] {
  const out: { key: string; say: Bi }[] = [];
  for (const r of docFields(c.type)) {
    const say = r.need?.(c);
    if (say && (r.empty ?? blankish)(valueAt(c.value, r.key))) out.push({ key: r.key, say });
  }
  return out;
}

/** The fields the reader reads of a type, as its own names them (server/src/reader/fields.ts): every row it reads. */
export const readsOf = (type: DocType): string[] => [...new Set(docFields(type).flatMap((r) => (r.read ? [r.read] : [])))];
/** What the form asks that its sender types or picks, the reader not reading it (a choice about its own document). */
export const typedOf = (type: DocType): string[] => docFields(type).filter((r) => !r.read).map((r) => r.key.split(".")[0]);
/** The fields the reader may lay over the form: its rows, where it reads them (the expected arrival and the originals
 *  issued too, which the sending step takes from there: submit.tsx). */
export const laidOver = (type: DocType): string[] => [...new Set(docFields(type).filter((r) => r.read).map((r) => r.key.split(".")[0]))];
/** A field the reader reads, under the name the form keeps it by: its row's (a declaration's customs office is who issued
 *  it; an inspection report's issuer is its inspection body). A consignee stays as its name, matched to a party on the
 *  form (form-reading.ts). */
export const formKey = (type: DocType, read: string): string => {
  const r = docFields(type).find((x) => x.read === read);
  return r && r.widget !== "consignee" ? r.key : read;
};
/** The blank form: each row's starting value. */
export function blankFields(c: FieldCtx): Partial<Entered> {
  const out: Record<string, unknown> = {};
  for (const r of docFields(c.type)) if (r.start && !r.key.includes(".")) out[r.key] = r.start(c);
  const covers = docFields(c.type).filter((r) => r.place === "covers");
  if (covers.length) out.covers = Object.fromEntries(covers.filter((r) => r.start).map((r) => [r.key.split(".")[1], r.start!(c)]));
  if (docFields(c.type).some((r) => r.key.startsWith("ter."))) out.ter = { number: "", tested: "" };
  return out as Partial<Entered>;
}
