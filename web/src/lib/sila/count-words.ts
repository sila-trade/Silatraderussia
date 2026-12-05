import { countOf, msg, fragment, counted } from "./msg";
import { type Bi } from "../i18n";


// Counts and dates the screens show in passing (lists, pages, searches), as functions (the owner, 5 November: every
// sentence a screen shows from data is a function in the core, the screens lay it out).

const b = (en: string, ru?: string): Bi => ({ en, ru });

export const filesWords = (n: number): Bi => countOf("file", n);
export const openFilesWords = (n: number): Bi => countOf("openFile", n);
export const sinceWords = (at: string): Bi => fragment(msg("countWords.sinceWords.1", { at: { date: at } }));
export const dueOnWords = (at: string): Bi => fragment(msg("guide.guideItemLine.4", { dueAt: { date: at } }));
/** A page of a long list: which rows, of how many. */
export const pageRangeWords = (from: number, to: number, total: number): Bi => fragment(msg("countWords.pageRangeWords.1", { from: { code: `${from}` }, to: { code: `${to}` }, total: { code: `${total}` } }));
/** A search's results. */
export const matchesForWords = (n: number, q: string): Bi => fragment(msg("countWords.matchesForWords.1", { count: counted("match", n), q: { code: `${q}` } }));
/** Files finished long ago, folded. */
export const finishedLongAgoWords = (n: number): Bi => fragment(msg("countWords.finishedLongAgoWords.1", { count: counted("moreFile", n) }));
/** Files changed earlier than those loaded, a page of which comes when asked for (AR-03). */
export const changedEarlierWords = (n: number): Bi => fragment(msg("countWords.changedEarlierWords.1", { count: counted("moreFile", n) }));
/** What a go-ahead lists as still open. */
export const stillOpenThingsWords = (n: number): Bi => b(`${n} things listed here are still open.`, `Из перечисленных пунктов еще не закрыто: ${n}.`);
/** A list cut short, and how many more. */
export const andMoreWords = (n: number): Bi => fragment(msg("countWords.andMoreWords.1", { n: { code: `${n}` } }));
/** Questions still open, of all asked. */
export const openOfWords = (open: number, total: number): Bi => fragment(msg("countWords.openOfWords.1", { open: { code: `${open}` }, total: { code: `${total}` } }));
/** Checks that found nothing, folded (after others, or alone). */
export const quietChecksWords = (n: number, more: boolean): Bi => more
  ? fragment(msg("countWords.quietChecksWords.1", { count: counted("moreCheck", n) }))
  : fragment(msg("countWords.quietChecksWords.1", { count: counted("check", n) }));
