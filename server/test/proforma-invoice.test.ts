import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { creditDetails } from "@core/credit";
import { asksBank, creditCallsFor } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { Entered } from "@core/actions";
import type { State } from "@core/types";
import { scalarsOf, toolFor } from "../src/reader/fields";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// What goes into the proforma and what into the commercial invoice, as practice runs it (TRADE-FLOWS S3–S4, P1–P4; the
// owner, 31 October): the proforma, asked first on every sale, states only what is done on it before shipment; the
// commercial invoice decides the certificate of origin and the packing list (ТК ЕАЭС ст. 29, Решение Совета ЕЭК № 49 п.
// 23; графы 31, 35 и 38 ДТ, Решение КТС № 257).

const AT = "2026-10-20T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t);
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000 });
const open = (more: Record<string, unknown> = {}) => {
  const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
    codes: ["8302419000"], share: true, broker: "tpartner", payment: "open", billKind: "paper", ...more }) as never) as string;
  COMMANDS.appointBroker(st, imp, "tpartner", true, id);
  COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-orlov" }, id);
  return id;
};
const handle = { hs: "8302419000", desc: { en: "Door handle, aluminium" }, qty: 9600, unit: "pcs", unitPrice: 1.95, value: 18720, origin: "CN" };
const send = (id: string, t: string, e: Entered) => FORM.submitDocument(st, seller, id, item(id, t)!.key, pdf(`${t}-${id}`), "link", undefined, e);

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("the proforma: the offer, first on every sale (S3)", () => {
  it("is asked on every payment term that sells, before anything else of the seller's", () => {
    for (const payment of ["open", "cad", "advance", "lc"]) {
      const id = open({ payment });
      expect(item(id, "PROFORMA")?.owner, payment).toBe("ningbo");
    }
  });

  it("asks the seller's bank only where money moves on it: paid in advance or under a credit; the invoice's on open account", () => {
    expect(["open", "cad", "advance", "lc", "ncv"].filter((p) => asksBank("PROFORMA", p as never))).toEqual(["advance", "lc"]);
    expect(["open", "cad", "advance", "lc", "ncv"].filter((p) => asksBank("INV", p as never))).toEqual(["open"]);
    expect(asksBank("PL", "open")).toBe(false);
  });

  it("is read for no more than its form asks: no code, origin, packages, weights or validity", () => {
    const tool = toolFor("PROFORMA") as { input_schema: { properties: Record<string, { items?: { properties: Record<string, unknown> } }> } };
    const props = tool.input_schema.properties;
    expect(Object.keys(props).sort()).toEqual([...scalarsOf("PROFORMA"), "lines"].sort());
    expect(Object.keys(props).some((k) => k === "validUntil" || k === "creditBy")).toBe(false);
    expect(Object.keys(props.lines.items!.properties).sort()).toEqual(["desc", "qty", "unit", "unitPrice", "value"].sort());
    // the commercial invoice is read in full
    const inv = toolFor("INV") as { input_schema: { properties: Record<string, { items?: { properties: Record<string, unknown> } }> } };
    expect(Object.keys(inv.input_schema.properties.lines.items!.properties)).toEqual(expect.arrayContaining(["hs", "origin", "packages", "grossKg", "netKg"]));
  });
});

describe("the packing list asked with the invoice, the certificate of origin only where the invoice doesn't state the origin (EAEU Customs Code, Arts. 29, 108)", () => {
  it("asks the packing list with the invoice as the file opens, on any payment term, and no certificate of origin", () => {
    for (const payment of ["open", "cad", "advance", "lc"]) {
      const id = open({ payment });
      expect(item(id, "PL"), payment).toMatchObject({ owner: "ningbo", rule: "B-PL" });
      expect(item(id, "COO"), payment).toBeUndefined();
    }
  });

  it("an invoice giving each line's origin, packages and weights, and the marks: the packing list comes off, no certificate is asked", () => {
    const id = open();
    send(id, "PROFORMA", { number: "PI-1", currency: "USD", lines: [{ ...handle, hs: "", origin: "" } as never] } as Entered);
    send(id, "INV", { number: "INV-1", currency: "USD", incoterm: "CFR Saint Petersburg", marks: "GULF / RUSSIA / 1-240", lines: [{ ...handle, packages: 240, netKg: 1920, grossKg: 2088 } as never] } as Entered);
    expect(item(id, "PL")).toBeUndefined();
    expect(item(id, "COO")).toBeUndefined();
    expect(file(id).events.some((e) => /Certificate of origin/.test(e.action.en))).toBe(false);
  });

  it("an invoice giving none of it: the packing list stays asked, and the certificate of origin is asked of the seller with its reason", () => {
    const id = open();
    send(id, "PROFORMA", { number: "PI-1", currency: "USD", lines: [{ ...handle, hs: "", origin: "" } as never] } as Entered);
    send(id, "INV", { number: "INV-1", currency: "USD", incoterm: "CFR Saint Petersburg", lines: [{ ...handle, origin: "" } as never] } as Entered);
    expect(item(id, "PL")).toMatchObject({ owner: "ningbo", state: "to_submit" });
    expect(item(id, "COO")).toMatchObject({ owner: "ningbo", state: "to_submit" });
    const said = file(id).events.map((e) => e.action.en);
    expect(said).toContain("Also needed: Certificate of origin; the invoice doesn't give each line's origin (EAEU Customs Code, Arts. 108, 314)");
    expect(st.requests.filter((r) => r.shipment === id && r.to === "ningbo" && r.state === "open").flatMap((r) => r.keys)).toEqual(expect.arrayContaining([item(id, "PL")!.key, item(id, "COO")!.key]));
  });

});

describe("a credit's documents (P4.2)", () => {
  it("suggests a detailed commercial invoice, no packing list or certificate of origin but where owed whatever it gives", () => {
    const lamps = file(open({ payment: "lc" }));
    expect(creditCallsFor(st, lamps)).toEqual(["INV", "BL"]);
    expect(creditCallsFor(st, file(open({ payment: "lc", incoterm: "CIF Saint Petersburg" })))).toEqual(["INV", "BL", "INSCERT"]);
    // the tariff preference's certificate (fans of Bangladesh); food, fish under veterinary control among it, its packing
    // list whatever the invoice gives: each item's batch and expiry (manual run 06)
    expect(creditCallsFor(st, file(open({ payment: "lc", country: "BD", codes: ["8414510000"] })))).toEqual(["INV", "COO", "BL"]);
    // (on the food embargo's list, the certificate of origin the file asks of the seller before shipping, Decree No. 778)
    expect(creditCallsFor(st, file(open({ payment: "lc", country: "IS", codes: ["0303110000"] })))).toEqual(["INV", "PL", "COO", "BL"]);
    // the certificate a free trade agreement's rate rests on, the file asking it of the seller (Georgian wine, CT-1: audit
    // RA2 file 18)
    expect(creditCallsFor(st, file(open({ payment: "lc", country: "GE", codes: ["2204217800"] })))).toEqual(["INV", "COO", "BL"]);
  });

  it("words the invoice so it gives what stands for them at customs", () => {
    const id = open({ payment: "lc" });
    const row = creditDetails(st, file(id)).find((r) => r.k.en === "Documents required (field 46A)")!;
    expect(row.v.en).toMatch(/presents them after shipment: Commercial invoice stating each line's origin and each line's packages, net and gross weight, and the shipping marks; bill of lading$/);
  });
});

describe("the seller's bank account is not Sila's to check (the owner, 6 November)", () => {
  it("an invoice naming another account than the one the seller verified makes no check: the importer and its bank judge it", () => {
    const o = st.orgs.ningbo;
    o.kyb = { checks: { registry: { state: "ok", source: { en: "" } }, signatory: { state: "ok", source: { en: "" } }, bank: { state: "ok", source: { en: "" } } },
      alerts: [], given: { at: AT, iban: "CN12 3456 7890", bank: "Bank of Ningbo" } } as never;
    const id = open();
    send(id, "INV", { number: "INV-1", currency: "USD", incoterm: "CFR Saint Petersburg", payBank: "Bank of Ningbo", payBic: "BKNBCN2N", payAccount: "6222 9999 9999 9999", lines: [handle as never] } as Entered);
    expect(file(id).checks.some((x) => x.key === "account")).toBe(false);
  });
});
