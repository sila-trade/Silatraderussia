import { countOf, msg, renderBi, fragment, edged } from "./msg";
import { type Bi, listIn, ruOf } from "../i18n";
import type { BriefFigures } from "./brief";
import { POSTS } from "./catalog";
import { HOME } from "./home";
import { fmtMoney } from "../format";
import type { Brief, State } from "./types";

// What the integrity brief says to the head of a post (app/customs/brief/page.tsx): its summary, the hints under its
// figures and each month's brief in one line, as functions of the brief's figures (the owner, 5 November: every
// sentence a screen shows from data is a function in the core, the screens lay it out).

const b = (en: string, ru?: string): Bi => ({ en, ru });
const money = (n: number) => b(fmtMoney(n, HOME.currency.code, "en"), fmtMoney(n, HOME.currency.code, "ru"));
const files = (n: number) => countOf("file", n, "of");

/** The files sent in this week, under the eight weeks' count. */
export const thisWeekWords = (n: number): Bi => fragment(msg("brief.thisWeekWords.1", { n: { code: `${n}` } }));
/** The current files customs reviewed before arrival, of all of them. */
export const reviewedOfWords = (reviewed: number, of: number): Bi => b(`${reviewed} of ${of} current files`, `${reviewed} из ${of} текущих досье`);
/** On how many files the duty at stake rests, and from what. */
export const stakeOnWords = (staked: number): Bi => fragment(msg("brief.stakeOnWords.1", { staked: { text: files(staked) } }));

/**
 * The brief's summary, one line each: how far ahead of arrival the files came; the problems the checks found; the duty
 * at stake and why; the invoices a verified exporter signed; and the exporters whose verification is on hold.
 */
export function briefSummaryWords(st: Pick<State, "orgs">, g: BriefFigures): Bi[] {
  // (with no files, nothing to average: never "sent on the day of arrival on average" over none; audit 15 November, N14)
  if (!g.files) return [b("No files were sent in.", "Досье не поступало.")];
  const out: Bi[] = [];
  const avg = g.noticeDays;
  out.push(avg > 0 ? b(`Files were sent ${countOf("day", avg).en} before arrival on average.`, `В среднем досье поступали за ${ruOf(countOf("day", avg))} до прибытия товаров.`)
    : avg < 0 ? b(`Files were sent ${countOf("day", -avg).en} after arrival on average.`, `В среднем досье поступали через ${ruOf(countOf("day", -avg))} после прибытия товаров.`)
    : b("Files were sent on the day of arrival on average.", "В среднем досье поступали в день прибытия товаров."));
  out.push(b(`The checks found ${countOf("docProblem", g.caught).en} before declaration.`, `До подачи декларации проверки выявили: ${ruOf(countOf("docProblem", g.caught))}.`));
  if (g.stake > 0) out.push(b(`About ${money(g.stake).en} of duty rests on ${files(g.staked).en}: invoice values well under the exports of the same goods to Russia (UN Comtrade) or under the export declaration, and duty-free origins the certificate doesn't back.`, `Возможный недобор пошлины — около ${ruOf(money(g.stake))} по ${ruOf(files(g.staked))}: стоимость по инвойсу значительно ниже стоимости экспорта тех же товаров в Россию (UN Comtrade) или стоимости в экспортной декларации, а также преференциальное происхождение, не подтвержденное сертификатом.`));
  if (g.invoices > 0) out.push(b(`${g.signedByVerified} of ${g.invoices} invoices were signed by a verified exporter.`, `${g.signedByVerified} из ${g.invoices} инвойсов подписаны проверенным экспортером.`));
  const held = g.onHold.map((id) => st.orgs[id]).filter((o) => !!o);
  if (held.length) out.push(b(`Verification on hold: ${listIn(held.map((o) => o.short.en), "en", { and: false })}, after a change Sila is checking again.`, ruOf(o.short)), "ru", { and: false })} — после изменения Sila проверяет снова.` => `Подтверждение приостановлено: ${listIn(held.map((o) => ruOf(o.short)), "ru", { and: false })}. Сведения изменились, Sila проверяет их повторно.` => ruOf(o.short)), "ru", { and: false })} — после изменения Sila проверяет снова.`));
  return out;
}

/** A month's brief as Sila kept it, in one line: files sent in, problems caught, duty at stake, the post, when made. */
export function monthBriefWords(m: Pick<Brief, "figures" | "post" | "at">): Bi {
  const f = m.figures, post = POSTS[m.post]?.customs ?? b(m.post);
  const stake = f.stake > 0 ? edged(fragment(msg("brief.monthBriefWords.1", { stake: { text: money(f.stake) } })), " ", "") : b("");
  return renderBi(msg("brief.line", { files: { n: f.files }, caught: { n: f.caught }, stake: { text: stake }, post: { text: post }, at: { date: m.at } }));
}
