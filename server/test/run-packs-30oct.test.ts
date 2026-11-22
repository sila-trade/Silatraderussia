import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { sheetRows } from "@core/filing";
import { seed } from "@core/seed";
import { setRates, toKwd } from "@core/tariff";
import type { State } from "@core/types";
import type { Bi } from "../../web/src/lib/i18n";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The real-PDF runs on the sandbox, 30 October (docs/build/RUN-PACKS-2026-10-30.md): a seller in Riyadh shipping lamps
// from Ningbo was declared as exported from Saudi Arabia (pack 6, 19); the sheet showed the dollar at four decimals and
// worked it at more (pack 5, 16); the supplier was asked for its documents before it was sent the order (pack 5, 1-4).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gulf", person: "p-fatima" }, seller = { org: "ningbo", person: "p-chen" };
const EN = { L: (b: Bi) => b.en, lang: "en" as const, tx: (en: string) => en };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, type: string) => file(id).checklist.find((i) => i.type === type)!;
const row = (id: string, k: string) => sheetRows(st, file(id), st.orgs.bahar, EN).flat().find((r) => r.k === k)?.v;
// lamps made in China, bought from a seller the importer knows in Saudi Arabia, by sea
const open = (more: Record<string, unknown> = {}) => COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", from: "SA", post: "spb", exporter: "ningbo",
  etd: "2026-10-05", eta: "2026-10-20", currency: "USD", incoterm: "CFR Big Port of Saint Petersburg", codes: ["940542000000"], share: true, payment: "open", ...more }) as string;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("where the goods leave from (pack 6, 19)", () => {
  it("is the country of the bill's port of loading, and the declaration's country of export with it", () => {
    const id = open();
    expect(file(id).origin).toMatchObject({ country: "CN", from: "SA" });
    COMMANDS.answerOrder(st, seller, id, true);
    FORM.submitDocument(st, seller, id, item(id, "BL").key, undefined, "member", undefined, { number: "OSCLNGB2609317", pol: "Ningbo", polCode: "CNNBO", pod: "Big Port of Saint Petersburg", podCode: "RULED" });
    expect(file(id).origin).toMatchObject({ country: "CN", locode: "CNNBO" });
    expect(file(id).origin.from).toBeUndefined();
    expect(row(id, "Country of export")).toBe("China");
  });
});

describe("the exchange rate on the declaration sheet (pack 5, 16)", () => {
  it("is the one the customs value is worked with", () => {
    // the bank's table gives the dinar in dollars (KWD 1 = USD 3.2441): its inverse kept to six figures
    setRates({ USD: 1 / 3.2441 }, { date: "2026-10-29", source: "Central Bank of Kuwait" });
    expect(toKwd(1, "USD")).toBe(0.308252);
    expect(toKwd(46200, "USD")).toBeCloseTo(46200 * 0.308252, 9);
    const id = open();
    expect(row(id, "Currency")).toContain("1 USD = 0.308252 KWD");
  });
});

describe("the order before the supplier's documents (pack 5, 1-4)", () => {
  it("sends the supplier the order to read and accept, and asks its documents once it accepts", () => {
    const id = open();
    expect(file(id).events.some((e) => /is sent the order; once it accepts it, it is asked for its/.test(e.action.en))).toBe(true);
    // (on its desk, or by e-mail where it works from a link)
    const told = [...st.notices.filter((n) => n.org === "ningbo" && n.href.includes(id)).map((n) => n.title.en), ...st.mails.filter((m) => m.to === "ningbo" && m.shipment === id).map((m) => m.subject.en)];
    expect(told.some((t) => /sends you an order/.test(t))).toBe(true);
    // (its link opens on the order: it is asked nothing until it accepts)
    expect(told.some((t) => /proforma|documents/i.test(t))).toBe(false);
  });
});
