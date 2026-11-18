import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type Entered, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { sheetRows } from "@core/filing";
import { seed } from "@core/seed";
import { setRates } from "@core/tariff";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The verification plan's stage 2 (VERIFY-PLAN §11): files whose customs value and duty were worked out by hand first,
// from the law, then compared with the declaration sheet. The customs value is the transaction value carried to Kuwait's
// border (GCC Common Customs Law Art. 26 and its rules on value: the CIF basis): the price, and the freight and
// insurance where the price doesn't carry them; the importing country's own duty left out where the invoice shows it apart
// (WTO Valuation Agreement, interpretive note to Art. 1). 1,000 table fans (8414.51.10.00.01, 5%), USD 10 each; USD 1 = KWD 0.307.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gulf", person: "p-fatima" }, seller = { org: "ningbo", person: "p-chen" };
const words = { L: (x: { en: string }) => x.en, tx: (en: string) => en, lang: "en" as const };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, type: string) => file(id).checklist.find((i) => i.type === type && !i.part && !i.question);
const as = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
let n = 0;
const pdf = () => ({ name: `d${++n}.pdf`, size: 1000, sha256: n.toString(16).padStart(64, "0") });
const open = (incoterm: string, country = "CN") => COMMANDS.createShipment(st, imp, {
  mode: "sea", country, post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm,
  codes: ["841451100001"], share: true, broker: "mirqab", payment: "open", billKind: "swb", etd: "2026-10-10", eta: "2026-10-30",
} as NewShipment) as string;
const invoice = (id: string, incoterm: string, origin = "CN") => FORM.submitDocument(st, seller, id, item(id, "INV")!.key, pdf(), "link", undefined,
  { number: `INV-${n}`, currency: "USD", incoterm, total: 10000,
    lines: [{ hs: "841451100001", desc: { en: "Table fans", ar: "مراوح طاولة" }, qty: 1000, unit: "PCE", unitPrice: 10, value: 10000, origin, packages: 100, grossKg: 2000, netKg: 1800 }] } as Entered);
const freight = (id: string, usd: number) => {
  const it = item(id, "FREIGHT")!;
  FORM.submitDocument(st, as(it.owner), id, it.key, pdf(), "link", undefined, { number: `FR-${n}`, currency: "USD", total: usd, issuingBody: "Wafra Logistics" } as Entered);
};
const sheet = (id: string) => Object.fromEntries(sheetRows(st, file(id), st.orgs.mirqab, words).map((r) => [r.k, r.v]));

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT);
  setRates({ USD: 0.307 }, { date: "2026-10-01", source: "Central Bank of Kuwait" });
});

describe("the customs value and the duty, worked out by hand", () => {
  it("CIF: the price carries freight and insurance: 10,000 × 0.307 = KWD 3,070.000; duty 5% = KWD 153.500", () => {
    const id = open("CIF Shuwaikh"); invoice(id, "CIF Shuwaikh");
    expect(sheet(id)["Customs value (CIF), approximate"]).toMatch(/^KWD\s3,070\.000/);
    expect(sheet(id)["Duty, Sila's estimate"]).toMatch(/KWD\s153\.500/);
  });

  it("CFR: no insurance the buyer took adds nothing: KWD 3,070.000; duty KWD 153.500", () => {
    const id = open("CFR Shuwaikh"); invoice(id, "CFR Shuwaikh");
    expect(sheet(id)["Customs value (CIF), approximate"]).toMatch(/^KWD\s3,070\.000/);
    expect(sheet(id)["Duty, Sila's estimate"]).toMatch(/KWD\s153\.500/);
  });

  it("FOB with its freight: (10,000 + 800) × 0.307 = KWD 3,315.600; duty KWD 165.780", () => {
    const id = open("FOB Ningbo"); invoice(id, "FOB Ningbo"); freight(id, 800);
    expect(sheet(id)["Customs value (CIF), approximate"]).toMatch(/^KWD\s3,315\.600/);
    expect(sheet(id)["Duty, Sila's estimate"]).toMatch(/KWD\s165\.780/);
  });

  it("EXW with its freight: (10,000 + 1,200) × 0.307 = KWD 3,438.400; duty KWD 171.920", () => {
    const id = open("EXW Ningbo"); invoice(id, "EXW Ningbo"); freight(id, 1200);
    expect(sheet(id)["Customs value (CIF), approximate"]).toMatch(/^KWD\s3,438\.400/);
    expect(sheet(id)["Duty, Sila's estimate"]).toMatch(/KWD\s171\.920/);
  });

  it("FOB before its freight is in: the value says it lacks the freight, never a figure taken for the whole", () => {
    const id = open("FOB Ningbo"); invoice(id, "FOB Ningbo");
    expect(sheet(id)["Customs value (CIF), approximate"]).toMatch(/without the freight/);
  });

  it("two invoices in two currencies (finding 68): each converted at its own rate, USD 10,000 × 0.307 + EUR 5,000 × 0.330 = KWD 4,720.000; duty KWD 236.000", () => {
    setRates({ USD: 0.307, EUR: 0.33 }, { date: "2026-10-01", source: "Central Bank of Kuwait" });
    const id = open("CIF Shuwaikh"); invoice(id, "CIF Shuwaikh");
    COMMANDS.addInvoice(st, imp, id);
    const second = file(id).checklist.find((i) => i.type === "INV" && i.part === 2)!;
    FORM.submitDocument(st, seller, id, second.key, pdf(), "link", undefined,
      { number: `INV-${n}`, currency: "EUR", incoterm: "CIF Shuwaikh", total: 5000,
        lines: [{ hs: "841451100001", desc: { en: "Desk fans", ar: "مراوح مكتب" }, qty: 500, unit: "PCE", unitPrice: 10, value: 5000, origin: "CN", packages: 50, grossKg: 1000, netKg: 900 }] } as Entered);
    expect(sheet(id)["Invoice value"]).toMatch(/^USD\s10,000(\.00)? \+ EUR\s5,000/);
    expect(sheet(id)["Customs value (CIF), approximate"]).toMatch(/^KWD\s4,720\.000/);
    expect(sheet(id)["Duty, Sila's estimate"]).toMatch(/KWD\s236\.000/);
    expect(sheet(id)["Currencies"]).toMatch(/USD · 1 USD = 0\.307 KWD; EUR · 1 EUR = 0\.33 KWD/);
  });

  it("DDP: Kuwait's duty comes out of the value only where the invoice shows it apart (WTO Valuation Agreement, note to Art. 1); here it doesn't: KWD 3,070.000, said so; duty KWD 153.500", () => {
    const id = open("DDP Shuwaikh"); invoice(id, "DDP Shuwaikh");
    expect(sheet(id)["Customs value (CIF), approximate"]).toMatch(/^KWD\s3,070\.000, the DDP price with Kuwait's duty and delivery after import in it: declare it without them where the invoice shows them apart/);
    expect(sheet(id)["Duty, Sila's estimate"]).toMatch(/KWD\s153\.500/);
  });
});
