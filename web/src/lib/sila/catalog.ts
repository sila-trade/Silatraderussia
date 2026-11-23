import { spellOut } from "./spell";
import { eblOn } from "./env";
import { type Bi, lowerFirst, termsIn, ruOf, lowerFirstRu } from "../i18n";
import { ISO_COUNTRIES } from "./countries";
import { LIBRARY } from "./library";
import type { Tone } from "../labels";
import { partyPapers, roleOf } from "./parties";
import { goodsRules } from "./regulation/checklist";
import { modeTerms } from "./mode-words";
import { ANTI_DUMPING, namedOrigins } from "./regulation/antidumping";
import type { BlKind, CheckState, ChecklistItem, DeclState, DocType, Goods, ItemState, Layer, Milestone, Mode, Org, Payment, Profile, Question, Rule, Shipment, Stage } from "./types";

// initials of a body spelled out the first time a text uses them (spell.ts)
const b = (en: string, ar: string, ru?: string): Bi => ({ en: spellOut(en), ar, ru });

/** Names for every document type, from the library (research/08 §3). */
/** The nth of a document a file asks several of ("Commercial invoice 2"): a further supplier's, numbered on the file. */
export const nthOf = (label: Bi, n: number): Bi => ({ en: `${label.en} ${n}`, ar: `${label.ar} ${n}`, ru: `${ruOf(label)} ${n}` });
export const DOC = Object.fromEntries(LIBRARY.map((e) => [e.type, { name: e.name, short: e.short }])) as Record<DocType, { name: Bi; short: Bi }>;

/**
 * A document as it is, where its own copy is shown (a bank's lists, a set's cover sheet): a certificate of origin by the
 * form its sender gave it (the GCC's, the Arab one under GAFTA, or a general one), which needn't be the one the file's
 * checklist asked for (a general certificate sent where the GCC's was asked: the origin check says what that means);
 * any other document as docOn names it. `t`: the type to name when there is no copy yet.
 */
export function docAs(s: Parameters<typeof docOn>[0], d: { type: DocType; form?: "gcc" | "arab" | "general" } | undefined, t: DocType = "OTHER"): Bi {
  const rule = d?.type === "COO" ? (d.form === "gcc" ? "O-COO-GCC" : d.form === "arab" ? "O-COO-ARAB" : undefined) : undefined;
  // (a certificate not stated to be the GCC's or the Arab one is a general one, whatever the file asked for)
  if (d?.type === "COO") return (rule && RULES.find((r) => r.id === rule)?.label) || DOC.COO.name;
  return docOn(s, d?.type ?? t);
}

/** A checklist item's document by the name its rule gives it (the GCC certificate of origin), else by its kind: what a
 * further supplier's copy of it is numbered from ("GCC certificate of origin 2"). */
export const ruleName = (i: Pick<ChecklistItem, "type" | "rule">): Bi => (i.rule ? NAMED_RULES.get(i.rule) : undefined) ?? DOC[i.type].name;

/** The name a file's rules give a document of type `t` when every rule asking for one names it the same specific way
 * (the GCC's or the Arab certificate of origin); none when no rule names it, or two rules name it differently. */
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
 * (the undertaking not to dispose of chemicals goes with the customs declaration, Customs Instruction 1/2025; run G,
 * 10 November: it sat among the supplier's documents and customs' list left it out)
 */
export const PERMIT_DOCS: DocType[] = ["COC", "TYPE", "CHEM", "FOOD", "PAAF", "MOH", "AGENCY", "NODISPOSE"];

/** A document by its name and its number, "Inspection report KTIR-1102"; by its name alone where it carries no number, never
 * "Inspection report : …" (run G, 10 November). */
export const docRef = (name: Bi, number?: string): Bi => (number?.trim() ? { en: `${name.en} ${number.trim()}`, ar: `${name.ar} ${number.trim()}`, ru: `${ruOf(name)} ${number.trim()}` } : name);

export type OnFile = (Pick<Shipment, "mode" | "billKind"> & { collection?: Shipment["collection"]; payment?: Shipment["payment"]; bulk?: true; multimodal?: true; transit?: true; financing?: Shipment["financing"]; checklist?: FileRow[] }) | null | undefined;

/**
 * One document named on its file: as its type is (docOn), but an agency's approval by its own row, as a file asking
 * two agencies for theirs holds one row for each (the declaration sheet's permits, the checks' documents, the documents
 * attached one by one).
 */
export function docNamed(s: OnFile, d: { id: string; type: DocType }, form: "name" | "short" = "name"): Bi {
  // (an agency's document, or one Sila doesn't know by its kind, by the name it was asked by)
  const own = d.type === "AGENCY" || d.type === "OTHER" ? s?.checklist?.find((i) => i.doc === d.id && i.label)?.label : undefined;
  return own ?? docOn(s, d.type, form);
}

/**
 * A document's name on a file, as the file was opened: by sea the transport document is the one the parties agreed on
 * it (a sea waybill is not a bill of lading), so every screen, e-mail and PDF names it the way the file does.
 */
export function docOn(s: OnFile, t: DocType, form: "name" | "short" = "name"): Bi {
  // the first point of entry's declaration of goods that passed on under seal, the duty unpaid there, is a transit
  // declaration (GCC Common Customs Law Arts. 69-73; owner, 13 November)
  if (t === "ENTRYDECL" && s?.transit) return { en: "Transit declaration", ar: "بيان العبور", ru: "Транзитная декларация" };
  // a document the file's rules ask for by its own name (a GCC certificate of origin) is named so wherever the file
  // names its type, the opening form's send-on list included (run D, 10 November: "GCC certificate of origin" in the list
  // of what the shipment needs, "Certificate of origin" in the list of what goes to the broker, on one screen)
  const asked = askedName(s?.checklist, t);
  if (asked) return asked;
  if (s?.mode === "sea" && s.billKind === "swb" && (t === "BL" || t === "EBL")) return DOC.SWB[form];
  // bulk on a chartered vessel: the bill of lading is subject to the charter party (UCP 600 Art. 22)
  // by road under one bill from origin: whatever form the forwarder issues it on (FIATA's FBL, usually)
  if (s?.mode === "land" && s.multimodal && t === "FBL") return form === "short" ? { en: "Multimodal B/L", ar: "سند الشحن متعدد الوسائط", ru: "Мультимодальный коносамент" } : { en: "Multimodal bill of lading", ar: "سند الشحن متعدد الوسائط", ru: "Мультимодальный коносамент" };
  if (s?.mode === "sea" && s.bulk && t === "BL") return form === "short" ? { en: "Charter party B/L", ar: "سند الشحن بموجب المشارطة", ru: "Чартерный коносамент" } : { en: "Charter party bill of lading", ar: "سند الشحن بموجب مشارطة الإيجار", ru: "Чартерный коносамент" };
  // the bank, having paid under its credit, sells the goods to the importer under the Murabaha it granted, or releases
  // them against its trust receipt: that is the document it sends (bank.ts requestName)
  // (as bank.ts financedBy: under a credit, or a collection against payment)
  const fin = t === "BANKADV" && s && (s.payment === "lc" || (s.payment === "cad" && s.collection !== "da")) && financingGranted(s) ? financingKind(s) : undefined;
  if (fin === "murabaha") return { en: "Murabaha contract", ar: "عقد المرابحة", ru: "Договор мурабахи" };
  if (fin === "trust_receipt") return { en: "Trust receipt", ar: "إيصال الأمانة", ru: "Сохранная расписка" };
  // the bank's request to the importer is for acceptance of the draft under documents against acceptance
  if (t === "BANKADV" && s?.payment === "cad" && s.collection === "da") return form === "short" ? { en: "Request for acceptance", ar: "طلب القبول", ru: "Требование об акцепте" } : { en: "Bank's request for acceptance", ar: "طلب البنك قبول الكمبيالة", ru: "Требование банка об акцепте" };
  // goods of no commercial value come with no sale's invoice: the supplier's proforma invoice states their value for customs
  if (t === "INV" && s?.payment === "ncv") return form === "short" ? { en: "Proforma invoice", ar: "الفاتورة المبدئية", ru: "Проформа-инвойс" } : { en: "Proforma invoice (no commercial value)", ar: "فاتورة مبدئية (بدون قيمة تجارية)", ru: "Проформа-инвойс (без коммерческой ценности)" };
  return DOC[t]?.[form] ?? { en: t, ar: t };
}
/**
 * Several documents of one type on a file, named once: a transport document covering several suppliers' invoices, each
 * with its packing list and certificate of origin (actions.ts addInvoice). One of them is named as docOn names it.
 */
const PLURAL: Partial<Record<DocType, { name: Bi; short: Bi }>> = {
  INV: { name: { en: "Commercial invoices", ar: "الفواتير التجارية", ru: "Коммерческие инвойсы" }, short: { en: "Invoices", ar: "الفواتير", ru: "Инвойсы" } },
  PL: { name: { en: "Packing lists", ar: "قوائم التعبئة", ru: "Упаковочные листы" }, short: { en: "Packing lists", ar: "قوائم التعبئة", ru: "Упаковочные листы" } },
  COO: { name: { en: "Certificates of origin", ar: "شهادات المنشأ", ru: "Сертификаты о происхождении" }, short: { en: "Certificates of origin", ar: "شهادات المنشأ", ru: "Сертификаты о происхождении" } },
};
export function docsNamed(s: Parameters<typeof docOn>[0], t: DocType, n: number, form: "name" | "short" = "name"): Bi {
  if (n < 2) return docOn(s, t, form);
  if (t === "INV" && s?.payment === "ncv") return { en: "Proforma invoices", ar: "الفواتير المبدئية", ru: "Проформы-инвойсы" };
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
export const questionTexts = (s: Pick<Shipment, "id" | "goods" | "refs" | "mode" | "billKind" | "collection" | "payment">, q: Question): (string | undefined)[] => [
  s.id, s.goods.en, s.goods.ar, s.refs.invoice, q.text.en, q.text.ar, questionAnswer(q)?.text.en, questionAnswer(q)?.text.ar,
  ...(q.type ? [docOn(s, q.type, "short").en, docOn(s, q.type, "short").ar, docOn(s, q.type).en, docOn(s, q.type).ar] : []),
  ...(questionThread(q) ?? []).flatMap((m) => [m.text.en, m.text.ar]),
];
/** The file's bill as a sentence names it (lower case in English, definite in Arabic): a sea waybill when that is what was agreed. */
export const billOn = (s: (Pick<Shipment, "mode" | "billKind"> & { bulk?: true; multimodal?: true }) | null | undefined): Bi =>
  s?.mode === "sea" && s.billKind === "swb" ? { en: "sea waybill", ar: "مستند الشحن البحري غير القابل للتداول", ru: "морская накладная" }
    : s?.mode === "sea" && s.bulk ? { en: "charter party bill of lading", ar: "سند الشحن بموجب مشارطة الإيجار", ru: "чартерный коносамент" }
    : s?.mode === "land" && s.multimodal ? { en: "multimodal bill of lading", ar: "سند الشحن متعدد الوسائط", ru: "мультимодальный коносамент" } : { en: "bill of lading", ar: "سند الشحن", ru: "коносамент" };

/**
 * A company's own papers: kept on its account, never a shipment's documents. Customs registers a company once, in its
 * own system, with its licence, import licence and authenticated signatures (KGAC's company registration), so a
 * shipment doesn't carry them; the checks and the declaration sheet read them from the account.
 */
export const PAPER_TYPES: DocType[] = ["CR", "IL", "SIG", "KCCI", "CBL", "EXTRACT", "UBO", "AUTH", "BANKLIC", "KPALIC", "AGENTAPPT", "CARRIAGE"];
/** The certificates that go with the consignment as originals for the body at the border post: the exporting country's
 * veterinary certificate (Решение КТС № 317, the Regulation on veterinary control) and phytosanitary certificate
 * (Решение Совета ЕЭК № 157), which Россельхознадзор checks against the goods. */
export const ORIGINAL_CERTS: DocType[] = ["VET", "PHYTO"];
/**
 * Documents issued in the exporting country about the goods or their shipment. Customs or an agency can ask for one the
 * file doesn't list yet (a certificate of analysis, a fumigation certificate): the question goes to the exporter.
 */
export const FROM_ABROAD: DocType[] = ["EXPORTDECL", "HEALTH", "PHYTO", "VET", "HALAL", "KTIR", "GTEC", "DOCONF", "SDS", "COA", "FUMIGATION", "INSPECTION", "FREESALE", "CITES"];
/**
 * The papers a company gives to be verified, as its role asks them (parties.ts partyPapers): an importer its commercial
 * registration, import licence (MOCI), authenticated signatory and chamber membership (KCCI); a brokerage its
 * registration, customs broker licence (KGAC), signatory and membership; a carrier, a ship agent and a bank what
 * their role adds. Government bodies and Sila give none.
 */
export const papersFor = (o: Pick<Org, "kind" | "country" | "profile" | "carrier">): DocType[] => {
  const role = roleOf(o);
  return role ? partyPapers(role, o.country) : [];
};

export const MILESTONE: Record<Milestone, { label: Bi; hint: Bi }> = {
  before_shipping: { label: b("Before shipping", "قبل الشحن", "До отгрузки"), hint: b("from the exporter, before the goods leave", "من المصدّر قبل مغادرة البضائع", "от экспортера, до отправки товаров") },
  before_arrival: { label: b("Before arrival", "قبل الوصول", "До прибытия"), hint: b("before the goods reach Kuwait", "قبل وصول البضائع إلى الكويت", "до прибытия товаров") },
  before_declaration: { label: b("Before declaration", "قبل البيان الجمركي", "До декларирования"), hint: b("before the broker files in the customs system", "قبل تقديم المخلّص البيان في النظام الجمركي", "до подачи таможенным представителем в таможенной системе") },
  before_release: { label: b("Before release", "قبل الإفراج", "До выпуска"), hint: b("after the declaration, before customs releases the goods", "بعد البيان وقبل أن تفرج الجمارك عن البضاعة", "после декларации, до выпуска товаров таможней") },
};
export const MILESTONES: Milestone[] = ["before_shipping", "before_arrival", "before_declaration", "before_release"];
/** When a document is due, in words, as its milestone has it: none for the proforma, which the seller issues on accepting
 *  the order and no rule times (the owner's decision A1, docs/build/PRACTICE-REVIEW.md). */
export const dueWords = (it: { type: DocType; due: Milestone }): Bi | undefined => (it.type === "PROFORMA" ? undefined : MILESTONE[it.due].label);

export const ITEM_STATE: Record<ItemState, { label: Bi; tone: Tone }> = {
  to_submit: { label: b("To be submitted", "بانتظار التقديم", "К представлению"), tone: "neutral" },
  in_review: { label: b("To confirm", "للتأكيد", "К подтверждению"), tone: "info" },
  checked: { label: b("Checked", "تم الفحص", "Проверено"), tone: "ok" },
  needs_correction: { label: b("Needs correction", "بحاجة إلى تصحيح", "Требует исправления"), tone: "bad" },
};
export const OVERDUE = { label: b("Overdue", "متأخر", "Просрочено"), tone: "warn" as Tone };

export const STAGE: Record<Stage, { label: Bi; tone: Tone; hint: Bi }> = {
  collecting: { label: b("Collecting documents", "جمع المستندات", "Сбор документов"), tone: "info", hint: b("Checklist items still to be submitted", "بنود في القائمة لم تُقدَّم بعد", "Позиции перечня, которые еще нужно представить") },
  problems: { label: b("Problems to fix", "مشكلات للتصحيح", "Проблемы к исправлению"), tone: "bad", hint: b("A document failed a check or was returned", "مستند لم يجتز التحقق أو أُعيد للتصحيح", "Документ не прошел проверку или был возвращен") },
  held: { label: b("Held", "موقوفة", "Задержано"), tone: "bad", hint: b("A body's ban covers these goods: only that body lifts it", "يشمل حظرُ جهةٍ هذه البضاعة، ولا يرفعه إلا تلك الجهة", "Товары подпадают под запрет органа: снять его может только этот орган") },
  ready: { label: b("Ready to declare", "جاهز للبيان", "Готово к декларированию"), tone: "ok", hint: b("Every document is in and checked", "جميع المستندات مقدّمة ومتحقق منها", "Все документы получены и проверены") },
  declared: { label: b("Declaration approved", "اعتُمد البيان", "Декларация утверждена"), tone: "mark", hint: b("Approved by the licensed broker; filed in the customs system from the declaration sheet", "اعتمده المخلّص المرخّص؛ ويُقدَّم في النظام الجمركي من ورقة البيان", "Утверждена таможенным представителем; подана в таможенной системе по листу декларации") },
  cancelled: { label: b("Cancelled", "أُلغي", "Отменено"), tone: "neutral", hint: b("Cancelled before it was declared", "أُلغي قبل تقديم البيان", "Отменено до декларирования") },
};
export const STAGES: Stage[] = ["collecting", "problems", "ready"];
/** A stage by its name, the declaration's by what has happened: approved by the licensed broker until it is filed in
 * MicroClear, declared once it is. */
export const stageName = (s: Pick<Shipment, "declaration">, k: Stage): Bi =>
  k === "declared" && releaseOf(s) ? b("Released", "أُفرج عنها", "Выпущено")
    : k === "declared" && declStage(s) !== "approved" ? b("Declared", "قُدّم البيان", "Задекларировано") : STAGE[k].label;

export const CHECK_STATE: Record<CheckState, { label: Bi; tone: Tone }> = {
  pass: { label: b("Pass", "ناجح", "Пройдено"), tone: "ok" },
  warn: { label: b("Review", "للمراجعة", "К проверке"), tone: "warn" },
  fail: { label: b("Fail", "لم ينجح", "Не пройдено"), tone: "bad" },
  pending: { label: b("Waiting for documents", "بانتظار المستندات", "Ожидаются документы"), tone: "neutral" },
};

export const DECL_STATE: Record<DeclState, { label: Bi; tone: Tone }> = {
  not_ready: { label: b("Not ready", "غير جاهز", "Не готово"), tone: "neutral" },
  draft: { label: b("Prepared, awaiting approval", "مُعدّ بانتظار الاعتماد", "Подготовлено, ожидает утверждения"), tone: "info" },
  approved: { label: b("Approved, to key into the customs system", "معتمد للإدخال في النظام الجمركي", "Утверждено, к вводу в таможенную систему"), tone: "info" },
  filed: { label: b("Filed in the customs system", "مقدّم في النظام الجمركي", "Подано в таможенной системе"), tone: "mark" },
  audited: { label: b("Checked by customs", "فحصته الجمارك", "Проверено таможней"), tone: "mark" },
  released: { label: b("Released", "تم الإفراج", "Выпущено"), tone: "ok" },
};

export const MODE: Record<Mode, Bi> = { sea: b("Sea", "بحري", "Море"), air: b("Air", "جوي", "Воздух"), land: b("Land", "بري", "Автодорога") };
/** How the goods travel, as a route says it: by sea to a GCC port and on by truck under one multimodal bill is "Sea and
 * land", never "Land" alone; the mode at the border, as the declaration states it, stays the file's (MODE). Manual run
 * 8, M119: the supplier's order read "Land from China to Salmi border". */
export const travelsBy = (s: { mode: Mode; multimodal?: boolean }): Bi => (s.mode === "land" && s.multimodal ? b("Sea and land", "بحري وبري", "Море и автодорога") : MODE[s.mode]);
/** How the goods travel, as a sentence says it ("by sea"). */
export const MODE_WAY: Record<Mode, Bi> = { sea: b("by sea", "بحراً", "морем"), air: b("by air", "جواً", "воздухом"), land: b("by road", "براً", "автомобильным транспортом") };
/** Who issues the delivery order at arrival, by mode: the line's shipping agent at the port, the airline's cargo agent
 * at the airport; by land the truck delivers to the consignee, with no agent. */
export const AGENT_NAME: Record<Exclude<Mode, "land">, Bi> = { sea: modeTerms("sea").theAgent, air: modeTerms("air").theAgent };
export const hasAgent = (m: Mode): m is "sea" | "air" => m !== "land";
/**
 * Who issues the delivery order at arrival, by role: the carrier's agent (the line's shipping agent at a port, the
 * airline's cargo agent at the airport) or, under a forwarder's house bill, the forwarder's own agent there, which takes
 * the goods from the carrier against the master bill and releases them against the house bill (engine.ts underHouseBill).
 */
export const agentName = (m: Mode, house = false): Bi => (house
  ? (m === "air" ? b("the forwarder's agent at the airport", "وكيل الشحن في المطار", "агент экспедитора в аэропорту") : b("the forwarder's agent at the port", "وكيل الشحن في ميناء الوصول", "агент экспедитора в порту"))
  : AGENT_NAME[m === "air" ? "air" : "sea"]);
/** The agent's role on a file, as a party list names it: the line's shipping agent at a port, the airline's cargo agent at the airport. */
/** The carrier's agent where the goods arrive, by mode (mode-words.ts: one vocabulary). */
export const agentRole = (m: Mode): Bi => modeTerms(m).agent;

/**
 * The kinds of package goods are counted in, by their UN/ECE Recommendation 21 codes (the codes customs declarations
 * use), with the words packing lists print for each.
 */
export const PACKAGE_KINDS: Record<string, { name: Bi; words: RegExp }> = {
  CT: { name: b("Cartons", "كراتين", "Картонные коробки"), words: /^(cartons?|cartoons?|ctns?|cnt?s|كرتون|كراتين|كرتونة)$/ },
  BX: { name: b("Boxes", "صناديق", "Коробки"), words: /^(box|boxes|bx|bxs|صندوق|صناديق)$/ },
  CS: { name: b("Cases", "صناديق شحن", "Ящики"), words: /^(cases?|cs|css)$/ },
  PX: { name: b("Pallets", "منصات نقالة", "Поддоны"), words: /^(pallets?|plts?|pll|pal|منصة|منصات|طبلية|طبليات)$/ },
  SI: { name: b("Skids", "زلاجات تحميل", "Салазки"), words: /^skids?$/ },
  BG: { name: b("Bags", "أكياس", "Мешки"), words: /^(bags?|bg|bgs|كيس|أكياس)$/ },
  SA: { name: b("Sacks", "شوالات", "Кули"), words: /^(sacks?|شوال|شوالات)$/ },
  JB: { name: b("Jumbo bags", "أكياس جامبو", "Биг-бэги"), words: /^(jumbo bags?|big bags?|bulk bags?|fibcs?)$/ },
  DR: { name: b("Drums", "براميل", "Бочки"), words: /^(drums?|drm|drms|برميل|براميل)$/ },
  BA: { name: b("Barrels", "براميل خشبية", "Деревянные бочки"), words: /^(barrels?|brls?)$/ },
  WA: { name: b("Intermediate bulk containers", "حاويات سائبة وسيطة", "Контейнеры средней грузоподъемности для массовых грузов"), words: /^(ibcs?|ibc totes?|totes?)$/ },
  CR: { name: b("Crates", "أقفاص", "Решетчатые ящики"), words: /^(crates?|crt|crts|قفص|أقفاص)$/ },
  BL: { name: b("Bales", "بالات", "Кипы"), words: /^(bales?|بالة|بالات)$/ },
  BE: { name: b("Bundles", "حزم", "Связки"), words: /^(bundles?|bdls?|bndls?|حزمة|حزم)$/ },
  RO: { name: b("Rolls", "لفائف", "Рулоны"), words: /^(rolls?|لفة|لفائف)$/ },
  RL: { name: b("Reels", "بكرات", "Катушки"), words: /^(reels?|بكرة|بكرات)$/ },
  CL: { name: b("Coils", "لفات معدنية", "Бухты"), words: /^coils?$/ },
  TN: { name: b("Tins", "علب صفيح", "Жестяные банки"), words: /^tins?$/ },
  CA: { name: b("Cans", "علب معدنية", "Банки"), words: /^cans?$/ },
  TB: { name: b("Tubs", "علب بلاستيكية", "Пластиковые контейнеры"), words: /^tubs?$/ },
  JR: { name: b("Jars", "برطمانات", "Стеклянные банки"), words: /^jars?$/ },
  BO: { name: b("Bottles", "زجاجات", "Бутылки"), words: /^(bottles?|btls?|زجاجة|زجاجات)$/ },
  PC: { name: b("Parcels", "طرود بريدية", "Посылки"), words: /^parcels?$/ },
  PK: { name: b("Packages", "عبوات", "Упаковки"), words: /^(packages?|pkgs?|pks?|packs?|طرد|طرود|عبوة|عبوات)$/ },
  NE: { name: b("Unpacked", "غير معبأة", "Без упаковки"), words: /^(unpacked|loose|nude)$/ },
};

/** The kind of package a word on a document names ("CTNS", "Pallets", "carton"), if it names one. */
export function packageKindOf(word: string): string | undefined {
  const w = word.trim().toLowerCase().replace(/[.:]$/, "").replace(/\s+/g, " ");
  if (!w) return undefined;
  if (PACKAGE_KINDS[w.toUpperCase()] && w.length === 2) return w.toUpperCase();
  return Object.entries(PACKAGE_KINDS).find(([, k]) => k.words.test(w))?.[0];
}

/** "900 cartons": a count of packages, with their kind when known. */

export const PROFILE: Record<Profile, Bi> = {
  importer: b("Importer", "مستورد", "Импортер"),
  exporter: b("Exporter", "مصدّر", "Экспортер"),
  forwarder: b("Forwarder", "وكيل شحن", "Экспедитор"),
};

export { BUYER_CARRIES, INCOTERM_RULES, INCOTERMS, incotermOf, insuranceInPrice, sellerCarries, termsOf } from "./incoterms";
import { BUYER_CARRIES, INCOTERM_RULES, INCOTERMS, incotermOf } from "./incoterms";
import { fromQuestion, questionAnswer, questionThread } from "./rows";
import { declStage, releaseOf } from "./declared";
import { financingGranted, financingKind } from "./money";

/**
 * Russia's customs posts Sila serves: how goods arrive at each, and (a road crossing) the neighbour it faces. Each post
 * by the customs bodies classifier: its eight-digit code, the customs office above it, and the time zone its days count
 * in. Codes and parents as Alta-Soft's directory of customs bodies prints them (alta.ru/tam/<code>), read 22 November 2026;
 * places by UN/LOCODE. A seaport's goods are declared to the electronic declaration centre (ЦЭД) that serves the port.
 */
// (`customs`: customs at the post as a party, its one name in every list and sentence; `ar` repeats the English: the
// Russian deployment speaks Russian only, and no longer keeps Arabic)
const post = (en: string, ru: string) => b(en, en, ru);
export const POSTS: Record<string, { name: Bi; customs: Bi; mode: Mode; pilot: boolean; code: string; parent: Bi; zone: string; locode?: string; faces?: string }> = {
  spb: { name: post("Big Port of Saint Petersburg", "Большой порт Санкт-Петербург"), customs: post("Baltic customs post (electronic declaration centre)", "Балтийский таможенный пост (центр электронного декларирования)"), mode: "sea", pilot: true, code: "10228020", parent: post("North-Western Electronic Customs", "Северо-Западная электронная таможня"), zone: "Europe/Moscow", locode: "RULED" },
  novorossiysk: { name: post("Port of Novorossiysk", "Морской порт Новороссийск"), customs: post("Novorossiysk customs post (electronic declaration centre)", "Новороссийский таможенный пост (центр электронного декларирования)"), mode: "sea", pilot: false, code: "10323020", parent: post("Southern Electronic Customs", "Южная электронная таможня"), zone: "Europe/Moscow", locode: "RUNVS" },
  vladivostok: { name: post("Port of Vladivostok", "Морской порт Владивосток"), customs: post("Vladivostok Seaport customs post", "Таможенный пост Морской порт Владивосток"), mode: "sea", pilot: false, code: "10702030", parent: post("Vladivostok Customs", "Владивостокская таможня"), zone: "Asia/Vladivostok", locode: "RUVVO" },
  airport: { name: post("Sheremetyevo Airport", "Аэропорт Шереметьево"), customs: post("Sheremetyevo Airport customs post (cargo)", "Таможенный пост Аэропорт Шереметьево (грузовой)"), mode: "air", pilot: false, code: "10005020", parent: post("Sheremetyevo Customs", "Шереметьевская таможня"), zone: "Europe/Moscow", locode: "RUSVO" },
  // the road crossings: China at Pogranichny (Primorye) and Kani-Kurgan (the Blagoveshchensk–Heihe bridge), Georgia at
  // Verkhny Lars; road goods are declared at the post they enter by, after the preliminary information (ПИ) the carrier
  // gives before arriving
  pogranichny: { name: post("Pogranichny road crossing", "МАПП Пограничный"), customs: post("Pogranichny road crossing customs post", "Таможенный пост МАПП Пограничный"), mode: "land", pilot: false, code: "10716060", parent: post("Ussuriysk Customs", "Уссурийская таможня"), zone: "Asia/Vladivostok", faces: "CN" },
  kani_kurgan: { name: post("Kani-Kurgan road crossing", "МАПП Кани-Курган"), customs: post("Kani-Kurgan road crossing customs post", "Таможенный пост МАПП Кани-Курган"), mode: "land", pilot: false, code: "10703200", parent: post("Khabarovsk Customs", "Хабаровская таможня"), zone: "Asia/Yakutsk", faces: "CN" },
  verkhny_lars: { name: post("Verkhny Lars road crossing", "МАПП Верхний Ларс"), customs: post("Verkhny Lars road crossing customs post", "Таможенный пост МАПП Верхний Ларс"), mode: "land", pilot: false, code: "10803040", parent: post("North Ossetian Customs", "Северо-Осетинская таможня"), zone: "Europe/Moscow", faces: "GE" },
};
/** Customs at a post, as every party, list and sentence names it: "Customs at Nuwaiseeb border", "جمارك منفذ النويصيب".
 *  One name per party (manual run 6, M95: "Customs (Nuwaiseeb border)" in the lead over "Customs at Nuwaiseeb border"
 *  in the switch below it, from three namers). */
export const customsAt = (at: string): Bi => POSTS[at]?.customs ?? b("Customs", "الجمارك", "Таможня");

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
  const t = s.incoterm ?? "", { rule, place } = incotermOf(t);
  // (the terms as the contract writes them: not spelt out as a sentence is)
  return { en: t, ar: s.termsPlace && rule && place === s.termsPlace.en ? `${rule} ${s.termsPlace.ar}` : termsIn(t, "ar") };
};

/** Every country in ISO 3166-1, with the short names Sila uses for the ones it sees most. */
export const COUNTRY: Record<string, Bi> = {
  ...Object.fromEntries(Object.entries(ISO_COUNTRIES).map(([k, v]) => [k, b(v[2], v[3])])),
  KW: b("Kuwait", "الكويت", "Кувейт"), CN: b("China", "الصين", "Китай"), IN: b("India", "الهند", "Индия"), TR: b("Türkiye", "تركيا", "Турция"), AE: b("United Arab Emirates", "الإمارات", "Объединенные Арабские Эмираты"),
  SA: b("Saudi Arabia", "السعودية", "Саудовская Аравия"), DE: b("Germany", "ألمانيا", "Германия"), TH: b("Thailand", "تايلاند", "Таиланд"), ES: b("Spain", "إسبانيا", "Испания"),
  OM: b("Oman", "عُمان", "Оман"), QA: b("Qatar", "قطر", "Катар"), BH: b("Bahrain", "البحرين", "Бахрейн"), EG: b("Egypt", "مصر", "Египет"), JO: b("Jordan", "الأردن", "Иордания"),
  LB: b("Lebanon", "لبنان", "Ливан"), IT: b("Italy", "إيطاليا", "Италия"), GB: b("United Kingdom", "المملكة المتحدة", "Великобритания"), US: b("United States", "الولايات المتحدة", "США"),
  JP: b("Japan", "اليابان", "Япония"), KR: b("South Korea", "كوريا الجنوبية", "Республика Корея"), VN: b("Vietnam", "فيتنام", "Вьетнам"), PK: b("Pakistan", "باكستان", "Пакистан"), AT: b("Austria", "النمسا", "Австрия"), PL: b("Poland", "بولندا", "Польша"),
};
/** The countries for a picker, in the reader's alphabetical order. */
export const countriesBy = (name: (x: Bi) => string, except: string[] = []) =>
  Object.entries(COUNTRY).filter(([k]) => !except.includes(k)).sort((x, y) => name(x[1]).localeCompare(name(y[1])));
export const GCC = ["KW", "SA", "AE", "QA", "BH", "OM"];
/** Greater Arab Free Trade Area members outside the GCC: goods of Arab origin enter Kuwait duty-free with an Arab certificate of origin. */
export const GAFTA = ["EG", "JO", "LB", "MA", "TN", "DZ", "IQ", "SY", "SD", "LY", "YE", "PS"];
/** How the goods' origin sets the certificate of origin and the duty: a GCC state, an Arab state under GAFTA, or elsewhere. */
export const originGroup = (cc: string): "gcc" | "arab" | "other" => (GCC.includes(cc) ? "gcc" : GAFTA.includes(cc) ? "arab" : "other");

export const LAYER: Record<Layer, Bi> = {
  baseline: b("Baseline", "الأساس", "Базовые"),
  mode: b("Transport", "النقل", "Транспорт"),
  origin: b("Origin", "المنشأ", "Происхождение"),
  goods: b("Goods type", "نوع البضاعة", "Вид товаров"),
  terms: b("Terms of sale", "شروط البيع", "Условия продажи"),
  payment: b("Payment", "الدفع", "Оплата"),
};

/** How the importer pays, in plain words, and what it means for the original documents. */
export const PAYMENTS: { k: Payment; name: Bi; hint: Bi }[] = [
  { k: "advance", name: b("Advance payment", "الدفع المقدّم", "Предоплата"), hint: b("You pay the supplier before the goods ship.", "تدفعون للمورد قبل شحن البضاعة.", "Вы платите поставщику до отгрузки товаров.") },
  { k: "open", name: b("Open account", "الحساب المفتوح", "Открытый счет"), hint: b("You pay on agreed terms after the goods ship, such as 30 or 60 days.", "تدفعون بشروط متفق عليها بعد الشحن، كأن تكون بعد 30 أو 60 يوماً.", "Вы платите на согласованных условиях после отгрузки товаров, например через 30 или 60 дней.") },
  // (URC 522's name: against payment or against acceptance of a draft, chosen under it)
  { k: "cad", name: b("Documentary collection", "التحصيل المستندي", "Документарное инкассо"), hint: b("You pay, or accept a draft, at your bank, which then hands you the shipping documents.", "تدفعون لبنككم أو تقبلون لديه كمبيالة، فيسلّمكم مستندات الشحن.", "Вы платите или акцептуете тратту в своем банке, который затем выдает вам отгрузочные документы.") },
  { k: "lc", name: b("Letter of credit", "اعتماد مستندي", "Аккредитив"), hint: b("Your bank pays the supplier when its documents meet the credit's terms.", "يدفع بنككم للمورد عندما تطابق مستنداته شروط الاعتماد.", "Ваш банк платит поставщику, когда его документы соответствуют условиям аккредитива.") },
  // (no sale: samples, or goods replaced free of charge under a warranty; customs still values them, on the supplier's
  // proforma invoice stating their value for customs)
  { k: "ncv", name: b("No commercial value", "بدون قيمة تجارية", "Без коммерческой ценности"), hint: b("Samples, or goods replaced free of charge: nothing is paid. The supplier's proforma invoice states their value for customs.", "عيّنات، أو بضاعة تُستبدل مجاناً: لا يُدفع شيء، وتذكر فاتورة المورد المبدئية قيمتها للجمارك.", "Образцы или товары, замененные бесплатно: ничего не оплачивается. Проформа-инвойс поставщика указывает их стоимость для таможни.") },
];

/** A documentary collection by its terms (URC 522): the documents against payment, or against acceptance of a draft. */
export const COLLECTIONS: Record<"dp" | "da", { name: Bi; hint: Bi }> = {
  dp: { name: b("Documents against payment (D/P)", "المستندات مقابل الدفع (D/P)", "Документы против платежа (D/P)"), hint: b("You pay your bank, which then hands you the shipping documents.", "تدفعون لبنككم فيسلّمكم مستندات الشحن.", "Вы платите своему банку, который затем выдает вам отгрузочные документы.") },
  da: { name: b("Documents against acceptance (D/A)", "المستندات مقابل القبول (D/A)", "Документы против акцепта (D/A)"), hint: b("You accept a draft payable later at your bank, which then hands you the shipping documents.", "تقبلون لدى بنككم كمبيالة تُدفع لاحقاً فيسلّمكم مستندات الشحن.", "Вы акцептуете в своем банке тратту с отсроченным платежом, и банк затем выдает вам отгрузочные документы.") },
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
  { k: "ebl", name: b("Electronic bill of lading (eBL)", "سند شحن إلكتروني (eBL)", "Электронный коносамент (eBL)"), hint: b("Issued and passed on in Sila, with nothing to courier. The supplier, the carrier and any banks it passes through register on Sila.", "يصدر وينتقل في صلة دون بريد. ويسجّل في صلة المورد والناقل وأي بنك يمر عبره.", "Выпускается и передается в Sila, без курьерской отправки. Поставщик, перевозчик и все банки, через которые он проходит, регистрируются в Sila.") },
  { k: "paper", name: b("Paper bill of lading", "سند شحن ورقي", "Бумажный коносамент"), hint: b("The originals travel by courier or through the banks. Every party sends its documents from its link.", "تنتقل الأصول بالبريد السريع أو عبر البنوك، وترسل كل جهة مستنداتها من رابطها.", "Оригиналы идут курьером или через банки. Каждая сторона отправляет свои документы по своей ссылке.") },
  { k: "swb", name: b("Sea waybill", "مستند الشحن البحري غير القابل للتداول", "Морская накладная"), hint: b("No originals and no title: the goods are released to the named consignee. Usual when no bank holds the documents: paid in advance or on open account.", "لا أصول ولا ملكية: تُسلَّم البضاعة إلى المرسل إليه المسمّى. معتاد حين لا يحتفظ بنك بالمستندات: الدفع المقدّم أو الحساب المفتوح.", "Без оригиналов и без права собственности: груз выдается названному грузополучателю. Обычно, когда документы не находятся в банке: при предоплате или открытом счете.") },
];

/** The forms a file may ask for: an eBL, which the line or forwarder issues in Sila, or a paper bill or a sea waybill,
 * which it uploads as it issued them. An eBL only where Sila issues them (env.ts), or on a file that already asks for one. */
export const billChoices = (current?: BlKind) => BILL_KINDS.filter((k) => k.k !== "ebl" || eblOn() || current === "ebl");

/** A bill form's hint, as the file is paid: through the banks, a sea waybill names the bank or the importer as the terms make it. */
export const billHint = (k: BlKind, payment?: Payment): Bi => k !== "swb" ? BILL_KINDS.find((x) => x.k === k)!.hint
  : payment === "lc" ? b("No originals and no title: the goods are released to the consignee it names, the issuing bank as the credit says.", "لا أصول ولا ملكية: تُسلَّم البضاعة إلى المرسل إليه المسمّى فيها، وهو البنك المصدِر كما ينص الاعتماد.", "Без оригиналов и без права собственности: груз выдается названному в ней грузополучателю — банку-эмитенту, как указано в аккредитиве.")
  : payment === "cad" ? b("No originals and no title: the goods are released to the consignee it names, the importer, or the collecting bank where it agreed.", "لا أصول ولا ملكية: تُسلَّم البضاعة إلى المرسل إليه المسمّى فيها، المستورد أو البنك المحصّل إذا وافق.", "Без оригиналов и без права собственности: груз выдается названному в ней грузополучателю — импортеру или инкассирующему банку, если он согласился.")
  : BILL_KINDS.find((x) => x.k === k)!.hint;

/**
 * Goods types, for an importer who doesn't know the codes yet: the chapters that usually fall in them, and a usual line
 * of Kuwait's tariff. Once the codes are known, the tariff's own agencies decide the approvals.
 */
export const GOODS: Record<Goods, { name: Bi; examples?: Bi; hs: string[]; agency?: Bi; line: string }> = {
  general: { name: b("General goods", "بضائع عامة", "Общие товары"), hs: [], line: "9403301100" },
  food: { name: b("Food and drink", "أغذية ومشروبات", "Продукты питания и напитки"), hs: ["04", "07", "08", "09", "10", "11", "15", "16", "17", "18", "19", "20", "21", "22"], agency: b("Public Authority for Food and Nutrition", "الهيئة العامة للغذاء والتغذية", "Государственное управление по продовольствию и питанию"), line: "1905311100" },
  meat: { name: b("Meat and poultry", "لحوم ودواجن", "Мясо и птица"), hs: ["02", "1601", "1602"], agency: b("Public Authority for Food and Nutrition", "الهيئة العامة للغذاء والتغذية", "Государственное управление по продовольствию и питанию"), line: "0207141001" },
  agri: { name: b("Plants, seeds and live animals", "نباتات وبذور وحيوانات حية", "Растения, семена и живые животные"), hs: ["01", "06", "1209"], agency: b("Public Authority for Agriculture Affairs and Fish Resources", "الهيئة العامة لشؤون الزراعة والثروة السمكية", "Государственное управление по сельскому хозяйству и рыбным ресурсам"), line: "0602909900" },
  medical: { name: b("Medicines and medical devices", "أدوية وأجهزة طبية", "Лекарства и медицинские изделия"), hs: ["30", "9018", "9021"], agency: b("Ministry of Health", "وزارة الصحة", "Министерство здравоохранения"), line: "3004900008" },
  regulated: { name: b("Regulated products (KUCAS)", "منتجات خاضعة للمطابقة (KUCAS)", "Подконтрольная продукция (KUCAS)"), examples: b("Electrical goods, tyres, toys, building materials", "أجهزة كهربائية وإطارات وألعاب ومواد بناء", "Электротовары, шины, игрушки, строительные материалы"), hs: ["8418", "8450", "8516", "8539", "9405", "4011", "9503", "6907", "7216"], agency: b("Public Authority for Industry (KUCAS)", "الهيئة العامة للصناعة (KUCAS)", "Государственное управление промышленности (KUCAS)"), line: "8539520001" },
  radio: { name: b("Radio and telecom equipment", "أجهزة لاسلكية واتصالات", "Радио- и телекоммуникационное оборудование"), hs: ["8517", "8525", "8526", "8527", "8528", "8529"], agency: b("CITRA", "هيئة الاتصالات وتقنية المعلومات", "CITRA"), line: "8517130000" },
  chemicals: { name: b("Chemicals", "مواد كيميائية", "Химические вещества"), hs: ["28", "29", "38"], agency: b("Environment Public Authority", "الهيئة العامة للبيئة", "Государственное управление по охране окружающей среды"), line: "3824991000" },
};
export const GOODS_ORDER: Goods[] = ["general", "food", "meat", "agri", "medical", "regulated", "radio", "chemicals"];

/** The fields Sila may read with low confidence, in each language. */
export const READ_FIELD: Record<string, Bi> = { "country of origin": b("country of origin", "بلد المنشأ", "страна происхождения"), "legalisation stamp": b("legalisation stamp", "ختم التصديق", "штамп легализации") };
export const readField = (f: string): Bi => READ_FIELD[f] ?? b(f, f);

// the law each baseline rule rests on: the documents a declaration needs are the Director General's to specify (GCC
// Common Customs Law, Art. 48), the invoice among them by the law itself (Art. 27(1))
const S = {
  docs: b("GCC Common Customs Law, Art. 48: the documents the Director General specifies for a customs declaration", "قانون الجمارك الموحد لدول مجلس التعاون، المادة 48: المستندات التي يحددها المدير العام للبيان الجمركي", "Единый таможенный закон ССАГПЗ, ст. 48: документы, которые генеральный директор устанавливает для таможенной декларации"),
  invoice: b("GCC Common Customs Law, Art. 27(1): a customs declaration is accompanied by a detailed original invoice; and Art. 48; Customs Instruction 43/2024", "قانون الجمارك الموحد لدول مجلس التعاون، المادة 27(1): يُرفق بالبيان الجمركي أصل فاتورة مفصّلة؛ والمادة 48؛ والتعليمات الجمركية 43/2024", "Единый таможенный закон ССАГПЗ, ст. 27(1): к таможенной декларации прилагается подробный оригинал инвойса; а также ст. 48; Таможенная инструкция 43/2024"),
  // (Customs Instruction 43/2024: a detailed invoice needs no packing list, and one stating the goods' origin, certified by
  // the exporter, no certificate of origin, but for a duty-free origin claim)
  instr43: b("GCC Common Customs Law, Art. 48; Customs Instruction 43/2024", "قانون الجمارك الموحد لدول مجلس التعاون، المادة 48؛ والتعليمات الجمركية 43/2024", "Единый таможенный закон ССАГПЗ, ст. 48; Таможенная инструкция 43/2024"),
  mandate: b("GCC Common Customs Law, Arts. 110–111: who may declare goods, and the delivery order endorsed to the broker", "قانون الجمارك الموحد لدول مجلس التعاون، المادتان 110 و111: من يجوز له التصريح عن البضاعة، وإذن التسليم المظهّر للمخلّص", "Единый таможенный закон ССАГПЗ, ст. 110–111: кто может декларировать товары, и деливери-ордер, индоссированный в пользу брокера"),
  bl: b("GCC Common Customs Law, Arts. 30 and 48: the ship's manifest, and the documents a customs declaration needs", "قانون الجمارك الموحد لدول مجلس التعاون، المادتان 30 و48: بيان حمولة السفينة، والمستندات التي يحتاجها البيان الجمركي", "Единый таможенный закон ССАГПЗ, ст. 30 и 48: судовой манифест и документы, необходимые для таможенной декларации"),
  order: b("GCC Common Customs Law, Art. 111: the delivery order endorsed to the broker authorises the clearance", "قانون الجمارك الموحد لدول مجلس التعاون، المادة 111: إذن التسليم المظهّر للمخلّص تفويض بإتمام التخليص", "Единый таможенный закон ССАГПЗ, ст. 111: деливери-ордер, индоссированный в пользу брокера, разрешает оформление"),
};

// the code lists the requirements read, in one place (regulation/lists.ts)
export { GMARK_LIST2, HALAL_HS, MEAT_HS, onList, VEHICLES } from "./regulation/lists";

/** The bodies PAI approves to inspect and test KUCAS goods in the exporting country. */
export const APPROVED_BODIES = ["SGS", "Bureau Veritas", "Intertek", "TÜV SÜD", "TÜV Rheinland"];
/** A name's words: letters folded (TÜV is TUV), split at anything that isn't a letter or digit. */
const nameWords = (x: string) => x.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/**
 * The approved body a report's issuer belongs to, by its name's words in order: "Intertek Testing Services Shanghai"
 * and "SGS-CSTC Standards Technical Services" are Intertek and SGS; "SGSX Ltd" is not SGS.
 */
export const approvedBody = (issuer?: string) => {
  const name = nameWords(issuer ?? "");
  return name.length ? APPROVED_BODIES.find((n) => { const w = nameWords(n); return name.some((_, i) => w.every((x, j) => name[i + j] === x)); }) : undefined;
};

/**
 * Kuwait's document rules: the source of every checklist (07 §5.2). A baseline for every import, then layers for the
 * transport mode, the origin and the type of goods. Each is written from the law it cites, the same at every post (ADR 0029).
 */
/** The day after a day (YYYY-MM-DD): a measure in force until a day is no longer from the next. */
const addDay = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);

export const RULES: Rule[] = [
  // baseline: every import
  { id: "B-INV", layer: "baseline", type: "INV", owner: "exporter", due: "before_shipping", when: {}, active: true, source: S.invoice,
    note: b("Detailed: each line's goods by HS code, quantity and value, in its currency and on its Incoterms rule", "مفصّلة: بضاعة كل بند برمز النظام المنسق وكميتها وقيمتها، بعملتها وعلى قاعدة إنكوترمز فيها", "Подробный: товары каждой позиции с кодом ТН ВЭД, количеством и стоимостью в своей валюте и на своем базисе Инкотермс") },
  // (asked as the file opens, with the supplier's other documents; it comes off once the invoice gives each line's packages
  // and weights, but for food, an invoice shipped in parts or a credit that calls for it: packingListOwed)
  { id: "B-PL", layer: "baseline", type: "PL", owner: "exporter", due: "before_shipping", when: { bulk: false }, active: true, source: S.instr43,
    note: b("Packages and weights per line, stamped. Not needed where the invoice gives each line's packages and gross and net weight, but for food, an invoice shipped in parts or a credit that calls for it", "الطرود والأوزان لكل بند، مختومة. لا تلزم إذا ذكرت الفاتورة طرود كل بند ووزنه القائم والصافي، إلا للأغذية أو لفاتورة تُشحن على أجزاء أو لاعتماد يطلبها", "Места и вес по позициям, с печатью. Не нужен, если в инвойсе указаны места, вес брутто и нетто каждой позиции, кроме продовольствия, инвойса, отгружаемого частями, или аккредитива, который его требует") },
  // (bulk has no packages: the seller's weight certificate, from the draft survey or the shore scale, gives its weight)
  { id: "B-WEIGHT", layer: "baseline", type: "WEIGHT", owner: "exporter", due: "before_shipping", when: { bulk: true }, active: true, source: S.docs,
    note: b("The weight shipped in bulk, by draft survey or weighbridge, signed by whoever weighed it", "الوزن المشحون سائباً، بمسح الغاطس أو الميزان، موقّعة ممن وزنه", "Вес навалочного груза по драфт-сюрвею или на весах, подписанный тем, кто взвешивал") },
  // the importer's commercial registration, import licence and signatory are its account's, given when it registered
  { id: "B-MANDATE", layer: "baseline", type: "MANDATE", owner: "importer", due: "before_declaration", when: {}, active: true, source: S.mandate,
    note: b("The importer's letter of representation for its broker, signed once in Sila; it covers each shipment given to that broker (GCC Common Customs Law Arts. 110–111)", "خطاب تمثيل المستورد لمخلّصه، يُوقَّع مرة واحدة في صلة ويغطّي كل شحنة تُسلَّم لذلك المخلّص (قانون الجمارك الموحد لدول مجلس التعاون، المادتان 110–111)", "Доверенность импортера своему брокеру, подписанная один раз в Sila; она распространяется на каждую поставку, переданную этому брокеру (Единый таможенный закон ССАГПЗ, ст. 110–111)") },
  // origin
  // (customs needs none for goods of other origins: the invoice states each line's origin, its exporter's signature
  // certifying it, Customs Instruction 43/2024; one names the producer, whose own anti-dumping rate is lower than the rate for the others: on
  // the lines a measure covers, from the countries it names, while it is in force)
  { id: "O-COO", layer: "origin", type: "COO", owner: "exporter", due: "before_shipping", active: true, source: S.instr43,
    // (only where the measure names producers for the origin: one rate for all of them makes the producer's name moot)
    when: { trigger: { any: ANTI_DUMPING.filter((m) => namedOrigins(m).length).map((m) => ({ all: [{ hs: m.hs }, ...(m.except ? [{ not: { hs: m.except } }] : []), { country: namedOrigins(m) }, { from: m.from },
      ...(m.until ? [{ not: { from: addDay(m.until) } }] : [])] })) } },
    note: b("Names the producer and is certified by the chamber of commerce", "تذكر المنتِج ومصدّقة من غرفة التجارة", "Называет производителя и заверен торговой палатой"),
    optional: b("It names the producer: an anti-dumping duty in force on these goods is lower for the producers its instruction names", "تذكر المنتِج: رسم مكافحة الإغراق المفروض على هذه البضاعة أقل للمنتجين الذين تسمّيهم تعليماته", "Называет производителя: действующая на эти товары антидемпинговая пошлина ниже для производителей, названных в ее инструкции") },
  // (an invoice that doesn't give each line's origin doesn't stand for the certificate:
  // one is asked once such an invoice is in, and comes off while unsent once a corrected one does, engine.ts reorigin)
  { id: "O-COO-INV", layer: "origin", type: "COO", owner: "exporter", due: "before_shipping", when: { origin: "other", invoiceUncertified: true }, active: true, source: S.instr43,
    note: b("The invoice doesn't give each line's origin: a certificate of origin from the chamber of commerce states it. Not needed once a corrected invoice does", "لا تذكر الفاتورة منشأ كل بند: تذكره شهادة منشأ من غرفة التجارة. ولا تلزم إذا ذكرته فاتورة مصحّحة", "В инвойсе не указано происхождение каждой позиции: его указывает сертификат о происхождении торговой палаты. Не нужен, если исправленный инвойс это указывает") },
  { id: "O-COO-GCC", layer: "origin", type: "COO", label: b("GCC certificate of origin", "شهادة المنشأ الخليجية", "Сертификат о происхождении ССАГПЗ"), owner: "exporter", due: "before_shipping", when: { origin: "gcc" }, active: true, source: b("GCC customs union rules", "قواعد الاتحاد الجمركي الخليجي", "Правила таможенного союза ССАГПЗ"),
    note: b("National product of a GCC state, for duty-free entry", "منتج وطني لدولة خليجية، للإعفاء من الرسوم", "Национальный продукт государства ССАГПЗ, для беспошлинного ввоза") },
  { id: "O-COO-ARAB", layer: "origin", type: "COO", label: b("Arab certificate of origin (GAFTA)", "شهادة المنشأ العربية (منطقة التجارة الحرة العربية)", "Арабский сертификат о происхождении (GAFTA)"), owner: "exporter", due: "before_shipping", when: { origin: "arab" }, active: true, source: b("Greater Arab Free Trade Area, rules of origin", "منطقة التجارة الحرة العربية الكبرى، قواعد المنشأ", "Большая арабская зона свободной торговли, правила происхождения"),
    note: b("Goods of Arab origin, for duty-free entry", "بضائع ذات منشأ عربي، للإعفاء من الرسوم", "Товары арабского происхождения, для беспошлинного ввоза") },
  // transport mode
  { id: "M-BL", layer: "mode", type: "BL", owner: "forwarder", due: "before_arrival", when: { modes: ["sea"] }, active: true, source: S.bl,
    note: b("Shows the number of originals and the on-board note. The consignee is the Kuwaiti licence holder or, paid through the banks, as the credit or the collection says: to the bank's order, or to order and endorsed", "تبيّن عدد النسخ الأصلية وتأشيرة الشحن. المرسل إليه صاحب الرخصة الكويتي، أو في الدفع عبر البنوك كما يذكر الاعتماد أو التحصيل: لأمر البنك، أو لأمر تُظهَّر", "Указывает число оригиналов и отметку о погрузке на борт. Грузополучатель — российский импортер или, при оплате через банки, как указано в аккредитиве или инкассо: приказу банка либо ордерный с индоссаментом") },
  { id: "M-AWB", layer: "mode", type: "AWB", owner: "forwarder", due: "before_arrival", when: { modes: ["air"] }, active: true, source: b("Air manifest on arrival (Common Customs Law Arts 38–39)", "بيان الحمولة الجوي عند الوصول (القانون الموحد، المادتان 38–39)", "Воздушный манифест по прибытии (Единый таможенный закон, ст. 38–39)"),
    note: b("Master or house air waybill", "وثيقة الشحن الجوي الرئيسية أو الفرعية", "Мастер- или домашняя авианакладная") },
  { id: "M-CMR", layer: "mode", type: "CMR", owner: "forwarder", due: "before_arrival", when: { modes: ["land"], multimodal: false }, active: true, source: b("Land manifest on arrival (Art. 36)", "بيان الحمولة البري عند الوصول (المادة 36)", "Сухопутный манифест по прибытии (ст. 36)"),
    note: b("Truck plate and consignee", "لوحة الشاحنة والمرسل إليه", "Номер грузовика и грузополучатель") },
  // foreign goods trucked in from another GCC state entered the customs union at that state's port, which cleared them and
  // collected the duty, a copy of its declaration travelling with them under seal; or they crossed in transit, duty
  // suspended, and are charged at the Kuwaiti border (GCC customs union; GCC Common Customs Law Arts. 69–73). At Abdali,
  // facing Iraq, Kuwait is the first point of entry
  // (by sea to a GCC port, then by truck, under one multimodal bill from origin: the forwarder issues it, the truck's
  // land manifest is the road carrier's to give at the border)
  { id: "M-FBL", layer: "mode", type: "FBL", label: b("Multimodal bill of lading", "سند الشحن متعدد الوسائط", "Мультимодальный коносамент"), owner: "forwarder", due: "before_arrival", when: { modes: ["land"], multimodal: true }, active: true,
    source: b("UCP 600 Art. 19: a transport document covering at least two modes of transport; the land manifest on arrival is the road carrier's (Art. 36)", "المادة 19 من UCP 600: مستند نقل يغطي وسيلتي نقل على الأقل؛ وبيان الحمولة البري عند الوصول على الناقل البري (المادة 36)", "UCP 600, ст. 19: транспортный документ, охватывающий не менее двух видов транспорта; сухопутный манифест по прибытии составляет автоперевозчик (ст. 36)"),
    note: b("Issued by the forwarder at origin, covering the sea and road legs to the border. The originals go by courier or through the banks", "يصدره وكيل الشحن في بلد المنشأ ويغطي الرحلتين البحرية والبرية حتى المنفذ. وتُرسل الأصول بالبريد السريع أو عبر البنوك", "Выпускается экспедитором в стране отправления и охватывает морское и автомобильное плечо до границы. Оригиналы идут курьером или через банки") },
  { id: "M-ENTRY", layer: "mode", type: "ENTRYDECL", owner: "forwarder", due: "before_arrival", when: { modes: ["land"], posts: ["pogranichny", "verkhny_lars"], origin: "non_gcc" }, active: true,
    source: b("GCC customs union: duty is collected once, at the first point of entry, and the goods move on with a copy of its declaration (GCC Common Customs Law Arts. 69–73 for transit)", "الاتحاد الجمركي الخليجي: تُحصّل الرسوم مرة واحدة في منفذ الدخول الأول، وتنتقل البضاعة بنسخة من بيانه (قانون الجمارك الموحد، المواد 69–73 للعبور)", "Таможенный союз ССАГПЗ: пошлина взимается один раз, в первом пункте ввоза, и товары следуют дальше с копией его декларации (Единый таможенный закон ССАГПЗ, ст. 69–73 о транзите)"),
    note: b("The declaration from the GCC port where the goods first entered. If it shows the duty paid there, Kuwait doesn't charge it again. Goods in transit pay the duty at the Kuwait border", "بيان المنفذ الخليجي الذي دخلت منه البضاعة أولاً. إذا أثبت سداد الرسوم هناك لا تُحصّل مرة أخرى في الكويت. وتُحصّل الرسوم على البضاعة العابرة في منفذ الكويت", "Декларация из порта ССАГПЗ, где товары впервые ввезены. Если она показывает, что пошлина там уплачена, Кувейт ее повторно не взимает. Товары в транзите уплачивают пошлину на границе Кувейта") },
  // by sea or air from another GCC country, foreign goods there (a seller's stock) entered the customs union at that
  // country's port; the seller that imported them holds that declaration (by road, M-ENTRY: the truck crosses Saudi Arabia).
  // Goods from a free zone there never entered: they are imports from outside, charged in Kuwait, and none is asked
  // (GCC Secretariat, the customs union, item 4; the GCC guide for first points of entry, 0304 item 4)
  { id: "M-ENTRY-GCC", layer: "mode", type: "ENTRYDECL", owner: "exporter", due: "before_arrival", when: { modes: ["sea", "air"], origin: "non_gcc", from: "gcc" }, active: true,
    source: b("GCC customs union: duty is collected once, at the first point of entry, and the goods move on with a copy of its declaration (GCC Common Customs Law; GCC Customs Union single point of entry)", "الاتحاد الجمركي الخليجي: تُحصّل الرسوم مرة واحدة في منفذ الدخول الأول، وتنتقل البضاعة بنسخة من بيانه (قانون الجمارك الموحد؛ نقطة الدخول الواحدة في الاتحاد الجمركي الخليجي)", "Таможенный союз ССАГПЗ: пошлина взимается один раз, в первом пункте ввоза, и товары следуют дальше с копией его декларации (Единый таможенный закон ССАГПЗ; единый пункт ввоза Таможенного союза ССАГПЗ)"),
    note: b("The import declaration of the GCC country the goods leave from, where they first entered: where it shows the duty paid there, Kuwait doesn't charge it again", "بيان الاستيراد في الدولة الخليجية التي تُشحن منها البضاعة، حيث دخلت أولاً: إذا أثبت سداد الرسوم هناك لا تُحصّل مرة أخرى في الكويت", "Импортная декларация страны ССАГПЗ, из которой выходят товары и где они впервые ввезены: если она показывает, что пошлина там уплачена, Кувейт ее повторно не взимает") },
  { id: "M-DO", layer: "mode", type: "DO", owner: "agent", due: "before_declaration", when: { modes: ["sea", "air"] }, active: true, source: S.order,
    note: b("The release to collect the goods, issued after arrival; the declaration is made against it", "إذن استلام البضاعة، يصدر بعد الوصول؛ ويُقدَّم البيان مقابله", "Разрешение на получение груза, выдаваемое после прибытия; под него подается декларация") },
  // terms of sale: customs values the goods CIF at the port or place of import, adding to the price the freight and the
  // insurance it leaves out, from actual figures (GCC Common Customs Law, implementing rules on customs value). Under E
  // and F terms the buyer pays the freight: its forwarder's freight invoice. Where the buyer insures, or not, at its own
  // choice, its insurance certificate is an optional document (T-INSBUYER, below)
  { id: "T-FREIGHT", layer: "terms", type: "FREIGHT", owner: "freight", due: "before_declaration", when: { incoterms: [...BUYER_CARRIES] }, active: true,
    source: b("GCC Common Customs Law, implementing rules on customs value: the freight to the port or place of import is added to the price", "اللائحة التنفيذية لقانون الجمارك الموحد، القيمة الجمركية: تُضاف أجور شحن البضائع إلى ميناء أو مكان الاستيراد", "Единый таможенный закон ССАГПЗ, правила применения о таможенной стоимости: фрахт до порта или места ввоза добавляется к цене"),
    note: b("The freight to Kuwait, which customs adds to the price for the value it charges duty on", "أجور الشحن حتى الكويت، تضيفها الجمارك إلى السعر في القيمة التي تُحتسب عليها الرسوم", "Фрахт до места прибытия на таможенную территорию ЕАЭС, который включается в таможенную стоимость (ст. 40 ТК ЕАЭС)") },
  // under CIF and CIP the seller insures the goods and gives the buyer the insurance document (Incoterms 2020, A5),
  // covering them from shipment (UCP 600 Art. 28): the seller's certificate, whatever the payment
  { id: "T-INSCERT", layer: "terms", type: "INSCERT", owner: "exporter", due: "before_shipping", when: { incoterms: INCOTERMS.filter((r) => INCOTERM_RULES[r].insures === "seller") }, active: true,
    source: b("Incoterms 2020, CIF and CIP, article A5: the seller insures and provides the buyer with the insurance document", "قواعد إنكوترمز 2020، CIF وCIP، البند A5: يؤمّن البائع ويقدّم إلى المشتري مستند التأمين", "Инкотермс 2020, CIF и CIP, статья A5: продавец страхует и передает покупателю страховой документ"),
    note: b("Cover taken out under the terms of sale, from shipment to the destination", "تغطية تُبرم بموجب شرط التسليم، من الشحن حتى الوجهة", "Страхование по условиям продажи от отгрузки до места назначения") },
  // where the terms leave the insurance to the buyer (EXW, FCA, FAS, FOB, CFR, CPT: Incoterms 2020 B5, no obligation
  // either way), a buyer that insured adds its certificate or policy, and customs adds the premium paid to the value; one
  // that didn't adds nothing (the GCC rules on value set no notional rate). Optional: no law makes cargo insurance
  // compulsory for any goods or mode, and under a letter of credit on these terms the importer's bank has it insure, on the
  // credit application (docs/build/TRADE-FLOWS.md S3), not on this file
  { id: "T-INSBUYER", layer: "terms", type: "INSCERT", owner: "importer", due: "before_declaration", when: { incoterms: INCOTERMS.filter((r) => !INCOTERM_RULES[r].insures && INCOTERM_RULES[r].transitRisk === "buyer") }, active: true,
    label: b("Insurance certificate or policy", "شهادة التأمين أو وثيقة التأمين", "Страховой сертификат или полис"),
    source: b("GCC Common Customs Law, Rules of Implementation on customs value, general provisions 5: the insurance to the port of destination is added to the price; Incoterms 2020, B5: the buyer insures at its own choice", "اللائحة التنفيذية لقانون الجمارك الموحد، القيمة الجمركية، الأحكام العامة 5: يُضاف التأمين حتى ميناء الوصول إلى السعر؛ قواعد إنكوترمز 2020، البند B5: يؤمّن المشتري باختياره", "Единый таможенный закон ССАГПЗ, правила применения о таможенной стоимости, общие положения 5: страхование до порта назначения добавляется к цене; Инкотермс 2020, B5: покупатель страхует по своему выбору"),
    note: b("The cover you took out from shipment to Kuwait, with its premium", "التغطية التي أبرمتموها من الشحن حتى الكويت مع قسطها", "Страхование, которое вы оформили от отгрузки до границы ЕАЭС, с премией"),
    optional: b("If you insured the goods: customs adds the premium to the value", "إن كنتم أمّنتم البضاعة: تضيف الجمارك قسط التأمين إلى القيمة", "Если вы застраховали товары: таможня добавляет премию к стоимости") },
  // payment: under a letter of credit the documents have to comply with its terms, so the credit is in the file
  // the sale's terms first: the bank issues a credit on the applicant's application with the supplier's proforma; paid
  // in advance, the importer pays against it
  // the deal comes first whatever the payment (docs/build/TRADE-FLOWS.md S3): the seller's shipping documents follow it
  { id: "P-PROFORMA", layer: "payment", type: "PROFORMA", owner: "exporter", due: "before_shipping", when: { payments: ["lc", "advance", "cad", "open"] }, active: true, source: b("The sale's terms (TRADE-FLOWS S3); under a credit, ICC Uniform Customs and Practice for Documentary Credits (UCP 600) and Kuwaiti banks' credit application forms; under a collection, the terms the ICC Uniform Rules for Collections (URC 522) work on", "شروط البيع (TRADE-FLOWS S3)؛ وفي الاعتماد، الأصول والأعراف الموحدة للاعتمادات المستندية (UCP 600) ونماذج طلب فتح الاعتماد لدى البنوك الكويتية؛ وفي التحصيل، الشروط التي تعمل بها القواعد الموحدة للتحصيل (URC 522)", "Условия сделки (TRADE-FLOWS S3); при аккредитиве — Унифицированные правила и обычаи для документарных аккредитивов МТП (UCP 600) и формы заявлений на аккредитив российских банков; при инкассо — условия, на которых работают Унифицированные правила по инкассо МТП (URC 522)"),
    note: b("The goods, quantities, prices, the Incoterm and the payment term: the importer applies for its credit, pays in advance, or has its bank collect, against it", "البضاعة وكمياتها وأسعارها وشرط التسليم وشرط الدفع: يطلب المستورد اعتماده، أو يدفع مقدّماً، أو يحصّل بنكه، بموجبها", "Товары, количества, цены, Инкотермс и условия оплаты: под нее импортер подает заявление на аккредитив, платит авансом или поручает банку инкассо") },
  // paid in advance: the importer's bank's confirmation of the transfer it sent against the proforma, which the seller
  // traces the payment with; the seller ships once the money is in its account (an MT103 shows the transfer was sent,
  // not that it arrived)
  { id: "P-SETTLE", layer: "payment", type: "SETTLE", owner: "importer", due: "before_shipping", when: { payments: ["advance"] }, active: true, source: b("Under advance payment, the sale's terms: the buyer pays against the seller's proforma invoice before the goods ship", "في الدفع المقدّم، شروط البيع: يدفع المشتري بموجب الفاتورة المبدئية للبائع قبل شحن البضاعة", "При предоплате — условия сделки: покупатель платит по проформе-инвойсу продавца до отгрузки товаров"),
    note: b("Your bank's copy of the SWIFT MT103 for the transfer: the seller traces the payment with it, and ships once the money is in its account", "نسخة بنككم من رسالة SWIFT MT103 للتحويل: يتتبّع بها البائع الدفعة، ويشحن بعد وصول المبلغ إلى حسابه", "Копия SWIFT MT103 вашего банка по переводу: по ней продавец отслеживает платеж и отгружает, когда деньги поступят на его счет") },
  { id: "P-LC", layer: "payment", type: "LC", owner: "importer", due: "before_shipping", when: { payments: ["lc"] }, active: true, source: b("ICC Uniform Customs and Practice for Documentary Credits (UCP 600)", "الأصول والأعراف الموحدة للاعتمادات المستندية (UCP 600) الصادرة عن غرفة التجارة الدولية", "Унифицированные правила и обычаи для документарных аккредитивов МТП (UCP 600)"),
    note: b("The issued credit: its number, amount, latest shipment date, expiry and the documents it calls for", "الاعتماد الصادر: رقمه ومبلغه وآخر موعد للشحن وتاريخ انتهائه والمستندات التي يطلبها", "Открытый аккредитив: его номер, сумма, последняя дата отгрузки, срок действия и требуемые документы") },
  // a collection against acceptance: the seller's draft goes with the documents, and the importer accepts it at the
  // collecting bank to take them (URC 522, Art. 7)
  { id: "P-BOE", layer: "payment", type: "BOE", owner: "exporter", due: "before_arrival", when: { payments: ["cad"], collections: ["da"] }, active: true, source: b("ICC Uniform Rules for Collections (URC 522), Art. 2 and 7", "القواعد الموحدة للتحصيل (URC 522) الصادرة عن غرفة التجارة الدولية، المادتان 2 و7", "Унифицированные правила по инкассо МТП (URC 522), ст. 2 и 7"),
    note: b("A draft drawn on the importer, sent with the documents for collection: the bank releases them once the importer accepts it", "كمبيالة مسحوبة على المستورد، تُرسل مع المستندات للتحصيل: يسلّمها البنك بعد قبول المستورد لها", "Тратта, выставленная на импортера и направленная с документами на инкассо: банк выдает их после ее акцепта импортером") },
  // goods: built from the requirements (regulation/requirements.ts): the agencies Kuwait's tariff names on each line and
  // the goods each agency's law covers; the type of goods until the codes are known
  ...goodsRules(),
];
for (const r of RULES) if (r.label) NAMED_RULES.set(r.id, r.label);

export const HS_NAME: Record<string, Bi> = {
  "9405": b("Lamps and lighting fittings", "مصابيح وتركيبات إنارة", "Лампы и светильники"),
  "8539": b("LED lamps", "مصابيح LED", "Светодиодные лампы"),
  "0910": b("Spices", "توابل", "Пряности"),
  "0904": b("Pepper and chillies", "فلفل وفلفل حار", "Перец и перец чили"),
  "7216": b("Steel profiles", "مقاطع حديدية", "Стальные профили"),
  "0804": b("Dates", "تمور", "Финики"),
  "2009": b("Date molasses", "دبس تمر", "Финиковая патока"),
  "8418": b("Refrigerators", "ثلاجات", "Холодильники"),
  "5208": b("Cotton fabrics", "أقمشة قطنية", "Хлопчатобумажные ткани"),
  "8483": b("Transmission parts", "أجزاء نقل الحركة", "Детали трансмиссии"),
  "4011": b("Tyres", "إطارات", "Шины"),
  "6907": b("Ceramic tiles", "بلاط خزفي", "Керамическая плитка"),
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
  certificate: ["HEALTH", "PHYTO", "VET", "HALAL", "FOOD", "PAAF", "SGR", "MOH", "KTIR", "GTEC", "COC", "TYPE", "DOCONF", "CHEM", "AGENCY", "SDS", "COA", "FUMIGATION", "INSPECTION", "FREESALE", "DUALUSE", "CITES"],
  /** what the goods cost to carry and insure to Kuwait, which customs adds to the price where the price leaves it out */
  charges: ["FREIGHT", "INSCERT", "INSPOL"],
  paper: ["IL", "CR", "KCCI", "SIG", "CBL", "EXTRACT", "UBO", "AUTH", "BANKLIC", "KPALIC", "AGENTAPPT", "CARRIAGE"],
  /** certificates that cover the consignment's packages, weight and batches */
  coversGoods: ["HEALTH", "PHYTO", "VET", "HALAL", "FOOD", "PAAF", "FUMIGATION", "INSPECTION", "COC"],
} satisfies Record<string, DocType[]>;
/** Every document of carriage: the bills of lading and waybills by sea, air and road, and the rail note (UCP 600, Art. 19–25). */
export const CARRIAGE_TYPES: DocType[] = ["BL", "EBL", "HBL", "FBL", "BIMCO", "SWB", "AWB", "HAWB", "CMR", "CIM"];
/** The transport documents that carry no title: the carrier delivers to the consignee they name, original or not. */
export const WAYBILLS: DocType[] = ["SWB", "AWB", "HAWB", "CMR", "CIM"];
/**
 * Tariff codes as staff write them for a rule ("2523, 2523.29"): headings or lines of 2 to 12 digits, each once; empty
 * when any of them isn't one (the command takes 500 at most).
 */
export function tariffCodes(text: string): string[] {
  const parts = text.split(/[\s,;]+/).map((x) => x.replace(/\./g, "")).filter(Boolean);
  return parts.length <= 500 && parts.every((x) => /^\d{2,12}$/.test(x)) ? [...new Set(parts)] : [];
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
export const TRANSPORT_ITEMS: DocType[] = ["BL", "EBL", "SWB", "AWB", "CMR", "FBL"];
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
  s.mode === "air" ? "AWB" : s.mode === "land" ? (s.multimodal ? "FBL" : "CMR") : "BL";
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
export const billOfTitle = (s: Pick<Shipment, "mode" | "multimodal" | "billKind">) => (s.mode === "sea" && s.billKind !== "swb") || (s.mode === "land" && !!s.multimodal);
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
  ? { en: `Replacement ${lowerFirst(DOC[t].name.en)}`, ar: `نسخة بديلة من ${DOC[t].name.ar}`, ru: `Заменяющий документ: ${lowerFirstRu(ruOf(DOC[t].name))}` }
  : { en: `Amended ${lowerFirst(DOC[t].name.en)}`, ar: `نسخة معدّلة من ${DOC[t].name.ar}`, ru: `Измененный документ: ${lowerFirstRu(ruOf(DOC[t].name))}` });
/** The one sent before, while its replacement or amendment is asked for. */
export const askedAgain = (t: DocType): Bi => (reissuedByIssuer(t) ? b("Replacement requested", "طُلب بديل عنه", "Запрошена замена") : b("Amendment requested", "طُلب تعديله", "Запрошено изменение"));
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
