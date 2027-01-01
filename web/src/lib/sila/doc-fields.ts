import type { Bi } from "../i18n";
import type { Entered } from "./actions";
import { financedBy } from "./bank";
import { msg, renderBi } from "./msg";
import { carriesPastArrival, DOC_GROUPS, ftaCooName, issuesOriginals, PAPER_RUNS_TO, POSTS, transportDocType } from "./catalog";
import { amendmentWaiting, asksBank, carriesMedicines } from "./engine";
import { ENTRY_UI, originIssuerLabel } from "./entry-ui";
import { validOgrn } from "./parties";
import { iban } from "./diligence";
import { formSeller, namesProducerWords, payBankLabels, presentationDaysWords } from "./entry-words";
import { afterImportField, freightAfterArrivalField, freightTruckField } from "./goods-words";
import { BILL_UI } from "./bill-ui";
import { BORDER_OF_ENTRY, DESTINATION_OFFICE, craftField, orderIssuerField, SEA_BILL_FIELDS } from "./mode-words";
import type { DocType, Mode, Payment, Shipment, State } from "./types";

// What each document states, one table (docs/build/FACTS-PLAN.md step 7, the owner, 18 November: "ensure that the
// system around it works identically"). Each type's rows: the field, how the form asks it, when it shows, when signing
// needs it and what its sender is told then, and how the reader reads it. The form draws these rows (entry.tsx), signing
// marks and refuses by them (entry-rules.ts entryMissing, entryProblem), the reader reads exactly them
// (server/src/reader/fields.ts scalarsOf) and lays only them over the form (form-reading.ts): a field is in all of them
// or in none. Before, six lists kept by hand held it, and a bill of exchange's amount was read nowhere and asked
// nowhere (D873), an inspection report's day of inspection the same (D874).

const G = DOC_GROUPS as Record<string, DocType[]>;
export const COMMERCIAL = G.commercial, PACKING = G.packing, SEA = G.sea, AIR = G.air, ROAD = G.road, RAIL = G.rail, CERTIFICATE = G.certificate,
  PAPER = G.paper, COVERS_GOODS = G.coversGoods, CHARGES = G.charges;
export const TRANSPORT = [...SEA, ...AIR, ...ROAD, ...RAIL];
const b = (en: string, ru?: string): Bi => ({ en, ru });

/** What a row's rules read: the document's type, what is on its form, and, where the form is open, its file. */
export type FieldCtx = { type: DocType; value: Entered; payment?: Payment;
  /** the company filling the form in is the seller (its own bank, "your account") */ seller?: boolean;
  s?: Shipment; st?: Pick<State, "orgs" | "docs">; by?: string };

/** How the form asks a field: the closed list entry.tsx draws (a new widget is a new case there, the compiler holds it). */
export type Widget = "text" | "number" | "date" | "currency" | "incoterm" | "check" | "choice" | "country" | "port" | "post" | "consignee"
  | "producer" | "list" | "calls";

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
  /** a place of the voyage that ends in Russia (its port, airport or border post) */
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
const carried = (c: FieldCtx): Mode => c.s?.mode ?? (SEA.includes(c.type) ? "sea" : AIR.includes(c.type) ? "air" : RAIL.includes(c.type) ? "rail" : "land");
/** The way a type of transport document carries the goods, by its type alone. */
export const carriedOn = (type: DocType): Mode => carried({ type, value: {} as Entered });
/** The customs post a form's place of arrival names, among the posts of this way of carriage only: a CMR's place of
 * delivery inland, "Moscow, Russia", is no road border post (manual run 07: it took the Moscow rail post). */
export const postIn = (mode: Mode, pod?: string, podCode?: string) =>
  Object.keys(POSTS).find((p) => POSTS[p].mode === mode && ((!!podCode && POSTS[p].locode === podCode) || (!!pod && POSTS[p].name.en === pod)));

/** What a document whose form asks the amount it states, and its currency, is told while either is missing: a credit's
 * (MT700 field 32B), the freight's, a bank's request's (what it asks), a bill of exchange's (a sum certain in money:
 * Geneva Uniform Law on Bills of Exchange, Art. 1(2)), which a collection's amount is taken from (manual run E6, F12). */
export const STATES_AMOUNT: Partial<Record<DocType, Bi>> = {
  LC: b("Enter the credit's currency and amount.", "Введите валюту и сумму аккредитива."),
  FREIGHT: b("Enter the freight's currency and amount.", "Введите валюту и сумму фрахта."),
  BANKADV: b("Enter the amount the request asks, and its currency.", "Введите запрашиваемую сумму и ее валюту."),
  BOE: b("Enter the bill of exchange's currency and amount.", "Введите валюту и сумму переводного векселя."),
};
const ofInvoice = (t: DocType) => COMMERCIAL.includes(t) || t === "EXPORTDECL";
/** the seller's bank where money moves on the document (engine.ts asksBank): what its sender is told while it is missing */
const bankNeed = (c: FieldCtx): Bi | undefined => !asksBank(c.type, c.payment) ? undefined : c.type === "INV"
  ? c.seller ? b("Enter your bank, its SWIFT code and your account, as your invoice states them.", "Укажите ваш банк, его код SWIFT и ваш счет так, как они указаны в вашем инвойсе.")
    : b("Enter the seller's bank, its SWIFT code and the account, as the invoice states them.", "Укажите банк продавца, его код SWIFT и счет так, как они указаны в инвойсе.")
  : c.seller ? b("Enter your bank, its SWIFT code and your account, as your proforma states them.", "Укажите ваш банк, его код SWIFT и ваш счет так, как они указаны в вашей проформе-инвойсе.")
    : b("Enter the seller's bank, its SWIFT code and the account, as the proforma states them.", "Укажите банк продавца, его код SWIFT и счет так, как они указаны в проформе-инвойсе.");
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

/**
 * A conformity document's number in the unified register's form: the union's abbreviation («ЕАЭС», the Customs Union's
 * «ТС» before it), a member state's code, then С- for a certificate and Д- for a declaration (Решение Коллегии ЕЭК № 293:
 * the certificate's поле 2, the declaration's поле 9); a Latin letter typed for its Cyrillic twin reads the same.
 */
const CONFORMITY_NO: Partial<Record<DocType, { form: RegExp; say: Bi; sample: string }>> = {
  COC: { form: /^(ЕАЭС|ТС)\s+(N\s+|№\s*)?(RU|BY|KZ|KG|AM)\s+[СC]-\S/i, sample: "ЕАЭС RU С-CN.АБ12.В.00001/26",
    say: b("Enter the certificate's number as the EAEU's register writes it: «ЕАЭС RU С-…».", "Укажите номер сертификата так, как он записан в едином реестре: «ЕАЭС RU С-…».") },
  DOCONF: { form: /^(ЕАЭС|ТС)\s+(N\s+|№\s*)?(RU|BY|KZ|KG|AM)\s+[ДD]-\S/i, sample: "ЕАЭС N RU Д-CN.РА01.В.10234/26",
    say: b("Enter the declaration's number as the EAEU's register writes it: «ЕАЭС N RU Д-…».", "Укажите номер декларации так, как он записан в едином реестре: «ЕАЭС N RU Д-…».") },
};

/** Each row a type's form has, in the order the form lays them out. */
export function docFields(type: DocType): Row[] {
  const rows: Row[] = [];
  const add = (...r: Row[]) => rows.push(...r);
  const inv = ofInvoice(type);
  // (a conformity document's number only as the unified register forms it, of its own kind: the register's record is
  // checked later, RG-12)
  const conformity = CONFORMITY_NO[type];
  // (a company's extract and its register certificate are checked by the number the company registered: the form names
  // which one, RA2)
  const label = type === "CR" ? ENTRY_UI.ogrnAsOnTheExtract : type === "CBL" ? ENTRY_UI.numberInTheRegisterOfCustomsRepresentatives : ENTRY_UI.numberOnTheDocument;
  add(text("number", ui(label), { ltr: true, start: () => "",
    ...(conformity ? { need: () => conformity.say, empty: (v: unknown) => !conformity.form.test(String(v ?? "").trim()), placeholder: conformity.sample }
      // (the extract's ОГРН by its check digit, as registration takes it: the extract's own number «ЮЭ…» read into it is
      // no ОГРН, RA2 file 6)
      : type === "CR" ? { need: () => b("Enter the OGRN as the extract gives it.", "Укажите ОГРН, как в выписке."), empty: (v: unknown) => !validOgrn(String(v ?? "")), placeholder: "1027700132195" }
      : { need: () => b("Enter the number on the document.", "Укажите номер документа.") }) }));
  add(day("date", ui(ENTRY_UI.dateOnTheDocument)));
  if (COMMERCIAL.includes(type)) add(currencyRow(() => b("Pick the currency the document is in.", "Выберите валюту документа.")),
    { key: "incoterm", widget: "incoterm", label: ui(ENTRY_UI.incotermAndPlace), read: "incoterm", start: () => "" });
  // the total the document prints, which its lines are checked against (engine.ts "Invoice adds up"): shown for its sender
  // to confirm, never kept unseen (manual run 29)
  if (inv) add(num("total", ui(ENTRY_UI.totalAsTheDocumentStates)));
  // (the foreign trade contract's terms the invoice is checked against, and its unique number box 44 carries: QA DCT-03,
  // LB-03, WL-11; a contract without a term or an amount leaves them blank)
  if (type === "CONTRACT") add(currencyRow(), { key: "incoterm", widget: "incoterm", label: ui(ENTRY_UI.incotermAndPlace), read: "incoterm", start: () => "" },
    num("total", ui(ENTRY_UI.contractAmount)), day("validUntil", ui(ENTRY_UI.contractRunsTo), { start: () => "" }),
    text("unk", ui(ENTRY_UI.uniqueContractNumber), { read: undefined, ltr: true, start: () => "" }));
  if (type === "DO") add(day("freeUntil", ui(ENTRY_UI.lastDayOfFreeTime), { start: () => "" }),
    // (uploaded by the importer's side as received, it names who issued it, the agent or the cargo terminal)
    text("issuingBody", (c) => orderIssuerField(carried(c)), { wide: true, start: () => "", show: (c) => c.st?.orgs[c.by ?? ""]?.kind !== "carrier" }),
    // (what it releases and to whom, read against the bill it is issued against: QA LB-12)
    // (named as the file's own transport document: its bill by the form agreed, a sea waybill, an eBL, an air waybill)
    text("against", (c) => (c.s ? renderBi(msg("entry.issuedAgainst", { doc: { docType: transportDocType(c.s) } }), { s: c.s }) : ENTRY_UI.billItIsIssuedAgainst), { read: undefined, ltr: true, wide: true, start: () => "" }),
    { key: "consignee", widget: "consignee", label: ui(ENTRY_UI.goodsReleasedTo), empty: (v) => v === undefined, wide: true },
    // (read off the order as it prints them, for its sender to confirm: live run of 14 December typed all four by hand)
    text("container", ui(ENTRY_UI.containerNumbersAsOnThe), { ltr: true, wide: true, start: () => "" }),
    num("packages", ui(ENTRY_UI.packages)),
    // (the vessel the goods arrived on, where they were transshipped onto another: the declaration takes it, QA CF-08)
    text("vessel", ui(SEA_BILL_FIELDS.arrivalVessel), { ltr: true, start: () => "" }), text("voyage", ui(SEA_BILL_FIELDS.arrivalVoyage), { ltr: true, start: () => "" }));
  // (a temporary-storage warehouse's report: where and since when the goods wait, which sets the declaration's last day, and
  // what it accepted, read against the transport document: QA DCT-07)
  if (type === "DO1") add(day("storedOn", ui(ENTRY_UI.placedInStorageOn), { read: undefined, start: () => "", need: () => b("Enter the day the goods were placed in storage.", "Укажите день помещения товаров на хранение.") }),
    text("warehouse", ui(ENTRY_UI.warehouseAsNamed), { read: undefined, wide: true, start: () => "" }),
    // (box 30 of the declaration: the document that includes the warehouse in the register, and the customs post of actual
    // control its region is the port's, by the posts the classifier of customs bodies names there; В-20)
    text("svhNo", ui(ENTRY_UI.svhRegisterNo), { read: undefined, ltr: true, wide: true, start: () => "" }),
    { key: "controlPost", widget: "choice", label: ui(ENTRY_UI.controlPostOfWarehouse), unpicked: ENTRY_UI.notStated, put: (v) => ({ controlPost: v || undefined }),
      options: (c) => (POSTS[c.s?.post ?? ""]?.controls ?? []).map((p) => ({ value: p.code, label: renderBi(msg("notice.toldTaken.1", { what: { text: p.customs }, file: { code: p.code } })) })), show: (c) => !!POSTS[c.s?.post ?? ""]?.controls },
    text("against", ui(ENTRY_UI.transportDocumentNumber), { read: undefined, ltr: true, wide: true, start: () => "" }),
    text("seal", ui(ENTRY_UI.sealNumbersAsOnThe), { read: undefined, ltr: true, wide: true, start: () => "" }),
    num("packages", ui(ENTRY_UI.packages), { read: undefined }), num("grossKg", ui(ENTRY_UI.grossWeightKg), { read: undefined }));
  // (the road carrier's papers: the plates the vehicle documents and the approval name, which the consignment note's are
  // checked against, and the approval's term: QA RL-06)
  if (type === "VEHDOC" || type === "TIRAPPR") add(text("plate", ui(ENTRY_UI.truckPlate), { read: undefined, ltr: true, start: () => "" }), text("trailer", ui(ENTRY_UI.trailerPlate), { read: undefined, ltr: true, start: () => "" }),
    ...(type === "TIRAPPR" ? [day("validUntil", ui(ENTRY_UI.validUntil), { start: () => "" })] : []),
    // (the driver, and on what right the carrier holds the vehicle: the transit declaration names the vehicle and its
    // carrier, and a lease or power of attorney goes with the registration certificates; Анжелика's points, 14 December)
    ...(type === "VEHDOC" ? [text("driver", ui(ENTRY_UI.driverAsNamed), { read: undefined, wide: true, start: () => "" }),
      { key: "held", widget: "choice", label: ui(ENTRY_UI.vehicleHeld), unpicked: ENTRY_UI.notStated, put: (v: string) => ({ held: (v || undefined) as Entered["held"] }),
        options: () => [{ value: "own", label: ENTRY_UI.heldOwn }, { value: "lease", label: ENTRY_UI.heldLease }, { value: "poa", label: ENTRY_UI.heldPoa }] } as Row] : []));
  // (a contract of carriage, or a subcontract: who orders it and who carries, the links of the chain of carriers)
  if (type === "CARRCONTRACT") add(text("orderedBy", ui(ENTRY_UI.carriageOrderedBy), { read: undefined, wide: true, start: () => "" }), text("carriedBy", ui(ENTRY_UI.carriageCarriedBy), { read: undefined, wide: true, start: () => "" }));
  if (type === "POA") add(text("grantee", ui(ENTRY_UI.givenTo), { read: undefined, wide: true, start: () => "" }), day("validUntil", ui(ENTRY_UI.validUntil), { start: () => "" }));
  // (goods in parts under the complete item's code: the decision's code and term, and the decision the specification and
  // the notification go under; ТК ЕАЭС ст. 117, 289-ФЗ ст. 103)
  if (type === "CLASSDEC") add(text("itemCode", ui(ENTRY_UI.completeItemCode), { read: undefined, ltr: true, start: () => "" }), text("itemName", ui(ENTRY_UI.completeItemName), { read: undefined, wide: true, start: () => "" }),
    text("holderInn", ui(ENTRY_UI.decisionHolderInn), { read: undefined, ltr: true, start: () => "" }), text("declPost", ui(ENTRY_UI.decisionDeclPost), { read: undefined, ltr: true, start: () => "" }), day("validUntil", ui(ENTRY_UI.validUntil), { start: () => "" }));
  if (type === "PLANNOTICE" || type === "BOM") add(text("decisionNo", ui(ENTRY_UI.decisionItGoesUnder), { read: undefined, ltr: true, start: () => "" }));
  if (type === "EXPORTDECL") add(currencyRow(() => b("Pick the currency the document is in.", "Выберите валюту документа.")));
  // the marks printed on the packages: the declaration's "marks and numbers"
  if (PACKING.includes(type) && type !== "WEIGHT") add(text("marks", ui(ENTRY_UI.shippingMarksAsPrintedOn), { ltr: true, wide: true, placeholder: "GORIZONT / ST. PETERSBURG / 1-900", start: () => "" }));
  // (a packing list's totals, which stand for its lines' where it gives them only in total: entry-rules.ts totalsOnly, RD-09;
  // read as the document prints them, its total row or its labelled totals; typed by its sender where it prints none)
  if (type === "PL") add(num("packages", ui(ENTRY_UI.packagesInTotal)), num("pallets", ui(ENTRY_UI.palletsInTotal), { read: undefined }), num("grossKg", ui(ENTRY_UI.grossWeightInTotal)), num("netKg", ui(ENTRY_UI.netWeightInTotal)));
  // (an invoice that gives its packages and weights only in total, a Turkish exporter's: read and kept as a weight certificate's are, A7-05)
  if (type === "WEIGHT" || type === "INV") add(num("packages", ui(ENTRY_UI.packages), { kept: true }), num("grossKg", ui(ENTRY_UI.grossWeightKg), { kept: true }), num("netKg", ui(ENTRY_UI.netWeightKg), { kept: true }));
  if (type === "INV") add(
    text("creditRef", ui(ENTRY_UI.letterOfCreditNumberAs), { ltr: true, show: (c) => c.s?.payment === "lc" }),
    // (made out to the importer, the declarant, a party to the deal, ТК ЕАЭС ст. 83 п. 1 пп. 1, whatever the payment; under
    // a credit, the applicant: UCP 600 Art. 18(a)(ii); QA DCT-08)
    text("buyerName", ui(ENTRY_UI.madeOutToAsThe)),
    // (shipped in parts, each on a file of its own: this file's part is what its packing list lists)
    { key: "partial", widget: "check", label: ui(ENTRY_UI.partialShipment), hint: ENTRY_UI.tickIfThisInvoiceCovers, wide: true },
    // (a price carrying the goods past their arrival in the Union, the D rules, CPT and CIP: what it includes after it,
    // where the invoice shows it apart; value.ts afterImport)
    { key: "afterImport", widget: "number", label: () => afterImportField, wide: true, show: (c) => carriesPastArrival(c.value.incoterm || c.s?.incoterm) },
    // (medicines come in on an invoice naming their maker, each batch on its maker's quality certificate: 61-FZ)
    text("producerName", ui(ENTRY_UI.makerAsTheInvoiceNames), { show: (c) => !!c.s && carriesMedicines(c.s) }));
  if (type === "INV" || type === "PROFORMA") add(
    text("payBank", (c) => payBankLabels(c.s, c.by).bank, { wide: true, show: (c) => asksBank(c.type, c.payment ?? c.s?.payment), need: bankNeed }),
    // (an IBAN names its bank, ISO 13616: an invoice that prints one and no SWIFT code is entered as it is, never with a
    // code its sender would have to invent; the real shipments' run, a Turkish supplier's invoice)
    text("payBic", ui(ENTRY_UI.swiftCodeBic), { ltr: true, placeholder: "SABRRUMM", show: (c) => asksBank(c.type, c.payment ?? c.s?.payment), need: (c) => (iban(String(c.value.payAccount ?? ""))?.valid ? undefined : bankNeed(c)) }),
    text("payAccount", (c) => payBankLabels(c.s, c.by).account, { ltr: true, show: (c) => asksBank(c.type, c.payment ?? c.s?.payment), need: bankNeed }));
  if (TRANSPORT.includes(type)) {
    add(text("issuingBody", (c) => AIR.includes(c.type) ? ENTRY_UI.issuedByTheAirlineOr : c.type === "TIR" ? ENTRY_UI.tirIssuedBy : ENTRY_UI.issuedByTheCarrierOr, { wide: true, ...(type === "TIR" ? { start: () => "" } : {}) }));
    if (SEA.includes(type)) add(text("vessel", ui(SEA_BILL_FIELDS.vessel), { ltr: true, start: () => "" }), text("voyage", ui(SEA_BILL_FIELDS.voyage), { ltr: true, start: () => "" }),
      // (who ships and who is notified, whether the freight is prepaid or collect, and the day the goods went on board, which
      // is the date of shipment: КТМ РФ ст. 144, UCP 600 Art. 20(a)(ii); QA DCT-10)
      text("shipper", ui(ENTRY_UI.shipperAsNamed), { read: undefined, wide: true, start: () => "" }), text("notify", ui(ENTRY_UI.notifyPartyAsNamed), { read: undefined, wide: true, start: () => "" }),
      { key: "freight", widget: "choice", read: "freight", label: ui(ENTRY_UI.freightIs), unpicked: ENTRY_UI.notStated, put: (v) => ({ freight: (v || undefined) as Entered["freight"] }),
        options: (c) => [{ value: "prepaid", label: ENTRY_UI.freightPrepaid }, { value: "collect", label: ENTRY_UI.freightCollect }, ...(c.type === "BL" && c.s?.bulk ? [{ value: "charter", label: ENTRY_UI.freightCharter }] : [])] },
      day("onBoard", ui(ENTRY_UI.shippedOnBoardOn), { read: undefined }));
    // (bulk on a chartered vessel: the bill is subject to the charter party, of which date, UCP 600 Art. 22 a)
    if (type === "BL") add(day("charterParty", ui(ENTRY_UI.charterPartyDatedAsThe), { show: (c) => !!c.s?.bulk }));
    if (AIR.includes(type)) add(text("flight", () => craftField("air"), { ltr: true, start: () => "" }));
    // (the tractor and its trailer apart, and the day the carrier took the goods over, QA DCT-05)
    if (ROAD.includes(type)) add(text("plate", ui(ENTRY_UI.truckPlate), { ltr: true, start: () => "" }), text("trailer", ui(ENTRY_UI.trailerPlate), { ltr: true, read: undefined, start: () => "" }),
      day("onBoard", ui(ENTRY_UI.takenOverOn)),
      // (the seals on the vehicle, as the note states them, read where it has them: customs compares them, В-29)
      text("seal", ui(ENTRY_UI.sealNumbersAsOnThe), { ltr: true, wide: true, start: () => "" }),
      // (box 5, the documents attached, which tie the note to its invoices: Convention on the CMR, Art. 6 § 1(e))
      text("attached", ui(ENTRY_UI.documentsAttached), { wide: true, start: () => "" }));
    add({ key: "pol", widget: "port", label: (c) => carried(c) === "rail" ? ENTRY_UI.stationOfDeparture : ENTRY_UI.loadedAt, read: "pol", start: () => "" },
      // (where the goods come in: the ports by sea, the airport by air, the border posts by land, the station of
      // destination by rail, a crossing's or one inland; by air Russia's one airport)
      { key: "pod", widget: "post", label: (c) => carried(c) === "land" ? (c.s?.post && POSTS[c.s.post]?.inland ? DESTINATION_OFFICE : BORDER_OF_ENTRY) : carried(c) === "rail" ? ENTRY_UI.stationOfDestination : carried(c) === "air" ? ENTRY_UI.arrivesAt : ENTRY_UI.dischargedAt, read: "pod",
        start: () => { const air = AIR.includes(type) ? Object.values(POSTS).filter((p) => p.mode === "air") : []; return air.length === 1 ? air[0].name.en : ""; } });
    if (SEA.includes(type)) add(text("container", ui(ENTRY_UI.containerNumbersAsOnThe), { ltr: true, wide: true, placeholder: "MSKU1234565, MSKU7654321", start: () => "" }),
      // (and the seals on them, as the bill states them: LB-05)
      text("seal", ui(ENTRY_UI.sealNumbersAsOnThe), { ltr: true, wide: true, placeholder: "ML-CN1234567, ML-CN1234568", start: () => "" }),
      // (the port the goods are moved onto another vessel at, checked against a credit that prohibits it: QA CF-08)
      text("transshipAt", ui(SEA_BILL_FIELDS.portOfTransshipment), { read: undefined, start: () => "" }),
      // (the packages of the booking not loaded on the vessel, shut out: the line or its agent states them, QA CF-08)
      num("shutOut", ui(SEA_BILL_FIELDS.shutOut), { read: undefined }),
      text("shutOutBill", ui(SEA_BILL_FIELDS.shutOutBill), { read: undefined, ltr: true, start: () => "" }));
    // (the wagon or container the СМГС note names, ст. 15 § 1 п. 12)
    if (RAIL.includes(type)) add(text("container", ui(ENTRY_UI.wagonOrContainerNumbers), { ltr: true, wide: true, placeholder: "95012340, TGHU1234567", start: () => "" }),
      // (and the seals on them, as the note states them: QA DCT-09)
      text("seal", ui(ENTRY_UI.sealNumbersAsOnThe), { ltr: true, wide: true, start: () => "" }),
      // (the note that stands as the transit declaration to a station inland: the number customs registered it under, typed
      // by its sender, never read off the note, DT-12)
      text("transitNo", ui(ENTRY_UI.transitDeclarationNo), { read: undefined, ltr: true, wide: true, show: (c) => !!c.s?.transit && !!POSTS[c.s.post]?.inland }));
    add(num("packages", ui(ENTRY_UI.packages)), num("grossKg", ui(ENTRY_UI.grossWeightKg)),
      { key: "consignee", widget: "consignee", label: ui(ENTRY_UI.consigneeNamedOnIt), read: "consigneeName", wide: true, empty: (v) => v === undefined,
        need: () => b("Pick the consignee the document names.", "Выберите грузополучателя, указанного в документе.") },
      // (the expected arrival, from the carrier's schedule, is confirmed in the sending step: sailing.tsx)
      { key: "eta", widget: "date", label: ui(BILL_UI.expectedArrival), read: "eta", confirmed: "sending" });
    // (a paper bill states how many originals were issued, UCP 600 Art. 20(a)(iv): confirmed in the sending step)
    if (issuesOriginals(type)) add({ key: "originals", widget: "number", label: ui(BILL_UI.originalsIssued), read: "originals", confirmed: "sending" });
  }
  // the transit declaration the goods came on from where they entered the Union (ТК ЕАЭС ст. 143, 144): the country and
  // the customs office of departure it was registered at; under customs transit nothing is paid there, the payments
  // are secured and fall due in Russia, on the declaration for release (ст. 146)
  // (the seals the declaration names, compared with the transport document's and the warehouse's report: В-29)
  if (type === "ENTRYDECL") add(text("seal", ui(ENTRY_UI.sealNumbersAsOnThe), { read: undefined, ltr: true, wide: true, start: () => "" }));
  if (type === "ENTRYDECL") add(
    { key: "issuedIn", widget: "country", label: ui(ENTRY_UI.countryOfTheFirstPoint), read: "issuedIn", start: () => "" },
    // (its customs office is the body it was registered with, the office of departure (ТК ЕАЭС ст. 142), never the authority
    // heading the page: read as customsOffice; labelled by what it is, RA-122)
    text("issuingBody", ui(ENTRY_UI.customsOfficeOfDeparture), { read: "customsOffice", start: () => "" }),
    // (the box 29 of the declaration: the code of that office, by its state's classifier of customs bodies; В-23)
    text("entryPost", ui(ENTRY_UI.entryPostCode), { read: undefined, ltr: true, start: () => "" }));
  // (by rail to a station inland on the railway's own note, the note serves as the transit declaration: it names the
  // office the goods entered the Union by, box 29 of the declaration; manual run RA-116)
  if (RAIL.includes(type)) add(text("entryPost", ui(ENTRY_UI.entryPostCode), { read: undefined, ltr: true, start: () => "",
    show: (c) => !!c.s && c.s.mode === "rail" && !!POSTS[c.s.post]?.inland && !c.s.multimodal }));
  // (by road to a post inland under a TIR carnet, the carnet is the transit declaration (ТК ЕАЭС ст. 105 п. 3): its
  // voucher names the office the goods entered the Union by, box 29 of the declaration; audit R2-84)
  if (type === "TIR") add(text("entryPost", ui(ENTRY_UI.entryPostCode), { read: undefined, ltr: true, start: () => "",
    show: (c) => !!c.s && c.s.mode === "land" && !!POSTS[c.s.post]?.inland }));
  // the declaration of the member state the goods were released in (В-46): the country, and the procedure it shows; one other
  // than release for domestic consumption takes the file back to customs (engine.ts releasedAbroad)
  if (type === "RELDECL") add(
    { key: "issuedIn", widget: "country", label: ui(ENTRY_UI.countryOfRelease), read: undefined, start: () => "" },
    text("procedure", ui(ENTRY_UI.customsProcedureCode), { read: undefined, ltr: true, start: () => "",
      need: () => b("Enter the customs procedure code the declaration shows (40 is release for domestic consumption).", "Укажите код таможенной процедуры из ДТ (40 — выпуск для внутреннего потребления).") }));
  if (type === "COO") add(
    { key: "form", widget: "choice", label: ui(ENTRY_UI.form), read: "form", unpicked: "none", get: (e) => e.form ?? "general", put: (v) => ({ form: v as Entered["form"] }),
      // (and, for goods of a country the Union has a free trade agreement with, the certificate on the form it sets)
      options: (c) => [{ value: "general", label: ENTRY_UI.generalCertificateOfOrigin }, { value: "a", label: ENTRY_UI.formACertificateOfOrigin }, { value: "declaration", label: ENTRY_UI.declarationOfOrigin },
        ...(ftaCooName(c.s?.origin.country) ? [{ value: "agreement", label: ftaCooName(c.s?.origin.country)! }] : [])] },
    { key: "issuedIn", widget: "country", label: ui(ENTRY_UI.issuedIn), read: "issuedIn", start: () => "" },
    text("issuingBody", (c) => originIssuerLabel(c.value.form), { start: () => "" }),
    // (the producer the certificate names: the supplier sending it where it made the goods, else its name as printed)
    { key: "producer", widget: "producer", label: (c) => namesProducerWords(c.st?.orgs[formSeller(c.s!, c.by)]?.name), wide: true, show: (c) => !!c.s },
    text("producerName", ui(ENTRY_UI.producerAsTheCertificateNames), { wide: true, show: (c) => !!c.s && c.value.producer !== formSeller(c.s, c.by) }),
    { key: "legalised", widget: "check", label: ui(ENTRY_UI.stampedAndLegalised), read: "legalised" },
    // (a certificate dated after the goods were shipped holds only with the mark; not stated, the claim waits for it: engine.ts originClaim)
    { key: "retro", widget: "choice", label: ui(ENTRY_UI.issuedAfterShipment), read: undefined, unpicked: ENTRY_UI.notStated, put: (v) => ({ retro: (v || undefined) as Entered["retro"] }),
      options: () => [{ value: "yes", label: ENTRY_UI.yes }, { value: "no", label: ENTRY_UI.no }] });
  if (CERTIFICATE.includes(type)) add(
    text("issuingBody", ui(type === "DOCONF" ? ENTRY_UI.applicantRegisteredInTheEaeu : ENTRY_UI.issuedBy), { start: () => "" }),
    // (an import permit's term is asked: one without it was never read against the arrival, QA DOP-03)
    day("validUntil", ui(ENTRY_UI.validUntil), { start: () => "", need: (c) => c.type === "IMPPERMIT" ? b("Enter the date the permit runs to.", "Укажите срок действия разрешения.") : undefined }));
  // (the certificate's applicant, checked against the importer and the goods' maker: QA DOP-02; a declaration's is its
  // issuer, above)
  if (type === "COC") add(text("applicant", ui(ENTRY_UI.applicantAsTheCertificateNames), { read: undefined, wide: true, start: () => "" }),
    // (the regulations it is issued to: one certificate may stand for another regulation's declaration, QA RG-07)
    text("regs", ui(ENTRY_UI.regulationsTheCertificateNames), { wide: true, start: () => "" }));
  // a declaration of conformity to the EAEU's technical regulations, registered in Rosaccreditation's unified register by an
  // applicant registered in the EAEU, on the evidence the regulation's scheme asks: an accredited laboratory's test
  // reports, or the manufacturer's own where the scheme allows it (Решение Коллегии ЕЭК № 44 от 20.03.2018). What it
  // rests on is the declaration's own and the register's: no rule reads it, so the sender may leave it (box 44 needs its
  // number and date only; the owner's question 7 of 9 December)
  if (type === "DOCONF") add(
    { key: "basis", widget: "choice", label: ui(ENTRY_UI.whatItRestsOn), put: (v) => ({ basis: (v || undefined) as Entered["basis"] }),
      options: () => [{ value: "lab", label: ENTRY_UI.testReportsOfAnAccreditedLaboratory }, { value: "own", label: ENTRY_UI.theManufacturersOwnEvidence }] },
    { key: "body", widget: "text", label: ui(ENTRY_UI.laboratory), start: () => "",
      show: (c) => c.value.basis === "lab" },
    { key: "ter.number", widget: "text", ltr: true, label: ui(ENTRY_UI.testReportNumber),
      show: (c) => c.value.basis === "lab" },
    { key: "ter.tested", widget: "date", label: ui(ENTRY_UI.reportDate), show: (c) => !!c.value.ter?.number?.trim(),
      need: (c) => !c.value.ter?.number?.trim() ? undefined : b("Enter the date of the test report.", "Укажите дату протокола испытаний.") });
  if (type === "HEALTH" || type === "VET") add(text("verifyRef", ui(ENTRY_UI.referenceToVerifyItWith), { ltr: true, start: () => "" }), day("produced", ui(ENTRY_UI.latestProductionDateItCovers), { start: () => "" }));
  // (the exporting establishment, by its register number, and those an import permit names: checked against each other,
  // QA RG-09)
  if (type === "VET") add(text("establishment", ui(ENTRY_UI.establishmentOnTheRegister), { read: undefined, ltr: true, start: () => "" }));
  if (type === "IMPPERMIT") add(text("establishments", ui(ENTRY_UI.establishmentsThePermitNames), { read: undefined, wide: true, ltr: true, start: () => "" }));
  // (a CITES permit names the species it is issued for and the Convention's appendix: the Convention's art. III–V)
  if (type === "CITES") add(text("species", ui(ENTRY_UI.speciesThePermitCovers), { read: undefined, wide: true, ltr: true, start: () => "" }),
    { key: "appendix", widget: "choice", label: ui(ENTRY_UI.appendixOfTheConvention), put: (v) => ({ appendix: (v || undefined) as Entered["appendix"] }),
      options: () => [{ value: "I", label: b("I") }, { value: "II", label: b("II") }, { value: "III", label: b("III") }] });
  if (PAPER.includes(type)) add(text("issuingBody", ui(ENTRY_UI.issuedBy), { start: () => "" }), ...(PAPER_RUNS_TO.includes(type) ? [day("validUntil", ui(ENTRY_UI.validUntil), { start: () => "" })] : []),
    // (a bank's licence names its BIC, confirmed with the company's identifiers on its papers page)
    ...(type === "BANKLIC" ? [{ key: "bic", widget: "text" as const, label: ui(ENTRY_UI.swiftCodeBic), read: "bic", confirmed: "papers" as const }] : []));
  if (CHARGES.includes(type)) {
    add(text("issuingBody", ui(type === "FREIGHT" ? ENTRY_UI.issuedByTheForwarderOr : ENTRY_UI.insurer), { start: () => "" }),
      currencyRow(type === "FREIGHT" ? amountNeed : undefined),
      num("total", ui(type === "FREIGHT" ? ENTRY_UI.freightCharged : ENTRY_UI.sumInsured), type === "FREIGHT" ? { need: amountNeed, empty: positive } : {}));
    // (a freight invoice for the whole route: the carriage on from the place of arrival in the Union, where it shows it
    // apart, which the customs value leaves out; value.ts freight)
    if (type === "FREIGHT") add({ key: "afterImport", widget: "number", label: () => freightAfterArrivalField, wide: true },
      // (an invoice for the whole truck, with other buyers' goods in it: the file pays the share its goods' weight is of it;
      // asked by road only, the truck's own carriage: an air or rail file's form named a truck, RA-140)
      { key: "truckKg", widget: "number", label: () => freightTruckField, wide: true, show: (c) => carried(c) === "land" });
    // (the voyage the insurance covers, and the day its cover takes effect: UCP 600 Art. 28(e), (f)(iii))
    if (type !== "FREIGHT") add(num("premium", ui(ENTRY_UI.premiumPaidIfItStates)),
      { key: "pol", widget: "port", label: ui(ENTRY_UI.voyageFrom), read: "pol" },
      { key: "pod", widget: "port", label: ui(ENTRY_UI.voyageTo), read: "pod", home: true },
      day("effective", ui(ENTRY_UI.coverEffectiveFromIfIt)));
  }
  if (type === "SETTLE") add(currencyRow(), num("total", ui(ENTRY_UI.amountSent)), text("payAccount", ui(ENTRY_UI.accountPaidIntoAsThe), { ltr: true, wide: true, start: () => "" }));
  if (type === "BANKADV") add(currencyRow(amountNeed),
    // (financed by the bank, its document is the trust receipt the importer signs)
    num("total", (c) => { const f = c.s ? financedBy(c.s) : undefined; return f === "trust_receipt" ? ENTRY_UI.amountOfTheTrustReceipt : ENTRY_UI.amountItAsks; }, { need: amountNeed, empty: positive }),
    day("validUntil", (c) => { const f = c.s ? financedBy(c.s) : undefined; return f === "trust_receipt" ? ENTRY_UI.loanRepaidByIfIt : c.s?.payment === "cad" && c.s.collection === "da" ? ENTRY_UI.toAcceptBy : ENTRY_UI.toPayBy; }, { start: () => "" }));
  // (the sum the draft orders paid, which the amount a collection asks is taken from)
  if (type === "BOE") add(currencyRow(amountNeed), num("total", ui(ENTRY_UI.amount), { need: amountNeed, empty: positive }));
  if (type === "LC") add(
    text("amendment", (c) => c.s && c.st && amendmentWaiting(c.st, c.s) ? ENTRY_UI.amendmentNumber : ENTRY_UI.amendmentNumberLeaveEmptyIf, { ltr: true, show: (c) => c.value.amendment !== undefined }),
    text("issuingBody", ui(ENTRY_UI.issuingBank), { start: () => "" }),
    currencyRow(amountNeed),
    num("total", ui(ENTRY_UI.amount), { need: amountNeed, empty: positive }),
    text("availableWith", ui(ENTRY_UI.availableWithTheBankIt), { start: () => "" }),
    { key: "availableBy", widget: "choice", label: ui(ENTRY_UI.honouredByField41a), read: "availableBy", unpicked: ENTRY_UI.notStated, put: (v) => ({ availableBy: (v || undefined) as Entered["availableBy"] }),
      options: () => [{ value: "payment", label: ENTRY_UI.byPayment }, { value: "deferred", label: ENTRY_UI.byDeferredPayment }, { value: "acceptance", label: ENTRY_UI.byAcceptance }, { value: "negotiation", label: ENTRY_UI.byNegotiation }, { value: "mixed", label: ENTRY_UI.byMixedPayment }] },
    num("tenorDays", ui(ENTRY_UI.daysToPayAfterFields42c)),
    { key: "tenorFrom", widget: "choice", label: ui(ENTRY_UI.daysRunFrom), read: "tenorFrom", unpicked: ENTRY_UI.notStated, put: (v) => ({ tenorFrom: (v || undefined) as Entered["tenorFrom"] }),
      options: () => [{ value: "bl", label: ENTRY_UI.fromTransportDocument }, { value: "invoice", label: ENTRY_UI.fromInvoice }, { value: "presentation", label: ENTRY_UI.fromPresentation }, { value: "sight", label: ENTRY_UI.fromSight }] },
    { key: "transferable", widget: "check", label: ui(ENTRY_UI.transferableField40a), read: "transferable" },
    { key: "rules", widget: "choice", label: ui(ENTRY_UI.applicableRulesField40e), read: "rules", ltr: true, put: (v) => ({ rules: v || undefined }),
      options: () => [{ value: "UCP LATEST VERSION", label: b("UCP LATEST VERSION") }, { value: "EUCP LATEST VERSION", label: b("EUCP LATEST VERSION") }, { value: "OTHR", label: ENTRY_UI.other }] },
    day("latestShipment", ui(ENTRY_UI.latestShipmentDate), { start: () => "" }),
    day("validUntil", ui(ENTRY_UI.expiry), { start: () => "", need: () => b("Enter the credit's expiry date.", "Укажите дату истечения аккредитива.") }),
    num("tolerance", ui(ENTRY_UI.toleranceOnTheAmountEither)),
    { key: "partials", widget: "choice", label: ui(ENTRY_UI.partialShipmentsField43p), read: "partials", unpicked: ENTRY_UI.notStatedAllowed, put: (v) => ({ partials: (v || undefined) as Entered["partials"] }),
      options: () => [{ value: "allowed", label: ENTRY_UI.allowed }, { value: "not allowed", label: ENTRY_UI.notAllowed }] },
    { key: "transship", widget: "choice", label: ui(ENTRY_UI.transshipmentField43t), read: undefined, unpicked: ENTRY_UI.notStatedAllowed, put: (v) => ({ transship: (v || undefined) as Entered["transship"] }),
      options: () => [{ value: "allowed", label: ENTRY_UI.allowed }, { value: "not allowed", label: ENTRY_UI.notAllowed }] },
    { key: "consigneeAsked", widget: "choice", label: ui(ENTRY_UI.consigneeTheCreditAsksFor), read: "consigneeAsked", id: "e-consignee-asked", unpicked: ENTRY_UI.notStated, put: (v) => ({ consigneeAsked: (v || undefined) as Entered["consigneeAsked"] }),
      options: () => [{ value: "order_issuing_bank", label: ENTRY_UI.toTheOrderOfThe }, { value: "issuing_bank", label: ENTRY_UI.theIssuingBank }, { value: "applicant", label: ENTRY_UI.theApplicantTheImporter }, { value: "order_shipper", label: ENTRY_UI.toTheShipperSOrder }] },
    num("presentationDays", () => presentationDaysWords()),
    num("cover", ui(ENTRY_UI.insuranceCoverItCallsFor)),
    { key: "calls", widget: "calls", label: ui(ENTRY_UI.other), read: "calls", place: "calls", start: () => [], need: () => b("Tick the documents the credit calls for.", "Отметьте документы, которые требует аккредитив.") });
  // what it covers: a certificate on the consignment its packages, weight and batches; one on equipment its models
  if (COVERS_GOODS.includes(type)) add(
    { key: "covers.packages", widget: "number", label: ui(ENTRY_UI.packages), place: "covers" },
    { key: "covers.netKg", widget: "number", label: ui(ENTRY_UI.netWeightKg), place: "covers", id: "c-net" },
    { key: "covers.batches", widget: "list", label: ui(ENTRY_UI.batches), place: "covers", placeholder: "B-2401, B-2402", ltr: true, ...(type === "HEALTH" || type === "VET" ? { hint: ENTRY_UI.goodToAddTheBatches } : {}) });
  if (type === "COA") add({ key: "covers.batches", widget: "list", label: ui(ENTRY_UI.batchesItCovers), place: "covers", placeholder: "B-2401, B-2402", ltr: true, start: () => [] });
  if (type === "DOCONF") add({ key: "covers.models", widget: "list", label: ui(ENTRY_UI.modelsItCovers), place: "covers", placeholder: "FW-AX3000, FW-AX3600", ltr: true, start: () => [] });
  // (a type approval covers every unit of the types it names: the goods' models are checked against them, 5j)
  // (which of the two documents it is: each has its own code in box 44, filing.ts box44Code; the sender says which)
  if (type === "TYPE") add({ key: "form", widget: "choice", label: ui(ENTRY_UI.whichDocument), unpicked: ENTRY_UI.notStated, put: (v) => ({ form: (v || undefined) as Entered["form"] }),
    options: () => [{ value: "otts", label: ENTRY_UI.vehicleTypeApproval }, { value: "sbkts", label: ENTRY_UI.vehicleDesignSafety }],
    need: () => b("Say whether it is the type approval (ОТТС) or the safety certificate of the design (СБКТС).", "Укажите, это одобрение типа (ОТТС) или свидетельство о безопасности конструкции (СБКТС).") });
  if (type === "TYPE") add({ key: "covers.models", widget: "list", label: ui(ENTRY_UI.modelsItApproves), place: "covers", placeholder: "FW-AX3000, FW-AX3600", ltr: true, start: () => [],
    need: () => b("List the models it approves.", "Перечислите одобренные им модели.") });
  // the marks printed on the packages: with each line's packages and weights the invoice stands for the packing list
  // (ТК ЕАЭС ст. 108), and they are the declaration's "marks and numbers"
  if (type === "INV") add(text("marks", ui(ENTRY_UI.shippingMarksAsPrintedOn), { ltr: true, placeholder: "GORIZONT / ST. PETERSBURG / 1-900", place: "after" }));
  return rows;
}

/** The rows the form shows now, as its file and its own fields have it. */
export const shownRows = (c: FieldCtx) => docFields(c.type).filter((r) => !r.confirmed && !r.kept && (!r.show || r.show(c)));
/** The fields the form hides on this file (an invoice's "made out to" off a credit, a bank nobody asks): what Autofill
 * read for one is dropped, never signed unseen by its sender (QA RD-18) */
export const hiddenRows = (c: FieldCtx) => docFields(c.type).filter((r) => !r.confirmed && !r.kept && r.show && !r.show(c)).map((r) => r.key);

/** What signing still needs, field by field, in the form's order: each row needed and empty, with what its sender is told. */
export function stillNeeded(c: FieldCtx): { key: string; say: Bi }[] {
  const out: { key: string; say: Bi }[] = [];
  for (const r of docFields(c.type)) {
    const say = r.need?.(c);
    if (say && (r.empty ?? blankish)(valueAt(c.value, r.key))) out.push({ key: r.key, say });
  }
  return out;
}

/**
 * The fields Sila's checks hold across a file's documents (engine.ts: the consignee, the number, the packages, the weights,
 * the plate and container, the date, the currency, the total, the terms of delivery), each with how a file's reading of it
 * is held against what the sender stated: a reference as its letters and figures alone, an amount to the cent, a day and a
 * currency exactly, an Incoterm by its rule and its place, a party as the company on the file. What a file reads sure
 * of these, otherwise than stated, stays on the document for customs to see (form-reading.ts readOtherwise; A3-02): the
 * reader's sure reading, the command that keeps it, its words and the signal are all made from this one table.
 */
export const HELD = { consigneeName: "party", number: "ref", plate: "ref", container: "ref", date: "day", currency: "code", incoterm: "incoterm",
  total: "amount", packages: "amount", grossKg: "amount", netKg: "amount" } as const;
export type HeldField = keyof typeof HELD;
/** and a goods line's, held by its place in the list of goods: its code by its digits */
export const HELD_LINE = { hs: "digits", qty: "amount", value: "amount", netKg: "amount" } as const;
export type HeldLineField = keyof typeof HELD_LINE;

/** What the reader reads of a type that its form doesn't show (the rows kept beside the goods lines): its sender never sees these, so only a sure reading may be kept. */
export const keptReads = (type: DocType): string[] => docFields(type).flatMap((r) => (r.kept && r.read ? [r.read] : []));

/** The fields the reader reads of a type, as its own names them (server/src/reader/fields.ts): every row it reads. */
export const readsOf = (type: DocType): string[] => [...new Set(docFields(type).flatMap((r) => (r.read ? [r.read] : [])))];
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
