import { countOf, msg, renderBi, fragment, type RefOf } from "./msg";
import { DOC } from "./catalog";
import { bodyName } from "./law";
import { REQUIREMENT } from "./regulation/requirements";
import { type Bi, upperFirst, listIn, ruOf } from "../i18n";


// What the rules library says (regulation.tsx, circulars.tsx, law-corpus.tsx, kb.tsx): what the regulation watcher read
// and found, a circular as recorded, the instruments held, and a tariff line's duty, as functions of what Sila holds
// (the owner, 5 November: every sentence a screen shows from data is a function in the core, the screens lay it out).
// Names come in as the reader's language shows them.

const b = (en: string, ru?: string): Bi => ({ en, ru });
const list = (xs: Bi[]) => b(listIn(xs.map((x) => x.en), "en", { and: false }), listIn(xs.map((x) => ruOf(x)), "ru", { and: false }));

/** How many lines of a source changed, and how many more are left at the source. */
export const linesChangedWords = (n: number): Bi => n === 1 ? b("1 line changed", "Изменена 1 строка") : b(`${countOf("tariffLine", n).en} changed`, `Изменено: ${ruOf(countOf("tariffLine", n))}`);
export const moreAtSourceWords = (n: number): Bi => fragment(msg("watch.moreAtSourceWords.1", { n: { code: `${n}` } }));
/** The sources in one line: how many, when last read, how many couldn't be read (the owner, c13: the list on demand). */
export const sourcesSummaryWords = (sources: readonly { checked?: string | null; error?: string | null }[]): Bi => {
  const at = sources.map((x) => x.checked).filter((x): x is string => !!x).sort().at(-1), errors = sources.filter((x) => !!x.error).length;
  return at ? renderBi(msg("watch.sourcesSummary", { n: { n: sources.length }, at: { date: at }, errors: { n: errors } }))
    : renderBi(msg("watch.sourcesNotRead", { n: { n: sources.length } }));
};
/** How often the watcher reads its sources (every N hours, or days, or a day, or a week). */
export function readEveryWords(hours: number): Bi {
  const every = hours % 24 === 0
    ? (hours === 24 ? b("every day", "каждый день") : hours === 168 ? b("every week", "каждую неделю") : b(`every ${hours / 24} days`, `раз в ${hours / 24} дн.`))
    : b(`every ${hours} hours`, `раз в ${hours} ч`);
  return renderBi(msg("watch.readEveryWords.1", { every: { text: every } }));
}
/** A free trade regime whose cited act the corpus read after the regime was last checked (CW-10). */
export const staleRegimeWords = (r: { regime: string; law: string; read: string; revised: string }): Bi => fragment(msg("watch.staleRegimeWords.1", { regime: { code: r.regime }, law: { code: r.law }, read: { code: r.read }, revised: { code: r.revised } }));
/** What a read found: the sources that changed, and those that couldn't be read. */
export const readFoundWords = (changed: number, failed: number): Bi => {
  const c = changed ? fragment(msg("watch.readFoundWords.1", { changed: { code: `${changed}` } })) : b("Nothing changed", "Изменений нет");
  return failed ? fragment(msg("watch.readFoundWords.2", { c: { text: c }, failed: { code: `${failed}` } })) : c;
};
/** What the reviewer decided on a change: no change to the rules, a ban recorded, or the rules it touches. */
export const changeDecidedWords = (state: string, note?: string, rules: string[] = []): Bi => state === "no_change" ? b("no change to the rules", "правила не изменились")
  : state === "measure" ? fragment(msg("watch.changeDecidedWords.1", { note: { code: `${note ?? ""}` } }))
  : b(`rules ${listIn(rules, "en", { and: false })}`, `правила ${listIn(rules, "ru", { and: false })}`);

/** A circular as read: what it lifts, or the measure, goods, origins and hazard. */
export const liftsWords = (refs: string[]): Bi => b(`lifts ${listIn(refs, "en", { and: false })}`, `снимает ${listIn(refs, "ru", { and: false })}`);
export const fromCountriesWords = (countries: Bi[]): Bi => fragment(msg("bank.collectionStepsWords.9", { owner: { text: list(countries) } }));
export const couldntReadWords = (fields: Bi[]): Bi => renderBi(msg("watch.couldntReadWords.1", { fields: { text: list(fields) } }));
export const removeCountryWords = (country: Bi): Bi => renderBi(msg("watch.removeCountryWords.1", { country: { text: country } }));
export const liftingCircularWords = (body: string): Bi => fragment(msg("watch.liftingCircularWords.1", { body: { code: `${body}` } }));

/** The instruments the corpus holds article by article, and the rest cited from their publisher. */
export const withDepartmentsWords = (n: number): Bi => renderBi(msg("watch.withDepartmentsWords.1", { n: { code: `${n}` } }));
export const instrumentsHeldWords = (n: number): Bi => fragment(msg("watch.instrumentsHeldWords.1", { n: { code: `${n}` } }));
export const heldWords = (n: number): Bi => fragment(msg("watch.heldWords.1", { n: { code: `${n}` } }));
export const agencyCodesWords = (codes: (string | number)[]): Bi => b(`Agency code ${listIn(codes, "en", { and: false })}`, `Код органа ${listIn(codes, "ru", { and: false })}`);
export const requirementsWords = (n: number): Bi => fragment(msg("watch.requirementsWords.1", { n: { code: `${n}` } }));
export const latestWords = (at: string): Bi => renderBi(msg("watch.latestWords.1", { at: { date: at } }));

/** A code that isn't a line of the tariff; a line's specific duty. */
export const notALineWords = (code: string): Bi => fragment(msg("watch.notALineWords.1", { code: { code: `${code}` } }));
export const specificDutyWords = (note: string): Bi => renderBi(msg("watch.specificDutyWords.1", { note: { code: `${note}` } }));

/** A law's item numbers cited, and a law cited as a whole. */
export const itemsWords = (items: (string | number)[]): Bi => b(`item ${listIn(items, "en", { and: false })}`, `п. ${listIn(items, "ru", { and: false })}`);
export const citedWholeWords = (n: number): Bi => renderBi(msg("watch.citedWholeWords.1", { n: { code: `${n}` } }));
/** A text held as adopted, which the decisions it lists have amended since: which wording the panel shows, and where the wording in force is (L1-07). */
export const adoptedWordingWords = (n: number): Bi => renderBi(msg("watch.adoptedWordingWords.1", { n: { code: `${n}` } }));
/** The open files a measure reaches (more than one). */
export const measureReachesWords = (n: number): Bi => b(`${countOf("openFile", n).en} ${n === 1 ? "has these goods: it shows the measure, and its importer and broker are told" : "have these goods: each shows the measure, and their importers and brokers are told"}.`, `${n === 1 ? "Эти товары есть в одном открытом досье: в нем показана мера, а импортер и таможенный представитель по досье получают уведомление" : `Эти товары есть в открытых досье (${n}): в каждом показана мера, а импортеры и таможенные представители по этим досье получают уведомление`}.`);
/** A tariff line's ad valorem duty; removing a code; how many codes. */
export const rateDutyWords = (rate: number): Bi => fragment(msg("watch.rateDutyWords.1", { rate: { n: rate } }));
export const removeCodeWords = (code: string): Bi => renderBi(msg("watch.removeCodeWords.1", { code: { code: `${code}` } }));
/** A duty exemption: the industrial certificate's lines, or the body that decides it, sending it to the customs system. */
export const bodyDecidesWords = (body: Bi): Bi => b(`${upperFirst(body.en)} decides it and sends it to the customs system. Give its reference: your broker claims it on the declaration.`, `${upperFirst(ruOf(body))} принимает решение и направляет его в таможенную систему. Укажите номер решения, и таможенный представитель заявит освобождение в декларации.`);

/** why a source's last download failed, in words (lib/get.ts and screening.ts say it for the log): who didn't answer,
 * or what came back; never the network library's own code */
export function fetchErrorWords(e: string): RefOf["msg"] {
  const n = (v: number) => ({ n: v });
  const host = /(?:from|after \d+ ms:) ([\w.-]+)|(?:ECONNREFUSED|ECONNRESET|EHOSTUNREACH|ENETUNREACH|ENOTFOUND|EAI_AGAIN|ETIMEDOUT) ([\w.-]+)/.exec(e), h = { code: host?.[1] ?? host?.[2] ?? "—" };
  const cut = /only (\d+) listed \(was (\d+)\)/.exec(e), status = /^(\d{3}) from |^HTTP (\d{3})| answered (\d{3})/.exec(e);
  if (cut) return { msg: msg("ops.fetchError.cut", { n: n(Number(cut[1])), was: n(Number(cut[2])) }) };
  if (status) return { msg: msg("ops.fetchError.status", { code: { code: status[1] ?? status[2] ?? status[3] } }) };
  if (/ENOTFOUND|EAI_AGAIN/.test(e)) return { msg: msg("ops.fetchError.noHost", { host: h }) };
  if (/ETIMEDOUT|timed out/.test(e)) return { msg: msg("ops.fetchError.timeout", { host: h }) };
  if (/ECONNREFUSED|ECONNRESET|EHOSTUNREACH|ENETUNREACH|socket hang up/.test(e)) return { msg: msg("ops.fetchError.noAnswer", { host: h }) };
  if (/listed no /.test(e)) return { msg: msg("ops.fetchError.noAct") };
  if (/layout changed/.test(e)) return { msg: msg("ops.fetchError.layout") };
  if (/content was empty/.test(e)) return { msg: msg("ops.fetchError.empty") };
  return { msg: msg("ops.fetchError.other") };
}
/** A source that couldn't be read, and why, in words (the rules page, a due diligence check): never the network's own text. */
export const couldntBeReadWords = (e: string): Bi => renderBi(msg("watch.couldntBeRead", { why: fetchErrorWords(e) }));
/** The rules of Sila that cite a source, by the names a reviewer knows them by: a checklist rule by its document, a
 * requirement by the document that meets it, or else by the body that applies it; each name once. */
export const citingRulesWords = (ids: readonly string[], rules: readonly { id: string; type: keyof typeof DOC; label?: Bi }[]): Bi => {
  const names = new Map<string, Bi>();
  for (const id of ids) {
    const r = rules.find((x) => x.id === id), q = REQUIREMENT[id];
    const name = r ? r.label ?? DOC[r.type].name : q ? (q.doc ? DOC[q.doc].name : bodyName(q.body)) : undefined;
    if (name && !names.has(name.en)) names.set(name.en, name);
  }
  return list([...names.values()]);
};
