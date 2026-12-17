// Audit 2026-12-07, L5-02: ДТ, зарегистрированная в воскресенье, понедельник или после праздников, пересчитывается не по таблице ЦБ, действующей в этот день, а по последней загруженной
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L5-02.test.ts
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "../form";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { setRates, setRatesByDay } from "@core/tariff";
import { customsValue } from "@core/value";
import { registeredDay } from "@core/declared";
import { registeredOn } from "@core/procedure";
import type { State } from "@core/types";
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
const filed = (id: string, filedAt: string, tempNo = "10702070/071226/5012345") => { const s = file(id); s.declaration = { ...s.declaration, state: "filed", tempNo, filedAt }; };
const CBR = { "2025-12-31": { USD: 78.2267 }, "2026-01-13": { USD: 78.7913 }, "2026-12-04": { USD: 82.838 }, "2026-12-05": { USD: 83.3782 }, "2026-12-08": { USD: 83.2502 } };

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT);
  // the server holds each table under its own day (fx.ts storeRates); the latest, fetched Monday after 15:30, is Tuesday's
  setRatesByDay(CBR); setRates({ USD: 83.2502 }, { date: "2026-12-08", source: "Bank of Russia" });
});

describe("L5: the rate of the day the declaration is registered (ТК ЕАЭС ст. 38 п. 8)", () => {
  it("registered on Monday 7 December 2026: the rate in force is Saturday's table (USD 83.3782), not Tuesday's", () => {
    const id = open(); invoice(id, "CIF Saint Petersburg");
    filed(id, "2026-12-07T07:00:00.000Z");
    const v = customsValue(st, file(id));
    console.log("Monday:", JSON.stringify({ day: registeredDay(file(id)), rub: v.rub }));
    expect(v.rub).toBe(833782);
  });
  it("registered on 12 January 2026, after the New Year holidays: the 31 December 2025 table (USD 78.2267) is in force", () => {
    const id = open(); invoice(id, "CIF Saint Petersburg");
    filed(id, "2026-01-12T07:00:00.000Z", "10702070/120126/5012345");
    const v = customsValue(st, file(id));
    console.log("12 January:", JSON.stringify({ day: registeredDay(file(id)), rub: v.rub }));
    expect(v.rub).toBe(782267);
  });
  it("registered on Friday 4 December (its number says 041226), recorded in Sila on Monday 7 December", () => {
    const id = open(); invoice(id, "CIF Saint Petersburg");
    filed(id, "2026-12-07T07:00:00.000Z", "10702070/041226/5012345");
    const v = customsValue(st, file(id));
    console.log("recorded late:", JSON.stringify({ day: registeredDay(file(id)), numberSays: registeredOn("10702070/041226/5012345"), rub: v.rub }));
    expect(registeredDay(file(id))).toBe("2026-12-04");
    expect(v.rub).toBe(828380);
  });
});




