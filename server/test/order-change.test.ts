import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { orderOf } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The order the supplier accepted changes only as it agrees (the owner's decision A, 31 October; a contract changes as
// both parties agree): a change by the importer's side to the goods, the delivery terms, the payment or the transport
// document is put to the supplier, the order standing as accepted until it accepts or declines; the importer's side may
// withdraw it. Its other corrections (the parties, the origin) apply at once, as before.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" }, broker = { org: "tpartner", person: "p-orlov" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const code = (f: () => unknown) => { try { f(); return "none"; } catch (e) { return (e as { code?: string }).code ?? String(e); } };
/** what a company heard about a file: its notices' titles and its e-mails' subjects */
const heard = (org: string, id: string) => [...st.notices.filter((n) => n.org === org).map((n) => n.title.en), ...st.mails.filter((m) => m.to === org).map((m) => m.subject.en)].filter((t) => t.includes(id));
const open = (more: Partial<NewShipment> = {}) => COMMANDS.createShipment(st, imp, {
  mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
  codes: ["9405420039"], share: true, broker: "tpartner", payment: "advance", billKind: "paper", etd: "2026-10-20", eta: "2026-11-10", ...more,
} as NewShipment) as string;
/** the file with its broker on it, and the order accepted */
const accepted = (more: Partial<NewShipment> = {}) => { const id = open(more); COMMANDS.acceptShipment(st, broker, id); COMMANDS.answerOrder(st, seller, id, true); return id; };

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("a change to the order the supplier accepted", () => {
  it("is put to the supplier, each term from what to what; the order stands as accepted until it answers", () => {
    const id = accepted();
    COMMANDS.correctDetails(st, imp, id, { payment: "open", terms: { rule: "CIF" } });
    expect(file(id).payment).toBe("advance");
    expect(file(id).incoterm).toBe("CFR Saint Petersburg");
    expect(orderOf(file(id))?.change?.lines.map((l) => l.en)).toEqual(["Payment: Advance payment → Open account", "Delivery terms: CFR Saint Petersburg → CIF Big Port of Saint Petersburg"]);
    // in Arabic, the place in Arabic and each side set apart, so two Latin terms read from the first to the second
    // (seen on hosted, SF-26-01054: "CIF Big Port of Saint Petersburg ← CFR Big Port of Saint Petersburg" laid out left to right, the arrow reversed)
    // (a right-to-left isolate: a first-strong one laid "CIF Big Port of Saint Petersburg" out as "Big Port of Saint Petersburg CIF", hosted, release 3)
    expect(orderOf(file(id))?.change?.lines[1].ar).toBe("شروط التسليم: \u2067CFR سانت بطرسبرغ\u2069 ← \u2067CIF ميناء سانت بطرسبرغ الكبير\u2069");
    expect(heard("ningbo", id)).toContain(`Gorizont Trade changed its order · ${id}`);
    expect(file(id).events.some((e) => e.action.en === "Change to the order put to Ningbo Everbright Lighting: payment, delivery terms")).toBe(true);
    // the supplier's documents are still asked as under the accepted order (advance payment: the proforma first)
    expect(file(id).checklist.some((i) => i.type === "PROFORMA")).toBe(true);
  });

  it("accepted by the supplier: the file follows the new terms, everyone told as of any correction, the supplier not of its own answer", () => {
    const id = accepted();
    COMMANDS.correctDetails(st, imp, id, { payment: "open" });
    const before = heard("ningbo", id).length;
    COMMANDS.answerOrderChange(st, seller, id, true);
    expect(file(id).payment).toBe("open");
    expect(orderOf(file(id))?.change).toBeUndefined();
    expect(orderOf(file(id))?.answer).toBe("accepted");
    expect(heard("gorizont", id)).toContain(`Ningbo Everbright Lighting accepted the change to the order · ${id}`);
    // (the change is the importer's, made once the supplier accepted it)
    expect(heard("tpartner", id)).toContain(`Gorizont Trade corrected the shipment's details · ${id}`);
    expect(heard("ningbo", id).slice(0, heard("ningbo", id).length - before).filter((t) => /corrected the shipment's details/.test(t))).toEqual([]);
    // the file's history: the supplier's answer, then what it made (seen on hosted, SF-26-01054: the other way round)
    const said = file(id).events.map((e) => e.action.en);
    expect(said.findIndex((x) => /accepted the change to the order/.test(x))).toBeLessThan(said.findIndex((x) => /^Details corrected/.test(x)));
  });

  it("declined by the supplier, with its reason: the order stands, and the importer reads why", () => {
    const id = accepted();
    COMMANDS.correctDetails(st, imp, id, { payment: "open" });
    expect(code(() => COMMANDS.answerOrderChange(st, seller, id, false, " "))).toBe("no_reason");
    COMMANDS.answerOrderChange(st, seller, id, false, "We sell to new buyers only against advance payment");
    expect(file(id).payment).toBe("advance");
    expect(orderOf(file(id))?.change).toBeUndefined();
    expect(heard("gorizont", id)).toContain(`Ningbo Everbright Lighting declined the change to the order · ${id}`);
    expect(st.notices.find((n) => n.org === "gorizont" && /declined the change/.test(n.title.en))?.body.en).toMatch(/^We sell to new buyers only against advance payment\. The order stands as it accepted it\./);
  });

  it("withdrawn by the importer before the supplier answers: the order stands, and the supplier hears it", () => {
    const id = accepted();
    COMMANDS.correctDetails(st, imp, id, { payment: "open" });
    COMMANDS.withdrawOrderChange(st, imp, id);
    expect(orderOf(file(id))?.change).toBeUndefined();
    expect(file(id).payment).toBe("advance");
    expect(heard("ningbo", id)).toContain(`Gorizont Trade withdrew its change to the order · ${id}`);
    expect(code(() => COMMANDS.answerOrderChange(st, seller, id, true))).toBe("no_change");
  });

  it("one change at a time: another waits until the supplier answers the first, or it is withdrawn", () => {
    const id = accepted();
    COMMANDS.correctDetails(st, imp, id, { payment: "open" });
    expect(code(() => COMMANDS.correctDetails(st, imp, id, { terms: { rule: "CIF" } }))).toBe("change_pending");
    COMMANDS.withdrawOrderChange(st, imp, id);
    COMMANDS.correctDetails(st, imp, id, { terms: { rule: "CIF" } });
    expect(orderOf(file(id))?.change?.c).toEqual({ terms: { rule: "CIF" } });
  });

  it("the corrections that aren't the order's apply at once, beside a change put to the supplier", () => {
    const id = accepted();
    COMMANDS.correctDetails(st, imp, id, { payment: "open", origin: "VN" });
    expect(file(id).origin.country).toBe("VN");
    expect(file(id).payment).toBe("advance");
    expect(orderOf(file(id))?.change?.c).toEqual({ payment: "open" });
  });

  it("the goods changed: put to the supplier, and its tariff lines follow once it accepts", () => {
    const id = accepted();
    COMMANDS.correctDetails(st, imp, id, { codes: ["8414510000"] });
    expect(file(id).lines.map((l) => l.hs)).toEqual(["9405420039"]);
    expect(orderOf(file(id))?.change?.lines[0].en).toMatch(/^Goods: .+ → .+/);
    COMMANDS.answerOrderChange(st, seller, id, true);
    expect(file(id).lines.map((l) => l.hs)).toEqual(["8414510000"]);
  });

  it("once the supplier's invoice lists the goods, new codes classify the same goods again: no change to the order, applied at once", () => {
    const id = accepted({ payment: "open" });
    const inv = file(id).checklist.find((i) => i.type === "PROFORMA")!;
    FORM.submitDocument(st, seller, id, inv.key, { name: "pi.pdf", size: 1000, sha256: "a".repeat(64) }, "link", undefined, { number: "PI-1", currency: "USD", total: 1000 } as never);
    const it2 = file(id).checklist.find((i) => i.type === "INV")!;
    FORM.submitDocument(st, seller, id, it2.key, { name: "inv.pdf", size: 1000, sha256: "b".repeat(64) }, "link", undefined,
      { number: "INV-1", currency: "USD", incoterm: "CFR Saint Petersburg", total: 1000, lines: [{ hs: "9405420039", desc: { en: "LED panels", ar: "ألواح LED" }, qty: 100, unit: "PCE", unitPrice: 10, value: 1000, origin: "CN", packages: 10, grossKg: 110, netKg: 100 }] } as never);
    COMMANDS.correctDetails(st, imp, id, { codes: ["9405911000"] });
    expect(file(id).lines.map((l) => l.hs)).toEqual(["9405911000"]);
    expect(orderOf(file(id))?.change).toBeUndefined();
  });

  it("a payment change put to the supplier beside a reclassification: the reclassification applies at once", () => {
    const id = accepted({ payment: "open" });
    const pi = file(id).checklist.find((i) => i.type === "PROFORMA")!;
    FORM.submitDocument(st, seller, id, pi.key, { name: "pi.pdf", size: 1000, sha256: "a".repeat(64) }, "link", undefined, { number: "PI-1", currency: "USD", total: 1000 } as never);
    const inv = file(id).checklist.find((i) => i.type === "INV")!;
    FORM.submitDocument(st, seller, id, inv.key, { name: "inv.pdf", size: 1000, sha256: "b".repeat(64) }, "link", undefined,
      { number: "INV-1", currency: "USD", incoterm: "CFR Saint Petersburg", total: 1000, lines: [{ hs: "9405420039", desc: { en: "LED panels", ar: "ألواح LED" }, qty: 100, unit: "PCE", unitPrice: 10, value: 1000, origin: "CN", packages: 10, grossKg: 110, netKg: 100 }] } as never);
    COMMANDS.correctDetails(st, imp, id, { payment: "advance", codes: ["9405911000"] });
    expect(file(id).lines.map((l) => l.hs)).toEqual(["9405911000"]);
    expect(file(id).payment).toBe("open");
    expect(orderOf(file(id))?.change?.c).toEqual({ payment: "advance" });
  });

  it("before the supplier answers the order, a correction applies at once: it reads the order as it then stands", () => {
    const id = open();
    COMMANDS.correctDetails(st, imp, id, { payment: "open" });
    expect(file(id).payment).toBe("open");
    expect(orderOf(file(id))).toBeUndefined();
  });

  it("another supplier named takes the order with the change waiting: the new one reads the order as changed", () => {
    const id = accepted();
    COMMANDS.correctDetails(st, imp, id, { payment: "open" });
    COMMANDS.correctDetails(st, imp, id, { exporter: "mumbai" });
    expect(file(id).exporter).toBe("mumbai");
    expect(file(id).payment).toBe("open");
    expect(file(id).order?.change).toBeUndefined();
  });

  it("only the supplier answers a change, and only the importer's side withdraws one", () => {
    const id = accepted();
    COMMANDS.correctDetails(st, imp, id, { payment: "open" });
    expect(code(() => COMMANDS.answerOrderChange(st, imp, id, true))).toBe("not_supplier");
    expect(code(() => COMMANDS.withdrawOrderChange(st, seller, id))).toBe("not_importer");
  });
});

describe("a change said only where the value changed (docs/build/FACTS-PLAN.md step 4)", () => {
  it("a line added under the same heading says the codes, never the goods' name changed to itself", () => {
    const id = accepted();
    const goods = file(id).goods.en;
    COMMANDS.correctDetails(st, imp, id, { codes: ["9405420039", "9405410011"] });
    const lines = orderOf(file(id))?.change?.lines.map((l) => l.en) ?? [];
    expect(lines.some((l) => l === `Goods: ${goods} → ${goods}`)).toBe(false);
    expect(lines.join("\n")).toMatch(/9405420039 → 9405420039, 9405410011|Goods: /);
  });
});
