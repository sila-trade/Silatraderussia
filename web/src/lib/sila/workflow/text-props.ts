import type { Shipment, State } from "../types";
import { partOf } from "./messages";

// What every text a party reads must hold, whatever the step, the file or the words that wrote it: checked on every
// screen, notice and e-mail of every generated walk (journeys.test.ts), so a class of defect is found everywhere at
// once rather than on the one path a run by hand takes (the owner, 10 November).

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const localDay = (t: number) => new Date(t + 3 * 3_600_000).toISOString().slice(0, 10);

/** A text's sentences, each line and each sentence on its own; list lines ("- …") and facts ("File: …") left out. */
/** A line the measure doesn't read as sentences: a bullet, or a label and its value ("Last day: 12 Oct 2026"). */
const unread = (l: string) => /^\s*[-•]\s/.test(l) || /^\s*[\p{L} ]{2,24}:\s/u.test(l);
/** The mark that closes each quotation mark the pages open a party's own words with. */
const CLOSES: Record<string, string> = { '"': '"', "«": "»", "\u201c": "\u201d" };
/** Where each quotation in a line opens and closes (a mark with no closer after it opens none). */
function quoteSpans(l: string): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < l.length; i++) {
    const close = CLOSES[l[i]], j = close ? l.indexOf(close, i + 1) : -1;
    if (j > i) { out.push([i, j]); i = j; }
  }
  return out;
}
/**
 * One line's sentences (never inside brackets: "(Decree 24. Stockholm Convention)" is one sentence's reference, not two).
 * A party's own words, quoted, are one unit however many sentences they hold, and end the sentence that quotes them where
 * they end with a stop: `Gorizont Trade asks: "Extend the date. The vessel sails on 7 November." Send …` is two
 * sentences, never cut inside the quotation (manual run E5, F32: the bank's lead lost the request's first sentence, said
 * on the row below, and kept a stray quotation mark). `quoted` false: the quotation's own sentences each on their own.
 */
/** The abbreviations a citation writes before its number (Russian and English), whose stop ends no sentence. */
// (nor a Russian date's month, "1 дек. 2026 г.": the supplier's lead on its proceeds kept "2026 г." alone, its bank and
// day taken for a sentence said below; manual run 07)
const CITED = /(?:^|[\s(,;])(?:п|пп|подп|ст|ч|гл|разд|абз|прил|Art|Arts|para|paras|No|Nos|\d{1,2} (?:янв|февр|мар|апр|июн|июл|авг|сент|окт|нояб|дек))$/u;
function splitLine(l: string, quoted = true): string[] {
  const out: string[] = []; let depth = 0, from = 0;
  const spans = quoted ? quoteSpans(l) : [];
  for (let i = 0, q = 0; i < l.length; i++) {
    if (q < spans.length && i === spans[q][0]) {
      i = spans[q++][1];
      if (!depth && /[.!?]/.test(l[i - 1]) && /\s/.test(l[i + 1] ?? "")) { out.push(l.slice(from, i + 1)); from = i + 1; }
      continue;
    }
    const c = l[i]; depth += c === "(" ? 1 : c === ")" && depth > 0 ? -1 : 0;
    // (a citation's abbreviation ends no sentence: "приложение 1, п. 30", "ст. 114", "Art. 20", "No. 60")
    if (!depth && /[.!?]/.test(c) && /\s/.test(l[i + 1] ?? "") && !(c === "." && CITED.test(l.slice(from, i)))) { out.push(l.slice(from, i + 1)); from = i + 1; }
  }
  return [...out, l.slice(from)].map((x) => x.trim()).filter(Boolean);
}
/** The words a sentence quotes, each quotation as one (three words at least: a value read as "W.L.L." is no one's words). */
function quotesOf(x: string, names: string[], things: string[]): string[][] {
  // (the guillemets inside a company's own name, ООО «Балтика Фудс Трейдинг», quote no one: its name is said, not its
  // words; the walk of a broker's client off Sila, 15 December)
  const inName = (a: number, b: number) => names.some((n) => { if (n.length <= 3) return false; for (let i = x.indexOf(n); i >= 0; i = x.indexOf(n, i + 1)) if (i <= a && b < i + n.length) return true; return false; });
  return quoteSpans(x).filter(([a, b]) => !inName(a, b)).map(([a, b]) => wordsOf(x.slice(a + 1, b), names, things)).filter((w) => w.length >= 3);
}
/** Two quotations of the same words (or nearly: a stop or a name's spelling apart). */
const sameQuote = (x: string[], y: string[]) => { const inY = new Set(y); return x.filter((w) => inY.has(w)).length / Math.max(x.length, y.length) >= 0.9; };
function sentences(text: string): string[] {
  return text.split(/\n+/).filter((l) => !unread(l)).flatMap((l) => splitLine(l));
}
// (words that carry nothing alone: a sentence is the same as another by what it says, not by its names, dates and stops)
const LIGHT = new Set(["co", "a", "an", "to", "of", "on", "in", "at", "for", "by", "and", "or", "it", "its", "is", "was", "are", "be", "you", "your", "once", "with", "from", "this", "that", "has", "have", "then",
  "jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "sept", "oct", "nov", "dec",
  // (the months in Russian too, as its dates write them: a date is light in both languages)
  "января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"]);

/**
 * A sentence a text says twice, word for word or nearly (the bank's e-mail on a collection said "Agree to handle it,
 * or decline it; the documents come to you once you agree" in its line and again as its request, run K, 10 November).
 * Companies' names count as one word, so "Ningbo Kaida's documents come to you once…" and "The seller's documents come
 * to you once…" are the same sentence. `names`: the companies' names the text may hold.
 */
export function repeatedSentence(raw: string, rawNames: string[] = [], strict = false): string | undefined {
  const { text, names } = shielded(raw, rawNames);
  const ss = sentences(text).map((x) => ({ x, w: wordsOf(x, names) })).filter((y) => y.w.length >= 2);
  // (strict: a heading and the line under it, a step's title and its body: the line goes on from its heading, so only
  // the same sentence again counts, "Mark the goods released once customs releases them" over "Once customs releases
  // the goods, mark it here", never one that details it)
  const same = strict ? (x: string[], y: string[]) => { const inY = new Set(y); return x.filter((w) => inY.has(w)).length / Math.max(x.length, y.length) >= 0.75; } : alike;
  for (let i = 0; i < ss.length; i++) for (let j = i + 1; j < ss.length; j++)
    if (same(ss[i].w, ss[j].w)) return `"${ss[i].x.slice(0, 120)}" and "${ss[j].x.slice(0, 120)}"`;
  return undefined;
}
/**
 * A message's line that starts in lower case, a fragment read as it stands under its title: "arrived 11 Nov" under "New
 * dates", "by Kirovsk Shipping Agency" under "Delivery order submitted" (run K3's e-mails, 10 November). A name that
 * starts so ("eBL EBL-4 issued") is its own.
 */
export function lowerStart(text: string): string | undefined {
  const t = text.trim();
  return /^[a-z]/.test(t) && !/^(eBL|eUCP|e-mail)\b/.test(t) ? `starts in lower case: "${t.slice(0, 80)}"` : undefined;
}
/**
 * A page that says one thing twice (the owner's rule: a status shows once per screen): the same sentence, or nearly, in
 * two of its blocks or steps as the page shows them (page.ts pageSeen), or within one: a step headed "Record the originals
 * received" with a form under it headed the same (run L5 on Test, 11 November, D448). Run K3 on Test, 10 November: the bank's step
 * and the collection's step under it both said "Gorizont Trade marked your request as paid on 11 Nov 2026". Only
 * what is shown counts (a step not yet in hand shows its name and hint, never what it will say), and the same sentence:
 * "the documents released" heading one step and a sentence that only names it elsewhere is no repeat.
 */
export function saidTwiceOnPage(items: { where: string; heading?: string; lines: string[]; named?: boolean; group?: string }[], rawNames: string[] = [], rawThings: string[] = []): string | undefined {
  // (a row headed by a thing's name, a document in a list, names it: it says nothing the page could say again)
  const all = items.flatMap((it, i) => [it.named ? undefined : it.heading, ...it.lines].filter((t): t is string => !!t).flatMap((t) => {
    const { text, names, things } = shielded(t, rawNames, rawThings);
    return sentences(text).map((x) => ({ i, where: it.where, group: it.group, x, w: wordsOf(x, names, things), q: quotesOf(x, names, things) }));
  })).filter((y) => y.w.length >= 3);
  // (a party's own words, quoted, are one thing: quoted twice on a page they are said twice, whatever each sentence
  // says around them; the seller's link page quoted the importer's reason to cancel in its lead and in the card under
  // it, "the bank asks on behalf of …: "…"" over "Gorizont Trade asked on 17 Nov 2026: "…"", manual run E5, F41)
  const quotedBoth = (x: string[][], y: string[][]) => x.some((a) => y.some((b) => sameQuote(a, b)));
  for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++)
    // (rows of one list each say their own facts the same way, "Asked by customs · From you": never one thing twice)
    if (!(all[a].group && all[a].group === all[b].group) && (sameOnPage(all[a].w, all[b].w) || quotedBoth(all[a].q, all[b].q))) return `"${all[a].x.slice(0, 120)}" (${all[a].where}) and "${all[b].x.slice(0, 120)}" (${all[b].where})`;
  return undefined;
}
/**
 * A block whose heading names a company and whose lines name it again (the manual runs of 12 and 13 November, F2 and
 * the rest: "Waiting for Ningbo Everbright Lighting to accept your order" over "The file moves on once Ningbo Everbright
 * Lighting accepts it"; "Your documents for Severny Kapital Bank" over "Each goes to Severny Kapital Bank as it comes in"). Under a heading
 * that names it, a line says "it", or the company's role ("the bank", "the seller"). `companies`: the names the page
 * may show, in both languages (file-page.ts pageNames).
 */
export function namedAgain(items: { where: string; heading?: string; lines: string[]; named?: boolean }[], companies: string[]): string | undefined {
  const names = [...new Set(companies.filter((n) => n.trim().length > 3))].sort((a, b) => b.length - a.length);
  for (const it of items) {
    if (it.named || !it.heading) continue;
    // (a document's own name with its body in brackets, "the release request letter (Ministry of Health)", names a document)
    const head = it.heading.replace(/\([^)]*\)/g, "");
    const n = names.find((x) => head.includes(x));
    const line = n && it.lines.find((l) => l.includes(n));
    if (line) return `${it.where}: "${it.heading.slice(0, 100)}" names ${n}, and its line again: "${line.slice(0, 140)}"`;
  }
  return undefined;
}
/** Two sentences of a page that say the same: three in four of the longer's words in both, and the same documents where
 * both name some ("The delivery order isn't in yet" and "The commercial invoice isn't in yet" say two things). */
const sameOnPage = (x: string[], y: string[]) => {
  const tx = x.filter((w) => w.startsWith("thing")), ty = new Set(y.filter((w) => w.startsWith("thing")));
  if (tx.length && ty.size && !tx.some((w) => ty.has(w))) return false;
  const inY = new Set(y); return x.filter((w) => inY.has(w)).length / Math.max(x.length, y.length) >= 0.75;
};
/**
 * A line, less the sentences `said` says already, by the page check's own measure (saidTwiceOnPage): what a page shows
 * under a step that leads it, each thing once (file-page.ts guideStatus). Empty when it says nothing more.
 */
export function leftToSay(line: string, said: string, rawNames: string[] = [], rawThings: string[] = []): string {
  const { text, names, things } = shielded(said, rawNames, rawThings);
  const heard = sentences(text);
  const them = heard.map((x) => ({ w: wordsOf(x, names, things), n: numbersOf(x) }));
  const own = shielded(line, rawNames, rawThings);
  // (a party's own words said below, quoted or not: quoted there, or each of their sentences said there)
  const quotedBelow = heard.flatMap((x) => quotesOf(x, names, things));
  const saidOne = (x: string) => { const w = wordsOf(x, own.names, own.things), n = numbersOf(x);
    // (a sentence with a figure the page doesn't say, a reference or a day, says something new: the supplier's lead on its
    // proceeds lost the bank's remittance reference with the rest; manual run 07)
    return them.some((y) => n.every((z) => y.n.includes(z)) && ((w.length >= 3 && y.w.length >= 3 && sameOnPage(w, y.w)) || (w.length >= 2 && w.every((z) => y.w.includes(z))))); };
  // (a company's name in quotes after its legal form, ПАО «Банк «Санкт-Петербург», is its name, not words it said: the
  // supplier's lead on its proceeds went whole, the bank's name taken for a quotation said below; manual run 07)
  const legalForm = /(?:^|[\s(])(?:ООО|ОАО|ЗАО|ПАО|НАО|АО|ИП|ФГУП|ГУП|МУП|АНО)\s*$/u;
  const quoteSaid = (x: string) => quoteSpans(x).filter(([a]) => !legalForm.test(x.slice(0, a))).some(([a, b]) => { const q = x.slice(a + 1, b), w = wordsOf(q, own.names, own.things);
    return w.length >= 3 && (quotedBelow.some((y) => sameQuote(w, y)) || splitLine(q, false).every(saidOne)); });
  // (a line the measure doesn't read is kept as it is, never dropped unread: the seller's lead under a credit, "Needed
  // now: the goods have shipped. Under credit …, the documents were due at …", lost the credit's last day with it)
  return own.text.split(/\n+/).flatMap((l) => (unread(l) ? [{ x: l.trim(), keep: true }] : splitLine(l).map((x) => ({ x, keep: false })))).filter(({ x, keep }) => {
    if (keep) return !!x;
    // (the same, by the page check's measure; or nothing more than one sentence said already, its words and its figures
    // all in it: "Gorizont Trade marked it paid on 17 Nov 2026. Once the funds are with you, record the payment."
    // under a lead saying both and then whom to remit to, two words each once the names are set aside, so the measure
    // kept them: manual run 24)
    // (a sentence quoting a party goes whole where what it quotes is said below, and stays whole where only part of it
    // is: the bank's lead over the amendment asked kept the request's second sentence with a stray quotation mark, the
    // first being on the row below, F32; the seller's link page quoted the reason to cancel twice, F41)
    return !saidOne(x) && !quoteSaid(x);
  }).map(({ x }) => x).join(" ").replace(/\u2024/g, ".").trim();
}
/** A sentence's figures, each as it is written: "17 Nov 2026" holds 17 and 2026, "USD 1,000" holds 1 and 000. */
const numbersOf = (x: string): string[] => x.match(/\d+/g) ?? [];
/**
 * A row that says its day twice: in its heading and again on its line ("You marked the request as paid on 11 Nov 2026"
 * over "Klim Kurganov · 11 Nov 2026, 01:56", run K3 on Test). `day`: the row's day as its line writes it.
 */
export function dayTwice(item: { heading?: string; lines: string[] }, day?: string): string | undefined {
  return day && item.heading?.includes(day) ? `says ${day} in its heading and on its line: "${item.heading.slice(0, 120)}"` : undefined;
}
/**
 * A block that gives one deadline twice: "Due 16 Dec 2026, in 35 days. … present the documents by 16 Dec 2026" in the
 * supplier's lead under a credit (run L1 on Test, 11 November). A day as the pages write it (its number, its month, its
 * year), counted only where it is a deadline ("due", "by", "until", "before"; "до", "не позднее", "срок"): two things that happened on one day each say it ("sent the originals on 1 Oct 2026 …
 * presented to you on 1 Oct 2026"), which the full walks, all on one day, showed the first count to forbid (D454).
 */
const DEADLINE = /(?:\b(?:due|by|until|before|expires?|expiry|latest|deadline)\b|(?<![\p{L}])(?:до|не позднее|срок\S*|истека\S*)(?![\p{L}]))[^.\d:|]{0,12}$/iu;
export function dayRepeated(item: { heading?: string; lines: string[] }): string | undefined {
  const text = [item.heading ?? "", ...item.lines].join("\n"), seen = new Set<string>();
  for (const m of text.matchAll(/(?<!\d)\d{1,2} [^\s\d,.;:()·]+ \d{4}(?!\d)/g)) {
    if (!DEADLINE.test(text.slice(Math.max(0, m.index! - 30), m.index))) continue;
    if (seen.has(m[0])) return `says ${m[0]} twice as a deadline: "${text.replace(/\n/g, " | ").slice(0, 240)}"`;
    seen.add(m[0]);
  }
  return undefined;
}
/** A text with its companies' names kept whole: the stop in "Russia Shipping Agencies Co." ends no sentence. */
function shielded(text: string, names: string[], things: string[] = []): { text: string; names: string[]; things: string[] } {
  let t = text;
  // (only a name the text holds is swapped, in the same order: a split on one it doesn't hold changes nothing)
  const dotted = (l: string[]) => once(l, "dotted", () => [...new Set(l.filter((y) => y.includes(".")))]);
  const a = dotted(names), b = dotted(things);
  let m = pairs.get(a), order = m?.get(b);
  if (!m) pairs.set(a, (m = new WeakMap()));
  if (!order) m.set(b, (order = [...new Set([...a, ...b])].sort((x, y) => y.length - x.length)));
  // (a name's last stop that a capital follows ends its sentence too, as English writes one stop for both: "… the
  // applicant Gorizont Trade LLC Correct the documents …" is two sentences; kept whole, the two ran as one
  // and a lead said again what the card under it says, in English only: D467)
  for (const n of order) if (t.includes(n)) t = t.split(n).map((x, i, all) => (i === all.length - 1 ? x : x + (n.endsWith(".") && /^(\s*$|\s*\n|\s+\p{Lu})/u.test(all[i + 1]) ? ended(n) : whole(n)))).join("");
  // (and a name that ends its sentence still reads as the name)
  const kept = (l: string[]) => l.flatMap((n) => (n.endsWith(".") ? [whole(n), ended(n)] : [whole(n)]));
  return { text: t, names: once(names, "whole", () => kept(names)), things: once(things, "whole", () => kept(things)) };
}
const whole = (x: string) => x.replace(/\./g, "\u2024");
/** a name whose last stop also ends its sentence: its other stops kept whole */
const ended = (x: string) => `${whole(x.slice(0, -1))}.`;
/**
 * A list of names worked out once, not for every sentence: the page's measure runs on every plan (plan.ts leadSaysOnce,
 * every file on a desk) over a thousand names, sorted and split on each, for every sentence: the server's core tests and
 * CI's walks took twice as long from batch AP (D465). By the list itself while it lives, else by what it holds; the same
 * list as before, in the same order, so the measure is the same.
 */
const kept = new WeakMap<string[], Map<string, unknown>>(), byContent = new Map<string, unknown>();
// (two kept lists together, the companies' and the documents' names with a stop in them, in the order they are swapped)
const pairs = new WeakMap<string[], WeakMap<string[], string[]>>();
function once<T>(list: string[], k: string, make: () => T): T {
  let mine = kept.get(list);
  if (mine?.has(k)) return mine.get(k) as T;
  const c = `${k}\u0003${list.join("\u0000")}`;
  let r = byContent.get(c) as T | undefined;
  if (r === undefined) { r = make(); if (byContent.size >= 400) byContent.clear(); byContent.set(c, r); }
  if (!mine) kept.set(list, (mine = new Map()));
  mine.set(k, r);
  return r;
}
/** A name as it stands in a text, never as the start of a longer word ("Document" in "Documents"). */
const wordEnd = (n: string) => new RegExp(`${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}\\p{M}])`, "gu");
/** A list's number by what it holds, worked out once for each list (the same names in a new list, the same number). */
const listIds = new WeakMap<string[], number>(), contentIds = new Map<string, number>();
let lastListId = 0;
function listId(list: string[]): number {
  let id = listIds.get(list);
  if (id === undefined) {
    const c = list.join("\u0000");
    id = contentIds.get(c);
    if (id === undefined) { if (contentIds.size >= 2000) contentIds.clear(); id = ++lastListId; contentIds.set(c, id); }
    listIds.set(list, id);
  }
  return id;
}
// (each sentence's words worked out once for each sentence and lists of names: a page says the same sentences at every
// step, and each looks for a thousand names; the walks spent a quarter of their time here, 11 November)
const wordsKept = new Map<string, string[]>();
/**
 * A sentence's words, a company's name (and "the seller", "the importer"…) counting as one, the same for every company;
 * a thing's name (a document's) one word of its own, so "The delivery order isn't in yet" and "The commercial invoice
 * isn't in yet" are two sentences, as they say two things (the declaration sheet's first walk, 11 November).
 */
function wordsOf(x: string, names: string[] = [], things: string[] = []): string[] {
  const k = `${listId(names)}|${listId(things)}|${x}`;
  const hit = wordsKept.get(k);
  if (hit) return hit;
  const r = wordsOfNow(x, names, things);
  if (wordsKept.size >= 50000) wordsKept.clear();
  wordsKept.set(k, r);
  return r;
}
function wordsOfNow(x: string, names: string[], things: string[]): string[] {
  let t = x;
  // (each name swapped once, the longest first, for a mark no shorter name can match inside: "credit" never inside
  // "letter of credit"; a document by its own number, the same in each of its spellings)
  // (each thing's number from the whole list, so a thing is the same word in every sentence; only the names the
  // sentence holds swapped, in the list's order: D465)
  // (a name only where it ends a word: "Document" is never inside "Documents", the documents in general; run 355, D469)
  for (const [n, id, re] of once(things, "marks", () => {
    const ids = new Map<string, number>(), key = (n: string) => n.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
    return [...new Set(things.filter((y) => y.length >= 3))].sort((a, b) => b.length - a.length).map((n): [string, number, RegExp] => {
      if (!ids.has(key(n))) ids.set(key(n), ids.size);
      return [n, ids.get(key(n))!, wordEnd(n)];
    });
  })) if (t.includes(n)) t = t.replace(re, `\u0001${id}\u0001`);
  for (const [n, re] of once(names, "longest", () => [...new Set(names.filter((y) => y.length >= 3))].sort((a, b) => b.length - a.length).map((n): [string, RegExp] => [n, wordEnd(n)])))
    if (t.includes(n)) t = t.replace(re, "\u0002");
  t = t.replace(/\u0001(\d+)\u0001/g, " thing$1 ").replace(/\u0002/g, " co ");
  // (combining marks belong to their word: an accented letter is one word, never two)
  const all = t.toLowerCase().replace(/\p{M}/gu, "").replace(/['’]s\b/g, "").replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean)
    .map((w) => (w === "the" || w === "seller" || w === "buyer" || w === "importer" || w === "supplier" ? "co" : w));
  // (what the sentence says: its words that carry something, each once; numbers and dates aside)
  return [...new Set(all.filter((w) => !LIGHT.has(w) && !/^\d+$/.test(w) && !/^sf$/.test(w)))];
}
/** Two sentences that say the same: the shorter's words, four in five of them at least, in the longer. */
function alike(x: string[], y: string[]): boolean {
  const [a, b] = x.length <= y.length ? [x, y] : [y, x];
  const inB = new Set(b);
  // (two words at least, all of them in the other where it has three or fewer, four in five where more)
  const shared = a.filter((w) => inB.has(w)).length;
  return a.length >= 2 && (a.length <= 3 ? shared === a.length : shared / a.length >= 0.8);
}
/**
 * The sentences of `extra` that `said` doesn't say already, in other words or the same (`extra` and `said` each in
 * one language): what an e-mail's request adds to the event's own line (mail/templates.ts).
 */
export function notSaid(rawExtra: string, rawSaid: string, rawNames: string[] = []): number[] {
  const { text: extra, names } = shielded(rawExtra, rawNames), said = shielded(rawSaid, rawNames).text;
  const told = sentences(said).map((x) => wordsOf(x, names)).filter((w) => w.length >= 2);
  // (a request sentence goes only where the line says all it says: "Agree under your reference, or decline it with your
  // reason" stays beside "Handle it, or decline it", as it says more)
  const covered = (w: string[], t: string[]) => { const inT = new Set(t); return w.filter((x) => inT.has(x)).length / w.length >= 0.8; };
  return sentences(extra).map((x, i) => ({ i, w: wordsOf(x, names) })).filter((y) => y.w.length < 2 || !told.some((t) => covered(y.w, t))).map((y) => y.i);
}
/** A text's sentences, as notSaid counts them. */
export const sentencesOf = (text: string) => sentences(text);

/** An eBL named in one text as a bill of lading as well, the one document under two names ("issues its bill of lading
 * … Then you pass the eBL to the bank", run L12, D474); its full name and a paper bill it may turn into are not that. */
export const eblCalledBill = (text: string): boolean => {
  // (its full name and a paper bill set aside; "the electronic bill" names it too: "The bill of lading here is a copy:
  // title passes only by transfer of the electronic bill", the bank's set page, run L12)
  const t = text.replace(/electronic bill of lading(?: \(eBL\))?|paper bills? of lading/gi, "");
  return (/\beBL\b/.test(text) || /\belectronic bill\b/i.test(t)) && /\bbill of lading\b/i.test(t);
};

// (the verb and its own day: "Arrives: the Big Port of Saint Petersburg · 10 Nov 2026", "ships around 8 Nov"; never past another verb to
// its day, as "Left 1 Oct · arrives 31 Oct"; the patterns made once, not for every text)
const EN_DATE = "(\\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\\.?(?: (\\d{4}))?";
const EN_SPAN = "(?:(?!\\b(?:arrives|ships|sails|departs|leaves port|arrived|shipped|sailed|departed|left)\\b)[^.;\\n]){0,40}?";
const EN_COMING = new RegExp(`\\b(arrives|ships|sails|departs|leaves port)\\b${EN_SPAN}\\b${EN_DATE}`, "gi");
const EN_DONE = new RegExp(`\\b(arrived|shipped|sailed|departed|left)\\b${EN_SPAN}\\b${EN_DATE}`, "gi");
// (and in Russian: "прибывает 10 ноября" once it has come, "прибыл 28 ноября" before it)
const RU_MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
const RU_DATE = `(\\d{1,2}) (${RU_MONTHS.join("|")})(?: (\\d{4}))?`;
const RU_SPAN = "(?:(?!(?<![\\p{L}])(?:прибывает|отгружается|отправляется|прибыл[аио]?|отгружен[аоы]?|отправлен[аоы]?)(?![\\p{L}]))[^.;\\n]){0,40}?";
const RU_COMING = new RegExp(`(?<![\\p{L}])(прибывает|отгружается|отправляется)(?![\\p{L}])${RU_SPAN}${RU_DATE}`, "giu");
const RU_DONE = new RegExp(`(?<![\\p{L}])(прибыл[аио]?|отгружен[аоы]?|отправлен[аоы]?)(?![\\p{L}])${RU_SPAN}${RU_DATE}`, "giu");
/**
 * A day said in the wrong tense for today: "arrives 10 Nov" once the tenth has come, "arrived 28 Nov" before it
 * (the dates card and the e-mail's arrival line read "Arrives" on the day the goods came in, run K, 10 November).
 */
/**
 * A change said where nothing changed: "Goods: Flags and paving tiles → Flags and paving tiles" above the code's change
 * (manual run E1, D803). A change is said only where its value changed (docs/build/FACTS-PLAN.md, step 4): the first
 * "a → a" in the text, or none.
 */
export function changedToItself(text: string): string | undefined {
  // (a value runs to the end of its sentence or line: goods are listed with semicolons, "A → A; meat of bovine animals")
  for (const m of text.matchAll(/([^:;.\n(]+?)\s*→\s*([^.\n)→]+)/g)) {
    const was = m[1].trim(), is = m[2].trim();
    if (!was || !is) continue;
    // (the value before the arrow closes the phrase before it: "from A → A")
    const same = (x: string) => x === is;
    if (same(was)) return `${was} → ${was}`;
    const tail = was.split(/\s+/);
    for (let i = 1; i < tail.length; i++) { const x = tail.slice(i).join(" "); if (same(x)) return `${x} → ${x}`; }
  }
  return undefined;
}

export function tenseSlips(text: string, now: number): string[] {
  const out: string[] = [], today = localDay(now), year = Number(today.slice(0, 4));
  // (a text with no day in it says no day too early or too late)
  if (!/\d/.test(text)) return out;
  const day = (d: string, m: string, y?: string) => `${y ?? year}-${String(MONTHS.indexOf(m.slice(0, 3).toLowerCase()) + 1).padStart(2, "0")}-${d.padStart(2, "0")}`;
  const ruDay = (d: string, m: string, y?: string) => `${y ?? year}-${String(RU_MONTHS.indexOf(m.toLowerCase()) + 1).padStart(2, "0")}-${d.padStart(2, "0")}`;
  for (const m of text.matchAll(EN_COMING)) if (day(m[2], m[3], m[4]) < today) out.push(`says "${m[0]}" after that day`);
  for (const m of text.matchAll(EN_DONE)) if (day(m[2], m[3], m[4]) > today) out.push(`says "${m[0]}" before that day`);
  for (const m of text.matchAll(RU_COMING)) if (ruDay(m[2], m[3], m[4]) < today) out.push(`says "${m[0].trim()}" after that day`);
  for (const m of text.matchAll(RU_DONE)) if (ruDay(m[2], m[3], m[4]) > today) out.push(`says "${m[0].trim()}" before that day`);
  return out;
}

/**
 * Companies a text about the file names that have never had a part in it (`ever`: every company that has, at any step):
 * a text names the file's own parties, never another file's or another account's.
 */
export function strangersNamed(st: Pick<State, "orgs" | "docs">, s: Shipment, text: string, ever: Set<string>): string[] {
  const out: string[] = [];
  const all = Object.values(st.orgs);
  for (const o of all) {
    if (o.kind === "operator" || o.kind === "customs" || o.kind === "agency" || ever.has(o.id)) continue;
    // (whether it is on the file, asked only of a company the text names: the cheap look first)
    let part: boolean | undefined;
    for (const n of [o.name.en, o.short.en]) {
      if (!n || n.length < 8) continue;
      const i = text.indexOf(n);
      if (i < 0 || /[\p{L}\d]$/u.test(text.slice(0, i)) || /^[\p{L}\d]/u.test(text.slice(i + n.length))) continue;
      if ((part ??= partOf(st, s, o.id))) break;
      // (a longer name that holds it is another company's: its own)
      if (all.some((x) => x.id !== o.id && [x.name.en, x.short.en].some((y) => y && y.length > n.length && y.includes(n) && text.includes(y)))) continue;
      out.push(o.name.en);
      break;
    }
  }
  return out;
}
