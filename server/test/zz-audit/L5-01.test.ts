// Audit 2026-12-07, L5-01: Место по условию C или D за пределами Союза: перевозка от него до места прибытия не запрашивается и не добавляется к стоимости
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L5-01.test.ts
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "../form";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { setRates } from "@core/tariff";
import { customsValue, valuationUses } from "@core/value";
import type { Doc, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { withProducts } from "../products";

// L5 audit probes: the customs value by hand for every Incoterms 2020 rule (ТК ЕАЭС ст. 39, 40).
const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, supplier = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const actor = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
const b = (en: string) => ({ en });
let n = 0;
const open = (more: Record<string, unknown> = {}) => {
  const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
    codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "swb", ...more })) as string;
  const s = file(id);
  if (typeof id !== "string" || !s) throw new Error(`createShipment refused: ${JSON.stringify(id)}`);
  if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, actor(s.awaitingBroker), id);
  COMMANDS.appointBroker(st, imp, file(id).broker!, true, id);
  return id;
};
const lines = [{ desc: b("LED lamps"), hs: "9405420039", qty: 100, unit: "pcs", unitPrice: 100, value: 10000, netKg: 900, grossKg: 1000, packages: 10, origin: "CN" }];
const invoice = (id: string, incoterm: string, extra: Record<string, unknown> = {}) => {
  n++;
  const it = file(id).checklist.find((i) => i.type === "INV")!;
  return FORM.submitDocument(st, supplier, id, it.key, { name: `inv${n}.pdf`, size: 1000, sha256: `${n}`.padStart(64, "a") }, "link", undefined,
    { number: `INV-${n}`, currency: "USD", total: 10000, incoterm, marks: "M", grossKg: 1000, packages: 10, lines, ...extra });
};
const addDoc = (id: string, type: Doc["type"], fields: Record<string, unknown>) => {
  n++;
  const doc = `DOC-L5-${n}`;
  st.docs[doc] = { id: doc, type, number: `${type}-${n}`, date: "2026-09-20", at: `2026-09-2${n % 10}T09:00:00.000Z`, version: 1, fingerprint: "x", source: "link", ...fields } as never;
  file(id).docs.push(doc);
  return doc;
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); setRates({ USD: 80 }, { date: "2026-10-01", source: "Bank of Russia" }); });


describe("L5: a named place before the Union's border (the buyer carries the goods on to it)", () => {
  it("DAP Manzhouli by rail: the buyer's carriage Manzhouli to Zabaikalsk is not added (ТК ЕАЭС ст. 40 п. 1 пп. 4; Решение Коллегии ЕЭК № 11)", () => {
    const id = open({ mode: "rail", post: "zabaikalsk", billKind: undefined, incoterm: "DAP Manzhouli" });
    invoice(id, "DAP Manzhouli");
    addDoc(id, "FREIGHT", { currency: "USD", total: 400 });
    const v = customsValue(st, file(id));
    console.log("DAP Manzhouli:", JSON.stringify({ rub: v.rub, freight: v.freight.state, complete: v.complete, asked: file(id).checklist.some((i) => i.type === "FREIGHT"), uses: valuationUses(st, file(id), "FREIGHT") }));
    // expected: USD 10,400 × 80 = 832,000 (the carriage from Manzhouli to the border crossing added)
    expect(v.rub).toBe(832000);
  });
  it("CFR Bandar Abbas, then by road through Iran to Astrakhan: the buyer's carriage from Bandar Abbas is not added", () => {
    const id = open({ mode: "sea", post: "spb", incoterm: "CFR Bandar Abbas", country: "IN" });
    invoice(id, "CFR Bandar Abbas");
    addDoc(id, "FREIGHT", { currency: "USD", total: 2500 });
    const v = customsValue(st, file(id));
    console.log("CFR Bandar Abbas:", JSON.stringify({ rub: v.rub, freight: v.freight.state, complete: v.complete, asked: file(id).checklist.some((i) => i.type === "FREIGHT") }));
    expect(v.rub).toBe(1000000);
  });
});

