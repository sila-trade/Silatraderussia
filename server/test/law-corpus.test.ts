import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { agencyChecks, PLAN_RULES, suggestPath } from "@core/agency";
import { originGroup, RULES } from "@core/catalog";
import { DTS1_LAW } from "@core/broker-ui";
import { CHECK_LAW } from "@core/check-law";
import { LIBRARY } from "@core/library";
import { GROUPS } from "@core/conformity";
import { originClaim } from "@core/engine";
import { SHEET } from "@core/guide";
import { EBL_TERMS_BASIS, PAPER_BASIS, PARTY, titleNext } from "@core/parties";
import { authorityOf, BODY, BODY_BY_CODE, citeText, INSTRUMENT, INSTRUMENTS, type Cite } from "@core/law";
import { meets, readsLines, REQUIREMENTS, type FileFacts, type TariffLine, type Trigger } from "@core/regulation";
import * as LISTS from "@core/regulation/lists";
import { NOT_AT_IMPORT, TECH_REGS } from "@core/regulation/tech-regs";
import { PURPOSES } from "@core/types";
import { seed } from "@core/seed";
import { spellOut } from "@core/spell";
import { SOURCES } from "../src/regulation/sources";
import { lineOf, setTariff, type TariffData } from "@core/tariff";

// The regulatory corpus holds together (docs/adr/0025): every citation a rule makes names an instrument Sila lists, and
// where Sila holds its text, an article that text has; every instrument whose text Sila holds has its file and its
// source in the build; every agency the tariff names is a body Sila knows, with a requirement that brings it in.

const LAW = path.join(__dirname, "../../web/public/law");
/** the official sources the corpus is read from, and links to (the owner, 23 November 2026: no commercial publisher's copy) */
// (the state's and the Union's portals, the Commission's site, the Bank of Russia, and a treaty's depositary or secretariat)
const OFFICIAL_HOSTS = /^(actual\.pravo\.gov\.ru|publication\.pravo\.gov\.ru|pravo\.gov\.ru|docs\.eaeunion\.org|eec\.eaeunion\.org|eaeunion\.org|www\.cbr\.ru|treaties\.un\.org|www\.basel\.int|www\.pops\.int|www\.pic\.int|osjd\.org|www\.wcoomd\.org|e-cis\.info|cis\.minsk\.by|www\.imo\.org)$/;
const texts = new Map<string, { provisions: { id: string }[] }>();
const text = (id: string) => {
  if (!texts.has(id)) texts.set(id, JSON.parse(fs.readFileSync(path.join(LAW, `${id}.json`), "utf8")));
  return texts.get(id)!;
};

/** Every citation inside a value: any object with a `law` naming an instrument. */
function cites(x: unknown, out: Cite[] = [], seen = new Set<unknown>()): Cite[] {
  if (!x || typeof x !== "object" || seen.has(x)) return out;
  seen.add(x);
  if (Array.isArray(x)) { for (const y of x) cites(y, out, seen); return out; }
  const o = x as Record<string, unknown>;
  if (typeof o.law === "string" && Object.keys(o).every((k) => ["law", "art", "item"].includes(k))) out.push(o as Cite);
  for (const v of Object.values(o)) cites(v, out, seen);
  return out;
}

describe("the corpus", () => {
  const st = seed();
  const all = [
    ...cites(REQUIREMENTS), ...cites(PLAN_RULES), ...cites(GROUPS), ...cites(CHECK_LAW), ...cites(DTS1_LAW),
    // and what the rules say on the example files
    ...st.shipments.flatMap((s) => [st.orgs.rsn, st.orgs.rpn].filter(Boolean).flatMap((o) => cites([suggestPath(st, s, o), agencyChecks(st, s, o)]))),
    ...st.shipments.flatMap((s) => cites(originClaim(st, s))),
    // the eBL's parties, the papers they give and every way its title moves (research/26)
    ...cites([PARTY, PAPER_BASIS, EBL_TERMS_BASIS]),
    ...(["lc", "cad", "open"] as const).flatMap((payment) => {
      const s = { ...st.shipments[0], payment, sellerBank: "severny", bank: "severny" };
      return cites(titleNext(st, s, { form: "to_order", holder: "severny", steps: [{ kind: "endorsed", by: s.exporter, to: "severny" }] }));
    }),
  ];

  // (a floor for the gathering itself: the example files claim no tariff preference, so their origin claims cite nothing)
  it("finds the rules' citations", () => {
    expect(all.length).toBeGreaterThan(150);
  });

  // (section 2.16 once came out empty of the OCR: the radio-electronic means built into other goods, whatever their code, are
  // asked their permit document by it, regulation/radio.ts)
  it("Decision 30's section 2.16 is in the corpus whole: its three rows of codes, and the note that it holds what is built into other goods", () => {
    const held = text("eec-30-2015-current").provisions as unknown as { text: { ru: string } }[];
    const section = held.map((p) => p.text.ru).find((t) => t.includes("2.16. Радиоэлектронные средства и (или) высокочастотные устройства")) ?? "";
    expect(section).not.toBe("");
    for (const code of ["из 8419", "из 8517", "из 8526", "из 90"]) expect(section, code).toContain(code);
    expect(section).toMatch(/встроены либо входят в состав товаров, вне\s+зависимости от кодов ТН ВЭД ЕАЭС/);
  });

  it("every citation names an instrument Sila lists, and an article its text has", () => {
    const bad: string[] = [];
    for (const c of all) {
      const i = INSTRUMENT[c.law];
      if (!i) { bad.push(`${c.law}: not listed`); continue; }
      if (i.text === "reference" || !c.art) continue;
      if (!text(c.law).provisions.some((p) => p.id === c.art)) bad.push(`${citeText([c]).en}: no such article in ${c.law}.json`);
    }
    expect([...new Set(bad)]).toEqual([]);
  });

  it("a requirement's citation of a point is to the wording in force where the library holds the decision as adopted and in force", () => {
    const twin = (law: string) => !!INSTRUMENT[`${law}-current`];
    expect(all.filter((c) => c.art && twin(c.law)).map((c) => citeText([c]).en)).toEqual([]);
    expect(all.some((c) => c.law === "cu-299-2010-current" && c.art === "A2-17")).toBe(true);
  });

  // (a point of an act the Commission has amended since is cited from its wording in force, never from the text as adopted
  // that the portal keeps: Decision 257's Instruction, cited at a point of its 2010 text, sent the reader to the CU's
  // tariff and code; audit 14.12, RL-03. The portal says "Внесены изменения и дополнения" on each such act's card.)
  it("no requirement cites a point of an act as adopted that the Commission has amended since", () => {
    const amended = ["cu-257-2010", "cu-299-2010", "cu-317-2010", "cu-318-2010"];
    expect(all.filter((c) => c.art && amended.includes(c.law)).map((c) => citeText([c]).en)).toEqual([]);
  });

  it("every instrument whose text Sila holds has its file, with its source and provisions, and is in the build", () => {
    const built = new Set((JSON.parse(fs.readFileSync(path.join(__dirname, "../../scripts/law/sources.json"), "utf8")) as { id: string }[]).map((x) => x.id));
    for (const i of INSTRUMENTS.filter((x) => x.text !== "reference")) {
      expect(built.has(i.id), `${i.id} in scripts/law/sources.json`).toBe(true);
      const t = text(i.id) as { source?: { url: string; sha256: string; official?: boolean }; provisions: { id: string; text: Record<string, string>; blank?: boolean }[] };
      // read from its official source only: pravo.gov.ru, or the EAEU's legal portal (scripts/law/official.py)
      expect(t.source?.official, i.id).toBe(true);
      expect(new URL(t.source!.url).host, i.id).toMatch(OFFICIAL_HOSTS);
      expect(t.source?.sha256, i.id).toMatch(/^[0-9a-f]{64}$/);
      expect(t.provisions.length, i.id).toBeGreaterThan(0);
      // an article printed as its number alone is marked blank; any other has its text
      for (const p of t.provisions) expect(p.blank || Object.values(p.text).join("").trim().length > 0, `${i.id} ${p.id}`).toBe(true);
    }
    for (const id of built) expect(INSTRUMENT[id], `${id} listed in law.ts`).toBeDefined();
  });

  it("no instrument links to a commercial publisher's copy, and every text held is the official source's", () => {
    expect(INSTRUMENTS.filter((i) => /alta\.ru|consultant\.ru|garant\.ru|cntd\.ru|tks\.ru/.test(i.source)).map((i) => i.id)).toEqual([]);
    for (const f of fs.readdirSync(LAW).filter((x) => x.endsWith(".json"))) {
      const t = JSON.parse(fs.readFileSync(path.join(LAW, f), "utf8")) as { source: { url: string; official?: boolean }; amendments?: { id: string }[] };
      expect(t.source.official && OFFICIAL_HOSTS.test(new URL(t.source.url).host), f).toBe(true);
      // (the acts that amend it, each its own official text)
      for (const a of t.amendments ?? []) {
        const x = JSON.parse(fs.readFileSync(path.join(LAW, "amendments", `${a.id}.json`), "utf8")) as { source: { url: string; official?: boolean } };
        expect(x.source.official && new URL(x.source.url).host === "docs.eaeunion.org", `${f}: ${a.id}`).toBe(true);
      }
    }
  });

  it("every agency the tariff names is a body Sila knows, with a requirement that brings it in", () => {
    const tariff = JSON.parse(fs.readFileSync(path.join(__dirname, "../../web/public/data/ru-tariff.json"), "utf8")) as { lines: unknown[][] };
    const codes = new Set<number>();
    for (const l of tariff.lines) for (const a of (l[5] as number[]) ?? []) codes.add(a);
    expect(codes.size).toBeGreaterThan(10);
    const missing: string[] = [];
    for (const n of codes) {
      const body = BODY_BY_CODE[n];
      if (!body || !BODY[body]) { missing.push(`agency ${n}: no body`); continue; }
      const named = REQUIREMENTS.some((r) => JSON.stringify(r.when).match(new RegExp(`"agency":\\[[^\\]]*\\b${n}\\b`)));
      if (!named) missing.push(`agency ${n} (${body}): no requirement`);
    }
    expect(missing).toEqual([]);
  });

  it("every technical regulation is in the library and comes into a file by its customs list or a requirement, or says why not (QA RG-10)", () => {
    const tariff = JSON.parse(fs.readFileSync(path.join(__dirname, "../../web/public/data/ru-tariff.json"), "utf8")) as { lists: { conformity: string[] } };
    // (by number: a list's label may carry another year than the regulation's own, as 042 did)
    const listed = new Set(tariff.lists.conformity.map((l) => l.match(/(\d{3})\/\d{4}/)?.[1]));
    const cited = new Set(REQUIREMENTS.flatMap((r) => r.cite.map((c) => c.law)));
    const wrong: string[] = [];
    for (const [no, law] of TECH_REGS) {
      if (!INSTRUMENT[law]) wrong.push(`${no}: ${law} not in the library`);
      const comes = listed.has(no.slice(0, 3)) || cited.has(law);
      if (!comes && !NOT_AT_IMPORT[no]) wrong.push(`${no}: no customs list read, no requirement, no reason`);
      if (comes && NOT_AT_IMPORT[no]) wrong.push(`${no}: comes in, yet kept as not coming in`);
    }
    const regs = new Set(TECH_REGS.map(([, law]) => law));
    for (const i of INSTRUMENTS) if (i.kind === "technical-regulation" && !regs.has(i.id)) wrong.push(`${i.id}: not in TECH_REGS`);
    for (const no of Object.keys(NOT_AT_IMPORT)) if (!TECH_REGS.some(([n]) => n === no)) wrong.push(`${no}: a reason for no regulation`);
    expect(wrong).toEqual([]);
  });

  it("every requirement cites the corpus (a practice rule says where it comes from), says who decides, and reads in Russian", () => {
    for (const r of REQUIREMENTS) {
      expect(r.cite.length > 0 || (r.basis === "practice" && !!r.ask?.source), r.id).toBe(true);
      expect(BODY[r.body], r.id).toBeDefined();
      expect(r.what.en && r.what.ru, r.id).toBeTruthy();
      // (its basis is "text" only where an act it cites is held in the library, in full or in part)
      if (r.basis === "text") expect(r.cite.some((c) => INSTRUMENT[c.law]?.text !== "reference"), r.id).toBe(true);
    }
  });
});

// The registry's connections: every code a rule reads is a code of
// ТН ВЭД ЕАЭС, every rule that reads the goods fires on some of them, each rule is whole (its documents, its
// lists, its languages), the test groups reach the lines their agency releases, the watcher watches rules that exist,
// and the guide that explains a document names the law the rules apply.
const TARIFF = JSON.parse(fs.readFileSync(path.join(__dirname, "../../web/public/data/ru-tariff.json"), "utf8")) as
  { lines: [string, string, string, number, number, number[], number[], string, number][]; decrees: string[]; marked?: Record<string, string[]>; added?: Record<string, string>; corrected?: Record<string, string>; pref?: Record<string, string>;
    conformityRows?: [string, number | null, string, "certificate" | "declaration", number, string][]; conformityOf?: Record<string, string> };
/** a line's conformity list rows, as tariff.ts reads them */
const ROWS = (code: string) => (TARIFF.conformityOf?.[code] ?? "").split(",").filter(Boolean).map((i) => TARIFF.conformityRows![Number(i)]).map(([reg, item, , doc, part]) => ({ key: `${reg}#${item ?? ""}#${doc}`, reg, doc, part: !!part }));
// (the EAEU's tariff preferences on a line: "D" the developing countries' list, "L" the least developed ones', lower case in part)
const prefOf = (m?: string): TariffLine["pref"] => (m ? { ...(/d/i.test(m) ? { developing: /D/.test(m) ? "whole" as const : "part" as const } : {}), ...(/l/i.test(m) ? { least: /L/.test(m) ? "whole" as const : "part" as const } : {}) } : undefined);
// (and the free trade agreements whose rate on a line is below the ЕТТ's, as tariff.ts works them out)
setTariff(JSON.parse(fs.readFileSync(path.join(__dirname, "../../web/public/data/ru-tariff.json"), "utf8")) as TariffData);
const LINES: TariffLine[] = TARIFF.lines.map((l) => ({ code: l[0], agencies: l[5], prohibited: l[6], ...(l[8] >= 0 ? { decree: TARIFF.decrees[l[8]] } : {}), ...(TARIFF.pref?.[l[0]] ? { pref: prefOf(TARIFF.pref[l[0]]) } : {}), ...(TARIFF.conformityOf?.[l[0]] ? { listed: ROWS(l[0]) } : {}),
  ...(lineOf(l[0])?.fta ? { fta: lineOf(l[0])!.fta } : {}) }));
const under = (p: string) => LINES.filter((l) => l.code.startsWith(p));
const codesOf = (t: Trigger): string[] => ("hs" in t ? [...t.hs] : "all" in t ? t.all.flatMap(codesOf) : "any" in t ? t.any.flatMap(codesOf) : "not" in t ? codesOf(t.not) : []);
/** a text the Russian platform shows: in Russian (Cyrillic), never left in English */
const russian = (x?: { ru?: string }) => !x || /[\u0400-\u04FF]/.test(x.ru ?? "");

describe("the registry's connections", () => {
  it("every code a list or a requirement names is under a line of ТН ВЭД ЕАЭС", () => {
    const bad: string[] = [];
    // (a list of countries, the embargo's origins, names no code)
    for (const [name, v] of Object.entries(LISTS)) if (Array.isArray(v) && !name.endsWith("COUNTRIES")) for (const c of v as string[]) if (!under(c).length) bad.push(`${name}: ${c}`);
    for (const r of REQUIREMENTS) for (const c of codesOf(r.when)) if (!under(c).length) bad.push(`${r.id}: ${c}`);
    expect(bad).toEqual([]);
  });

  it("every requirement that reads the goods fires on some line, by sea, land or air, from an origin it names before it ends", () => {
    // (and from each country a requirement names, a free trade agreement's partner among them, by its own group)
    const named = (t: Trigger): string[] => ("country" in t ? [...t.country] : "all" in t ? t.all.flatMap(named) : "any" in t ? t.any.flatMap(named) : "not" in t ? named(t.not) : []);
    // (and a line whose invoice names a trademark, a fact of the line: engine.ts lineMeets)
    const files: FileFacts[] = [{ originGroup: "other", mode: "sea", on: "2027-06-01" }, { originGroup: "developing", mode: "land", on: "2027-06-01" }, { originGroup: "other", mode: "air", firstImport: true, on: "2027-06-01" },
      { originGroup: "other", mode: "sea", on: "2027-06-01", branded: true },
      { originGroup: "other", mode: "sea", origin: "DE", on: "2026-11-01" },
      ...PURPOSES.map((purpose): FileFacts => ({ originGroup: "other", mode: "sea", on: "2027-06-01", purpose })),
      ...[...new Set(REQUIREMENTS.flatMap((r) => named(r.when)))].map((c): FileFacts => ({ originGroup: originGroup(c), mode: "sea", origin: c, on: "2026-11-01" }))];
    // (and a line whose invoice names a species of CITES Appendix I, or a drone's built-in transmitter, facts of the line: tariff.ts tariffLines)
    const lines: TariffLine[] = [...LINES, { ...LINES.find((l) => l.code.startsWith("0106"))!, cites: 1 }, { ...LINES.find((l) => l.code.startsWith("8806"))!, radio: true }];
    const dead = REQUIREMENTS.filter((r) => readsLines(r.when) && !lines.some((l) => files.some((f) => meets(r.when, l, f) === true))).map((r) => r.id);
    expect(dead).toEqual([]);
  });

  it("each requirement is whole: one id, a document where it asks one, an age limit only on a bar, every text in Russian", () => {
    const ids = REQUIREMENTS.map((r) => r.id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
    const iids = INSTRUMENTS.map((i) => i.id);
    expect(iids.filter((id, i) => iids.indexOf(id) !== i)).toEqual([]);
    for (const r of REQUIREMENTS) {
      if (r.ask) expect(r.doc, r.id).toBeDefined();
      // a document that depends on a list Sila can't read (the species, the substance) is not asked of everyone
      expect(!!(r.onList && r.ask), r.id).toBe(false);
      expect(russian(r.what) && russian(r.unmet?.what) && russian(r.ask?.note) && russian(r.onList), r.id).toBe(true);
    }
  });

  it("a requirement fires only on agencies of its own body's authority (customs' restricted-goods rule aside, and CITES's question, asked of the goods of animal or plant origin)", () => {
    const agencyOf = (t: Trigger): number[] => ("agency" in t ? t.agency : "all" in t ? t.all.flatMap(agencyOf) : "any" in t ? t.any.flatMap(agencyOf) : []);
    // (CITES's list, Решение № 30 раздел 2.7, names species, not codes: its question goes on the lines the veterinary and the
    // quarantine lists name, and only as a question, never a decision of its body's to wait for)
    expect(REQUIREMENTS.find((r) => r.id === "cites")?.onList).toBeTruthy();
    const bad = REQUIREMENTS.filter((r) => r.body !== "ru-fts" && r.id !== "cites").flatMap((r) => agencyOf(r.when).filter((n) => !BODY_BY_CODE[n] || authorityOf(BODY_BY_CODE[n]) !== authorityOf(r.body)).map((n) => `${r.id}: ${n}`));
    expect(bad).toEqual([]);
  });

  it("a superseded instrument is cited only where its note says what of it still applies", () => {
    for (const c of cites(REQUIREMENTS)) {
      const i = INSTRUMENT[c.law];
      if (i?.status === "superseded") expect(i.note?.en, c.law).toMatch(/still/);
    }
  });

  it("the test groups' codes are tariff lines, and each reaches lines its agency releases", () => {
    for (const g of GROUPS) {
      const nums = Object.entries(BODY_BY_CODE).filter(([, b]) => authorityOf(b) === g.agency).map(([n]) => Number(n));
      const lines = g.hs.flatMap(under);
      for (const c of g.hs) expect(under(c).length, `${g.id}: ${c}`).toBeGreaterThan(0);
      if (g.hs.length) expect(lines.some((l) => l.agencies.some((a) => nums.includes(a))), g.id).toBe(true);
    }
  });

  it("the watcher's sources name rules and requirements that exist", () => {
    const known = new Set([...RULES.map((r) => r.id), ...REQUIREMENTS.map((r) => r.id)]);
    expect(SOURCES.flatMap((s) => s.rules.filter((r) => !known.has(r)).map((r) => `${s.id}: ${r}`))).toEqual([]);
  });

  it("the tariff's own marks name lines it has, and agencies Sila knows", () => {
    const has = new Set(LINES.map((l) => l.code));
    for (const k of [...Object.keys(TARIFF.marked ?? {}), ...Object.keys(TARIFF.added ?? {}), ...Object.keys(TARIFF.corrected ?? {})]) expect(has.has(k), k).toBe(true);
    const unknown = [...new Set(LINES.flatMap((l) => [...l.agencies, ...(l.prohibited ?? [])]))].filter((n) => !BODY_BY_CODE[n]);
    expect(unknown).toEqual([]);
  });

  it("every law the document guide, the library and the checklist name in a citation is in the corpus, at an article its text has", () => {
    const named = INSTRUMENTS.flatMap((i) => [i.short.en, spellOut(i.short.en)].map((n) => ({ n, id: i.id })));
    // the instrument a citation names: by its short name, the start of it, or the numbered end of it ("№ 289-ФЗ")
    const lawOf = (name: string) => [...new Set(named.filter((x) => x.n === name || x.n.startsWith(`${name} `) || (/\d/.test(name) && x.n.endsWith(name))).map((x) => x.id))];
    const texts: string[] = [];
    const walk = (x: unknown) => { if (typeof x === "string") texts.push(x); else if (x && typeof x === "object") Object.values(x).forEach(walk); };
    walk([SHEET, LIBRARY, RULES.map((r) => r.note)]);
    const bad: string[] = [];
    let seen = 0;
    for (const t of texts) for (const m of t.matchAll(/\(([^()]*?(?:Art\.|Arts\.|item)\s[^()]*)\)/g)) {
      for (const part of m[1].split(";").map((x) => x.trim())) {
        const at = part.match(/^(.+?),?\s+(?:Arts?\.|items?)\s+([\d.,–\s]+(?:and\s+[\d.]+)?)$/);
        if (!at) continue;
        const ids = lawOf(at[1].trim());
        if (ids.length !== 1) { bad.push(`${part}: ${ids.length ? `names ${ids.join(" or ")}` : "no instrument"}`); continue; }
        seen++;
        if (INSTRUMENT[ids[0]].text === "reference") continue;
        for (const n of at[2].split(/,|and|–/).map((x) => x.trim()).filter(Boolean))
          if (!text(ids[0]).provisions.some((p) => p.id === n)) bad.push(`${part}: ${ids[0]} has no article ${n}`);
      }
    }
    expect(seen).toBeGreaterThan(5);
    expect([...new Set(bad)]).toEqual([]);
  });
});

// The texts the corpus holds are the acts as printed (L1-02, L1-04, L1-05, L1-06, L1-07, L1-14, L5-10).
describe("the corpus's texts", () => {
  type Prov = { id: string; marker?: string; blank?: boolean; text: Record<string, string> };
  const prov = (id: string) => (text(id) as unknown as { provisions: Prov[] }).provisions;
  const ru = (p?: Prov) => p?.text.ru ?? "";
  const bank = fs.readdirSync(LAW).filter((f) => /^ru-cbr-.*\.json$/.test(f)).map((f) => f.replace(".json", ""));

  it("a text of the Bank of Russia reads as Russian, not as Latin look-alikes of its letters, and 181-I is cut into its points", () => {
    expect(bank.length).toBeGreaterThanOrEqual(7);
    for (const id of bank) {
      const all = prov(id).map(ru).join("\n");
      const lat = (all.match(/[A-Za-z]/g) ?? []).length, cyr = (all.match(/[А-Яа-яЁё]/g) ?? []).length;
      expect(lat / Math.max(1, lat + cyr), id).toBeLessThan(0.05);
    }
    const ids = prov("ru-cbr-181i").map((p) => p.id);
    expect(["D4-1", "D4-2", "D5-1", "D6-1"].filter((x) => !ids.includes(x))).toEqual([]);
  });

  it("181-I has every Direction that amends it, and its point 4.3 is written in one of them", () => {
    const directions = INSTRUMENTS.filter((x) => /^ru-cbr-\d+u$/.test(x.id)).map((x) => x.id);
    expect(directions).toEqual(expect.arrayContaining(["ru-cbr-4629u", "ru-cbr-4855u", "ru-cbr-6062u", "ru-cbr-6663u", "ru-cbr-6819u", "ru-cbr-7489u"]));
    const note = INSTRUMENT["ru-cbr-181i"].note?.ru ?? "";
    expect(directions.filter((id) => !note.includes(id.replace(/^ru-cbr-0*(\d+)u$/, "$1-У")))).toEqual([]);
    expect(directions.some((id) => prov(id).some((p) => /Дополнить пунктом 4\.3 следующего содержания/.test(ru(p))))).toBe(true);
  });

  it("a Regulation's section is a provision of its own: Decision 317's point 3.16 starts «Ввоз подконтрольных товаров», point 1.4 stays short", () => {
    for (const id of ["cu-317-2010", "cu-317-2010-current"]) {
      const p = prov(id);
      expect(ru(p.find((x) => x.id === "A2-3-16")), id).toMatch(/^Ввоз подконтрольных товаров на таможенную территорию/);
      expect(ru(p.find((x) => x.id === "A2-1-4")).length, id).toBeLessThan(2000);
      // (the Regulation's own points, up to the section that sets out the forms: none runs on into the next)
      expect(p.filter((x) => /^A2-([1-9]|10)-\d+$/.test(x.id) && ru(x).length > 8000).map((x) => x.id), id).toEqual([]);
    }
  });

  it("an act cut into articles keeps each as its own, in numbers that rise without a gap, and blank only where the publisher prints none", () => {
    for (const [id, last] of [["tr-ts-012", 8], ["cmr-1956", 51]] as const) {
      const p = prov(id);
      // (blank only where the publisher prints the number alone: a marker with the article's words in it is text cut into the marker)
      expect(p.filter((x) => x.blank && /[a-zа-я]{4,}/i.test((x.marker ?? "").replace(/^(Статья|Article)\.?\s*\d+/i, ""))).map((x) => x.id), id).toEqual([]);
      expect(Array.from({ length: last }, (_, i) => String(i + 1)).filter((n) => !p.some((x) => x.id === n)), id).toEqual([]);
      expect(p.filter((x) => /^\d+$/.test(x.id) && !ru(x).length && !x.text.en).map((x) => x.id), id).toEqual([]);
    }
    // (an article of CMR opens on the article's own text, and a convention's annexes aren't read into its last article)
    expect(prov("cmr-1956").find((x) => x.id === "17")?.text.en).toMatch(/^1\. The carrier shall be liable for the total or partial loss/);
    expect(prov("smgs").find((x) => x.id === "60")?.text.ru.length).toBeLessThan(3000);
  });

  it("an instrument's title is the official title of its text where the corpus read one, and the Board decisions the customs value rests on are held", () => {
    const heading = JSON.parse(fs.readFileSync(path.join(LAW, "ru-pp-778-2014.json"), "utf8")) as { source: { title?: string } };
    expect(heading.source.title).toBeTruthy();
    // (the portal's metadata and the act's printed page agree but for a digit dropped from one number: each of its segments is in the title)
    const title = INSTRUMENT["ru-pp-778-2014"].title.ru ?? "";
    expect(heading.source.title!.split(/,\s|\sи\s/).filter((seg) => !title.includes(seg.replace(/^от\s/, "от ").trim()))).toEqual([]);
    for (const id of ["eec-board-83-2018", "eec-board-137-2024", "eec-board-11-2023"]) expect(INSTRUMENT[id], id).toBeTruthy();
    // (the DVD-1 sheet's subtitle cites the decision it shares the carriage and the insurance by)
    expect(DTS1_LAW.map((c) => c.law)).toEqual(["eec-board-83-2018"]);
    expect(INSTRUMENT["eec-board-83-2018"].note?.ru).toContain("№ 137");
  });
});
