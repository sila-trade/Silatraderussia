import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { codesAt, docOf, goodsLines, nameItems, partDocs, runChecks } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// A transport document covering several invoices (decided 26 October, docs/build/MVP-PLAN.md §5): the next invoice and
// its packing list are added to the file, owed by the supplier like the first; the checks read them together (weights
// and packages, delivery terms) and each invoice adds up on its own. One nobody has sent anything for can be taken off.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" }, broker = { org: "tpartner", person: "p-orlov" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, key: string) => file(id).checklist.find((i) => i.key === key)!;
const keyOf = (id: string, type: string, part?: number) => file(id).checklist.find((i) => i.type === type && i.part === part && !i.question)!.key;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const line = (qty: number, unitPrice: number, value = qty * unitPrice) => ({ hs: "8414510000", desc: { en: "Table fans" }, qty, unit: "PCE", unitPrice, value });
const open = () => {
  const id = COMMANDS.createShipment(st, imp, withProducts({
    mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
    codes: ["8414510000"], share: true, broker: "tpartner", payment: "open", billKind: "swb",
  })) as string;
  COMMANDS.appointBroker(st, imp, "tpartner", true, id);
  COMMANDS.acceptShipment(st, broker, id);
  return id;
};
const send = (id: string, key: string, entered: Record<string, unknown>) => FORM.submitDocument(st, seller, id, key, pdf(`${key}-${id}`), "link", undefined, entered);
const check = (id: string, key: string) => runChecks(st, file(id)).find((c) => c.key === key)!;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ now: () => Date.parse(AT) }); st = seed(AT); });

describe("a transport document covering several invoices", () => {
  it("adds the next invoice, owed by the supplier on its one request; its packing list follows that invoice", () => {
    const id = open();
    COMMANDS.addInvoice(st, imp, id);
    const inv2 = file(id).checklist.find((i) => i.type === "INV" && i.part === 2)!;
    expect(inv2.label.en).toBe("Commercial invoice 2");
    // and keep it as the server names the file's documents again on every send
    nameItems(st, file(id));
    // (with its packing list, asked with it: ТК ЕАЭС ст. 108)
    expect(file(id).checklist.filter((i) => i.part === 2).map((i) => i.label.en)).toEqual(["Commercial invoice 2", "Packing list 2"]);
    expect(inv2.owner).toBe(item(id, keyOf(id, "INV")).owner);
    const req = st.requests.find((r) => r.shipment === id && r.to === inv2.owner && r.state === "open")!;
    expect(req.keys).toEqual(expect.arrayContaining([inv2.key]));
    // with no packing list or certificate of origin of its own yet: its invoice decides both (ТК ЕАЭС ст. 29, Решение
    // Совета ЕЭК № 49 п. 23; графы 31, 35 и 38 ДТ, Решение КТС № 257; the owner, 31 October); where the file asks a
    // certificate whatever the invoice says, a chamber certifies
    // each invoice
    expect(file(id).checklist.filter((i) => i.part === 2).map((i) => i.type)).toEqual(["INV", "PL"]);
    // the broker and the supplier may add one too; a third is numbered on
    COMMANDS.addInvoice(st, broker, id);
    expect(file(id).checklist.filter((i) => i.part === 3).map((i) => i.type)).toEqual(["INV", "PL"]);
    expect(() => COMMANDS.addInvoice(st, { org: "severput", person: "p-x" }, id)).toThrow(expect.objectContaining({ code: "not_now" }));
  });

  it("asks each invoice's packing list until that invoice gives each line's packages and weights (графы 31, 35 и 38 ДТ, Решение КТС № 257)", () => {
    const id = open();
    const sent = (n: number, e: Record<string, unknown>) => send(id, keyOf(id, "INV", n === 1 ? undefined : n), { currency: "USD", incoterm: "CIF Saint Petersburg", marks: `GULF / RUSSIA / ${n}`, ...e });
    // the first invoice gives them: its packing list comes off, and a next invoice can still be added, with its own
    sent(1, { number: "NB-INV-1", total: 4000, lines: [{ ...line(400, 10), packages: 40, grossKg: 800, netKg: 760 }] });
    expect(file(id).checklist.some((i) => i.type === "PL" && !i.part)).toBe(false);
    COMMANDS.addInvoice(st, imp, id);
    expect(file(id).checklist.filter((i) => i.part === 2).map((i) => i.type)).toEqual(["INV", "PL"]);
    // the second doesn't: its packing list, asked with it, stays asked, owed as its invoice is
    sent(2, { number: "NB-INV-2", total: 1500, lines: [line(100, 15)] });
    const pl2 = file(id).checklist.find((i) => i.type === "PL" && i.part === 2)!;
    expect([pl2.label.en, pl2.owner, pl2.state]).toEqual(["Packing list 2", "ningbo", "to_submit"]);
    // its packing list alone isn't the packing lists' whole: the weights don't compare it with the invoices
    send(id, pl2.key, { number: "NB-PL-2", packages: 10, grossKg: 200, lines: [{ ...line(100, 0, 0), packages: 10, grossKg: 200, netKg: 190 }] });
    expect(check(id, "weights").docs).not.toContain(pl2.doc);
  });

  it("reads the invoices together for the weights, and each adds up on its own", () => {
    const id = open();
    COMMANDS.addInvoice(st, imp, id);
    send(id, keyOf(id, "INV"), { number: "NB-INV-1", currency: "USD", incoterm: "CIF Saint Petersburg", total: 4000, lines: [line(400, 10)] });
    send(id, keyOf(id, "INV", 2), { number: "NB-INV-2", currency: "USD", incoterm: "CIF Saint Petersburg", total: 1500, lines: [line(100, 15)] });
    send(id, keyOf(id, "PL"), { number: "NB-PL-1", packages: 40, grossKg: 800 });
    send(id, keyOf(id, "PL", 2), { number: "NB-PL-2", packages: 10, grossKg: 200 });
    expect(partDocs(st, file(id), "INV").map((d) => d.number)).toEqual(["NB-INV-1", "NB-INV-2"]);
    const inv = docOf(st, file(id), "INV")!, pl = docOf(st, file(id), "PL")!;
    expect([inv.number, inv.total, inv.lines?.length]).toEqual(["NB-INV-1, NB-INV-2", 5500, 2]);
    expect([pl.packages, pl.grossKg]).toEqual([50, 1000]);
    expect(check(id, "math").state).toBe("pass");
    expect(check(id, "terms").state).toBe("pass");
    // the file's goods are both invoices' lines; its reference stays the first invoice's
    expect(goodsLines(st, file(id)).map((l) => l.qty)).toEqual([400, 100]);
    expect(file(id).refs.invoice).toBe("NB-INV-1");
  });

  it("a groupage truck: each supplier's lot on a CMR of its own, the notes added up for the weights (QA RD-06)", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "land", country: "TR", post: "verkhny_lars", exporter: "ningbo", currency: "USD", incoterm: "DAP Moscow",
      codes: ["8414510000"], share: true, broker: "tpartner", payment: "open" })) as string;
    COMMANDS.appointBroker(st, imp, "tpartner", true, id);
    COMMANDS.acceptShipment(st, broker, id);
    COMMANDS.addInvoice(st, imp, id);
    send(id, keyOf(id, "INV"), { number: "NB-INV-1", currency: "USD", incoterm: "DAP Moscow", total: 4000, packages: 5, grossKg: 1445, lines: [line(400, 10)] });
    send(id, keyOf(id, "INV", 2), { number: "NB-INV-2", currency: "USD", incoterm: "DAP Moscow", total: 1500, packages: 120, grossKg: 2634.5, lines: [line(100, 15)] });
    send(id, keyOf(id, "PL"), { number: "NB-PL-1", packages: 5, grossKg: 1445 });
    send(id, keyOf(id, "PL", 2), { number: "NB-PL-2", packages: 120, grossKg: 2634.5 });
    send(id, keyOf(id, "CMR"), { number: "CMR-A-1", packages: 5, grossKg: 1445 });
    // the first lot's note alone is not the truck's load
    expect(check(id, "weights").state).toBe("fail");
    // the second lot's, added to the file: the two notes together are the packing lists' 125 packages and 4,079.5 kg
    COMMANDS.addDocument(st, seller, id, "CMR", pdf("cmr-b"), { number: "CMR-B-2", packages: 120, grossKg: 2634.5 }, undefined, "link");
    expect(check(id, "weights")).toMatchObject({ state: "pass", detail: { en: expect.stringMatching(/Road consignment note 4,079\.5 kg \/ 125 pkgs/) } });
  });

  // (CI's release run 260, the road file: the supplier's second invoice for the same goods came in with no code, the
  // form taking the file's first line for its own and the server none)
  it("a further invoice's lines take the file's codes after the first's: where the file has none there, its sender gives them", () => {
    // (as the server runs: an invoice's lines become the file's)
    setEnv({ fabricate: false });
    const id = open();
    COMMANDS.addInvoice(st, seller, id);
    // the file's one line is the first invoice's: the second's form asks each line's code, its packing list's none yet
    expect(codesAt(st, file(id), "INV")).toEqual(["8414510000"]);
    expect(codesAt(st, file(id), "INV", 2)).toEqual([]);
    expect(codesAt(st, file(id), "PL", 2)).toEqual([]);
    send(id, keyOf(id, "INV"), { number: "NB-INV-1", currency: "USD", incoterm: "CIF Saint Petersburg", total: 4000, lines: [{ ...line(400, 10), desc: { en: "Table fans" }, hs: "" }] });
    // the supplier gives the heading its paper prints: the file codes it one way, so the line takes Russia's twelve digits
    send(id, keyOf(id, "INV", 2), { number: "NB-INV-2", currency: "USD", incoterm: "CIF Saint Petersburg", total: 1500, lines: [{ ...line(100, 15), desc: { en: "Table fans" }, hs: "841451" }] });
    expect(partDocs(st, file(id), "INV").map((d) => d.lines?.map((l) => l.hs))).toEqual([["8414510000"], ["8414510000"]]);
    expect(check(id, "hs").state).toBe("pass");
    // once in, the second invoice's packing list takes its lines' codes
    expect(codesAt(st, file(id), "PL", 2)).toEqual(["8414510000"]);
  });

  it("names the invoice that doesn't add up", () => {
    const id = open();
    COMMANDS.addInvoice(st, imp, id);
    send(id, keyOf(id, "INV"), { number: "NB-INV-1", currency: "USD", incoterm: "CIF Saint Petersburg", total: 4000, lines: [line(400, 10)] });
    send(id, keyOf(id, "INV", 2), { number: "NB-INV-2", currency: "USD", incoterm: "CIF Saint Petersburg", total: 1600, lines: [line(100, 15)] });
    const c = check(id, "math");
    expect(c.state).toBe("fail");
    expect(c.detail.en).toMatch(/^Invoice NB-INV-2: lines total 1,500(\.00)? but the invoice says 1,600/);
    expect(c.docs).toEqual([item(id, keyOf(id, "INV", 2)).doc]);
  });

  it("takes off an invoice nobody has sent anything for, and keeps one that was sent", () => {
    const id = open();
    COMMANDS.addInvoice(st, imp, id);
    COMMANDS.addInvoice(st, imp, id);
    send(id, keyOf(id, "INV", 3), { number: "NB-INV-3", currency: "USD", total: 100, lines: [line(10, 10)] });
    expect(() => COMMANDS.dropInvoice(st, imp, id, 3)).toThrow(expect.objectContaining({ code: "already_sent" }));
    COMMANDS.dropInvoice(st, imp, id, 2);
    expect(file(id).checklist.some((i) => i.part === 2)).toBe(false);
    expect(st.requests.filter((r) => r.shipment === id).flatMap((r) => r.keys).some((k) => /-2$/.test(k))).toBe(false);
  });
});
