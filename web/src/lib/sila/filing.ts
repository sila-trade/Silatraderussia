import { counted, fragment, msg, renderBi, inLang } from "./msg";
import { fmtDate, fmtHome, fmtMoney, fmtNum, fmtRate, homeDay } from "../format";
import { freightBeyondWords } from "./goods-words";
import { HOME } from "./home";
import { withVersion } from "./doc-words";
import { inLangOf, listBi, lowerFirstRu, unitIn, type Bi, type Lang, listIn, ruOf } from "../i18n";
import { DUTY_BASIS, inSentence } from "./exemptions";
import { COUNTRY, DOC_GROUPS, docAs, docNamed, docOn, MODE, MODE_CLASS, orgPlace, overland, PACKAGE_KINDS, paymentOf, POSTS, statedTermsWords, termsOf, TRANSPORT_ITEMS } from "./catalog";
import { VESSEL_VOYAGE } from "./mode-words";
import { addedDocOf, agentRoleOf, arrivalVessel, containersOnly, customsQuestions, declarationOf, declaredOn, docOf, originDocs, goodsBySupplier, goodsLines, withinUnion, hash, inParts, invoiceCurrency, isAsk, originClaim, PARTED, partDocs, partStart, shippedInvoice, suppliersOf } from "./engine";
import { consignmentDeclaration, officeName, registeredDay, registeringPostOf, reviewedAs, statedBoxes } from "./declared";
import { valueInDt } from "./dts";
import { CUSTOMS, govNeeds, govUses } from "./gov";
import { currentDocs, mandateInForce, SALE_CHECKS } from "./view";
import { COUNTS, kgPer, OKEI, unitKey } from "./units";
import { currencyCoded, VALUATION_METHODS } from "./classifiers";
import type { Doc, DocType, Line, Mode, Org, Shipment, State } from "./types";
import { customsFee, exciseLine, exciseOn, importVat, recyclingFeeBy, vatRateOn } from "./payments";
import { INSTRUMENT } from "./law";
import { onAppendix1 } from "./regulation/lists";
import { atRatesOf, dutyEstimate, FX_CBR, hasRate, lineName, lineOf, rateDayOf, ratesAsOf, tariffAsOf, toRub, type Who, isTariffCode } from "./tariff";
import { statedNetKg } from "./valuation";
import { customsValue, itemValues, type ValuePart, valuationMethod, valueRestsOn, valueUplift } from "./value";
import { draftBill, isSilaBill } from "./bills";
import { powerOfAttorney } from "./roles";
import { componentFeature, componentFiles, earlierComponentDecls, partsDecision, trucksOf } from "./road";
import { docIn, fromQuestion, questionOpen, rowDoc, rowChecked, rowDocId, versionsOf } from "./rows";

/** One value of the declaration, with the checked document it comes from. `id` marks real identifiers (set in mono). */
export type SheetRow = { k: string; v: string; from?: Doc; id?: boolean; group: SheetGroup };
/** The document a row's value comes from, as the sheet names it beside the value: none when the row is that document's
 * own (a certificate's number), whose heading already names it (D471, run L10 on Test). */
export const sheetSource = (s: Pick<Shipment, "checklist">, r: Pick<SheetRow, "k" | "from">, L: (x: Bi) => string): string | undefined => {
  if (!r.from) return undefined;
  // (several suppliers' documents read together: all of them, never the first one's version)
  const many = (r.from.parts ?? 1) > 1 ? SOURCES[r.from.type] : undefined;
  const name = many ?? docOn(s as Shipment, r.from.type, "short");
  // (its version as each language says it: "Invoice v2", "Инвойс (версия 2)", M76)
  return L(name).toLowerCase() === r.k.toLowerCase() ? undefined : L(many ? name : withVersion(name, r.from.version));
};
const SOURCES: Partial<Record<DocType, Bi>> = { INV: { en: "Invoices", ru: "Инвойсы" }, PL: { en: "Packing lists", ru: "Упаковочные листы" } };

/** The declaration's parts, as the customs declaration groups them. */
export type SheetGroup = "declaration" | "parties" | "transport" | "goods" | "value" | "documents";
export const SHEET_GROUPS: Record<SheetGroup, Bi> = {
  declaration: { en: "Declaration", ru: "Декларация" },
  parties: { en: "Parties", ru: "Стороны" },
  transport: { en: "Transport", ru: "Транспорт" },
  goods: { en: "Goods and packages", ru: "Товары и места" },
  value: { en: "Value and duty", ru: "Стоимость и пошлина" },
  documents: { en: "Documents presented (box 44)", ru: "Представленные документы (гр. 44)" },
};

type Words = { L: (b: Bi) => string; tx: (en: string, ru?: string) => string; lang: Lang };

/** The check report's number: the file and the last step of its history, so any later change gives a new number. */
export const reportIdOf = (s: Shipment) =>
  `SCR-${s.id.slice(3)}-${hash(s.id + (s.events[s.events.length - 1]?.hash ?? "")).slice(-6).toUpperCase()}`;

/**
 * Customs' pre-arrival review as a record, not a bare mark (PP-01): its number, what it covered as it stood (the
 * documents in and checked, by id, and Sila's checks on them) and what it found (customs' own questions still open, its
 * remarks). A record for the parties: customs decides the release in its own system (PP-11).
 */
export const reviewRecord = (st: State, s: Shipment, at: string) => ({
  as: reviewedAs(s),
  no: `REV-${s.id.slice(3)}-${hash(`${s.id}|${at}`).slice(-6).toUpperCase()}`,
  // (the documents in and checked: the ones the line "N of M" counts, none sent back for correction)
  docs: s.checklist.filter(rowChecked).map(rowDocId).filter((id): id is string => !!id), checks: govChecks(s).length,
  remarks: customsQuestions(s).filter((q) => !q.org && questionOpen(q)).length,
});

/** What the importer reads about the duty once the declaration is filed: none to pay where Sila's estimate puts none on the goods. */
export function dutyOnFiling(st: State, s: Shipment): Bi {
  const est = sheetDuty(st, s);
  return est.rated && est.each.length && !est.unknown && est.rub === 0
    // (Sila's estimate, never customs' assessment, which is customs' own and comes after filing: manual run M9 F118)
    ? { en: "Sila's estimate puts no import duty on these goods; import VAT and the customs fee are still due. Customs assesses the payments and draws them from your single personal account at the FCS before release.", ru: "По оценке Sila ввозной пошлины на эти товары нет; НДС при ввозе и таможенный сбор уплачиваются. Платежи исчисляет таможенный орган и списывает с вашего единого лицевого счета в ФТС России до выпуска товаров." }
    // (delivered duty paid: the request still comes to the importer of record, and the supplier bears the duty: Incoterms
    // 2020 DDP A9)
    : termsOf(s.incoterm)?.sellerClears
      ? { en: "Customs payments are drawn from your single personal account at the FCS before release; under DDP the supplier bears them.", ru: "Таможенные платежи списываются с вашего единого лицевого счета в ФТС России до выпуска товаров; при DDP их несет поставщик." }
      : { en: "Customs payments are drawn from your single personal account at the FCS before release: fund it in advance.", ru: "Таможенные платежи списываются с вашего единого лицевого счета в ФТС России до выпуска товаров; пополните его заранее." };
}

/**
 * Who made or sold each line's goods, for an anti-dumping duty in force on them: the producer its supplier's certificate
 * of origin names, then that supplier (regulation/antidumping.ts); and today. Each line by its own supplier and that
 * supplier's certificate: the one for its invoice, or one it sent itself (manual run M8 F83: the first supplier and one
 * certificate stood for every line, whichever supplier sold it). A certificate a party asked for apart (engine.ts isAsk)
 * is between the two and stands for none of the file's.
 */
export function makers(st: State, s: Shipment): (l: Pick<Line, "part">, at?: number) => Who {
  const day = declaredOn(s), name = (o?: string) => (o ? st.orgs[o]?.name.en : undefined);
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
/**
 * Whether a goods line may claim the rate its origin's preference or agreement gives (L6-04): once the document of origin
 * bears it out (the claim passes or warns); not while the document is missing (`pending`) or fails. A line the claim
 * doesn't read (another origin's) keeps the rate its estimate has. One fact for the duty, the VAT and boxes 36 and 47.
 */
export function claimableRate(st: State, s: Shipment): (l: Pick<Line, "hs" | "origin">) => boolean {
  // (declared without the preference: every line at the full rate, RA-163)
  if (s.withoutPreference) return () => false;
  const c = originClaim(st, s);
  if (!c || c.state === "pass" || c.state === "warn") return () => true;
  return (l) => !c.lines.some((x) => x.hs === l.hs && x.origin === l.origin);
}

/** Sila's duty estimate for the file's invoice lines, on the customs value (the same figure on the sheet, its items and the PDF). */
export const sheetDuty = (st: State, s: Shipment) => atRatesOf(registeredDay(s), () => sheetDutyAt(st, s));
function sheetDutyAt(st: State, s: Shipment) {
  const inv = docOf(st, s, "INV");
  // (goods returned after repair abroad: the duty falls only on the value the repair added, a share of the invoice's)
  const ex = s.dutyExempt, total = inv?.total ?? (inv?.lines ?? []).reduce((a, l) => a + (l.value ?? 0), 0);
  const share = ex?.basis === "repaired" && ex.added !== undefined && total > 0 ? Math.min(1, ex.added / total) : 1;
  // (every basis but the process equipment's exempts the duty on its codes: that one exempts the VAT only, НК РФ ст. 150
  // п. 7, sheetVat)
  const free = ex && ex.basis !== "repaired" && ex.basis !== "industry" ? ex.codes : [];
  // (each line's net weight as the packing list states it, as the items table shows it: a duty per kilogram is worked out
  // on it; the invoice's lines carry none, and the desks' 10 % plus 0,06 euro a kilogram read as duty-free, by-hand
  // review of the road shipment, 30 November)
  const lines = inv?.lines?.length ? goodsLines(st, s) : [], packed = packedLines(st, s, lines).lines;
  const weighed = lines.map((l, i) => (l.netKg || !packed[i]?.netKg ? l : { ...l, netKg: packed[i].netKg }));
  // (each item on its own customs value, the carriage shared by gross weight: none while an item's gross weight is
  // missing, and the estimate waits for it, DT-02)
  const values = lineValues(st, s), cur = inv?.currency?.trim().toUpperCase() || s.currency;
  // goods of the Union from another member state pay no duty (Договор о ЕАЭС ст. 28 п. 3); their VAT is on the price paid
  // to the supplier, no carriage added (приложение № 18, п. 14): each line duty-free on its price
  if (withinUnion(s)) { const u = dutyEstimate(weighed, { currency: cur }, 1, [""]); return { ...u, claim: u, unweighed: false, union: true as const }; }
  const uplift = values ?? valueUplift(customsValue(st, s)), who = makers(st, s);
  const est = dutyEstimate(weighed, { currency: cur }, uplift, free, who, share);
  // (what the lines may claim: the rate of the agreement or the preference only where the document of origin bears it
  // out; else the ЕТТ's, the estimate again without it, L6-04)
  const may = claimableRate(st, s), unclaimed = est.each.some((x, i) => (x.fta || x.pref) && !may(weighed[i]));
  const claim = unclaimed ? dutyEstimate(weighed, { currency: cur }, uplift, free, who, share, (i) => may(weighed[i])) : est;
  return values || !lines.length ? { ...est, claim, unweighed: false } : { ...est, claim, rated: false, unweighed: true };
}

/**
 * Each goods line's customs value in roubles, as the declaration declares it (value.ts itemValues: the carriage by the
 * line's gross weight as filing.ts packedLines reads it, the insurance by its price); none while a line's gross weight is
 * missing and there is carriage to share.
 */
export const lineValues = (st: State, s: Shipment) => atRatesOf(registeredDay(s), () => lineValuesAt(st, s));
function lineValuesAt(st: State, s: Shipment): number[] | undefined {
  const inv = docOf(st, s, "INV"), lines = inv?.lines?.length ? goodsLines(st, s) : [], packed = packedLines(st, s, lines).lines;
  const cur = inv?.currency?.trim().toUpperCase() || s.currency;
  return itemValues(customsValue(st, s), lines.map((l, i) => ({ rub: toRub(l.value, l.currency ?? cur), grossKg: packed[i]?.grossKg })));
}

/** The bases under which the lines they cover pay no import VAT: process equipment (НК РФ ст. 150 п. 7), humanitarian and
 * charitable aid (ст. 150 п. 1), goods re-imported (ТК ЕАЭС гл. 31: without duties and taxes). */
const VAT_FREE: readonly string[] = ["industry", "charity", "returned"];
/**
 * Sila's estimate of the import VAT (НК РФ ст. 160 п. 1, ст. 164): each line's customs value with its duty at the line's
 * rate (payments.ts vatRateOn: 22 %, or 10 % on the Government's lists), none on a line the file's exemption frees of
 * VAT; with the rates it used. Undefined until the duty is estimated.
 */
export function sheetVatOf(st: State, s: Shipment): { rub: number; rates: number[]; each: number[]; rateEach: number[] } | undefined {
  const est = sheetDuty(st, s);
  if (!est.rated) return undefined;
  // (the duty the line may claim: its agreement's rate only where the document of origin bears it out, L6-04)
  const claimed = est.claim.each, ex = s.dutyExempt, lines = docOf(st, s, "INV")?.lines?.length ? goodsLines(st, s) : [];
  const free = (i: number) => !!ex && VAT_FREE.includes(ex.basis) && ex.codes.some((c) => !!lines[i]?.hs && lines[i].hs.startsWith(c));
  // (medicines and medical devices: registered, as the registration certificate the file asks shows)
  const registered = s.checklist.some((i) => i.type === "REGCERT");
  const rates = new Set<number>();
  // (the excise Sila estimates on a line is in its base, НК РФ ст. 160 п. 1: DT-11)
  // (only when every line's is: a VAT said "without the excise" holds none of it)
  const xs = lines.length ? sheetExcise(st, s) : undefined, excise = xs?.whole ? xs.each : [];
  const exciseOf = (i: number) => { const x = excise[i]; return x && "rub" in x ? x.rub : 0; };
  // (each line's own, for the items' box 47: item-boxes.ts)
  const rateEach = claimed.map((_, i) => (free(i) ? 0 : vatRateOn(lines[i]?.hs, registered)));
  const each = claimed.map((x, i) => { if (free(i)) return 0; rates.add(rateEach[i]); return importVat(x.valueRub, x.rub, rateEach[i], exciseOf(i)); });
  const rub = each.reduce((a, x) => a + x, 0);
  return { rub: Math.round(rub * 100) / 100, rates: [...rates].sort((p, q) => p - q), each, rateEach };
}
export const sheetVat = (st: State, s: Shipment) => sheetVatOf(st, s)?.rub;
/**
 * Sila's estimate of the excise at import (НК РФ ст. 193 п. 1; payments.ts exciseLine): each goods line's, at the rates
 * of the year the declaration is registered (declared.ts ratesDay). `need`: the first line that still has to say something for
 * it (which kind the goods are, their strength, the engine's power, the quantity), the one question the importer answers
 * on the invoice line; `whole` when every line excise may be due on is estimated. DT-11.
 */
export function sheetExcise(st: State, s: Shipment) {
  const lines = goodsLines(st, s), stated = statedBoxes(s).litres, each = lines.map((l, i) => exciseLine(l, declaredOn(s), stated[String(i + 1)]));
  const at = each.findIndex((x) => !!x && "need" in x), x = each[at];
  return {
    each, rub: Math.round(each.reduce((a, x) => a + (x && "rub" in x ? x.rub : 0), 0) * 100) / 100,
    need: x && "need" in x ? { line: at + 1, need: x.need } : undefined,
    whole: lines.some((l) => !!exciseOn([l.hs])) && lines.every((l, i) => !exciseOn([l.hs]) || "rub" in (each[i] ?? {})),
  };
}

/**
 * Sila's duty estimate in words, as the sheet, the filing step and the package say it: under the tariff preference only as
 * far as the document of origin bears it out (as the file and customs see it), the duty otherwise; none when unrated.
 */

/**
 * The duty as the sheet says it where the file pays on terms of its own (an exemption), for every screen that shows an
 * estimate: one figure and one reason everywhere.
 */
export const ownDuty = (st: State, s: Shipment, w: Words): string | undefined => (s.dutyExempt ? dutySaid(st, s, w) : undefined);

export function dutySaid(st: State, s: Shipment, { tx, lang }: Words): string | undefined {
  const est = sheetDuty(st, s);
  if (!est.each.length) return undefined;
  // goods of the Union: no duty, and the import VAT to the tax authority, not customs (QA CW-06, RC-05)
  if ("union" in est) { const vat = sheetVatOf(st, s); return inLang(tx, vat ? msg("filing.unionVat", { vat: { code: fmtHome(vat.rub, lang) } }) : msg("filing.union")); }
  // (the freight is shared by gross weight: an item without one has no customs value of its own yet, DT-02)
  if (est.unweighed) {
    const items = declItems(st, s), gaps = items.flatMap((p, i): DeclarationGap[] => ((p.grossKg ?? 0) > 0 ? [] : [{ field: "grossKg", line: i + 1 }]));
    return inLang(tx, msg("filing.dutyUnweighed", { gaps: { text: gapsSaid(gaps, items.length) } }));
  }
  // a body's duty exemption for the shipment: none on the lines it covers (customs applies it on the declaration); goods
  // returned after repair, the duty on the value the repair added
  // (the process equipment's exemption is from VAT, not duty: the duty is said as for any file, sheetVat)
  const ex = s.dutyExempt?.basis === "industry" ? undefined : s.dutyExempt, named = ex ? DUTY_BASIS[ex.basis].name : undefined;
  if (ex?.basis === "repaired") return est.rated ? tx(`${fmtHome(est.rub, "en")}, on the value the repair added (${inSentence(named!.en)} ${ex.ref})`, `${fmtHome(est.rub, "ru")} — на стоимость, добавленную ремонтом (${lowerFirstRu(ruOf(named!))} ${ex.ref})`)
    : inLang(tx, msg("filing.dutySaid.2", { named: { text: named!, noun: true }, ref: { code: `${ex.ref}` } }));
  if (ex && named && est.each.some((x) => x.exempt)) {
    if (est.each.every((x) => x.exempt || x.free)) return inLang(tx, msg("filing.dutySaid.3", { named: { text: named, noun: true }, ref: { code: `${ex.ref}` } }));
    if (!est.rated) return undefined;
    return tx(`${fmtHome(est.rub, "en")}, the lines exempt under ${inSentence(named.en)} ${ex.ref} left out`, `${fmtHome(est.rub, "ru")} — без строк, освобожденных по основанию «${ruOf(named)}» ${ex.ref}`);
  }
  // 0% on every line in the tariff (and no preference behind it): nothing to convert
  if (est.each.every((x) => x.tariff && !x.pref && !x.fta && !x.specific && x.rate === 0)) return tx("None, as the goods are duty-free", "Нет, так как товары беспошлинные");
  // (a line whose specific duty can't be worked out isn't duty-free: what is estimated is the least the file owes)
  // (a line the tariff doesn't hold, or doesn't yet while the full tariff loads, adds nothing it can say: with no other
  // figure, none, never "0,00 ₽" for milled rice at 10 %; manual run 04)
  if (!est.each.some((x) => x.pref || x.fta)) return !est.rated || (est.unknown && !(est.rub > 0)) ? undefined
    : est.open || est.unknown ? inLang(tx, msg("filing.dutyAtLeast", { duty: { code: fmtHome(est.rub, lang) } }))
    : est.rub === 0 ? tx("None, as the goods are duty-free", "Нет, так как товары беспошлинные") : fmtHome(est.rub, lang);
  // goods under the EAEU's tariff preference, or a free trade agreement's rates: the duty with it as far as the document of
  // origin bears it out (none on a least developed country's goods, or at an agreement's rate of nothing, whatever the
  // invoice's currency: no rate needed to say so), without it otherwise
  const coo = docOf(st, s, "COO"), claim = originClaim(st, s), met = !claim || claim.state === "pass" || claim.state === "warn";
  const free = est.each.every((x) => x.free);
  if (!est.rated && !(met && free)) return undefined;
  // (two suppliers' documents read together carry both numbers: "under certificates A and B", never "certificate A, B";
  // audit of 15 November)
  // (and every document of origin the preference rests on: the agreement's certificate and the declaration of origin
  // that goods on Decree No. 2240's list carry together, both named; audit Obs-18i)
  const nums = [...new Set([coo, ...originDocs(st, s)].flatMap((d) => (d?.number ?? "").split(/\s*,\s*/)).filter(Boolean))];
  if (met) return free ? renderBi(msg("filing.prefNone", { n: { n: nums.length }, nums: { list: nums.map((code) => ({ code })) } }))[lang]
    : inLang(tx, msg("filing.prefWith", { duty: { code: fmtHome(est.rub, lang) } }));
  const without = { code: fmtHome(est.rub + claim!.stake, lang) };
  return claim!.state === "fail" ? inLang(tx, msg("filing.prefUnmet", { without }))
    : inLang(tx, msg("filing.prefPending", { with: free ? { text: { en: "None", ru: "Нет" } } : { text: { en: fmtHome(est.rub, lang), ru: fmtHome(est.rub, lang) } }, without }));
}

/** What box 44 never lists: the delivery order and the pre-clearance (their own rows), Sila's own papers and the
 * broker's appointment on Sila (not the contract with the declarant: RL-07), the credit and the bill of exchange. */
const NOT_IN_BOX44: DocType[] = ["DO", "PRE", "LC", "MANDATE", "DECL", "CHECKREP", "BOE"];
/**
 * Each kind of document's code in the classifier of the kinds of documents and data used in declaring (Решение КТС № 378,
 * прил. 8), as Sila's law library holds it: the first text (web/public/law/cu-378-2010.json) and the acts that amend it
 * which the library reads (web/public/law/amendments: Решения Коллегии ЕЭК № 22/2013, № 54/2016, № 5/2018, № 90/2021).
 * The packing list is 04131 (№ 5/2018), the insurance policy 04113 (№ 22/2013), the proforma invoice 04025 (№ 22/2013),
 * the conformity documents 01401 and 01402 (№ 90/2021, which struck 01191 out); the veterinary certificate 01201, the
 * import permit 01202, the certificate of state registration 01206 and the phytosanitary certificate 01207 stand in the
 * first text; Решение Коллегии № 27/2014 struck «для Республики Казахстан и Российской Федерации» off 01201 and 01207, and
 * 01202 and 01206 keep their «(для Республики Казахстан)» in the text the library holds (a later act may have struck it:
 * needs source). A vehicle's type approval is 01405 and the safety certificate of its design 01407, as its sender says which
 * (TYPE_FORMS). A kind the library gives no code, or a type approval whose sender didn't say which, has none: box 44 says
 * so, never a guess. Every code here is in the library's classifier: one test of the fact
 * (declaration-complete.test.ts) reads each in it.
 */
export const DOC_KIND_CODE: Partial<Record<DocType, string>> = {
  INV: "04021", PROFORMA: "04025", PL: "04131", CONTRACT: "03011", BL: "02011", EBL: "02011", HBL: "02011", FBL: "02011", SWB: "02012", CIM: "02013",
  CMR: "02015", AWB: "02017", HAWB: "02017", TIR: "02024", ATA: "02025", FREIGHT: "04031", INSCERT: "04113", INSPOL: "04113", REMIT: "04023",
  ENTRYDECL: "09013", CITES: "01031", COC: "01401", DOCONF: "01402", VET: "01201", IMPPERMIT: "01202", SGR: "01206", PHYTO: "01207",
  // (goods in parts: the classification decision and the notification of planned supplies, Решение КТС № 257, п. 41.8
  // пп. 10; the classifier's section 5, as amended by Решение Коллегии ЕЭК от 19.01.2018 № 5)
  CLASSDEC: "05012", PLANNOTICE: "05031",
};
/** A certificate of origin's code by its form (the same classifier, section 6): form A, a declaration of origin, the CIS
 * form СТ-1 and Vietnam's EAV (06018, № 54/2016); any other certificate as "other documents confirming origin". */
const cooCode = (s: Shipment, d: Doc): string => {
  if (d.form === "a") return "06013";
  if (d.form === "declaration") return "06016";
  const name = ruOf(docAs(s, d));
  return d.form === "agreement" ? (/СТ-1/.test(name) ? "06011" : /EAV/.test(name) ? "06018" : "06999") : "06999";
};
/** A document's code in box 44 (the classifier as Sila's library holds it); none where it holds none. A classification
 * decision's later version is customs' decision amending it, 05014. */
export const box44Code = (s: Shipment, d: Doc): string | undefined =>
  d.type === "COO" ? cooCode(s, d) : d.type === "CLASSDEC" && d.version > 1 ? "05014"
    : d.type === "TYPE" ? (d.form === "otts" ? "01405" : d.form === "sbkts" ? "01407" : undefined) : DOC_KIND_CODE[d.type];
/** The documents box 44 lists for one on the file: a classification decision amended by customs is listed first as it was
 * decided and then by the decision amending it (Решение КТС № 257, п. 41.8 пп. 10); any other document is itself. */
const box44Docs = (st: State, d: Doc): Doc[] => {
  const first = d.type === "CLASSDEC" ? versionsOf(st, d).at(-1)! : d;
  return first === d ? [d] : [first, d];
};

/**
 * Box 44 of the declaration (Решение КТС № 257, графа 44): each document the declaration is made from on a line of its
 * own, by its code in the classifier, its number, its date and, where it is limited, its term: the commercial and
 * transport documents, the contract, the freight and insurance the value rests on, the certificate of origin, the
 * permits and certificates (an agency's too), the transit declaration. A kind whose code the library doesn't hold is
 * listed all the same, said without it. Each code is followed by the sign of presentation (box44Sign).
 */
/**
 * The sign of presentation after a document's code in box 44 (Решение КТС № 257, графа 44): 1, the document is presented
 * with the declaration, uploaded and accepted on the file. 2 (presented with an earlier declaration, its number after the
 * date) and 3 (to be presented later, with the date of the undertaking) need what the file doesn't record yet (needs
 * source: the earlier declaration's number; the law's leave to present later): none is said.
 */
export const box44Sign = (_doc: Doc): "1" | "2" | "3" => "1";
/** A day as the declaration writes it, ДД.ММ.ГГГГ. */
export const declDay = (x?: string) => (x ? homeDay(x).split("-").reverse().join(".") : "");

export function box44(st: State, s: Shipment, sign: (d: Doc) => string | undefined = box44Sign): { doc: Doc; code?: string; line: Bi }[] {
  const forAgency = currentDocs(st, s).map((id) => st.docs[id]).filter((d): d is Doc => !!d && Object.values(st.orgs).some((o) => o.kind === "agency" && govUses(st, o.id).includes(d.type)));
  return [...new Map([...filingDocs(st, s), ...forAgency].flatMap((d) => box44Docs(st, d)).map((d) => [d.id, d])).values()].filter((d) => !NOT_IN_BOX44.includes(d.type)).map((doc) => {
    const day = declDay;
    const code = box44Code(s, doc), p = { number: { code: doc.number?.trim() || "—" }, date: { key: day(doc.date) || "none" }, on: { code: day(doc.date) }, until: { key: day(doc.validUntil) || "none" }, to: { code: day(doc.validUntil) } };
    const said = code ? renderBi(msg("filing.box44.line", { code: { code: sign?.(doc) ? `${code}/${sign(doc)}` : code }, ...p })) : renderBi(msg("filing.box44.noCode", p));
    // (the contract with its unique number, the bank's: QA WL-11)
    const line = doc.type === "CONTRACT" && doc.unk?.trim() ? renderBi(msg("filing.box44.unk", { line: { text: said }, unk: { code: doc.unk.trim() } })) : said;
    return { doc, code, line };
  });
}
/**
 * The declaration's values, grouped as the customs declaration groups them, each from a checked document: the same
 * rows on the sheet, in the filing package and in its PDF.
 */
/**
 * The checked document the declaration's marks and numbers come from: the packing list, else the invoice. A bulk file's
 * invoice doesn't stand for its packing list (its packages are the weight certificate's), yet the marks it states are
 * the goods' marks; the sheet and the WCO data read them here alike (manual run 7, M117: bagged rice on a charter, the
 * invoice's "KOLOS / RUSSIA / PBE-0412", the sheet's "—", the WCO data's none).
 */
export const marksDoc = (st: State, s: Shipment): Doc | undefined => [docOf(st, s, "PL"), docOf(st, s, "INV")].find((d) => !!d?.marks?.trim());

/**
 * The file's consignments, one declaration each (QA CF-07): goods from one consignor to one consignee under one contract
 * are one consignment, declared in one ДТ (Решение КТС № 257, Инструкция, п. 2), so a file whose transport document
 * carries several suppliers' goods is declared in a ДТ per supplier. The file itself where it has one; else each
 * supplier's view of it: its invoices, packing lists and certificates (its first part numbered as a file's first), its
 * goods, the shared documents (the transport document, the freight invoice), its share of the carriage by gross weight
 * and of the insurance by price, and its own declaration (declared.ts consignmentDeclaration).
 */
export function consignments(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment): Shipment[] {
  if (!s.suppliers?.length) return [s];
  const invs = s.checklist.filter((i) => i.type === "INV" && !fromQuestion(i)).sort((a, b) => (a.part ?? 1) - (b.part ?? 1));
  const whose = (part?: number) => ((part ?? 1) > 1 ? invs.find((i) => i.part === part)?.owner ?? s.exporter : s.exporter);
  const by = goodsBySupplier(st, s), consignors = [...new Set(invs.map((i) => whose(i.part)))];
  // shortcut: an invoice shipped in parts with several suppliers keeps one sheet (goodsBySupplier reads no lines then)
  if (consignors.length < 2 || !by) return [s];
  const views = consignors.map((o): Shipment => {
    const parts = invs.filter((i) => whose(i.part) === o).map((i) => i.part ?? 1), first = parts[0];
    const mine = (part?: number) => parts.includes(part ?? 1), renumber = <T extends { part?: number }>(x: T): T => ((x.part ?? 1) === first ? { ...x, part: undefined } : x);
    const theirs = s.checklist.filter((i) => PARTED.includes(i.type) && !mine(i.part));
    const away = new Set(theirs.map(rowDocId).filter((id): id is string => !!id));
    return { ...s, exporter: o, suppliers: undefined, declaration: consignmentDeclaration(s, o),
      checklist: s.checklist.filter((i) => !theirs.includes(i)).map((i) => (PARTED.includes(i.type) ? renumber(i) : i)),
      docs: s.docs.filter((id) => !away.has(id) && !(consignors.includes(st.docs[id]?.submittedBy ?? "") && st.docs[id]?.submittedBy !== o)),
      lines: by.get(o) ?? [], ...(s.opened ? { opened: s.opened.filter((l) => mine(l.part)).map(renumber) } : {}) };
  });
  // (the carriage by gross weight, the insurance by price: as the items share them, value.ts itemValues)
  const gross = views.map((v) => packedLines(st, v, goodsLines(st, v)).total.grossKg ?? 0), price = views.map((v) => customsValue(st, v).invoice?.rub ?? 0);
  const share = (xs: number[], k: number) => { const all = xs.reduce((a, x) => a + x, 0); return all > 0 ? xs[k] / all : 1 / xs.length; };
  return views.map((v, k) => ({ ...v, consignment: { carriage: share(gross, k), insurance: share(price, k) } }));
}
/** A consignment of the file by its consignor (consignments); the file itself where it has one. */
export const consignmentOf = (st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment, consignor?: string): Shipment | undefined => {
  const cs = consignments(st, s);
  return cs.length < 2 ? s : cs.find((c) => c.exporter === consignor);
};

/**
 * The country the goods were dispatched from (box 15, 15a): where the transport document says they were loaded, by its
 * place's UN/LOCODE, else the file's (Решение КТС № 257, графа 15: from the transport documents the international
 * carriage began under; DT-04).
 */
export function exportCountry(st: State, s: Shipment): string | undefined {
  const tr = TRANSPORT_ITEMS.map((t) => docOf(st, s, t)).find(Boolean);
  const code = tr?.polCode ?? (tr && isSilaBill(s, tr.id) ? draftBill(s)!.polCode : undefined);
  return code?.slice(0, 2).toUpperCase() || s.origin.from || s.origin.country;
}

/**
 * The item's totals the last component's declaration states after «/» (Решение КТС № 257, п. 41.8 пп. 3–6: графы 12, 22,
 * 35, 38): over every component's file of the item with this one, their gross and net weights, the invoice value in each
 * currency and the customs value, each file's at the rates of its own declaration. None but on the last component.
 */
export function componentTotals(st: State, s: Shipment): { files: number; grossKg: number; netKg: number; invoice: { amount: number; currency: string }[]; valueRub: number } | undefined {
  if (componentFeature(s) !== "ЗПК") return undefined;
  const files = [...componentFiles(st, s), s], money = new Map<string, number>();
  let grossKg = 0, netKg = 0, valueRub = 0;
  for (const x of files) {
    const t = packedLines(st, x, goodsLines(st, x)).total;
    grossKg += t.grossKg ?? 0; netKg += t.netKg ?? 0;
    atRatesOf(registeredDay(x), () => {
      const v = customsValue(st, x);
      for (const c of v.invoice?.byCurrency ?? (v.invoice ? [v.invoice] : [])) money.set(c.currency, (money.get(c.currency) ?? 0) + c.amount);
      valueRub += valueInDt(st, x);
    });
  }
  return { files: files.length, grossKg, netKg, invoice: [...money].map(([currency, amount]) => ({ amount, currency })), valueRub: Math.round(valueRub * 100) / 100 };
}

export const sheetRows = (st: State, s: Shipment, broker: Org, words: Words): SheetRow[] => atRatesOf(registeredDay(s), () => sheetRowsAt(st, s, broker, words));
function sheetRowsAt(st: State, s: Shipment, broker: Org, { L, tx, lang }: Words): SheetRow[] {
  const imp = st.orgs[s.importer], exp = st.orgs[s.exporter];
  const sellers = [...new Set([exp?.id, ...partDocs(st, s, "INV").map((d) => d.issuer)].filter((x): x is string => !!x && !!st.orgs[x]))].map((o) => st.orgs[o]);
  const inv = docOf(st, s, "INV"), pl = docOf(st, s, "PL"), coo = docOf(st, s, "COO");
  const tr = TRANSPORT_ITEMS.map((t) => docOf(st, s, t)).find(Boolean);
  // (bulk has no packing list: its weights are the seller's weight certificate's, else the bill's, each as the first of
  // them states it: a draft survey's net with the bill's gross; D246)
  const weighed = !pl && s.bulk ? [docOf(st, s, "WEIGHT"), tr].filter((d) => !!d && (!!d.grossKg || !!d.netKg)) : [];
  const bulkWeight = weighed.length ? { doc: weighed[0]!, grossKg: weighed.find((d) => !!d!.grossKg)?.grossKg, netKg: weighed.find((d) => !!d!.netKg)?.netKg } : undefined;
  // (an invoice that gives the packages and weights stands for the packing list, ТК ЕАЭС ст. 108)
  const packed = pl ?? (!s.bulk && inv && ((inv.packages ?? 0) > 0 || (inv.grossKg ?? 0) > 0) ? inv : undefined);
  const marked = marksDoc(st, s);
  const dO = docOf(st, s, "DO"), pre = docOf(st, s, "PRE") ?? addedDocOf(st, s, "PRE");
  const goodsHs = goodsLines(st, s).map((l) => l.hs), excise = exciseOn(goodsHs), exciseEst = excise ? sheetExcise(st, s) : undefined;
  const n = (x: number) => fmtNum(x, lang);
  const country = (c?: string) => (c ? L(COUNTRY[c] ?? { en: c }) : "—");
  // (a country as the declaration states it, by its name and its code, графы 11, 15 and 15a)
  const coded = (cs: (string | undefined)[]) => [...new Set(cs.filter((c): c is string => !!c))].map((c) => `${country(c)} · ${c}`).join("; ") || "—";
  // (a company by its name and address, Решение КТС № 257, графы 2, 8, 9 and 14; DT-05)
  const party = (o: Org) => `${L(o.name)} · ${L(orgPlace(o))}`;
  const shippers = suppliersOf(s).map((o) => st.orgs[o]).filter((o): o is Org => !!o);
  // (box 2: the shipper the transport document names, by the company it is where the file knows one by that name, else the
  // document's own words; the file's suppliers where the document names none or the file has several, L6-06)
  const shipperName = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").replace(/\b(co|ltd|llc|inc|limited|company|ооо|ао|зао)\b/g, "").replace(/\s+/g, " ").trim();
  const named = shippers.length < 2 ? tr?.shipper?.trim() : undefined;
  const sender = named ? (Object.values(st.orgs).find((o) => [o.name.en, o.name.ru].some((n) => !!n && shipperName(n) === shipperName(named))) ?? undefined) : undefined;
  const from = exportCountry(st, s), filed = s.origin.from ?? s.origin.country;
  // the value customs charges duty on: the invoice, with the freight and insurance its terms leave out (value.ts)
  const v = customsValue(st, s);
  // (the method of valuation, графа 43: the first, the transaction value, is declared on ДТС-1, the others on ДТС-2; WL-10)
  const method = valuationMethod(s), dts = method === 1 ? "ДТС-1" : "ДТС-2";
  const est = sheetDuty(st, s);
  const cur = inv?.currency?.trim().toUpperCase() || s.currency;
  const rate = cur && cur !== HOME.currency.code && hasRate(cur) ? toRub(1, cur) : undefined, fx = ratesAsOf();
  // (the rate the sheet converts at is an estimate until it is the one of the day customs registers the declaration:
  // ТК ЕАЭС ст. 38 п. 8, ст. 52 п. 6; RF-05)
  const filedOn = registeredDay(s), estimate = fx && filedOn && rateDayOf(filedOn) === fx.date ? "" : " — " + inLang(tx, msg("filing.rateEstimate"));
  // (each document's own figure and currency, a freight invoice for each carrier; an insurance document with no premium is due)
  const part = (p: ValuePart) => p.state === "in" ? { v: (p.items ?? []).map((x) => fmtMoney(x.amount, x.currency, lang)).join("; ") + (p.beyond ? `, ${L(freightBeyondWords(p.beyond))}` : ""), from: p.doc }
    : { v: p.state === "included" ? inLang(tx, msg("filing.sheetRows.1", { rule: { code: `${v.rule}` } })) : p.state === "owed" && p !== v.insurance ? tx("Waiting for the freight invoice", "Ожидается инвойс за фрахт")
      : p.doc ? tx("Not stated on the insurance document", "Не указано в страховом документе") : tx("None on the file", "В досье нет"), from: p.doc };
  // (by rail: the wagons' numbers in box 18, or the containers in boxes 19 and 31; box 21 names no train, Решение КТС
  // № 257, графы 18, 21)
  // (by sea the vessel the goods arrive on: the agent's, where they were transshipped onto another, QA CF-08; by sea and
  // on by rail to a station inland, still the vessel and the sea's code: the goods entered the Union by sea, Решение КТС
  // № 257, графы 21, 25; QA WL-08)
  const atBorder = s.mode;
  const vessel = atBorder === "sea" ? arrivalVessel(st, s) : undefined;
  const means = s.mode === "sea" && vessel ? [vessel.vessel, vessel.voyage].filter(Boolean).join(" · ")
    : s.mode === "air" ? tr?.flight ?? "" : s.mode === "rail" ? railMeansOf(st, s) : [tr?.plate, tr?.trailer].filter(Boolean).join(" / ");
  const td = transitDeclaration(st, s);
  const place = (p?: Bi, code?: string) => (p ? `${L(p)}${code ? ` (${code})` : ""}` : code ?? "—");
  const signer = st.people[declarationOf(s).approvedBy ?? ""];
  const pref = est.each.some((x) => x.pref || x.fta);
  // (the totals the declaration states: its items' as filing.ts packedLines reads them, one reading for the header and the
  // lines; manual run M10: a bulk header of 25,012,400 kg over lines at 0 kg)
  const packedAll = packedLines(st, s, goodsLines(st, s));
  // the packages' kind, where the packing list gives one kind for all of them
  const kinds = [...new Set((packed?.lines ?? []).map((l) => l.kind))];
  const kind = kinds.length === 1 ? kinds[0] : undefined;
  const stored = addedDocOf(st, s, "DO1");
  // (one item in parts, each consignment its own declaration: Решение КТС № 257, разд. X.2)
  const feature = componentFeature(s), decision = partsDecision(st, s), totals = componentTotals(st, s);
  const rows: Omit<SheetRow, "group">[][] = [
    [
      // (the symbol «ИМ» and the procedure's code, 40, Решение КТС № 257, графа 1; Решение КТС № 378, прил. 1)
      { k: tx("Declaration type", "Тип декларации (гр. 1)"), v: tx("IM 40 · Import for home use", "ИМ 40 · Выпуск для внутреннего потребления"), id: true },
      // (a component of one item in parts: «ОКТ», the item's last «ЗПК», Решение КТС № 257, п. 41.8 пп. 1)
      ...(feature ? [{ k: tx("Declaration feature", "Особенность декларирования (гр. 7)"), v: feature === "ЗПК" ? tx("ЗПК · the item's last component", "ЗПК · последний компонент товара") : tx("ОКТ · a component of the item", "ОКТ · компонент товара"), id: true }] : []),
      // (the post that registered the declaration, by its number's code and the classifier's name: none named before, as
      // customs' system assigns it at registration, В-24; the goods' post is in box 30)
      { k: tx("Customs office of registration", "Таможенный орган регистрации"), v: (() => {
        const r = registeringPostOf(s);
        return r ? [r.name ? L(r.name) : undefined, r.code].filter(Boolean).join(" · ") : inLang(tx, msg("filing.registeringPost.notYet"));
      })(), id: true },
      // (kept in temporary storage, the warehouse its DO-1 report names and the report: QA DCT-07)
      // (the customs office the goods arrived at on the Union's territory: the post itself where the file arrives at one on the
      // border, a port's post of actual control the DO-1 report names, or for a file at a post inland the office its transit
      // declaration names, by its code; Решение КТС № 257, графа 29; A8-02, В-23)
      { k: tx("Customs office of entry", "Орган въезда (гр. 29)"), v: (() => {
        const at = POSTS[s.post];
        if (!at) return "—";
        // (inland: the transit declaration the goods came on, or by rail on the railway's own note, the note that serves
        // as one (td); the office's name as read may carry its code already: once, manual run AU4. Not yet there: only the
        // document this file has it from is named)
        // The office is named from its code in the classifier, never from the body that issued the transit declaration: a TIR
        // carnet's is the office of departure abroad (manual run RA-121)
        // (or as the broker stated it where the document gives none: entryPostOf)
        const entry = entryPostOf(st, s), code = entry?.match(/\b\d{8}\b/)?.[0], office = code && officeName(code);
        if (at.inland && office) return `${office} · ${code}`;
        if (at.inland && entry && !td?.entryPost?.trim()) return entry;
        if (at.inland) return td?.entryPost?.trim() ? [td.issuingBody ? L(td.issuingBody) : undefined, td.entryPost.trim()].filter((x, i, xs): x is string => !!x && !(i === 1 && xs[0]?.includes(x))).join(" · ")
          : inLang(tx, td?.type === "TIR" ? msg("filing.box29.notRecorded.tir", { d: { docType: "TIR" } })
            : msg(s.mode === "rail" && !s.multimodal && td?.type !== "ENTRYDECL" ? "filing.box29.notRecorded.railNote" : "filing.box29.notRecorded.transit"));
        const ctrl = at.controls?.find((p) => p.code === stored?.controlPost);
        return at.controls ? (ctrl ? `${L(ctrl.customs)} · ${ctrl.code}` : inLang(tx, msg("filing.box29.notRecorded.control"))) : `${L(at.customs)} · ${at.code}`;
      })(), id: true },
      // (where the goods are, never the centre that registers the declaration: at a port the post of actual control the
      // warehouse is in the region of, and the document that includes the warehouse in the register, not the DO-1 report's
      // own number; В-20)
      { k: tx("Location of the goods", "Местонахождение товаров (гр. 30)"), v: (() => {
        const at = POSTS[s.post], ctrl = at?.controls?.find((p) => p.code === stored?.controlPost);
        const where = !at ? "—" : !at.controls ? `${L(at.customs)} · ${at.code}` : ctrl ? `${L(ctrl.customs)} · ${ctrl.code}` : inLang(tx, msg("filing.box30.noPost"));
        return [where, ...(stored ? [stored.svhNo?.trim() ? `${tx("register document", "документ о включении в реестр")} ${stored.svhNo.trim()}` : inLang(tx, msg("filing.box30.noRegister")), stored.warehouse] : [])].filter(Boolean).join(" · ");
      })(), id: true },
      // in the declaration's remarks: any officer gets from the declaration back to the file and its checked documents
      { k: tx("Sila reference (remarks)", "Номер Sila (примечания)"), v: s.id, id: true },
    ],
    [
      // (the importer is the consignee, the party to the contract who settles it, and the declarant: one company for the
      // three boxes)
      { k: tx("Importer", "Получатель, лицо, ответственное за финансовое урегулирование, декларант (гр. 8, 9, 14)"), v: party(imp) },
      { k: tx("State registration number (OGRN)", "ОГРН (гр. 8, 14)"), v: imp.ids.cr ?? "—", id: true },
      // the number the declaration names the importer by (its ИНН, ДТ graph 8 and 14), from its account
      // («ИНН/КПП», Решение КТС № 257, графы 8 и 14: a company's КПП after its ИНН, DR-16)
      { k: tx("Taxpayer number (INN)", "ИНН/КПП (гр. 8, 14)"), v: imp.ids.customsCode ? `${imp.ids.customsCode}${imp.ids.kpp ? `/${imp.ids.kpp}` : ""}` : "—", id: true },
      // (the shipper the goods leave with, each supplier of a file with two: the file's exporters; the seller, who may be
      // another company, is the valuation declaration's, DT-05)
      { k: tx("Exporter", "Отправитель, экспортер (гр. 2)"), v: named ? (sender ? party(sender) : named) : shippers.length ? shippers.map(party).join("; ") : "—", ...(named ? { from: tr } : {}) },
      { k: tx("Seller", "Продавец (" + dts + ", гр. 1)"), v: sellers.length ? sellers.map(party).join("; ") : "—", from: inv },
      // (the country of the seller, the importer's counterparty under the contract: Решение КТС № 257, графа 11; CW-07)
      { k: tx("Trading country", "Торгующая страна (гр. 11)"), v: coded(sellers.map((o) => o.country)), from: inv },
      { k: tx("Customs broker", "Таможенный представитель (гр. 54)"), v: L(broker.name) },
      { k: tx("Customs representative register no.", "Номер в реестре таможенных представителей (гр. 54)"), v: broker.ids.brokerLicence ?? "—", id: true },
      // (the broker's own contract with the importer, as the broker recorded it on the appointment, never Sila's id for
      // the appointment: Решение КТС № 257, графа 54, номер 1; RL-07, DT-07)
      { k: tx("Contract with the declarant", "Договор таможенного представителя с декларантом (гр. 54)"), v: (() => { const c = mandateInForce(st, s.importer, broker.id)?.contract; return c ? inLang(tx, msg("filing.box54.contract", { no: { code: c.no }, on: { code: declDay(c.on) } })) : inLang(tx, msg("filing.box54.noContract")); })(), id: true },
      // (the broker's person who signed the declaration, the box's filler, with the authority Sila holds for them: Решение КТС
      // № 257, графа 54; their identity document, telephone and the power of attorney's date aren't held: DT-07)
      ...(signer ? [{ k: tx("Declaration filled in by", "Лицо, заполнившее ДТ (гр. 54)"), v: `${L(signer.name)} · ${L(signer.role)}` },
        // (their own power of attorney's number; the head signs on the company's own authority, whose register number is never
        // theirs: roles.ts powerOfAttorney, L6-08)
        ...(signer.licence ? [{ k: tx("Power of attorney or register entry", "Доверенность или запись в реестре (гр. 54)"), v: powerOfAttorney(st, signer) ?? inLang(tx, msg("filing.box54.headAuthority")), id: !!powerOfAttorney(st, signer) }] : [])] : []),
      ...(s.agent && st.orgs[s.agent] ? [{ k: tx(agentRoleOf(st, s).en, ruOf(agentRoleOf(st, s))), v: L(st.orgs[s.agent].name) }] : []),
      ...(overland(s.mode) && tr?.issuingBody?.en ? [{ k: tx("Carrier", "Перевозчик"), v: L(tr.issuingBody), from: tr }] : []),
    ],
    [
      { k: tx("Mode of transport", "Вид транспорта на границе (гр. 25)"), v: `${L(MODE_CLASS[atBorder].name)} · ${MODE_CLASS[atBorder].code}` },
      // (the means that carried the goods on inland, where they came on in transit: by rail, the wagons of box 18 on the
      // consignment note that stands as the transit declaration; where the declaration is another's, its means isn't held,
      // and the box is the broker's: Решение КТС № 257, графа 26; DT-06; under a TIR carnet, the truck's, by road: audit R2-86)
      ...(td && td.type !== "ENTRYDECL" ? [((m: Mode) => ({ k: tx("Mode of transport inland", "Вид транспорта внутри страны (гр. 26)"), v: `${L(MODE_CLASS[m].name)} · ${MODE_CLASS[m].code}`, from: td }))(td.type === "TIR" ? "land" : "rail")] : []),
      ...(s.mode !== "sea" && vessel ? [{ k: L(VESSEL_VOYAGE), v: [vessel.vessel, vessel.voyage].filter(Boolean).join(" · ") || "—", from: vessel.doc }] : []),
      // (by road after a change of truck: the truck at the border and the one the goods arrive on, each in its box)
      ...(s.mode === "land" && s.handover ? ((tk) => [
        { k: tx("Truck at the border (box 21)", "Транспорт на границе (гр. 21)"), v: tk.atBorder ?? "—", from: tr, id: !!tk.atBorder },
        { k: tx("Truck on arrival (box 18)", "Транспорт при прибытии (гр. 18)"), v: tk.onArrival ?? "—", from: tr, id: !!tk.onArrival },
      ])(trucksOf(st, s, tr)) : [
        { k: s.mode === "sea" ? tx("Vessel · voyage", "Судно · рейс") : s.mode === "air" ? tx("Flight", "Рейс") : s.mode === "rail" ? (containersOnly(means) ? tx("Containers", "Контейнеры (гр. 31)") : tx("Wagons", "Вагоны (гр. 18)")) : tx("Truck plate", "Госномер грузовика"), v: means || "—", from: vessel?.doc ?? tr, id: !!means },
      ]),
      { k: `${tx("Transport document", "Транспортный документ")} (${tx(L(MODE[s.mode]), lowerFirstRu(ruOf(MODE_CLASS[s.mode].name)))})`, v: tr?.number?.trim() || "—", from: tr, id: true },
      { k: s.mode === "sea" ? tx("Port of loading", "Порт погрузки") : s.mode === "air" ? tx("Airport of departure", "Аэропорт отправления") : s.mode === "rail" ? tx("Station of departure", "Станция отправления") : tx("Place of loading", "Место погрузки"), v: place(tr?.pol ?? (tr && isSilaBill(s, tr.id) && draftBill(s)!.pol.trim() ? { en: draftBill(s)!.pol.trim() } : undefined), tr?.polCode ?? (tr && isSilaBill(s, tr.id) ? draftBill(s)!.polCode : undefined)), from: tr },
      // (where the transport document says the goods were loaded; where the file gives another, it says so beside it)
      { k: tx("Country of export", "Страна отправления (гр. 15, 15а)"), v: `${coded([from])}${from && filed && from !== filed ? " " + inLang(tx, msg("filing.exportCountryFiled", { country: { text: COUNTRY[filed] ?? { en: filed } } })) : ""}`, from: from !== filed ? tr : undefined },
      // (the country the goods are consumed in: the importer's, the declaration's own, графа 17; DT-06)
      { k: tx("Country of destination", "Страна назначения (гр. 17)"), v: coded([HOME.country]) },
      { k: tx("Departure", "Отправление"), v: s.etd ? fmtDate(s.etd, lang) : tx("Not known yet", "Пока неизвестно"), from: tr },
      { k: tx("Arrival", "Прибытие"), v: s.eta ? fmtDate(s.eta, lang) : tx("Not known yet", "Пока неизвестно") },
      ...(s.mode === "sea" ? [{ k: tx("Containers", "Контейнеры (гр. 31)"), v: tr?.container ?? "—", from: tr, id: true }] : []),
      // (box 19 is whether the goods crossed in a container, «1» or «0», their numbers box 31's: Решение КТС № 257, графа
      // 19; a wagon's number is no container's; DT-06)
      { k: tx("Container", "Контейнер (гр. 19)"), v: inLang(tx, msg("filing.box19", { in: { key: tr?.container?.trim() && (s.mode !== "rail" || containersOnly(tr.container)) ? "yes" : "no" } })), from: tr, id: true },
      // goods that came on in transit from where they entered the Union: the transit declaration, by the number customs
      // registered it under; a consignment note standing as one by that number, never the note's own (DT-12); box 40
      // (a component's declaration names those filed for the item's earlier components, Решение КТС № 257, п. 41.8 пп. 8)
      ...(feature ? [{ k: tx("Declarations of the earlier components", "ДТ на предыдущие компоненты (гр. 40)"), v: earlierComponentDecls(st, s).join("; ") || tx("None on the files", "В досье нет"), id: true }] : []),
      // (a TIR carnet is the transit declaration by its own number: ТК ЕАЭС ст. 105 п. 3; audit R2-86)
      ...(td ? [((no?: string) => ({ k: tx("Transit declaration (previous document)", "Транзитная декларация (гр. 40)"), v: no?.trim() || "—", from: td, id: !!no?.trim() }))(td.type === "ENTRYDECL" || td.type === "TIR" ? td.number : td.transitNo)] : []),
      // (by road the preliminary information the declaration states; by sea the line's release at the terminal, not a
      // document the declaration lists in box 44: the declaration is filed without it, HOME.declaration; by air and rail
      // neither: the terminal and the station hand the goods out on customs' release)
      ...(s.mode === "land" ? [((no?: string) => ({ k: tx("Pre-clearance reference", "Предварительная информация (гр. 44)"), v: no ?? "—", from: pre?.number?.trim() ? pre : undefined, id: !!no }))(preNoOf(st, s))]
        : s.mode === "sea" ? [{ k: tx("Delivery order", "Деливери-ордер"), v: dO?.number ?? "—", from: dO, id: true }] : []),
    ],
    [
      // (goods of more than one origin: «Разные» in box 16, each item's in its box 34, Решение КТС № 257, п. 15, графа 16; RL-05)
      { k: tx("Country of origin", "Страна происхождения (гр. 16, 34)"), v: (() => { const cs = [...new Set(((shippedInvoice(st, s) ?? inv)?.lines?.length ? declItems(st, s) : s.lines).map((l) => l.origin).filter(Boolean))]; return cs.length > 1 ? tx(`Various: ${listIn(cs.map((c) => coded([c])), "en", { and: false })}`, `Разные: ${listIn(cs.map((c) => coded([c])), "ru", { and: false })}`) : coded([cs[0] ?? s.origin.country]); })(), from: coo ?? inv },
      { k: tx("Packages · gross · net", "Места · брутто · нетто (гр. 6, 35, 38)"), v: s.bulk && packedAll.total.grossKg ? `${tx("In bulk", "Навалом")} · ${n(packedAll.total.grossKg)} ${unitIn("kg", lang)} · ${packedAll.total.netKg ? `${n(packedAll.total.netKg)} ${unitIn("kg", lang)}` : "—"}`
        : packedAll.total.packages || packedAll.total.grossKg ? `${packagesIn(packedAll.total.packages ?? 0, kind, lang)} · ${n(packedAll.total.grossKg ?? 0)} ${unitIn("kg", lang)} · ${n(packedAll.total.netKg ?? 0)} ${unitIn("kg", lang)}` : "—", from: packed ?? bulkWeight?.doc },
      { k: tx("Marks and numbers", "Маркировка и номера (гр. 31)"), v: marked?.marks || "—", from: marked, id: !!marked },
      { k: tx("Items", "Товары (гр. 5, 32)"), v: String((shippedInvoice(st, s) ?? inv)?.lines?.length ? declItems(st, s).length : 0), from: inv },
      // (one item in parts: the item as the decision names it and its code, then each component, «1.1» and on, with its
      // quantity; Решение КТС № 257, п. 41.8 пп. 6, 7)
      ...(feature ? [{ k: tx("Item in parts and its components", "Товар в несобранном виде и его компоненты (гр. 31, 33)"),
        v: [["1", decision?.itemName?.trim(), decision?.itemCode].filter(Boolean).join(" · "),
          ...goodsLines(st, s).map((l, i) => `1.${i + 1} ${L(l.desc)} — ${n(l.qty)} ${unitIn(l.unit, lang)}`)].join("; "), from: decision }] : []),
      // (the last component's declaration: the item's totals over all its declarations, after «/», п. 41.8 пп. 3–6)
      ...(totals ? [{ k: tx("The item's totals over all components", "Итого по товару по всем компонентам (гр. 12, 22, 35, 38)"),
        v: [inLang(tx, msg("filing.componentTotals.files", { n: { n: totals.files } })), totals.invoice.map((x) => fmtMoney(x.amount, x.currency, lang)).join(" + ") || "—",
          `${tx("gross", "брутто")} ${n(totals.grossKg)} ${unitIn("kg", lang)}`, `${tx("net", "нетто")} ${n(totals.netKg)} ${unitIn("kg", lang)}`,
          `${tx("customs value", "таможенная стоимость")} ${fmtHome(totals.valueRub, lang)}`].join(" · ") }] : []),
    ],
    [
      // (the invoice that doesn't state its terms isn't their source: the file's apply, and the check says so)
      { k: tx("Terms of delivery", "Условия поставки (гр. 20)"), v: L(statedTermsWords(s, inv?.incoterm)) || "—", from: inv?.incoterm ? inv : undefined },
      // how the importer pays the supplier, by the term's name alone: the credit and the banks are the sale's, not customs'
      ...(s.payment ? [{ k: tx("Terms of payment", "Условия оплаты"), v: L(paymentOf(s)!.name) }] : []),
      // (invoices in more than one currency: each with its own rate)
      ...(v.invoice?.byCurrency ? [{ k: tx("Currencies", "Валюты (гр. 22)"), v: v.invoice.byCurrency.map((x) => { const r = x.currency !== HOME.currency.code && hasRate(x.currency) ? toRub(1, x.currency) : undefined; return `${currencyCoded(x.currency)}${r ? ` · 1 ${x.currency} = ${fmtRate(r, lang)} ${tx(HOME.currency.code, HOME.currency.code)}` : ""}`; }).join(tx("; ", "; ")) + (fx ? (" " + inLang(tx, msg("filing.sheetRows.2", { source: { code: `${fx.source}` }, date: { date: fx.date } }))) : "") + estimate }] : [
      { k: tx("Currency", "Валюта (гр. 22)"), v: cur ? `${currencyCoded(cur)}${rate ? tx(` · 1 ${cur} = ${fmtRate(rate, "en")} ${HOME.currency.code}${fx ? ` (${fx.source}, ${fmtDate(fx.date, "en")})` : ""}`, ` · 1 ${cur} = ${fmtRate(rate, "ru")} ${HOME.currency.code}${fx ? ` (${fx.source === FX_CBR ? "Банк России" : fx.source}, ${fmtDate(fx.date, "ru")})` : ""}`) + estimate : cur !== HOME.currency.code ? tx(" · no exchange rate loaded", " · курс не загружен") : ""}` : "—", from: inv }]),
      // a partial shipment declares the part it carries, at the invoice's prices
      { k: tx("Invoice value", "Стоимость по инвойсу (гр. 22, 42)"), v: !v.invoice ? (inParts(st, s) ? tx("Waiting for the packing list", "Ожидается упаковочный лист") : "—")
        : inParts(st, s) && inv?.total !== undefined ? tx(`${fmtMoney(v.invoice.amount, v.invoice.currency, "en")}, this partial shipment's part of ${fmtMoney(inv.total, inv.currency?.trim().toUpperCase() || s.currency, "en")}`, `${fmtMoney(v.invoice.amount, v.invoice.currency, "ru")} — часть этой частичной отгрузки из ${fmtMoney(inv.total, inv.currency?.trim().toUpperCase() || s.currency, "ru")}`)
        : v.invoice.byCurrency ? v.invoice.byCurrency.map((x) => fmtMoney(x.amount, x.currency, lang)).join(" + ")
        : fmtMoney(v.invoice.amount, v.invoice.currency, lang), from: inv },
      { k: tx("Freight", "Фрахт (" + dts + ")"), ...part(v.freight) },
      { k: tx("Insurance", "Страхование (" + dts + ")"), ...part(v.insurance) },
      { k: tx("Valuation method", "Метод определения таможенной стоимости (гр. 43)"), v: method ? method + " · " + L(VALUATION_METHODS[method]) : inLang(tx, msg("filing.noMethod")), id: !!method },
      { k: tx("Customs value (box 45), approximate", "Таможенная стоимость (гр. 12, 45), приблизительно"), v: v.invoice && v.rated ? `${fmtHome(valueInDt(st, s), lang)}${method === 1 ? "" : " — " + inLang(tx, msg("filing.valueByInvoice"))}${v.complete ? "" : tx(" without the freight", " без фрахта")}${v.afterImport ? tx(`, without the duty and delivery after import the invoice shows apart (${fmtMoney(v.afterImport.amount, v.afterImport.currency, "en")})`, `, без пошлины и доставки после ввоза, указанных в инвойсе отдельно (${fmtMoney(v.afterImport.amount, v.afterImport.currency, "ru")})`) : v.dutyInPrice ? tx(", the DDP price with the import duties and taxes and delivery after import in it: declare it without them where the invoice shows them apart", ", цена DDP с ввозными таможенными платежами и доставкой после ввоза: декларируйте ее без них, если инвойс указывает их отдельно") : ""}` : "—" },
      // (with the day of the tariff it was worked out on, as the currency row names the Bank of Russia's rate's: QA RF-09)
      { k: tx("Duty, Sila's estimate", "Пошлина, оценка Sila (гр. 47)"), v: ((d) => (d && tariffAsOf() ? `${d} (${inLang(tx, msg("filing.tariffAsOf", { date: { date: tariffAsOf()! } }))})` : d ?? "—"))(dutySaid(st, s, { L, tx, lang })), from: pref ? coo : undefined },
      // (the anti-dumping duty, kind 2050, its own line: never in the import duty or the VAT's base, L2-01)
      ...(est.rated && est.adRub > 0 ? [{ k: tx("Anti-dumping duty, Sila's estimate", "Антидемпинговая пошлина, оценка Sila (гр. 47)"), v: fmtHome(est.adRub, lang) }] : []),
      // the import VAT on the customs value with the duty, and the customs fee by the value (payments.ts)
      ...(HOME.country === "RU" ? [
        // (the VAT base takes the excise too, НК РФ ст. 160 п. 1: where Sila can't estimate the excise, the VAT is without it)
        { k: tx("Import VAT, Sila's estimate", "НДС при ввозе, оценка Sila (гр. 47)"), v: v.invoice && v.rated && sheetVatOf(st, s) ? `${fmtHome(sheetVatOf(st, s)!.rub, lang)} (${listIn(sheetVatOf(st, s)!.rates.map((r) => `${Math.round(r * 100)} %`), lang) || "0 %"})${excise && !exciseEst?.whole ? inLang(tx, msg("filing.vatWithoutExcise")) : ""}` : "—" },
        { k: tx("Customs fee, Sila's estimate", "Таможенный сбор, оценка Sila (гр. 47)"), v: v.invoice && v.rated ? fmtHome(customsFee(valueInDt(st, s), goodsLines(st, s).map((l) => l.hs)), lang) : "—" },
        // excise where the goods carry it: Sila's estimate at the Tax Code's rates, or what a line still has to say for it,
        // or said where the rates aren't Sila's to work out (payments.ts); the recycling fee is said, not estimated: its payer
        // works it out by the decree's list and customs checks it
        ...(excise ? [{ k: tx("Excise", "Акциз (гр. 47)"), v: inLang(tx, exciseEst?.need ? exciseEst.need.need === "litres" ? msg("filing.exciseLitres", { line: { n: exciseEst.need.line } }) : msg("filing.exciseNeeds", { line: { n: exciseEst.need.line }, need: { key: exciseEst.need.need } })
          : exciseEst?.whole ? msg("filing.exciseEstimate", { rub: { code: fmtHome(exciseEst.rub, lang) } }) : msg(excise === "due" ? "filing.exciseDue" : "filing.exciseMaybe")) }] : []),
        ...(recyclingFeeBy(goodsHs).length ? [{ k: tx("Recycling fee", "Утилизационный сбор"),
          v: inLang(tx, msg("filing.recyclingFeeDue", { by: { list: recyclingFeeBy(goodsHs).map((d) => ({ text: INSTRUMENT[d].short })), join: "or" } })) }] : []),
      ] : []),
    ],
    [
      // (every document the declaration is made from, by its code: the invoice and the transport document among them, DOP-01)
      ...box44(st, s).map((x) => ({ k: L(docNamed(s, x.doc, "short")), v: L(x.line), from: x.doc, id: !!x.doc.number })),
      // a body's duty exemption, which it sent to the customs system (goods returned: their export declaration): the
      // declaration claims it under its reference
      ...(s.dutyExempt ? [{ k: L(DUTY_BASIS[s.dutyExempt.basis].row), v: [s.dutyExempt.ref, fmtDate(s.dutyExempt.on, lang), ...(s.dutyExempt.cert ? [inLang(tx, msg("filing.sheetRows.3", { cert: { code: `${s.dutyExempt.cert}` } }))] : []),
        ...(s.dutyExempt.added !== undefined ? [tx(`value added ${fmtMoney(s.dutyExempt.added, invoiceCurrency(st, s), "en")}`, `добавленная стоимость ${fmtMoney(s.dutyExempt.added, invoiceCurrency(st, s), "ru")}`)] : [])].join(" · "), id: true }] : []),
    ],
  ];
  const groups: SheetGroup[] = ["declaration", "parties", "transport", "goods", "value", "documents"];
  return rows.flatMap((rs, i) => rs.map((r) => ({ ...r, group: groups[i] })));
}

/**
 * Each goods line's packages and weights as the declaration states them, with the totals: the packing list's line, else
 * the invoice's own (it stands for the packing list, ТК ЕАЭС ст. 108). Goods in bulk come in no packages: their
 * weight is the weight certificate's line (a draft survey's), else the bill's gross for a single line, else the invoice's
 * quantity where it counts in a weight (TNE, KGM: units.ts kgPer). One reading for the sheet, the filing package, its PDF
 * and the declaration data (manual run M10, 13 November: bulk cement at 0 kg on every line while the sheet's header read
 * 25,012,400 kg from the weight certificate).
 */
/**
 * A number of packages and, where the packing list gives it, their kind: the count as the catalogue says it ("1 package",
 * "1 место"), the kind named after it ("(cartons)"); the number alone where no kind is given. Manual run 29: the kind's
 * plural name after any number read "1 cartons".
 */
export const packagesIn = (count: number, kind: string | undefined, lang: Lang): string => {
  const k = kind ? PACKAGE_KINDS[kind] : undefined;
  if (!k) return fmtNum(count, lang);
  return inLangOf(renderBi(msg("filing.packagesOfKind", { count: counted("package", count), kind: { text: { en: k.name.en.toLowerCase(), ru: k.name.ru?.toLowerCase() } } })), lang);
};

export type Packed = Pick<Line, "packages" | "netKg" | "grossKg" | "kind">;
export function packedLines(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment, lines: Line[]): { lines: Packed[]; total: Omit<Packed, "kind"> } {
  const pl = docOf(st, s, "PL");
  const weight = s.bulk && !pl ? docOf(st, s, "WEIGHT") : undefined;
  const tr = s.bulk && !pl ? TRANSPORT_ITEMS.map((t) => docOf(st, s, t)).find(Boolean) : undefined;
  const out = lines.map((l, i): Packed => {
    const p = pl?.lines?.[i];
    if (p) return { packages: p.packages || l.packages || 0, kind: p.kind, netKg: statedNetKg(l, p), grossKg: p.grossKg ?? l.grossKg ?? 0 };
    if (!s.bulk) return { packages: l.packages || 0, netKg: statedNetKg(l), grossKg: l.grossKg || 0 };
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
 * The declaration's items (графы 5, 32): the invoice lines grouped by their 10-digit code and origin, in the order the
 * invoice first gives each (RL-05, the owner: by code and origin; Решение КТС № 257, п. 6, also asks one name and the
 * same terms of regulation, which the broker sees in each item's description). Each with its lines (their indexes in
 * goodsLines), its description (each line's box 31, said once), and its value, packages and weights summed: the weights
 * are the item's, never asked of each line. Its quantity in the tariff's unit where every line gives one. One reading for
 * the sheet, its PDF, the declaration data and what the declaration still lacks (declarationGaps).
 */
export type DeclItem = Packed & { lines: number[]; hs: string; origin: string; desc: Bi; value: number; tariff?: { qty: number; unit: Bi } };
export function declItems(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment, lines = goodsLines(st, s)): DeclItem[] {
  const packed = packedLines(st, s, lines).lines, by = new Map<string, number[]>();
  // (a good of the Instruction's Appendix 1 is one item with another only if it has the same trademark and model or article
  // too: п. 6, regulation/lists.ts onAppendix1; В-18)
  const same = (x?: string) => (x ?? "").trim().toLowerCase();
  lines.forEach((l, i) => { const k = `${l.hs ?? ""} ${l.origin ?? ""}${onAppendix1(l.hs ?? "") ? ` ${same(l.brand)} ${same(l.model)}` : ""}`; by.set(k, [...(by.get(k) ?? []), i]); });
  // (an item's Russian description the broker wrote, where its documents give none: box 31 reads it, the owner c56)
  const ru31 = statedBoxes(s).desc31;
  return [...by.values()].map((at, n) => {
    const ls = at.map((i) => lines[i]), ps = at.map((i) => packed[i]), sum = (xs: number[]) => Math.round(xs.reduce((a, x) => a + (x || 0), 0) * 1000) / 1000;
    const qs = at.map((i) => tariffQty(lines[i], packed[i])), kinds = [...new Set(ps.map((p) => p.kind))];
    const descs = [...new Map(ls.map((l) => box31(l)).map((d) => [d.en, d])).values()], own = ru31[String(n + 1)]?.trim();
    return { lines: at, hs: ls[0].hs, origin: ls[0].origin, desc: own ? { ...listBi(descs, { and: false }), ru: own } : listBi(descs, { and: false }), value: Math.round(sum(ls.map((l) => l.value)) * 100) / 100,
      packages: sum(ps.map((p) => p.packages ?? 0)), kind: kinds.length === 1 ? kinds[0] : undefined, netKg: sum(ps.map((p) => p.netKg ?? 0)), grossKg: sum(ps.map((p) => p.grossKg ?? 0)),
      ...(qs.every((q) => q && q.unit.en === qs[0]!.unit.en) ? { tariff: { qty: sum(qs.map((q) => q!.qty)), unit: qs[0]!.unit } } : {}) };
  });
}
/** An item's quantity as the sheet says it: an item of one line, as its invoice counts it, with the quantity in the
 * tariff's unit under it where that is another count and not the weight (box 41); an item of several lines, in the
 * tariff's unit alone (their invoice units may differ). */
export function itemQuantity(it: DeclItem, lines: Line[]): { invoiced?: { qty: number; unit: string }; tariff?: { qty: number; unit: Bi } } {
  const l = lines[it.lines[0]], q = it.tariff;
  if (it.lines.length > 1) return q ? { tariff: q } : {};
  return { invoiced: { qty: l.qty, unit: l.unit }, ...(q && q.unit.en !== "kg" && q.qty !== l.qty ? { tariff: q } : {}) };
}
/** The item a line of the invoice is declared in, by its number (1 for the first). */
export const itemOfLine = (items: DeclItem[], line: number) => items.findIndex((it) => it.lines.includes(line)) + 1;

/**
 * Box 31's description of an item (Решение КТС № 257, графа 31): the goods as the invoice line describes them, with the
 * characteristics, maker, trademark and model it states (a model or a trademark may stay in Latin letters). Its Russian
 * words are the invoice's Russian description where it gives one, else its own words: Sila doesn't translate. The ТН ВЭД
 * line's name is never the description: the broker sees it beside it (tnvedHint).
 */
export function box31(l: Pick<Line, "desc" | "model" | "maker" | "brand" | "specs"> & Partial<Pick<Line, "hs">>): Bi {
  // (a maker, trademark or model the description already names isn't named again, M1210 C-07)
  const said = `${l.desc.en} ${l.desc.ru ?? ""}`.toLowerCase();
  const t = (x?: string) => { const v = x?.trim(); return v && !said.includes(v.toLowerCase()) ? v : undefined; };
  const parts = [
    ...[t(l.specs)].filter((x): x is string => !!x).map((x): Bi => ({ en: x })),
    ...(t(l.maker) ? [fragment(msg("filing.box31.maker", { maker: { code: t(l.maker)! } }))] : []),
    ...(t(l.brand) ? [fragment(msg("filing.box31.brand", { brand: { code: t(l.brand)! } }))] : []),
    ...(t(l.model) ? [fragment(msg("filing.box31.model", { model: { code: t(l.model)! } }))] : []),
  ];
  return listBi([{ en: l.desc.en.trim(), ru: (l.desc.ru ?? l.desc.en).trim() }, ...parts].filter((p) => !!p.en), { and: false });
}
/** The name the item's 10-digit ТН ВЭД ЕАЭС line gives the goods, whole: shown to the broker beside box 31 as a hint, never
 * in it. None for a code the tariff doesn't hold. */
export function tnvedHint(l: Pick<Line, "hs">): Bi | undefined {
  const kw = lineOf(l.hs);
  return kw ? lineName(kw, false, true) : undefined;
}

/**
 * What the declaration must state and doesn't yet: each item's 10-digit ТН ВЭД code, description, origin, quantity,
 * value, packages (goods in bulk come in none) and gross and net weight, and the invoice's and transport document's
 * numbers (ТК ЕАЭС ст. 106: a detailed declaration with everything needed to apply the law, levy the
 * duty and keep the statistics; the EAEU declaration's items, research/24 §3). Read from the lines and packing the sheet
 * declares (goodsLines, packedLines), once the documents they come from are in: until then the missing documents hold
 * the declaration instead. Signing waits for it (procedure.ts approveBlockers), and every walk holds every sheet that
 * can be signed to it (manual runs M1 and M10, 12-13 November: sheets ready to sign at 0 kg, with no packages).
 */
export type DeclarationGap = { field: "hs" | "desc" | "origin" | "qty" | "value" | "packages" | "grossKg" | "netKg" | "invoiceNo" | "transportNo" | "entryPost" | "preNo" | "wagons"; line?: number };
const GAP_WORDS: Record<DeclarationGap["field"], Bi> = {
  hs: { en: "10-digit TN VED code", ru: "10-значный код ТН ВЭД ЕАЭС" }, desc: { en: "description", ru: "описание" }, origin: { en: "origin", ru: "происхождение" },
  qty: { en: "quantity", ru: "количество" }, value: { en: "value", ru: "стоимость" }, packages: { en: "number of packages", ru: "количество мест" },
  grossKg: { en: "gross weight", ru: "вес брутто" }, netKg: { en: "net weight", ru: "вес нетто" },
  invoiceNo: { en: "the invoice number", ru: "номер инвойса" }, transportNo: { en: "the transport document's number", ru: "номер транспортного документа" },
  entryPost: { en: "the customs office of entry (box 29)", ru: "орган въезда (гр. 29)" },
  preNo: { en: "the preliminary information's number (box 44)", ru: "номер предварительной информации (гр. 44)" },
  wagons: { en: "the wagons after the transfer at the break of gauge (box 18)", ru: "вагоны после перегруза на станции смены колеи (гр. 18)" },
};
export function declarationGaps(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment): DeclarationGap[] {
  const inv = docOf(st, s, "INV");
  if (!inv) return [];
  const lines = goodsLines(st, s);
  // (a document still owed that would state it: the missing document holds the declaration, not its figures)
  const owed = (t: DocType) => s.checklist.some((i) => i.type === t && !fromQuestion(i) && !isAsk(i) && !docIn(i));
  const weighed = !owed("PL") && !(s.bulk && owed("WEIGHT"));
  const out: DeclarationGap[] = [];
  // (by the declaration's items: the weights and packages are an item's, never each line's, RL-05)
  declItems(st, s, lines).forEach((p, i) => {
    const line = i + 1, ls = p.lines.map((x) => lines[x]);
    if (!isTariffCode(p.hs ?? "")) out.push({ field: "hs", line });
    if (ls.some((l) => !(l.desc?.en ?? "").trim())) out.push({ field: "desc", line });
    if (!p.origin) out.push({ field: "origin", line });
    if (ls.some((l) => !(l.qty > 0))) out.push({ field: "qty", line });
    if (ls.some((l) => !(l.value > 0))) out.push({ field: "value", line });
    if (!weighed) return;
    if (!s.bulk && !((p.packages ?? 0) > 0)) out.push({ field: "packages", line });
    if (!((p.grossKg ?? 0) > 0)) out.push({ field: "grossKg", line });
    if (!((p.netKg ?? 0) > 0)) out.push({ field: "netKg", line });
  });
  if (!inv.number?.trim()) out.push({ field: "invoiceNo" });
  const tr = TRANSPORT_ITEMS.map((t) => docOf(st, s, t)).find(Boolean);
  if (tr && !tr.number?.trim()) out.push({ field: "transportNo" });
  // (at a post inland, box 29 is the office the goods entered the Union by, as the transit declaration names it, or the
  // SMGS note that serves as one: the declaration waits for it as for any box it must state; Решение КТС № 257, графа 29;
  // manual run RA-116, ready to sign with «Орган въезда (гр. 29) — не внесен»)
  const td = transitDeclaration(st, s);
  if (POSTS[s.post]?.inland && td && !entryPostOf(st, s)) out.push({ field: "entryPost" });
  // (by road, the preliminary information the carrier gave customs before the border, by its registration number: the
  // declaration states it, filled in by whoever prepares it; the owner, 21 December 2026; audit Obs-8d)
  if (s.mode === "land" && tr && !preNoOf(st, s)) out.push({ field: "preNo" });
  // (by rail from a country of the standard gauge, the goods are moved into the 1520 mm wagons at the border station and
  // the СМГС note is corrected with the new wagons: box 18 names those, as the broker states them from the corrected
  // note; audit 3 TF-04)
  if (changesGauge(s) && tr && !statedBoxes(s).wagons) out.push({ field: "wagons" });
  return out;
}
/** The railways of the 1520 mm gauge (and Finland's 1524 mm, which runs through to them): a train from anywhere else
 * changes gauge at the border station, its goods moved into other wagons (СМГС, ст. 15 § 1; the 1520 network's members). */
const BROAD_GAUGE = new Set(["RU", "BY", "KZ", "UZ", "KG", "TJ", "TM", "AM", "AZ", "GE", "UA", "MD", "MN", "LV", "LT", "EE", "FI"]);
/** A rail file whose goods change wagons at a break of gauge on their way in: the wagons the СМГС first named aren't those
 * they arrive in. */
export const changesGauge = (s: Pick<Shipment, "mode" | "origin">) => s.mode === "rail" && !BROAD_GAUGE.has(s.origin.country);
/** The wagons or containers box 18 states by rail: those the broker stated after a break of gauge, else the СМГС's. */
export const railMeansOf = (st: Pick<State, "docs">, s: Shipment) => statedBoxes(s).wagons ?? TRANSPORT_ITEMS.map((t) => docOf(st, s, t)).find(Boolean)?.container ?? "";
/** The customs office of entry the declaration states (графа 29): the transit declaration's (or the rail note's), else the
 * one the broker preparing the declaration stated (actions.ts stateDeclarationBoxes; audit R2-104). */
export function entryPostOf(st: Pick<State, "docs">, s: Shipment): string | undefined {
  return transitDeclaration(st, s)?.entryPost?.trim() || statedBoxes(s).entryPost;
}
/** The boxes the broker preparing the declaration fills in on this file, because no document gives them: those it
 * lacks, and those it stated itself (to change them). */
/** The goods lines (by number) whose litres the broker states on the declaration: excise is due on them by the litre and
 * no confirmed line gives the litres, or the broker stated them already (Obs-18j). */
export function litresToState(st: State, s: Shipment): { line: number; label: Bi }[] {
  const stated = statedBoxes(s).litres;
  return goodsLines(st, s).flatMap((l, i) => {
    const x = exciseLine(l, declaredOn(s));
    return (x && "need" in x && x.need === "litres") || stated[String(i + 1)] ? [{ line: i + 1, label: renderBi(msg("declaration.litresOfLine", { line: { n: i + 1 } })) }] : [];
  });
}
/** The items the broker writes box 31 in Russian for: those whose documents give no Russian words, and those it already
 *  wrote (the owner c56), by the item's number. */
export function descToState(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment): { item: number; label: Bi }[] {
  const stated = statedBoxes(s).desc31;
  return declItems(st, s).flatMap((it, i) => !stated[String(i + 1)] && /[А-Яа-яЁё]/.test(ruOf(it.desc)) ? []
    : [{ item: i + 1, label: renderBi(msg("declaration.box31Ru", { item: { n: i + 1 } })) }]);
}
export function boxesToFill(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment): ("entryPost" | "preNo" | "wagons")[] {
  const gaps = new Set(declarationGaps(st, s).map((g) => g.field)), td = transitDeclaration(st, s);
  const pre = (docOf(st, s, "PRE") ?? addedDocOf(st, s, "PRE"))?.number?.trim(), stated = statedBoxes(s);
  return [
    ...(gaps.has("entryPost") || (!!stated.entryPost && !td?.entryPost?.trim()) ? ["entryPost" as const] : []),
    ...(gaps.has("preNo") || (!!stated.preNo && !pre) ? ["preNo" as const] : []),
    ...(gaps.has("wagons") || (!!stated.wagons && changesGauge(s)) ? ["wagons" as const] : []),
  ];
}
/** The preliminary information's registration number the declaration states by road: the document a party added, else the
 * number the broker stated. */
export function preNoOf(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment): string | undefined {
  return (docOf(st, s, "PRE") ?? addedDocOf(st, s, "PRE"))?.number?.trim() || statedBoxes(s).preNo;
}
/**
 * The transit declaration the goods came on from where they entered the Union: its own, or by rail to a station inland
 * the railway's consignment note, which serves as one with the commercial documents (ТК ЕАЭС ст. 105); never the bill
 * of a sea leg before the rail (the release run of 20 December: a rail file to Moscow with a sea leg was held for box 29
 * on the bill while the rail note stated it); under one multimodal bill, only its own (the bill is no transit
 * declaration, QA WL-08).
 */
export function transitDeclaration(st: Pick<State, "docs">, s: Shipment): Doc | undefined {
  const own = docOf(st, s, "ENTRYDECL");
  // (by road inland under a TIR carnet, the carnet is the transit declaration, and none is asked beside it: ТК ЕАЭС
  // ст. 105 п. 3; audit R2-78, R2-84)
  if (!own && s.mode === "land" && POSTS[s.post]?.inland) return docOf(st, s, "TIR");
  if (own || s.mode !== "rail" || !POSTS[s.post]?.inland || s.multimodal) return own;
  return DOC_GROUPS.rail.map((t) => docOf(st, s, t as DocType)).find(Boolean);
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
    const words = listBi(fields.filter((f) => !(both && f === "netKg")).map((f) => (both && f === "grossKg" ? { en: "gross and net weight", ru: "вес брутто и нетто" } : GAP_WORDS[f])));
    if (!at.length) return words;
    if (at.length === items && items > 1) return { en: `every item's ${words.en}`, ru: `${ruOf(words)} по всем позициям` };
    const nums = listBi(at.map((n) => ({ en: String(n) })));
    return at.length > 1 ? { en: `the ${words.en} of items ${nums.en}`, ru: `${ruOf(words)} по позициям ${ruOf(nums)}` } : { en: `item ${at[0]}'s ${words.en}`, ru: `${ruOf(words)} по позиции ${at[0]}` };
  });
  // (", and" between the groups once one of them is itself a list, so the reader sees where each ends)
  if (said.length > 1 && said.some((x) => / and /.test(x.en))) return { en: `${listBi(said.slice(0, -1), { and: false }).en}, and ${said[said.length - 1].en}`, ru: ruOf(listBi(said)) };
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
  const key = unit.en, u = unitKey(l.unit);
  const net = packed?.netKg || l.netKg;
  if (key === "kg") {
    const qty = net || l.qty * (kgPer(l.unit) ?? 0);
    return qty ? { qty, unit } : undefined;
  }
  if (key === "packages") { const qty = packed?.packages || l.packages; return qty ? { qty, unit } : undefined; }
  if (key === "1,000 pieces") return COUNTS.unit.test(u) && l.qty ? { qty: l.qty / 1000, unit } : undefined;
  if (key === "1,000 litres") return COUNTS.litre.test(u) && l.qty ? { qty: l.qty / 1000, unit } : undefined;
  return COUNTS[key]?.test(u) && l.qty ? { qty: l.qty, unit } : undefined;
}

/** A tariff unit as a count says it: "700 units", "1 pair", "2.5 thousand pieces"; the unit itself stays the tariff's
 * name, the code the declaration data carries (run I, 10 November: "700 unit" on the broker's sheet). */
const UNIT_COUNT: Record<string, [string, string]> = {
  unit: ["unit", "units"], litre: ["litre", "litres"], metre: ["metre", "metres"], carat: ["carat", "carats"],
  pairs: ["pair", "pairs"], packages: ["package", "packages"], kg: ["kg", "kg"], "m³": ["m³", "m³"], "m²": ["m²", "m²"],
  "1,000 kWh": ["thousand kWh", "thousand kWh"], "1,000 pieces": ["thousand pieces", "thousand pieces"], "1,000 litres": ["thousand litres", "thousand litres"],
};
// (the ЕТТ's own unit in Russian, "кг", "шт", "л": a unit's abbreviation reads the same for any count; with its code in
// the classifier of units beside it, "пар (715)": RF-08)
export const tariffUnitWord = (qty: number, unit: Bi): Bi => {
  const w = UNIT_COUNT[unit.en], said: Bi = w ? { en: qty === 1 ? w[0] : w[1], ...(unit.ru ? { ru: unit.ru } : {}) } : unit, code = OKEI[unit.en];
  return code ? fragment(msg("filing.unitCoded", { unit: { text: said }, code: { code } })) : said;
};

/** Checks that are the parties' and their banks' business, not customs': Sila's comparison with the credit. */
export const BANK_CHECKS = ["credit"];

/** The checks a customs post or an agency sees on a file. */
export const govChecks = (s: Shipment) => s.checks.filter((c) => !BANK_CHECKS.includes(c.key) && !SALE_CHECKS.includes(c.key));

/**
 * The signed documents attached to the declaration, in checklist order: the ones customs uses (gov.ts), never the
 * credit, the bank's papers or the agent's charges; a certificate sent again in answer to a question in place of the one
 * it replaces.
 */
/** Each document the broker attaches in the customs system, as the file it came in (the owner's «Скачать документы»,
 * m-package): a record Sila made with no file of its own (the broker's appointment) has none to give. */
export const originalsOf = (st: State, s: Shipment) => filingDocs(st, s).flatMap((doc) => doc.file?.sha256 ? [{ doc, sha256: doc.file.sha256 }] : []);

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
