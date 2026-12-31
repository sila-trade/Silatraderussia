import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type Entered, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { sheetRows } from "@core/filing";
import { dts1 } from "@core/dts";
import { seed } from "@core/seed";
import { setRates } from "@core/tariff";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// The verification plan's stage 2: files whose customs value and duty were worked out by hand first,
// from the law, then compared with the declaration sheet. The customs value is the transaction value carried to Russia's
// border (ТК ЕАЭС ст. 38–40 on customs value: the price with the carriage to the place of arrival): the price, and the freight and
// insurance where the price doesn't carry them; the importing country's own duty left out where the invoice shows it apart
// (WTO Valuation Agreement, interpretive note to Art. 1). 1,000 instantaneous water heaters (8516 10 110 0, 10% under the ЕТТ ЕАЭС), USD 10 each; USD 1 = RUB 80 (a round rate in the Bank of Russia's form).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" };
const words = { L: (x: { en: string }) => x.en, tx: (en: string) => en, lang: "en" as const };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, type: string) => file(id).checklist.find((i) => i.type === type && !i.part && !i.question);
const as = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
let n = 0;
const pdf = () => ({ name: `d${++n}.pdf`, size: 1000, sha256: n.toString(16).padStart(64, "0") });
const open = (incoterm: string, country = "CN") => COMMANDS.createShipment(st, imp, withProducts({
  mode: "sea", country, post: "spb", exporter: "ningbo", currency: "USD", incoterm,
  codes: ["8516101100"], share: true, broker: "tpartner", payment: "open", billKind: "swb", etd: "2026-10-10", eta: "2026-10-30",
}) as NewShipment) as string;
const invoice = (id: string, incoterm: string, origin = "CN") => FORM.submitDocument(st, seller, id, item(id, "INV")!.key, pdf(), "link", undefined,
  { number: `INV-${n}`, currency: "USD", incoterm, total: 10000,
    lines: [{ hs: "8516101100", desc: { en: "Instantaneous water heaters" }, qty: 1000, unit: "PCE", unitPrice: 10, value: 10000, origin, packages: 100, grossKg: 2000, netKg: 1800 }] } as Entered);
const freight = (id: string, usd: number) => {
  const it = item(id, "FREIGHT")!;
  FORM.submitDocument(st, as(it.owner), id, it.key, pdf(), "link", undefined, { number: `FR-${n}`, currency: "USD", total: usd, issuingBody: "Volga Logistics" } as Entered);
};
const sheet = (id: string) => Object.fromEntries(sheetRows(st, file(id), st.orgs.tpartner, words).map((r) => [r.k, r.v]));

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT);
  setRates({ USD: 80 }, { date: "2026-10-01", source: "Bank of Russia" });
});

describe("the customs value and the duty, worked out by hand", () => {
  it("CIF: the price carries freight and insurance: 10,000 × 80 = RUB 800,000.00; duty 10% = RUB 80,000.00", () => {
    const id = open("CIF Saint Petersburg"); invoice(id, "CIF Saint Petersburg");
    expect(sheet(id)["Customs value (box 45), approximate"]).toMatch(/^RUB\s800,000\.00/);
    expect(sheet(id)["Duty, Sila's estimate"]).toMatch(/RUB\s80,000\.00/);
    // НДС 22 % of the value with the duty: (800,000 + 80,000) × 22 % = 193,600; the fee for a value of 450,000–1,200,000: 4,924 (ПП РФ № 1637 as amended by № 1638, from 1 January 2026)
    expect(sheet(id)["Import VAT, Sila's estimate"]).toMatch(/^RUB\s193,600\.00 \(22 %\)/);
    expect(sheet(id)["Customs fee, Sila's estimate"]).toMatch(/^RUB\s4,924\.00/);
  });

  it("CFR: no insurance the buyer took adds nothing: RUB 800,000.00; duty RUB 80,000.00", () => {
    const id = open("CFR Saint Petersburg"); invoice(id, "CFR Saint Petersburg");
    expect(sheet(id)["Customs value (box 45), approximate"]).toMatch(/^RUB\s800,000\.00/);
    expect(sheet(id)["Duty, Sila's estimate"]).toMatch(/RUB\s80,000\.00/);
  });

  it("FOB with its freight: (10,000 + 800) × 80 = RUB 864,000.00; duty RUB 86,400.00", () => {
    const id = open("FOB Ningbo"); invoice(id, "FOB Ningbo"); freight(id, 800);
    expect(sheet(id)["Customs value (box 45), approximate"]).toMatch(/^RUB\s864,000\.00/);
    expect(sheet(id)["Duty, Sila's estimate"]).toMatch(/RUB\s86,400\.00/);
    // (its ДТС-1: the price 800,000, the freight 64,000 in box 17, the customs value 864,000 in box 25, DT-09)
    const dts = dts1(st, st.shipments.find((x) => x.id === id)!)!;
    expect(dts.reduce((a, x) => a + x.box12, 0)).toBeCloseTo(800_000, 1);
    expect(dts.reduce((a, x) => a + x.box17, 0)).toBeCloseTo(64_000, 1);
    expect(dts.reduce((a, x) => a + x.box25.rub, 0)).toBeCloseTo(864_000, 1);
    expect(dts.reduce((a, x) => a + (x.box25.usd ?? 0), 0)).toBeCloseTo(10_800, 1);
  });

  it("EXW with its freight: (10,000 + 1,200) × 80 = RUB 896,000.00; duty RUB 89,600.00", () => {
    const id = open("EXW Ningbo"); invoice(id, "EXW Ningbo"); freight(id, 1200);
    expect(sheet(id)["Customs value (box 45), approximate"]).toMatch(/^RUB\s896,000\.00/);
    expect(sheet(id)["Duty, Sila's estimate"]).toMatch(/RUB\s89,600\.00/);
  });

  it("FOB before its freight is in: the value says it lacks the freight, never a figure taken for the whole", () => {
    const id = open("FOB Ningbo"); invoice(id, "FOB Ningbo");
    expect(sheet(id)["Customs value (box 45), approximate"]).toMatch(/without the freight/);
  });

  it("two invoices in two currencies (finding 68): each converted at its own rate, USD 10,000 × 80 + EUR 5,000 × 92 = RUB 1,260,000.00; duty RUB 126,000.00", () => {
    setRates({ USD: 80, EUR: 92 }, { date: "2026-10-01", source: "Bank of Russia" });
    const id = open("CIF Saint Petersburg"); invoice(id, "CIF Saint Petersburg");
    // (a second supplier's: one invoice per supplier, the owner, 24 December 2026)
    COMMANDS.addInvoice(st, imp, id, "jebel");
    const second = file(id).checklist.find((i) => i.type === "INV" && i.part === 2)!;
    FORM.submitDocument(st, as("jebel"), id, second.key, pdf(), "link", undefined,
      { number: `INV-${n}`, currency: "EUR", incoterm: "CIF Saint Petersburg", total: 5000,
        lines: [{ hs: "8516101100", desc: { en: "Instantaneous water heaters" }, qty: 500, unit: "PCE", unitPrice: 10, value: 5000, origin: "CN", packages: 50, grossKg: 1000, netKg: 900 }] } as Entered);
    expect(sheet(id)["Invoice value"]).toMatch(/^USD\s10,000(\.00)? \+ EUR\s5,000/);
    expect(sheet(id)["Customs value (box 45), approximate"]).toMatch(/^RUB\s1,260,000\.00/);
    expect(sheet(id)["Duty, Sila's estimate"]).toMatch(/RUB\s126,000\.00/);
    expect(sheet(id)["Currencies"]).toMatch(/USD \(840\) · 1 USD = 80 RUB; EUR \(978\) · 1 EUR = 92 RUB/);
  });

  it("DDP: the import duties come out of the value only where the invoice shows it apart (WTO Valuation Agreement, note to Art. 1); here it doesn't: RUB 800,000.00, said so; duty RUB 80,000.00", () => {
    const id = open("DDP Saint Petersburg"); invoice(id, "DDP Saint Petersburg");
    expect(sheet(id)["Customs value (box 45), approximate"]).toMatch(/^RUB\s800,000\.00, the DDP price with the import duties and taxes and delivery after import in it: declare it without them where the invoice shows them apart/);
    expect(sheet(id)["Duty, Sila's estimate"]).toMatch(/RUB\s80,000\.00/);
  });
});

describe("excise and the recycling fee on the sheet: the excise estimated at the Tax Code's rates where the lines say enough (DT-11), the recycling fee said", () => {
  const opened = (code: string, desc: string, extra: Record<string, unknown> = {}) => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: [code], share: true, broker: "tpartner", payment: "open", billKind: "swb", etd: "2026-10-10", eta: "2026-10-30" }) as NewShipment) as string;
    FORM.submitDocument(st, seller, id, item(id, "INV")!.key, pdf(), "link", undefined, { number: `INV-${n}`, currency: "USD", incoterm: "CIF Saint Petersburg", total: 10000,
      lines: [{ hs: code, desc: { en: desc }, qty: 1000, unit: "PCE", unitPrice: 10, value: 10000, origin: "CN", packages: 100, grossKg: 2000, netKg: 1800, ...extra }] } as Entered);
    return id;
  };

  it("wine: the importer says which kind (wine or fortified: the code doesn't), then the excise is 148 RUB a litre in 2026 and in the VAT base (НК РФ ст. 160 п. 1, ст. 193); no recycling fee", () => {
    const vatOf = (row: Record<string, string>) => Number(row["Import VAT, Sila's estimate"].replace(/^RUB\s([\d,.]+).*$/, "$1").replace(/,/g, ""));
    const asked = sheet(opened("2204210600", "Red wine in bottles", { qty: 1000, unit: "L" }));
    expect(asked.Excise).toBe("Due on these goods (Tax Code, Art. 193); to estimate it, invoice line 1 has to state what the goods are");
    expect(asked["Import VAT, Sila's estimate"]).toMatch(/\(\d+ %\), without the excise$/);
    expect(asked["Recycling fee"]).toBeUndefined();
    const wine = sheet(opened("2204210600", "Red wine in bottles", { qty: 1000, unit: "L", excise: "wine" }));
    expect(wine.Excise).toMatch(/^RUB\s148,000\.00, Sila's estimate at the Tax Code's rates \(Art\. 193\)/);
    expect(wine["Import VAT, Sila's estimate"]).not.toMatch(/excise/);
    expect(vatOf(wine) - vatOf(asked)).toBeCloseTo(148_000 * 0.22, 1);
  });

  it("passenger cars: the excise and the recycling fee, each due", () => {
    const row = sheet(opened("8703231983", "Passenger cars", { year: 2026, model: "GZ-16" }));
    expect(row.Excise).toMatch(/^Due on these goods/);
    expect(row.Excise).toMatch(/invoice line 1 has to state the engine's power$/);
    expect(row["Recycling fee"]).toMatch(/^Not estimated by Sila: the payer works the amount out by the list of Government Decree 1291 \(/);
    // (1,000 cars of 249 hp: 1,004 RUB a horsepower in 2026)
    expect(sheet(opened("8703231983", "Passenger cars", { year: 2026, model: "GZ-16", hp: 249 })).Excise).toMatch(/^RUB\s249,996,000\.00, Sila's estimate/);
  });

  it("wine estimated and a car not yet: the VAT, said without the excise, holds none of the wine's either", () => {
    const vatOf = (row: Record<string, string>) => row["Import VAT, Sila's estimate"];
    const two = (wine: Record<string, unknown>) => {
      const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
        codes: ["2204210600", "8703231983"], share: true, broker: "tpartner", payment: "open", billKind: "swb", etd: "2026-10-10", eta: "2026-10-30" }) as NewShipment) as string;
      const line = (hs: string, desc: string, x: Record<string, unknown>) => ({ hs, desc: { en: desc }, qty: 1000, unit: "PCE", unitPrice: 10, value: 10000, origin: "CN", packages: 100, grossKg: 2000, netKg: 1800, ...x });
      FORM.submitDocument(st, seller, id, item(id, "INV")!.key, pdf(), "link", undefined, { number: `INV-${n}`, currency: "USD", incoterm: "CIF Saint Petersburg", total: 20000,
        lines: [line("2204210600", "Red wine in bottles", { unit: "L", ...wine }), line("8703231983", "Passenger cars", { year: 2026, model: "GZ-16" })] } as Entered);
      return sheet(id);
    };
    const stated = two({ excise: "wine" }), unstated = two({});
    expect(stated.Excise).toMatch(/invoice line 2 has to state the engine's power$/);
    expect(vatOf(stated)).toMatch(/, without the excise$/);
    expect(vatOf(stated)).toBe(vatOf(unstated));
  });

  it("water heaters: neither, and the VAT as estimated", () => {
    const id = open("CIF Saint Petersburg"); invoice(id, "CIF Saint Petersburg");
    expect(sheet(id).Excise).toBeUndefined();
    expect(sheet(id)["Recycling fee"]).toBeUndefined();
    expect(sheet(id)["Import VAT, Sila's estimate"]).not.toMatch(/excise/);
  });
});

