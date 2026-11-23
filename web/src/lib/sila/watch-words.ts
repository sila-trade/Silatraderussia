import { countOf, msg, renderBi, fragment } from "./msg";
import { type Bi, arFor, arN, upperFirst, listIn, ruOf } from "../i18n";


// What the rules library says (regulation.tsx, circulars.tsx, law-corpus.tsx, kb.tsx): what the regulation watcher read
// and found, a circular as recorded, the instruments held, and a tariff line's duty, as functions of what Sila holds
// (the owner, 5 November: every sentence a screen shows from data is a function in the core, the screens lay it out).
// Names come in as the reader's language shows them.

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });
const list = (xs: Bi[]) => b(listIn(xs.map((x) => x.en), "en", { and: false }), listIn(xs.map((x) => x.ar), "ar", { and: false }), listIn(xs.map((x) => ruOf(x)), "ru", { and: false }));

/** How many lines of a source changed, and how many more are left at the source. */
export const linesChangedWords = (n: number): Bi => n === 1 ? b("1 line changed", "تغيّر سطر واحد", "Изменена 1 строка") : b(`${countOf("tariffLine", n).en} changed`, `تغيّر ${arN(n, ["سطر واحد", "سطران", "أسطر", "سطراً"])}`, `Изменено: ${ruOf(countOf("tariffLine", n))}`);
export const moreAtSourceWords = (n: number): Bi => fragment(msg("watch.moreAtSourceWords.1", { n: { code: `${n}` } }));
/** How often the watcher reads its sources (every N hours, or days, or a day, or a week). */
export function readEveryWords(hours: number): Bi {
  const every = hours % 24 === 0
    ? (hours === 24 ? b("every day", "كل يوم", "каждый день") : hours === 168 ? b("every week", "كل أسبوع", "каждую неделю") : b(`every ${hours / 24} days`, `كل ${arN(hours / 24, ["يوم", "يومين", "أيام", "يوماً"])}`, `раз в ${hours / 24} дн.`))
    : b(`every ${hours} hours`, `كل ${arN(hours, ["ساعة", "ساعتين", "ساعات", "ساعة"])}`, `раз в ${hours} ч`);
  return renderBi(msg("watch.readEveryWords.1", { every: { text: every } }));
}
/** What a read found: the sources that changed, and those that couldn't be read. */
export const readFoundWords = (changed: number, failed: number): Bi => {
  const c = changed ? fragment(msg("watch.readFoundWords.1", { changed: { code: `${changed}` } })) : b("Nothing changed", "لم يتغيّر شيء", "Ничего не изменилось");
  return failed ? fragment(msg("watch.readFoundWords.2", { c: { text: c }, failed: { code: `${failed}` } })) : c;
};
/** What the reviewer decided on a change: no change to the rules, a ban recorded, or the rules it touches. */
export const changeDecidedWords = (state: string, note?: string, rules: string[] = []): Bi => state === "no_change" ? b("no change to the rules", "لا تغيير في القواعد", "правила не изменились")
  : state === "measure" ? fragment(msg("watch.changeDecidedWords.1", { note: { code: `${note ?? ""}` } }))
  : b(`rules ${listIn(rules, "en", { and: false })}`, `القواعد ${listIn(rules, "ar", { and: false })}`, `правила ${listIn(rules, "ru", { and: false })}`);

/** A circular as read: what it lifts, or the measure, goods, origins and hazard. */
export const liftsWords = (refs: string[]): Bi => b(`lifts ${listIn(refs, "en", { and: false })}`, `يرفع ${listIn(refs, "ar", { and: false })}`, `снимает ${listIn(refs, "ru", { and: false })}`);
export const fromCountriesWords = (countries: Bi[]): Bi => fragment(msg("bank.collectionStepsWords.9", { owner: { text: list(countries) } }));
export const couldntReadWords = (fields: Bi[]): Bi => renderBi(msg("watch.couldntReadWords.1", { fields: { text: list(fields) } }));
export const removeCountryWords = (country: Bi): Bi => renderBi(msg("watch.removeCountryWords.1", { country: { text: country } }));
export const liftingCircularWords = (body: string): Bi => fragment(msg("watch.liftingCircularWords.1", { body: { code: `${body}` } }));

/** The instruments the corpus holds article by article, and the rest cited from their publisher. */
export const withDepartmentsWords = (n: number): Bi => renderBi(msg("watch.withDepartmentsWords.1", { n: { code: `${n}` } }));
export const instrumentsHeldWords = (n: number): Bi => fragment(msg("watch.instrumentsHeldWords.1", { n: { code: `${n}` } }));
export const heldWords = (n: number): Bi => fragment(msg("watch.heldWords.1", { n: { code: `${n}` } }));
export const agencyCodesWords = (codes: (string | number)[]): Bi => b(`Agency code ${listIn(codes, "en", { and: false })}`, `رمز الجهة ${listIn(codes, "ar", { and: false })}`, `Код органа ${listIn(codes, "ru", { and: false })}`);
export const requirementsWords = (n: number): Bi => fragment(msg("watch.requirementsWords.1", { n: { code: `${n}` } }));
export const latestWords = (at: string): Bi => renderBi(msg("watch.latestWords.1", { at: { date: at } }));

/** A code that isn't a line of the tariff; a line's specific duty. */
export const notALineWords = (code: string): Bi => fragment(msg("watch.notALineWords.1", { code: { code: `${code}` } }));
export const specificDutyWords = (note: string): Bi => renderBi(msg("watch.specificDutyWords.1", { note: { code: `${note}` } }));

/** A law's item numbers cited, and a law cited as a whole. */
export const itemsWords = (items: (string | number)[]): Bi => b(`item ${listIn(items, "en", { and: false })}`, `البند ${listIn(items, "ar", { and: false })}`, `п. ${listIn(items, "ru", { and: false })}`);
export const citedWholeWords = (n: number): Bi => renderBi(msg("watch.citedWholeWords.1", { n: { code: `${n}` } }));
/** The open files a measure reaches (more than one). */
export const measureReachesWords = (n: number): Bi => b(`${countOf("openFile", n).en} ${n === 1 ? "has these goods: it shows the measure, and its importer and broker are told" : "have these goods: each shows the measure, and their importers and brokers are told"}.`, `${n} من الملفات المفتوحة فيها هذه البضاعة: يظهر الإجراء في كل منها ويُبلَّغ المستوردون والمخلّصون.`, `${n === 1 ? "Эти товары есть в одном открытом досье: в нем отображается мера, а его импортер и таможенный представитель получают уведомление" : `Эти товары есть в открытых досье (${n}): в каждом отображается мера, а их импортеры и таможенные представители получают уведомление`}.`);
/** A tariff line's ad valorem duty; removing a code; how many codes. */
export const rateDutyWords = (rate: number): Bi => fragment(msg("watch.rateDutyWords.1", { rate: { code: `${rate}` } }));
export const removeCodeWords = (code: string): Bi => renderBi(msg("watch.removeCodeWords.1", { code: { code: `${code}` } }));
export const tariffCodesWords = (n: number): Bi => b(countOf("tariffCode", n).en, `${n} من البنود الجمركية`, ruOf(countOf("tariffCode", n)));
/** A duty exemption: the industrial certificate's lines, or the body that decides it, sending it to the customs system. */
export const certCoversWords = (cert: string, n: number, total: number): Bi => b(`Your certificate ${cert} covers ${n} of the shipment's ${countOf("tariffLine", total).en}. Apply to Minpromtorg with the shipment's documents. It sends the exemption to the customs system. Give its reference: your broker claims it on the declaration.`,
  `تشمل شهادتكم ${cert} ${n} من بنود الشحنة الـ${total}. تقدّموا إلى الهيئة بمستندات الشحنة، فترسل الإعفاء إلى النظام الجمركي. أدخلوا مرجعه: ويطلبه مخلّصكم في البيان.`, `Ваш документ ${cert} распространяется на ${n} из ${total} товарных позиций поставки. Подайте заявление с документами поставки; решение направляется в таможенную систему. Укажите его номер: таможенный представитель заявит освобождение в декларации.`);
export const bodyDecidesWords = (body: Bi): Bi => b(`${upperFirst(body.en)} decides it and sends it to the customs system. Give its reference: your broker claims it on the declaration.`, `القرار فيه ${arFor(body.ar)}، ويُرسل إلى النظام الجمركي. أدخلوا مرجعه: ويطلبه مخلّصكم في البيان.`, `${upperFirst(ruOf(body))} принимает решение и направляет его в таможенную систему. Укажите номер: ваш таможенный представитель заявит его в декларации.`);
