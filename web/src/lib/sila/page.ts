import { type Bi, type Lang, inLangOf, tidy, ruOf } from "../i18n";
import { DOC, POSTS } from "./catalog";
import type { Shipment, State } from "./types";
import { leftToSay } from "./workflow/text-props";

// A page as data (the owner, 11 November: "why check screens instead of what produces the screens"): what a party's
// page shows, in order, each block marked shown or not, each step of a step list as the list lays it out (steps.tsx
// StepList: a finished step its done name and its one line; the step in hand its name and what it says; a later step
// its name and its hint). The page draws it; the walks read it at every step of every generated file, so what a page
// says twice, or a day said in a row's title and again on its line, fails there, wherever the case occurs.

/** A finished step's one line, who · when · reference as one builder lays it out (metaLine): who did it, what it ended
 * as where that isn't its name ("Returned unpaid"), its reference, its day, and what goes with it (the draft's maturity,
 * a note). */
export type Meta = { who?: Bi; status?: Bi; ref?: string; at?: string; extra?: Bi };

/** A finished step's line, in one language, as the screens show it (steps.tsx MetaLine): its parts joined by " · ". */
export function metaLine(m: Meta, lang: Lang, day: (iso: string) => string): string {
  return [m.who?.[lang], m.status?.[lang], m.ref, m.at ? day(m.at) : undefined, m.extra?.[lang]].filter(Boolean).join(" · ");
}
/** A step of a step list, as the list lays it out. */
export type PageStep = { key: string; name: Bi; done: Bi; state: "done" | "current" | "later" | "skipped"; meta?: Meta; hint?: Bi; text?: Bi[];
  /** a day shown beside its name whatever its state (the Guide's steps) */
  day?: string;
  /** who does it, one line under its name */
  by?: Bi;
  /** its text shown whatever its state (the Guide's line on where a step stands) */
  always?: boolean;
  /** what it lists open under it, each headed by its name, with its line (the Guide's documents of the step under way) */
  rows?: { heading: Bi; line?: Bi }[];
  /** it carries its act's own form (the originals recorded received, the request uploaded, the act recorded): the lead's
   * links to where that act is taken elsewhere stay off it, or the step offers its act twice ("Record them received"
   * over "Open the documents", run L5 on Test, 11 November; D449) */
  form?: true;
  /** the links it offers off the page (the lead's, where it leads the page and has no form of its own) */
  links?: string[];
  /** a warning under it, whatever its state (the goods now arrive after the day the agency planned) */
  warn?: Bi };
/** A block of a page: its heading, its line, its steps or rows, and what it says open. */
export type PageBlock = { id: string; shown: boolean; title?: Bi; line?: Bi; steps?: PageStep[]; text?: Bi[];
  /** the card the block draws, as its model in the rules core gives it (partiesCard, checksCard…): the screen draws
   * this, and the walks read its words with the page's (pageWords) */
  card?: unknown;
  /** what the page shows outside its block list, never drawn as a block: its head, a dialog or sheet it opens, the lines
   * a card lays out row by row (page-opens.ts); its card is the model that draws it */
  opens?: true;
  /** it carries its own form or button (an upload, a release, a signature): it stays on the page when everything it
   * would say is said above it, and shows the form alone */
  act?: true;
  /** which of several blocks of one kind it is (a card for each company that sent documents: its company) */
  key?: string;
  /** the element id the screen gives it, where a step's link takes the party to the act it carries ("#goods"): the
   * screen's block loop renders it, and the walks hold every link a step leading the page gives to a block the page
   * shows (D593) */
  anchor?: string;
  /** the element ids it draws inside it, where a step's link names one of its rows ("#line": the row where the supplier
   * names the shipping line), held to the same rule */
  places?: string[];
  /** a list it shows, each row headed by a thing's name, with its line (the documents a party is asked for); a row
   * that is a sentence (what is still open on the declaration sheet) is compared with the page like any line */
  rows?: { heading: Bi; line?: Bi; sentence?: true;
    /** what the row says under its line (a document's reason to correct it, a warning on it, an amendment asked) */
    more?: Bi[];
    /** who · when · reference, as one builder lays it out (metaLine): a record's row (the bank's acts on a set) */
    meta?: Meta;
    /** what the row is, for the screen to lay it out (its icon, its badge, the button that goes with it) */
    kind?: string;
    /** which thing it is (a file's number, a paper's, a company's) */
    key?: string }[] };

/** What a reader sees of a step: its name (its done name once done), and its line, its hint or what it says. */
export function stepSeen(x: PageStep): { heading: Bi; line: Bi[]; meta?: Meta } {
  const done = x.state === "done", current = x.state === "current";
  const said = x.always ? x.text ?? [] : done || x.state === "skipped" ? [x.meta?.status, x.meta?.extra].filter((t): t is Bi => !!t) : current ? x.text ?? [] : x.hint ? [x.hint] : [];
  return {
    heading: done ? x.done : x.name,
    line: said,
    meta: done || x.state === "skipped" ? x.meta : x.day ? { at: x.day } : undefined,
  };
}

/** Everything a page shows, block by block and step by step, in one language: what the page checks read. */
export function pageSeen(blocks: PageBlock[], lang: Lang): { where: string; heading?: string; lines: string[]; at?: string; named?: boolean; group?: string }[] {
  const at = (x: Bi | undefined) => (x ? inLangOf(x, lang) : undefined);
  const out: { where: string; heading?: string; lines: string[]; at?: string; named?: boolean; group?: string }[] = [];
  for (const b of blocks.filter((x) => x.shown)) {
    if (b.title || b.line || b.text?.length) out.push({ where: b.id, heading: at(b.title), lines: [at(b.line), ...(b.text ?? []).map((t) => at(t))].filter((t): t is string => !!t) });
    (b.rows ?? []).forEach((r, i) => out.push({ where: `${b.id}: ${i + 1}`, heading: at(r.heading), lines: [at(r.line), ...(r.more ?? []).map((t) => at(t))].filter((t): t is string => !!t), named: !r.sentence, group: b.id, at: r.meta?.at }));
    for (const x of b.steps ?? []) {
      const s = stepSeen(x);
      out.push({ where: `${b.id}: ${x.key}`, heading: at(s.heading), lines: [...s.line, ...(x.warn ? [x.warn] : [])].map((t) => at(t)).filter((t): t is string => !!t), at: s.meta?.at ?? x.day });
      // (who does it names the parties, as a row names a document: it says nothing the page could say again)
      if (x.by) out.push({ where: `${b.id}: ${x.key}: by`, heading: at(x.by), lines: [], named: true });
      (x.rows ?? []).forEach((r, i) => out.push({ where: `${b.id}: ${x.key}: ${i + 1}`, heading: at(r.heading), lines: r.line ? [at(r.line)!] : [], named: true, group: `${b.id}: ${x.key}` }));
    }
  }
  return out;
}

/**
 * The names a page's sentences hold, as the page's own measure of two sentences saying the same reads them (text-props.ts
 * saidTwiceOnPage, leftToSay): the companies' (one word, the same for each), and the documents' (pageThings).
 */
export function pageNames(st: Pick<State, "orgs">, s: Pick<Shipment, "checklist" | "lines">): string[] {
  const orgs = Object.values(st.orgs).filter((o) => o.kind !== "operator").flatMap((o) => [o.name.en, o.short.en, o.name.ar, o.short.ar]);
  return kept(`${orgs.join("\u0000")}\u0001${thingsKey(s)}`, () => [...orgs, ...pageThings(s)]);
}
/** The documents a page may name, and the goods the file declares, each one word of its own as the page measures it
 * (text-props.ts wordsOf): two sentences naming two documents say two things, and two sentences about the same goods
 * (its code on the invoice, its duty-free claim) say two things about them. (Release run 389: the Arabic name of
 * lamps, the tariff's description of 300 characters, made the two read as one.) */
export function pageThings(s: Pick<Shipment, "checklist" | "lines">): string[] {
  return kept(`\u0002${thingsKey(s)}`, () => [...catalogThings(), ...spellings(s.checklist.map((i) => i.label)), ...goodsNames(s)]);
}
/** The goods' names as a page writes them, with or without the full stop a description may end on. */
const goodsNames = (s: Pick<Shipment, "lines">) => [...new Set((s.lines ?? []).flatMap((l) => [l.desc.en, l.desc.ar])
  .flatMap((x) => [x.trim(), x.trim().replace(/[.\s]+$/, "")]).filter((x) => x.length > 3))];
const spellings = (xs: Bi[]) => xs.flatMap((x) => [x.en, x.en.charAt(0).toLowerCase() + x.en.slice(1), x.ar]);
let catalog: string[] | undefined;
// (a document's name and a post's, each one thing however many words it has: "Big Port of Saint Petersburg")
const catalogThings = () => (catalog ??= spellings([...Object.values(DOC).flatMap((d) => [d.name, d.short]), ...Object.values(POSTS).flatMap((p) => [p.name, p.customs])]));
const thingsKey = (s: Pick<Shipment, "checklist" | "lines">) =>
  [...s.checklist.map((i) => `${i.label.en}\u0003${i.label.ar}`), ...(s.lines ?? []).map((l) => `${l.desc.en}\u0003${l.desc.ar}`)].join("\u0000");
/**
 * The same list for the same names, made once: every page and every plan asks for them, and the page's measure keeps
 * what it works out by the list (text-props.ts), so a new list each time worked it all out again (the walks, 11
 * November). The list is never changed by whoever reads it.
 */
const lists = new Map<string, string[]>();
function kept(k: string, make: () => string[]): string[] {
  let r = lists.get(k);
  if (!r) { if (lists.size >= 500) lists.clear(); r = make(); lists.set(k, r); }
  return r;
}


/**
 * The page said once (the owner's plan, 11 November: one builder, one rule for every page, instead of a fix on each card
 * that said what the step above it said: D486, D487). Read from the top, whatever a block's heading, line or note says
 * that the page has already said above it is left out, by the walks' own measure of two sentences saying the same
 * (text-props.ts leftToSay); a heading said above, word for word, goes too. A block left with nothing to say and no form
 * of its own is not shown. Lists keep their rows, each a thing by its name with its own facts (the walks still read
 * them against the page); a block with no words in the model yet keeps what it is given.
 */
export function onePage(blocks: PageBlock[], names: string[], things: string[]): PageBlock[] {
  const said = { en: [] as string[], ar: [] as string[], ru: [] as string[] };
  const norm = (t: string) => t.trim().replace(/[.:،؟?!]+$/u, "").toLowerCase();
  const heard = (t: Bi) => (["en", "ar"] as const).some((l) => said[l].some((x) => norm(x) === norm(t[l])));
  // (the Russian goes as the English does: whole where the English is, else what is left of it to say, else whole)
  const left = (t?: Bi): Bi | undefined => {
    if (!t) return undefined;
    const en = leftToSay(t.en, said.en.join("\n"), names, things), ar = leftToSay(t.ar, said.ar.join("\n"), names, things);
    const ru = t.ru === undefined ? undefined : en === t.en ? t.ru : leftToSay(t.ru, said.ru.join("\n"), names, things) || t.ru;
    return en && ar ? { en, ar, ...(ru !== undefined ? { ru } : {}) } : undefined;
  };
  const hear = (t?: Bi) => { if (t) { said.en.push(t.en); said.ar.push(t.ar); said.ru.push(t.ru ?? t.en); } };
  return blocks.map((b) => {
    if (!b.shown) return b;
    const words = !!(b.title || b.line || b.text?.length);
    const title = b.title && !heard(b.title) && left(b.title) ? b.title : undefined;
    const line = left(b.line), text = (b.text ?? []).map(left).filter((t): t is Bi => !!t);
    // (its line said by a block above it, not dropped for its own words)
    const saidAbove = !!b.line && !line && said.en.length > 0;
    const out: PageBlock = { ...b, title, line, text: text.length ? text : undefined };
    // (said now, for what comes below it: its words, its rows, and its steps as the page shows them)
    hear(title); hear(line); text.forEach(hear);
    for (const r of b.rows ?? []) { if (r.sentence) hear(r.heading); hear(r.line); r.more?.forEach(hear); }
    for (const x of b.steps ?? []) { const v = stepSeen(x); hear(v.heading); v.line.forEach(hear); }
    // (a heading whose line the page had already said is no card of its own: "The originals for Bayan Foods Trading" over
    // nothing; manual run 6, M92)
    const shows = !words || !!((title && !saidAbove) || line || text.length || b.rows?.length || b.steps?.length || b.act);
    return shows ? out : { ...out, shown: false };
  });
}

/**
 * Every sentence a page shows, block by block, in both languages, as the walks' text checks read them (journeys.test.ts
 * screenProps, staleWords): a block's heading and its line (and the two read together), what it says open, each row's
 * line and what it says under it (its heading too where the row is a sentence), each step as the list shows it. What a
 * page shows is what is checked: the words a page's model carries need no list of their own.
 */
export function pageWords(blocks: PageBlock[], page: string, names: Set<string> = new Set()): { screen: string; words: Bi }[] {
  const out: { screen: string; words: Bi }[] = [];
  for (const b of blocks.filter((x) => x.shown && x.card !== undefined)) out.push(...cardWords(`${page}, ${b.id}`, b.card, names));
  const say = (where: string, ...ts: (Bi | undefined)[]) => { for (const t of ts) if (t?.en) out.push({ screen: `${page}, ${where}`, words: t }); };
  const pair = (where: string, h?: Bi, l?: Bi) => { if (h?.en && l?.en) out.push({ screen: `${page}, ${where}, its heading and line`, words: { en: `${h.en}\n${l.en}`, ar: `${h.ar}\n${l.ar}`, ru: `${ruOf(h)}\n${ruOf(l)}` } }); };
  for (const b of blocks.filter((x) => x.shown)) {
    say(b.id, b.title, b.line, ...(b.text ?? []));
    pair(b.id, b.title, b.line);
    for (const r of b.rows ?? []) {
      say(`${b.id}, a row`, ...(r.sentence ? [r.heading] : []), r.line, ...(r.more ?? []));
      if (r.sentence) pair(`${b.id}, a row`, r.heading, r.line);
    }
    for (const x of b.steps ?? []) {
      const v = stepSeen(x);
      say(`${b.id}, step ${x.key}`, v.heading, ...v.line, x.warn, ...(x.rows ?? []).map((r) => r.line));
      pair(`${b.id}, step ${x.key}`, v.heading, v.line[0]);
    }
  }
  return out;
}

/** What a page shows outside its block list (page-opens.ts), with the model that draws it: read with the page, never drawn
 * as a block. */
export const opens = (id: string, model: unknown): PageBlock => ({ id, shown: false, opens: true, card: model });
const isBi = (v: unknown): v is Bi => !!v && typeof v === "object" && "en" in v && "ar" in v;
/**
 * Every sentence in a card's model, however nested (its steps, its lists), as the screen lays it out: a heading and the
 * line under it read together too (a line that says its heading again is said twice: the seller's "Sent for collection
 * to Sila Test Bank" over "Sent for collection to Sila Test Bank on 10 Nov", run K3 on Test, 11 November). A record the
 * card carries to lay itself out (a set, a company: it has an id, or the card holds it under `data`) is data, not words;
 * a company's name on its own (`names`) is a name, not a sentence.
 */
export function cardWords(screen: string, card: unknown, names: Set<string> = new Set()): { screen: string; words: Bi }[] {
  const out: { screen: string; words: Bi }[] = [];
  const add = (w: unknown): void => {
    // (as the screens lay it out: useTx tidies a name's own full stop at a sentence's end, "Co.. There")
    if (isBi(w)) { if (w.en && !(w.en === w.ar && names.has(w.en))) out.push({ screen, words: { en: tidy(w.en), ar: tidy(w.ar), ru: tidy(ruOf(w)) } }); }
    else if (Array.isArray(w)) for (const x of w) add(x);
    else if (w && typeof w === "object" && !("id" in w)) {
      const o = w as Record<string, unknown>, line = [o.sub, o.body, o.line, o.detail].find(isBi);
      if (isBi(o.title) && line && o.title.en && line.en) out.push({ screen: `${screen}, its heading and line`, words: { en: tidy(`${o.title.en}\n${line.en}`), ar: tidy(`${o.title.ar}\n${line.ar}`), ru: tidy(`${ruOf(o.title)}\n${ruOf(line)}`) } });
      for (const [k, x] of Object.entries(w)) if (k !== "data") add(x);
    }
  };
  add(card);
  return out;
}
