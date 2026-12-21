import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { CUSTOMS, releasePlan, seesDoc } from "@core/view";
import { rulesCoo } from "./coo";

// Besides releasing by hand, the importer can set a file to send its documents automatically: each that comes in goes
// to the parties that use it, as its release would (docs/adr/0014). The importer decides; nobody else can set it. (The
// broker clearing the goods has each document as it comes in, without a release: the owner, 21 December 2026, R2-43;
// these tests send to customs, the file shared with it.)

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, broker = { org: "tpartner", person: "p-orlov" }, supplier = { org: "ningbo", person: "p-chen" };
const FILE = "SF-26-0412";
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;
const itemOf = (type: string) => file().checklist.find((i) => i.type === type)!;
const send = (type: string) => FORM.submitDocument(st, supplier, FILE, itemOf(type).key, { name: `${type}.pdf`, size: 1000 }, "link");
// (customs has the file's documents from the supplier's invoice and packing list on: view.ts getsLater)
const commercial = () => { send("INV"); send("PL"); };

// (goods from China need no certificate of origin, the invoice stating the origin, ТК ЕАЭС ст. 29, Решение Совета ЕЭК
// № 49 п. 23: the
// rules ask the supplier for one here, the document these tests send)
beforeEach(() => { resetEnv(); st = seed(AT); setEnv({ fabricate: false }); rulesCoo(st, FILE); });

describe("a file set to send automatically", () => {
  it("is the importer's to set, and sends what was waiting at once", () => {
    commercial(); send("COO");
    expect(releasePlan(st, file())).toBeDefined();
    expect(() => COMMANDS.setDistribution(st, broker, FILE, true)).toThrow(/Only the importer/);
    COMMANDS.setDistribution(st, imp, FILE, true);
    expect(file().autoRelease?.by).toBe("p-sokolova");
    expect(releasePlan(st, file())).toBeUndefined();
    const coo = itemOf("COO").doc!;
    expect(seesDoc(st, file(), CUSTOMS, coo)).toBe(true);
    const last = file().releases!.at(-1)!;
    expect(last.auto).toBe(true);
    expect(last.org).toBe("gorizont");
    expect(file().events.some((e) => /^Sent automatically \d+ documents? to /.test(e.action.en))).toBe(true);
  });

  it("sends what a change brought, never what was left waiting before it", () => {
    commercial(); send("COO");
    // set to send automatically under an earlier version of these rules, the certificate left waiting
    file().autoRelease = { by: "p-sokolova", at: AT };
    const coo = itemOf("COO").doc!;
    const releases = file().releases?.length ?? 0;
    // the importer moves the arrival: nothing goes out with it
    COMMANDS.updateDates(st, imp, FILE, undefined, new Date(Date.parse(AT) + 9 * 86_400_000).toISOString());
    expect(file().releases?.length ?? 0).toBe(releases);
    expect(seesDoc(st, file(), CUSTOMS, coo)).toBe(false);
    // the bill of lading comes in: it goes, the certificate still waits for the importer to send it
    send("BL");
    expect(seesDoc(st, file(), CUSTOMS, itemOf("BL").doc!)).toBe(true);
    expect(seesDoc(st, file(), CUSTOMS, coo)).toBe(false);
    expect(releasePlan(st, file())?.docs).toContain(coo);
  });

  it("sends each document as it comes in, to the parties that use it, and customs only once shared and from the invoice and packing list", () => {
    COMMANDS.setDistribution(st, imp, FILE, true);
    COMMANDS.setShared(st, imp, FILE, false);
    send("COO");
    const coo = itemOf("COO").doc!;
    expect(seesDoc(st, file(), "tpartner", coo)).toBe(true);
    expect(seesDoc(st, file(), CUSTOMS, coo)).toBe(false);
    // shared with customs: still nothing before the supplier's invoice and packing list; with them, what the post uses goes
    COMMANDS.setShared(st, imp, FILE, true);
    expect(seesDoc(st, file(), CUSTOMS, coo)).toBe(false);
    // (the invoice first: it gives no packages or weights, so the packing list is asked after it, графы 31, 35 и 38 ДТ,
    // Решение КТС № 257)
    send("INV");
    expect(seesDoc(st, file(), CUSTOMS, coo)).toBe(false);
    send("PL");
    expect(seesDoc(st, file(), CUSTOMS, coo)).toBe(true);
  });

  it("holds a document returned for correction until the corrected one comes in", () => {
    COMMANDS.setDistribution(st, imp, FILE, true);
    commercial(); send("COO");
    const { key, doc: first } = itemOf("COO");
    expect(seesDoc(st, file(), CUSTOMS, first!)).toBe(true);
    COMMANDS.returnItem(st, imp, FILE, key, { en: "The consignee isn't us" });
    expect(itemOf("COO").state).toBe("needs_correction");
    send("COO");
    const again = itemOf("COO").doc!;
    expect(again).not.toBe(first);
    expect(seesDoc(st, file(), CUSTOMS, again)).toBe(true);
  });

  it("goes back to releasing by hand when the importer says so", () => {
    COMMANDS.setDistribution(st, imp, FILE, true);
    COMMANDS.setDistribution(st, imp, FILE, false);
    expect(file().autoRelease).toBeUndefined();
    commercial(); send("COO");
    expect(seesDoc(st, file(), CUSTOMS, itemOf("COO").doc!)).toBe(false);
    expect(releasePlan(st, file())?.docs).toContain(itemOf("COO").doc);
  });

  it("leaves files it didn't set as they are", () => {
    const before = st.shipments.filter((s) => s.id !== FILE).map((s) => JSON.stringify(s));
    COMMANDS.setDistribution(st, imp, FILE, true);
    expect(st.shipments.filter((s) => s.id !== FILE).map((s) => JSON.stringify(s))).toEqual(before);
  });
});
