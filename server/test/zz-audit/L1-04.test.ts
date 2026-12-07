// Audit 2026-12-07, L1-04: Положение о ветеринарном контроле (Решение № 317) разбито неверно: п. 1.4 поглощает разделы 2–11; требование vet-register ссылается на п. 1.4 вместо п. 3.16
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L1-04.test.ts
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { citeText } from "@core/law";
import { REQUIREMENTS } from "@core/regulation";

// Audit L1 (temporary): the library's texts as the citations read them. Each `it` states what the norm and the
// product's own contract expect; a failure is the defect.

const LAW = path.join(__dirname, "../../../web/public/law");
type P = { id: string; marker?: string; blank?: boolean; text: Record<string, string> };
const law = (id: string) => JSON.parse(fs.readFileSync(path.join(LAW, `${id}.json`), "utf8")) as { id: string; source: Record<string, unknown>; provisions: P[] };
const prov = (id: string, art: string) => law(id).provisions.find((p) => p.id === art);
const ru = (p?: P) => p?.text.ru ?? "";

describe("L1 library: segmentation", () => {
  it("L1-SEG-317: the Regulation on veterinary control (Decision 317, annex 2) has its sections apart; п. 3.16 is a provision of its own", () => {
    for (const [id, ann] of [["cu-317-2010", "A2"], ["cu-317-2010-current", "A3"]] as const) {
      const p14 = prov(id, `${ann}-1-4`);
      const merged = ru(p14).includes("\n3.16. ");
      console.log(id, `${ann}-1-4`, "chars:", ru(p14).length, "contains п. 3.16:", merged,
        "| next 'sections':", [2, 3, 11].map((n) => `${ann}-${n}=${ru(prov(id, `${ann}-${n}`)).slice(0, 60)}`).join(" || "));
      expect(merged, `${id}: п. 3.16 sits inside п. 1.4`).toBe(false);
      expect(ru(p14).length, `${id}: п. 1.4 should be one paragraph`).toBeLessThan(2000);
    }
  });

  it("L1-SEG-317: the requirement vet-register cites the point that says what it claims (п. 3.16, the register)", () => {
    const r = REQUIREMENTS.find((x) => x.id === "vet-register")!;
    const c = r.cite[0];
    const t = ru(prov(c.law, [c.art, c.item].filter(Boolean).join("-")));
    console.log("vet-register cites:", citeText(r.cite).ru, "| its text starts:", t.slice(0, 120));
    expect(t.startsWith("Ввоз подконтрольных товаров на таможенную территорию"), "the cited point is п. 1.4 (binding force), not п. 3.16").toBe(true);
  });


});


