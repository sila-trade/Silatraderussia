import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { consignmentOf, consignments, declItems, sheetRows } from "@core/filing";
import { isDeclared } from "@core/engine";
import { releasePlan } from "@core/view";
import { customsValue } from "@core/value";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { setRates } from "@core/tariff";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// One declaration per consignment (QA CF-07): goods from one consignor to one consignee under one contract are one
// consignment, declared in one ДТ (Решение КТС № 257, Инструкция, п. 2). A file whose transport document carries two
// suppliers' goods is declared in a ДТ for each: its exporter, its goods, its share of the carriage; the broker signs and
// records each on its own (filing.ts consignments).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const actor = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left && st.people[p.id])!.id });
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const row = (id: string, t: string, part = 1) => file(id).checklist.find((i) => i.type === t && (i.part ?? 1) === part && !i.question)!;
const send = (id: string, t: string, fields: Record<string, unknown>, part = 1) =>
  FORM.submitDocument(st, actor(row(id, t, part).owner), id, row(id, t, part).key, pdf(`${t}${part}-${id}`), "link", undefined, fields as never);
const lamp = (value: number, grossKg: number) => ({ desc: { en: "LED panel lights" }, hs: "9405420039", qty: 100, unit: "pce", unitPrice: value / 100, value, netKg: grossKg - 50, grossKg, packages: 50, origin: "CN" });
const W = { L: (x: { en: string }) => x.en, tx: (en: string) => en, lang: "en" } as never;

/** Two suppliers' goods under one sea waybill, each on its own invoice and packing list, FOB: the freight on the importer. */
const twoSuppliers = () => {
  const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB Ningbo",
    codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "swb", etd: "2026-09-15", eta: "2026-09-30" }) as never) as string;
  if (file(id).awaitingBroker) COMMANDS.acceptShipment(st, actor("tpartner"), id);
  COMMANDS.addInvoice(st, imp, id, { name: "Foshan Gaoming Tiles", email: "export@gaoming.example", country: "CN" });
  send(id, "INV", { number: "CZ-1", date: "2026-09-20", currency: "USD", incoterm: "FOB Ningbo", packages: 50, grossKg: 600, lines: [lamp(20000, 600)] });
  send(id, "INV", { number: "FS-1", date: "2026-09-20", currency: "USD", incoterm: "FOB Ningbo", packages: 50, grossKg: 200, lines: [lamp(10000, 200)] }, 2);
  return id;
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); setRates({ USD: 80 }, { date: "2026-10-01", source: "Bank of Russia" }); });

describe("a file with two suppliers under one transport document", () => {
  it("is declared in a ДТ for each: its own exporter and goods, its share of the freight by gross weight", () => {
    const id = twoSuppliers(), s = file(id), second = s.suppliers![0];
    send(id, "FREIGHT", { number: "FR-1", date: "2026-09-28", currency: "USD", total: 1000 });
    const cs = consignments(st, s);
    expect(cs.map((c) => c.exporter)).toEqual(["ningbo", second]);
    const exporter = (c: typeof s) => sheetRows(st, c, st.orgs.tpartner, W).find((r) => r.k === "Exporter")!.v;
    expect(exporter(cs[0])).toMatch(/^Ningbo [^;]+$/);
    expect(exporter(cs[1])).toMatch(/^Foshan Gaoming Tiles [^;]+$/);
    // each ДТ its own goods, the file's goods between them
    expect(cs.map((c) => declItems(st, c).map((x) => x.value))).toEqual([[20000], [10000]]);
    // the freight shared by gross weight, 600 kg and 200 kg: the value the same as the file's, in two
    expect(cs.map((c) => customsValue(st, c).freight.amount)).toEqual([750, 250]);
    expect(cs.reduce((a, c) => a + customsValue(st, c).rub, 0)).toBeCloseTo(customsValue(st, s).rub, 2);
    // (a file of one supplier is its own one consignment)
    expect(consignments(st, { ...s, suppliers: undefined })).toHaveLength(1);
  });
});

describe("the broker's signing and filing", () => {
  it("signs and records each consignment's ДТ on its own; the file is declared once every one is", () => {
    const id = twoSuppliers(), second = file(id).suppliers![0], broker = actor("tpartner");
    send(id, "PL", { number: "CZ-PL-1", date: "2026-09-20", packages: 50, grossKg: 600, netKg: 550, lines: [lamp(0, 600)] });
    send(id, "PL", { number: "FS-PL-1", date: "2026-09-20", packages: 50, grossKg: 200, netKg: 150, lines: [lamp(0, 200)] }, 2);
    send(id, "BL", { number: "COSU6345678901", date: "2026-09-15", vessel: "COSCO TAURUS", voyage: "045W", pol: "Ningbo", polCode: "CNNGB", container: "CSNU1234567", packages: 100, grossKg: 800, eta: "2026-09-30" });
    send(id, "FREIGHT", { number: "FR-1", date: "2026-09-28", currency: "USD", total: 1000 });
    send(id, "CONTRACT", { number: "GT-26-17", date: "2026-08-01" });
    send(id, "COC", { number: "ЕАЭС RU С-CN.АБ12.В.00001/26", date: "2026-08-01", validUntil: "2028-08-01" });
    send(id, "DOCONF", { number: "ЕАЭС N RU Д-CN.РА01.В.00002/26", date: "2026-08-01", validUntil: "2028-08-01" });
    send(id, "DO", { number: "DO-1", date: "2026-10-01" });
    // (the importer releases the documents to its broker)
    const plan = releasePlan(st, file(id))!;
    COMMANDS.releaseDocuments(st, imp, id, plan.to, plan.docs, plan.plan);
    const stage = (o: string) => consignmentOf(st, file(id), o)!.declaration.state;
    COMMANDS.prepareDeclaration(st, broker, id, "ningbo");
    COMMANDS.approveDeclaration(st, broker, id, "ningbo");
    expect([stage("ningbo"), stage(second)]).toEqual(["approved", "not_ready"]);
    // (the file waits for the other: not declared while one ДТ isn't signed)
    expect(isDeclared(file(id))).toBe(false);
    COMMANDS.prepareDeclaration(st, broker, id, second);
    COMMANDS.approveDeclaration(st, broker, id, second);
    expect(isDeclared(file(id))).toBe(true);
    // each filed under its own number; the file filed once both are
    const no = (n: string) => `10228020/011026/${n}`;
    COMMANDS.recordFiled(st, broker, id, no("0000001"), undefined, second);
    expect([stage("ningbo"), stage(second), file(id).declaration.state]).toEqual(["approved", "filed", "approved"]);
    COMMANDS.recordFiled(st, broker, id, no("0000002"), undefined, "ningbo");
    expect([consignmentOf(st, file(id), "ningbo")!.declaration.tempNo, consignmentOf(st, file(id), second)!.declaration.tempNo]).toEqual([no("0000002"), no("0000001")]);
    expect(file(id).declaration.state).toBe("filed");
    expect(() => COMMANDS.approveDeclaration(st, broker, id, "jebel")).toThrow(expect.objectContaining({ code: "not_a_consignment" }));
  });

  it("a file filed as one ДТ before stays filed: each consignment reads the file's own", () => {
    const id = twoSuppliers(), second = file(id).suppliers![0];
    file(id).declaration = { state: "filed", preparedBy: "p-belov", approvedBy: "p-belov", approvedAt: AT, tempNo: "10228020/011026/0000009", filedAt: AT };
    expect(consignments(st, file(id)).map((c) => [c.exporter, c.declaration.state, c.declaration.tempNo])).toEqual([["ningbo", "filed", "10228020/011026/0000009"], [second, "filed", "10228020/011026/0000009"]]);
    expect(isDeclared(file(id))).toBe(true);
  });
});
