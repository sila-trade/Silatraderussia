// Audit 2026-12-07, L5-05: Порог постановки контракта на учёт (3 млн ₽) считается по курсу на сегодня и по одному инвойсу, а не по курсу на дату контракта или последнего изменения его суммы; ссылка на устаревшие пункты 181-И
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L5-05.test.ts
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
const CBR = { "2024-11-27": { USD: 105.0604 }, "2025-12-31": { USD: 78.2267 }, "2026-01-13": { USD: 78.7913 }, "2026-12-04": { USD: 82.838 }, "2026-12-05": { USD: 83.3782 }, "2026-12-08": { USD: 83.2502 } };

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT);
  // the server holds each table under its own day (fx.ts storeRates); the latest, fetched Monday after 15:30, is Tuesday's
  setRatesByDay(CBR); setRates({ USD: 83.2502 }, { date: "2026-12-08", source: "Bank of Russia" });
});



describe("L5: the УНК threshold (181-И: the contract's sum at the rate of the day it was signed or last amended)", () => {
  it("contract USD 30,000 signed 27 November 2024 (USD 105.0604 = 3,151,812 roubles): Sila converts at today's rate", () => {
    const id = open(); invoice(id, "CIF Saint Petersburg", { total: 10000 });
    addDoc(id, "CONTRACT", { currency: "USD", total: 30000, date: "2024-11-27" });
    const u = contractToRegister(st, file(id));
    console.log("contract 2024:", JSON.stringify(u ?? null));
    expect(u).toBeDefined();
  });
  it("contract USD 37,000 signed 13 January 2026 (USD 78.7913 = 2,915,278 roubles, below): Sila asks for an УНК", () => {
    const id = open(); invoice(id, "CIF Saint Petersburg", { total: 10000 });
    addDoc(id, "CONTRACT", { currency: "USD", total: 37000, date: "2026-01-13" });
    const u = contractToRegister(st, file(id));
    console.log("contract 2026:", JSON.stringify(u ?? null));
    expect(u).toBeUndefined();
  });
  it("edges at USD 80: 37,500 is 3,000,000 (registered), 37,499.99 not", () => {
    setRates({ USD: 80 }, { date: "2026-12-08", source: "Bank of Russia" });
    const id = open(); invoice(id, "CIF Saint Petersburg", { total: 10000 });
    const k = addDoc(id, "CONTRACT", { currency: "USD", total: 37500, date: "2026-12-01" });
    expect(contractToRegister(st, file(id))?.rub).toBe(3000000);
    (st.docs[k] as Doc).total = 37499.99;
    expect(contractToRegister(st, file(id))).toBeUndefined();
  });
  it("a contract stating no sum, this file's invoice USD 20,000 (1,665,004 roubles): nothing asked, whatever the deliveries before", () => {
    const id = open(); invoice(id, "CIF Saint Petersburg", { total: 20000, lines: [{ ...lines[0], value: 20000, unitPrice: 200 }] });
    addDoc(id, "CONTRACT", { currency: "USD", date: "2026-01-13" });
    console.log("no sum:", JSON.stringify(contractToRegister(st, file(id)) ?? null));
  });
});

// Audit L1 (temporary): what each check's legal sentence says against the norm it cites, and the day it reads.



describe("L1 checks: the rate a contract's amount is taken at (UNK)", () => {
  it("L1-UNK: a contract is measured against 3 million roubles at the rate of the day it was concluded (181-И п. 4.3)", () => {
    const st = seed() as State;
    const s = st.shipments.find((x) => x.id === "SF-26-0412")!;
    // the Bank of Russia's rate on the contract's day 80 ₽/USD, today's 100 ₽/USD
    setRatesByDay({ "2026-03-02": { USD: 80 } });
    setRates({ USD: 100 }, { date: "2026-12-07", source: "Bank of Russia" });
    st.docs["D-AUD-K"] = { id: "D-AUD-K", type: "CONTRACT", number: "K-2026/03", date: "2026-03-02", total: 33_000, currency: "USD",
      submittedBy: s.importer, at: "2026-03-02T00:00:00Z", file: { name: "k.pdf", size: 1, sha256: "1".repeat(64) } } as unknown as Doc;
    for (const i of s.checklist.filter((x) => x.type === "INV")) delete (i as { doc?: string }).doc;
    const item = s.checklist.find((i) => i.type === "CONTRACT");
    if (item) (item as { doc?: string }).doc = "D-AUD-K"; else s.checklist.push({ type: "CONTRACT", doc: "D-AUD-K", owner: s.importer } as never);
    const u = contractToRegister(st, s);
    const c = runChecks(st, s).find((x) => x.key === "unk");
    console.log("contract 33 000 USD of 02.03.2026 → Sila:", u, "| check:", c?.state, c?.detail.ru);
    // at 80 ₽ the contract comes to 2 640 000 ₽: below the threshold, it is not registered
    expect(u, "measured at today's rate (3 300 000 ₽) instead of the contract day's (2 640 000 ₽)").toBeUndefined();
  });
});
