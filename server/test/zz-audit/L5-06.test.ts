// Audit 2026-12-07, L5-06: Страховка покупателя без суммы премии: стоимость считается полной, премия не добавляется и не запрашивается
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L5-06.test.ts
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "../form";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { setRates } from "@core/tariff";
import { customsValue } from "@core/value";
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



describe("L5: insurance and freight documents", () => {
  it("FOB, the buyer insured, its certificate states no premium: the value calls itself complete without it", () => {
    const id = open({ incoterm: "FOB Ningbo" });
    invoice(id, "FOB Ningbo");
    addDoc(id, "FREIGHT", { currency: "USD", total: 1000 });
    addDoc(id, "INSCERT", { currency: "USD", total: 11000 });
    const v = customsValue(st, file(id));
    console.log("FOB insured, no premium:", JSON.stringify({ rub: v.rub, insurance: v.insurance.state, complete: v.complete }));
    expect(v.complete).toBe(false);
  });
});
