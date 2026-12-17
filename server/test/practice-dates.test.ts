import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { dueAt, isActionable, postNotice } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { signalsOf } from "@core/signals";
import type { State } from "@core/types";
import { LOOK_CLOSELY } from "@core/valuation";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { scenarioState } from "../src/core/fixtures";
import { withProducts } from "./products";

// The owner's decisions on the practice review: where a rule or the parties set a day
// or a level, Sila takes theirs; where none does, Sila sets none of its own.

const AT = "2026-10-01T09:00:00.000Z", DAY = 86_400_000;
const imp = { org: "gorizont", person: "p-sokolova" }, supplier = { org: "ningbo", person: "p-chen" };
const BASE = { mode: "sea" as const, country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg", share: true, broker: "tpartner", billKind: "swb" as const };
let st: State, now = Date.parse(AT);
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t)!;
const day = (n: number) => new Date(now + n * DAY).toISOString().slice(0, 10);
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000 });

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); now = Date.parse(AT); setEnv({ fabricate: false, now: () => now }); st = seed(AT); });

describe("under a letter of credit, the sale sets the credit's day", () => {
  it("the credit is due by the day the goods ship, and the proforma has no due date", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...BASE, codes: ["1006302100"], payment: "lc", etd: day(30) })) as string;
    expect(item(id, "LC").dueAt?.slice(0, 10)).toBe(day(30));
    expect(item(id, "PROFORMA").dueAt).toBeUndefined();
  });

  it("the proforma has no due date under any payment, nor once the dates move", () => {
    for (const pay of [{ payment: "open" }, { payment: "cad", collection: "dp" }, { payment: "cad", collection: "da" }, { payment: "advance" }, { payment: "lc" }] as const) {
      const id = COMMANDS.createShipment(st, imp, withProducts({ ...BASE, codes: ["1006302100"], ...pay, etd: day(30), eta: day(50) })) as string;
      expect(item(id, "PROFORMA").dueAt, JSON.stringify(pay)).toBeUndefined();
      COMMANDS.updateDates(st, imp, id, new Date(now + 20 * DAY).toISOString(), new Date(now + 40 * DAY).toISOString());
      expect(item(id, "PROFORMA").dueAt, JSON.stringify(pay)).toBeUndefined();
    }
  });

  it("a proforma that states the day to open the credit by sets it", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...BASE, codes: ["1006302100"], payment: "lc", etd: day(30) })) as string;
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA").key, pdf("pi"), "link", undefined, { number: "PI-1", creditBy: new Date(now + 12 * DAY).toISOString() });
    expect(item(id, "LC").dueAt?.slice(0, 10)).toBe(day(12));
  });
});

describe("days no rule sets", () => {
  it("no day of Sila's to declare by: the declaration's documents are due by the free time this shipment's delivery order states", () => {
    expect(dueAt("before_declaration", { etd: day(5), eta: day(20), mode: "sea" })).toBeUndefined();
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...BASE, codes: ["1006302100"], payment: "open", etd: day(5), eta: day(20) })) as string;
    const declaring = file(id).checklist.filter((i) => i.due === "before_declaration");
    expect(declaring.length).toBeGreaterThan(0);
    expect(declaring.every((i) => !i.dueAt)).toBe(true);
    // the goods ship on the bill of lading; they arrive, and the delivery order states the carrier's free time, to the 26th day
    const bill = file(id).checklist.find((i) => ["BL", "EBL", "SWB"].includes(i.type))!, carrier = { org: bill.owner, person: Object.values(st.people).find((p) => p.org === bill.owner)!.id };
    FORM.submitDocument(st, carrier, id, bill.key, pdf("swb"), "member", undefined, { number: "SWB-1" });
    now += 21 * DAY;
    const dOrder = item(id, "DO"), by = { org: dOrder.owner, person: Object.values(st.people).find((p) => p.org === dOrder.owner)!.id };
    FORM.submitDocument(st, by, id, dOrder.key, pdf("do"), "member", undefined, { number: "DO-1", freeUntil: new Date(Date.parse(AT) + 26 * DAY).toISOString() });
    expect(file(id).freeUntil?.slice(0, 10)).toBe(new Date(Date.parse(AT) + 26 * DAY).toISOString().slice(0, 10));
    for (const i of file(id).checklist.filter((x) => x.due === "before_declaration" && x.addedBy === "rules")) expect(i.dueAt?.slice(0, 10)).toBe(new Date(Date.parse(AT) + 26 * DAY).toISOString().slice(0, 10));
  });

  // (QA DCT-07: only the carrier's free time dated the declaration; the law's four months of temporary storage were kept nowhere)
  it("the declaration is due before four months from the day the warehouse's DO-1 report places the goods, or the free time if that ends sooner", () => {
    const due = (storedOn: string, freeUntil?: string) => dueAt("before_declaration", { etd: day(5), eta: day(20), mode: "sea", storedOn, freeUntil })?.slice(0, 10);
    expect(due("2026-10-10T06:00:00.000Z")).toBe("2027-02-10");
    // a month without the date ends on its last day (ТК ЕАЭС ст. 4 п. 5), and a day off on the next working day (п. 6: Sunday 28 February)
    expect(due("2026-10-31T06:00:00.000Z")).toBe("2027-03-01");
    expect(due("2026-10-10T06:00:00.000Z", "2026-11-05T06:00:00.000Z")).toBe("2026-11-05");
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...BASE, codes: ["1006302100"], payment: "open", etd: day(5), eta: day(20) })) as string;
    const stored = new Date(now + 21 * DAY).toISOString();
    FORM.addDocument(st, imp, id, "DO1", pdf("do1"), { number: "DO1-77", storedOn: stored, warehouse: "SVH Test", packages: 10 });
    expect(file(id).storedOn).toBe(stored);
    const declaring = file(id).checklist.filter((i) => i.due === "before_declaration" && i.addedBy === "rules");
    expect(declaring.length).toBeGreaterThan(0);
    for (const i of declaring) expect(i.dueAt?.slice(0, 10)).toBe(due(stored));
  });

  it("no expected day for an agency's release", () => {
    expect(dueAt("before_release", { etd: day(5), eta: day(20), mode: "sea" })).toBeUndefined();
  });

  it("the carrier's transport document can be sent whenever it is issued, not from a day Sila picks", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...BASE, codes: ["1006302100"], payment: "open", etd: day(30) })) as string;
    const bl = file(id).checklist.find((i) => i.type === "BL" || i.type === "AWB" || i.type === "SWB" || i.type === "EBL");
    if (bl) expect(isActionable(bl, file(id), now)).toBe(true);
  });

  it("what customs asks for is due by the day the officer gives, or none", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...BASE, codes: ["1006302100"], payment: "open", incoterm: "FOB", billKind: "paper" })) as string;
    // the broker takes the shipment on, and with it the file goes to customs as the importer consented
    COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-orlov" }, id);
    for (const t of ["INV", "PL"]) FORM.submitDocument(st, supplier, id, item(id, t).key, pdf(t), "link", undefined, { number: `${t}-1` });
    COMMANDS.setDistribution(st, imp, id, true);
    const officer = { org: "fts", person: Object.values(st.people).find((p) => p.org === "fts")!.id };
    COMMANDS.askDocuments(st, officer, id, [{ type: "REMIT", text: { en: "Proof of the price paid." } }]);
    expect(file(id).checklist.find((i) => i.type === "REMIT" && i.question)!.dueAt).toBeUndefined();
    const by = new Date(now + 4 * DAY).toISOString();
    COMMANDS.askDocuments(st, officer, id, [{ type: "EXPORTDECL", text: { en: "The export declaration." } }], by);
    expect(file(id).checklist.find((i) => i.type === "EXPORTDECL" && i.question)!.dueAt).toBe(by);
    expect(() => COMMANDS.askDocuments(st, officer, id, [{ type: "COO", text: { en: "x" } }], new Date(now - 2 * DAY).toISOString())).toThrow(expect.objectContaining({ code: "bad_day" }));
  });

  it("a post has no notice until its head sets one, and a new database carries none", () => {
    expect(postNotice(st, "spb")).toBe(5);
    const base = scenarioState("base", AT);
    for (const post of Object.keys(base.posts)) expect(postNotice(base, post)).toBeUndefined();
    const head = { org: "fts", person: "p-petrov" };
    COMMANDS.setPostConfig(st, head, "spb", { notice: 0 });
    expect(postNotice(st, "spb")).toBeUndefined();
    COMMANDS.setPostConfig(st, head, "spb", { notice: 4 });
    expect(postNotice(st, "spb")).toBe(4);
  });
});

describe("the value checked against one published level", () => {
  it("half of Russia's import price, the same at every post: targeting isn't a post's to set", () => {
    expect(LOOK_CLOSELY).toBe(0.5);
    COMMANDS.setPostConfig(st, { org: "fts", person: "p-petrov" }, "spb", { notice: 3 });
    expect(Object.keys(st.posts.spb).sort()).toEqual(["notice", "noticeBy"]);
  });

  it("every signal says why it got its level, and none compares a value with other traders' shipments", () => {
    const all = st.shipments.flatMap((s) => signalsOf(st, s, now));
    expect(all.length).toBeGreaterThan(0);
    for (const x of all) expect(x.why.en).toMatch(/^Because /);
    expect(all.some((x) => x.key.startsWith("value-"))).toBe(false);
  });
});
