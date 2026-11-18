import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

// The English of Kuwait's tariff lines says what their Arabic says (scripts/tariff/en-from-ar.py). The published
// tariff's English is a rough rendering of the Arabic the law carries, and often wrong; every line was read against
// its Arabic and the corrections live in scripts/tariff/en-from-ar.tsv, reapplied whenever the tariff is refreshed.
// This holds the two together: every correction names a line the tariff still has, and each of those lines reads
// either as the correction says or as the source published it (never something else, which would mean the published
// text moved and the line must be read again).
//
// The Arabic is never corrected. It is the text taken from the originals, and the corrections are read from it: the
// file carries English only, so nothing in it can reach a line's Arabic.

const ROOT = path.join(__dirname, "../..");
const TSV = path.join(ROOT, "scripts/tariff/en-from-ar.tsv");
const DATA = path.join(ROOT, "web/public/data/kw-tariff.json");

type Row = { code: string; was: string; now: string };
const rows: Row[] = fs
  .readFileSync(TSV, "utf8")
  .split("\n")
  .filter((l) => l.trim())
  .map((l, i) => {
    const parts = l.split("\t");
    if (parts.length !== 3) throw new Error(`en-from-ar.tsv:${i + 1}: a row is code, the source English, the English to use`);
    return { code: parts[0], was: parts[1], now: parts[2] };
  });

const lines = (JSON.parse(fs.readFileSync(DATA, "utf8")) as { lines: [string, string, string, ...unknown[]][] }).lines;
const english = new Map<string, string[]>();
for (const line of lines) english.set(line[0], [...(english.get(line[0]) ?? []), line[1]]);

describe("the tariff's English, read from its Arabic", () => {
  it("corrects enough of the published text to matter, and each row is a code with two readings", () => {
    expect(rows.length).toBeGreaterThan(4000);
    for (const r of rows) {
      expect(r.code, `the code of "${r.now}"`).toMatch(/^\d{12}$/);
      expect(r.now.trim(), `the English for ${r.code}`).toBe(r.now);
      expect(r.now).not.toBe("");
      expect(r.now, `the English for ${r.code}`).not.toMatch(/ {2}/);
      expect(r.now, `the English for ${r.code}`).not.toBe(r.was);
    }
    expect(new Set(rows.map((r) => r.code)).size).toBe(rows.length);
  });

  it("writes English only: nothing a row holds can reach a line's Arabic", () => {
    // the English each row writes carries no Arabic letter or mark of its own (a few lines of the published English
    // carry the level dashes or an Arabic comma, which is why the column it replaces is not held to this)
    const arabic = rows.filter((r) => /[؀-ۿ؛؟،ـ]/.test(r.now)).map((r) => `${r.code}: "${r.now}"`);
    expect(arabic, "corrections holding Arabic letters or marks").toEqual([]);
    const ownArabic = new Map(lines.map((l) => [l[0], l[2]]));
    for (const r of rows) expect(ownArabic.get(r.code), `the Arabic of ${r.code}`).toBeTruthy();
  });

  it("names only lines the tariff still has, each reading as corrected or as published", () => {
    const gone: string[] = [];
    const other: string[] = [];
    for (const r of rows) {
      const have = english.get(r.code);
      if (!have) { gone.push(r.code); continue; }
      for (const en of have) if (en !== r.now && en !== r.was) other.push(`${r.code}: "${en}"`);
    }
    expect(gone, "codes the tariff no longer has").toEqual([]);
    expect(other, "lines whose English is neither the correction's nor the source's").toEqual([]);
  });

  it("leaves no line of the tariff saying what its Arabic plainly does not", () => {
    // the readings the review found and replaced; a refresh that brings any of them back is a mistake
    const wrong = ["Swords", "METAL TRUNTABLES.", "Silk sleeveless shirts", "DVDs", "Deodorizers", "Marinas of iron or steel", "car elevator legs"];
    const back = lines.filter((l) => wrong.includes(l[1])).map((l) => `${l[0]}: "${l[1]}"`);
    expect(back).toEqual([]);
  });
});
