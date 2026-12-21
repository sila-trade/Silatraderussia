/**
 * The message formatter: a catalogue message (msg-catalogue.ts) in ICU MessageFormat, filled with its values, in one
 * language (docs/build/WORDING-ARCHITECTURE.md). The rules core imports no package (ADR 0001, 0008), so this is the
 * standard syntax's subset Sila writes, done here on the platform's own plural rules:
 *
 *   {name}                                         a value
 *   {n, plural, =0 {…} one {…} two {…} few {…} many {…} other {…}}   a count; `#` inside is the number
 *   {x, select, you {…} other {…}}                 a choice by a value's key
 *
 * An apostrophe quotes as ICU's does: `'{'` is a brace, `''` an apostrophe, and one before a letter ("isn't") is
 * itself. A count's forms are the language's own (CLDR, through Intl.PluralRules): Russian has four, English two; an
 * exact `=n` is taken before them. The catalogue's contract test (server/test/msg-catalogue.test.ts) holds every
 * message to this subset, so the catalogue moves unchanged to formatjs or ICU4J.
 */

export type MsgNode =
  | { t: "text"; v: string }
  | { t: "arg"; name: string }
  | { t: "pound" }
  | { t: "plural"; name: string; cases: Record<string, MsgNode[]> }
  | { t: "select"; name: string; cases: Record<string, MsgNode[]> };

/**
 * A value as the formatter takes it: a string or a number as written, or one that says itself by where it stands (a
 * document's name opens a sentence with its capital, `start`), a count with the number to show (`n`, `text`), or a
 * choice's key (`key`) with its words.
 */
/** `kind`: a further key a choice falls back on, after `key` (a company's kind: "bank", "customs"…, where Russian
 * puts the noun before its name in the case the sentence needs: «со стороны банка {org}») */
export type MsgArg = string | number | { text: string | ((start: boolean) => string); n?: number; key?: string; kind?: string };

export class MessageSyntaxError extends Error {
  constructor(public pattern: string, public at: number, why: string) {
    super(`${why} at ${at} in "${pattern}"`);
  }
}

const parsed = new Map<string, MsgNode[]>();
/** A message's parts, parsed once and kept. */
export function parseMessage(pattern: string): MsgNode[] {
  let nodes = parsed.get(pattern);
  if (!nodes) parsed.set(pattern, (nodes = new Parser(pattern).all()));
  return nodes;
}

class Parser {
  i = 0;
  constructor(private p: string) {}
  fail(why: string): never { throw new MessageSyntaxError(this.p, this.i, why); }
  all(): MsgNode[] {
    const out = this.nodes(false);
    if (this.i < this.p.length) this.fail("an unmatched }");
    return out;
  }
  /** parts up to the closing brace of the case they are in (or the end); `inPlural`: `#` is the count */
  nodes(inPlural: boolean): MsgNode[] {
    const out: MsgNode[] = [];
    let text = "";
    const flush = () => { if (text) { out.push({ t: "text", v: text }); text = ""; } };
    while (this.i < this.p.length) {
      const c = this.p[this.i];
      if (c === "'") {
        const next = this.p[this.i + 1];
        if (next === "'") { text += "'"; this.i += 2; continue; }
        if (next === "{" || next === "}" || (inPlural && next === "#")) {
          // quoted up to the next lone apostrophe ('' inside is one)
          this.i++;
          for (;;) {
            if (this.i >= this.p.length) this.fail("an unclosed quote");
            if (this.p[this.i] === "'") {
              if (this.p[this.i + 1] === "'") { text += "'"; this.i += 2; continue; }
              this.i++;
              break;
            }
            text += this.p[this.i++];
          }
          continue;
        }
        text += c; this.i++; continue;
      }
      if (c === "}") break;
      if (c === "#" && inPlural) { flush(); out.push({ t: "pound" }); this.i++; continue; }
      if (c === "{") { flush(); out.push(this.arg()); continue; }
      text += c; this.i++;
    }
    flush();
    return out;
  }
  space() { while (/\s/.test(this.p[this.i] ?? "")) this.i++; }
  word(): string {
    this.space();
    const m = /^[A-Za-z_][\w-]*/.exec(this.p.slice(this.i));
    if (!m) this.fail("a name expected");
    this.i += m[0].length;
    this.space();
    return m[0];
  }
  arg(): MsgNode {
    this.i++; // {
    const name = this.word();
    if (this.p[this.i] === "}") { this.i++; return { t: "arg", name }; }
    if (this.p[this.i] !== ",") this.fail("a , or } expected");
    this.i++;
    const type = this.word();
    if (type !== "plural" && type !== "select") this.fail(`"${type}" is not in Sila's subset (plural, select): a value's kind says how it reads`);
    if (this.p[this.i] !== ",") this.fail("a , expected");
    this.i++;
    const cases: Record<string, MsgNode[]> = {};
    for (;;) {
      this.space();
      if (this.p[this.i] === "}") { this.i++; break; }
      const key = type === "plural" && this.p[this.i] === "=" ? `=${this.exact()}` : this.word();
      this.space();
      if (this.p[this.i] !== "{") this.fail(`a { expected after "${key}"`);
      if (key in cases) this.fail(`"${key}" twice`);
      this.i++;
      cases[key] = this.nodes(type === "plural");
      if (this.p[this.i] !== "}") this.fail(`the case "${key}" is not closed`);
      this.i++;
    }
    if (!("other" in cases)) this.fail(`{${name}, ${type}} has no "other"`);
    return { t: type, name, cases };
  }
  exact(): string {
    this.i++; // =
    const m = /^\d+/.exec(this.p.slice(this.i));
    if (!m) this.fail("a number expected after =");
    this.i += m[0].length;
    return m[0];
  }
}

const rules = new Map<string, Intl.PluralRules>();
/** The count's form in the language (CLDR): Russian one, few, many, other; English one, other. */
export function pluralForm(lang: string, n: number): Intl.LDMLPluralRule {
  let r = rules.get(lang);
  if (!r) rules.set(lang, (r = new Intl.PluralRules(lang)));
  return r.select(n);
}

/**
 * A message in one language with its values. A value a message names and isn't given is an error, not a blank.
 * `start`: the message opens a sentence (a value at its head reads as a sentence's first word); one inside another
 * sentence doesn't.
 */
export function formatMessage(pattern: string, lang: string, args: Record<string, MsgArg>, start = true): string {
  return formatNodes(parseMessage(pattern), lang, args, undefined, start ? "" : "\u0000");
}

const textOf = (a: MsgArg, start: boolean) => (typeof a === "object" ? (typeof a.text === "function" ? a.text(start) : a.text) : String(a));
/** where a sentence starts: nothing before it, or a full stop, a question or an exclamation and a space; and where a
 * line's field starts, after " · " ("SF-26-0412 · Commercial invoice") */
// (a value marked for render, \uE000…\uE001, reads as its text)
const atStart = (raw: string) => { const before = raw.replace(/[\uE000\uE001]/g, ""); return !before.trim() || /[.!?·]\s+$/.test(before); };

function formatNodes(nodes: MsgNode[], lang: string, args: Record<string, MsgArg>, count: { n: number; text: string } | undefined, before: string): string {
  let out = "";
  for (const node of nodes) {
    if (node.t === "text") out += node.v;
    else if (node.t === "pound") out += count ? count.text : "#";
    else {
      const a = args[node.name];
      if (a === undefined) throw new Error(`the message needs {${node.name}}`);
      if (node.t === "arg") out += textOf(a, atStart(before + out));
      else if (node.t === "plural") {
        const n = typeof a === "number" ? a : typeof a === "object" && typeof a.n === "number" ? a.n : NaN;
        if (Number.isNaN(n)) throw new Error(`{${node.name}} is counted and isn't a number`);
        const c = node.cases[`=${n}`] ?? node.cases[pluralForm(lang, n)] ?? node.cases.other;
        out += formatNodes(c, lang, args, { n, text: typeof a === "object" && typeof a.text === "string" ? a.text : String(n) }, before + out);
      } else {
        const key = typeof a === "object" ? a.key ?? "other" : String(a), kind = typeof a === "object" ? a.kind : undefined;
        // (a key of its own first, "you"; then the kind; "other" last)
        out += formatNodes((key !== "other" ? node.cases[key] : undefined) ?? (kind ? node.cases[kind] : undefined) ?? node.cases[key] ?? node.cases.other, lang, args, count, before + out);
      }
    }
  }
  return out;
}

/** The values a message names, with how each is used: as a value, a count or a choice (its keys). */
export function argsOf(nodes: MsgNode[], into = new Map<string, { as: Set<"value" | "count" | "choice">; keys: Set<string> }>()) {
  const at = (name: string) => { let x = into.get(name); if (!x) into.set(name, (x = { as: new Set(), keys: new Set() })); return x; };
  for (const node of nodes) {
    if (node.t === "arg") at(node.name).as.add("value");
    else if (node.t === "plural" || node.t === "select") {
      const x = at(node.name);
      x.as.add(node.t === "plural" ? "count" : "choice");
      for (const [k, c] of Object.entries(node.cases)) { x.keys.add(k); argsOf(c, into); }
    }
  }
  return into;
}
