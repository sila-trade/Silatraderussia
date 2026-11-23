import { countOf, msg, renderBi, fragment, edged } from "./msg";
import { type Bi, arN, listIn, ruOf } from "../i18n";
import type { BriefFigures } from "./brief";
import { POSTS } from "./catalog";
import { HOME } from "./home";
import type { Brief, State } from "./types";

// What the integrity brief says to the head of a post (app/customs/brief/page.tsx): its summary, the hints under its
// figures and each month's brief in one line, as functions of the brief's figures (the owner, 5 November: every
// sentence a screen shows from data is a function in the core, the screens lay it out).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });
const money = (n: number) => b(`${HOME.currency.code} ${n.toLocaleString("en-GB")}`, `${n.toLocaleString("en-GB")} ${HOME.currency.ar}`, `${HOME.currency.code} ${n.toLocaleString("ru-RU")}`);
const files = (n: number) => countOf("file", n, "of");

/** The files sent in this week, under the eight weeks' count. */
export const thisWeekWords = (n: number): Bi => fragment(msg("brief.thisWeekWords.1", { n: { code: `${n}` } }));
/** The current files customs reviewed before arrival, of all of them. */
export const reviewedOfWords = (reviewed: number, of: number): Bi => b(`${reviewed} of ${of} current files`, `${reviewed} من ${arN(of, ["ملف حالي واحد", "ملفين حاليين", "ملفات حالية", "ملفاً حالياً"])}`, `${reviewed} из ${of} текущих досье`);
/** On how many files the duty at stake rests, and from what. */
export const stakeOnWords = (staked: number): Bi => fragment(msg("brief.stakeOnWords.1", { staked: { text: files(staked) } }));

/**
 * The brief's summary, one line each: how far ahead of arrival the files came; the problems the checks found; the duty
 * at stake and why; the invoices a verified exporter signed; and the exporters whose verification is on hold.
 */
export function briefSummaryWords(st: Pick<State, "orgs">, g: BriefFigures): Bi[] {
  // (with no files, nothing to average: never "sent on the day of arrival on average" over none; audit 15 November, N14)
  if (!g.files) return [b("No files were sent in.", "لم تُرسل أي ملفات.", "Досье не поступали.")];
  const out: Bi[] = [];
  const avg = g.noticeDays;
  out.push(avg > 0 ? b(`Files were sent ${countOf("day", avg).en} before arrival on average.`, `أُرسلت الملفات قبل الوصول بمتوسط ${countOf("day", avg, "of").ar}.`, `В среднем досье отправлялись за ${ruOf(countOf("day", avg))} до прибытия.`)
    : avg < 0 ? b(`Files were sent ${countOf("day", -avg).en} after arrival on average.`, `أُرسلت الملفات بعد الوصول بمتوسط ${countOf("day", -avg, "of").ar}.`, `В среднем досье отправлялись через ${ruOf(countOf("day", -avg))} после прибытия.`)
    : b("Files were sent on the day of arrival on average.", "أُرسلت الملفات في يوم الوصول في المتوسط.", "В среднем досье отправлялись в день прибытия."));
  out.push(b(`The checks found ${countOf("docProblem", g.caught).en} before declaration.`, `كشفت الفحوص قبل البيان عن ${countOf("docProblem", g.caught, "of").ar}.`, `Проверки обнаружили до декларирования: ${ruOf(countOf("docProblem", g.caught))}.`));
  if (g.stake > 0) out.push(b(`About ${money(g.stake).en} of duty rests on ${files(g.staked).en}: invoice values well under the exports of the same goods to Russia (UN Comtrade) or under the export declaration, and duty-free origins the certificate doesn't back.`,
    `نحو ${money(g.stake).ar} من الرسوم في ${files(g.staked).ar}: قيم فواتير دون صادرات السلع نفسها إلى روسيا بكثير (UN Comtrade) أو دون بيان التصدير، ومنشأ معفى لا تُثبته الشهادة.`, `Около ${ruOf(money(g.stake))} пошлин приходится на ${ruOf(files(g.staked))}: стоимость в инвойсе значительно ниже экспорта тех же товаров в Россию (UN Comtrade) или ниже экспортной декларации, а также беспошлинное происхождение, не подтвержденное сертификатом.`));
  if (g.invoices > 0) out.push(b(`${g.signedByVerified} of ${g.invoices} invoices were signed by a verified exporter.`, `${g.signedByVerified} من ${arN(g.invoices, ["فاتورة واحدة", "فاتورتين", "فواتير", "فاتورة"])} وقّعها مصدّر موثّق.`, `${g.signedByVerified} из ${g.invoices} инвойсов подписаны проверенным экспортером.`));
  const held = g.onHold.map((id) => st.orgs[id]).filter((o) => !!o);
  if (held.length) out.push(b(`Verification on hold: ${listIn(held.map((o) => o.short.en), "en", { and: false })}, after a change Sila is checking again.`, `التوثيق معلّق: ${listIn(held.map((o) => o.short.ar), "ar", { and: false })}، بعد تغيير تعيد صلة التحقق منه.`, `Проверка приостановлена: ${listIn(held.map((o) => ruOf(o.short)), "ru", { and: false })} — после изменения Sila проверяет снова.`));
  return out;
}

/** A month's brief as Sila kept it, in one line: files sent in, problems caught, duty at stake, the post, when made. */
export function monthBriefWords(m: Pick<Brief, "figures" | "post" | "at">): Bi {
  const f = m.figures, post = POSTS[m.post]?.name ?? b(m.post, m.post);
  const stake = f.stake > 0 ? edged(fragment(msg("brief.monthBriefWords.1", { stake: { text: money(f.stake) } })), " ", "") : b("", "");
  return renderBi(msg("brief.line", { files: { n: f.files }, caught: { n: f.caught }, stake: { text: stake }, post: { text: post }, at: { date: m.at } }));
}
