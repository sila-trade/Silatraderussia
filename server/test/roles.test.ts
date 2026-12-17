import { describe, expect, it } from "vitest";
import { withProducts } from "./products";

// Names and sentences that follow a company's role and the file it opens.

describe("the page of the companies a trading company works with", () => {
  it("is named by the company's role: an importer's partners and broker, a supplier's buyers, a line's and a forwarder's customers", async () => {
    // (a shipping line read "Buyers and partners" in its menu and "Partners and broker" on the page, 7 November)
    const { partnersName } = await import("@core/roles");
    expect(partnersName({ kind: "trading", profile: "importer" }).en).toBe("Partners and broker");
    expect(partnersName({ kind: "trading", profile: "exporter" }).en).toBe("Buyers and partners");
    expect(partnersName({ kind: "carrier" })).toEqual({ en: "Customers and partners" });
    // (a forwarder's page lists the importers and exporters it carries for: its customers)
    expect(partnersName({ kind: "trading", profile: "forwarder" })).toEqual({ en: "Customers and partners" });
  });
});

describe("a brokerage person's own power of attorney", () => {
  it("is the number they were given, never the brokerage's register entry its head signs under", async () => {
    // (the A–Z run, 7 December: the head's row read "grigory@… · 0612/00", the brokerage's register number as theirs)
    const { powerOfAttorney } = await import("@core/roles");
    const st = { orgs: { b1: { ids: { brokerLicence: "0612/00" } } } } as never;
    const person = (licence?: string) => ({ id: "p", org: "b1", name: { en: "" }, role: { en: "" }, email: "", licence });
    expect(powerOfAttorney(st, person("0612/00"))).toBeUndefined();
    expect(powerOfAttorney(st, person("МЧД 7c1f-0042"))).toBe("МЧД 7c1f-0042");
    expect(powerOfAttorney(st, person())).toBeUndefined();
  });
});

describe("the opening form's line on the order going to the supplier", () => {
  it("names the supplier with its e-mail", async () => {
    const { orderGoesWords } = await import("@core/goods-words");
    const w = orderGoesWords({ name: "Ningbo Brightway Housewares Co., Ltd.", email: "sales@nbbw.example", payment: "open", docs: 4 });
    expect(w.en).toBe("Your supplier, Ningbo Brightway Housewares Co., Ltd. (sales@nbbw.example), is sent the order now. Once it accepts, it is asked for its proforma invoice, and for its 3 other documents once that is in.");
    expect(orderGoesWords({ name: "", payment: "advance", docs: 4 }).en).toMatch(/^Your supplier is sent the order now\./);
  });
});

describe("the broker's appointment, signed as the file opens and waiting on the broker", () => {
  it("is the broker's step to take, and reads as signed by the importer", async () => {
    // (a first-time run read "By you" on the step and "Yours to sign" over "Signed 7 Nov 2026. Waiting for … to accept it")
    const { installServerEnv, loadTariffFile, tariffPath } = await import("../src/core/env");
    const { resetEnv } = await import("@core/env");
    const { seed } = await import("@core/seed");
    const { COMMANDS } = await import("@core/actions");
    const { stepsOf } = await import("@core/process");
    const { sheetWords } = await import("@core/sheet-words");
    installServerEnv(); loadTariffFile(tariffPath()); resetEnv();
    const AT = "2026-10-01T09:00:00.000Z", st = seed(AT), imp = { org: "gorizont", person: "p-sokolova" };
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg", codes: ["9403301100"], payment: "open", share: false, broker: "tpartner" })) as string;
    const s = st.shipments.find((x) => x.id === id)!;
    expect(s.awaitingBroker && s.brokerAskedAt && !s.broker).toBeTruthy();
    expect(stepsOf(s, Date.parse(AT)).find((x) => x.key === "papers")?.who).toEqual([s.awaitingBroker]);
    const it = s.checklist.find((i) => i.type === "MANDATE")!;
    expect(sheetWords(st, s, it, imp, Date.parse(AT)).appointLine?.en).toBe("Signed by you");
  });
});

describe("the sea waybill's note", () => {
  it("speaks of a document delivered to its consignee, never of originals or endorsing to order", async () => {
    // (a line uploading a sea waybill read "Shows the number of originals… to order and endorsed", 7 November)
    const { ruleNote } = await import("@core/engine");
    const { RULES } = await import("@core/catalog");
    const bl = RULES.find((r) => r.id === "M-BL")!;
    const swb = ruleNote(bl, { lines: [], mode: "sea", origin: { country: "CN" }, billKind: "swb" } as never);
    expect(swb.en).not.toMatch(/originals|endorsed|to order/);
    expect(swb.en).toMatch(/not negotiable/);
    expect(ruleNote(bl, { lines: [], mode: "sea", origin: { country: "CN" }, billKind: "paper" } as never).en).toMatch(/originals/);
  });
});

describe("a sentence that ends on an amount", () => {
  it("has one full stop after a currency that ends in its own, a direction mark between them or not", async () => {
    // (a broker read a doubled stop after the duty estimate on the declaration sheet, 7 November)
    const { tidy } = await import("../../web/src/lib/i18n");
    expect(tidy("Оценка пошлин Sila: ‏212 788 руб.‏.")).toBe("Оценка пошлин Sila: ‏212 788 руб.‏");
    expect(tidy("Paid to Baltic Trade Bank Co..")).toBe("Paid to Baltic Trade Bank Co.");
    expect(tidy("Wait... then go.")).toBe("Wait... then go.");
  });
});

describe("a payment record's own use (B4, 8 Nov: an MT103 read \"the broker declares with it\")", () => {
  it("the transfer confirmation is the seller's to trace the payment with, and the proforma is what the buyer pays against", async () => {
    const { installServerEnv, loadTariffFile, tariffPath } = await import("../src/core/env");
    const { resetEnv } = await import("@core/env");
    const { seed } = await import("@core/seed");
    const { COMMANDS } = await import("@core/actions");
    const { sheetWords } = await import("@core/sheet-words");
    installServerEnv(); loadTariffFile(tariffPath()); resetEnv();
    const AT = "2026-10-01T09:00:00.000Z", st = seed(AT), imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" };
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg", codes: ["9403301100"], payment: "advance", billKind: "paper", share: false, broker: "tpartner" })) as string;
    const s = st.shipments.find((x) => x.id === id)!;
    const use = (type: string, a: { org: string; person: string }) => sheetWords(st, s, s.checklist.find((i) => i.type === type)!, a, Date.parse(AT)).steps.at(-1)!.text;
    expect(use("SETTLE", imp).en).toMatch(/^.+ traces the payment with it, and ships once the money is in$/);
    expect(use("SETTLE", seller).en).toBe("You trace the payment with it, and ship once the money is in");
    expect(use("SETTLE", imp).en).not.toMatch(/declares/);
    expect(use("PROFORMA", imp).en).toBe("You pay against it before the goods ship");
  });
});
