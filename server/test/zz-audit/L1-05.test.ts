// Audit 2026-12-07, L1-05: Ошибки разбиения актов: ТР ТС 012 (оглавление за статьи), CMR и ATA (текст статьи в заголовке), МДП, Монреальская конвенция, приложения, слитые с последней статьёй
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L1-05.test.ts
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

// Audit L1 (temporary): the library's texts as the citations read them. Each `it` states what the norm and the
// product's own contract expect; a failure is the defect.

const LAW = path.join(__dirname, "../../../web/public/law");
type P = { id: string; marker?: string; blank?: boolean; text: Record<string, string> };
const law = (id: string) => JSON.parse(fs.readFileSync(path.join(LAW, `${id}.json`), "utf8")) as { id: string; source: Record<string, unknown>; provisions: P[] };
const ru = (p?: P) => p?.text.ru ?? "";

describe("L1 library: segmentation", () => {


  it("L1-SEG-012: ТР ТС 012/2011 holds its articles 1–7 as text, not as blank contents lines with the whole regulation in art. 8", () => {
    const t = law("tr-ts-012");
    const blanks = t.provisions.filter((p) => p.blank).map((p) => p.id);
    const a8 = ru(t.provisions.find((p) => p.id === "8"));
    console.log("tr-ts-012 blank:", blanks.join(","), "| art. 8 chars:", a8.length);
    expect(blanks, "articles shown as 'repealed or not published'").toEqual([]);
  });

  it("L1-SEG-CMR: CMR keeps each article apart and none marked blank with its text cut into the marker", () => {
    const t = law("cmr-1956");
    const blanks = t.provisions.filter((p) => p.blank).map((p) => `${p.id}:${(p.marker ?? "").slice(0, 50)}`);
    const ids = new Set(t.provisions.map((p) => p.id));
    const missing = Array.from({ length: 51 }, (_, i) => String(i + 1)).filter((n) => !ids.has(n));
    console.log("cmr blank:", blanks.length, blanks.slice(0, 4), "| missing:", missing);
    expect({ blanks: blanks.length, missing }).toEqual({ blanks: 0, missing: [] });
  });
});


