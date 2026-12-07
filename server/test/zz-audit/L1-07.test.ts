// Audit 2026-12-07, L1-07: Требования ссылаются на редакции 2010 г. Решений № 299, 317, 318, показанные как «действует», хотя действующая редакция лежит рядом
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L1-07.test.ts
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



describe("L1 library: titles and editions", () => {

  it("L1-SGR: the SGR requirements cite Decision 299 in the wording in force", () => {
    for (const id of ["sgr", "sgr-part"]) {
      const r = REQUIREMENTS.find((x) => x.id === id)!;
      const c = r.cite.find((x) => x.law.startsWith("cu-299"))!;
      const t = ru(prov(c.law, [c.art, c.item].filter(Boolean).join("-")));
      console.log(id, citeText([c]).ru, "|", t.slice(0, 150));
      // the point is cited in the 2010 wording (as adopted), while the library holds the wording in force beside it
      // (cu-299-2010-current A2-17: «Ввоз подконтрольных товаров, подлежащих государственной регистрации, ... при наличии такой регистрации»)
      expect(c.law, `${id}: cites the wording of 2010, not the one in force`).toBe("cu-299-2010-current");
    }
  });

});
