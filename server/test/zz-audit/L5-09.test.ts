// Audit 2026-12-07, L5-09: УНК принимается в любом виде: «abc» проходит проверку и попадает в графу 44
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L5-09.test.ts
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "../form";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { setRates, setRatesByDay } from "@core/tariff";
import { contractToRegister, runChecks } from "@core/engine";
import type { Doc, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { withProducts } from "../products";

// L5 audit probes: which day's Bank of Russia rate (ТК ЕАЭС ст. 38 п. 8), ДТС-1 against the value, the УНК threshold.
// Rates are the bank's own tables (cbr.ru XML_daily.asp, read 7 December 2026).
const AT = "2026-12-07T09:00:00.000Z";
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
  return FORM.submitDocument(st, supplier, id, it.key, { name: `inv${n}.pdf`, size: 1000, sha256: `${n}`.padStart(64, "b") }, "link", undefined,
    { number: `INV-${n}`, currency: "USD", total: 10000, incoterm, marks: "M", grossKg: 1000, packages: 10, lines, ...extra });
};
const addDoc = (id: string, type: Doc["type"], fields: Record<string, unknown>) => {
  n++;
  const doc = `DOC-L5FX-${n}`;
  st.docs[doc] = { id: doc, type, number: `${type}-${n}`, date: "2026-11-20", at: `2026-11-2${n % 10}T09:00:00.000Z`, version: 1, fingerprint: "x", source: "link", ...fields } as never;
  file(id).docs.push(doc);
  // (a contract counts from the checklist's row: engine.ts oneDocOf)
  const row = file(id).checklist.find((i) => i.type === type && !i.doc);
  if (type === "CONTRACT" && row) row.doc = doc;
  return doc;
};
const CBR = { "2025-12-31": { USD: 78.2267 }, "2026-01-13": { USD: 78.7913 }, "2026-12-04": { USD: 82.838 }, "2026-12-05": { USD: 83.3782 }, "2026-12-08": { USD: 83.2502 } };

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT);
  // the server holds each table under its own day (fx.ts storeRates); the latest, fetched Monday after 15:30, is Tuesday's
  setRatesByDay(CBR); setRates({ USD: 83.2502 }, { date: "2026-12-08", source: "Bank of Russia" });
});



describe("L5-09: an УНК is checked for its form (181-И п. 5.2: ГГММНННН/ББББ/ФФФФ/К/Л)", () => {
  it("«abc» given as the УНК of a USD 40,000 contract is not taken as one", () => {
    const id = open(); invoice(id, "CIF Saint Petersburg", { total: 40000, lines: [{ ...lines[0], value: 40000, unitPrice: 400 }] });
    addDoc(id, "CONTRACT", { currency: "USD", total: 40000, date: "2026-12-01", unk: "abc" });
    expect(contractToRegister(st, file(id))?.unk).toBe("abc");
    const c = runChecks(st, file(id)).find((x) => x.key === "unk");
    expect(c?.state, "«abc» is no УНК").not.toBe("pass");
  });
});


