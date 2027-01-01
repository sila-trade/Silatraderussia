import { countOf, msg, renderBi } from "./msg";
import { type Bi, owns, ruOf } from "../i18n";
import { fmtDate, fmtTime } from "../format";
import { DD_NAME } from "./diligence";
import { listsOf, notScreened } from "./kyb";
import type { DdKey, KybAlert } from "./types";

// What Sila's screening page says to its reviewer (app/admin/monitoring/page.tsx): when the parties were last screened,
// where a supplier's verification stands, what a decision on an alert or a finding does, and the sanctions lists, as
// functions of what Sila holds (the owner, 5 November: every sentence a screen shows from data is a function in the
// core, the screens lay it out).

const b = (en: string, ru?: string): Bi => ({ en, ru });

/** When the parties were last screened against the sanctions lists. */
export const lastScreenedWords = (at?: string | null): Bi => at ? b(`Last screened ${fmtDate(at, "en")}, ${fmtTime(at, "en")}`, `Последняя проверка ${fmtDate(at, "ru")}, ${fmtTime(at, "ru")}`) : notScreened(b("Not screened yet", "Проверка еще не проводилась"));
/** When a company was last screened, and the sanctions lists it was screened against. */
export const screenedOnWords = (at: string, lists: Bi): Bi => renderBi(msg("screening.screenedOnWords", { at: { text: b(fmtDate(at, "en", true), fmtDate(at, "ru", true)) }, lists: { text: lists } }));
/** A supplier's verification: rejected, asked for its papers, or its registry extract given; and when. */
export const refusedOnWords = (at: string): Bi => renderBi(msg("screening.refusedOnWords.1", { at: { date: at } }));
export const askedPapersOnWords = (at: string): Bi => renderBi(msg("screening.askedPapersOnWords.1", { at: { date: at } }));
export const gaveExtractOnWords = (at: string): Bi => renderBi(msg("screening.gaveExtractOnWords.1", { at: { date: at } }));

/** The reviewer's decision, by what it is: a due-diligence finding, clearing an alert, confirming a listing. */
export type ScreeningAct = { review: DdKey } | "clear" | "listing";
export function screeningActWords(act: ScreeningAct, org?: Bi): Bi {
  if (typeof act === "object") return b(`${DD_NAME[act.review].en}: ${org?.en ?? ""}`, `${DD_NAME[act.review].ru ?? DD_NAME[act.review].en}: ${org?.ru ?? org?.en ?? ""}`);
  if (act === "clear") return b(`Clear the alert: ${org?.en ?? ""}`, `Снять предупреждение: ${org ? ruOf(org) : ""}`);
  return b(`Confirm the listing: ${org?.en ?? ""}`, `Подтвердить включение в список: ${org ? ruOf(org) : ""}`);
}
/** What confirming a match on a list does: a flag on the record, never a suspension. */
export const listingMeansWords = (a: KybAlert): Bi =>
  renderBi(msg("screening.listingMeansWords.2", { lists: { text: listsOf(a) } }));

/** What the last screening covered, and what it raised. */
export const screenedWords = (screened: number, hits: number): Bi => b(`${screened} companies and signatories screened · ${hits} possible matches raised`, `Проверено компаний и подписантов: ${screened} · возможных совпадений: ${hits}`);
/** How many entries a sanctions list holds. */
export const listedWords = (n: number): Bi => b(`${n.toLocaleString("en")} listed`, `Записей в списке: ${n.toLocaleString("ru-RU")}`);

// A supplier's own verification (verify-company.tsx) and its matches (kyb.tsx).
/** The registry extract, given and under review; what it is; the registry it comes from. */
export const givenOnWords = (at: string): Bi => renderBi(msg("screening.givenOnWords.1", { at: { date: at } }));
export const extractFromWords = (country: string): Bi => b(`The extract from ${owns(country)} company registry, issued in the last six months.`, `Выписка из реестра юридических лиц (${country}) давностью не более шести месяцев.`);
export const registryOfWords = (country: string): Bi => renderBi(msg("screening.registryOfWords.1", { country: { code: `${country}` } }));
/** A sanctions match, on demand; the words on each side that didn't match. */
export const showMatchesWords = (n: number): Bi => b(`Show the ${n === 1 ? "match" : `${countOf("match", n).en}`}`, `Показать ${n === 1 ? "совпадение" : `${ruOf(countOf("match", n))}`}`);
export const unmatchedWords = (ours: string[], listed: string[]): Bi => b([...ours.map((w) => `${w} (ours)`), ...listed.map((w) => `${w} (listed)`)].join(" · "), [...ours.map((w) => `${w} (наши данные)`), ...listed.map((w) => `${w} (в списке)`)].join(" · "));
/** What a verified supplier changed in what verifies it, when, from where, and whether Sila is checking it. */
export const changedItsWords = (what: Bi, at: string, fromLink: boolean, checking: boolean): Bi => {
  const from = fromLink ? b("from its request link", "по ссылке на запрос") : b("in its workspace", "в своем рабочем пространстве");
  const end = checking ? b(". Sila is checking the new details.", ". Sila проверяет новые сведения.") : b(".");
  return renderBi(msg("screening.changedItsWords.1", { what: { text: what }, at: { date: at }, from: { text: from }, end: { text: end } }));
};

/** No sanctions list has any entry in Sila yet: the monitoring card says so before anything else (the owner, c21). */
export const listsNotFetched = (lists: readonly { entries: number }[]) => !lists.some((l) => l.entries > 0);
