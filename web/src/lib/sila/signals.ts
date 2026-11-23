import { countOf, msg, renderBi, fragment } from "./msg";
import { type Bi, listBi, noStop, ruOf } from "../i18n";
import { fmtDate } from "../format";
import { HOME } from "./home";
import { atCustoms } from "./policy";
import { clock } from "./env";
import { docOf, noticeDays, exportGaps, gateOf, goodsLines, invoiceCurrency, isOpen, land, originClaim, postNotice, shipped, shippedInvoice, stakeRate, withOrigin, CHECK, meant } from "./engine";
import { isApproval } from "./process";
import { dutyLine, hasRate, lineOf } from "./tariff";
import type { Line, Shipment, State } from "./types";
import { openAlerts } from "./kyb";
import { measuresFor, measureText, sidesFor } from "./agency";
import { FAR_ABOVE, LOOK_CLOSELY, lineKg, priceStand, valuationOf, valuationText, yearsSaid } from "./valuation";
import { makers, sheetDuty } from "./filing";
import { antiDumpingSaid, measureSaid } from "./regulation/antidumping";
import { customsValue, valueUplift } from "./value";
import { daysToArrival } from "./arrival";

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/** The checks that are risk, not a document's own correctness: the duty-free origin claim, the export declaration, a
 * document already used on another file. Before the goods ship only these rank a file; the rest are the trade's to
 * put right, and rank it once the goods ship with them. */

/**
 * Sila's signals on a file shared with customs (research/10 A7): what its checks found, plus what an officer would
 * want to look at first. Advisory only: the decision stays in the customs system, and a signal never shows another trader's
 * file, only that a match exists.
 */
export type Level = "high" | "medium" | "low";
/** `stake`: the duty, in roubles, a value well under the exports of the same goods to Russia would carry */
/** `text`: one line, for a list; `more`: what is behind it, with its legal basis, for the file; `why`: the fixed rule
 * that gave it its level, so the officer reads why it is listed where it is. */
export type Signal = { key: string; level: Level; text: Bi; why: Bi; more?: Bi; stake?: number };

const RANK: Record<Level, number> = { high: 0, medium: 1, low: 2 };

/** "1 day", "5 days"; "يوم واحد", "يومين", "5 أيام", "12 يوماً" */
const count = (n: number) => countOf("day", n, "of");

/**
 * What a line's value is compared at: its share of the file's CIF value, as customs values it and as the benchmarks
 * are; none until that value is complete (an FOB or EXW price waits for its freight invoice).
 */
export function cifUplift(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment): number | undefined {
  const v = customsValue(st, s);
  return v.complete && v.rated ? valueUplift(v) : undefined;
}

/**
 * The invoice's lines as the value checks weigh them: a line that gives no net weight of its own takes it from the
 * packing list's line for the same goods (the same tariff line, else the same description), as the signed packing list
 * states it. A line the packing list can't place stays without one.
 */
export function weighedLines(st: Pick<State, "docs">, s: Shipment): Line[] {
  // (of an invoice shipped in parts, the part this file carries: none until its packing list says which)
  // (each line with its origin: the certificate of origin's where the invoice gives none, engine.ts withOrigin)
  const given = shippedInvoice(st, s)?.lines, inv = given ? withOrigin(st, s, given) : [], pl = docOf(st, s, "PL")?.lines ?? [];
  const hs6 = (x: Line) => x.hs.replace(/\D/g, "").slice(0, 6);
  const key = (x: Line) => x.desc.en.trim().toLowerCase();
  return inv.map((l) => {
    if (lineKg(l)) return l;
    const same = pl.filter((p) => p.netKg && hs6(p) && hs6(p) === hs6(l));
    const match = same.length === 1 ? same[0] : pl.find((p) => p.netKg && key(p) === key(l));
    return match ? { ...l, netKg: match.netKg } : l;
  });
}

/**
 * Why a line has no reference price: Comtrade has none for the product from the line's country or from any (the only
 * answer that says so), the last try to fetch one failed, or it isn't fetched yet. Without the server's states (the
 * demo, its own table), a missing price is one Comtrade doesn't have.
 */
function noBenchmark(st: Pick<State, "benchmarkStates">, hs6: string, origin: string, from: Bi): Bi {
  const states = st.benchmarkStates;
  const each = [`${hs6}-${origin}`, `${hs6}-WLD`].map((k) => states?.[k]);
  if (!states || each.every((x) => x?.state === "none"))
    return b(`No reference price: no country's export statistics (UN Comtrade) price exports of HS ${hs6} to Russia, from ${from.en} or from anywhere`, `لا سعر مرجعي: لا تذكر إحصاءات الصادرات (UN Comtrade) صادرات مسعّرة من الرمز ${hs6} إلى روسيا، لا من ${from.ar} ولا من أي دولة`, `Нет справочной цены: в статистике экспорта (UN Comtrade) нет поставок HS ${hs6} в Россию с ценой — ни из страны «${ruOf(from)}», ни из других стран`);
  const failed = each.find((x): x is { state: "failed"; at: string } => x?.state === "failed");
  if (failed) return b(`No reference price yet: UN Comtrade couldn't be reached for HS ${hs6} on ${fmtDate(failed.at, "en")}; Sila tries again`, `لا سعر مرجعي بعد: تعذّر الوصول إلى UN Comtrade للرمز ${hs6} في ${fmtDate(failed.at, "ar")}، وتعيد صلة المحاولة`, `Справочной цены пока нет: UN Comtrade был недоступен для HS ${hs6} ${fmtDate(failed.at, "ru")}; Sila повторит запрос`);
  return b(`No reference price yet: the prices of exports of HS ${hs6} to Russia are being fetched from UN Comtrade`, `لا سعر مرجعي بعد: يجري جلب أسعار صادرات الرمز ${hs6} إلى روسيا من UN Comtrade`, `Справочной цены пока нет: цены экспорта HS ${hs6} в Россию загружаются из UN Comtrade`);
}

/** One comparison of a declared value: what it found (in line, or under the level worth a close look), or why there was none. */
export type ValueFinding = { state: "ok" | "warn" | "bad" | "none"; text: Bi; stake?: number };

/**
 * What Sila compared the declared value with, line by line, as customs reads it on the file: the prices of exports to Russia
 * for the product from that country (UN Comtrade), and the export declaration. Each says what it found, or why there was
 * nothing to compare with, so the officer sees what was checked, not only what was flagged. Advisory: the customs value
 * is decided in the customs system (WTO Valuation Agreement).
 */
export function valueReview(st: State, s: Shipment) {
  const inv = docOf(st, s, "INV");
  if (!inv?.lines?.length) return undefined;
  const currency = invoiceCurrency(st, s), uplift = cifUplift(st, s), cv = customsValue(st, s);
  const n = (x: number) => x.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money = (x: number) => b(`${HOME.currency.code} ${n(x)}`, `${n(x)} ${HOME.currency.ar}`, `${n(x)} ${HOME.currency.ar}`);
  // (duty at stake in whole roubles, as the card's heading says it: one figure on the screen)
  const whole = (x: number) => { const v = Math.round(x).toLocaleString("en-GB"); return b(`${HOME.currency.code} ${v}`, `${v} ${HOME.currency.ar}`, `${v} ${HOME.currency.ar}`); };
  const exported = exportGaps(st, s);
  const priced = new Set(exported?.under.map((g) => g.hs) ?? []);
  const rateOf = stakeRate(st, s);
  const lines = weighedLines(st, s).map((l: Line) => {
    const hs6 = l.hs.replace(/\D/g, "").slice(0, 6);
    const from = land(l.origin);
    let bench: ValueFinding;
    // (why there's no CIF price to compare, as the value itself says: its freight still owed, or a currency without an
    // exchange rate; manual run 2, 15 November, read "once the freight invoice is in" with the freight invoice in)
    if (uplift === undefined) bench = { state: "none", text: !cv.complete ? b("Compared once the freight invoice is in: the benchmark is a CIF price", "يُقارن حين تصل فاتورة الشحن: السعر المرجعي سعر CIF", "Сравнивается после поступления инвойса за фрахт: эталон — цена CIF")
      : b("No exchange rate for one of the file's currencies, so no CIF price to compare", "لا سعر صرف لإحدى عملات الملف، فلا سعر CIF للمقارنة", "Нет курса для одной из валют досье, поэтому нет цены CIF для сравнения") };
    else if (!hasRate(l.currency ?? currency)) bench = { state: "none", text: b(`No exchange rate for ${l.currency ?? currency}`, `لا سعر صرف لعملة ${l.currency ?? currency}`, `Нет курса для ${l.currency ?? currency}`) };
    else if (!lineKg(l)) bench = { state: "none", text: b("No net weight on the invoice or packing list line to compare a price per kilo", "لا وزن صافياً في بند الفاتورة أو قائمة التعبئة لمقارنة السعر للكيلو", "В строке инвойса или упаковочного листа нет веса нетто для сравнения цены за килограмм") };
    else {
      // (far above it is weighed on the measure kinder to the trader that way, as its signal is)
      const terms = { currency: l.currency ?? currency, uplift, rate: rateOf(l) }, under = valuationOf(l, terms, st.benchmarks);
      const v = under && under.ratio > FAR_ABOVE ? valuationOf(l, terms, st.benchmarks, "over") ?? under : under;
      if (!v) bench = { state: "none", text: noBenchmark(st, hs6, l.origin, from) };
      else {
        const stand = priceStand(v.ratio), state = stand.state, pct = Math.round(v.ratio * 100);
        // (from every country where the line's own has no price)
        const src = v.world ? fragment(msg("signals.valueReview.1", { from: { text: from } })) : from;
        // where it stands first, then the two prices it rests on; duty-free goods have no duty at stake however low
        const free = lineOf(l.hs)?.rate === 0 && v.ratio < LOOK_CLOSELY ? b(". No duty at stake: the goods are duty-free", ". لا رسوم معرّضة للخطر: البضاعة معفاة من الرسوم", ". Пошлины под риском нет: товары беспошлинные") : b("", "");
        const at = b(`${stand.word.en}: ${pct}% of it. Declared ${money(v.declared).en} ${v.per.en}; exports to Russia from ${src.en}: ${money(v.benchmark).en} ${v.per.en} (UN Comtrade, ${yearsSaid(v.years).en}, FOB)${free.en}`,
          `${stand.word.ar}: ${pct}% منه. المصرّح به ${money(v.declared).ar} ${v.per.ar}؛ الصادرات إلى روسيا من ${src.ar}: ${money(v.benchmark).ar} ${v.per.ar} (UN Comtrade، ${yearsSaid(v.years).ar}، FOB)${free.ar}`,
          `${ruOf(stand.word)}: ${pct}% от нее. Заявлено ${ruOf(money(v.declared))} ${ruOf(v.per)}; экспорт в Россию из: ${ruOf(src)} — ${ruOf(money(v.benchmark))} ${ruOf(v.per)} (UN Comtrade, ${ruOf(yearsSaid(v.years))}, FOB)${ruOf(free)}`);
        // the export declaration, when it prices the line, gives the duty at stake instead
        const stake = state !== "ok" && !priced.has(hs6) && v.stake > 0 ? v.stake : undefined;
        bench = { state, text: stake ? fragment(msg("signals.valueReview.3", { at: { text: at }, stake: { text: whole(stake) } })) : at, ...(stake ? { stake } : {}) };
      }
    }
    return { line: l, bench };
  });
  const exportStake = Math.round((exported?.under.reduce((a, g) => a + g.stake, 0) ?? 0) * 1000) / 1000;
  const exportFinding: ValueFinding = !exported ? { state: "none", text: b("Not on the file", "ليس في الملف", "Нет в досье") }
    : exported.under.length ? { state: "bad", text: b(`The invoice is lower than the export declaration ${exported.doc.number}${exportStake ? `: about ${whole(exportStake).en} of duty at stake` : ""}`, `الفاتورة أقل من بيان التصدير ${exported.doc.number}${exportStake ? `: نحو ${whole(exportStake).ar} من الرسوم معرّضة للخطر` : ""}`, `Инвойс ниже экспортной декларации ${exported.doc.number}${exportStake ? `: под риском около ${ruOf(whole(exportStake))} пошлины` : ""}`), ...(exportStake ? { stake: exportStake } : {}) }
      : { state: "ok", text: renderBi(msg("signals.valueReview.5", { number: { code: `${exported.doc.number}` } })) };
  const stake = Math.round((lines.reduce((a, x) => a + (x.bench.stake ?? 0), 0) + exportStake) * 1000) / 1000;
  return { lines, export: exportFinding, stake };
}

/**
 * Each signal's level comes from a fixed rule, given with it (`why`): high where duty is at stake or the goods or a party
 * can't pass as they are (a duty-free claim the certificate doesn't back, a document on another file, figures that don't
 * add up, an agency's suspension, a confirmed sanctions match, a value under the post's level); medium where a check
 * failed with nothing at stake, a claim isn't shown yet, or an approval is still missing close to arrival; low for notice.
 */
export function signalsOf(st: State, s: Shipment, now = clock()): Signal[] {
  const out: Signal[] = [];
  // what the checks found; a duty-free origin that isn't backed, or an invoice under the export declaration, with the
  // duty at stake
  const exported = exportGaps(st, s);
  for (const c of s.checks.map(meant)) {
    // (a duty-free origin sold out of a free zone is worth a check even when the check only warns)
    if (c.state !== "fail" && !(c.state === "warn" && c.warnSignals)) continue;
    // (a ban is told below, measure by measure, with the body that decided it; the check against the credit is the
    // parties' and their banks', on a document customs doesn't see)
    if (c.apart || c.parties) continue;
    // (a bar on the goods is told from the start, as soon as the file's codes and invoice show it)
    if (!shipped(s) && !c.early && !c.bars) continue;
    // (an origin flag is the duty-free claim's, goods no certificate of origin covers, or an invoice not stating the origin)
    const found = c.key === CHECK.origin ? originClaim(st, s) : undefined;
    const claim = found?.state === "fail" || found?.state === "warn" ? found : undefined;
    const stake = claim ? claim.stake : c.key === CHECK.export ? Math.round((exported?.under.reduce((a, g) => a + g.stake, 0) ?? 0) * 1000) / 1000 : 0;
    // a duty-free claim the certificate doesn't back weighs as a failed check, though it only flags
    const [level, why]: [Level, Bi] = claim?.state === "fail" ? ["high", b("Because the certificate does not back the duty-free claim: the duty is at stake", "لأن الشهادة لا تُثبت الإعفاء المطلوب: الرسوم معرّضة للخطر", "Потому что сертификат не подтверждает беспошлинный ввоз: пошлина под риском")]
      : c.state === "warn" && claim ? ["medium", b("Because the claim is not shown yet, not disproved", "لأن الإعفاء لم يُثبت بعد، ولم يُنفَ", "Потому что основание еще не подтверждено, но и не опровергнуто")]
        // (without a certificate, the invoice states the origin: ТК ЕАЭС ст. 108)
        : c.state === "warn" && c.key === CHECK.origin && !docOf(st, s, "COO") ? ["medium", b("Because the invoice doesn't state the goods' origin", "لأن الفاتورة لا تذكر منشأ البضاعة", "Потому что в инвойсе не указано происхождение товаров")]
        : c.state === "warn" ? ["medium", b("Because no certificate of origin on the file covers these goods", "لأن هذه البضائع لا تغطيها شهادة منشأ في الملف", "Потому что ни один сертификат о происхождении в досье не охватывает эти товары")]
        // (what the check says it is: a bar on the goods, whichever check finds it)
        : c.bars ? ["high", b("Because the law bars these goods as they stand", "لأن القانون يمنع هذه البضاعة كما هي", "Потому что закон запрещает эти товары в нынешнем виде")]
        : c.weighs ? [c.weighs.level, c.weighs.why]
            : stake > 0 ? ["high", b("Because duty is at stake on it", "لأن الرسوم معرّضة للخطر بسببه", "Потому что по нему под риском пошлина")]
              // (without a rate for the invoice's currency the duty at stake can't be counted: it isn't said to be none)
              : c.key === CHECK.export && !hasRate(invoiceCurrency(st, s)) ? ["medium", b("Because a check failed", "لأن فحصاً لم يُجتز", "Потому что проверка не пройдена")]
              : ["medium", b("Because a check failed, with no duty at stake on it", "لأن فحصاً لم يُجتز، دون رسوم معرّضة للخطر", "Потому что проверка не пройдена, без пошлины под риском")];
    // a duty-free claim reads in one line; what isn't met, and why in law, is on the file
    const head = claim ? (claim.state === "fail" ? b("Duty-free origin claim not met", "لم يثبت الإعفاء بالمنشأ", "Основание беспошлинного ввоза по происхождению не выполнено") : b("Duty-free origin claim not shown", "الإعفاء بالمنشأ غير مُثبت", "Основание беспошлинного ввоза по происхождению не подтверждено")) : undefined;
    out.push({ key: `check-${c.key}`, level, why, text: head ?? c.detail, ...(head ? { more: c.detail } : {}), ...(stake > 0 ? { stake } : {}) });
  }
  // an agency has suspended imports of the goods
  for (const m of measuresFor(st, s).filter((x) => x.action === "ban")) {
    const o = st.orgs[m.org]?.short ?? b("An agency", "جهة", "Орган");
    const t = measureText(st, m);
    out.push({ key: `measure-${m.id}`, level: "high", why: renderBi(msg("signals.signalsOf.1", { o: { text: o } })), text: fragment(msg("signals.signalsOf.2", { o: { text: o }, ref: { code: `${m.ref}` }, t: { text: t } })) });
  }
  // the supplier: only what outside sources found on it, a change in its registry nobody has cleared yet, or a sanctions
  // match Sila's reviewer confirmed (a possible match it hasn't looked at is name likeness, not a finding); how far Sila's
  // own verification of it has got is not customs' concern
  const exp = st.orgs[s.exporter];
  const confirmed = [...(exp?.kyb?.alerts ?? []), ...(exp?.alerts ?? [])].filter((x) => x.kind === "sanctions" && x.state === "confirmed");
  for (const a of exp ? [...openAlerts(exp).filter((x) => x.kind === "registry"), ...confirmed] : []) {
    const sure = a.state === "confirmed" ? b(". Sila's reviewer confirmed it", ". أكّده مراجع صلة", ". Проверяющий Sila это подтвердил") : b("", "");
    const why = a.kind === "sanctions" ? b("Because the supplier is on a sanctions list, as Sila's reviewer confirmed", "لأن المورد مدرج في قائمة عقوبات، كما أكّد مراجع صلة", "Потому что поставщик в санкционном списке, что подтвердил проверяющий Sila")
      : b("Because the supplier's registry record changed and nobody has cleared the change", "لأن سجل المورد التجاري تغيّر ولم يُراجع التغيير أحد", "Потому что запись поставщика в реестре изменилась, и никто не одобрил это изменение");
    out.push({ key: `supplier-${a.id}`, level: "high", why, text: fragment(msg("signals.signalsOf.3", { exp: { text: exp!.short }, text: { text: a.text, noun: true }, sure: { text: sure } })) });
  }
  // an EAEU anti-dumping duty in force on the goods, from the file's codes and origin as soon as it opens, well before the
  // declaration: its rate, whose rate it is and the decision, and its amount once the invoice gives the value
  // (regulation/antidumping.ts)
  // (one signal per code and rate, every line under it named and its duty counted: manual run M8, 13 November, two lines
  // under one code each counted only the first, RUB 2,458 where the measure took about 3,686)
  const lines = goodsLines(st, s), est = sheetDuty(st, s), who = makers(st, s);
  const groups = new Map<string, { hs: string; ad: NonNullable<ReturnType<typeof dutyLine>["antiDumping"]>; descs: Bi[]; due: number; priced: boolean }>();
  for (const [i, l] of lines.entries()) {
    const x = est.each.length === lines.length ? est.each[i] : dutyLine(l, { currency: invoiceCurrency(st, s) }, false, who(l, i));
    const ad = x.antiDumping, m = ad?.measure;
    if (!ad || !m) continue;
    const key = `${l.hs}|${ad.rate}`, g = groups.get(key) ?? { hs: l.hs, ad, descs: [], due: 0, priced: true };
    if (!g.descs.some((d) => d.en === noStop(l.desc.en))) g.descs.push({ en: noStop(l.desc.en), ar: noStop(l.desc.ar), ru: noStop(ruOf(l.desc)) });
    // (its share of the line's estimate, the tariff's duty and it being charged on the same value)
    if (est.each.length === lines.length && est.rated && x.rub > 0) g.due += (x.rub * ad.rate) / (x.rate + ad.rate); else g.priced = false;
    groups.set(key, g);
  }
  for (const g of groups.values()) {
    const due = g.priced ? Math.round(g.due) : 0;
    const said = antiDumpingSaid(g.ad), amount = due > 0 ? b(`. About ${HOME.currency.code} ${due.toLocaleString("en-GB")}`, `. نحو ${due.toLocaleString("en-GB")} ${HOME.currency.ar}`, `. Около ${HOME.currency.code} ${due.toLocaleString("ru-RU")}`) : b("", "");
    const named = listBi(g.descs, { things: true });
    out.push({ key: `antidumping-${g.hs}`, level: "medium", why: b("Because an EAEU anti-dumping duty in force covers these goods from this origin", "لأن رسماً سارياً لمكافحة الإغراق في الاتحاد يشمل هذه البضاعة من هذا المنشأ", "Поскольку на эти товары из этой страны действует антидемпинговая пошлина ЕАЭС"),
      text: fragment(msg("signals.signalsOf.4", { named: { text: named }, said: { text: said, noun: true }, amount: { text: amount } })),
      more: measureSaid(g.ad.measure!, fmtDate) });
  }
  // the invoice's values against the exports of the same product to Russia from the same country, under the one level: the
  // duty at stake (not for a product the export declaration already prices: that is the stronger evidence)
  const priced = new Set(exported?.under.map((g) => g.hs) ?? []);
  const uplift = cifUplift(st, s), level = LOOK_CLOSELY, pct = Math.round(level * 100), rateOf = stakeRate(st, s);
  const whose = b("the level of the EU's published method", "وهو مستوى الطريقة المنشورة للاتحاد الأوروبي", "уровень по опубликованной методике ЕС");
  for (const l of uplift === undefined ? [] : weighedLines(st, s)) {
    const at = { currency: l.currency ?? invoiceCurrency(st, s), uplift, rate: rateOf(l) };
    // far above them, more than three times their price on the measure kinder to the trader, whatever the duty: medium,
    // nothing being at stake; what it means is customs' to judge (the owner, 30 October)
    const over = valuationOf(l, at, st.benchmarks, "over");
    // (never on samples of no commercial value: nothing is paid that the value could move; manual run M7, F74)
    if (over && over.ratio > FAR_ABOVE && s.payment !== "ncv") out.push({ key: `overvalue-${l.hs}`, level: "medium", why: renderBi(msg("signals.signalsOf.5", { fARABOVE: { code: `${FAR_ABOVE}` } })), text: valuationText(l, over) });
    if (priced.has(l.hs.replace(/\D/g, "").slice(0, 6))) continue;
    const v = valuationOf(l, at, st.benchmarks);
    // (nothing at stake, duty-free goods included: no signal. Comtrade's prices, by six-digit code and per kilo, are too
    // coarse to say goods are other than declared: the owner, 30 October)
    if (!v || v.ratio >= level || v.stake <= 0) continue;
    out.push({ key: `valuation-${l.hs}`, level: "high", why: renderBi(msg("signals.signalsOf.6", { pct: { code: `${pct}` }, whose: { text: whose } })), text: valuationText(l, v), stake: v.stake });
  }
  // an approval still missing close to arrival
  // (only once the arrival date is known)
  const days = daysToArrival(s.eta, now) ?? Infinity;
  const when = days < 0 ? b("the goods were due already", "وقد حلّ موعد وصول البضاعة", "товары уже должны были прибыть") : days === 0 ? b("the goods arrive today", "والبضاعة تصل اليوم", "товары прибывают сегодня") : days === 1 ? b("the goods arrive tomorrow", "والبضاعة تصل غداً", "товары прибывают завтра") : fragment(msg("signals.signalsOf.7", { days: { text: count(days) } }));
  // (not when the agency has booked its inspection or sampling: the approval follows that, after arrival; nor an agency's
  // release, which it gives on the filed declaration, after arrival)
  for (const it of s.checklist) if (isApproval(it.type) && gateOf(it) === "declaration" && isOpen(it) && days <= 7 && !sidesFor(st, s, it).some((x) => x.side.booked)) {
    out.push({ key: `approval-${it.type}`, level: "medium", why: b("Because the approval is still missing within 7 days of arrival", "لأن الموافقة ما زالت ناقصة قبل الوصول بسبعة أيام أو أقل", "Потому что разрешения все еще нет за 7 дней до прибытия"),
      text: fragment(msg("signals.signalsOf.8", { label: { text: it.label }, when: { text: when } })) });
  }
  // less notice than the post's head asks for
  const want = postNotice(st, s.post);
  const notice = noticeDays(s) ?? Infinity;
  if (want && atCustoms(s) && notice < want) out.push({ key: "notice", level: "low", why: b("Because it is about notice only, not the goods or their documents", "لأنه يتعلق بالإشعار فقط، لا بالبضاعة ولا بمستنداتها", "Потому что речь только о сроке уведомления, а не о товарах или документах"), text: notice > 0 ? renderBi(msg("signals.signalsOf.9", { notice: { text: count(notice) }, want: { text: count(want) } })) : renderBi(msg("signals.signalsOf.10", { want: { text: count(want) } })) });
  return out.sort((a, c) => RANK[a.level] - RANK[c.level]);
}

/** The duty at stake across a file's signals, in roubles. */
export const dutyAtStake = (sig: Signal[]) => Math.round(sig.reduce((a, x) => a + (x.stake ?? 0), 0));

/** How much a file needs an officer's attention: its highest signal. */
export const attentionOf = (signals: Signal[]): Level | undefined => signals[0]?.level;
