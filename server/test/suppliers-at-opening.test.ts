import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { goodsSeenBy, viewFor } from "@core/view";
import { codesAt } from "@core/engine";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// Several suppliers at opening, each with its goods from ТН ВЭД ЕАЭС; one added later picks its goods the same way
// (the owner, 6 November: "when you add a new supplier you select the goods hs code etc in a similar way"). The
// importer's codes stand for each supplier's goods until its invoice states them, and a supplier's own code that agrees
// on its first six digits keeps the importer's twelve.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, ningbo = { org: "ningbo", person: "p-chen" }, jebel = { org: "jebel", person: "p-rashid" };
const LAMPS = "9405420039", TRIKES = "9503001001", RICE = "1006302100";
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string, part?: number) => file(id).checklist.find((i) => i.type === t && (i.part ?? 1) === (part ?? 1) && !i.question)!;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const code = (f: () => unknown) => { try { f(); return "none"; } catch (e) { return (e as { code?: string }).code; } };
const base: NewShipment = { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB Ningbo",
  codes: [LAMPS], share: true, broker: "tpartner", payment: "open", billKind: "paper", etd: "2026-10-10", eta: "2026-10-30" } as NewShipment;
const line = (hs: string, desc: string) => ({ desc: { en: desc }, hs, qty: 10, unit: "pcs", unitPrice: 10, value: 100, netKg: 5, grossKg: 6, packages: 1, origin: "CN" });

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("several suppliers at opening", () => {
  it("opens with each supplier's goods, each asked for its own invoice at once", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...base, others: [{ exporter: "jebel", codes: [TRIKES], origin: "CN" }] })) as string;
    const s = file(id);
    expect(s.suppliers).toEqual(["jebel"]);
    expect(item(id, "INV", 2).owner).toBe("jebel");
    expect(st.requests.some((r) => r.shipment === id && r.to === "jebel" && r.keys.includes(item(id, "INV", 2).key))).toBe(true);
    // the goods: the first supplier's lines, then the other's under its invoice's number
    expect(s.lines.map((l) => [l.hs, l.part])).toEqual([[LAMPS, undefined], [TRIKES, 2]]);
    expect(s.lines.every((l) => l.estimate)).toBe(true);
    // each supplier sees its own goods
    expect(viewFor(st, "jebel").shipments.find((x) => x.id === id)!.lines.map((l) => l.hs)).toEqual([TRIKES]);
    // its own invoice is "the commercial invoice", on the importer's side too: who sends each tells the two apart (it
    // was numbered there, D251; a coined name, manual run M8 F76, D539)
    const inv = (org: string) => viewFor(st, org).shipments.find((x) => x.id === id)!.checklist.find((i) => i.type === "INV" && i.part === 2)!.label;
    expect(inv("jebel")).toEqual({ en: "Commercial invoice" });
    expect(inv("gorizont")).toEqual(inv("jebel"));
    // its e-mails name its own goods, as its screen does; the importer's the file's
    expect(goodsSeenBy(st, s, "jebel")).toEqual(viewFor(st, "jebel").shipments.find((x) => x.id === id)!.goods);
    expect(goodsSeenBy(st, s, "jebel").en).not.toBe(s.goods.en);
    expect(goodsSeenBy(st, s, "gorizont")).toBe(s.goods);
  });

  it("keeps each supplier's goods in place until its invoice states them, and the importer's code where six digits agree", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...base, others: [{ exporter: "jebel", codes: [TRIKES], origin: "CN" }] })) as string;
    if (item(id, "PROFORMA")) FORM.submitDocument(st, ningbo, id, item(id, "PROFORMA").key, pdf("pi"), "link", undefined, { number: "PI-1", currency: "USD", total: 100 });
    // the second supplier's invoice first, its own code agreeing on six digits: the first's goods stay as the importer gave them
    FORM.submitDocument(st, jebel, id, item(id, "INV", 2).key, pdf("inv2"), "link", undefined, { number: "JA-1", currency: "USD", total: 100, lines: [line("95030010", "Tricycles")] });
    expect(file(id).lines.map((l) => [l.hs, !!l.estimate])).toEqual([[LAMPS, true], [TRIKES, false]]);
    FORM.submitDocument(st, ningbo, id, item(id, "INV").key, pdf("inv1"), "link", undefined, { number: "NE-1", currency: "USD", total: 100, lines: [line("94054200", "LED lamps")] });
    expect(file(id).lines.map((l) => [l.hs, !!l.estimate])).toEqual([[LAMPS, false], [TRIKES, false]]);
    // in the second supplier's own view, its packing list's form takes its goods' codes, and the lines the file opened
    // with are its own: never the first supplier's (D252, R19 on Test)
    const v = viewFor(st, "jebel"), vs = v.shipments.find((x) => x.id === id)!;
    expect(codesAt(v, vs, "PL", 2)).toEqual([TRIKES]);
    expect(codesAt(v, vs, "INV", 2)).toEqual([TRIKES]);
    expect((vs.opened ?? []).map((l) => l.hs)).not.toContain(LAMPS);
  });

  it("only where the deal allows several suppliers, each named once", () => {
    expect(code(() => COMMANDS.createShipment(st, imp, withProducts({ ...base, payment: "lc", others: [{ exporter: "jebel", codes: [TRIKES], origin: "CN" }] })))).toBe("not_now");
    expect(code(() => COMMANDS.createShipment(st, imp, withProducts({ ...base, others: [{ exporter: "ningbo", codes: [TRIKES] }] })))).toBe("not_a_supplier");
    expect(code(() => COMMANDS.createShipment(st, imp, withProducts({ ...base, others: [{ exporter: "jebel", codes: [TRIKES], origin: "CN" }, { exporter: "jebel", codes: [LAMPS], origin: "CN" }] })))).toBe("not_a_supplier");
  });
});

describe("a supplier added later", () => {
  it("is added with its goods from the tariff, the same way", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts(base)) as string;
    COMMANDS.addInvoice(st, imp, id, "jebel", [TRIKES], "CN");
    expect(item(id, "INV", 2).owner).toBe("jebel");
    expect(file(id).lines.map((l) => [l.hs, l.part])).toEqual([[LAMPS, undefined], [TRIKES, 2]]);
    expect(viewFor(st, "jebel").shipments.find((x) => x.id === id)!.lines.map((l) => l.hs)).toEqual([TRIKES]);
    // one invoice per supplier (the owner, 24 December 2026, c64): neither the file's own supplier nor one on it gets another
    expect(code(() => COMMANDS.addInvoice(st, imp, id, "jebel", [TRIKES], "CN"))).toBe("one_per_supplier");
    expect(code(() => COMMANDS.addInvoice(st, imp, id, file(id).exporter!, [TRIKES], "CN"))).toBe("one_per_supplier");
  });
});

describe("each supplier's own part (owner's question, 6 November: are the fixes solid)", () => {
  const req = (id: string, org: string) => st.requests.find((r) => r.shipment === id && r.to === org && r.state === "open")?.keys ?? [];
  it("a certificate only one supplier's goods call for is asked of that supplier, never of the first", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...base, others: [{ exporter: "jebel", codes: [RICE], origin: "TH" }] })) as string;
    for (const t of ["PHYTO"]) {
      expect(item(id, t).owner).toBe("jebel");
      expect(req(id, "jebel")).toContain(item(id, t).key);
      expect(req(id, "ningbo")).not.toContain(item(id, t).key);
    }
  });

  it("goods of both calling for it: each supplier sends its own, read together as the certificates of origin are", () => {
    const both = COMMANDS.createShipment(st, imp, withProducts({ ...base, codes: [RICE], others: [{ exporter: "jebel", codes: [RICE], origin: "TH" }] })) as string;
    expect(item(both, "PHYTO").owner).toBe("ningbo");
    expect(item(both, "PHYTO", 2)).toMatchObject({ owner: "jebel", part: 2, label: { en: item(both, "PHYTO").label.en } });
    expect(req(both, "jebel")).toContain(item(both, "PHYTO", 2).key);
    expect(req(both, "ningbo")).not.toContain(item(both, "PHYTO", 2).key);
    // (and a supplier added later whose goods call for one the first's do too)
    const later = COMMANDS.createShipment(st, imp, withProducts({ ...base, codes: [RICE] })) as string;
    COMMANDS.addInvoice(st, imp, later, "jebel", [RICE], "TH");
    expect(item(later, "PHYTO", 2)?.owner).toBe("jebel");
    expect(req(later, "jebel")).toContain(item(later, "PHYTO", 2).key);
  });

  it("a supplier added later is asked for what only its goods call for, and the first is never told of it", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts(base)) as string;
    const before = st.notices.length;
    COMMANDS.addInvoice(st, imp, id, "jebel", [RICE], "TH");
    expect(item(id, "PHYTO").owner).toBe("jebel");
    expect(req(id, "jebel")).toContain(item(id, "PHYTO").key);
    expect(st.notices.slice(before).some((n) => n.org === "ningbo")).toBe(false);
  });

  it("the origin of a supplier in a country using the EAEU's tariff preferences is stated, never assumed: it would be a claim to them", () => {
    st.orgs.jebel = { ...st.orgs.jebel, country: "EG" };
    expect(code(() => COMMANDS.createShipment(st, imp, withProducts({ ...base, others: [{ exporter: "jebel", codes: [TRIKES] }] })))).toBe("origin_needed");
    const id = COMMANDS.createShipment(st, imp, withProducts(base)) as string;
    expect(code(() => COMMANDS.addInvoice(st, imp, id, "jebel", [TRIKES]))).toBe("origin_needed");
    // a supplier from elsewhere: its own country, as the first supplier's
    COMMANDS.addInvoice(st, imp, id, "mumbai", [TRIKES]);
    expect(file(id).lines.find((l) => l.part === 2)?.origin).toBe("IN");
  });

  it("each supplier sees only its own goods, the first too", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...base, others: [{ exporter: "jebel", codes: [TRIKES], origin: "CN" }] })) as string;
    expect(viewFor(st, "ningbo").shipments.find((x) => x.id === id)!.lines.map((l) => l.hs)).toEqual([LAMPS]);
    expect(viewFor(st, "gorizont").shipments.find((x) => x.id === id)!.lines.map((l) => l.hs)).toEqual([LAMPS, TRIKES]);
    // the company the first supplier handed its documents to: neither the other's goods, lines nor prices (manual pass 09.12 E-01)
    if (item(id, "PROFORMA")) FORM.submitDocument(st, ningbo, id, item(id, "PROFORMA").key, pdf("pi"), "link", undefined, { number: "PI-1", currency: "USD", total: 100 });
    FORM.submitDocument(st, jebel, id, item(id, "INV", 2).key, pdf("inv2"), "link", undefined, { number: "JA-1", currency: "USD", total: 4321.5, lines: [{ ...line("95030010", "Tricycles"), unitPrice: 432.15, value: 4321.5 }] });
    COMMANDS.handOver(st, ningbo, id, { name: "Ningbo Harbour Forwarding Co.", email: "ops@nb-harbour.example", country: "CN" });
    const fwd = file(id).handedTo![0].to, v = viewFor(st, fwd), vf = v.shipments.find((x) => x.id === id)!;
    expect(vf.lines.map((l) => l.hs)).toEqual([LAMPS]);
    expect(JSON.stringify([vf, vf.docs.map((d) => v.docs[d]), v.requests.filter((r) => r.shipment === id)])).not.toMatch(/9503|ricycle|4321|432\.15|JA-1/);
  });

  it("a file opened with its own lines keeps the further suppliers' goods too", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...base, codes: undefined, lines: [line(LAMPS, "LED lamps")], others: [{ exporter: "jebel", codes: [TRIKES], origin: "CN" }] }) as NewShipment) as string;
    expect(file(id).lines.map((l) => [l.hs, l.part])).toEqual([[LAMPS, undefined], [TRIKES, 2]]);
  });
});

describe("the shipping guarantee still out keeps the file on the desks (the owner, 6 November)", () => {
  it("the importer's until the bank records it cancelled, the agent's until the original is in, released or not", async () => {
    const { guaranteeKeeps } = await import("@core/policy");
    const id = COMMANDS.createShipment(st, imp, withProducts(base)) as string;
    const s = file(id);
    s.agent = "gma";
    s.declaration = { ...s.declaration, state: "filed", release: { on: AT, at: AT, by: "p-sokolova", org: "gorizont" } };
    expect(guaranteeKeeps(st, s, "gorizont")).toBe(false);
    s.guarantee = { bank: "severny", ref: "SG-1", on: AT, at: AT, by: "p-sokolova" };
    expect([guaranteeKeeps(st, s, "gorizont"), guaranteeKeeps(st, s, "gma")]).toEqual([true, true]);
    s.guarantee.back = { at: AT, by: "p-gma" };
    expect([guaranteeKeeps(st, s, "gorizont"), guaranteeKeeps(st, s, "gma")]).toEqual([true, false]);
    // returned to a bank working outside Sila: its cancellation is its own system's, the file is done for the importer
    s.guarantee.returned = { at: AT, by: "p-sokolova" };
    expect(guaranteeKeeps(st, s, "gorizont")).toBe(false);
    // a bank on Sila: the importer keeps it until the bank records it cancelled
    st.orgs.severny.member = true;
    expect(guaranteeKeeps(st, s, "gorizont")).toBe(true);
    s.guarantee.cancelled = { at: AT, by: "p-romanova" };
    expect(guaranteeKeeps(st, s, "gorizont")).toBe(false);
  });
});
