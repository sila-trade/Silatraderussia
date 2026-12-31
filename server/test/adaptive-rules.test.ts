import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type Entered, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { recarry, runChecks } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// The verification plan's stage 2: the documents a file asks as the documents say more,
// case by case, where one rule meets another: the credit's own calls, the importer's own ask, the origin or the
// carriage changed after the invoice. Each expectation is written from its source first: ТК ЕАЭС ст. 29, Решение Совета
// ЕЭК № 49 п. 23; графы 31, 35 и 38 ДТ, Решение КТС № 257
// (the invoice stands for the certificate of origin and the packing list), UCP 600 Art. 14 (the documents a credit
// calls for are presented), the importer's request (what a party asks stays until it withdraws it).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const coos = (id: string) => file(id).checklist.filter((i) => i.type === "COO" && !i.question);
const item = (id: string, type: string) => file(id).checklist.find((i) => i.type === type && !i.part && !i.question);
const as = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
let n = 0;
const pdf = (tag: string) => ({ name: `${tag}.pdf`, size: 1000, sha256: (++n).toString(16).padStart(64, "0") });
const open = (more: Partial<NewShipment> = {}) => COMMANDS.createShipment(st, imp, withProducts({
  mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
  codes: ["8414510000"], share: true, broker: "tpartner", payment: "open", billKind: "paper", etd: "2026-10-10", eta: "2026-10-30", ...more,
}) as NewShipment) as string;
const fans = { hs: "8414510000", desc: { en: "Table fans" }, qty: 1000, unit: "PCE", unitPrice: 10, value: 10000, origin: "CN", packages: 100, grossKg: 2000, netKg: 1800 };
// (`stated`: each line gives its origin, which its sender's signature certifies; else the line's origin is left out)
const invoice = (id: string, stated: boolean, origin = "CN") =>
  FORM.submitDocument(st, seller, id, item(id, "INV")!.key, pdf("inv"), "link", undefined,
    { number: `INV-${n}`, currency: "USD", incoterm: "CIF Saint Petersburg", total: 10000, marks: "GULF / RUSSIA / 1-100", lines: [{ ...fans, origin: stated ? origin : "" }] } as Entered);
const correct = (id: string, stated: boolean) => { COMMANDS.returnItem(st, imp, id, item(id, "INV")!.key, { en: "Check it" }); invoice(id, stated); };
/** the issuing bank's credit, calling for these documents */
const credit = (id: string, calls: string[], amendment?: string) => {
  const key = item(id, "LC")!.key;
  // (the credit is applied for with the supplier's proforma invoice: bank.ts creditWaitsForSale)
  const pi = item(id, "PROFORMA");
  if (pi && !pi.doc) FORM.submitDocument(st, seller, id, pi.key, pdf("pi"), "link", undefined, { number: "PI-1" } as Entered);
  if (!file(id).bank) COMMANDS.shareWithBank(st, imp, id, "severny", [], [key]);
  FORM.submitDocument(st, as(file(id).bank!), id, key, pdf("lc"), "link", undefined,
    { number: "ILC-7", currency: "USD", total: 10000, validUntil: "2027-04-30", latestShipment: "2026-12-31", availableWith: "Any bank", calls, ...(amendment ? { amendment } : {}) } as Entered);
  // an amendment binds the seller once it accepts it (UCP 600 Art. 10)
  if (amendment) COMMANDS.answerAmendment(st, seller, id, item(id, "LC")!.doc!, true);
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); st.orgs.severny = { ...st.orgs.severny, member: true }; });

describe("the certificate of origin where the credit calls for one", () => {
  it("the credit's own: no second one beside it, whatever the invoice says", () => {
    const id = open({ payment: "lc" });
    credit(id, ["INV", "PL", "BL", "COO"]);
    expect(coos(id).map((i) => i.addedBy)).toEqual(["credit"]);
    invoice(id, false);
    expect(coos(id).map((i) => i.addedBy)).toEqual(["credit"]);
    correct(id, true);
    expect(coos(id).map((i) => i.addedBy)).toEqual(["credit"]);
  });

  it("asked because the invoice doesn't give each line's origin, it stays once a credit calls for it, the invoice corrected or not", () => {
    const id = open({ payment: "lc" });
    credit(id, ["INV", "PL", "BL"]);
    invoice(id, false);
    expect(coos(id).map((i) => i.rule)).toEqual(["O-COO-INV"]);
    // the credit amended to call for a certificate of origin (UCP 600 Art. 14: what it calls for is presented)
    credit(id, ["INV", "PL", "BL", "COO"], "1");
    correct(id, true);
    expect(coos(id)).toHaveLength(1);
  });

  it("a credit no longer calling for it, on an invoice that doesn't give each line's origin: the invoice's reason asks it", () => {
    const id = open({ payment: "lc" });
    credit(id, ["INV", "PL", "BL", "COO"]);
    invoice(id, false);
    credit(id, ["INV", "PL", "BL"], "1");
    expect(coos(id).map((i) => i.rule)).toEqual(["O-COO-INV"]);
  });
});

describe("the certificate of origin a party asked for", () => {
  // (finding 63; since 1 November an ask is between the two companies and stands for none the file's rules ask: the
  // invoice's reason asks the file's own beside it, and withdrawing the ask leaves that where it is)
  it("the importer's own ask, on an invoice that doesn't give each line's origin: the invoice's reason asks the file's beside it", () => {
    const id = open();
    COMMANDS.askDocument(st, imp, id, "COO", "ningbo");
    invoice(id, false);
    expect(coos(id).map((i) => i.addedBy).sort()).toEqual(["asked", "rules"]);
    expect(file(id).events.some((e) => /^Also needed: Certificate of origin; the invoice doesn't give each line's origin/.test(e.action.en))).toBe(true);
    COMMANDS.withdrawAsk(st, imp, id, coos(id).find((i) => i.addedBy === "asked")!.key);
    expect(coos(id).map((i) => [i.rule, i.owner])).toEqual([["O-COO-INV", "ningbo"]]);
  });
  it("withdrawn by the importer, on an invoice that gives each line's origin: no longer asked, and its sender hears so", () => {
    const id = open();
    COMMANDS.askDocument(st, imp, id, "COO", "ningbo");
    invoice(id, true);
    COMMANDS.withdrawAsk(st, imp, id, coos(id)[0].key);
    expect(coos(id)).toEqual([]);
    expect([...st.notices.filter((n) => n.org === "ningbo").map((n) => n.title.en), ...st.mails.filter((m) => m.to === "ningbo").map((m) => m.subject.en)].some((t) => /no longer asked/.test(t))).toBe(true);
  });
});

describe("the origin or the carriage changed after the invoice", () => {
  it("from China to Bangladesh: the invoice's reason gives way to the certificate on form A (the least developed countries' list covers the kitchen hoods, at the ЕТТ's 5 %: CA-04)", () => {
    const id = open({ codes: ["8414600001"] });
    invoice(id, false);
    expect(coos(id).map((i) => i.rule)).toEqual(["O-COO-INV"]);
    COMMANDS.correctDetails(st, imp, id, { origin: "BD" });
    expect(coos(id).map((i) => i.rule)).toEqual(["O-COO-A"]);
  });

  // (finding 64, fixed; since 1 November the invoice's lines decide)
  it("from Bangladesh to China: an invoice that gives each line's origin asks no certificate; one that leaves one out does", () => {
    const id = open({ country: "BD" });
    invoice(id, true, "BD");
    COMMANDS.correctDetails(st, imp, id, { origin: "CN" });
    // no longer the certificate on form A, and none for the invoice: it states each line's origin, as its sender signed it
    expect(coos(id)).toEqual([]);
    expect(st.docs[item(id, "INV")!.doc!].lines?.[0].origin).toBe("BD");
    // one that leaves a line's origin out has the certificate asked
    correct(id, false);
    expect(coos(id).map((i) => i.rule)).toEqual(["O-COO-INV"]);
    correct(id, true);
    expect(coos(id)).toEqual([]);
  });

  it("bulk: the weight certificate, never a packing list; the invoice's origin works as for any goods", () => {
    const id = open({ bulk: true, codes: ["1006302100"] } as Partial<NewShipment>);
    expect(item(id, "PL")).toBeUndefined();
    expect(item(id, "WEIGHT")).toBeTruthy();
    invoice(id, false);
    expect(coos(id).map((i) => i.rule)).toEqual(["O-COO-INV"]);
    file(id).mode = "sea";
    recarry(st, file(id));
    expect(item(id, "PL")).toBeUndefined();
  });
});

describe("the checks where the invoice stands for the packing list (графы 31, 35 и 38 ДТ, Решение КТС № 257)", () => {
  const bill = (id: string, packages: number, grossKg: number) => {
    const it = file(id).checklist.find((i) => i.type === "BL" && !i.question)!;
    FORM.submitDocument(st, as(it.owner), id, it.key, pdf("bl"), "link", undefined, { number: "COSU1234567", consignee: "gorizont", packages, grossKg, pol: "Ningbo", pod: "Saint Petersburg" } as Entered);
  };
  const check = (id: string, key: string) => runChecks(st, file(id)).find((c) => c.key === key);

  it("weights: the invoice's packages and gross weight against the bill of lading, with no packing list", () => {
    const id = open();
    invoice(id, true);
    expect(item(id, "PL")).toBeUndefined();
    bill(id, 100, 2000);
    expect(check(id, "weights")).toMatchObject({ state: "pass" });
    const other = open();
    invoice(other, true);
    bill(other, 90, 2000);
    expect(check(other, "weights")).toMatchObject({ state: "fail" });
    expect(check(other, "weights")?.detail.en).toMatch(/100/);
    expect(check(other, "weights")?.detail.en).toMatch(/90/);
  });

  it("declared: the invoice alone lists the goods the file declares, with no packing list or certificate", () => {
    const id = open();
    invoice(id, true);
    expect(check(id, "declared")).toMatchObject({ state: "pass" });
  });

  it("origin: an invoice that doesn't give each line's origin waits for the certificate asked in its place", () => {
    const id = open();
    invoice(id, false);
    expect(check(id, "origin")).toMatchObject({ state: "pending", detail: { en: "Waiting for the certificate of origin" } });
  });
});

