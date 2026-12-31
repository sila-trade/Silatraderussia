import { countOf, msg, renderBi, fragment, counted } from "./msg";
import { type Bi, listIn, ruOf } from "../i18n";

// What a file's record says of itself (components/ledger.tsx, on-chain.tsx): its steps, what is time-stamped and
// anchored in the public distributed ledger, and what the check in the browser found, as functions of the record (the owner,
// 5 November: every sentence a screen shows from data is a function in the core). Names come in as the reader's
// language shows them.

const b = (en: string, ru?: string): Bi => ({ en, ru });

/** The steps on the record; on a demo record, how many are time-stamped and waiting. */
export const stepsWords = (n: number): Bi => countOf("step", n);
export const stepsStampedWords = (n: number, stamped: number, waiting: number): Bi => fragment(msg("chain.stepsStampedWords.1", { waiting: { key: (waiting > 0) ? "yes" : "no" }, count: counted("step", n), stamped: { code: `${stamped}` }, waiting2: { code: `${waiting}` } }));
/** What the check in the browser found: nothing changed or removed, the events that link up and are anchored. */
export const recomputedWords = (n: number): Bi => renderBi(msg("chain.recomputedWords.1", { count: counted("step", n) }));
export const linkUpWords = (recorded: number, anchored: number, waiting: number): Bi => fragment(msg("chain.linkUpWords.1", { recorded: { code: `${recorded}` }, anchored: { code: `${anchored}` }, waiting: { code: waiting ? `${waiting}` : "" } }));
export const stepsCheckedWords = (n: number): Bi => b(`Nothing changed or removed: ${countOf("step", n).en} checked`, `Ничего не изменено и не удалено: проверено ${ruOf(countOf("step", n))}`);
/** The check in the browser passed, said in one line with its day (the owner, c28: no word of the chain on screen). */
export const unchangedWords = (at: string): Bi => renderBi(msg("chain.unchangedWords", { at: { date: at } }));
/** An eBL that came from another platform: its earlier steps are that platform's to keep. */
export const keptByIssuerWords = (firstSeq: number): Bi => renderBi(msg("chain.keptByIssuerWords.1", { firstSeq: { code: `${firstSeq - 1}` } }));

/** A delivery in the public distributed ledger: the documents, to whom. */
export const deliveredWords = (docs: string[], to: string[]): Bi => b(`${listIn(docs, "en", { things: true })} to ${listIn(to, "en")}`, `${listIn(docs, "ru", { things: true })} → ${listIn(to, "ru")}`);
/** An eBL's act on the chain, and to whom possession passed. */
export const eblActWords = (number: string | undefined, act: Bi, to?: string): Bi => fragment(msg("chain.eblActWords.1", { number: { code: number ? `${number}` : "" }, act: { text: act }, to: { code: to ? `${to}` : "" } }));
export const nextRoundWords = (n: number): Bi => fragment(msg("chain.nextRoundWords.1", { n: { code: `${n}` } }));
export const showAllWords = (n: number): Bi => renderBi(msg("chain.showAllWords.1", { n: { code: `${n}` } }));
