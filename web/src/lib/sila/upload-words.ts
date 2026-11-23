import { countOf, msg, renderBi, fragment, edged } from "./msg";
import { type Bi, owns, ruOf } from "../i18n";

// What the upload of a document says (add-document.tsx, submit.tsx): a new version and what it replaces, the file
// chosen, and a document added for a party that won't send it in Sila, as functions of the document (the owner,
// 5 November: every sentence a screen shows from data is a function in the core, the screens lay it out).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/** A new version of a document on the file. */
export const newVersionWords = (doc: Bi): Bi => renderBi(msg("upload.newVersionWords.1", { doc: { text: doc } }));
/** What the new version replaces: whoever had the old one gets it. */
export const replacesWords = (number: string, version: number): Bi => renderBi(msg("upload.replacesWords.1", { number: { code: `${number}` }, version: { code: `${version}` } }));
/** The example file the demo offers in place of an upload. */
export const exampleFileWords = (doc: Bi): Bi => renderBi(msg("upload.exampleFileWords.1", { doc: { text: doc, noun: true } }));
/** Several pictures chosen as one document's pages. */
export const pagesWords = (n: number): Bi => fragment(msg("upload.pagesWords.1", { n: { code: `${n}` } }));
/** The document, for the file it goes on (the signing window's title). */
export const docForFileWords = (doc: Bi, id: string): Bi => fragment(msg("upload.docForFileWords.1", { doc: { text: doc }, id: { code: `${id}` } }));
/** Another party's document, added as received outside Sila: recorded as added for it, not signed by it. */
export const addedForWords = (owner?: Bi): Bi => b(`${owns(owner?.en ?? "Its sender")} document, as you received it outside Sila. It is recorded as added by you for them, not signed by them.`,
  `مستند ${owner?.ar ?? "مرسله"} كما استلمتموه خارج صلة. يُسجَّل أنكم أضفتموه عنهم، دون توقيعهم.`, `Документ компании ${owner ? ruOf(owner) : "отправителя"}, полученный вами вне Sila. Он записывается как добавленный вами за нее, а не подписанный ею.`);
/** What the reader filled from a document, and how many fields it isn't sure of. */
export const autofillWords = (filled: number, unsure: number): Bi => {
  const m = unsure ? edged(fragment(msg("upload.autofillWords.2", { unsure: { key: (unsure === 1) ? "yes" : "no" }, unsure2: { code: `${unsure}` } })), " ", "") : b("", "");
  return filled ? b(`Sila filled ${countOf("field", filled).en} from the document. Check each one against it and edit any that differ.${m.en}`, `ملأت صلة ${filled} من الحقول من المستند. راجعوا كل حقل مقابله وعدّلوا ما يختلف.${m.ar}`, `Sila заполнила по документу: ${ruOf(countOf("field", filled))}. Сверьте каждое поле с документом и исправьте расхождения.${ruOf(m)}`)
    : renderBi(msg("upload.autofillWords.1", { m: { text: m } }));
};
/** A new version of one of the company's papers. */
export const newPaperWords = (name: string): Bi => b(`New ${name.toLowerCase()}`, `${name} الجديدة`, `${name}: новая версия`);
