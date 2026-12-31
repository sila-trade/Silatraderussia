import { dateFormat, fmtDate, fmtMoney, numberFormat } from "../format";
import { type Bi, type Lang, inLangOf, listIn, lowerFirst, lowerFirstRu, owns, tidy } from "../i18n";
import { customsAt, docNamed, docOn, type OnFile } from "./catalog";
import { HOME } from "./home";
import { formatMessage, type MsgArg } from "./msg-format";
import { type CountNoun, MESSAGES, type MsgEntry, type MsgId, type MsgKind } from "./msg-catalogue";
import type { DocType, State } from "./types";

/**
 * A catalogue message with its values, and how each kind of value reads (docs/build/WORDING-ARCHITECTURE.md). Code
 * says what happened as a message (`msg("dates.moved", { … })`), never as words: the words come from the catalogue
 * (msg-catalogue.ts) in the reader's language, and a document, a company, a date or a count reads the same way in every
 * sentence, from the one function here that says it. A defect in how one of them reads is fixed here, once.
 */

/** Each kind of value a message takes, as code gives it. */
export type RefOf = {
  /** a document on the file, by its id: named as the file names it (an agency's approval by its own row); `numbered`:
   * with its number after its name, where it has one */
  doc: { doc: string; short?: true; numbered?: true };
  /** a kind of document on the file: named as the file names it */
  docType: { docType: DocType; short?: true };
  /** a company: its name; "you" to the company reading (`{x, select, you {…} other {…}}`). `owns`: as the one whose
   * thing it is ("Sinotrans'", "Gulf Line's"); `role`: the part it plays on the file (kept for
   * the catalogue's older entries; a name reads alone) */
  org: { org: string; owns?: true; role?: true };
  person: { person: string };
  /** a day (`year: false`: without its year, for a date this season); none yet (`date` unset) chooses `none` */
  date: { date: string | undefined; year?: false };
  n: { n: number };
  /** an amount of money with its currency, each language writing it its own way (format.ts fmtMoney): "USD 46,200",
   * "46 200 USD", "3 696 000 ₽"; none (`money` unset) chooses `none` */
  money: { money: number | undefined; currency: string | undefined };
  /** a number or a reference, as written */
  code: { code: string };
  /** a choice's key */
  key: { key: string };
  /** words given in both languages (what a person typed, a row's own label). `noun`: a document's or a thing's
   * name, a common noun (lower case inside an English sentence, its capital where it opens one); `owns`: as the one
   * whose thing it is ("the agency's") */
  text: { text: Bi; noun?: true; owns?: true };
  msg: { msg: Msg };
  /** a list of values, joined as each language joins: "A, B and C" ("or": "A, B or C"; "bare": "A, B, C"; "semi":
   * "A; B", each a clause of its own; "stop": "A. B", each a sentence of its own) */
  list: { list: Ref[]; join?: "and" | "or" | "bare" | "semi" | "stop" | "serial" };
};
export type Ref = RefOf[MsgKind];

type Entries = typeof MESSAGES;
type ParamsOf<I extends MsgId> = Entries[I] extends { p: infer K extends Record<string, MsgKind> } ? { [k in keyof K]: RefOf[K[k]] } : undefined;

/** A message as it is kept: its id and its values. */
export type Msg<I extends MsgId = MsgId> = { id: I; p?: Record<string, Ref> };

/** A message by its id, with the values its entry names (the compiler holds each to its kind). */
// (the message's id is taken from its first argument only, never from where the message is going: inferred from that,
// it would be every id in the catalogue at once, too many for the compiler to check)
export function msg<I extends MsgId>(id: I, ...p: ParamsOf<I> extends undefined ? [] : [ParamsOf<I>]): Msg<NoInfer<I>> {
  return p[0] ? { id, p: p[0] as Record<string, Ref> } : { id };
}
/** A message in one language as a plain string, for a screen that has its language at hand (`lang`): the shell's words. */
export const said = <I extends MsgId>(lang: Lang, id: I, ...p: ParamsOf<I> extends undefined ? [] : [ParamsOf<I>]): string => render(msg(id, ...(p as never)), lang, {}, false);
export const isMessage = (x: unknown): x is Msg => !!x && typeof x === "object" && typeof (x as Msg).id === "string" && (x as Msg).id in MESSAGES;

/** What a message's values are read against: the state (companies, people, documents), the file, and who reads it. */
export type MsgCtx = {
  st?: Pick<State, "orgs" | "docs"> & Partial<Pick<State, "people">>;
  s?: OnFile;
  /** the company reading: its own name reads "you" where the message says so */
  viewer?: string;
};

/** a message's words in one language, its values put in, as the catalogue writes them */
function formatted(m: Msg, lang: Lang, ctx: MsgCtx, start: boolean, keep = false): string {
  // (read as any entry: the catalogue's entries as one union is more than the compiler checks)
  const entry: MsgEntry | undefined = (MESSAGES as Record<string, MsgEntry>)[m.id];
  if (!entry) throw new Error(`no message ${m.id}`);
  // (a message not yet in Russian reads in English, its values too: never a sentence in one language with values in another)
  if (lang === "ru" && entry.ru === undefined) lang = "en";
  const kinds = ("p" in entry ? entry.p : {}) as Record<string, MsgKind>;
  const args: Record<string, MsgArg> = {};
  for (const [name, kind] of Object.entries(kinds)) {
    const r = m.p?.[name];
    if (r === undefined) throw new Error(`${m.id} needs {${name}}`);
    args[name] = keep ? kept(argOf(kind, r, lang, ctx)) : argOf(kind, r, lang, ctx);
  }
  return formatMessage(lang === "ru" ? entry.ru! : entry[lang], lang, args, start);
}
/** A value marked where it starts and ends, so that tidying a message's spaces leaves the value's own text alone. */
function kept(a: MsgArg): MsgArg {
  const text = (start: boolean) => { const v = typeof a === "object" ? (typeof a.text === "function" ? a.text(start) : a.text) : String(a); return v ? `\uE000${v}\uE001` : ""; };
  const mark = (v: string) => (v ? `\uE000${v}\uE001` : "");
  if (typeof a === "object") return typeof a.text === "string" ? { ...a, text: mark(a.text) } : { ...a, text };
  return typeof a === "number" ? { text: mark(String(a)), n: a, key: String(a) } : { text, key: a };
}
/** A message in one language. `start`: it opens a sentence (an English one starts with its capital). */
export function render(m: Msg, lang: Lang, ctx: MsgCtx = {}, start = true): string {
  // (a value with nothing to say, a document not numbered yet, leaves no gap: "Inspection report runs out", never
  // "Inspection report  runs out"; the inside of a value is said as it is, a tariff line's ". . ." and " :" as printed)
  const inside: string[] = [];
  const masked = formatted(m, lang, ctx, start, true).replace(/\uE000([^\uE000\uE001]*)\uE001/g, (_, v: string) =>
    v.length <= 2 ? v : `${v[0]}\uE002${inside.push(v.slice(1, -1)) - 1}\uE003${v[v.length - 1]}`);
  const out = masked.replace(/ {2,}/g, " ").replace(/ ([,;:.])(?![\d.])/g, "$1").trim().replace(/\uE002(\d+)\uE003/g, (_, i: string) => inside[Number(i)]);
  // (a value that ends on a stop before the message's own reads one stop, in either language: "before the goods ship.")
  const said_ = lang === "ru" ? namedPlural(out) : out;
  return lang === "en" || lang === "ru" ? (start ? capital(tidy(said_)) : tidy(said_)) : tidy(said_);
}
/**
 * A Russian sentence names a document as «документ «…»» so its name needn't decline; a name that is itself «документы…»
 * stands alone: «запрашивает у вас документы, подтверждающие прямую поставку», never «документ «документы…»» (the owner,
 * 18 December). Only where the frame is in the case its name is (the nominative or accusative).
 */
export const namedPlural = (t: string) => t.replace(/(?<!\p{L})документ «(документы(?:[^«»]|«[^«»]*»)*)»/gu, "$1");
/**
 * A message in the language a word module's `tx` picks, as a part of the sentence it builds: its words as the
 * catalogue writes them, nothing trimmed or put in capitals (the module joins and tidies its own sentence). The bridge
 * for modules that build each language apart (plan.ts, `{ L, lang, tx }`) while their sentences move into the catalogue.
 */
export const inLang = (tx: (en: string, ru?: string) => string, m: Msg, ctx: MsgCtx = {}): string => formatted(m, tx("en", "ru") as Lang, ctx, false);
/** A message in every language. */
export const renderBi = (m: Msg, ctx: MsgCtx = {}): Bi => ({ en: render(m, "en", ctx), ru: render(m, "ru", ctx) });
/** A message with the space (or stop) that joins it to the words around it, kept by the code that joins them: the
 * catalogue's messages hold none at their ends ("Paid" + edged(… "by 5 Oct", " ") reads "Paid by 5 Oct"). */
export const edged = (m: Bi, before: string | Bi = "", after: string | Bi = ""): Bi => {
  const side = (v: string | Bi, l: Lang) => (typeof v === "string" ? v : inLangOf(v, l));
  return { en: `${side(before, "en")}${m.en}${side(after, "en")}`, ru: `${side(before, "ru")}${m.ru ?? m.en}${side(after, "ru")}` };
};
/** A message that is part of a sentence, not its start ("the corrected original" inside "Send Severny Kapital Bank …"): no
 * sentence capital. */
export const fragment = (m: Msg, ctx: MsgCtx = {}): Bi => ({ en: render(m, "en", ctx, false), ru: render(m, "ru", ctx, false) });

/**
 * A count of a thing in both languages, from the catalogue's count message for its noun: "3 documents", "3 документа".
 * `kase`: the catalogue's variant after a preposition ("of") or as a verb's object ("obj"). Every count Sila says comes from here or from a
 * catalogue message's own count (check-wording.mjs counts the ones built by hand, which may only fall).
 */
export const countOf = (noun: CountNoun, n: number, kase?: "of" | "obj"): Bi => renderBi(counted(noun, n, kase).msg);
/** a count as a message's value (`{count}`, kind msg) */
export const counted = (noun: CountNoun, n: number, kase?: "of" | "obj"): { msg: Msg } => ({ msg: { id: `n.${noun}${kase ? `.${kase}` : ""}` as MsgId, p: { n: { n } } } });

/** words, as kept text or as a message drawn for the reader */
export type Words = Bi | Msg;
export const wordsOf = (w: Words, ctx: MsgCtx = {}): Bi => (isMessage(w) ? renderBi(w, ctx) : w);

// an English sentence opens with its capital, but a word with a capital inside it keeps its own ("eBL")
export const capital = (s: string) => s.replace(/^(\s*)([a-zа-яё])(?=[a-zа-яё]*(?:[^A-Za-zА-Яа-яЁё]|$))/, (_, sp: string, c: string) => `${sp}${c.toUpperCase()}`);

const docName = (name: Bi, lang: Lang, number?: string): MsgArg => ({
  // (a document's name is a common noun: lower case inside an English sentence, its capital where it opens one)
  text: (start) => `${lang === "en" && !start ? lowerFirst(name.en) : lang === "ru" ? (start ? name.ru ?? name.en : name.ru ? lowerFirstRu(name.ru) : lowerFirst(name.en)) : name[lang]}${number?.trim() ? ` ${number.trim()}` : ""}`,
});
const dayOf = (iso: string, lang: Lang) => dateFormat(HOME.locale[lang], { day: "numeric", month: "short", timeZone: HOME.timeZone }).format(new Date(iso));

/** How each kind of value reads: the one place it is decided. */
function argOf(kind: MsgKind, r: Ref, lang: Lang, ctx: MsgCtx): MsgArg {
  switch (kind) {
    case "doc": {
      const x = r as RefOf["doc"], d = ctx.st?.docs[x.doc];
      if (!d) throw new Error(`no document ${x.doc}`);
      return docName(docNamed(ctx.s, d, x.short ? "short" : "name"), lang, x.numbered ? d.number : undefined);
    }
    case "docType": {
      const x = r as RefOf["docType"];
      return docName(docOn(ctx.s, x.docType, x.short ? "short" : "name"), lang);
    }
    case "org": {
      // (customs by the post the file's goods enter at, where the file says)
      const x = r as RefOf["org"], o = ctx.st?.orgs[x.org], name = (o?.kind === "customs" && ctx.s && "post" in ctx.s && ctx.s.post ? inLangOf(customsAt(ctx.s.post as string), lang) : undefined) ?? (o ? inLangOf(o.short, lang) : "—");
      const text = lang === "en" ? (x.owns ? owns(name) : name) : name;
      return { text, key: ctx.viewer === x.org ? "you" : "other", ...(o?.kind ? { kind: o.kind } : {}) };
    }
    case "person": {
      const id = (r as RefOf["person"]).person;
      const p = ctx.st?.people?.[id];
      return p ? inLangOf(p.name, lang) : "—";
    }
    case "date": {
      const x = r as RefOf["date"];
      return { text: x.date ? (x.year === false ? dayOf(x.date, lang) : fmtDate(x.date, lang)) : fmtDate(undefined, lang), key: x.date ? "other" : "none" };
    }
    // (a count as the reader's numbers write it: "1,200")
    case "n": return { text: numberFormat(HOME.locale[lang]).format((r as RefOf["n"]).n), n: (r as RefOf["n"]).n };
    case "money": { const x = r as RefOf["money"]; return x.money === undefined ? { text: "", key: "none" } : { text: fmtMoney(x.money, x.currency, lang), key: "other" }; }
    // (an empty code chooses "none": "{ref, select, none {} other {, reference {ref}}}" says nothing of a reference not given)
    // (a value made of words in two languages is never a code: it would read "[object Object]")
    case "code": { const c = (r as RefOf["code"]).code; if (c.includes("[object ")) throw new Error(`a code holds an object: ${c}`); return c ? c : { text: "", key: "none" }; }
    case "key": return { text: (r as RefOf["key"]).key, key: (r as RefOf["key"]).key };
    case "text": {
      const x = r as RefOf["text"];
      return x.noun ? docName(x.text, lang) : lang === "en" && x.owns ? owns(x.text.en) : inLangOf(x.text, lang);
    }
    case "msg": {
      const m = (r as RefOf["msg"]).msg;
      return { text: (start) => render(m, lang, ctx, start) };
    }
    case "list": {
      const x = r as RefOf["list"];
      const args = x.list.map((item) => argOf(kindOf(item), item, lang, ctx));
      const items = (start: boolean) => args.map((a, i) => textOf(a, start && i === 0));
          const things = x.list.every((item) => "doc" in item || "docType" in item);
      return {
        text: (start) => (x.join === "stop" ? items(start).join(". ") : x.join === "semi" ? items(start).join("; ") : listIn(items(start), lang, x.join === "or" ? { or: true } : x.join === "bare" ? { and: false } : x.join === "serial" ? { serial: true } : {})),
        n: x.list.length,
        // (an empty list chooses "none", as an empty code does)
        key: !x.list.length ? "none" : !things ? "other" : args.length === 1 && typeof args[0] === "object" ? args[0].key ?? "other" : "f",
      };
    }
  }
}
/** an item of a list: its kind from its shape */
const kindOf = (r: Ref): MsgKind => ("doc" in r ? "doc" : "docType" in r ? "docType" : "org" in r ? "org" : "person" in r ? "person" : "date" in r ? "date" : "n" in r ? "n"
  : "money" in r ? "money" : "code" in r ? "code" : "key" in r ? "key" : "text" in r ? "text" : "msg" in r ? "msg" : "list");
const textOf = (a: MsgArg, start: boolean) => (typeof a === "object" ? (typeof a.text === "function" ? a.text(start) : a.text) : String(a));
