import { counted, msg, renderBi, inLang } from "./msg";
import { fmtAmount, fmtDate, fmtFils, fmtMoney, fmtNum } from "../format";
import { HOME } from "./home";
import { withVersion } from "./doc-words";
import { inLangOf, listBi, termsIn, unitIn, type Bi, type Lang, listIn, ruOf } from "../i18n";
import { DUTY_BASIS, inSentence } from "./exemptions";
import { CARRIAGE_TYPES, COUNTRY, docNamed, docOn, MODE, PACKAGE_KINDS, paymentOf, POSTS, termsOf, TRANSPORT_ITEMS } from "./catalog";
import { agentRoleOf, docOf, goodsLines, hash, inParts, invoiceCurrency, isAsk, originClaim, paidAtEntry, partDocs, partStart, shippedInvoice, suppliersOf } from "./engine";
export { paidAtEntry } from "./engine";
import { CUSTOMS, govNeeds, govUses } from "./gov";
import { currentDocs, SALE_CHECKS } from "./view";
import { clock } from "./env";
import { kgPer } from "./units";
import type { Doc, DocType, Line, Org, Shipment, State } from "./types";
import { customsFee, importVat } from "./payments";
import { dutyEstimate, FX_CBR, hasRate, lineOf, ratesAsOf, toKwd, type Who, isTariffCode } from "./tariff";
import { customsValue, type ValuePart, valueRestsOn, valueUplift } from "./value";
import { draftBill, isSilaBill } from "./bills";
import { docIn, fromQuestion, rowDoc, rowDocId } from "./rows";

/** One value of the declaration, with the checked document it comes from. `id` marks real identifiers (set in mono). */
export type SheetRow = { k: string; v: string; from?: Doc; id?: boolean; group: SheetGroup };
/** The document a row's value comes from, as the sheet names it beside the value: none when the row is that document's
 * own (an import licence's number, a certificate's), whose heading already names it (D471, run L10 on Test). */
export const sheetSource = (s: Pick<Shipment, "checklist">, r: Pick<SheetRow, "k" | "from">, L: (x: Bi) => string): string | undefined => {
  if (!r.from) return undefined;
  // (several suppliers' documents read together: all of them, never the first one's version)
  const many = (r.from.parts ?? 1) > 1 ? SOURCES[r.from.type] : undefined;
  const name = many ?? docOn(s as Shipment, r.from.type, "short");
  // (its version as each language says it: "Invoice v2", "الفاتورة (الإصدار 2)", M76)
  return L(name).toLowerCase() === r.k.toLowerCase() ? undefined : L(many ? name : withVersion(name, r.from.version));
};
const SOURCES: Partial<Record<DocType, Bi>> = { INV: { en: "Invoices", ar: "الفواتير", ru: "Инвойсы" }, PL: { en: "Packing lists", ar: "قوائم التعبئة", ru: "Упаковочные листы" } };

/** The declaration's parts, as the customs declaration groups them. */
export type SheetGroup = "declaration" | "parties" | "transport" | "goods" | "value" | "documents";
export const SHEET_GROUPS: Record<SheetGroup, Bi> = {
  declaration: { en: "Declaration", ar: "البيان", ru: "Декларация" },
  parties: { en: "Parties", ar: "الأطراف", ru: "Стороны" },
  transport: { en: "Transport", ar: "النقل", ru: "Транспорт" },
  goods: { en: "Goods and packages", ar: "البضاعة والطرود", ru: "Товары и места" },
  value: { en: "Value and duty", ar: "القيمة والرسوم", ru: "Стоимость и пошлина" },
  documents: { en: "Certificates and permits", ar: "الشهادات والتصاريح", ru: "Сертификаты и разрешения" },
};

type Words = { L: (b: Bi) => string; tx: (en: string, ar: string, ru?: string) => string; lang: Lang };

/** The check report's number: the file and the last step of its history, so any later change gives a new number. */
export const reportIdOf = (s: Shipment) =>
  `SCR-${s.id.slice(3)}-${hash(s.id + (s.events[s.events.length - 1]?.hash ?? "")).slice(-6).toUpperCase()}`;

/** What the importer reads about the duty once the declaration is filed: none to pay where Sila's estimate puts none on the goods. */
export function dutyOnFiling(st: State, s: Shipment): Bi {
  if (paidAtEntry(st, s)) return { en: "The duty was paid at the goods' first point of entry into the GCC; the customs system doesn't charge it again.", ar: "سُدّدت الرسوم في منفذ دخول البضاعة الأول إلى دول المجلس، ولا يحصّلها النظام الجمركي مرة أخرى.", ru: "Пошлина уплачена в первом пункте ввоза в ССАГПЗ; таможенная система не взимает ее повторно." };
  const est = sheetDuty(st, s);
  return est.rated && est.each.length && !est.unknown && est.kwd === 0
    // (Sila's estimate, never customs' assessment, which is customs' own and comes after filing: manual run M9 F118)
    ? { en: "Sila's estimate puts no duty on these goods. The customs system assesses it; any duty payment request comes to you on Customs eServices.", ar: "لا رسوم على هذه البضائع في تقدير صلة. ويقدّرها النظام الجمركي، وأي طلب لدفع الرسوم يصلكم على الخدمات الإلكترونية للجمارك.", ru: "По оценке Sila пошлины на эти товары нет. Ее начисляет таможенная система; запрос на уплату пошлины, если он будет, придет вам в Customs eServices." }
    // (delivered duty paid: the request still comes to the importer of record, and the supplier bears the duty: Incoterms
    // 2020 DDP A9)
    : termsOf(s.incoterm)?.sellerClears
      ? { en: "The duty payment request comes to you on Customs eServices; under DDP the supplier bears the duty.", ar: "يصلكم طلب دفع الرسوم على الخدمات الإلكترونية للجمارك، ويتحمّل المورد الرسوم بموجب شرط DDP.", ru: "Запрос на уплату пошлины придет вам в Customs eServices; при DDP пошлину несет поставщик." }
      : { en: "The duty payment request comes to you on Customs eServices.", ar: "يصلكم طلب دفع الرسوم على الخدمات الإلكترونية للجمارك.", ru: "Запрос на уплату пошлины придет вам в Customs eServices." };
}

/**
 * Who made or sold each line's goods, for an anti-dumping duty in force on them: the producer its supplier's certificate
 * of origin names, then that supplier (regulation/antidumping.ts); and today. Each line by its own supplier and that
 * supplier's certificate: the one for its invoice, or one it sent itself (manual run M8 F83: the first supplier and one
 * certificate stood for every line, whichever supplier sold it). A certificate a party asked for apart (engine.ts isAsk)
 * is between the two and stands for none of the file's.
 */
export function makers(st: State, s: Shipment): (l: Pick<Line, "part">, at?: number) => Who {
  const day = new Date(clock()).toISOString().slice(0, 10), name = (o?: string) => (o ? st.orgs[o]?.name.en : undefined);
  const asked = new Set(s.checklist.filter(isAsk).map((i) => rowDocId(i)));
  const certs = currentDocs(st, s).filter((id) => !asked.has(id)).map((id) => st.docs[id]).filter((d): d is Doc => d?.type === "COO");
  const one = suppliersOf(s).length < 2;
  // (a line's invoice: its part where it carries one, an importer's line standing in for an invoice not in yet; else by
  // its place among the invoices' lines, each further invoice's after the earlier ones', engine.ts partStart)
  const invs = s.checklist.filter((i) => i.type === "INV" && !!i.part && i.part > 1 && !fromQuestion(i)).sort((a, b) => a.part! - b.part!);
  const partAt = (at?: number) => (at === undefined ? undefined : [...invs].reverse().find((i) => at >= partStart(st, s, i.part!))?.part);
  return (l, at) => {
    const part = l.part && l.part > 1 ? l.part : partAt(at);
    const seller = part ? invs.find((i) => i.part === part)?.owner ?? s.exporter : s.exporter;
    const row = s.checklist.find((i) => i.type === "COO" && (i.part ?? 1) === (part ?? 1) && docIn(i) && !fromQuestion(i) && !isAsk(i));
    const coo = (row ? rowDoc(st, row) : undefined) ?? certs.find((d) => d.submittedBy === seller) ?? (one ? certs[0] : undefined);
    return { names: [coo?.producer ? name(coo.producer) : coo?.producerName, name(seller)].filter((x): x is string => !!x), day };
  };
}

/** The tariff preference fails (the document of origin doesn't bear it out): a preferential line says so beside its rate, as the summary does. */
export const prefClaimUnmet = (st: State, s: Shipment) => originClaim(st, s)?.state === "fail";

/** Sila's duty estimate for the file's invoice lines, on the customs value (the same figure on the sheet, its items and the PDF). */
export function sheetDuty(st: State, s: Shipment) {
  const inv = docOf(st, s, "INV");
  // (goods returned after repair abroad: the duty falls only on the value the repair added, a share of the invoice's)
  const ex = s.dutyExempt, total = inv?.total ?? (inv?.lines ?? []).reduce((a, l) => a + (l.value ?? 0), 0);
  const share = ex?.basis === "repaired" && ex.added !== undefined && total > 0 ? Math.min(1, ex.added / total) : 1;
  const est = dutyEstimate(inv?.lines?.length ? goodsLines(st, s) : [], { currency: inv?.currency?.trim().toUpperCase() || s.currency }, valueUplift(customsValue(st, s)) * share, ex && ex.basis !== "repaired" ? ex.codes : [],
    makers(st, s));
  // (duty paid at the goods' first point of entry into the GCC: none here)
  return paidAtEntry(st, s) ? { ...est, kwd: 0, each: est.each.map((x) => ({ ...x, kwd: 0 })) } : est;
}

/**
 * Sila's duty estimate in words, as the sheet, the filing step and the package say it: under the tariff preference only as
 * far as the document of origin bears it out (as the file and customs see it), the duty otherwise; none when unrated.
 */

/**
 * Commercial samples: goods of no commercial value worth up to SAR 5,000, or the same in another currency, are exempt
 * from duty (GCC Common Customs Law Art. 104 bis), under the conditions customs' Director General sets against their use
 * in trade. No body decides it beforehand: the broker claims it on the declaration, and customs grants it or not there.
 * The sheet states the claim and the duty it would lift (owner, 13 November; manual run M7, F74).
 */
export const SAMPLES_LIMIT_SAR = 5000;
export function samplesClaim(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment): { valueKwd: number; limitKwd: number } | undefined {
  if (s.payment !== "ncv" || s.dutyExempt) return undefined;
  const inv = docOf(st, s, "INV");
  if (!inv) return undefined;
  const total = inv.total ?? (inv.lines ?? []).reduce((a, l) => a + (l.value ?? 0), 0);
  const valueKwd = toKwd(total, inv.currency?.trim().toUpperCase() || s.currency), limitKwd = toKwd(SAMPLES_LIMIT_SAR, "SAR");
  return Number.isFinite(valueKwd) && Number.isFinite(limitKwd) && valueKwd <= limitKwd ? { valueKwd, limitKwd } : undefined;
}

/**
 * The duty as the sheet says it where the file pays on terms of its own (an exemption, the duty paid at the first point
 * of entry, samples claimed exempt), for every screen that shows an estimate: one figure and one reason everywhere.
 */
export const ownDuty = (st: State, s: Shipment, w: Words): string | undefined => (s.dutyExempt || paidAtEntry(st, s) || samplesClaim(st, s) ? dutySaid(st, s, w) : undefined);

export function dutySaid(st: State, s: Shipment, { tx, lang }: Words): string | undefined {
  const entry = paidAtEntry(st, s);
  if (entry) { const at = entry.issuedIn ? COUNTRY[entry.issuedIn] : undefined;
    return inLang(tx, msg("filing.dutySaid.1", { at: { text: at ?? { en: "", ar: "", ru: "" } }, number: { code: `${entry.number}` }, at2: { key: at ? "yes" : "no" } })); }
  const est = sheetDuty(st, s);
  if (!est.each.length) return undefined;
  // commercial samples claimed exempt: none if customs grants it, the duty otherwise (samplesClaim)
  if (samplesClaim(st, s) && est.rated && est.kwd > 0) return tx(`None if customs grants the commercial samples exemption (GCC Common Customs Law Art. 104 bis). ${fmtFils(est.kwd, "en")} otherwise`,
    `لا رسوم إن منحت الجمارك إعفاء العينات التجارية (قانون الجمارك الموحد، المادة 104 مكرر)، و${fmtFils(est.kwd, "ar")} دونه`, `Нет, если таможня предоставит освобождение для коммерческих образцов (Единый таможенный закон ССАГПЗ, ст. 104 bis). Иначе ${fmtFils(est.kwd, "ru")}`);
  // a body's duty exemption for the shipment: none on the lines it covers (customs applies it on the declaration); goods
  // returned after repair, the duty on the value the repair added
  const ex = s.dutyExempt, named = ex ? DUTY_BASIS[ex.basis].name : undefined;
  if (ex?.basis === "repaired") return est.rated ? tx(`${fmtFils(est.kwd, "en")}, on the value the repair added (${inSentence(named!.en)} ${ex.ref})`, `${fmtFils(est.kwd, "ar")}، على ما أضافه الإصلاح من قيمة (${named!.ar} ${ex.ref})`, `${fmtFils(est.kwd, "ru")} — на стоимость, добавленную ремонтом (${ruOf(named!)} ${ex.ref})`)
    : inLang(tx, msg("filing.dutySaid.2", { named: { text: named!, noun: true }, ref: { code: `${ex.ref}` } }));
  if (ex && named && est.each.some((x) => x.exempt)) {
    if (est.each.every((x) => x.exempt || x.free)) return inLang(tx, msg("filing.dutySaid.3", { named: { text: named, noun: true }, ref: { code: `${ex.ref}` } }));
    if (!est.rated) return undefined;
    return tx(`${fmtFils(est.kwd, "en")}, the lines exempt under ${inSentence(named.en)} ${ex.ref} left out`, `${fmtFils(est.kwd, "ar")}، دون البنود المعفاة بموجب ${named.ar} ${ex.ref}`, `${fmtFils(est.kwd, "ru")} — без строк, освобожденных по основанию «${ruOf(named)}» ${ex.ref}`);
  }
  // 0% on every line in the tariff (and no preference behind it): nothing to convert
  if (est.each.every((x) => x.tariff && !x.pref && !x.specific && x.rate === 0)) return tx("None, as the goods are duty-free", "لا رسوم، فالبضاعة معفاة", "Нет, так как товары беспошлинные");
  if (!est.each.some((x) => x.pref)) return !est.rated ? undefined : est.kwd === 0 && !est.each.some((x) => !x.tariff) ? tx("None, as the goods are duty-free", "لا رسوم، فالبضاعة معفاة", "Нет, так как товары беспошлинные") : fmtFils(est.kwd, lang);
  // goods under the EAEU's tariff preference: the duty with it as far as the document of origin bears it out (none on a
  // least developed country's goods, whatever the invoice's currency: no rate needed to say so), without it otherwise
  const coo = docOf(st, s, "COO"), claim = originClaim(st, s), met = !claim || claim.state === "pass" || claim.state === "warn";
  const free = est.each.every((x) => x.free);
  if (!est.rated && !(met && free)) return undefined;
  // (two suppliers' documents read together carry both numbers: "under certificates A and B", never "certificate A, B";
  // audit of 15 November)
  const nums = (coo?.number ?? "").split(/\s*,\s*/).filter(Boolean);
  if (met) return free ? renderBi(msg("filing.prefNone", { n: { n: nums.length }, nums: { list: nums.map((code) => ({ code })) } }))[lang]
    : inLang(tx, msg("filing.prefWith", { duty: { code: fmtFils(est.kwd, lang) } }));
  const without = { code: fmtFils(est.kwd + claim!.stake, lang) };
  return claim!.state === "fail" ? inLang(tx, msg("filing.prefUnmet", { without }))
    : inLang(tx, msg("filing.prefPending", { with: free ? { text: { en: "None", ar: "لا رسوم", ru: "Нет" } } : { text: { en: fmtFils(est.kwd, lang), ar: fmtFils(est.kwd, lang), ru: fmtFils(est.kwd, lang) } }, without }));
}

/** What the declaration sheet's certificates and permits never list besides the transport documents (catalog.ts
 * CARRIAGE_TYPES), each with a row of its own or no place on a declaration: the invoice and packing list, the delivery
 * order and pre-clearance, the freight and insurance, the credit, the appointment, Sila's own and the payment's papers. */
const NOT_PAPERS: DocType[] = ["INV", "PL", "DO", "PRE", "FREIGHT", "INSCERT", "INSPOL", "LC", "MANDATE", "DECL", "CHECKREP", "BOE", "PROFORMA"];
/**
 * The declaration's values, grouped as the customs declaration groups them, each from a checked document: the same
 * rows on the sheet, in the filing package and in its PDF.
 */
/**
 * The checked document the declaration's marks and numbers come from: the packing list, else the invoice. A bulk file's
 * invoice doesn't stand for its packing list (its packages are the weight certificate's), yet the marks it states are
 * the goods' marks; the sheet and the WCO data read them here alike (manual run 7, M117: bagged rice on a charter, the
 * invoice's "BAYAN / KUWAIT / PBE-0412", the sheet's "—", the WCO data's none).
 */
export const marksDoc = (st: State, s: Shipment): Doc | undefined => [docOf(st, s, "PL"), docOf(st, s, "INV")].find((d) => !!d?.marks?.trim());

export function sheetRows(st: State, s: Shipment, broker: Org, { L, tx, lang }: Words): SheetRow[] {
  const imp = st.orgs[s.importer], exp = st.orgs[s.exporter];
  const sellers = [...new Set([exp?.id, ...partDocs(st, s, "INV").map((d) => d.issuer)].filter((x): x is string => !!x && !!st.orgs[x]))].map((o) => st.orgs[o]);
  const inv = docOf(st, s, "INV"), pl = docOf(st, s, "PL"), coo = docOf(st, s, "COO"), il = docOf(st, s, "IL");
  const tr = TRANSPORT_ITEMS.map((t) => docOf(st, s, t)).find(Boolean);
  // (bulk has no packing list: its weights are the seller's weight certificate's, else the bill's, each as the first of
  // them states it: a draft survey's net with the bill's gross; D246)
  const weighed = !pl && s.bulk ? [docOf(st, s, "WEIGHT"), tr].filter((d) => !!d && (!!d.grossKg || !!d.netKg)) : [];
  const bulkWeight = weighed.length ? { doc: weighed[0]!, grossKg: weighed.find((d) => !!d!.grossKg)?.grossKg, netKg: weighed.find((d) => !!d!.netKg)?.netKg } : undefined;
  // (an invoice that gives the packages and weights stands for the packing list, Customs Instruction 43/2024)
  const packed = pl ?? (!s.bulk && inv && ((inv.packages ?? 0) > 0 || (inv.grossKg ?? 0) > 0) ? inv : undefined);
  const marked = marksDoc(st, s);
  const dO = docOf(st, s, "DO"), pre = docOf(st, s, "PRE"), entry = paidAtEntry(st, s);
  const n = (x: number) => fmtNum(x, lang);
  const country = (c?: string) => (c ? L(COUNTRY[c] ?? { en: c, ar: c }) : "—");
  // the value customs charges duty on: the invoice, with the freight and insurance its terms leave out (value.ts)
  const v = customsValue(st, s);
  const est = sheetDuty(st, s);
  const cur = inv?.currency?.trim().toUpperCase() || s.currency;
  const rate = cur && cur !== HOME.currency.code && hasRate(cur) ? toKwd(1, cur) : undefined, fx = ratesAsOf();
  const part = (p: ValuePart) => p.state === "in" ? { v: `${p.currency} ${fmtAmount(p.amount ?? 0, p.currency ?? "", lang)}`, from: p.doc }
    : { v: p.state === "included" ? inLang(tx, msg("filing.sheetRows.1", { rule: { code: `${v.rule}` } })) : p.state === "owed" ? tx("Waiting for the freight invoice", "بانتظار فاتورة الشحن", "Ожидается инвойс за фрахт")
      : p.doc ? tx("Not stated on the insurance document", "غير مذكور في مستند التأمين", "Не указано в страховом документе") : tx("None on the file", "لا يوجد في الملف", "В досье нет"), from: p.doc };
  const means = s.mode === "sea" ? [tr?.vessel, tr?.voyage].filter(Boolean).join(" · ")
    : s.mode === "air" ? tr?.flight ?? "" : tr?.plate ?? "";
  const place = (p?: Bi, code?: string) => (p ? `${L(p)}${code ? ` (${code})` : ""}` : code ?? "—");
  const pref = est.each.some((x) => x.pref);
  // (the totals the declaration states: its items' as filing.ts packedLines reads them, one reading for the header and the
  // lines; manual run M10: a bulk header of 25,012,400 kg over lines at 0 kg)
  const packedAll = packedLines(st, s, goodsLines(st, s));
  // the packages' kind, where the packing list gives one kind for all of them
  const kinds = [...new Set((packed?.lines ?? []).map((l) => l.kind))];
  const kind = kinds.length === 1 ? kinds[0] : undefined;
  // the certificates and permits the declaration lists: everything attached beyond the invoice, packing list and transport document
  // (and the certificates an agency reviews the declaration on, the health certificate for the food authority)
  const forAgency = currentDocs(st, s).map((id) => st.docs[id]).filter((d): d is Doc => !!d && Object.values(st.orgs).some((o) => o.kind === "agency" && govUses(st, o.id).includes(d.type)));
  const papers = [...new Map([...filingDocs(st, s), ...forAgency].map((d) => [d.id, d])).values()]
    .filter((d) => !CARRIAGE_TYPES.includes(d.type) && !NOT_PAPERS.includes(d.type));
  const rows: Omit<SheetRow, "group">[][] = [
    [
      { k: tx("Declaration type", "نوع البيان", "Тип декларации"), v: tx("Import for home use", "استيراد للاستهلاك المحلي", "Выпуск для внутреннего потребления") },
      { k: tx("Customs post", "المركز الجمركي", "Таможенный пост"), v: L(POSTS[s.post].name) },
      // in the declaration's remarks: any officer gets from the declaration back to the file and its checked documents
      { k: tx("Sila reference (remarks)", "مرجع صلة (الملاحظات)", "Номер Sila (примечания)"), v: s.id, id: true },
    ],
    [
      { k: tx("Importer", "المستورد", "Импортер"), v: L(imp.name) },
      { k: tx("Commercial registration", "السجل التجاري", "Государственная регистрация"), v: imp.ids.cr ?? "—", id: true },
      { k: tx("Import licence", "رخصة الاستيراد", "Лицензия на импорт"), v: il?.number ?? imp.ids.importLicence ?? "—", from: il, id: true },
      // the code the declaration names the importer by in Kuwait Customs' system, from its account
      { k: tx("Importer's customs code", "الكود الجمركي للمستورد", "Таможенный код импортера"), v: imp.ids.customsCode ?? "—", id: true },
      // (each invoice's seller: a file with two suppliers has two exporters)
      { k: tx("Exporter", "المصدّر", "Экспортер"), v: sellers.length ? sellers.map((o) => `${L(o.name)} · ${country(o.country)}`).join("; ") : "—", from: inv },
      { k: tx("Customs broker", "المخلّص الجمركي", "Таможенный представитель"), v: L(broker.name) },
      { k: tx("Broker licence", "رخصة المخلّص", "Лицензия таможенного представителя"), v: broker.ids.brokerLicence ?? "—", id: true },
      ...(s.agent && st.orgs[s.agent] ? [{ k: tx(agentRoleOf(st, s).en, agentRoleOf(st, s).ar), v: L(st.orgs[s.agent].name) }] : []),
      ...(s.mode === "land" && tr?.issuingBody?.en ? [{ k: tx("Carrier", "الناقل", "Перевозчик"), v: L(tr.issuingBody), from: tr }] : []),
    ],
    [
      { k: tx("Mode of transport", "وسيلة النقل", "Вид транспорта"), v: L(MODE[s.mode]) },
      { k: s.mode === "sea" ? tx("Vessel · voyage", "السفينة · الرحلة", "Судно · рейс") : s.mode === "air" ? tx("Flight", "الرحلة الجوية", "Рейс") : tx("Truck plate", "لوحة الشاحنة", "Госномер грузовика"), v: means || "—", from: tr, id: !!means },
      { k: `${tx("Transport document", "مستند النقل", "Транспортный документ")} (${L(MODE[s.mode])})`, v: tr?.number ?? "—", from: tr, id: true },
      { k: s.mode === "sea" ? tx("Port of loading", "ميناء الشحن", "Порт погрузки") : s.mode === "air" ? tx("Airport of departure", "مطار المغادرة", "Аэропорт отправления") : tx("Place of loading", "مكان التحميل", "Место погрузки"), v: place(tr?.pol ?? (tr && isSilaBill(s, tr.id) && draftBill(s)!.pol.trim() ? { en: draftBill(s)!.pol.trim(), ar: draftBill(s)!.pol.trim() } : undefined), tr?.polCode ?? (tr && isSilaBill(s, tr.id) ? draftBill(s)!.polCode : undefined)), from: tr },
      { k: tx("Country of export", "بلد التصدير", "Страна вывоза"), v: country(s.origin.from ?? s.origin.country) },
      { k: tx("Departure", "المغادرة", "Отправление"), v: s.etd ? fmtDate(s.etd, lang) : tx("Not known yet", "غير معروف بعد", "Пока неизвестно"), from: tr },
      { k: tx("Arrival", "الوصول", "Прибытие"), v: s.eta ? fmtDate(s.eta, lang) : tx("Not known yet", "غير معروف بعد", "Пока неизвестно") },
      ...(s.mode === "sea" ? [{ k: tx("Containers", "الحاويات", "Контейнеры"), v: tr?.container ?? "—", from: tr, id: true }] : []),
      s.mode === "land"
        ? { k: tx("Pre-clearance reference", "مرجع التخليص المسبق", "Номер предварительного оформления"), v: pre?.number ?? tx("The declaration's own number", "رقم البيان نفسه", "Номер самой декларации"), from: pre, id: !!pre }
        : { k: tx("Delivery order", "إذن التسليم", "Деливери-ордер"), v: dO?.number ?? "—", from: dO, id: true },
      // the duty paid at the goods' first point of entry: its entitlement number, which the broker enters in the customs
      // system from the declaration's barcode (Customs Instruction 104/2017)
      ...(entry ? [{ k: tx("Entitlement number (first point of entry)", "رقم الاستحقاق (منفذ الدخول الأول)", "Номер подтверждения права (первый пункт ввоза)"), v: entry.entitlement || "—", from: entry, id: !!entry.entitlement }] : []),
    ],
    [
      // (goods of more than one origin: each item's is on its line)
      { k: tx("Country of origin", "بلد المنشأ", "Страна происхождения"), v: (() => { const cs = [...new Set(s.lines.map((l) => l.origin).filter(Boolean))]; return cs.length > 1 ? tx(`By item: ${listIn(cs.map(country), "en", { and: false })}`, `حسب البند: ${listIn(cs.map(country), "ar", { and: false })}`, `По позициям: ${listIn(cs.map(country), "ru", { and: false })}`) : country(cs[0] ?? s.origin.country); })(), from: coo ?? inv },
      { k: tx("Packages · gross · net", "الطرود · القائم · الصافي", "Места · брутто · нетто"), v: s.bulk && packedAll.total.grossKg ? `${tx("In bulk", "سائبة", "Навалом")} · ${n(packedAll.total.grossKg)} ${unitIn("kg", lang)} · ${packedAll.total.netKg ? `${n(packedAll.total.netKg)} ${unitIn("kg", lang)}` : "—"}`
        : packedAll.total.packages || packedAll.total.grossKg ? `${packagesIn(packedAll.total.packages ?? 0, kind, lang)} · ${n(packedAll.total.grossKg ?? 0)} ${unitIn("kg", lang)} · ${n(packedAll.total.netKg ?? 0)} ${unitIn("kg", lang)}` : "—", from: packed ?? bulkWeight?.doc },
      { k: tx("Marks and numbers", "العلامات والأرقام", "Маркировка и номера"), v: marked?.marks || "—", from: marked, id: !!marked },
      { k: tx("Lines", "البنود", "Позиции"), v: String((shippedInvoice(st, s) ?? inv)?.lines?.length ?? 0), from: inv },
    ],
    [
      { k: tx("Invoice number", "رقم الفاتورة", "Номер инвойса"), v: inv?.number ?? "—", from: inv, id: true },
      { k: tx("Invoice date", "تاريخ الفاتورة", "Дата инвойса"), v: inv ? fmtDate(inv.date, lang) : "—", from: inv },
      // (the invoice that doesn't state its terms isn't their source: the file's apply, and the check says so)
      { k: tx("Terms of delivery", "شروط التسليم", "Условия поставки"), v: termsIn(inv?.incoterm ?? s.incoterm ?? "—", lang), from: inv?.incoterm ? inv : undefined },
      // how the importer pays the supplier, by the term's name alone: the credit and the banks are the sale's, not customs'
      ...(s.payment ? [{ k: tx("Terms of payment", "شروط الدفع", "Условия оплаты"), v: L(paymentOf(s)!.name) }] : []),
      // (invoices in more than one currency: each with its own rate)
      ...(v.invoice?.byCurrency ? [{ k: tx("Currencies", "العملات", "Валюты"), v: v.invoice.byCurrency.map((x) => { const r = x.currency !== HOME.currency.code && hasRate(x.currency) ? toKwd(1, x.currency) : undefined; return `${x.currency}${r ? ` · 1 ${x.currency} = ${String(+r.toPrecision(6))} ${tx(HOME.currency.code, HOME.currency.ar)}` : ""}`; }).join(tx("; ", "؛ ", "; ")) + (fx ? (" " + inLang(tx, msg("filing.sheetRows.2", { source: { code: `${fx.source}` }, date: { date: fx.date } }))) : "") }] : [
      { k: tx("Currency", "العملة", "Валюта"), v: cur ? `${cur}${rate ? tx(` · 1 ${cur} = ${String(+rate.toPrecision(6))} ${HOME.currency.code}${fx ? ` (${fx.source}, ${fmtDate(fx.date, "en")})` : " (indicative)"}`, ` · 1 ${cur} = ${String(+rate.toPrecision(6))} ${HOME.currency.ar}${fx ? ` (${fx.source === FX_CBR ? "بنك روسيا" : fx.source}، ${fmtDate(fx.date, "ar")})` : " (تقريبي)"}`, ` · 1 ${cur} = ${String(+rate.toPrecision(6))} ${HOME.currency.code}${fx ? ` (${fx.source === FX_CBR ? "Банк России" : fx.source}, ${fmtDate(fx.date, "ru")})` : " (ориентировочно)"}`) : cur !== HOME.currency.code ? tx(" · no exchange rate loaded", " · لم يُحمَّل سعر الصرف", " · курс не загружен") : ""}` : "—", from: inv }]),
      // a partial shipment declares the part it carries, at the invoice's prices
      { k: tx("Invoice value", "قيمة الفاتورة", "Стоимость по инвойсу"), v: !v.invoice ? (inParts(st, s) ? tx("Waiting for the packing list", "بانتظار قائمة التعبئة", "Ожидается упаковочный лист") : "—")
        : inParts(st, s) && inv?.total !== undefined ? tx(`${v.invoice.currency} ${n(v.invoice.amount)}, this partial shipment's part of ${inv.currency?.trim().toUpperCase() || s.currency} ${n(inv.total)}`, `${v.invoice.currency} ${n(v.invoice.amount)}، جزء هذه الشحنة الجزئية من ${inv.currency?.trim().toUpperCase() || s.currency} ${n(inv.total)}`, `${v.invoice.currency} ${n(v.invoice.amount)} — часть этой частичной отгрузки из ${inv.currency?.trim().toUpperCase() || s.currency} ${n(inv.total)}`)
        : v.invoice.byCurrency ? v.invoice.byCurrency.map((x) => `${x.currency} ${fmtAmount(x.amount, x.currency, lang)}`).join(" + ")
        : `${v.invoice.currency} ${fmtAmount(v.invoice.amount, v.invoice.currency, lang)}`, from: inv },
      { k: tx("Freight", "أجور الشحن", "Фрахт"), ...part(v.freight) },
      { k: tx("Insurance", "التأمين", "Страхование"), ...part(v.insurance) },
      { k: tx("Customs value (CIF), approximate", "القيمة الجمركية (CIF)، تقريبية", "Таможенная стоимость (CIF), приблизительно"), v: v.invoice && v.rated ? `${fmtFils(v.kwd, lang)}${v.complete ? "" : tx(" without the freight", " دون أجور الشحن", " без фрахта")}${v.afterImport ? tx(`, without the duty and delivery after import the invoice shows apart (${fmtMoney(v.afterImport.amount, v.afterImport.currency, "en")})`, `، دون الرسوم والتوصيل بعد الاستيراد كما تبيّنها الفاتورة (${fmtMoney(v.afterImport.amount, v.afterImport.currency, "ar")})`, `, без пошлины и доставки после ввоза, указанных в инвойсе отдельно (${fmtMoney(v.afterImport.amount, v.afterImport.currency, "ru")})`) : v.dutyInPrice ? tx(", the DDP price with the import duties and taxes and delivery after import in it: declare it without them where the invoice shows them apart", "، سعر DDP شاملاً الرسوم الكويتية والتوصيل بعد الاستيراد: يُصرَّح بها دونهما متى فصلتهما الفاتورة", ", цена DDP с ввозными таможенными платежами и доставкой после ввоза: декларируйте ее без них, если инвойс указывает их отдельно") : ""}` : "—" },
      { k: tx("Duty, Sila's estimate", "الرسوم، تقدير صلة", "Пошлина, оценка Sila"), v: dutySaid(st, s, { L, tx, lang }) ?? "—", from: pref ? coo : undefined },
      // the import VAT on the customs value with the duty, and the customs fee by the value (payments.ts)
      ...(HOME.country === "RU" ? [
        { k: tx("Import VAT, Sila's estimate", "Import VAT, Sila's estimate", "НДС при ввозе, оценка Sila"), v: v.invoice && v.rated && sheetDuty(st, s).rated ? `${fmtFils(importVat(v.kwd, sheetDuty(st, s).kwd), lang)} (22 %)` : "—" },
        { k: tx("Customs fee", "Customs fee", "Таможенный сбор"), v: v.invoice && v.rated ? fmtFils(customsFee(v.kwd), lang) : "—" },
      ] : []),
    ],
    [
      ...papers.map((d) => ({ k: L(docNamed(s, d, "short")), v: d.number ? `${d.number}${d.date ? ` · ${fmtDate(d.date, lang)}` : ""}` : "—", from: d, id: !!d.number })),
      // a body's duty exemption, which it sent to the customs system (goods returned: their export declaration): the
      // declaration claims it under its reference
      ...(s.dutyExempt ? [{ k: L(DUTY_BASIS[s.dutyExempt.basis].row), v: [s.dutyExempt.ref, fmtDate(s.dutyExempt.on, lang), ...(s.dutyExempt.cert ? [inLang(tx, msg("filing.sheetRows.3", { cert: { code: `${s.dutyExempt.cert}` } }))] : []),
        ...(s.dutyExempt.added !== undefined ? [tx(`value added ${fmtMoney(s.dutyExempt.added, invoiceCurrency(st, s), "en")}`, `القيمة المضافة ${fmtMoney(s.dutyExempt.added, invoiceCurrency(st, s), "en")}`, `добавленная стоимость ${fmtMoney(s.dutyExempt.added, invoiceCurrency(st, s), "ru")}`)] : [])].join(" · "), id: true }] : []),
      // commercial samples of no commercial value within the limit: the declaration claims their exemption, customs decides
      ...(samplesClaim(st, s) ? [{ k: tx("Exemption claimed", "الإعفاء المطلوب", "Заявленное освобождение"), v: inLang(tx, msg("filing.sheetRows.4", { uS: { code: `${SAMPLES_LIMIT_SAR.toLocaleString("en-US")}` } })) }] : []),
    ],
  ];
  const groups: SheetGroup[] = ["declaration", "parties", "transport", "goods", "value", "documents"];
  return rows.flatMap((rs, i) => rs.map((r) => ({ ...r, group: groups[i] })));
}

// what an invoice prints for each of the tariff's units of quantity
const COUNTED: Record<string, RegExp> = {
  // (live animals are counted by the head)
  unit: /^(pcs?|pieces?|items?|units?|nos?|ea|each|sets?|pce|c62|h87|heads?|hd)$/,
  litre: /^(l|lt|ltrs?|litres?|liters?)$/,
  "m²": /^(m2|m²|sqm|sq\.? ?m|mtk)$/,
  "m³": /^(m3|m³|cbm|mtq)$/,
  metre: /^(m|mtrs?|metres?|meters?|lm)$/,
  carat: /^(ct|cts|carats?)$/,
  pairs: /^(pairs?|prs?)$/,
  "1,000 kWh": /^mwh$/,
};

/**
 * Each goods line's packages and weights as the declaration states them, with the totals: the packing list's line, else
 * the invoice's own (it stands for the packing list, Customs Instruction 43/2024). Goods in bulk come in no packages: their
 * weight is the weight certificate's line (a draft survey's), else the bill's gross for a single line, else the invoice's
 * quantity where it counts in a weight (TNE, KGM: units.ts kgPer). One reading for the sheet, the filing package, its PDF
 * and the declaration data (manual run M10, 13 November: bulk cement at 0 kg on every line while the sheet's header read
 * 25,012,400 kg from the weight certificate).
 */
/**
 * A number of packages and, where the packing list gives it, their kind: the count as the catalogue says it ("1 package",
 * "طرد واحد"), the kind named after it ("(cartons)"); the number alone where no kind is given. Manual run 29: the kind's
 * plural name after any number read "1 cartons", "1 كراتين".
 */
export const packagesIn = (count: number, kind: string | undefined, lang: Lang): string => {
  const k = kind ? PACKAGE_KINDS[kind] : undefined;
  if (!k) return fmtNum(count, lang);
  return inLangOf(renderBi(msg("filing.packagesOfKind", { count: counted("package", count), kind: { text: { en: k.name.en.toLowerCase(), ar: k.name.ar, ru: k.name.ru?.toLowerCase() } } })), lang);
};

export type Packed = Pick<Line, "packages" | "netKg" | "grossKg" | "kind">;
export function packedLines(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment, lines: Line[]): { lines: Packed[]; total: Omit<Packed, "kind"> } {
  const pl = docOf(st, s, "PL");
  const weight = s.bulk && !pl ? docOf(st, s, "WEIGHT") : undefined;
  const tr = s.bulk && !pl ? TRANSPORT_ITEMS.map((t) => docOf(st, s, t)).find(Boolean) : undefined;
  const out = lines.map((l, i): Packed => {
    const p = pl?.lines?.[i];
    if (p) return { packages: p.packages || l.packages || 0, kind: p.kind, netKg: p.netKg ?? l.netKg ?? 0, grossKg: p.grossKg ?? l.grossKg ?? 0 };
    if (!s.bulk) return { packages: l.packages || 0, netKg: l.netKg || 0, grossKg: l.grossKg || 0 };
    const w = weight?.lines?.[i], one = lines.length === 1;
    const stated = l.qty * (kgPer(l.unit) ?? 0);
    const netKg = l.netKg || w?.netKg || (one ? weight?.netKg : 0) || stated || 0;
    const grossKg = l.grossKg || w?.grossKg || (one ? weight?.grossKg || tr?.grossKg : 0) || netKg;
    return { packages: 0, netKg, grossKg };
  });
  const sum = (k: "packages" | "netKg" | "grossKg") => out.reduce((a, x) => a + (x[k] || 0), 0);
  return { lines: out, total: { packages: pl?.packages ?? sum("packages"), netKg: pl?.netKg ?? sum("netKg"), grossKg: pl?.grossKg ?? sum("grossKg") } };
}

/**
 * What the declaration must state and doesn't yet: each item's 12-digit tariff code, description, origin, quantity,
 * value, packages (goods in bulk come in none) and gross and net weight, and the invoice's and transport document's
 * numbers (GCC Common Customs Law Art. 47: a detailed declaration with everything needed to apply the law, levy the
 * duty and keep the statistics; the GCC declaration's items, research/24 §3). Read from the lines and packing the sheet
 * declares (goodsLines, packedLines), once the documents they come from are in: until then the missing documents hold
 * the declaration instead. Signing waits for it (procedure.ts approveBlockers), and every walk holds every sheet that
 * can be signed to it (manual runs M1 and M10, 12-13 November: sheets ready to sign at 0 kg, with no packages).
 */
export type DeclarationGap = { field: "hs" | "desc" | "origin" | "qty" | "value" | "packages" | "grossKg" | "netKg" | "invoiceNo" | "transportNo"; line?: number };
const GAP_WORDS: Record<DeclarationGap["field"], Bi> = {
  hs: { en: "12-digit tariff code", ar: "رمز التعريفة من 12 رقماً", ru: "12-значный тарифный код" }, desc: { en: "description", ar: "الوصف", ru: "описание" }, origin: { en: "origin", ar: "بلد المنشأ", ru: "происхождение" },
  qty: { en: "quantity", ar: "الكمية", ru: "количество" }, value: { en: "value", ar: "القيمة", ru: "стоимость" }, packages: { en: "number of packages", ar: "عدد الطرود", ru: "количество мест" },
  grossKg: { en: "gross weight", ar: "الوزن القائم", ru: "вес брутто" }, netKg: { en: "net weight", ar: "الوزن الصافي", ru: "вес нетто" },
  invoiceNo: { en: "the invoice number", ar: "رقم الفاتورة", ru: "номер инвойса" }, transportNo: { en: "the transport document's number", ar: "رقم مستند النقل", ru: "номер транспортного документа" },
};
export function declarationGaps(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment): DeclarationGap[] {
  const inv = docOf(st, s, "INV");
  if (!inv) return [];
  const lines = goodsLines(st, s), packed = packedLines(st, s, lines);
  // (a document still owed that would state it: the missing document holds the declaration, not its figures)
  const owed = (t: DocType) => s.checklist.some((i) => i.type === t && !fromQuestion(i) && !isAsk(i) && !docIn(i));
  const weighed = !owed("PL") && !(s.bulk && owed("WEIGHT"));
  const out: DeclarationGap[] = [];
  lines.forEach((l, i) => {
    const line = i + 1, p = packed.lines[i];
    if (!isTariffCode(l.hs ?? "")) out.push({ field: "hs", line });
    if (!(l.desc?.en ?? l.desc?.ar ?? "").trim()) out.push({ field: "desc", line });
    if (!l.origin) out.push({ field: "origin", line });
    if (!(l.qty > 0)) out.push({ field: "qty", line });
    if (!(l.value > 0)) out.push({ field: "value", line });
    if (!weighed || !p) return;
    if (!s.bulk && !((p.packages ?? 0) > 0)) out.push({ field: "packages", line });
    if (!((p.grossKg ?? 0) > 0)) out.push({ field: "grossKg", line });
    if (!((p.netKg ?? 0) > 0)) out.push({ field: "netKg", line });
  });
  if (!inv.number?.trim()) out.push({ field: "invoiceNo" });
  const tr = TRANSPORT_ITEMS.map((t) => docOf(st, s, t)).find(Boolean);
  if (tr && !tr.number?.trim()) out.push({ field: "transportNo" });
  return out;
}
/**
 * The gaps as one phrase: fields the same items lack said together ("item 1's gross and net weight"), a field every item
 * lacks said once ("every item's net weight"), the file's own fields by name ("the invoice number").
 */
export function gapsSaid(gaps: DeclarationGap[], items: number): Bi {
  const linesOf = (f: DeclarationGap["field"]) => gaps.filter((g) => g.field === f && g.line).map((g) => g.line!);
  const groups = new Map<string, { at: number[]; fields: DeclarationGap["field"][] }>();
  for (const f of new Set(gaps.map((g) => g.field))) {
    const at = linesOf(f), key = at.length ? at.join(",") : `-${f}`;
    groups.set(key, { at, fields: [...(groups.get(key)?.fields ?? []), f] });
  }
  const said = [...groups.values()].map(({ at, fields }): Bi => {
    const both = fields.includes("grossKg") && fields.includes("netKg");
    const words = listBi(fields.filter((f) => !(both && f === "netKg")).map((f) => (both && f === "grossKg" ? { en: "gross and net weight", ar: "الوزن القائم والصافي", ru: "вес брутто и нетто" } : GAP_WORDS[f])));
    if (!at.length) return words;
    if (at.length === items && items > 1) return { en: `every item's ${words.en}`, ar: `${words.ar} لكل البنود`, ru: `${ruOf(words)} по всем позициям` };
    const nums = listBi(at.map((n) => ({ en: String(n), ar: String(n) })));
    return at.length > 1 ? { en: `the ${words.en} of items ${nums.en}`, ar: `${words.ar} للبنود ${nums.ar}`, ru: `${ruOf(words)} по позициям ${ruOf(nums)}` } : { en: `item ${at[0]}'s ${words.en}`, ar: `${words.ar} للبند ${at[0]}`, ru: `${ruOf(words)} по позиции ${at[0]}` };
  });
  // (", and" between the groups once one of them is itself a list, so the reader sees where each ends)
  if (said.length > 1 && said.some((x) => / and /.test(x.en))) return { en: `${listBi(said.slice(0, -1), { and: false }).en}, and ${said[said.length - 1].en}`, ar: listBi(said).ar };
  return listBi(said);
}

/**
 * A line's quantity in its tariff code's unit (the declaration's supplementary quantity): the net weight for a code
 * counted in kilograms, the packages for one counted in packages, otherwise the invoiced quantity when the invoice
 * counts it in that unit. None when the code isn't in the tariff or the invoice counts the goods another way.
 */
export function tariffQty(l: Line, packed?: Packed): { qty: number; unit: Bi } | undefined {
  const t = lineOf(l.hs);
  if (!t) return;
  const unit = t.unit;
  const key = unit.en, u = (l.unit ?? "").trim().toLowerCase().replace(/\.$/, "");
  const net = packed?.netKg || l.netKg;
  if (key === "kg") {
    const qty = net || l.qty * (kgPer(l.unit) ?? 0);
    return qty ? { qty, unit } : undefined;
  }
  if (key === "packages") { const qty = packed?.packages || l.packages; return qty ? { qty, unit } : undefined; }
  if (key === "1,000 pieces") return COUNTED.unit.test(u) && l.qty ? { qty: l.qty / 1000, unit } : undefined;
  return COUNTED[key]?.test(u) && l.qty ? { qty: l.qty, unit } : undefined;
}

/** A tariff unit as a count says it: "700 units", "1 pair", "2.5 thousand pieces"; the unit itself stays the tariff's
 * name, the code the declaration data carries (run I, 10 November: "700 unit" on the broker's sheet). */
const UNIT_COUNT: Record<string, [string, string, string]> = {
  unit: ["unit", "units", "وحدة"], litre: ["litre", "litres", "لتر"], metre: ["metre", "metres", "متر"], carat: ["carat", "carats", "قيراط"],
  pairs: ["pair", "pairs", "زوج"], packages: ["package", "packages", "طرد"], kg: ["kg", "kg", "كغ"], "m³": ["m³", "m³", "م³"], "m²": ["m²", "m²", "م²"],
  "1,000 kWh": ["thousand kWh", "thousand kWh", "ألف كيلوواط ساعة"], "1,000 pieces": ["thousand pieces", "thousand pieces", "ألف قطعة"],
};
// (the ЕТТ's own unit in Russian, "кг", "шт", "л": a unit's abbreviation reads the same for any count)
export const tariffUnitWord = (qty: number, unit: Bi): Bi => { const w = UNIT_COUNT[unit.en]; return w ? { en: qty === 1 ? w[0] : w[1], ar: w[2], ...(unit.ru ? { ru: unit.ru } : {}) } : unit; };

/** The cross-checks the filing package reports: those that read only documents customs uses (not the credit's terms). */
export const filingChecks = (st: State, s: Shipment) => s.checks.filter((c) => !BANK_CHECKS.includes(c.key) && !SALE_CHECKS.includes(c.key) && c.docs.every((id) => govNeeds(st, s, CUSTOMS, id)));
/**
 * What the package's report leaves out, said under it (the owner, 31 October): a check not passed on a document the
 * package doesn't carry (a certificate of origin the invoice stands for, returned as used on another file), with the
 * documents it read. A passed one left out misleads no one.
 */
export function filingLeftOut(st: State, s: Shipment): { label: Bi; state: Shipment["checks"][number]["state"]; docs: Bi }[] {
  const shown = new Set(filingChecks(st, s).map((c) => c.key));
  return govChecks(s).filter((c) => c.state !== "pass" && !shown.has(c.key)).map((c) => {
    const out = [...new Set(c.docs.filter((id) => !govNeeds(st, s, CUSTOMS, id)).map((id) => st.docs[id]?.type).filter((t): t is NonNullable<typeof t> => !!t))].map((t) => docOn(s, t));
    return { label: c.label, state: c.state, docs: { en: listIn(out.map((x, i) => (i ? x.en.charAt(0).toLowerCase() + x.en.slice(1) : x.en)), "en", { and: false }), ar: listIn(out.map((x) => x.ar), "ar", { and: false }) } };
  });
}
/** Checks that are the parties' and their banks' business, not customs': Sila's comparison with the credit. */
export const BANK_CHECKS = ["credit", "transfer"];

/** The checks a customs post or an agency sees on a file. */
export const govChecks = (s: Shipment) => s.checks.filter((c) => !BANK_CHECKS.includes(c.key) && !SALE_CHECKS.includes(c.key));

/**
 * The signed documents attached to the declaration, in checklist order: the ones customs uses (gov.ts), never the
 * credit, the bank's papers or the agent's charges; a certificate sent again in answer to a question in place of the one
 * it replaces.
 */
/** Each document the broker may attach on its own in the customs system, with its file to save; a record Sila made
 * with no file of its own (the broker's appointment) has none: the filing package prints it (M35). */
export const attachOnItsOwn = (st: State, s: Shipment) => filingDocs(st, s).map((doc) => ({ doc, save: doc.file?.sha256 ? doc.file : undefined }));

export function filingDocs(st: State, s: Shipment): Doc[] {
  const seen = new Set<string>();
  const out: Doc[] = [];
  for (const i of s.checklist) {
    const d = rowDoc(st, i);
    if (!d || seen.has(d.id) || d.type === "DECL" || d.type === "CHECKREP" || !govNeeds(st, s, CUSTOMS, d.id)) continue;
    const newest = !fromQuestion(i) ? docOf(st, s, d.type) : undefined;
    if (newest && newest.id !== d.id && s.checklist.some((x) => fromQuestion(x) && rowDocId(x) === newest.id)) continue;
    seen.add(d.id);
    out.push(d);
  }
  // and what the declared value rests on beyond the checklist: the freight invoice, the insurance certificate (value.ts)
  for (const d of valueRestsOn(st, s)) if (!seen.has(d.id) && govNeeds(st, s, CUSTOMS, d.id)) { seen.add(d.id); out.push(d); }
  return out;
}
