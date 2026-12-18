import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { sharedAt } from "@core/brief";
import { stage } from "@core/engine";
import { sheetRows } from "@core/filing";
import { planFor } from "@core/plan";
import { stepDetail, stepTitle } from "@core/process";
import { expectedField } from "@core/file-words";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import type { Bi } from "../../web/src/lib/i18n";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// The readiness sweep's findings fixed in the core and the screens' words (docs/build/FINDINGS.md 39, 41, 45, 46, 47,
// 50): by road the goods arrive at the border, with no delivery order; a file held by a body's ban reads as held; the
// broker is told of a document customs asked the importer for as the request it is; customs hears that the document it
// asked for is in; a cancelled file isn't reviewed; bulk has its weight on the declaration sheet.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" }, broker = { org: "tpartner", person: "p-orlov" };
const EN = { L: (b: Bi) => b.en, lang: "en" as const, tx: (en: string) => en };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const itemOf = (id: string, type: string) => file(id).checklist.find((i) => i.type === type && !i.part && !i.question)!;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const lamps = { hs: "9405420039", desc: { en: "LED lamps" }, unit: "PCE", origin: "CN" };
const open = (more: Record<string, unknown> = {}) => {
  const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
    codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "swb", ...more })) as string;
  COMMANDS.appointBroker(st, imp, "tpartner", true, id);
  COMMANDS.acceptShipment(st, broker, id);
  return id;
};
const send = (id: string, type: string, entered: Record<string, unknown>) => FORM.submitDocument(st, seller, id, itemOf(id, type).key, pdf(`${type}-${id}`), "link", undefined, entered);
// (the packing list first: an invoice giving each line's packages and weights stands for one still to send, графы 31,
// 35 и 38 ДТ, Решение КТС № 257)
// (the invoice first, without the shipping marks: the packing list is then asked, графы 31, 35 и 38 ДТ, Решение КТС
// № 257)
const invoice = (id: string) => {
  send(id, "INV", { number: `INV-${id}`, currency: "USD", incoterm: "CIF Saint Petersburg", total: 1000, lines: [{ ...lamps, qty: 100, unitPrice: 10, value: 1000, netKg: 90, grossKg: 100, packages: 10 }] });
  send(id, "PL", { number: `PL-${id}`, packages: 10, grossKg: 100, lines: [{ ...lamps, qty: 100, unitPrice: 0, value: 0, netKg: 90, grossKg: 100, packages: 10 }] });
};
const planOf = (org: string, id: string) => {
  const v = viewFor(st, org), p = Object.values(v.people).find((x) => x.org === org)!;
  const me = { ws: v.orgs[org].kind === "broker" ? "broker" : "trade", org: v.orgs[org], person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
  return planFor(v.shipments.find((s) => s.id === id)!, me, Date.parse(AT), EN);
};
const officer = () => { const p = Object.values(st.people).find((x) => x.org === "fts")!; return { org: "fts", person: p.id }; };

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("the readiness sweep's fixes", () => {
  it("by road the goods arrive at the border: no delivery order, no shipping agent (39)", () => {
    const s = file(open({ mode: "land", post: "pogranichny", incoterm: "CIP Pogranichny", billKind: undefined }));
    expect(stepTitle(s, "arrival").en).toBe("Arrival at the border");
    expect(stepDetail(s, "arrival").en).not.toMatch(/delivery order|shipping agent/);
    // (to a post inland the truck comes on under customs transit from the crossing; under one multimodal bill too)
    const inland = { mode: "land", payment: "open", post: "lvovsky" } as const;
    expect(stepTitle(inland as never, "arrival").en).toBe("Arrival at the customs post");
    expect(stepDetail(inland as never, "arrival").en).toMatch(/^The truck enters at the road crossing and comes on under customs transit/);
    expect(stepDetail({ ...inland, multimodal: true } as never, "shipping").en).toMatch(/one multimodal bill of lading.*move under customs transit, on the transit declaration, to the customs post of destination/);
    expect(stepDetail({ mode: "land", payment: "open", multimodal: true } as never, "shipping").en).toMatch(/declared at the road crossing they enter by\.$/);
    // (and the carrier's expected day: at the customs post inland, at the border to a crossing, else its arrival)
    expect([expectedField(inland as never), expectedField({ mode: "land", post: "pogranichny" } as never), expectedField({ mode: "sea" } as never)].map((x) => x.en))
      .toEqual(["Expected at the customs post (carrier's schedule)", "Expected at the border (carrier's schedule)", "Expected to arrive (carrier's schedule)"]);
    expect(s.checklist.some((i) => i.type === "DO")).toBe(false);
    // the carrier's preliminary information, by the number customs registered it under: never the declaration's own
    // number in its place, a document the declarant files (QA DCT-06)
    const pre = () => sheetRows(st, s, st.orgs.tpartner, EN).find((r) => r.k === "Pre-clearance reference")!;
    expect(pre().v).toBe("—");
    FORM.addDocument(st, broker, s.id, "PRE", pdf("pre"), { number: "10716050/011026/П000123" });
    expect(pre()).toMatchObject({ v: "10716050/011026/П000123", id: true });
  });

  it("a file a body's ban holds, and nothing else, reads as held, not as problems to fix (41)", () => {
    const s = file(open());
    s.checks = [{ key: "measures", label: { en: "" }, state: "fail", docs: [], detail: { en: "" } }];
    expect(stage(s)).toBe("held");
    s.checks.push({ key: "math", label: { en: "" }, state: "fail", docs: [], detail: { en: "" } });
    expect(stage(s)).toBe("problems");
  });

  it("the broker is told of a document customs asked the importer for as that request, and customs that it is in (45, 46)", () => {
    const id = open(); invoice(id);
    COMMANDS.releaseDocuments(st, imp, id, ["fts"], file(id).checklist.filter((i) => i.doc).map((i) => i.doc!));
    COMMANDS.askDocuments(st, officer(), id, [{ type: "PO", text: { en: "The purchase order the price was agreed on" } }]);
    const p = planOf("tpartner", id)!;
    expect(p.title).toMatch(/ asks Gorizont Trade for the /);
    expect(p).toMatchObject({ tone: "wait", primary: { label: "Answer in words" } });
    const item = file(id).checklist.find((i) => i.type === "PO" && i.question)!;
    FORM.submitDocument(st, imp, id, item.key, pdf("po"), "member", undefined, { number: "PO-1", date: AT });
    expect(st.notices.find((n) => n.org === "fts")?.title.en).toBe("The document you asked for is in");
  });

  it("a file the importer cancelled is not reviewed by customs, and leaves its desk (47; the owner, 31 October)", () => {
    const id = open(); invoice(id);
    COMMANDS.releaseDocuments(st, imp, id, ["fts"], file(id).checklist.filter((i) => i.doc).map((i) => i.doc!));
    expect(sharedAt(st, file(id).post).map((s) => s.id)).toContain(id);
    COMMANDS.cancelShipment(st, imp, id, "The order fell through");
    expect(() => COMMANDS.markReviewed(st, officer(), id)).toThrow(expect.objectContaining({ code: "cancelled" }));
    expect(sharedAt(st, file(id).post).map((s) => s.id)).not.toContain(id);
    // customs is told, and the notice opens its desk, not the file
    expect(st.notices.find((n) => n.org === "fts" && n.title.en === `Cancelled · ${id}`)?.href).toBe("/customs/");
  });

  it("bulk, with no packing list, has its weight on the declaration sheet from the weight certificate (50)", () => {
    const id = open({ bulk: true, billKind: "paper", incoterm: "CFR Saint Petersburg" });
    send(id, "WEIGHT", { number: "WC-1", date: AT, grossKg: 25000, netKg: 24800 });
    const row = sheetRows(st, file(id), st.orgs.tpartner, EN).find((r) => r.k === "Packages · gross · net")!;
    expect(row.v).toBe("In bulk · 25,000 kg · 24,800 kg");
  });

  it("bulk: a weight certificate that states the net only (a draft survey) gives the sheet its net (D246)", () => {
    const id = open({ bulk: true, billKind: "paper", incoterm: "CFR Saint Petersburg" });
    send(id, "WEIGHT", { number: "WC-2", date: AT, netKg: 5_000_000 });
    const row = sheetRows(st, file(id), st.orgs.tpartner, EN).find((r) => r.k === "Packages · gross · net")!;
    // (goods in bulk carry no packaging: their gross is their net, the same reading for the header and the items,
    // filing.ts packedLines; 13 November)
    expect(row.v).toBe("In bulk · 5,000,000 kg · 5,000,000 kg");
  });
});
