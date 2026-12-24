import { countOf, msg, renderBi, fragment } from "./msg";
import { type Bi, listBi, noStop, ruOf } from "../i18n";
import { fmtDate, fmtMoney } from "../format";
import { HOME } from "./home";
import { atCustoms } from "./policy";
import { clock } from "./env";
import { docOf, noticeDays, exportGaps, gateOf, goodsLines, invoiceCurrency, isOpen, originClaim, postNotice, shipped, CHECK, meant } from "./engine";
import { isApproval } from "./process";
import { dutyLine, hasRate } from "./tariff";
import type { Shipment, State } from "./types";
import { readOtherwiseWords } from "./form-reading";
import { rowDoc } from "./rows";
import { openAlerts } from "./kyb";
import { measuresFor, measureText, sidesFor } from "./agency";
import { makers, sheetDuty } from "./filing";
import { antiDumpingSaid, measureSaid } from "./regulation/antidumping";
import { daysToArrival } from "./arrival";

const b = (en: string, ru?: string): Bi => ({ en, ru });

/** The checks that are risk, not a document's own correctness: the duty-free origin claim, the export declaration, a
 * document already used on another file. Before the goods ship only these rank a file; the rest are the trade's to
 * put right, and rank it once the goods ship with them. */

/**
 * Sila's signals on a file shared with customs (research/10 A7): what its checks found, plus what an officer would
 * want to look at first. Advisory only: the decision stays in the customs system, and a signal never shows another trader's
 * file, only that a match exists.
 */
export type Level = "high" | "medium" | "low";
/** `stake`: the duty, in roubles, at stake on the signal (an invoice under the export declaration, a duty-free origin not backed) */
/** `text`: one line, for a list; `more`: what is behind it, with its legal basis, for the file; `why`: the fixed rule
 * that gave it its level, so the officer reads why it is listed where it is. */
export type Signal = { key: string; level: Level; text: Bi; why: Bi; more?: Bi; stake?: number };

const RANK: Record<Level, number> = { high: 0, medium: 1, low: 2 };

/** "1 day", "5 days"; "1 день", "5 дней" */
const count = (n: number) => countOf("day", n, "of");

/**
 * Each signal's level comes from a fixed rule, given with it (`why`): high where duty is at stake or the goods or a party
 * can't pass as they are (a duty-free claim the certificate doesn't back, a document on another file, figures that don't
 * add up, an agency's suspension, a confirmed sanctions match); medium where a check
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
    const [level, why]: [Level, Bi] = claim?.state === "fail" ? ["high", b("Because the certificate does not back the duty-free claim: the duty is at stake", "Сертификат не подтверждает беспошлинный ввоз: возможен недобор пошлины")]
      : c.state === "warn" && claim ? ["medium", b("Because the claim is not shown yet, not disproved", "Основание еще не подтверждено, но и не опровергнуто")]
        // (without a certificate, the invoice states the origin: ТК ЕАЭС ст. 108)
        : c.state === "warn" && c.key === CHECK.origin && !docOf(st, s, "COO") ? ["medium", b("Because the invoice doesn't state the goods' origin", "В инвойсе не указано происхождение товаров")]
        : c.state === "warn" ? ["medium", b("Because no certificate of origin on the file covers these goods", "Ни один сертификат о происхождении в досье не охватывает эти товары")]
        // (what the check says it is: a bar on the goods, whichever check finds it)
        : c.bars ? ["high", b("Because the law bars these goods as they stand", "Закон запрещает ввоз этих товаров в нынешнем виде")]
        : c.weighs ? [c.weighs.level, c.weighs.why]
            : stake > 0 ? ["high", b("Because duty is at stake on it", "От этого зависит сумма пошлины")]
              // (without a rate for the invoice's currency the duty at stake can't be counted: it isn't said to be none)
              : c.key === CHECK.export && !hasRate(invoiceCurrency(st, s)) ? ["medium", b("Because a check failed", "Проверка не пройдена")]
              : ["medium", b("Because a check failed, with no duty at stake on it", "Проверка не пройдена, на сумму пошлины это не влияет")];
    // a duty-free claim reads in one line; what isn't met, and why in law, is on the file
    const head = claim ? (claim.state === "fail" ? b("Duty-free origin claim not met", "Основание беспошлинного ввоза по происхождению не выполнено") : b("Duty-free origin claim not shown", "Основание беспошлинного ввоза по происхождению не подтверждено")) : undefined;
    out.push({ key: `check-${c.key}`, level, why, text: head ?? c.detail, ...(head ? { more: c.detail } : {}), ...(stake > 0 ? { stake } : {}) });
  }
  // a document whose file reads, sure, otherwise than its sender stated: the checks ran on what was stated (QA RD-02;
  // form-reading.ts readOtherwise, kept by Sila's reader as it measured the file)
  for (const i of s.checklist) {
    const d = rowDoc(st, i);
    if (!d?.fileReads?.length) continue;
    out.push({ key: `fileread-${d.id}`, level: "medium", why: renderBi(msg("signals.signalsOf.12")),
      text: fragment(msg("signals.signalsOf.11", { doc: { text: i.label }, what: { text: readOtherwiseWords(d) } })) });
  }
  // one file sent for documents of two rows (a contract sent again as the proforma): customs sees which (QA RD-15)
  const byFile = new Map<string, Map<string, Bi>>();
  for (const i of s.checklist) {
    const d = rowDoc(st, i), f = d?.file?.sha256;
    if (d && f) byFile.set(f, (byFile.get(f) ?? new Map()).set(d.id, i.label));
  }
  for (const [f, rows] of byFile) if (rows.size > 1)
    out.push({ key: `samefile-${f.slice(0, 16)}`, level: "medium", why: renderBi(msg("signals.signalsOf.14")),
      text: fragment(msg("signals.signalsOf.13", { docs: { text: listBi([...rows.values()]) } })) });
  // an agency has suspended imports of the goods
  for (const m of measuresFor(st, s).filter((x) => x.action === "ban")) {
    const o = st.orgs[m.org]?.short ?? b("An agency", "Орган");
    const t = measureText(st, m);
    out.push({ key: `measure-${m.id}`, level: "high", why: renderBi(msg("signals.signalsOf.1", { o: { text: o } })), text: fragment(msg("signals.signalsOf.2", { o: { text: o }, ref: { code: `${m.ref}` }, t: { text: t } })) });
  }
  // the supplier: only what outside sources found on it, a change in its registry nobody has cleared yet, or a sanctions
  // match Sila's reviewer confirmed (a possible match it hasn't looked at is name likeness, not a finding); how far Sila's
  // own verification of it has got is not customs' concern
  const exp = st.orgs[s.exporter];
  const confirmed = [...(exp?.kyb?.alerts ?? []), ...(exp?.alerts ?? [])].filter((x) => x.kind === "sanctions" && x.state === "confirmed");
  for (const a of exp ? [...openAlerts(exp).filter((x) => x.kind === "registry"), ...confirmed] : []) {
    const sure = a.state === "confirmed" ? b(". Sila's reviewer confirmed it", ". Проверяющий Sila это подтвердил") : b("");
    const why = a.kind === "sanctions" ? b("Because the supplier is on a sanctions list, as Sila's reviewer confirmed", "Поставщик в санкционном списке; это подтвердил проверяющий Sila")
      : b("Because the supplier's registry record changed and nobody has cleared the change", "Запись поставщика в реестре изменилась, и это изменение никто не подтвердил");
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
    if (!g.descs.some((d) => d.en === noStop(l.desc.en))) g.descs.push({ en: noStop(l.desc.en), ru: noStop(ruOf(l.desc)) });
    // (its share of the line's estimate, the tariff's duty and it being charged on the same value)
    if (est.each.length === lines.length && est.rated && x.adRub > 0) g.due += x.adRub; else g.priced = false;
    groups.set(key, g);
  }
  for (const g of groups.values()) {
    const due = g.priced ? Math.round(g.due) : 0;
    const said = antiDumpingSaid(g.ad), amount = due > 0 ? b(`. About ${fmtMoney(due, HOME.currency.code, "en")}`, `. Около ${fmtMoney(due, HOME.currency.code, "ru")}`) : b("");
    const named = listBi(g.descs, { things: true });
    out.push({ key: `antidumping-${g.hs}`, level: "medium", why: b("Because an EAEU anti-dumping duty in force covers these goods from this origin", "На эти товары из этой страны действует антидемпинговая пошлина ЕАЭС"),
      text: fragment(msg("signals.signalsOf.4", { named: { text: named }, said: { text: said, noun: true }, amount: { text: amount } })),
      more: measureSaid(g.ad.measure!, fmtDate) });
  }
  // an approval still missing close to arrival
  // (only once the arrival date is known)
  const days = daysToArrival(s.eta, now) ?? Infinity;
  const when = days < 0 ? b("the goods were due already", "товары уже должны были прибыть") : days === 0 ? b("the goods arrive today", "товары прибывают сегодня") : days === 1 ? b("the goods arrive tomorrow", "товары прибывают завтра") : fragment(msg("signals.signalsOf.7", { days: { text: count(days) } }));
  // (not when the agency has booked its inspection or sampling: the approval follows that, after arrival; nor an agency's
  // release, which it gives on the filed declaration, after arrival)
  for (const it of s.checklist) if (isApproval(it.type) && gateOf(it) === "declaration" && isOpen(it) && days <= 7 && !sidesFor(st, s, it).some((x) => x.side.booked)) {
    out.push({ key: `approval-${it.type}`, level: "medium", why: b("Because the approval is still missing within 7 days of arrival", "До прибытия 7 дней, а разрешения все еще нет"),
      text: fragment(msg("signals.signalsOf.8", { label: { text: it.label }, when: { text: when } })) });
  }
  // less notice than the post's head asks for
  const want = postNotice(st, s.post);
  const notice = noticeDays(s) ?? Infinity;
  if (want && atCustoms(s) && notice < want) out.push({ key: "notice", level: "low", why: b("Because it is about notice only, not the goods or their documents", "Речь только о сроке уведомления, а не о товарах или документах"), text: notice > 0 ? renderBi(msg("signals.signalsOf.9", { notice: { text: count(notice) }, want: { text: count(want) } })) : renderBi(msg("signals.signalsOf.10", { want: { text: count(want) } })) });
  return out.sort((a, c) => RANK[a.level] - RANK[c.level]);
}

/** The duty at stake across a file's signals, in roubles. */
export const dutyAtStake = (sig: Signal[]) => Math.round(sig.reduce((a, x) => a + (x.stake ?? 0), 0));

/** How much a file needs an officer's attention: its highest signal. */
export const attentionOf = (signals: Signal[]): Level | undefined => signals[0]?.level;
