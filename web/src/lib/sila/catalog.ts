import { HOME } from "./home";
import { spellOut } from "./spell";
import { eblOn } from "./env";
import { type Bi, listBi, lowerFirst, ruOf, lowerFirstRu } from "../i18n";
import { COUNTRIES } from "./countries";
import { LIBRARY } from "./library";
import type { Tone } from "../labels";
import { partyPapers, roleOf } from "./parties";
import { goodsRules } from "./regulation/checklist";
import { FTA_PROOF } from "./regulation/fta";
import { EMBARGO } from "./regulation/lists";
import type { Trigger } from "./regulation/trigger";
import { modeTerms } from "./mode-words";
import type { BlKind, CheckState, ChecklistItem, CooForm, DeclState, Doc, DocType, Goods, ItemState, Layer, Milestone, Mode, Org, OriginGroup, Payment, Profile, Question, Rule, Shipment, Stage } from "./types";
import { financeable } from "./types";
import { ENTRY_UI } from "./entry-ui";

// initials of a body spelled out the first time a text uses them (spell.ts)
const b = (en: string, ru?: string): Bi => ({ en: spellOut(en), ru });

/** Names for every document type, from the library (research/08 §3). */
/** The nth of a document a file asks several of ("Commercial invoice 2"): a further supplier's, numbered on the file. */
export const nthOf = (label: Bi, n: number): Bi => ({ en: `${label.en} ${n}`, ru: `${ruOf(label)} ${n}` });
export const DOC = Object.fromEntries(LIBRARY.map((e) => [e.type, { name: e.name, short: e.short }])) as Record<DocType, { name: Bi; short: Bi }>;

/**
 * A document as it is, where its own copy is shown (a bank's lists, a set's cover sheet): a document of origin by the
 * form its sender gave it (a certificate on form A, the exporter's declaration of origin, or a general certificate), which
 * needn't be the one the file's checklist asked for (a general certificate sent where form A was asked: the origin check
 * says what that means);
 * any other document as docOn names it. `t`: the type to name when there is no copy yet.
 */
/** A document of origin's name by its form, where it isn't the general certificate (DOC.COO). */
export const COO_FORM: Record<Exclude<CooForm, "general">, Bi> = {
  a: b("Certificate of origin, form A", "Сертификат о происхождении товара формы «А»"),
  declaration: b("Declaration of origin", "Декларация о происхождении товара"),
  agreement: b("Certificate of origin under a free trade agreement", "Сертификат о происхождении товара по соглашению о свободной торговле"),
};
/** A free trade agreement's certificate of origin by the form it sets, for goods of the partner's origin, as the file's
 * rule for it names it ("Certificate of origin, form EAV", O-COO-VN); undefined where the Union has none. */
export const ftaCooName = (country?: string): Bi | undefined => (country ? NAMED_RULES.get(`O-COO-${country}`) : undefined);
export function docAs(s: Parameters<typeof docOn>[0], d: { type: DocType; form?: Doc["form"] } | undefined, t: DocType = "OTHER"): Bi {
  // (a certificate not stated to be on form A is a general one, whatever the file asked for; one on an agreement's
  // form by the form it sets for the goods' country)
  // (a vehicle's type approval by which of its two documents it is, as its sender says: Obs-17i)
  if (d?.type === "TYPE" && (d.form === "otts" || d.form === "sbkts")) return d.form === "otts" ? ENTRY_UI.vehicleTypeApproval : ENTRY_UI.vehicleDesignSafety;
  if (d?.type === "COO") return d.form === "agreement" ? ftaCooName(s?.origin?.country) ?? COO_FORM.agreement : d.form === "a" || d.form === "declaration" ? COO_FORM[d.form] : DOC.COO.name;
  return docOn(s, d?.type ?? t);
}

/** A checklist item's document by the name its rule gives it (the certificate of origin on form A), else by its kind: what a
 * further supplier's copy of it is numbered from ("Certificate of origin, form A 2"). */
export const ruleName = (i: Pick<ChecklistItem, "type" | "rule">): Bi => (i.rule ? NAMED_RULES.get(i.rule) : undefined) ?? DOC[i.type].name;

/** The name a file's rules give a document of type `t` when every rule asking for one names it the same specific way
 * (the certificate of origin on form A); none when no rule names it, or two rules name it differently. */
function askedName(list: FileRow[] | undefined, t: DocType): Bi | undefined {
  // an agency's approval is named by the agency its row names ("Approval from the Ministry of Information, Engineering
  // Affairs Sector"), where the file asks for one; with several, each document by its own row (docNamed)
  if (t === "AGENCY") { const rows = list?.filter((i) => i.type === t && i.label) ?? []; return rows.length === 1 ? rows[0].label : undefined; }
  if (!list || t === "OTHER") return undefined;
  const named = [...new Set(list.filter((i) => i.type === t).map((i) => (i.rule ? NAMED_RULES.get(i.rule) : undefined) ?? null))];
  return named.length === 1 && named[0] ? named[0] : undefined;
}
// (filled once RULES is defined below)
const NAMED_RULES = new Map<string, Bi>();
/** A checklist row as a document's name on its file reads it. */
type FileRow = Pick<ChecklistItem, "type" | "rule"> & { label?: Bi; doc?: string };

/**
 * The importer's permits, approvals and undertakings for the goods themselves, which the authorities check before they
 * release them: one list for the file's steps ("Permits and approvals", process.ts) and for what customs uses (gov.ts).
 * (the undertaking not to dispose of chemicals goes with the customs declaration, the FCS's practice; run G,
 * 10 November: it sat among the supplier's documents and customs' list left it out)
 */
export const PERMIT_DOCS: DocType[] = ["COC", "TYPE", "IMPPERMIT", "REGCERT", "AGENCY"];

/** A document by its name and its number, "Certificate of conformity ЕАЭС RU С-CN.АБ12.В.01102"; by its name alone where it carries no number, never
 * "Inspection report : …" (run G, 10 November). */
export const docRef = (name: Bi, number?: string): Bi => (number?.trim() ? { en: `${name.en} ${number.trim()}`, ru: `${ruOf(name)} ${number.trim()}` } : name);

export type OnFile = (Pick<Shipment, "mode" | "billKind"> & { collection?: Shipment["collection"]; payment?: Shipment["payment"]; proformaServes?: true; bulk?: true; multimodal?: true; transit?: true; financing?: Shipment["financing"]; checklist?: FileRow[]; origin?: Pick<Shipment["origin"], "country"> }) | null | undefined;

/**
 * One document named on its file: as its type is (docOn), but an agency's approval by its own row, as a file asking
 * two agencies for theirs holds one row for each (the declaration sheet's permits, the checks' documents, the documents
 * attached one by one).
 */
export function docNamed(s: OnFile, d: { id: string; type: DocType; form?: Doc["form"] }, form: "name" | "short" = "name"): Bi {
  // (an agency's document, or one Sila doesn't know by its kind, by the name it was asked by)
  const own = d.type === "AGENCY" || d.type === "OTHER" ? s?.checklist?.find((i) => i.doc === d.id && i.label)?.label : undefined;
  // (a document of origin by its form: a declaration of origin is no certificate, box 44 and the lists say which it is;
  // manual run 18)
  if (!own && (d.type === "COO" || d.type === "TYPE") && d.form) return docAs(s as Parameters<typeof docAs>[0], d);
  return own ?? docOn(s, d.type, form);
}

/** The file's invoice is the supplier's proforma: goods of no commercial value, or goods paid on a proforma with no invoice of their own (Shipment.proformaServes, QA RL-09). */
export const invoiceIsProforma = (s?: null | { payment?: string; proformaServes?: true }) => s?.payment === "ncv" || !!s?.proformaServes;

/**
 * A document's name on a file, as the file was opened: by sea the transport document is the one the parties agreed on
 * it (a sea waybill is not a bill of lading), so every screen, e-mail and PDF names it the way the file does.
 */
export function docOn(s: OnFile, t: DocType, form: "name" | "short" = "name"): Bi {
  // the declaration goods that entered the Union elsewhere come on under is a transit declaration (ТК ЕАЭС ст. 142–144;
  // owner, 13 November)
  if (t === "ENTRYDECL" && s?.transit) return { en: "Transit declaration", ru: "Транзитная декларация" };
  // a document the file's rules ask for by its own name (a certificate of origin on form A) is named so wherever the file
  // names its type, the opening form's send-on list included (run D, 10 November: "EAEU certificate of origin" in the list
  // of what the shipment needs, "Certificate of origin" in the list of what goes to the broker, on one screen)
  const asked = askedName(s?.checklist, t);
  if (asked) return asked;
  if (s?.mode === "sea" && s.billKind === "swb" && (t === "BL" || t === "EBL")) return DOC.SWB[form];
  // an electronic bill by its own name, as the parties agreed it, wherever the file names its bill (manual run 11: the
  // row, the opening form's list and the documents for the bank read «Коносамент» on an eBL file)
  if (s?.mode === "sea" && s.billKind === "ebl" && t === "BL") return DOC.EBL[form];
  // an eBL the line replaced with paper originals: the file runs on the paper bill, and the sheet, box 44 and the lists
  // name the bill of lading (its code, 02011, is the same; audit R2-76: «eBL» on the sheet after the switch to paper)
  if (s?.mode === "sea" && s.billKind === "paper" && t === "EBL") return DOC.BL[form];
  // bulk on a chartered vessel: the bill of lading is subject to the charter party (UCP 600 Art. 22)
  // by road or rail under one bill from origin: whatever form the forwarder issues it on (FIATA's FBL, usually)
  if (s?.multimodal && t === "FBL") return form === "short" ? { en: "Multimodal B/L", ru: "Мультимодальный коносамент" } : { en: "Multimodal bill of lading", ru: "Мультимодальный коносамент" };
  if (s?.mode === "sea" && s.bulk && t === "BL") return form === "short" ? { en: "Charter party B/L", ru: "Чартерный коносамент" } : { en: "Charter party bill of lading", ru: "Чартерный коносамент" };
  // the bank, having paid under its credit, releases the goods against the importer's trust receipt: that is the document
  // it sends (bank.ts requestName)
  // (as bank.ts financedBy: under a credit, or a collection against payment)
  const fin = t === "BANKADV" && s && financeable(s) && financingGranted(s) ? financingKind(s) : undefined;
  if (fin === "trust_receipt") return { en: "Drawdown request", ru: "Заявление на выдачу транша" };
  // the bank's request to the importer is for acceptance of the draft under documents against acceptance
  if (t === "BANKADV" && s?.payment === "cad" && s.collection === "da") return form === "short" ? { en: "Request for acceptance", ru: "Требование об акцепте" } : { en: "Bank's request for acceptance", ru: "Требование банка об акцепте" };
  // goods of no commercial value come with no sale's invoice: the supplier's proforma invoice states their value for customs
  if (t === "INV" && invoiceIsProforma(s)) return form === "short" || s?.payment !== "ncv" ? { en: "Proforma invoice", ru: "Проформа-инвойс" } : { en: "Proforma invoice (no commercial value)", ru: "Проформа-инвойс (без коммерческой ценности)" };
  return DOC[t]?.[form] ?? { en: t };
}
/**
 * Several documents of one type on a file, named once: a transport document covering several suppliers' invoices, each
 * with its packing list and certificate of origin (actions.ts addInvoice). One of them is named as docOn names it.
 */
const PLURAL: Partial<Record<DocType, { name: Bi; short: Bi }>> = {
  INV: { name: { en: "Commercial invoices", ru: "Коммерческие инвойсы" }, short: { en: "Invoices", ru: "Инвойсы" } },
  PL: { name: { en: "Packing lists", ru: "Упаковочные листы" }, short: { en: "Packing lists", ru: "Упаковочные листы" } },
  COO: { name: { en: "Certificates of origin", ru: "Сертификаты о происхождении" }, short: { en: "Certificates of origin", ru: "Сертификаты о происхождении" } },
};
export function docsNamed(s: Parameters<typeof docOn>[0], t: DocType, n: number, form: "name" | "short" = "name"): Bi {
  if (n < 2) return docOn(s, t, form);
  if (t === "INV" && invoiceIsProforma(s)) return { en: "Proforma invoices", ru: "Проформы-инвойсы" };
  return PLURAL[t]?.[form] ?? docOn(s, t, form);
}
/**
 * Checklist items named in a list: each by its document's name on the file, several of one kind once and in the plural
 * ("Commercial invoices"), so a list never names one document twice running (release run 302: "Commercial invoice ·
 * Commercial invoice" on a file with two suppliers' invoices). A document asked by name, or one Sila doesn't know by its
 * kind, keeps its own name. Every list of a file's documents in a sentence or a row takes its names from here.
 */
export function itemsNamed(s: Parameters<typeof docOn>[0], items: Pick<ChecklistItem, "type" | "label" | "question">[], form: "name" | "short" = "name"): Bi[] {
  const own = (i: (typeof items)[number]) => i.type === "OTHER" || fromQuestion(i) || !DOC[i.type];
  const out: Bi[] = [], done = new Set<DocType>();
  for (const i of items) {
    if (own(i)) { if (!out.some((x) => x.en === i.label.en)) out.push(i.label); continue; }
    if (done.has(i.type)) continue;
    done.add(i.type);
    out.push(docsNamed(s, i.type, items.filter((x) => x.type === i.type && !own(x)).length, form));
  }
  return out;
}

/**
 * What a question on a file is found by in the officers' and brokers' questions lists: the file, its goods and
 * invoice, the document asked about, the question, its answer and the conversation after it, in both languages.
 */
export const questionTexts = (s: Pick<Shipment, "id" | "goods" | "refs" | "mode" | "billKind" | "collection" | "payment">, q: Question): (string | Bi | undefined)[] => [
  s.id, s.goods, s.refs.invoice, q.text, questionAnswer(q)?.text,
  ...(q.type ? [docOn(s, q.type, "short"), docOn(s, q.type)] : []),
  ...(questionThread(q) ?? []).map((m) => m.text),
];
/** The file's bill as a sentence names it (lower case in English): a sea waybill when that is what was agreed. */
export const billOn = (s: (Pick<Shipment, "mode" | "billKind"> & { bulk?: true; multimodal?: true }) | null | undefined): Bi =>
  s?.mode === "sea" && s.billKind === "swb" ? { en: "sea waybill", ru: "морская накладная" }
    : s?.mode === "sea" && s.bulk ? { en: "charter party bill of lading", ru: "чартерный коносамент" }
    : s?.multimodal ? { en: "multimodal bill of lading", ru: "мультимодальный коносамент" } : { en: "bill of lading", ru: "коносамент" };

/**
 * A company's own papers: kept on its account, never a shipment's documents. A Russian company is in the state register
 * once (its ЕГРЮЛ record, which customs reads by its ОГРН and ИНН), so a shipment doesn't carry them; the checks and the
 * declaration sheet read them from the account.
 */
export const PAPER_TYPES: DocType[] = ["CR", "SIG", "CBL", "EXTRACT", "UBO", "AUTH", "BANKLIC", "SHIPAGENT", "AGENTAPPT", "CARRIAGE"];
/** The papers that run to a date: a power of attorney or an appointment of the head (to the term it names, ГК РФ ст. 186),
 *  a ship agency's and a carrier's appointment of its agent (to the contract's term). The others run with no term: an
 *  ЕГРЮЛ extract (dated the day it was issued), the entry in the register of customs representatives (kept until customs
 *  strikes it off), the Bank of Russia's licence, a foreign registry's extract, the beneficial owners' details, the terms of
 *  carriage. A term is asked only for these. */
export const PAPER_RUNS_TO: DocType[] = ["SIG", "AUTH", "SHIPAGENT", "AGENTAPPT"];
/** The certificates that go with the consignment as originals for the body at the border post: the exporting country's
 * veterinary certificate (Решение КТС № 317, the Regulation on veterinary control) and phytosanitary certificate
 * (Решение Совета ЕЭК № 157), which Россельхознадзор checks against the goods. */
export const ORIGINAL_CERTS: DocType[] = ["VET", "PHYTO"];
/**
 * Documents issued in the exporting country about the goods or their shipment. Customs or an agency can ask for one the
 * file doesn't list yet (a certificate of analysis, a fumigation certificate): the question goes to the exporter.
 */
export const FROM_ABROAD: DocType[] = ["EXPORTDECL", "HEALTH", "PHYTO", "VET", "HALAL", "DOCONF", "SDS", "COA", "FUMIGATION", "INSPECTION", "FREESALE", "CITES"];
/**
 * The papers a company gives to be verified, as its role asks them (parties.ts partyPapers): an importer its state
 * registration (its ЕГРЮЛ extract, the Federal Tax Service) and the authority of whoever signs for it; a customs
 * representative those and its entry in the register of customs representatives (the FCS); a carrier, a ship agent and a bank what
 * their role adds. Government bodies and Sila give none.
 */
export const papersFor = (o: Pick<Org, "kind" | "country" | "profile" | "carrier">): DocType[] => {
  const role = roleOf(o);
  return role ? partyPapers(role, o.country) : [];
};

export const MILESTONE: Record<Milestone, { label: Bi; hint: Bi }> = {
  before_shipping: { label: b("Before shipping", "До отгрузки"), hint: b("from the exporter, before the goods leave", "от экспортера, до отправки товаров") },
  before_arrival: { label: b("Before arrival", "До прибытия"), hint: b("before the goods reach the Union", "до прибытия товаров") },
  before_declaration: { label: b("Before declaration", "До декларирования"), hint: b("before the broker files in the customs system", "до подачи таможенным представителем в таможенной системе") },
  before_release: { label: b("Before release", "До выпуска"), hint: b("after the declaration, before customs releases the goods", "после декларации, до выпуска товаров таможней") },
  after_arrival: { label: b("After arrival", "После прибытия"), hint: b("by the 20th of the month after the goods are taken on the books", "до 20-го числа месяца, следующего за месяцем принятия товаров на учет") },
};
export const MILESTONES: Milestone[] = ["before_shipping", "before_arrival", "before_declaration", "before_release", "after_arrival"];
/** When a document is due, in words, as its milestone has it: none for the proforma, which the seller issues on accepting
 *  the order and no rule times (the owner's decision A1). */
export const dueWords = (it: { type: DocType; due: Milestone }): Bi | undefined => (it.type === "PROFORMA" ? undefined : MILESTONE[it.due].label);

export const ITEM_STATE: Record<ItemState, { label: Bi; tone: Tone }> = {
  to_submit: { label: b("To be submitted", "Ожидается"), tone: "neutral" },
  in_review: { label: b("To confirm", "К подтверждению"), tone: "info" },
  checked: { label: b("Checked", "Проверено"), tone: "ok" },
  needs_correction: { label: b("Needs correction", "Требует исправления"), tone: "bad" },
};
export const OVERDUE = { label: b("Overdue", "Не представлен в срок"), tone: "warn" as Tone };

export const STAGE: Record<Stage, { label: Bi; tone: Tone; hint: Bi }> = {
  collecting: { label: b("Collecting documents", "Сбор документов"), tone: "info", hint: b("Checklist items still to be submitted", "Позиции перечня, которые еще нужно представить") },
  problems: { label: b("Problems to fix", "Требуются исправления"), tone: "bad", hint: b("A document failed a check or was returned", "Документ не прошел проверку или был возвращен") },
  held: { label: b("Held", "Под запретом"), tone: "bad", hint: b("A body's ban covers these goods: only that body lifts it", "Товары подпадают под запрет органа: снять его может только этот орган") },
  ready: { label: b("Ready to declare", "Готово к декларированию"), tone: "ok", hint: b("Every document is in and checked", "Все документы получены и проверены") },
  declared: { label: b("Declaration approved", "Декларация утверждена к подаче"), tone: "mark", hint: b("Approved by the authorised signatory; filed in the customs system from the declaration sheet", "Утверждена таможенным представителем; подается в таможенную систему по проекту декларации") },
  cancelled: { label: b("Cancelled", "Отменено"), tone: "neutral", hint: b("Cancelled before it was declared", "Отменено до декларирования") },
};
export const STAGES: Stage[] = ["collecting", "problems", "ready"];
/** A stage by its name, the declaration's by what has happened: approved by the authorised signatory until it is filed in
 * the customs system, declared once it is. */
export const stageName = (s: Pick<Shipment, "declaration">, k: Stage): Bi =>
  k === "declared" && releaseOf(s) ? b("Released", "Выпущено")
    : k === "declared" && declStage(s) !== "approved" ? b("Declared", "Задекларировано") : STAGE[k].label;

export const CHECK_STATE: Record<CheckState, { label: Bi; tone: Tone }> = {
  pass: { label: b("Pass", "Пройдена"), tone: "ok" },
  warn: { label: b("Review", "Требует внимания"), tone: "warn" },
  fail: { label: b("Fail", "Не пройдена"), tone: "bad" },
  pending: { label: b("Waiting for documents", "Ожидаются документы"), tone: "neutral" },
};

export const DECL_STATE: Record<DeclState, { label: Bi; tone: Tone }> = {
  not_ready: { label: b("Not ready", "Не готова"), tone: "neutral" },
  draft: { label: b("Prepared, awaiting approval", "Подготовлена, ожидает утверждения"), tone: "info" },
  approved: { label: b("Approved, to key into the customs system", "Утверждена к подаче в таможенную систему"), tone: "info" },
  filed: { label: b("Filed in the customs system", "Подана в таможенную систему"), tone: "mark" },
  audited: { label: b("Checked by customs", "Проверена таможней"), tone: "mark" },
  released: { label: b("Released", "Товары выпущены"), tone: "ok" },
};

export const MODE: Record<Mode, Bi> = { sea: b("Sea", "Море"), air: b("Air", "Воздух"), land: b("Land", "Автотранспорт"), rail: b("Rail", "Железная дорога") };
/** The mode at the border in the EAEU's classifier of modes of transport (Решение КТС № 378, приложение 3), as the
 * declaration's box 25 states it: its name and code. */
export const MODE_CLASS: Record<Mode, { code: string; name: Bi }> = {
  sea: { code: "10", name: b("Sea transport", "Морской транспорт") }, rail: { code: "20", name: b("Rail transport", "Железнодорожный транспорт") },
  land: { code: "30", name: b("Road transport", "Автомобильный транспорт") }, air: { code: "40", name: b("Air transport", "Воздушный транспорт") },
};
/** How the goods travel, as a route says it: by sea to a port abroad and on by truck under one multimodal bill is "Sea and
 * land", never "Land" alone; the mode at the border, as the declaration states it, stays the file's (MODE). Manual run
 * 8, M119: the supplier's order read "Land from China to Zabaikalsk border". */
export const travelsBy = (s: { mode: Mode; multimodal?: boolean; post?: string }): Bi => (s.post && onByRail({ mode: s.mode, post: s.post }) ? b("Sea and rail", "Море и железная дорога") : !s.multimodal ? MODE[s.mode] : b("Sea and land", "Море и автотранспорт"));
/** How the goods travel, as a sentence says it ("by sea"). */
export const MODE_WAY: Record<Mode, Bi> = { sea: b("by sea", "морем"), air: b("by air", "воздухом"), land: b("by road", "автомобильным транспортом"), rail: b("by rail", "железнодорожным транспортом") };
/** Who issues the delivery order at arrival, by mode: the line's shipping agent at the port. By air the terminal, a
 * temporary storage warehouse, hands the goods out itself on customs' electronic notice of their release, once its
 * charges are paid, to the consignee on the air waybill or its representative under a power of attorney (Moscow Cargo's
 * rules for receiving cargo at Sheremetyevo, ТК ЕАЭС ст. 102); by land the truck delivers to the consignee. Neither has
 * an agent at arrival. */
export const AGENT_NAME: Record<"sea" | "air", Bi> = { sea: modeTerms("sea").theAgent, air: modeTerms("air").theAgent };
// (an airline's cargo agent was asked for a delivery order at the airport, as in the Gulf: 29 November)
export const hasAgent = (m: Mode): m is "sea" => m === "sea";
/** The agent at arrival is still to be named on this file: none is, or the line stands in for it, asked for the delivery
 * order on the request for its bill until the bill names its agent at the port (actions.ts askLine). The bill's form
 * offers the agent while it is (demo-3 run, 1 December: a line's bill named no agent, so the line had to issue the
 * delivery order its agent at the port issues). */
export const agentToName = (s: Pick<Shipment, "mode" | "agent" | "line"> & Partial<Pick<Shipment, "agentOnBill">>): boolean => hasAgent(s.mode) && (!s.agent || (s.agent === s.line && !s.agentOnBill));
/** Goods carried overland, by road or rail: the carrier hands them to the consignee its consignment note names, the
 * truck at the border or the station of destination (CMR art. 13; СМГС ст. 26), on the bank's release where a bank is
 * the consignee. No delivery order, no agent at arrival. */
export const overland = (m: Mode) => m === "land" || m === "rail";
/**
 * Who issues the delivery order at arrival, by role: the carrier's agent (the line's shipping agent at a port, the
 * airline's cargo agent at the airport) or, under a forwarder's house bill, the forwarder's own agent there, which takes
 * the goods from the carrier against the master bill and releases them against the house bill (engine.ts underHouseBill).
 */
export const agentName = (m: Mode, house = false): Bi => (house
  // (by road, the carrier's agent where the goods cross: no port to name)
  ? (m === "air" ? b("the forwarder's agent at the airport", "агент экспедитора в аэропорту") : m === "land" || m === "rail" ? modeTerms(m).theAgent : b("the forwarder's agent at the port", "агент экспедитора в порту"))
  : AGENT_NAME[m === "air" ? "air" : "sea"]);
/** The agent's role on a file, as a party list names it: the line's shipping agent at a port, the airline's cargo agent at the airport. */
/** The carrier's agent where the goods arrive, by mode (mode-words.ts: one vocabulary). */
export const agentRole = (m: Mode): Bi => modeTerms(m).agent;

/**
 * The kinds of package goods are counted in, by their UN/ECE Recommendation 21 codes (the codes customs declarations
 * use), with the words packing lists print for each (a Turkish e-Fatura's "Koli", a Chinese list's "箱": audit 3 TF-03).
 */
export const PACKAGE_KINDS: Record<string, { name: Bi; words: RegExp }> = {
  CT: { name: b("Cartons", "Картонные коробки"), words: /^(cartons?|cartoons?|ctns?|cnt?s|koli|koliler|纸箱|箱|كرتون|كراتين|كرتونة)$/ },
  BX: { name: b("Boxes", "Коробки"), words: /^(box|boxes|bx|bxs|kutu|kutular|盒|صندوق|صناديق)$/ },
  CS: { name: b("Cases", "Ящики"), words: /^(cases?|cs|css)$/ },
  PX: { name: b("Pallets", "Поддоны"), words: /^(pallets?|plts?|pll|pal|palet|paletler|托盘|托|منصة|منصات|طبلية|طبليات)$/ },
  SI: { name: b("Skids", "Салазки"), words: /^skids?$/ },
  BG: { name: b("Bags", "Мешки"), words: /^(bags?|bg|bgs|torba|torbalar|袋|كيس|أكياس)$/ },
  SA: { name: b("Sacks", "Мешки (кули)"), words: /^(sacks?|çuval|çuvallar|شوال|شوالات)$/ },
  JB: { name: b("Jumbo bags", "Биг-бэги"), words: /^(jumbo bags?|big bags?|bulk bags?|fibcs?)$/ },
  DR: { name: b("Drums", "Бочки"), words: /^(drums?|drm|drms|برميل|براميل)$/ },
  BA: { name: b("Barrels", "Деревянные бочки"), words: /^(barrels?|brls?)$/ },
  WA: { name: b("Intermediate bulk containers", "Контейнеры средней грузоподъемности для массовых грузов"), words: /^(ibcs?|ibc totes?|totes?)$/ },
  CR: { name: b("Crates", "Решетчатые ящики"), words: /^(crates?|crt|crts|قفص|أقفاص)$/ },
  BL: { name: b("Bales", "Кипы"), words: /^(bales?|بالة|بالات)$/ },
  BE: { name: b("Bundles", "Связки"), words: /^(bundles?|bdls?|bndls?|حزمة|حزم)$/ },
  RO: { name: b("Rolls", "Рулоны"), words: /^(rolls?|لفة|لفائف)$/ },
  RL: { name: b("Reels", "Катушки"), words: /^(reels?|بكرة|بكرات)$/ },
  CL: { name: b("Coils", "Бухты"), words: /^coils?$/ },
  TN: { name: b("Tins", "Жестяные банки"), words: /^tins?$/ },
  CA: { name: b("Cans", "Банки"), words: /^cans?$/ },
  TB: { name: b("Tubs", "Пластиковые контейнеры"), words: /^tubs?$/ },
  JR: { name: b("Jars", "Стеклянные банки"), words: /^jars?$/ },
  BO: { name: b("Bottles", "Бутылки"), words: /^(bottles?|btls?|زجاجة|زجاجات)$/ },
  PC: { name: b("Parcels", "Посылки"), words: /^parcels?$/ },
  // (and the Turkish "kap", a package of any kind, as a Turkish carrier's CMR counts them: "48 KAP")
  // (and "CLL", colli, as a European or Turkish carrier's CMR counts them: "48 CLL")
  PK: { name: b("Packages", "Упаковки"), words: /^(packages?|pkgs?|pks?|packs?|kap|cll|colli|طرد|طرود|عبوة|عبوات)$/ },
  NE: { name: b("Unpacked", "Без упаковки"), words: /^(unpacked|loose|nude)$/ },
};

/** The kind of package a word on a document names ("CTNS", "Pallets", "carton"), if it names one. */
export function packageKindOf(word: string): string | undefined {
  const w = word.trim().toLowerCase().replace(/[.:]$/, "").replace(/\s+/g, " ");
  if (!w) return undefined;
  if (PACKAGE_KINDS[w.toUpperCase()] && w.length === 2) return w.toUpperCase();
  return Object.entries(PACKAGE_KINDS).find(([, k]) => k.words.test(w))?.[0];
}

/** "900 cartons": a count of packages, with their kind when known. */

/** What each of a company's numbers is called where a page shows it: the number's own name, never the paper that states
 *  it (the OGRN read "State registration (USRLE extract)" on three pages: by-hand review, 29 November). */
export const COMPANY_NUMBER = {
  cr: b("Primary state registration number (OGRN)", "ОГРН"),
  customsCode: b("Taxpayer number (INN)", "ИНН"),
} as const;

export const PROFILE: Record<Profile, Bi> = {
  importer: b("Importer", "Импортер"),
  exporter: b("Exporter", "Экспортер"),
  forwarder: b("Forwarder", "Экспедитор"),
};

export { carriesPastArrival, carriesToArrival, INCOTERM_RULES, INCOTERMS, incotermOf, insuranceInPrice, insuredToArrival, sellerCarries, termsOf } from "./incoterms";
import { INCOTERM_RULES, INCOTERMS, incotermOf } from "./incoterms";
import { fromQuestion, questionAnswer, questionThread } from "./rows";
import { declStage, releaseOf } from "./declared";
import { financingGranted, financingKind } from "./money";

/**
 * Russia's customs posts Sila serves: how goods arrive at each, and (a road crossing) the neighbour it faces. Each post
 * by the classifier of customs bodies (КТО, ЕК 054, the EAEU's register of reference data, nsi.eaeunion.org, dictionary
 * 2054): its eight-digit code, its name, and the customs office above it (the same code ending 000), as in force on
 * 23 November 2026 (`scripts/customs/kto.py` checks every post against it); the time zone its days count in; its place
 * by UN/LOCODE. A seaport's post here is the electronic declaration centre (ЦЭД) of its region; which centre registers a
 * declaration customs' system decides at registration (declared.ts registeringPost).
 */
// (`customs`: customs at the post as a party, its one name in every list and sentence)
const post = (en: string, ru: string) => b(en, ru);
export const POSTS: Record<string, { name: Bi; customs: Bi; mode: Mode; pilot: boolean;
  /** who carries out the veterinary and quarantine phytosanitary control at the post, where Rosselkhoznadzor's list of border
   * posts says it is carried out there: its own service (fsvps), or customs' officials (fts: the posts of the Vladivostok free
   * port, 212-ФЗ ст. 22 ч. 2, and those of Government Order No. 1255-р, in force from 1 September 2025); none at a post inland */
  sanitary?: "fsvps" | "fts"; code: string; parent: Bi; zone: string; locode?: string; faces?: string;
  /** a crossing's other countries of dispatch: those whose roads or railways reach Russia through its neighbour (Turkey's
   * and Iran's trucks through Georgia at Verkhny Lars, China's trains through Mongolia at Naushki); goods leaving from
   * any other country come in at another crossing, or by way of a member state to a post inland (postTakes) */
  through?: readonly string[];
  /** the posts of actual control a port's goods are at, by the warehouse they are kept in (the customs house's posts at
   * the port, in the classifier of customs bodies КТО, ЕК 054, nsi.eaeunion.org dictionary 2054, read 1 December 2026): set
   * where the post above is an electronic declaration centre, which is where the declaration is filed and not where the
   * goods are (box 30; L6-05, В-20) */
  controls?: { customs: Bi; code: string }[];
  /** a post inland: the goods come to it in customs transit from where they entered the Union (ТК ЕАЭС ст. 142 п. 3
   * подп. 2, ст. 143–145): by rail to a station of destination, by a crossing in the Far East or through Kazakhstan; by
   * road from the border, through Belarus from the European Union's states, or from a crossing in the Caucasus */
  inland?: true;
  /** a station inland, as a sea file names it: the goods come on to it by rail from the port they were unloaded at (postBy) */
  bySea?: Bi }> = {
  spb: { name: post("Big Port of Saint Petersburg", "Большой порт Санкт-Петербург"), customs: post("Baltic customs post (electronic declaration centre)", "Балтийский таможенный пост (центр электронного декларирования)"), mode: "sea", pilot: true, sanitary: "fsvps", code: "10228020", parent: post("North-Western Electronic Customs", "Северо-Западная электронная таможня"), zone: "Europe/Moscow", locode: "RULED",
    controls: [post("Kronshtadt customs post", "Кронштадтский таможенный пост"), post("Shkiperskiy customs post", "Шкиперский таможенный пост"), post("Turukhtannyy customs post", "Турухтанный таможенный пост"),
      post("Lesnoy Port customs post", "Таможенный пост Лесной порт"), post("Gavan customs post", "Таможенный пост Гавань"), post("Bronka customs post", "Таможенный пост Бронка"), post("Ust-Luga customs post", "Усть-Лужский таможенный пост")]
      .map((customs, i) => ({ customs, code: ["10216020", "10216050", "10216100", "10216110", "10216120", "10216160", "10216180"][i] })) },
  novorossiysk: { name: post("Port of Novorossiysk", "Морской порт Новороссийск"), customs: post("Novorossiysk customs post (electronic declaration centre)", "Новороссийский таможенный пост (центр электронного декларирования)"), mode: "sea", pilot: false, sanitary: "fsvps", code: "10323020", parent: post("Southern Electronic Customs", "Южная электронная таможня"), zone: "Europe/Moscow", locode: "RUNVS",
    controls: [post("Novorossiysk western customs post", "Новороссийский западный таможенный пост"), post("Novorossiysk central customs post", "Новороссийский центральный таможенный пост"), post("Novorossiysk south-eastern customs post", "Новороссийский юго-восточный таможенный пост")]
      .map((customs, i) => ({ customs, code: ["10317090", "10317100", "10317110"][i] })) },
  vladivostok: { name: post("Port of Vladivostok", "Морской порт Владивосток"), customs: post("Vladivostok Seaport customs post", "Таможенный пост Морской порт Владивосток"), mode: "sea", pilot: false, sanitary: "fts", code: "10702030", parent: post("Vladivostok Customs", "Владивостокская таможня"), zone: "Asia/Vladivostok", locode: "RUVVO" },
  vostochny: { name: post("Port of Vostochny", "Морской порт Восточный"), customs: post("Vostochny Seaport customs post", "Таможенный пост Морской порт Восточный"), mode: "sea", pilot: false, code: "10714040", parent: post("Nakhodka Customs", "Находкинская таможня"), zone: "Asia/Vladivostok" },
  nakhodka: { name: post("Port of Nakhodka", "Морской порт Находка"), customs: post("Nakhodka Seaport customs post", "Таможенный пост Морской порт Находка"), mode: "sea", pilot: false, code: "10714060", parent: post("Nakhodka Customs", "Находкинская таможня"), zone: "Asia/Vladivostok" },
  airport: { name: post("Sheremetyevo Airport", "Аэропорт Шереметьево"), customs: post("Sheremetyevo Airport customs post (cargo)", "Таможенный пост Аэропорт Шереметьево (грузовой)"), mode: "air", pilot: false, sanitary: "fsvps", code: "10005020", parent: post("Sheremetyevo Customs", "Шереметьевская таможня"), zone: "Europe/Moscow", locode: "RUSVO" },
  vnukovo: { name: post("Vnukovo Airport", "Аэропорт Внуково"), customs: post("Vnukovo Airport customs post (cargo)", "Таможенный пост Аэропорт Внуково (грузовой)"), mode: "air", pilot: false, code: "10001020", parent: post("Vnukovo Customs", "Внуковская таможня"), zone: "Europe/Moscow" },
  domodedovo: { name: post("Domodedovo Airport", "Аэропорт Домодедово"), customs: post("Domodedovo Airport customs post (cargo)", "Таможенный пост Аэропорт Домодедово (грузовой)"), mode: "air", pilot: false, code: "10002010", parent: post("Domodedovo Customs", "Домодедовская таможня"), zone: "Europe/Moscow" },
  pulkovo: { name: post("Pulkovo Airport", "Аэропорт Пулково"), customs: post("Pulkovo Airport customs post", "Таможенный пост Аэропорт Пулково"), mode: "air", pilot: false, code: "10221020", parent: post("Pulkovo Customs", "Пулковская таможня"), zone: "Europe/Moscow" },
  tolmachevo: { name: post("Tolmachevo Airport", "Аэропорт Толмачево"), customs: post("Tolmachevo Airport customs post", "Таможенный пост Аэропорт Толмачево"), mode: "air", pilot: false, code: "10609060", parent: post("Novosibirsk Customs", "Новосибирская таможня"), zone: "Asia/Novosibirsk" },
  // the Caspian ports, for goods by sea from Iran, Turkmenistan, Azerbaijan and Kazakhstan's ports (QA CA-02)
  astrakhan: { name: post("Port of Astrakhan", "Морской порт Астрахань"), customs: post("Astrakhan customs post", "Астраханский таможенный пост"), mode: "sea", pilot: false, sanitary: "fsvps", code: "10311020", parent: post("Astrakhan Customs", "Астраханская таможня"), zone: "Europe/Astrakhan", locode: "RUASF" },
  olya: { name: post("Port of Olya", "Морской порт Оля"), customs: post("Port of Olya customs post", "Таможенный пост Морской порт Оля"), mode: "sea", pilot: false, sanitary: "fsvps", code: "10311070", parent: post("Astrakhan Customs", "Астраханская таможня"), zone: "Europe/Astrakhan", locode: "RUOYA" },
  makhachkala: { name: post("Makhachkala Sea Trade Port", "Морской торговый порт Махачкала"), customs: post("Makhachkala Sea Trade Port customs post", "Таможенный пост Морской торговый порт Махачкала"), mode: "sea", pilot: false, sanitary: "fsvps", code: "10801050", parent: post("Dagestan Customs", "Дагестанская таможня"), zone: "Europe/Moscow", locode: "RUMCX" },
  // the road crossings, each with the neighbour it faces and the countries whose trucks reach it through that neighbour:
  // China at Pogranichny (Primorye) and Kani-Kurgan (the Blagoveshchensk–Heihe bridge); Georgia at Verkhny Lars, and
  // Turkey and Iran through it; Azerbaijan at Yarag-Kazmalyar (its post is Magaramkent's), and Iran through it on the
  // North–South corridor. No crossing with Finland, Norway, the Baltic states or Poland is open to goods (Finland's
  // road crossings closed since 2023, the railway's by Распоряжение Правительства РФ от 30.06.2026 № 1674-р, QA CW-05):
  // goods from there come through Belarus to a post inland. Road goods are declared at the post they enter by, after the
  // preliminary information (ПИ) the carrier gives before arriving, or at a post inland after customs transit
  pogranichny: { name: post("Pogranichny road crossing", "МАПП Пограничный"), customs: post("Pogranichny road crossing customs post", "Таможенный пост МАПП Пограничный"), mode: "land", pilot: false, sanitary: "fts", code: "10716060", parent: post("Ussuriysk Customs", "Уссурийская таможня"), zone: "Asia/Vladivostok", faces: "CN" },
  zabaikalsk_road: { name: post("Zabaikalsk road crossing", "МАПП Забайкальск"), customs: post("Zabaikalsk road crossing customs post", "Таможенный пост МАПП Забайкальск"), mode: "land", pilot: false, code: "10719110", parent: post("Chita Customs", "Читинская таможня"), zone: "Asia/Chita", faces: "CN" },
  kraskino: { name: post("Kraskino road crossing", "МАПП Краскино"), customs: post("Kraskino road crossing customs post", "Таможенный пост МАПП Краскино"), mode: "land", pilot: false, code: "10716100", parent: post("Ussuriysk Customs", "Уссурийская таможня"), zone: "Asia/Vladivostok", faces: "CN" },
  poltavka: { name: post("Poltavka road crossing", "ДАПП Полтавка"), customs: post("Poltavka road crossing customs post", "Таможенный пост ДАПП Полтавка"), mode: "land", pilot: false, code: "10716030", parent: post("Ussuriysk Customs", "Уссурийская таможня"), zone: "Asia/Vladivostok", faces: "CN" },
  kyakhta: { name: post("Kyakhta road crossing", "МАПП Кяхта"), customs: post("Kyakhta road crossing customs post", "Таможенный пост МАПП Кяхта"), mode: "land", pilot: false, code: "10718030", parent: post("Buryat Customs", "Бурятская таможня"), zone: "Asia/Irkutsk", faces: "MN", through: ["CN"] },
  kani_kurgan: { name: post("Kani-Kurgan road crossing", "МАПП Кани-Курган"), customs: post("Kani-Kurgan road crossing customs post", "Таможенный пост МАПП Кани-Курган"), mode: "land", pilot: false, sanitary: "fsvps", code: "10703200", parent: post("Khabarovsk Customs", "Хабаровская таможня"), zone: "Asia/Yakutsk", faces: "CN" },
  // the rail crossings: China at Zabaikalsk (Manzhouli) and Pogranichny (Grodekovo, from Suifenhe), Mongolia at Naushki;
  // and the stations of Moscow, where goods that entered the Union elsewhere (through Kazakhstan, or a crossing in the
  // Far East) are declared after customs transit (docs/build/RAIL.md)
  zabaikalsk: { name: post("Zabaikalsk rail crossing", "ЖДПП Забайкальск"), customs: post("Zabaikalsk rail crossing customs post", "Таможенный пост ЖДПП Забайкальск"), mode: "rail", pilot: false, sanitary: "fts", code: "10719100", parent: post("Chita Customs", "Читинская таможня"), zone: "Asia/Chita", locode: "RUZBK", faces: "CN" },
  grodekovo: { name: post("Pogranichny rail crossing (Grodekovo)", "ЖДПП Пограничный (Гродеково)"), customs: post("Pogranichny rail crossing customs post", "Таможенный пост ЖДПП Пограничный"), mode: "rail", pilot: false, sanitary: "fts", code: "10716070", parent: post("Ussuriysk Customs", "Уссурийская таможня"), zone: "Asia/Vladivostok", locode: "RUGRK", faces: "CN" },
  naushki: { name: post("Naushki rail crossing", "ЖДПП Наушки"), customs: post("Naushki rail crossing customs post", "Таможенный пост ЖДПП Наушки"), mode: "rail", pilot: false, sanitary: "fts", code: "10718020", parent: post("Buryat Customs", "Бурятская таможня"), zone: "Asia/Irkutsk", locode: "RUNKI", faces: "MN", through: ["CN"] },
  moscow_rail: { name: post("Moscow railway stations", "Железнодорожные станции Москвы"), bySea: post("Moscow railway stations, on by rail from the port", "Железнодорожные станции Москвы (из порта по железной дороге)"), customs: post("Moscow railway customs post", "Московский железнодорожный таможенный пост"), mode: "rail", pilot: false, code: "10132150", parent: post("Moscow Customs", "Московская таможня"), zone: "Europe/Moscow", inland: true },
  verkhny_lars: { name: post("Verkhny Lars road crossing", "МАПП Верхний Ларс"), customs: post("Verkhny Lars road crossing customs post", "Таможенный пост МАПП Верхний Ларс"), mode: "land", pilot: false, sanitary: "fsvps", code: "10803040", parent: post("North Ossetian Customs", "Северо-Осетинская таможня"), zone: "Europe/Moscow", faces: "GE", through: ["TR", "IR", "AM"] },
  yarag_kazmalyar: { name: post("Yarag-Kazmalyar road crossing", "МАПП Яраг-Казмаляр"), customs: post("Magaramkent customs post", "Магарамкентский таможенный пост"), mode: "land", pilot: false, sanitary: "fts", code: "10801060", parent: post("Dagestan Customs", "Дагестанская таможня"), zone: "Europe/Moscow", faces: "AZ", through: ["IR", "TR"] },
  // (the road crossings to Abkhazia on the Psou, and to South Ossetia through the Roki tunnel: their goods are imported
  // under Russia's agreement with each, RC-13)
  adler: { name: post("Psou road crossing (Adler)", "МАПП Адлер (Псоу)"), customs: post("Adler road crossing customs post", "Таможенный пост МАПП Адлер"), mode: "land", pilot: false, sanitary: "fsvps", code: "10326040", parent: post("Sochi Customs", "Сочинская таможня"), zone: "Europe/Moscow", faces: "AB" },
  nizhny_zaramag: { name: post("Nizhny Zaramag road crossing", "МАПП Нижний Зарамаг"), customs: post("Nizhny Zaramag road crossing customs post", "Таможенный пост МАПП Нижний Зарамаг"), mode: "land", pilot: false, sanitary: "fsvps", code: "10803050", parent: post("North Ossetian Customs", "Северо-Осетинская таможня"), zone: "Europe/Moscow", faces: "OS" },
  // (the railway to Azerbaijan, at Derbent: Iran's goods on the North–South corridor, and Turkey's and Georgia's on the
  // Baku–Tbilisi–Kars line, come in through Azerbaijan)
  derbent: { name: post("Derbent rail crossing", "ЖДПП Дербент"), customs: post("Derbent rail crossing customs post", "Таможенный пост ЖДПП Дербент"), mode: "rail", pilot: false, sanitary: "fsvps", code: "10801040", parent: post("Dagestan Customs", "Дагестанская таможня"), zone: "Europe/Moscow", faces: "AZ", through: ["IR", "TR", "GE"] },
  // the posts inland that road goods are declared at after customs transit: the Moscow region's (Lvovsky, the
  // European goods that came through Belarus) and Mineralnye Vody's (the trucks from Verkhny Lars) (QA RL-01, RC-12)
  lvovsky: { name: post("Lvovsky customs post, Moscow region", "Львовский таможенный пост, Московская область"), customs: post("Lvovsky customs post", "Львовский таможенный пост"), mode: "land", pilot: false, code: "10132110", parent: post("Moscow Customs", "Московская таможня"), zone: "Europe/Moscow", inland: true },
  // (and Moscow Customs' other posts that clear goods brought by road from the border, by the classifier of customs bodies:
  // a truck in customs transit is declared at the post of its terminal, audit Obs-11b)
  akulovsky: { name: post("Akulovsky customs post, Moscow region", "Акуловский таможенный пост, Московская область"), customs: post("Akulovsky customs post", "Акуловский таможенный пост"), mode: "land", pilot: false, code: "10132010", parent: post("Moscow Customs", "Московская таможня"), zone: "Europe/Moscow", inland: true },
  vashutinsky: { name: post("Vashutinsky customs post, Moscow region", "Вашутинский таможенный пост, Московская область"), customs: post("Vashutinsky customs post", "Вашутинский таможенный пост"), mode: "land", pilot: false, code: "10132020", parent: post("Moscow Customs", "Московская таможня"), zone: "Europe/Moscow", inland: true },
  vostochny_msk: { name: post("Vostochny customs post, Moscow region", "Восточный таможенный пост, Московская область"), customs: post("Vostochny customs post", "Восточный таможенный пост"), mode: "land", pilot: false, code: "10132030", parent: post("Moscow Customs", "Московская таможня"), zone: "Europe/Moscow", inland: true },
  davydovsky: { name: post("Davydovsky customs post, Moscow region", "Давыдовский таможенный пост, Московская область"), customs: post("Davydovsky customs post", "Давыдовский таможенный пост"), mode: "land", pilot: false, code: "10132040", parent: post("Moscow Customs", "Московская таможня"), zone: "Europe/Moscow", inland: true },
  istrinsky: { name: post("Istrinsky customs post, Moscow region", "Истринский таможенный пост, Московская область"), customs: post("Istrinsky customs post", "Истринский таможенный пост"), mode: "land", pilot: false, code: "10132050", parent: post("Moscow Customs", "Московская таможня"), zone: "Europe/Moscow", inland: true },
  kashirsky: { name: post("Kashirsky customs post, Moscow region", "Каширский таможенный пост, Московская область"), customs: post("Kashirsky customs post", "Каширский таможенный пост"), mode: "land", pilot: false, code: "10132060", parent: post("Moscow Customs", "Московская таможня"), zone: "Europe/Moscow", inland: true },
  mikhnevsky: { name: post("Mikhnevsky customs post, Moscow region", "Михневский таможенный пост, Московская область"), customs: post("Mikhnevsky customs post", "Михневский таможенный пост"), mode: "land", pilot: false, code: "10132130", parent: post("Moscow Customs", "Московская таможня"), zone: "Europe/Moscow", inland: true },
  novomoskovsky: { name: post("Novomoskovsky customs post, Moscow region", "Новомосковский таможенный пост, Московская область"), customs: post("Novomoskovsky customs post", "Новомосковский таможенный пост"), mode: "land", pilot: false, code: "10132180", parent: post("Moscow Customs", "Московская таможня"), zone: "Europe/Moscow", inland: true },
  odintsovsky: { name: post("Odintsovsky customs post, Moscow region", "Одинцовский таможенный пост, Московская область"), customs: post("Odintsovsky customs post", "Одинцовский таможенный пост"), mode: "land", pilot: false, code: "10132190", parent: post("Moscow Customs", "Московская таможня"), zone: "Europe/Moscow", inland: true },
  selyatinsky: { name: post("Selyatinsky customs post, Moscow region", "Селятинский таможенный пост, Московская область"), customs: post("Selyatinsky customs post", "Селятинский таможенный пост"), mode: "land", pilot: false, code: "10132200", parent: post("Moscow Customs", "Московская таможня"), zone: "Europe/Moscow", inland: true },
  skhodnensky: { name: post("Skhodnensky customs post, Moscow region", "Сходненский таможенный пост, Московская область"), customs: post("Skhodnensky customs post", "Сходненский таможенный пост"), mode: "land", pilot: false, code: "10132220", parent: post("Moscow Customs", "Московская таможня"), zone: "Europe/Moscow", inland: true },
  chernogolovsky: { name: post("Chernogolovsky customs post, Moscow region", "Черноголовский таможенный пост, Московская область"), customs: post("Chernogolovsky customs post", "Черноголовский таможенный пост"), mode: "land", pilot: false, code: "10132250", parent: post("Moscow Customs", "Московская таможня"), zone: "Europe/Moscow", inland: true },
  mineralnye_vody: { name: post("Mineralnye Vody customs post", "Минераловодский таможенный пост"), customs: post("Mineralnye Vody customs post", "Минераловодский таможенный пост"), mode: "land", pilot: false, code: "10802040", parent: post("Mineralnye Vody Customs", "Минераловодская таможня"), zone: "Europe/Moscow", inland: true },
};
/** Whether a post takes goods leaving from a country: a crossing those from its neighbour or through it (`through`); a
 * port, the airport or a post inland, goods from anywhere (QA CA-02, CW-05, RL-03). */
export const postTakes = (post: string, from: string | undefined) => {
  const p = POSTS[post];
  return !p?.faces || !from || p.faces === from || !!p.through?.includes(from);
};
/** Whether a post takes goods arriving that way: its own mode's; and by sea a station inland too, where the goods come on by
 * rail in customs transit from the EAEU port they were unloaded at (ТК ЕАЭС ст. 142 п. 3 подп. 2, ст. 143 п. 3). Such a file
 * is a sea file declared there: how the goods come in is the mode chosen as the file opens, and a rail file carries no sea
 * documents (the owner, 22 December 2026). */
export const postBy = (post: string, mode: Mode) => { const p = POSTS[post]; return !!p && (p.mode === mode || (mode === "sea" && p.mode === "rail" && !!p.inland)); };
/** By sea to an EAEU port, then on by rail in customs transit to a station inland, where the file is declared (postBy). */
/** A post as the opening lists it for the way the goods travel: a station inland, by sea, says they come on by rail from the port. */
export const postChoiceName = (post: string, mode?: Mode): Bi => (mode === "sea" && POSTS[post]?.bySea) || POSTS[post]?.name || b(post);
export const onByRail = (s: Pick<Shipment, "mode" | "post">) => s.mode === "sea" && POSTS[s.post]?.mode === "rail";
/** Where one multimodal bill from origin brings the goods: by sea to a port abroad and on by road to the border post they
 * enter by, or on under customs transit to a post inland (TRADE-FLOWS S9b; ТК ЕАЭС ст. 142 п. 3 подп. 2). By sea to an EAEU
 * port and on by rail, the file is a sea file on its bill (postBy); never by rail or air. */
export const multimodalTo = (mode: Mode) => mode === "land";
/** Customs at a post, as every party, list and sentence names it: "Customs at Pogranichny border", "Таможенный пост МАПП Пограничный".
 *  One name per party (manual run 6, M95: "Customs (Pogranichny border)" in the lead over "Customs at Pogranichny border"
 *  in the switch below it, from three namers). */
export const customsAt = (at: string): Bi => POSTS[at]?.customs ?? b("Customs", "Таможня");
/** Where a file arrives, as every party names it: its customs post; goods of the Union from another member state cross no
 *  customs border and have none, so the home country (QA CW-06, RC-05). */
export const postName = (post: string): Bi => POSTS[post]?.name ?? COUNTRY[HOME.country];

/**
 * The named place an order states when the importer names none, as Incoterms 2020 sets each rule's place: under E and F
 * rules where the seller hands the goods over, which its invoice gives; under CFR and CIF the port of destination, the
 * post the goods arrive at; under CPT, CIP, DAP and DPU the place of destination, the port or airport the goods arrive
 * at or, by road, the importer's own premises (a border post is where road goods are declared, no place to deliver or
 * unload them); under DDP the importer's premises, past the import clearance the seller makes. Nothing where the place
 * isn't known: the supplier's invoice names it.
 */
export function openingPlace(terms: string, mode: Mode, post: string, importer?: Pick<Org, "city">): { place: Bi; locode?: string } | undefined {
  const { rule } = incotermOf(terms), at = POSTS[post];
  if (INCOTERM_RULES[rule as keyof typeof INCOTERM_RULES]?.carriage !== "seller") return undefined;
  if (rule === "DDP" || mode === "land") return importer?.city?.en.trim() ? { place: importer.city } : undefined;
  return at && at.mode === mode ? { place: at.name, ...(at.locode ? { locode: at.locode } : {}) } : undefined;
}
/** The file's delivery terms as each reader reads them: a place Sila filled in both languages, any other as written. */
export const termsWords = (s: { incoterm?: string; termsPlace?: Bi }): Bi => {
  const t = s.incoterm ?? "", p = s.termsPlace;
  // (the terms as the contract writes them: not spelt out as a sentence is; the place Sila filled, "CPT ЖДПП
  // Забайкальск", in the reader's language)
  return p?.ru && t.endsWith(` ${p.en}`) ? { en: t, ru: `${t.slice(0, t.length - p.en.length)}${p.ru}` } : { en: t };
};
/** The delivery terms a document states, as each reader reads them: the file's own where they are the same (the place
 * Sila filled, in the reader's language), any others as the document writes them. */
export const statedTermsWords = (s: { incoterm?: string; termsPlace?: Bi }, stated?: string): Bi =>
  (!stated?.trim() || stated.trim() === s.incoterm ? termsWords(s) : { en: stated.trim() });

/** Every country in ISO 3166-1 and Russia's ОКСМ, with the short names Sila uses for the ones it sees most. */
export const COUNTRY: Record<string, Bi> = {
  ...Object.fromEntries(Object.entries(COUNTRIES).map(([k, v]) => [k, b(v[2], v[3])])),
  KW: b("Kuwait", "Кувейт"), CN: b("China", "Китай"), IN: b("India", "Индия"), TR: b("Türkiye", "Турция"), AE: b("United Arab Emirates", "Объединенные Арабские Эмираты"),
  SA: b("Saudi Arabia", "Саудовская Аравия"), DE: b("Germany", "Германия"), TH: b("Thailand", "Таиланд"), ES: b("Spain", "Испания"),
  OM: b("Oman", "Оман"), QA: b("Qatar", "Катар"), BH: b("Bahrain", "Бахрейн"), EG: b("Egypt", "Египет"), JO: b("Jordan", "Иордания"),
  LB: b("Lebanon", "Ливан"), IT: b("Italy", "Италия"), GB: b("United Kingdom", "Великобритания"), US: b("United States", "США"),
  JP: b("Japan", "Япония"), KR: b("South Korea", "Республика Корея"), VN: b("Vietnam", "Вьетнам"), PK: b("Pakistan", "Пакистан"), AT: b("Austria", "Австрия"), PL: b("Poland", "Польша"),
};
/** Where a company is, as an order or a declaration gives it: its street and postcode, city and country (a city that
 * names its country already, "Saint Petersburg Industrial, Russia", isn't followed by it again). */
export function orgPlace(o: Pick<Org, "address" | "city" | "country">): Bi {
  // (nor where it names it in Russian, a Russian address typed whole: manual run AU4)
  const named = (c: Bi) => o.city.en.endsWith(c.en) || o.city.en.endsWith(ruOf(c)) || (!!o.city.ru && o.city.ru.endsWith(ruOf(c)));
  const land = COUNTRY[o.country] && !named(COUNTRY[o.country]) ? COUNTRY[o.country] : undefined;
  const id = (x?: string) => (x ? b(x) : undefined);
  return listBi([id(o.address?.street), id(o.address?.postCode), o.city, land].filter((x): x is Bi => !!x?.en), { and: false });
}
/** The countries for a picker, in the reader's alphabetical order. */
export const countriesBy = (name: (x: Bi) => string, except: string[] = []) =>
  Object.entries(COUNTRY).filter(([k]) => !except.includes(k)).sort((x, y) => name(x[1]).localeCompare(name(y[1])));
/**
 * The developing countries using the EAEU's system of tariff preferences: their goods on the Commission's list pay 75%
 * of the Common Customs Tariff's rate (Договор о ЕАЭС ст. 36 п. 2; the list of user countries, приложение № 2 к Решению
 * Комиссии Таможенного союза от 27.11.2009 № 130, as Решение Совета ЕЭК от 27.05.2020 № 50 restated it and the Council's
 * decisions № 17 of 2021, № 24 of 2025 and № 8 of 2026 amended it; read from their official texts by
 * scripts/tariff/ru/preferences.py, which prints both lists).
 */
export const PREF_DEVELOPING = ["DZ", "BO", "BT", "VU", "VE", "GH", "HN", "EG", "ZW", "JO", "IR", "CV", "CM", "KE", "CG", "KP", "CI", "CU", "LB", "MA", "FM", "MN", "NA", "NG",
  "NI", "PK", "PG", "WS", "ST", "TN", "PH", "LK", "SZ"];
/** The least developed countries using the system: their goods on the Commission's list pay none (ст. 36 п. 3; приложение
 * № 3 к Решению КТС № 130, by the same acts). */
export const PREF_LEAST = ["AO", "AF", "BD", "BJ", "BF", "BI", "HT", "GM", "GN", "GW", "DJ", "ZM", "YE", "KH", "KI", "KM", "CD", "LA", "LS", "LR", "MR", "MG", "MW", "ML", "MZ",
  "MM", "NP", "NE", "PS", "RW", "SN", "SY", "SB", "SO", "SD", "SL", "TZ", "TL", "TG", "TV", "UG", "CF", "TD", "ER", "ET", "SS"];
/** How the goods' origin sets the document of origin and the duty: a developing country using the EAEU's tariff
 * preferences, a least developed one, or any other. */
/** The Union's other member states, as law-ru.ts names the Union (the treaties of Armenia's and Kyrgyzstan's accession
 * aren't in the library: needs source): goods of the Union move from them to Russia without a customs declaration and
 * without duty (Договор о ЕАЭС ст. 25 п. 1 пп. 5, ст. 28 п. 3; engine.ts withinUnion). */
export const UNION_MEMBERS = ["AM", "BY", "KZ", "KG"];
/** The member states whose goods by road or rail reach Russia only through a country outside the Union (Armenia's, through
 * Georgia): goods of the Union carried through a third country go under customs transit (ТК ЕАЭС ст. 142 п. 2 пп. 2,
 * ст. 302 п. 3), so they keep the crossing and ask the transit declaration. */
export const UNION_VIA_THIRD = ["AM"];
/** The countries whose goods are proved under the CIS rules of origin of 2009 (cis-origin-2009: Russia's agreements with
 * Azerbaijan, Abkhazia and South Ossetia, the CIS treaty with Tajikistan and Moldova). */
const CIS_2009 = ["TJ", "AZ", "MD", "AB", "OS"];
/** The countries goods of `cc` pass without a third country's customs control: Russia and the Union's other member
 * states, and where the CIS rules of 2009 apply (п. 5.1 г: goods not leaving the parties' territories), their other parties;
 * any other country on the way is a third country (the direct delivery the agreements and the rules of origin ask). */
export const insideRules = (cc: string): string[] => ["RU", ...UNION_MEMBERS, cc, ...(CIS_2009.includes(cc) ? FTA_PROOF[cc]?.residents ?? [] : [])];
export const originGroup = (cc: string): OriginGroup => (PREF_DEVELOPING.includes(cc) ? "developing" : PREF_LEAST.includes(cc) ? "least" : "other");

export const LAYER: Record<Layer, Bi> = {
  baseline: b("Baseline", "Базовые"),
  mode: b("Transport", "Транспорт"),
  origin: b("Origin", "Происхождение"),
  goods: b("Goods type", "Вид товаров"),
  terms: b("Terms of sale", "Условия поставки"),
  payment: b("Payment", "Оплата"),
};

/** How the importer pays, in plain words, and what it means for the original documents. */
export const PAYMENTS: { k: Payment; name: Bi; hint: Bi }[] = [
  { k: "advance", name: b("Advance payment", "Предоплата"), hint: b("You pay the supplier before the goods ship.", "Вы платите поставщику до отгрузки товаров.") },
  { k: "open", name: b("Open account", "Открытый счет"), hint: b("You pay on agreed terms after the goods ship, such as 30 or 60 days.", "Вы платите на согласованных условиях после отгрузки товаров, например через 30 или 60 дней.") },
  // (URC 522's name: against payment or against acceptance of a draft, chosen under it)
  { k: "cad", name: b("Documentary collection", "Документарное инкассо"), hint: b("You pay, or accept a draft, at your bank, which then hands you the shipping documents.", "Вы платите или акцептуете тратту в своем банке, который затем выдает вам отгрузочные документы.") },
  { k: "lc", name: b("Letter of credit", "Аккредитив"), hint: b("Your bank pays the supplier when its documents meet the credit's terms.", "Ваш банк платит поставщику, когда его документы соответствуют условиям аккредитива.") },
  // (no sale: samples, or goods replaced free of charge under a warranty; customs still values them, on the supplier's
  // proforma invoice stating their value for customs)
  { k: "ncv", name: b("No commercial value", "Без коммерческой ценности"), hint: b("Samples, or goods replaced free of charge: nothing is paid. The supplier's proforma invoice states their value for customs.", "Образцы или товары, замененные бесплатно: ничего не оплачивается. Проформа-инвойс поставщика указывает их стоимость для таможни.") },
];

/** A documentary collection by its terms (URC 522): the documents against payment, or against acceptance of a draft. */
export const COLLECTIONS: Record<"dp" | "da", { name: Bi; hint: Bi }> = {
  dp: { name: b("Documents against payment (D/P)", "Документы против платежа (D/P)"), hint: b("You pay your bank, which then hands you the shipping documents.", "Вы платите своему банку, который затем выдает вам отгрузочные документы.") },
  da: { name: b("Documents against acceptance (D/A)", "Документы против акцепта (D/A)"), hint: b("You accept a draft payable later at your bank, which then hands you the shipping documents.", "Вы акцептуете в своем банке тратту с отсроченным платежом, и банк затем выдает вам отгрузочные документы.") },
};
/** How a file is paid, named as its terms are: a collection by its own, where the party sees them (a broker or the
 * carrier's side doesn't: the sale's terms with the banks are the sale's, so it reads the general name). */
export const paymentOf = (s: { payment?: Payment; collection?: "dp" | "da" }) => {
  const p = PAYMENTS.find((x) => x.k === s.payment);
  return p && s.payment === "cad" && s.collection ? { ...p, ...COLLECTIONS[s.collection] } : p;
};

/**
 * By sea, how the transport document is issued, as the buyer and seller agreed in their contract (a credit names the one
 * it takes): the importer records it on the file, and only an eBL needs the parties it passes through on Sila.
 */
export const BILL_KINDS: { k: BlKind; name: Bi; hint: Bi }[] = [
  { k: "ebl", name: b("Electronic bill of lading (eBL)", "Электронный коносамент (eBL)"), hint: b("Issued and passed on in Sila, with nothing to courier. The supplier, the carrier and any banks it passes through register on Sila.", "Выдается и передается в Sila, без курьерской отправки. Поставщик, перевозчик и все банки, через которые он проходит, регистрируются в Sila.") },
  { k: "paper", name: b("Paper bill of lading", "Бумажный коносамент"), hint: b("The originals travel by courier or through the banks. Every party sends its documents from its link.", "Оригиналы идут курьером или через банки. Каждая сторона отправляет свои документы по своей ссылке.") },
  { k: "swb", name: b("Sea waybill", "Морская накладная"), hint: b("No originals and no title: the goods are released to the named consignee. Usual when no bank holds the documents: paid in advance or on open account.", "Без оригиналов и без права собственности: груз выдается названному грузополучателю. Обычно, когда документы не находятся в банке: при предоплате или открытом счете.") },
];

/** The forms a file may ask for: an eBL, which the line or forwarder issues in Sila, or a paper bill or a sea waybill,
 * which it uploads as it issued them. Every form is shown; one Sila doesn't take is shown greyed with its reason
 * (`billUnavailable`), and a file that already asks for it keeps it. */
export const billChoices = (current?: BlKind) => BILL_KINDS.map((k) => ({ ...k, off: k.k === current ? undefined : billUnavailable(k.k) }));
/** A form that can't be chosen, said so: an eBL where Sila doesn't issue them (env.ts EBL=off). Under Russian law an electronic
 * bill of lading is made in the tax service's format, signed with an enhanced electronic signature and registered in
 * ГИС ЭПД (КТМ РФ ст. 117), and Sila is connected to none of these yet (docs/architecture/EBL-RUSSIA.md; the owner,
 * 24 December 2026). */
export const billUnavailable = (k: BlKind): Bi | undefined => (k === "ebl" && !eblOn()
  ? b("Not available yet", "Пока недоступно")
  : undefined);

/** A bill form's hint, as the file is paid: through the banks, a sea waybill names the bank or the importer as the terms make it. */
export const billHint = (k: BlKind, payment?: Payment): Bi => k !== "swb" ? BILL_KINDS.find((x) => x.k === k)!.hint
  : payment === "lc" ? b("No originals and no title: the goods are released to the consignee it names, the issuing bank as the credit says.", "Без оригиналов и без права собственности: груз выдается названному в ней грузополучателю — банку-эмитенту, как указано в аккредитиве.")
  : payment === "cad" ? b("No originals and no title: the goods are released to the consignee it names, the importer, or the collecting bank where it agreed.", "Без оригиналов и без права собственности: груз выдается названному в ней грузополучателю — импортеру или инкассирующему банку, если он согласился.")
  : BILL_KINDS.find((x) => x.k === k)!.hint;

/**
 * Goods types, for an importer who doesn't know the codes yet: the chapters that usually fall in them, and a usual line
 * of the ТН ВЭД. Once the codes are known, the tariff's own agencies decide the approvals.
 */
export const GOODS: Record<Goods, { name: Bi; examples?: Bi; hs: string[]; agency?: Bi; line: string }> = {
  general: { name: b("General goods", "Общие товары"), hs: [], line: "9403301100" },
  food: { name: b("Food and drink", "Продукты питания и напитки"), hs: ["04", "07", "08", "09", "10", "11", "15", "16", "17", "18", "19", "20", "21", "22"], agency: b("Rospotrebnadzor", "Роспотребнадзор"), line: "1905311100" },
  meat: { name: b("Meat and poultry", "Мясо и птица"), hs: ["02", "1601", "1602"], agency: b("Rosselkhoznadzor", "Россельхознадзор"), line: "0207141001" },
  agri: { name: b("Plants, seeds and live animals", "Растения, семена и живые животные"), hs: ["01", "06", "1209"], agency: b("Rosselkhoznadzor", "Россельхознадзор"), line: "0602909900" },
  medical: { name: b("Medicines and medical devices", "Лекарства и медицинские изделия"), hs: ["30", "9018", "9021"], agency: b("Roszdravnadzor", "Росздравнадзор"), line: "3004900008" },
  regulated: { name: b("Products under EAEU technical regulations", "Продукция под техническими регламентами ЕАЭС"), examples: b("Electrical goods, tyres, toys, building materials", "Электротовары, шины, игрушки, строительные материалы"), hs: ["8418", "8450", "8516", "8539", "9405", "4011", "9503", "6907", "7216"], agency: b("Rosaccreditation (register of conformity documents)", "Росаккредитация (реестр документов о соответствии)"), line: "8539520001" },
  radio: { name: b("Radio and telecom equipment", "Радио- и телекоммуникационное оборудование"), hs: ["8517", "8525", "8526", "8527", "8528", "8529"], agency: b("Roskomnadzor and the FSB", "Роскомнадзор и ФСБ России"), line: "8517130000" },
  chemicals: { name: b("Chemicals", "Химические вещества"), hs: ["28", "29", "38"], agency: b("Rosprirodnadzor", "Росприроднадзор"), line: "3824991000" },
};
export const GOODS_ORDER: Goods[] = ["general", "food", "meat", "agri", "medical", "regulated", "radio", "chemicals"];

/** The fields Sila may read with low confidence, in each language. */
export const READ_FIELD: Record<string, Bi> = { "country of origin": b("country of origin", "страна происхождения"), "issuer's stamp": b("issuer's stamp", "печать выдавшего органа") };
export const readField = (f: string): Bi => READ_FIELD[f] ?? b(f);

// the law each baseline rule rests on: the documents that confirm what the declaration states (ТК ЕАЭС ст. 108), the
// transaction's among them (the contract, the invoice), the transport documents, the representative's authority, the
// documents of origin (and customs' control of origin, ст. 314); the bill of lading and the goods' delivery against it
// under the Merchant Shipping Code
const S = {
  invoice: b("EAEU Customs Code, Art. 108(1)(1): the documents of the transaction, the contract and the commercial invoice", "ТК ЕАЭС, ст. 108 п. 1 подп. 1: документы, подтверждающие совершение сделки с товарами (контракт, инвойс)"),
  commercial: b("EAEU Customs Code, Art. 108(1)(1): the other commercial documents the declarant has, the packing list and the weight certificate among them", "ТК ЕАЭС, ст. 108 п. 1 подп. 1: иные коммерческие документы, имеющиеся в распоряжении декларанта, в том числе упаковочный лист и сертификат веса"),
  origin: b("EAEU Customs Code, Arts. 108(1)(5) and 314: the documents of origin, and customs' control of origin", "ТК ЕАЭС, ст. 108 п. 1 подп. 5 и ст. 314: документы о происхождении товаров и таможенный контроль происхождения"),
  // goods of the Union from another member state: their indirect taxes, collected by the tax authority (приложение № 18)
  union: b("EAEU Treaty, Annex 18 (Protocol on indirect taxes), paras 13, 14, 19 and 20", "Договор о ЕАЭС, приложение № 18 (Протокол о порядке взимания косвенных налогов), пп. 13, 14, 19, 20"),
  mandate: b("EAEU Customs Code, Arts. 401 and 108(1)(3): the customs representative acts in the declarant's name under their contract, on the document of its authority", "ТК ЕАЭС, ст. 401 и ст. 108 п. 1 подп. 3: таможенный представитель действует от имени и по поручению декларанта на основании договора; документ, подтверждающий его полномочия"),
  bl: b("Merchant Shipping Code, Arts. 142 and 144: the bill of lading; EAEU Customs Code, Art. 108(1)(2): the transport documents", "КТМ РФ, ст. 142, 144: коносамент; ТК ЕАЭС, ст. 108 п. 1 подп. 2: транспортные (перевозочные) документы"),
  order: b("Merchant Shipping Code, Arts. 147 and 160: the goods are delivered against the bill of lading; the delivery order is the line's release of them", "КТМ РФ, ст. 147, 160: груз выдается по коносаменту; деливери-ордер — распоряжение линии о выдаче груза"),
};

// the code lists the requirements read, in one place (regulation/lists.ts)
export { MEAT_HS, onList, VEHICLES } from "./regulation/lists";

/** The posts live animals may enter at: those Rosselkhoznadzor's list of border posts gives veterinary control (Решение КТС № 317,
 * the Regulation on veterinary control, п. 3.4). The list names no goods a post takes, so Sila says who carries the control out and nothing of what a post accepts. */
export const VET_POSTS = Object.keys(POSTS).filter((p) => POSTS[p].sanitary);


/**
 * Russia's document rules: the source of every checklist (07 §5.2). A baseline for every import, then layers for the
 * transport mode, the origin and the type of goods. Each is written from the law it cites, the same at every post (ADR 0029).
 */
/**
 * The goods that come under a rule of direct delivery: those claiming a tariff preference or an agreement's rate (each
 * agreement's own article, the Rules of origin for the preferences), but not the CIS rules of 1993, Uzbekistan's and
 * Turkmenistan's, which set none; under the CIS rules of 2009 only where the way shown runs through a country they don't
 * cover (the country of dispatch, or the neighbour the crossing faces).
 */
const DIRECT_DELIVERY: Trigger = { all: [{ any: [{ preference: true }, { fta: true }] }, { not: { country: ["UZ", "TM"] } },
  { any: [{ not: { country: CIS_2009 } }, ...CIS_2009.map((cc): Trigger => ({ all: [{ country: [cc] },
    { any: [{ not: { dispatched: insideRules(cc) } }, { through: Object.keys(COUNTRY).filter((c) => !insideRules(cc).includes(c)) }] }] }))] }] };
/**
 * A road document's good-to-add line under customs transit by road (engine.ts roadTransit, ruleOptional): the carnet's
 * approval covers the carriage under seal on the transit too, and the forwarding contract, with a forwarder on the file, is
 * among the transit declaration's documents. Elsewhere the rule's own line, which names no transit.
 */
export const TRANSIT_OPTIONAL: Record<string, Bi> = {
  "M-TIRAPPR": b("Under a TIR carnet, or under customs transit with the goods in a sealed cargo compartment: the certificate that the vehicle is approved for carriage under customs seal (EAEU Customs Code, Arts. 143(1)(4), 364). Goods too large to seal are identified by customs otherwise (Art. 341), and the special permit for a heavy or oversized vehicle goes with the truck (Federal Law 257-FZ, Art. 31)", "При перевозке по книжке МДП или под таможенным транзитом в опломбированном грузовом отсеке: свидетельство о допущении транспортного средства к перевозке под таможенными пломбами (ТК ЕАЭС, ст. 143 п. 1 подп. 4, ст. 364). Груз, который нельзя опломбировать, таможня идентифицирует иначе (ст. 341), а специальное разрешение на движение тяжеловесного и (или) крупногабаритного транспортного средства следует с машиной (257-ФЗ, ст. 31)"),
  "M-FWDCONTRACT": b("Where the forwarder files the transit declaration, the contract is among the documents it gives; it also shows customs who organised the carriage", "Если транзитную декларацию подает экспедитор, договор указывается среди документов декларации; он также показывает таможне, кто организовал перевозку"),
};
export const RULES: Rule[] = [
  // baseline: every import
  { id: "B-INV", layer: "baseline", type: "INV", owner: "exporter", due: "before_shipping", when: {}, active: true, source: S.invoice,
    note: b("Detailed: each line's goods described, with their quantity, price and value, in the invoice's currency and on its Incoterms rule", "Подробный: товары каждой позиции с описанием, количеством, ценой и стоимостью в валюте инвойса, на базисе Инкотермс") },
  // (asked as the file opens, with the invoice and the supplier's other documents; it comes off once the invoice gives each
  // line's packages and weights, but for food, an invoice shipped in parts or a credit that calls for it: packingListOwed)
  { id: "B-PL", layer: "baseline", type: "PL", owner: "exporter", due: "before_shipping", when: { bulk: false }, active: true, source: S.commercial,
    // (the note says only what holds on every file: food, a credit calling for it and a partial shipment each say their own
    // reason on the file that has it, engine.ts noteOf; the owner, 17 December: wording relevant to the file)
    note: b("Packages and weights per line. Not needed where the invoice gives each line's packages, gross and net weight and the shipping marks", "Места и вес по позициям. Не нужен, если в инвойсе указаны места, вес брутто и нетто каждой позиции и маркировка") },
  // (bulk has no packages: the seller's weight certificate, from the draft survey or the shore scale, gives its weight)
  { id: "B-WEIGHT", layer: "baseline", type: "WEIGHT", owner: "exporter", due: "before_shipping", when: { bulk: true }, active: true, source: S.commercial,
    note: b("The weight shipped in bulk, by draft survey or weighbridge, signed by whoever weighed it", "Вес навалочного груза по драфт-сюрвею или на весах, подписанный тем, кто взвешивал") },
  // the foreign trade contract the goods are bought under, with its specification: the declaration states its number and
  // date and rests on it (ТК ЕАЭС ст. 108 п. 1 пп. 1); a contract of 3 million roubles or more is registered with the
  // importer's bank, which gives it its unique number (Инструкция Банка России № 181-И), stated on the declaration too.
  // Goods sent free of charge (no commercial value) come under no contract of sale
  { id: "B-CONTRACT", layer: "baseline", type: "CONTRACT", owner: "importer", due: "before_declaration", when: { payments: ["lc", "advance", "cad", "open"] }, active: true, source: S.invoice,
    note: b("The foreign trade contract and its specification for these goods; at 3 million roubles or more, with its unique contract number (UNK, Instruction 181-I)", "Внешнеторговый контракт и спецификация к нему на эти товары; при сумме от 3 млн руб. — с уникальным номером контракта (УНК, Инструкция Банка России № 181-И)") },
  // the importer's state registration and signatory are its account's, given when it registered
  { id: "B-MANDATE", layer: "baseline", type: "MANDATE", owner: "importer", due: "before_declaration", when: { union: false }, active: true, source: S.mandate,
    note: b("The importer's authority for its customs representative, signed once in Sila; it covers each shipment given to that representative (EAEU Customs Code, Arts. 401, 108(1)(3))", "Доверенность импортера своему таможенному представителю, подписанная один раз в Sila; она распространяется на каждую поставку, переданную этому представителю (ТК ЕАЭС, ст. 401, ст. 108 п. 1 подп. 3)") },
  // goods of the Union from another member state are declared to no customs (Договор о ЕАЭС ст. 25 п. 1 пп. 5): the
  // importer, their owner, declares their import to its tax authority, with its VAT return and the import VAT paid, by
  // the 20th of the month after it takes them on its books (приложение № 18, пп. 13, 19, 20); its contract and the
  // supplier's invoice and the transport document go with it (п. 20 пп. 3–5)
  // (goods made outside the Union that leave a member state: released there for domestic consumption first, the declaration
  // the exporter gives; a ДТ that shows otherwise sends the file back to customs: engine.ts applyReleased; QA CW-06, В-46)
  { id: "U-RELDECL", layer: "baseline", type: "RELDECL", owner: "exporter", due: "before_shipping", when: { toRelease: true }, active: true,
    source: b("EAEU Customs Code, Art. 134 and Art. 2(1)(47): goods released for domestic consumption in a member state are goods of the Union", "ТК ЕАЭС, ст. 134 и ст. 2 п. 1 подп. 47: товары, выпущенные для внутреннего потребления в государстве-члене, являются товарами Союза"),
    note: b("The declaration of the member state the goods leave from, under which they were released there for domestic consumption (procedure 40), with its number; for goods subject to traceability, the traceability number as well. A declaration that shows another procedure (a customs warehouse, a free zone, transit) takes the file back to customs here",
      "ДТ государства-члена, из которого отправляются товары, по которой они выпущены там для внутреннего потребления (процедура 40), с ее номером; для товаров, подлежащих прослеживаемости, — также номер прослеживаемости. ДТ с другой процедурой (таможенный склад, свободная зона, транзит) возвращает досье на таможенное оформление в России") },
  { id: "U-TAXAPP", layer: "baseline", type: "TAXAPP", owner: "importer", due: "after_arrival", when: { union: true }, active: true, source: S.union,
    note: b("Filed with the tax authority with the VAT return by the 20th of the month after you take the goods on your books, once the import VAT is paid: with the bank's statement of the payment, the transport document, the supplier's invoice and the contract",
      "Подается в налоговый орган вместе с налоговой декларацией до 20-го числа месяца, следующего за месяцем принятия товаров на учет, после уплаты НДС: с выпиской банка об уплате, транспортным документом, счетом поставщика и договором") },
  // (and the statistical form of mutual trade to customs, through the Federal Customs Service's personal account, by the
  // 10th working day of the month after the goods are received: ПП РФ № 891, Правила, пп. 5, 8, 9)
  { id: "U-STATFORM", layer: "baseline", type: "STATFORM", owner: "importer", due: "after_arrival", when: { union: true }, active: true,
    source: b("Government Decree No. 891 of 19 June 2020, rules of keeping the statistics of mutual trade, paras 5, 8 and 9", "Постановление Правительства РФ от 19.06.2020 № 891, Правила ведения статистики взаимной торговли, пп. 5, 8, 9"),
    note: b("Filed with customs through the Federal Customs Service's personal account by the 10th working day of the month after you receive the goods; the file is done with the заявление о ввозе and this form both in",
      "Подается в таможенный орган через личный кабинет ФТС России не позднее 10-го рабочего дня месяца, следующего за месяцем получения товаров; досье закрыто, когда поданы и заявление о ввозе, и эта форма") },
  // (goods of the Union carried between parts of the Union through a non-member state, from Armenia through Georgia for
  // example, go under customs transit from the customs office of departure to the one of destination, where the goods
  // cross the border, ТК ЕАЭС ст. 142 п. 2 пп. 2, ст. 302 п. 3)
  { id: "M-TRANSIT-UNION", layer: "mode", type: "ENTRYDECL", label: b("Transit declaration", "Транзитная декларация"), owner: "exporter", due: "before_shipping", when: { viaThird: true }, active: true,
    source: b("EAEU Customs Code, Art. 142(2)(2) and Art. 302(3): goods of the Union carried from one part of the Union's territory to another through a non-member state go under customs transit", "ТК ЕАЭС, ст. 142 п. 2 подп. 2 и ст. 302 п. 3: товары Союза, перемещаемые с одной части таможенной территории Союза на другую через территорию третьего государства, помещаются под таможенную процедуру таможенного транзита"),
    note: b("Filed at the customs office of departure for the carriage through the territory of a state that isn't a member of the Union (Georgia, for example), to the customs post at the Union's border where the goods come back in; its registration number is the transit declaration the post is shown",
      "Подается в таможенном органе отправления на перевозку через территорию государства, не являющегося членом Союза (например, Грузии), до таможенного поста на границе Союза, где товары возвращаются на его территорию; ее регистрационный номер предъявляется на посту") },
  // origin
  // (customs needs none for goods of other origins: the invoice states each line's origin, its exporter's signature
  // certifying it, ТК ЕАЭС ст. 108; one names the producer, whose own anti-dumping rate is lower than the rate for the others: on
  // the lines a measure in force covers, from the countries it names producers for, regulation/antidumping.ts)
  { id: "O-COO", layer: "origin", type: "COO", owner: "exporter", due: "before_shipping", active: true, source: S.origin,
    // (only where the measure names producers for the origin: one rate for all of them makes the producer's name moot)
    when: { trigger: { antiDumping: "named" } },
    note: b("Names the producer and is certified by the chamber of commerce", "Называет производителя и заверен торговой палатой"),
    optional: b("It names the producer: an anti-dumping duty in force on these goods is lower for the producers its instruction names", "Называет производителя: действующая на эти товары антидемпинговая пошлина ниже для производителей, названных в ее инструкции") },
  // goods like those an anti-dumping measure in force covers, from a country it doesn't name: their origin is confirmed by
  // a certificate of origin; for a consignment of a customs value of no more than EUR 1,500, by a declaration of origin
  // (Правила, утв. Решением Совета ЕЭК № 49, п. 35, в ред. Решения Совета ЕЭК от 26.01.2024 № 3; QA RC-08, CA-05,
  // DOP-05, CW-03). Goods under an agreement's or the preferences' certificate have their origin confirmed by it
  { id: "O-COO-AD", layer: "origin", type: "COO", owner: "exporter", due: "before_shipping", active: true,
    when: { trigger: { all: [{ antiDumping: "other" }, { not: { country: UNION_MEMBERS } }, { not: { fta: true } }, { not: { preference: true } }] } },
    source: b("Rules for determining the origin of goods brought into the EAEU (EEC Council Decision No. 49 of 13 July 2018), point 35, as amended by EEC Council Decision No. 3 of 26 January 2024; EAEU Customs Code, Art. 314(6)(2)",
      "Правила определения происхождения товаров, ввозимых на таможенную территорию ЕАЭС (Решение Совета ЕЭК от 13.07.2018 № 49), п. 35, в ред. Решения Совета ЕЭК от 26.01.2024 № 3; ТК ЕАЭС, ст. 314 п. 6 подп. 2"),
    note: b("An EAEU anti-dumping duty applies to these goods from another country: their origin is confirmed by a certificate of origin. Without it the origin is held unconfirmed, and the highest anti-dumping rate set for these goods is charged. For a consignment of a customs value of no more than EUR 1,500, a declaration of origin will do",
      "На такие товары из другой страны действует антидемпинговая пошлина ЕАЭС: их происхождение подтверждается сертификатом о происхождении товара. Без него происхождение считается неподтвержденным и взимается наибольшая ставка антидемпинговой пошлины, установленная для этих товаров. Для партии таможенной стоимостью не более 1 500 евро достаточно декларации о происхождении товара") },
  // (an invoice that doesn't give each line's origin doesn't stand for the certificate:
  // one is asked once such an invoice is in, and comes off while unsent once a corrected one does, engine.ts reorigin)
  { id: "O-COO-INV", layer: "origin", type: "COO", owner: "exporter", due: "before_shipping", when: { origin: "other", invoiceUncertified: true }, active: true, source: S.origin,
    note: b("The invoice doesn't give each line's origin: a certificate of origin from the chamber of commerce states it. Not needed once a corrected invoice does", "В инвойсе не указано происхождение каждой позиции: его указывает сертификат о происхождении торговой палаты. Не нужен, если исправленный инвойс это указывает") },
  // Russia's own duty rates on certain goods of the unfriendly states' origin (ПП РФ № 2240, regulation/national.ts): on
  // goods its list holds, of any other origin, the ЕТТ's rate holds only once the origin is confirmed, by a certificate
  // under the Union's non-preferential rules (Решение Совета ЕЭК № 49); unknown or unconfirmed, the decree's rate
  // applies (пп. 1.1, 1.2; QA CW-01, CW-02, RF-03). One certificate of origin answers this and O-COO-INV
  { id: "O-COO-2240", layer: "origin", type: "COO", owner: "exporter", due: "before_shipping", active: true,
    when: { trigger: { all: [{ national: "other" }, { not: { fta: true } }, { not: { preference: true } }, { not: { country: UNION_MEMBERS } }] } },
    source: b("Government Decree No. 2240 of 7 December 2022, points 1.1, 1.2; EEC Council Decision No. 49 of 13 July 2018, non-preferential rules of origin",
      "Постановление Правительства РФ от 07.12.2022 № 2240, пп. 1.1, 1.2; Правила определения происхождения товаров, ввозимых на таможенную территорию ЕАЭС (Решение Совета ЕЭК от 13.07.2018 № 49)"),
    note: b("These goods are on the list of Russia's own duty rates for goods of the unfriendly states. Goods of another origin pay the Common Customs Tariff's rate only on a certificate of origin under the EAEU's non-preferential rules; without it, the decree's rate. For goods of the parallel-import list and of the decree's annex, a certificate under the procedure of the Chamber of Commerce and Industry of Russia will do",
      "Товары включены в перечень ставок ввозных пошлин ПП РФ № 2240 для товаров недружественных государств. Для товаров иного происхождения ставка ЕТТ ЕАЭС применяется только при подтверждении происхождения сертификатом по непреференциальным правилам ЕАЭС, без него — ставка постановления. Для товаров из перечня параллельного импорта и приложения к постановлению достаточно сертификата, оформленного в порядке ТПП РФ") },
  // (goods under a free trade agreement or the Union's preferences keep its rate on that certificate and a declaration of
  // origin under Decision No. 49 together: п. 1.2, paras 5 and 6)
  { id: "O-DOO-2240", layer: "origin", type: "COO", label: COO_FORM.declaration, owner: "exporter", due: "before_shipping", active: true,
    when: { trigger: { all: [{ national: "other" }, { any: [{ fta: true }, { preference: true }] }] } },
    source: b("Government Decree No. 2240 of 7 December 2022, point 1.2, paras 5 and 6", "Постановление Правительства РФ от 07.12.2022 № 2240, п. 1.2, абз. 5, 6"),
    note: b("Beside the agreement's or the form A certificate: on goods the list of Russia's own duty rates holds, the agreement's or the preference's rate applies on both together",
      "Вместе с сертификатом по соглашению или формы «А»: на товары из перечня ставок ПП РФ № 2240 ставка по соглашению или преференции применяется при подтверждении происхождения обоими документами") },
  // the tariff preference on goods of a developing or least developed country that the Commission's list covers
  // (Договор о ЕАЭС ст. 36): its proof is a certificate of origin on form A from the country's authorised body, or for a
  // consignment of no more than EUR 5,000 the exporter's declaration of origin (Решение Совета ЕЭК № 60, пп. 24, 32)
  { id: "O-COO-A", layer: "origin", type: "COO", label: COO_FORM.a, owner: "exporter", due: "before_shipping",
    when: { trigger: { preference: true } }, law: ["origin-proof"], active: true,
    source: b("EAEU Treaty, Art. 36; EEC Council Decision No. 60 of 14 June 2018, rules of origin for goods of developing and least developed countries, paras 24, 32, 65",
      "Договор о ЕАЭС, ст. 36; Правила определения происхождения товаров из развивающихся и наименее развитых стран (Решение Совета ЕЭК от 14.06.2018 № 60), пп. 24, 32, 65"),
    note: b("For the tariff preference: 75% of the Common Customs Tariff's rate on goods of a developing country, none on goods of a least developed one, on the goods the Commission lists. For a consignment of no more than EUR 5,000, the exporter's declaration of origin on the invoice will do",
      "Для тарифной преференции: 75% ставки ЕТТ ЕАЭС на товары из развивающейся страны, 0% — из наименее развитой, по товарам из перечня Комиссии. Для партии стоимостью не более 5 000 евро достаточно декларации о происхождении товара в инвойсе") },
  // the tariff preference and an agreement's rate go only to goods that came directly: through a third country only with
  // the goods under customs control there, not traded or consumed, proved by the through transport document or a third
  // country's customs document (Решение Совета ЕЭК № 60 в ред. № 49, пп. 65, 67, 69; each agreement's own article, its
  // FTA_PROOF cite.direct); asked of the forwarder whenever one is claimed, the route being the document's to show
  // (QA CA-03; the owner, 8 December: for the agreements' rates too, L3-02, A8-08)
  { id: "O-DIRECT", layer: "origin", type: "OTHER", label: b("Documents of direct delivery: route, transshipment, through transport document", "Документы, подтверждающие прямую поставку: маршрут, перегрузка, сквозной транспортный документ"),
    // (optional, asked of whoever booked the carriage, who holds the through transport document; any party holding it adds
    // it: the owner, 18 December)
    owner: "carriage", due: "before_declaration", when: { trigger: DIRECT_DELIVERY }, active: true,
    source: b("EEC Council Decision No. 60 of 14 June 2018, rules of origin for goods of developing and least developed countries (as amended by Decision No. 49 of 14 May 2024), paras 65(3), 67, 69, 70; for an agreement's rate, its article on direct consignment",
      "Правила определения происхождения товаров из развивающихся и наименее развитых стран (Решение Совета ЕЭК от 14.06.2018 № 60, в ред. Решения Совета ЕЭК от 14.05.2024 № 49), подп. 3 п. 65, пп. 67, 69, 70; для ставок по соглашению — его статья о прямой поставке"),
    note: b("For the tariff preference or the agreement's rate the goods must have come directly. Through third countries they may pass only under customs control there, not traded, consumed or processed beyond keeping them safe and transshipping: the through transport document naming the route and transshipments, or a third country's customs document. Without them the preference is not granted: customs decides",
      "Для тарифной преференции или ставки по соглашению товар должен быть ввезен напрямую. Через третьи страны он может следовать только под таможенным контролем, без торговли, потребления и обработки, кроме обеспечения сохранности и перегрузки: сквозной транспортный документ с маршрутом и перегрузками либо документ таможенного органа третьей страны. Без них преференции не предоставляются: решает таможня"),
    optional: b("For the lower duty, where the goods passed through a third country: shows customs they came directly", "Для пониженной пошлины, если товар следовал через третью страну: подтверждает таможне прямую поставку") },
  // a free trade agreement's certificate of origin, for goods of the partner's origin the decision on its rates sets below
  // the ЕТТ's (tariff.ts ftaOn; regulation/requirements.ts origin-fta-…, the agreement's rules of origin, regulation/fta.ts)
  { id: "O-COO-VN", layer: "origin", type: "COO", label: b("Certificate of origin, form EAV", "Сертификат о происхождении товара формы EAV"), owner: "exporter", due: "before_shipping", when: { trigger: { all: [{ fta: true }, { country: ["VN"] }] } }, law: ["origin-fta-vn"], active: true,
    source: b("EAEU–Vietnam Free Trade Agreement of 29 May 2015, Arts. 4.16–4.18; EEC Board Decision No. 36 of 19 April 2016", "Соглашение о свободной торговле ЕАЭС — Вьетнам от 29.05.2015, ст. 4.16–4.18; Решение Коллегии ЕЭК от 19.04.2016 № 36"),
    note: b("For the agreement's rates: the original certificate on form EAV, issued by Vietnam's authorised body before or at export, presented by the time the declaration is filed", "Для ставок по соглашению: оригинал сертификата формы EAV, выданный уполномоченным органом Вьетнама до или в момент экспорта, — не позднее подачи декларации на товары") },
  { id: "O-COO-IR", layer: "origin", type: "COO", label: b("Certificate of origin, form CT-3", "Сертификат о происхождении товара формы СТ-3"), owner: "exporter", due: "before_shipping", when: { trigger: { all: [{ fta: true }, { country: ["IR"] }] } }, law: ["origin-fta-ir"], active: true,
    source: b("EAEU–Iran Free Trade Agreement of 25 December 2023, Arts. 6.15–6.17; EEC Board Decision No. 1 of 14 January 2025", "Соглашение о свободной торговле ЕАЭС — Иран от 25.12.2023, ст. 6.15–6.17; Решение Коллегии ЕЭК от 14.01.2025 № 1"),
    note: b("For the agreement's rates: the original certificate on form CT-3 from Iran's authorised body; for a consignment of no more than EUR 5,000, the producer's or exporter's declaration of origin on a commercial document, in English, will do", "Для ставок по соглашению: оригинал сертификата формы СТ-3 уполномоченного органа Ирана; для партии таможенной стоимостью не более 5 000 евро достаточно декларации о происхождении товара производителя или экспортера в коммерческом документе на английском языке") },
  { id: "O-COO-RS", layer: "origin", type: "COO", label: b("Certificate of origin, form CT-2", "Сертификат о происхождении товара формы СТ-2"), owner: "exporter", due: "before_shipping", when: { trigger: { all: [{ fta: true }, { country: ["RS"] }] } }, law: ["origin-fta-rs"], active: true,
    source: b("EAEU–Serbia Free Trade Agreement of 25 October 2019, Annex 3, Arts. 10, 12–14; EEC Board Decision No. 122 of 6 October 2020", "Соглашение о зоне свободной торговли ЕАЭС — Сербия от 25.10.2019, приложение № 3, ст. 10, 12–14; Решение Коллегии ЕЭК от 06.10.2020 № 122"),
    note: b("For free trade: the original paper certificate on form CT-2 from Serbia's authorised body; for a consignment of no more than EUR 5,000, a declaration of origin signed by the manufacturer, exporter or consignor will do", "Для режима свободной торговли: оригинал сертификата формы СТ-2 на бумажном носителе уполномоченного органа Сербии; для партии таможенной стоимостью не более 5 000 евро достаточно декларации о происхождении товара, подписанной изготовителем, экспортером или грузоотправителем") },
  { id: "O-COO-MN", layer: "origin", type: "COO", label: b("Certificate of origin, form EAM", "Сертификат о происхождении товара формы EAM"), owner: "exporter", due: "before_shipping", when: { trigger: { all: [{ fta: true }, { country: ["MN"] }] } }, law: ["origin-fta-mn"], active: true,
    source: b("EAEU–Mongolia Interim Trade Agreement of 27 June 2025, Annex 3, Arts. 17–19, 21; EEC Board Decision No. 74 of 16 June 2026", "Временное торговое соглашение ЕАЭС — Монголия от 27.06.2025, приложение № 3, ст. 17–19, 21; Решение Коллегии ЕЭК от 16.06.2026 № 74"),
    note: b("For the agreement's rates: the original paper certificate on form EAM from Mongolia's authorised body; for a consignment of no more than EUR 5,000, the producer's or exporter's declaration of origin in English will do", "Для ставок по соглашению: оригинал сертификата формы EAM на бумажном носителе уполномоченного органа Монголии; для партии таможенной стоимостью не более 5 000 евро достаточно декларации о происхождении товара производителя или экспортера на английском языке") },
  { id: "O-COO-AE", layer: "origin", type: "COO", label: b("Certificate of origin, form EAE", "Сертификат о происхождении товара формы EAE"), owner: "exporter", due: "before_shipping", when: { trigger: { all: [{ fta: true }, { country: ["AE"] }] } }, law: ["origin-fta-ae"], active: true,
    source: b("EAEU–UAE Economic Partnership Agreement of 27 June 2025, Arts. 3.20–3.22, 3.24; EEC Board Decision No. 113 of 25 August 2026", "Соглашение об экономическом партнерстве ЕАЭС — ОАЭ от 27.06.2025, ст. 3.20–3.22, 3.24; Решение Коллегии ЕЭК от 25.08.2026 № 113"),
    note: b("For the agreement's rates: the certificate on form EAE from the UAE's authorised body, as its original, a copy or an electronic certificate", "Для ставок по соглашению: сертификат формы EAE уполномоченного органа ОАЭ — оригинал, копия или электронный сертификат") },
  // what an agreement takes off only on a further document, the list keeping the ЕТТ's rate (tariff.ts FtaOption): good to
  // add, its decision's words, the estimate at the ЕТТ's until customs grants it
  { id: "O-COO-VN-SPORT", layer: "origin", type: "COO", label: b("Certificate of origin, form EAV", "Сертификат о происхождении товара формы EAV"), owner: "exporter", due: "before_shipping",
    when: { trigger: { all: [{ ftaOption: "condition" }, { country: ["VN"] }] } }, active: true,
    source: b("EEC Board Decision No. 36 of 19 April 2016, points 3 and 4", "Решение Коллегии ЕЭК от 19.04.2016 № 36, пп. 3, 4"),
    note: b("Marked «Sporting footwear» in box 8, the footwear's purpose and features stated on its additional sheet", "С отметкой «Спортивная обувь» («Sporting footwear») в графе 8 и указанием на дополнительном листе назначения обуви и ее характеристик"),
    optional: b("0 % in place of the Common Customs Tariff's rate on tennis, basketball, training and like sports footwear with an upper of at least 50 % leather: on the certificate on form EAV marked «Sporting footwear» in box 8, the footwear described on its additional sheet",
      "0 % вместо ставки ЕТТ ЕАЭС на теннисную, баскетбольную, тренировочную и аналогичную спортивную обувь с верхом не менее чем из 50 % натуральной кожи: по сертификату формы EAV с отметкой «Спортивная обувь» («Sporting footwear») в графе 8 и описанием обуви на дополнительном листе") },
  { id: "O-COO-RS-CHEESE", layer: "origin", type: "COO", label: b("Certificate of origin, form CT-2", "Сертификат о происхождении товара формы СТ-2"), owner: "exporter", due: "before_shipping",
    when: { trigger: { all: [{ ftaOption: "condition" }, { country: ["RS"] }] } }, active: true,
    source: b("EEC Board Decision No. 122 of 6 October 2020, point 2", "Решение Коллегии ЕЭК от 06.10.2020 № 122, п. 2"),
    note: b("Naming the cheese in box 8: Glarus herb cheese, Butterkäse, or cheese of sheep's or goat's milk", "С отметкой в графе 8 с названием сыра: гларский сыр с травами, сыр Буттерказе, сыр из овечьего или козьего молока"),
    optional: b("Free of duty, in place of the Common Customs Tariff's rate, on Glarus herb cheese, Butterkäse and cheese of sheep's or goat's milk: on the certificate on form CT-2 naming the cheese in box 8",
      "Освобождение от пошлины вместо ставки ЕТТ ЕАЭС на гларский сыр с травами, сыр Буттерказе и сыр из овечьего или козьего молока: по сертификату формы СТ-2 с отметкой в графе 8 с названием сыра") },
  { id: "G-PROC-AE", layer: "origin", type: "AGENCY", label: b("Authorised body's confirmation of further processing", "Документ уполномоченного органа о последующей переработке"), owner: "importer", due: "before_declaration",
    when: { trigger: { all: [{ ftaOption: "condition" }, { country: ["AE"] }] } }, active: true,
    source: b("EEC Board Decision No. 113 of 25 August 2026, point 3", "Решение Коллегии ЕЭК от 25.08.2026 № 113, п. 3"),
    note: b("Issued by the authorised body of an EAEU member state, confirming the bars are imported for further processing", "Выдается уполномоченным органом государства — члена ЕАЭС и подтверждает ввоз слитков для последующей переработки"),
    optional: b("0 % in place of the Common Customs Tariff's rate on refined silver, gold and platinum bars of the UAE: with the document of a member state's authorised body that they are imported for further processing, and the certificate of origin on form EAE",
      "0 % вместо ставки ЕТТ ЕАЭС на рафинированные слитки серебра, золота и платины из ОАЭ: при документе уполномоченного органа государства — члена ЕАЭС о ввозе для последующей переработки и сертификате о происхождении товара формы EAE") },
  ...(["VN", "IR", "RS"] as const).map((cc): Rule => ({ id: `G-QUOTA-${cc}`, layer: "origin", type: "AGENCY", label: b("Licence to import within the tariff quota", "Лицензия на ввоз в рамках тарифной квоты"), owner: "importer", due: "before_declaration",
    when: { trigger: { all: [{ ftaOption: "quota" }, { country: [cc] }] } }, active: true,
    source: b("The list of the decision on the agreement's rates, its note on the tariff quotas; the EEC Board's decision on each year's volumes", "Перечень к решению о ставках по соглашению, примечание о тарифных квотах; решение Коллегии ЕЭК об объемах тарифных квот на год"),
    note: b("Issued by the authorised body of the member state out of its volume of the quota for the year", "Выдается уполномоченным органом государства — члена из его объема тарифной квоты на год"),
    optional: b("0 % in place of the Common Customs Tariff's rate within the tariff quota the agreement opens for these goods: against the licence the authorised body of the member state issues out of Russia's volume for the year, and the certificate of origin on the agreement's form",
      "0 % вместо ставки ЕТТ ЕАЭС в пределах тарифной квоты, установленной соглашением для этих товаров: при наличии лицензии, выданной уполномоченным органом государства — члена из объема Российской Федерации на год, и сертификата о происхождении товара по форме соглашения") })),
  // the CIS free trade area's certificate, for goods of Tajikistan, Moldova (but those Government Decree 736 levies the
  // ЕТТ's rates on) or, under Russia's own agreement, Azerbaijan, proved under the CIS rules of origin of 2009
  // (regulation/requirements.ts origin-fta-cis; regulation/fta.ts)
  ...(["TJ", "MD", "AZ"] as const).map((cc): Rule => ({ id: `O-COO-${cc}`, layer: "origin", type: "COO", label: b("Certificate of origin, form CT-1", "Сертификат о происхождении товара формы СТ-1"), owner: "exporter", due: "before_shipping",
    when: { trigger: { all: [{ fta: true }, { country: [cc] }] } }, law: ["origin-fta-cis"], active: true,
    source: cc === "AZ" ? b("Agreement between Russia and Azerbaijan on free trade of 30 September 1992, Art. 1; the CIS rules of origin of 20 November 2009, 5.1, 6.1–6.4", "Соглашение между Правительством РФ и Правительством Азербайджанской Республики о свободной торговле от 30.09.1992, ст. 1; Правила определения страны происхождения товаров в СНГ (Соглашение от 20.11.2009), пп. 5.1, 6.1–6.4")
      : b("Treaty on a Free Trade Area of 18 October 2011 (CIS), Art. 2; the CIS rules of origin of 20 November 2009, 5.1, 6.1–6.4", "Договор о зоне свободной торговли от 18.10.2011 (СНГ), ст. 2; Правила определения страны происхождения товаров в СНГ (Соглашение от 20.11.2009), пп. 5.1, 6.1–6.4"),
    note: b("For the CIS free trade regime: the original certificate on form CT-1 from the authorised body of the goods' state; for goods of that origin worth no more than USD 5,000 in one consignment, a declaration of origin will do. Sold between residents of the states party to the rules", "Для режима свободной торговли СНГ: оригинал сертификата формы СТ-1 уполномоченного органа государства происхождения; для товаров этого происхождения стоимостью не более 5 000 долларов США в одной партии достаточно декларации о происхождении товара. Поставка между резидентами государств — участников Соглашения о Правилах") })),
  // Uzbekistan's and Turkmenistan's goods, proved under the CIS rules of 1993 (origin-fta-cis93, origin-fta-tm)
  ...(["UZ", "TM"] as const).map((cc): Rule => ({ id: `O-COO-${cc}`, layer: "origin", type: "COO", label: b("Certificate of origin, form CT-1", "Сертификат о происхождении товара формы СТ-1"), owner: "exporter", due: "before_shipping",
    when: { trigger: { all: [{ fta: true }, { country: [cc] }] } }, law: [cc === "UZ" ? "origin-fta-cis93" : "origin-fta-tm"], active: true,
    source: cc === "UZ" ? b("Treaty on a Free Trade Area of 18 October 2011 (CIS), Art. 2, and its protocol with Uzbekistan of 31 May 2013; the CIS rules of origin of 24 September 1993, points 9, 10, 14, 17", "Договор о зоне свободной торговли от 18.10.2011 (СНГ), ст. 2, и Протокол о его применении с Узбекистаном от 31.05.2013; Правила определения страны происхождения товаров от 24.09.1993, пп. 9, 10, 14, 17")
      : b("Agreement between Russia and Turkmenistan on free trade of 11 November 1992, Art. 1; the CIS rules of origin of 24 September 1993, points 9, 10, 14, 17", "Соглашение между Правительством РФ и Правительством Туркменистана о свободной торговле от 11.11.1992, ст. 1; Правила определения страны происхождения товаров от 24.09.1993, пп. 9, 10, 14, 17"),
    note: b("The certificate on form CT-1 from the authorised body of the goods' state, in Russian without corrections; for a consignment worth up to USD 5,000, the exporter's declaration of origin on the invoice will do. Exported and imported by residents of the CIS free trade area's states", "Сертификат формы СТ-1 уполномоченного органа государства происхождения на русском языке без исправлений; для партии стоимостью до 5 000 долларов США достаточно декларирования страны происхождения экспортером в счете-фактуре. Экспорт и ввоз — резидентами государств зоны свободной торговли СНГ") })),
  // Abkhazia's and South Ossetia's goods, on the CIS rules of 2009 as Russia applies them (origin-fta-ab-os; RC-13)
  ...(["AB", "OS"] as const).map((cc): Rule => ({ id: `O-COO-${cc}`, layer: "origin", type: "COO", label: b("Certificate of origin, form CT-1", "Сертификат о происхождении товара формы СТ-1"), owner: "exporter", due: "before_shipping",
    when: { trigger: { all: [{ fta: true }, { country: [cc] }] } }, law: ["origin-fta-ab-os"], active: true,
    source: cc === "AB" ? b("Agreement between Russia and Abkhazia on the trade regime in goods of 28 May 2012, Arts. 1, 3; the CIS rules of origin of 20 November 2009, 5.1, 6.1–6.4", "Соглашение между Правительством РФ и Правительством Республики Абхазия о режиме торговли товарами от 28.05.2012, ст. 1, 3; Правила определения страны происхождения товаров в СНГ (Соглашение от 20.11.2009), пп. 5.1, 6.1–6.4")
      : b("Agreement between Russia and South Ossetia on the trade regime in goods of 2 March 2012, Arts. 1, 2; the CIS rules of origin of 20 November 2009, 5.1, 6.1–6.4", "Соглашение между Правительством РФ и Правительством Республики Южная Осетия о режиме торговли товарами от 02.03.2012, ст. 1, 2; Правила определения страны происхождения товаров в СНГ (Соглашение от 20.11.2009), пп. 5.1, 6.1–6.4"),
    note: b("The original certificate on form CT-1 from the Republic's authorised body; for goods of that origin worth no more than USD 5,000 in one consignment, a declaration of origin will do", "Оригинал сертификата формы СТ-1 уполномоченного органа республики; для товаров этого происхождения стоимостью не более 5 000 долларов США в одной партии достаточно декларации о происхождении товара") })),
  // Georgia's goods, on the certificate on form CT-1 the FCS takes under the MFA's note (origin-fta-ge)
  { id: "O-COO-GE", layer: "origin", type: "COO", label: b("Certificate of origin, form CT-1", "Сертификат о происхождении товара формы СТ-1"), owner: "exporter", due: "before_shipping",
    when: { trigger: { all: [{ fta: true }, { country: ["GE"] }] } }, law: ["origin-fta-ge"], active: true,
    source: b("Agreement between Russia and Georgia on free trade of 3 February 1994, Arts. 1, 2; the MFA's note of 16 March 2010 No. 1968/4дснг", "Соглашение между Правительством РФ и Правительством Республики Грузия о свободной торговле от 03.02.1994, ст. 1, 2; нота МИД России от 16.03.2010 № 1968/4дснг"),
    note: b("The original certificate on form CT-1 of 12 boxes from Georgia's authorised body, printed in Russian on a protected form, no facsimile signatures; no declaration of origin in its place", "Оригинал сертификата формы СТ-1 (12 граф) уполномоченного органа Грузии, в печатном виде на русском языке на защищенном бланке, без факсимиле подписей; декларация о происхождении его не заменяет") },
  // (last of the certificates of origin: where an agreement's or the preferences' certificate is asked, it stands for this one, the first rule that asks a document naming it)
  // goods on the list of Government Decree No. 778 (the ban on goods of the states it names, which depends on the origin alone):
  // customs asks to confirm the origin where it doubts it, and the release waits for it, so the certificate comes before
  // shipping whatever the origin; the declaration of origin on the invoice stands for it only where customs doesn't ask (В-07)
  { id: "O-COO-778", layer: "origin", type: "COO", owner: "exporter", due: "before_shipping", when: { union: false, trigger: { all: [{ hs: EMBARGO }, { not: { country: UNION_MEMBERS } }] } }, active: true,
    source: b("Government Decree No. 778 of 7 August 2014; EAEU Customs Code, Art. 29(3): customs may ask the documents confirming the origin", "Постановление Правительства РФ от 07.08.2014 № 778; ТК ЕАЭС, ст. 29 п. 3: таможенный орган вправе потребовать документы, подтверждающие происхождение товаров"),
    note: b("These goods are on the list of goods barred from the states the decree names, by their origin alone. Customs asks for proof of the origin where it has signs of doubt, and the release is held up without it: the certificate of origin, issued in the country of origin, comes before shipping",
      "Эти товары включены в перечень товаров, запрещенных к ввозу из стран, названных в постановлении, только по стране происхождения. При признаках сомнения таможня требует подтверждение происхождения, и без него выпуск задерживается: сертификат о происхождении товара, выданный в стране происхождения, нужен до отгрузки") },
  // one item (a machine, a line, a vehicle) shipped in parts and declared under the complete item's code: the
  // specification of its components always (ОПИ 2а), and in several consignments customs' classification decision and the
  // notification of the supplies before the first is declared (ТК ЕАЭС ст. 117; 289-ФЗ ст. 16, 103; Анжелика's points,
  // 14 December)
  { id: "B-PARTS-SPEC", layer: "baseline", type: "BOM", label: b("Specification of the components", "Спецификация компонентов"), owner: "exporter", due: "before_declaration", when: { parts: ["one", "several"] }, active: true,
    source: b("General Rule 2(a) of the EAEU's commodity nomenclature: an item unassembled or disassembled is classified as the complete item; EAEU Customs Code, Art. 117: components declared in several consignments", "Основное правило интерпретации ТН ВЭД 2а: изделие в несобранном или разобранном виде классифицируется как изделие в сборе; ТК ЕАЭС, ст. 117: декларирование компонентов разными товарными партиями"),
    note: b("Per item: each component, its description in Russian, the item's code, quantity, packages, gross weight, value and currency; under a classification decision, the decision's number", "По каждому изделию: каждый компонент, его описание на русском языке, код изделия, количество, места, вес брутто, стоимость и валюта; при решении о классификации — номер решения") },
  { id: "B-PARTS-DECISION", layer: "baseline", type: "CLASSDEC", owner: "importer", due: "before_declaration", when: { parts: ["several"] }, active: true,
    source: b("EAEU Customs Code, Art. 117(1): components of one item in several consignments are declared under its code on customs' classification decision; Federal Law 289-FZ, Art. 16", "ТК ЕАЭС, ст. 117 п. 1: компоненты одного изделия, ввозимые разными товарными партиями, декларируются по его коду на основании решения таможни о классификации; 289-ФЗ, ст. 16"),
    note: b("The decision customs gave on the declarant's application, before the first consignment: the components and the term to import them in. Without it each part is declared under its own code", "Решение, принятое таможней по заявлению декларанта до ввоза первой партии: компоненты и срок их ввоза. Без него каждая часть декларируется по своему коду") },
  { id: "B-PARTS-NOTICE", layer: "baseline", type: "PLANNOTICE", owner: "broker", due: "before_declaration", when: { parts: ["several"] }, active: true,
    source: b("Federal Law No. 289-FZ, Art. 103(2): before the first consignment is declared, the declarant notifies customs of the planned supplies, with a certified copy of the decision", "289-ФЗ, ст. 103 ч. 2: до декларирования первой товарной партии декларант направляет таможне уведомление о планируемых поставках с заверенной копией решения"),
    note: b("Sent before the first consignment's declaration; the later consignments carry the same one", "Направляется до декларирования первой партии; при последующих партиях прикладывается то же уведомление") },
  // transport mode
  { id: "M-BL", layer: "mode", type: "BL", owner: "forwarder", due: "before_arrival", when: { modes: ["sea"] }, active: true, source: S.bl,
    note: b("Shows the number of originals and the on-board note. The consignee is the importer or, paid through the banks, as the credit or the collection says: to the bank's order, or to order and endorsed", "Указывает число оригиналов и отметку о погрузке на борт. Грузополучатель — российский импортер или, при оплате через банки, как указано в аккредитиве или инкассо: приказу банка либо ордерный с индоссаментом") },
  { id: "M-AWB", layer: "mode", type: "AWB", owner: "forwarder", due: "before_arrival", when: { modes: ["air"] }, active: true, source: b("EAEU Customs Code, Art. 89(1)(3): the air carrier's documents on arrival, the air waybill among them", "ТК ЕАЭС, ст. 89 п. 1 подп. 3: документы и сведения, представляемые авиаперевозчиком при прибытии, в том числе авиагрузовая накладная"),
    note: b("Master or house air waybill", "Авианакладная перевозчика (Master AWB) или экспедитора (House AWB)") },
  { id: "M-CMR", layer: "mode", type: "CMR", owner: "forwarder", due: "before_arrival", when: { modes: ["land"], multimodal: false }, active: true, source: b("EAEU Customs Code, Art. 89(1)(1): the road carrier's documents on arrival, the consignment note (CMR) among them", "ТК ЕАЭС, ст. 89 п. 1 подп. 1: документы и сведения, представляемые автоперевозчиком при прибытии, в том числе международная товаротранспортная накладная (CMR)"),
    note: b("Truck plate and consignee", "Номер грузовика и грузополучатель") },
  // the road carrier's papers: the vehicle's, and under a TIR carnet the carnet and the vehicle's approval for carriage under
  // customs seal; each the carrier's own, added where it applies (QA RL-06)
  { id: "M-VEHDOC", layer: "mode", type: "VEHDOC", owner: "carriage", due: "before_arrival", when: { modes: ["land"], multimodal: false, posts: Object.keys(POSTS).filter((k) => POSTS[k].mode === "land" && !POSTS[k].inland) }, active: true,
    source: b("EAEU Customs Code, Art. 89(1)(1): the documents on the international road vehicle, which the carrier presents on arrival", "ТК ЕАЭС, ст. 89 п. 1 подп. 1: документы на транспортное средство международной перевозки, которые перевозчик представляет при прибытии"),
    note: b("The tractor's and the trailer's registration certificates, and the right to use them", "Свидетельства о регистрации тягача и прицепа и право пользования ими"),
    optional: b("The carrier shows customs the vehicle's papers on arrival; with them on the file the plates on the consignment note are checked against them", "Перевозчик показывает таможне документы на транспортное средство при прибытии; если они в досье, госномера в CMR сверяются с ними") },
  // (by road to a post inland, under customs transit: the transit declaration names the vehicle, its country and its
  // carrier, so the vehicle's papers are on the file, with the driver and the carrier's right to the vehicle; Анжелика's
  // points, 14 December)
  { id: "M-VEHDOC-TRANSIT", layer: "mode", type: "VEHDOC", owner: "carriage", due: "before_arrival",
    when: { modes: ["land"], multimodal: false, posts: Object.keys(POSTS).filter((k) => POSTS[k].mode === "land" && POSTS[k].inland) }, active: true,
    source: b("EAEU Customs Code, Art. 89(1)(1): the documents on the international road vehicle; Art. 143(1)(3)–(4): the goods identified, and the vehicle fit for carriage under customs seal, to be placed under customs transit", "ТК ЕАЭС, ст. 89 п. 1 подп. 1: документы на транспортное средство международной перевозки; ст. 143 п. 1 подп. 3–4: идентификация товаров и соответствие транспортного средства требованиям для перевозки под таможенными пломбами при помещении под таможенный транзит"),
    note: b("The tractor's and the trailer's registration certificates, the driver's name and identity document, and, where the vehicle isn't the carrier's own, its power of attorney (a lease is its own document)", "Свидетельства о регистрации тягача и прицепа, ФИО и документ, удостоверяющий личность водителя, а если транспортное средство не в собственности перевозчика — доверенность (договор аренды — отдельный документ)") },
  // (the lease of a tractor or trailer the carrier doesn't own, as its own document beside the registration certificates:
  // the vehicle's documents saying "on a lease" wait for it, road.ts vehicleCheck; TR-01, the audit of 14 December)
  // (this and the carnet, its approval and the contracts of carriage below are for goods under customs on the way: goods of
  // the Union from a member state cross no customs border, but through a non-member state, under transit; engine.ts underCustoms)
  { id: "M-VEHLEASE", layer: "mode", type: "VEHLEASE", owner: "carriage", due: "before_arrival", when: { modes: ["land"], multimodal: false, underCustoms: true }, active: true,
    source: b("Civil Code, Part Two, Arts. 632, 642: the lease of a vehicle, with or without its crew; EAEU Customs Code, Art. 89(1)(1): the documents on the international road vehicle", "ГК РФ, ст. 632, 642: договор аренды транспортного средства с экипажем и без экипажа; ТК ЕАЭС, ст. 89 п. 1 подп. 1: документы на транспортное средство международной перевозки"),
    note: b("The lease of the tractor or the trailer the carrier doesn't own", "Договор аренды тягача или прицепа, не находящегося в собственности перевозчика"),
    optional: b("Where the carrier holds the tractor or the trailer on a lease: the lease, which goes with the registration certificates", "Если тягач или прицеп у перевозчика в аренде: договор аренды, который прилагается к свидетельствам о регистрации") },
  { id: "M-TIR", layer: "mode", type: "TIR", owner: "carriage", due: "before_arrival", when: { modes: ["land"], multimodal: false, underCustoms: true }, active: true,
    source: b("TIR Convention, Art. 3(b): carriage under a TIR carnet issued by an authorised association", "Конвенция МДП, ст. 3 п. b: перевозка с применением книжки МДП, выданной признанным объединением"),
    note: b("The TIR carnet the truck travels under", "Книжка МДП, по которой следует автомобиль"),
    optional: b("If the goods come under a TIR carnet: the carnet, and the vehicle's approval for carriage under customs seal", "Если товары идут по книжке МДП: книжка и допущение транспортного средства к перевозке под таможенными пломбами") },
  { id: "M-TIRAPPR", layer: "mode", type: "TIRAPPR", owner: "carriage", due: "before_arrival", when: { modes: ["land"], multimodal: false, underCustoms: true }, active: true,
    source: b("TIR Convention, Arts. 3(a) and 12: the vehicle is approved for carriage under customs seal, by a certificate of approval", "Конвенция МДП, ст. 3 п. a и ст. 12: транспортное средство допущено к перевозке под таможенными пломбами, свидетельство о допущении"),
    note: b("The certificate of approval of the tractor and trailer", "Свидетельство о допущении тягача и прицепа"),
    // (under customs transit, to a post inland or through a non-member state, its own line: engine.ts ruleOptional)
    optional: b("Under a TIR carnet: the certificate that the vehicle is approved for carriage under customs seal (TIR Convention, Arts. 3, 12). Goods too large to seal are identified by customs otherwise (EAEU Customs Code, Art. 341), and the special permit for a heavy or oversized vehicle goes with the truck (Federal Law 257-FZ, Art. 31)", "При перевозке по книжке МДП: свидетельство о допущении транспортного средства к перевозке под таможенными пломбами (Конвенция МДП, ст. 3, 12). Груз, который нельзя опломбировать, таможня идентифицирует иначе (ТК ЕАЭС, ст. 341), а специальное разрешение на движение тяжеловесного и (или) крупногабаритного транспортного средства следует с машиной (257-ФЗ, ст. 31)") },
  // the contracts of the carriage, by road: the forwarder's with its client, and the carrier's (and its subcontractors'),
  // which a change of truck makes a chain (Анжелика's points, 14 December)
  { id: "M-FWDCONTRACT", layer: "mode", type: "FWDCONTRACT", owner: "carriage", due: "before_arrival", when: { modes: ["land"], underCustoms: true }, active: true,
    source: b("Civil Code, Part Two, Arts. 801, 802: the freight forwarding contract; EAEU Customs Code, Art. 108(1)(3): the documents confirming the authority of whoever files the declaration", "ГК РФ, ст. 801, 802: договор транспортной экспедиции; ТК ЕАЭС, ст. 108 п. 1 подп. 3: документы, подтверждающие полномочия лица, подающего декларацию"),
    note: b("The contract under which the forwarder organises the carriage", "Договор, по которому экспедитор организует перевозку"),
    // (under customs transit with a forwarder on the file, the transit declaration's part too: engine.ts ruleOptional)
    optional: b("Shows customs who organised the carriage", "Показывает таможне, кто организовал перевозку") },
  { id: "M-CARRCONTRACT", layer: "mode", type: "CARRCONTRACT", owner: "carriage", due: "before_arrival", when: { modes: ["land"], handover: false, underCustoms: true }, active: true,
    source: b("Civil Code, Part Two, Art. 785: the contract of carriage; CMR, Art. 4: the consignment note confirms it", "ГК РФ, ст. 785: договор перевозки груза; КДПГ, ст. 4: договор подтверждается накладной"),
    note: b("The carrier's contract, and its subcontracts where it hands the carriage on", "Договор с перевозчиком и договоры с соисполнителями, если он передает перевозку"),
    optional: b("Shows customs and the bank who carries the goods and on whose order, where the consignment note names a carrier the importer didn't contract", "Показывает таможне и банку, кто и по чьему поручению перевозит груз, если в CMR указан перевозчик, с которым импортер не заключал договор") },
  // a change of truck on the way (перецепка): each carrier after the first joins the contract by taking the goods and the
  // consignment note (КДПГ ст. 34–35); the whole chain, from whoever ordered the carriage to the carrier that delivers, is
  // on the file, with who hands over and receives the goods, and the onward vehicle's papers; under customs transit the
  // change is customs' to permit (ТК ЕАЭС ст. 150 п. 1 подп. 3)
  { id: "M-HANDOVER-CHAIN", layer: "mode", type: "CARRCONTRACT", label: b("Contracts of carriage along the chain", "Договоры перевозки по всей цепочке"), owner: "carriage", due: "before_arrival", when: { modes: ["land"], handover: true }, active: true,
    source: b("CMR, Arts. 34, 35: successive road carriers, each a party to the contract by taking the goods and the consignment note; Civil Code, Part Two, Art. 785", "КДПГ, ст. 34, 35: последовательные автоперевозчики, каждый становится стороной договора, принимая груз и накладную; ГК РФ, ст. 785"),
    note: b("The contract between whoever ordered the carriage and the first carrier, and each contract down the chain to the carrier that takes the goods on after the change of truck, intermediaries included: each names who orders and who carries", "Договор между заказчиком перевозки и первым перевозчиком и каждый договор по цепочке до перевозчика, который везет груз после перецепки, включая посредников: в каждом указаны заказчик и перевозчик") },
  { id: "M-HANDOVER-POA", layer: "mode", type: "POA", owner: "carriage", due: "before_arrival", when: { modes: ["land"], handover: true }, active: true,
    source: b("CMR, Art. 35(1): the carrier taking the goods from the previous one gives it a dated and signed receipt; EAEU Customs Code, Art. 150(1)(3): the change of vehicle under customs transit with customs' permission", "КДПГ, ст. 35 п. 1: перевозчик, принимающий груз от предыдущего, выдает ему датированную и подписанную расписку; ТК ЕАЭС, ст. 150 п. 1 подп. 3: замена транспортного средства при таможенном транзите с разрешения таможни"),
    note: b("For whoever hands over and whoever receives the vehicle, the goods and the documents at the change of truck", "На лиц, которые передают и принимают транспортное средство, груз и документы при перецепке") },
  { id: "M-HANDOVER-VEHDOC", layer: "mode", type: "VEHDOC", label: b("Onward vehicle's documents", "Документы на транспортное средство после перецепки"), owner: "carriage", due: "before_arrival", when: { modes: ["land"], handover: true }, active: true,
    source: b("EAEU Customs Code, Art. 89(1)(1): the documents on the international road vehicle; Art. 150(1)(3): the change of vehicle under customs transit with customs' permission", "ТК ЕАЭС, ст. 89 п. 1 подп. 1: документы на транспортное средство международной перевозки; ст. 150 п. 1 подп. 3: замена транспортного средства при таможенном транзите с разрешения таможни"),
    note: b("The onward tractor's registration certificate, its driver's name and identity document, and its lease or power of attorney where it isn't the onward carrier's own", "Свидетельство о регистрации тягача после перецепки, ФИО и документ, удостоверяющий личность его водителя, и договор аренды или доверенность, если тягач не в собственности перевозчика") },
  // by rail the СМГС consignment note (or the common CIM/SMGS note), the carrier's on arrival, with the documents the
  // sender attaches to it for customs (СМГС ст. 15, 22)
  { id: "M-CIM", layer: "mode", type: "CIM", owner: "forwarder", due: "before_arrival", when: { modes: ["rail"] }, active: true,
    source: b("EAEU Customs Code, Art. 89(1)(4): the railway carrier's transport documents on arrival; SMGS, Arts. 15 and 22: the consignment note and the documents the sender attaches to it", "ТК ЕАЭС, ст. 89 п. 1 подп. 4: транспортные (перевозочные) документы железнодорожного перевозчика при прибытии; СМГС, ст. 15 и 22: накладная и документы, которые отправитель прикладывает к ней"),
    note: b("The SMGS consignment note, or the common CIM/SMGS note: the stations of departure and destination, the wagon or container, and the consignee. The invoice, the packing list and the certificates go attached to it", "Накладная СМГС или общая накладная ЦИМ/СМГС: станции отправления и назначения, вагон или контейнер, грузополучатель. К ней прикладываются инвойс, упаковочный лист и сертификаты") },
  // (by road under one multimodal bill from origin: the forwarder issues it, the truck's documents are the road carrier's
  // to give at the border)
  { id: "M-FBL", layer: "mode", type: "FBL", label: b("Multimodal bill of lading", "Мультимодальный коносамент"), owner: "forwarder", due: "before_arrival", when: { modes: ["land"], multimodal: true }, active: true,
    source: b("UCP 600 Art. 19: a transport document covering at least two modes of transport; at the border the road carrier presents its own documents for the goods (EAEU Customs Code, Art. 89(1)(1))", "UCP 600, ст. 19: транспортный документ, охватывающий не менее двух видов транспорта; на границе автоперевозчик представляет свои документы на товары (ТК ЕАЭС, ст. 89 п. 1 подп. 1)"),
    note: b("Issued by the forwarder at origin, covering the sea and road legs to the border", "Выдается экспедитором в стране отправления и охватывает морское и автомобильное плечо до границы") },
  // (by sea to an EAEU port, then on by rail in customs transit to a station inland, declared there (postBy): the goods
  // move on from the port under the transit declaration the forwarder files there, the declaration's previous document;
  // TRADE-FLOWS S9b, QA WL-08)
  { id: "M-TRANSIT", layer: "mode", type: "ENTRYDECL", label: b("Transit declaration", "Транзитная декларация"), owner: "forwarder", due: "before_declaration", when: { modes: ["sea"], posts: Object.keys(POSTS).filter((k) => POSTS[k].mode === "rail" && POSTS[k].inland) }, active: true,
    source: b("EAEU Customs Code, Art. 105(3): the transit declaration places the goods under customs transit; Art. 142(3)(2): from the customs office at the place of arrival to an inland customs office", "ТК ЕАЭС, ст. 105 п. 3: транзитная декларация используется при помещении товаров под таможенную процедуру таможенного транзита; ст. 142 п. 3 подп. 2: от таможенного органа в месте прибытия до внутреннего таможенного органа"),
    note: b("Filed at the EAEU port the goods entered by, for the rail leg on to the station of destination. Its registration number is the declaration's previous document", "Подается в порту ЕАЭС, через который ввезены товары, на железнодорожное плечо до станции назначения. Ее регистрационный номер — предшествующий документ декларации") },
  // (by road to a post inland: the goods come on from the border they entered the Union by under customs transit, on the
  // transit declaration the carrier or its forwarder files there, the declaration's previous document; QA RL-01, RC-12):
  // the carrier's own paper, as its vehicle's documents are, so the forwarder's, else whoever contracts the carriage under
  // the terms: under FCA the importer's carrier files it, never the seller (ТК ЕАЭС ст. 83 п. 2, ст. 143; the real
  // shipments' run, 1 January 2027)
  { id: "M-TRANSIT-ROAD", layer: "mode", type: "ENTRYDECL", label: b("Transit declaration", "Транзитная декларация"), owner: "carriage", due: "before_declaration",
    when: { modes: ["land"], posts: Object.keys(POSTS).filter((k) => POSTS[k].mode === "land" && POSTS[k].inland) }, active: true,
    source: b("EAEU Customs Code, Art. 105(1)(2): the transit declaration; Art. 142(3)(2): from the customs office at the place of arrival to an inland customs office; Art. 144: the term of customs transit", "ТК ЕАЭС, ст. 105 п. 1 подп. 2: транзитная декларация; ст. 142 п. 3 подп. 2: от таможенного органа в месте прибытия до внутреннего таможенного органа; ст. 144: срок таможенного транзита"),
    note: b("Filed at the post the truck enters the Union by (in Belarus, for goods from the European Union's states), for the road leg to the post inland, within the term customs sets; a TIR carnet may stand for it. Its registration number is the declaration's previous document", "Подается на посту, через который автомобиль въезжает на территорию Союза (для товаров из государств Евросоюза — в Беларуси), на перевозку до внутреннего таможенного поста в установленный таможней срок; ее может заменять книжка МДП. Ее регистрационный номер — предшествующий документ декларации") },
  // (the line's release of the goods: the declaration is made against it where the customs system asks it, else it
  // collects the goods from the terminal once customs releases them; home.ts)
  { id: "M-DO", layer: "mode", type: "DO", owner: "agent", due: HOME.declaration.againstOrder ? "before_declaration" : "before_release", when: { modes: ["sea"] }, active: true, source: S.order,
    note: HOME.declaration.againstOrder ? b("The release to collect the goods, issued after arrival; the declaration is made against it", "Разрешение на получение груза, выдаваемое после прибытия; декларация подается на его основании")
      : b("The line's release to collect the goods from the terminal, issued after arrival against the bill of lading or the sea waybill", "Распоряжение линии о выдаче груза с терминала, выдается после прибытия по коносаменту или морской накладной") },
  // terms of sale: customs values the goods CIF at the port or place of import, adding to the price the freight and the
  // insurance it leaves out, from actual figures (ТК ЕАЭС ст. 38–40). Under E
  // and F terms, and C and D terms whose place lies outside the Union, the buyer pays the freight (to the place, from it):
  // its forwarder's freight invoice. Where the buyer insures, or not, at its own
  // choice, its insurance certificate is an optional document (T-INSBUYER, below)
  // (goods of the Union from another member state have no customs declaration and no customs value: the VAT base is the
  // price payable to the supplier, Договор о ЕАЭС, прил. 18, п. 14; PS-02)
  { id: "T-FREIGHT", layer: "terms", type: "FREIGHT", owner: "freight", due: "before_declaration", when: { buyerPays: "freight", union: false }, active: true,
    source: b("EAEU Customs Code, Art. 40(1)(4): the carriage to the place the goods arrive in the Union is added to the price", "ТК ЕАЭС, ст. 40 п. 1 подп. 4: расходы на перевозку до места прибытия товаров на таможенную территорию Союза добавляются к цене"),
    note: b("The freight to the place the goods arrive in the Union, which customs adds to the price for the value it charges duty on", "Фрахт до места прибытия на таможенную территорию ЕАЭС, который включается в таможенную стоимость (ст. 40 ТК ЕАЭС)") },
  // under CIF and CIP the seller insures the goods and gives the buyer the insurance document (Incoterms 2020, A5),
  // covering them from shipment (UCP 600 Art. 28): the seller's certificate, whatever the payment
  // (Incoterms are terms of a sale: goods supplied free, of no commercial value, carry no seller's duty to insure, the
  // owner's question 13 of 9 December)
  { id: "T-INSCERT", layer: "terms", type: "INSCERT", owner: "exporter", due: "before_shipping", when: { incoterms: INCOTERMS.filter((r) => INCOTERM_RULES[r].insures === "seller"), payments: ["advance", "open", "cad", "lc"] }, active: true,
    source: b("Incoterms 2020, CIF and CIP, article A5: the seller insures and provides the buyer with the insurance document", "Инкотермс 2020, CIF и CIP, статья A5: продавец страхует и передает покупателю страховой документ"),
    note: b("Cover taken out under the terms of sale, from shipment to the destination", "Страхование по условиям продажи от отгрузки до места назначения") },
  // where the terms leave the insurance to the buyer (EXW, FCA, FAS, FOB, CFR, CPT: Incoterms 2020 B5, no obligation
  // either way), a buyer that insured adds its certificate or policy, and customs adds the premium paid to the value; one
  // that didn't adds nothing (the EAEU rules on value set no notional rate). Optional: no law makes cargo insurance
  // compulsory for any goods or mode, and under a letter of credit on these terms the importer's bank has it insure, on the
  // credit application (docs/build/TRADE-FLOWS.md S3), not on this file
  { id: "T-INSBUYER", layer: "terms", type: "INSCERT", owner: "importer", due: "before_declaration", when: { buyerPays: "insurance", union: false }, active: true,
    label: b("Insurance certificate or policy", "Страховой сертификат или полис"),
    source: b("EAEU Customs Code, Art. 40(1)(6): the insurance of that carriage is added to the price; Incoterms 2020, B5: the buyer insures at its own choice", "ТК ЕАЭС, ст. 40 п. 1 подп. 6: расходы на страхование этой перевозки добавляются к цене; Инкотермс 2020, B5: покупатель страхует по своему выбору"),
    note: b("The cover the buyer took out from shipment to the Union's border, with its premium", "Страхование, оформленное покупателем от отгрузки до границы ЕАЭС, с премией"),
    optional: b("If the goods were insured: customs adds the premium to the value", "Если товары застрахованы: таможня добавляет премию к стоимости") },
  // payment: under a letter of credit the documents have to comply with its terms, so the credit is in the file
  // the sale's terms first: the bank issues a credit on the applicant's application with the supplier's proforma; paid
  // in advance, the importer pays against it
  // the deal comes first whatever the payment (docs/build/TRADE-FLOWS.md S3): the seller's shipping documents follow it
  { id: "P-PROFORMA", layer: "payment", type: "PROFORMA", owner: "exporter", due: "before_shipping", when: { payments: ["lc", "advance", "cad", "open"] }, active: true, source: b("The sale's terms (TRADE-FLOWS S3); under a credit, ICC Uniform Customs and Practice for Documentary Credits (UCP 600) and Russian banks' credit application forms; under a collection, the terms the ICC Uniform Rules for Collections (URC 522) work on", "Условия сделки (TRADE-FLOWS S3); при аккредитиве — Унифицированные правила и обычаи для документарных аккредитивов МТП (UCP 600) и формы заявлений на аккредитив российских банков; при инкассо — условия, на которых работают Унифицированные правила по инкассо МТП (URC 522)"),
    note: b("The goods, quantities, prices, the Incoterm and the payment term: the importer applies for its credit, pays in advance, or has its bank collect, against it", "Товары, количества, цены, Инкотермс и условия оплаты: под нее импортер подает заявление на аккредитив, платит авансом или поручает банку инкассо") },
  // paid in advance: the confirmation of the transfer against the proforma, from the importer's bank or whoever paid for
  // it (an agent, audit 3 TF-01), which the seller traces the payment with; the seller ships once the money is in its
  // account (a confirmation shows the transfer was sent, not that it arrived)
  { id: "P-SETTLE", layer: "payment", type: "SETTLE", owner: "importer", due: "before_shipping", when: { payments: ["advance"] }, active: true, source: b("Under advance payment, the sale's terms: the buyer pays against the seller's proforma invoice before the goods ship", "При предоплате — условия сделки: покупатель платит по проформе-инвойсу продавца до отгрузки товаров"),
    note: b("The confirmation of the transfer to the seller (a SWIFT MT103, a payment order or whoever paid's report): the seller traces the payment with it, and ships once the money is in its account", "Подтверждение перевода продавцу (SWIFT MT103, платежное поручение или отчет того, кто платил): по нему продавец отслеживает платеж и отгружает, когда деньги поступят на его счет") },
  { id: "P-LC", layer: "payment", type: "LC", owner: "importer", due: "before_shipping", when: { payments: ["lc"] }, active: true, source: b("ICC Uniform Customs and Practice for Documentary Credits (UCP 600)", "Унифицированные правила и обычаи для документарных аккредитивов МТП (UCP 600)"),
    note: b("The issued credit: its number, amount, latest shipment date, expiry and the documents it calls for", "Открытый аккредитив: его номер, сумма, последняя дата отгрузки, срок действия и требуемые документы") },
  // a collection against acceptance: the seller's draft goes with the documents, and the importer accepts it at the
  // collecting bank to take them (URC 522, Art. 7)
  { id: "P-BOE", layer: "payment", type: "BOE", owner: "exporter", due: "before_arrival", when: { payments: ["cad"], collections: ["da"] }, active: true, source: b("ICC Uniform Rules for Collections (URC 522), Art. 2 and 7", "Унифицированные правила по инкассо МТП (URC 522), ст. 2 и 7"),
    note: b("A draft drawn on the importer, sent with the documents for collection: the bank releases them once the importer accepts it", "Тратта, выставленная на импортера и направленная с документами на инкассо: банк выдает их после ее акцепта импортером") },
  // goods: built from the requirements (regulation/requirements.ts): the agencies the ТН ВЭД names on each line and
  // the goods each agency's law covers; the type of goods until the codes are known
  ...goodsRules(),
];
for (const r of RULES) if (r.label) NAMED_RULES.set(r.id, r.label);

export const HS_NAME: Record<string, Bi> = {
  "9405": b("Lamps and lighting fittings", "Лампы и светильники"),
  "8539": b("LED lamps", "Светодиодные лампы"),
  "0910": b("Spices", "Пряности"),
  "0904": b("Pepper and chillies", "Перец и перец чили"),
  "7216": b("Steel profiles", "Стальные профили"),
  "0804": b("Dates", "Финики"),
  "2009": b("Date molasses", "Финиковая патока"),
  "8418": b("Refrigerators", "Холодильники"),
  "5208": b("Cotton fabrics", "Хлопчатобумажные ткани"),
  "8483": b("Transmission parts", "Детали трансмиссии"),
  "4011": b("Tyres", "Шины"),
  "6907": b("Ceramic tiles", "Керамическая плитка"),
};

// ------------------------------------------------------------------ what a document states, by kind

/**
 * The document types that state the same fields: the entry form asks for them (live mode), and a reader reads them
 * (server/src/reader). One list, so the two never drift.
 */
export const DOC_GROUPS = {
  commercial: ["INV", "PROFORMA"],
  packing: ["PL", "WEIGHT"],
  sea: ["BL", "EBL", "HBL", "FBL", "SWB", "BIMCO"],
  air: ["AWB", "HAWB"],
  road: ["CMR", "TIR"],
  rail: ["CIM"],
  certificate: ["HEALTH", "PHYTO", "VET", "HALAL", "IMPPERMIT", "SGR", "REGCERT", "COC", "TYPE", "DOCONF", "AGENCY", "SDS", "COA", "FUMIGATION", "INSPECTION", "FREESALE", "DUALUSE", "CITES"],
  /** what the goods cost to carry and insure to Russia, which customs adds to the price where the price leaves it out */
  charges: ["FREIGHT", "INSCERT", "INSPOL"],
  paper: ["CR", "SIG", "CBL", "EXTRACT", "UBO", "AUTH", "BANKLIC", "SHIPAGENT", "AGENTAPPT", "CARRIAGE"],
  /** certificates that cover the consignment's packages, weight and batches */
  coversGoods: ["HEALTH", "PHYTO", "VET", "HALAL", "IMPPERMIT", "FUMIGATION", "INSPECTION", "COC"],
} satisfies Record<string, DocType[]>;
/** The documents an Excel workbook may be the file of: an invoice, a packing list, a weight list, and the contract's
 * specification of the goods, sent as the contract's file (В-43; the owner, 8 December; the others come as PDFs or photos). */
export const SHEET_TYPES: DocType[] = [...DOC_GROUPS.commercial, ...DOC_GROUPS.packing, "CONTRACT"];
/** Whether a document's file may be an Excel workbook. */
export const takesSheet = (t?: DocType | "") => !!t && SHEET_TYPES.includes(t);
/** What the file picker offers for a document: a PDF or photos of its pages, and a workbook (.xlsx, .xls) where it may be one. */
export const pickerAccept = (t?: DocType | "") =>
  takesSheet(t) ? ".pdf,image/*,.xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" : ".pdf,image/*";
/** Every mode's transport documents as the groups hold them, the TIR carnet with the road's: one list for whatever asks
 * "a transport document of any mode" (a list of its own once left the rail note out, simulated runs 29 November). */
export const MODE_DOCS: DocType[] = [...DOC_GROUPS.sea, ...DOC_GROUPS.air, ...DOC_GROUPS.road, ...DOC_GROUPS.rail];
/** Every document of carriage: the bills of lading and waybills by sea, air and road, and the rail note (UCP 600, Art. 19–25). */
export const CARRIAGE_TYPES: DocType[] = ["BL", "EBL", "HBL", "FBL", "BIMCO", "SWB", "AWB", "HAWB", "CMR", "CIM"];
/** The transport documents that carry no title: the carrier delivers to the consignee they name, original or not. */
export const WAYBILLS: DocType[] = ["SWB", "AWB", "HAWB", "CMR", "CIM"];
/**
 * Tariff codes as staff write them for a rule ("2523, 2523.29"): headings or lines of 2 to 10 digits, each once; empty
 * when any of them isn't one (the command takes 500 at most).
 */
export function tariffCodes(text: string): string[] {
  const parts = text.split(/[\s,;]+/).map((x) => x.replace(/\./g, "")).filter(Boolean);
  return parts.length <= 500 && parts.every((x) => /^\d{2,10}$/.test(x)) ? [...new Set(parts)] : [];
}
/** A forwarder's own transport documents, issued under the carrier's master bill (engine.ts underHouseBill). */
export const HOUSE_BILLS: DocType[] = ["HBL", "HAWB"];
/** The transport document a file's checklist asks for, one per mode: the bill of lading (or eBL, or sea waybill), the air
 * waybill, the road consignment note. */
/** The consignment notes goods travel under by land: the road's (CMR) and the rail's (CIM / SMGS). */
export const CONSIGNMENT_NOTES: DocType[] = ["CMR", "CIM"];
/** The bill on an eBL file: the eBL itself, or the bill of lading's row on a file whose bill is an eBL. Issued in Sila by
 * the carrier's side, passed on in Sila, never uploaded or handed to someone to send. */
export const eblBill = (s: Pick<Shipment, "billKind">, type: DocType) => type === "EBL" || (type === "BL" && s.billKind === "ebl");
/** A sea file's bill by the form the parties agreed for it: a sea waybill, an eBL, else the paper bill of lading. */
export const billForm = (s: Pick<Shipment, "mode" | "billKind">, type: DocType): DocType =>
  type === "BL" && s.mode === "sea" ? (s.billKind === "swb" ? "SWB" : s.billKind === "ebl" ? "EBL" : "BL") : type;
/**
 * A document as the order names it to the supplier, among the terms it accepts: the bill by the form the parties agreed
 * (an eBL by its own name: the supplier books with a line that issues it in Sila), else as the file lists it. An eBL
 * order read "Bill of lading" (run L10 on Test, 11 November; D460).
 */
export const orderedAs = (s: Pick<Shipment, "mode" | "billKind">, i: { type: DocType; label: Bi }): Bi =>
  billForm(s, i.type) === "EBL" ? BILL_KINDS.find((x) => x.k === "ebl")!.name : i.label;
export const TRANSPORT_ITEMS: DocType[] = ["BL", "EBL", "SWB", "AWB", "CMR", "FBL", "CIM"];
/** The carrier's own papers, by the rule that asks for them: owed by the forwarder, else by whoever contracts the carriage
 * (engine.ts ownerOf "carriage"): its vehicle's documents, its TIR carnet, its contracts, the transit declaration by road. */
const CARRIAGE_RULE_IDS = new Set(RULES.filter((r) => r.owner === "carriage").map((r) => r.id));
export const carriagePaper = (i: { rule?: string }) => !!i.rule && CARRIAGE_RULE_IDS.has(i.rule);
/**
 * A transport document comes with its sailing, from the carrier's schedule: when the goods left and when they are
 * expected. Its form asks them (submit.tsx), and the file takes it only with the arrival (actions.ts submitDocument):
 * one rule for both, the multimodal bill and the sea waybill as much as the bill of lading.
 */
export const givesSailing = (t: DocType) => TRANSPORT_ITEMS.includes(t);
/**
 * The facts every reader of a file takes from here, never from a list of its own (the owner, 9 November: "everything
 * should be part of functions so it adjusts automatically and doesn't grow stale"). The audit of 9 November found the
 * transport document written out by hand in 32 places, in 11 versions: the multimodal bill missing from the journey's
 * "Shipped", the desks and a bank's release, the eBL from a credit's call. server/scripts/check-facts.mjs holds the count.
 */
/** The row of the file's checklist for its transport document: the bill of lading (paper, eBL or sea waybill: one row,
 * its document says which), the multimodal bill, the air waybill or the road consignment note. */
export const transportRow = <I extends { type: DocType; question?: string }>(s: { checklist: I[] }): I | undefined =>
  s.checklist.find((i) => TRANSPORT_ITEMS.includes(i.type) && !i.question);
/** The type of that row, by the file's mode, before it is on the checklist or found. */
export const transportRowType = (s: Pick<Shipment, "mode" | "multimodal">): DocType =>
  s.mode === "air" ? "AWB" : s.multimodal ? "FBL" : s.mode === "land" ? "CMR" : s.mode === "rail" ? "CIM" : "BL";
/** The type of the transport document itself, as a bank's call or its name has it: the bill's row by sea is filled by a
 * sea waybill where the parties chose one. */
export const transportDocType = (s: Pick<Shipment, "mode" | "multimodal" | "billKind">): DocType =>
  s.mode === "sea" && s.billKind === "swb" ? "SWB" : transportRowType(s);
/** The bill of lading's row by sea, paper or eBL (a sea waybill sent for it fills the same row). */
export const BILLS: DocType[] = ["BL", "EBL"];
export const isBill = (t: DocType) => BILLS.includes(t);
export const billRow = <I extends { type: DocType }>(s: { checklist: I[] } | null | undefined): I | undefined => s?.checklist.find((i) => isBill(i.type));
/** The documents of title a bill made out to order can be: the bill of lading (paper or eBL) and the multimodal bill
 * (UCP 600 Art. 19-20; originals.ts sends both as the full set). */
export const TITLE_BILLS: DocType[] = ["BL", "EBL", "FBL"];
/** The bills of lading by sea, as documents, an eBL first (the sea waybill included: it is filed in the bill's row). */
export const SEA_BILLS: DocType[] = ["EBL", "BL", "SWB"];
/** The bills that carry the file's bill reference and its containers: by sea, and the multimodal bill from origin. */
export const LADING_DOCS: DocType[] = [...SEA_BILLS, "FBL"];
/** The bills issued as a paper set of originals: the paper bill of lading and the multimodal bill (originals.ts). */
export const ORIGINALS_BILLS: DocType[] = ["BL", "FBL"];
/** The file's transport document passes title by endorsement (unless made out straight to a consignee): a bill of lading
 * by sea, not a sea waybill, or the multimodal bill from origin. Before it is in, by what the file asks. */
export const billOfTitle = (s: Pick<Shipment, "mode" | "multimodal" | "billKind">) => (s.mode === "sea" && s.billKind !== "swb") || !!s.multimodal;
/** A transport document issued in a set of originals on this file, its sender stating how many (UCP 600 Art. 20(a)(iv)):
 * a bill of title of a kind issued in originals (doc-fields.ts reads the count, submit.tsx asks it, actions.ts keeps
 * it). Before 18 November the reader read it on the paper and house bills, the sending step asked it on the paper bill
 * alone, and the action kept it on the paper and multimodal bills. */
export const issuesOriginals = (type: DocType, s?: Pick<Shipment, "mode" | "multimodal" | "billKind">) => ORIGINALS_BILLS.includes(type) && (!s || billOfTitle(s));
/**
 * A document asked for again, by who can put it right: a certificate is replaced by the authority or body that issued
 * it; the supplier's own papers (the invoice, the packing list) are amended.
 */
export const reissuedByIssuer = (t: DocType) => (DOC_GROUPS.certificate as readonly DocType[]).includes(t) || t === "COO";
export const againName = (t: DocType): Bi => (reissuedByIssuer(t)
  ? { en: `Replacement ${lowerFirst(DOC[t].name.en)}`, ru: `Заменяющий документ: ${lowerFirstRu(ruOf(DOC[t].name))}` }
  : { en: `Amended ${lowerFirst(DOC[t].name.en)}`, ru: `Измененный документ: ${lowerFirstRu(ruOf(DOC[t].name))}` });
/** The one sent before, while its replacement or amendment is asked for. */
export const askedAgain = (t: DocType): Bi => (reissuedByIssuer(t) ? b("Replacement requested", "Запрошена замена") : b("Amendment requested", "Запрошено изменение"));
export type EntryKind = "invoice" | "packing" | "origin" | "transport" | "certificate" | "paper" | "credit" | "charges";
/** How a document type is entered or read; none for a type that states nothing beyond its number and date. */
export function entryKind(t: DocType): EntryKind | undefined {
  const g = DOC_GROUPS as Record<string, DocType[]>;
  if (g.commercial.includes(t) || t === "EXPORTDECL") return "invoice";
  if (g.packing.includes(t)) return "packing";
  if (t === "COO") return "origin";
  if (g.sea.includes(t) || g.air.includes(t) || g.road.includes(t)) return "transport";
  if (g.certificate.includes(t)) return "certificate";
  if (g.charges.includes(t)) return "charges";
  if (g.paper.includes(t)) return "paper";
  if (t === "LC") return "credit";
  return undefined;
}
