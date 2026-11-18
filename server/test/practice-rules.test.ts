import { exemptWords } from "@core/checklist-words";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { exemptible, plainError, recheck, runChecks } from "@core/engine";
import { planFor } from "@core/plan";
import { viewFor } from "@core/view";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
import type { Doc, DocType, Line, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The owner's practice questions of 20 Oct, decided from the law and the trade's practice:
// - MOH Resolution 340/2025 releases medical, health and cosmetic products on the invoice naming the maker, each batch
//   and its dates, the finished product's certificate of analysis and the agent's undertaking (Art. 3);
// - a certificate of analysis reports on a batch: each batch shipped has one naming it;
// - paid in advance, the importer's transfer is checked against the proforma (amount, currency, account), a flag only;
// - PAAF may lift the plant import permit and phytosanitary certificate for goods it judges low-risk (GCC Agricultural
//   Quarantine Law Art. 15(3)): the importer records its decision with the reference.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gulf", person: "p-fatima" }, supplier = { org: "ningbo", person: "p-chen" };
let st: State, n = 0;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const open = (x: Record<string, unknown>) => COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "FOB", payment: "open", billKind: "paper", share: false, ...x }) as string;
// a document on the file as its sender stated it: the checks read what the file holds
const put = (id: string, type: DocType, fields: Partial<Doc>) => {
  const s = file(id), d = { id: `D-${type}-${++n}`, type, shipment: id, number: `${type}-${n}`, issuer: "ningbo", submittedBy: "ningbo", person: "p-chen", at: AT, date: AT, version: 1, fingerprint: "x", source: "link", ...fields } as Doc;
  st.docs[d.id] = d;
  const it = s.checklist.find((i) => i.type === type);
  if (it) { it.doc = d.id; it.state = "checked"; } else s.docs.push(d.id);
  return d;
};
const check = (id: string, key: string) => runChecks(st, file(id)).find((c) => c.key === key);
const line = (hs: string, batch?: string): Line => ({ desc: { en: "Lipstick", ar: "أحمر شفاه" }, hs, qty: 100, unit: "PCE", unitPrice: 5, value: 500, netKg: 10, grossKg: 12, packages: 2, origin: "FR", ...(batch ? { batch } : {}) });
const LIPSTICK = "330410000000", TOMATOES = "070200000000", SHEEP = "010410100001";

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("MOH Resolution 340/2025: a cosmetic is released on the documents of Art. 3", () => {
  it("asks the batches' certificate of analysis of the supplier and the release letter of the importer", () => {
    const s = file(open({ codes: [LIPSTICK], country: "FR" }));
    const coa = s.checklist.find((i) => i.rule === "G-COA"), letter = s.checklist.find((i) => i.rule === "G-RELREQ");
    expect(coa?.owner).toBe("ningbo");
    expect(letter).toMatchObject({ type: "RELREQ", owner: "gulf", due: "before_declaration" });
  });

  it("each batch on the packing list has a certificate of analysis naming it", () => {
    const id = open({ codes: [LIPSTICK], country: "FR" });
    // (the invoice first, giving no packages or weights: the packing list is then asked, Customs Instruction 43/2024)
    FORM.submitDocument(st, { org: "ningbo", person: "p-chen" }, id, file(id).checklist.find((i) => i.type === "INV")!.key, { name: "inv.pdf", size: 1000 }, "link", undefined, { number: "INV-1" });
    put(id, "PL", { lines: [line(LIPSTICK, "L-24"), line(LIPSTICK, "L-25")] });
    const coa = put(id, "COA", { covers: { batches: ["L-24"] } });
    expect(check(id, "analysis-batches")).toMatchObject({ state: "fail" });
    expect(check(id, "analysis-batches")!.detail.en).toMatch(/^Batch L-25 on the packing list has no certificate of analysis$/);
    coa.covers = { batches: ["L-24", "L-25"] };
    expect(check(id, "analysis-batches")).toMatchObject({ state: "pass" });
    // one naming a batch not shipped is no certificate for these goods
    coa.covers = { batches: ["L-24", "L-25", "L-99"] };
    expect(check(id, "analysis-batches")!.detail.en).toMatch(/names batch L-99, not on the packing list/);
    // a plain error: back to its sender for the batches' own, and the declaration waits for them
    recheck(st, file(id));
    expect(file(id).checklist.find((i) => i.type === "COA")).toMatchObject({ state: "needs_correction" });
    expect(plainError(check(id, "analysis-batches")!)).toBe(true);
    // the corrected certificate stands in its place, the first staying on the record
    file(id).docs.push(coa.id);
    put(id, "COA", { covers: { batches: ["L-24", "L-25"] }, supersedes: coa.id, version: 2 });
    expect(check(id, "analysis-batches")).toMatchObject({ state: "pass" });
  });

  it("with no packing list, the batches the invoice gives are the ones the certificate of analysis is matched to (D176)", () => {
    const id = open({ codes: [LIPSTICK], country: "FR" });
    // (a detailed invoice, giving each line's packages, weights and batch, stands for the packing list: none is asked)
    put(id, "INV", { currency: "USD", total: 1000, lines: [line(LIPSTICK, "L-24"), line(LIPSTICK, "L-25")] });
    expect(file(id).checklist.some((i) => i.type === "PL" && i.doc)).toBe(false);
    const coa = put(id, "COA", { covers: { batches: ["L-24", "L-99"] } });
    expect(check(id, "analysis-batches")).toMatchObject({ state: "fail" });
    expect(check(id, "analysis-batches")!.detail.en).toBe("Batch L-25 on the invoice has no certificate of analysis; the certificate of analysis names batch L-99, not on the invoice");
    expect(check(id, "analysis-batches")!.detail.ar).toBe("لا تذكر أي شهادة تحليل التشغيلة L-25 الواردة في الفاتورة؛ تذكر شهادة التحليل التشغيلة L-99، وليست في الفاتورة");
    coa.covers = { batches: ["L-24", "L-25"] };
    expect(check(id, "analysis-batches")).toMatchObject({ state: "pass" });
  });

  it("the invoice names the maker: a flag until it does", () => {
    const id = open({ codes: [LIPSTICK], country: "FR" });
    const inv = put(id, "INV", { currency: "USD", total: 500, lines: [line(LIPSTICK)] });
    expect(check(id, "invoice-maker")).toMatchObject({ state: "warn" });
    inv.producerName = "Laboratoires Rive Gauche SAS";
    // and each product's batch and manufacturing and expiry dates (Resolution 340/2025 Art. 3(1))
    expect(check(id, "invoice-maker")!.detail.en).toMatch(/gives the batch and the manufacturing and expiry dates of line 1$/);
    Object.assign(inv.lines![0], { batch: "LR-2610", produced: "2026-08-01", expires: "2029-07-31" });
    expect(check(id, "invoice-maker")).toMatchObject({ state: "pass" });
    // goods the Ministry doesn't release are asked no maker
    const other = open({ codes: ["940330100000"] });
    put(other, "INV", { currency: "USD", total: 500 });
    expect(check(other, "invoice-maker")).toBeUndefined();
  });
});

describe("paid in advance: the importer's transfer against the proforma", () => {
  it("flags a transfer to another account than the proforma's, or in another currency; never holds, and says nothing of the amount", () => {
    const id = open({ codes: ["940330100000"], payment: "advance" });
    put(id, "PROFORMA", { currency: "USD", total: 10000, payAccount: "DE89 3704 0044 0532 0130 00" });
    // part of the price, which is the sale's own terms: Sila holds no figure and judges none (the owner, 1 November)
    const tf = put(id, "SETTLE", { currency: "USD", total: 3000, payAccount: "DE89370400440532013000" });
    expect(check(id, "transfer")).toMatchObject({ state: "pass" });
    expect(check(id, "transfer")!.detail.en).not.toMatch(/10,000|short/);
    // paid into another account than the proforma's: the mark of a diverted payment
    tf.payAccount = "GB33BUKB20201555555555";
    expect(check(id, "transfer")!.detail.en).toMatch(/went to account GB33BUKB20201555555555, not the proforma's/);
    expect(check(id, "transfer")!.state).toBe("warn");
    // in another currency than the proforma asks
    tf.payAccount = "DE89370400440532013000"; tf.currency = "EUR";
    expect(check(id, "transfer")!.detail.en).toBe("The transfer is in EUR, but the proforma asks USD");
    expect(check(id, "transfer")!.state).toBe("warn");
  });

  it("the importer reads it on its own lead too, while its broker hasn't accepted yet: its money may have gone where a forged e-mail sent it (B4 by hand on Test, 8 November)", () => {
    const id = open({ codes: ["940330100000"], payment: "advance", broker: "mirqab" });
    put(id, "PROFORMA", { currency: "USD", total: 12610, payAccount: "50200071234561" });
    put(id, "SETTLE", { currency: "USD", total: 12610, payAccount: "91802004567812" });
    file(id).checks = runChecks(st, file(id));
    const v = viewFor(st, "gulf"), s = v.shipments.find((x) => x.id === id)!, p = Object.values(v.people).find((x) => x.org === "gulf")!;
    const plan = planFor(s, { ws: "trade", org: v.orgs.gulf, person: p, actor: imp, admin: true, licensed: false, st: v } as never, Date.now(), { L: (x: { en: string }) => x.en, lang: "en", tx: (en: string) => en } as never);
    const said = [plan.title, plan.body].map(String).join(" | ");
    expect(said).toMatch(/Waiting for .+ to confirm your payment arrived/);
    expect(said).toMatch(/It went to account 91802004567812, not the proforma's 50200071234561\. .+ has your bank's transfer confirmation/);
  });
});

describe("PAAF may lift the plant import permit for goods it judges low-risk (Art. 15(3))", () => {
  it("the importer records PAAF's decision with its reference; the permit is no longer asked, even when the goods are corrected", () => {
    const id = open({ codes: [TOMATOES], country: "JO" });
    const permit = file(id).checklist.find((i) => i.rule === "G-PAAF")!;
    expect(exemptible(st, file(id), permit)?.id).toBe("plant-permit");
    // the button asks: the body's decision is the importer's to record, not yet a fact (it read as one, 9 November)
    expect(exemptWords(exemptible(st, file(id), permit)!.body).button.en).toMatch(/^Exempted by .+\? Record it$/);
    // only the importer's side records it, with the reference
    expect(() => COMMANDS.recordExemption(st, supplier, id, permit.key, "PAAF/EX/2026/114")).toThrow(expect.objectContaining({ code: "not_exemptible" }));
    expect(() => COMMANDS.recordExemption(st, imp, id, permit.key, "  ")).toThrow(expect.objectContaining({ code: "no_ref" }));
    COMMANDS.recordExemption(st, imp, id, permit.key, "PAAF/EX/2026/114", "2026-09-30");
    const s = file(id);
    expect(s.checklist.some((i) => i.rule === "G-PAAF")).toBe(false);
    expect(s.exemptions).toEqual([expect.objectContaining({ rule: "G-PAAF", body: "paaf-plant", ref: "PAAF/EX/2026/114" })]);
    expect(s.events.at(-1)?.action.en).toMatch(/exempted these goods from .* \(reference PAAF\/EX\/2026\/114/);
    // the phytosanitary certificate is still asked, until PAAF lifts that too
    expect(s.checklist.some((i) => i.rule === "G-PHYTO")).toBe(true);
    // goods corrected later: the rules don't bring the permit back
    COMMANDS.correctDetails(st, imp, id, { codes: [TOMATOES, "070310110002"] });
    expect(file(id).checklist.some((i) => i.rule === "G-PAAF")).toBe(false);
  });

  it("is not a way round what the law doesn't let a body lift: an animal permit, a health certificate", () => {
    const id = open({ codes: [SHEEP], country: "AU" });
    const s = file(id);
    for (const rule of ["G-PAAF", "G-VET"]) {
      const it = s.checklist.find((i) => i.rule === rule)!;
      expect(exemptible(st, s, it)).toBeUndefined();
      expect(() => COMMANDS.recordExemption(st, imp, id, it.key, "PAAF/EX/1")).toThrow(expect.objectContaining({ code: "not_exemptible" }));
    }
    const food = file(open({ codes: [TOMATOES], country: "JO" }));
    expect(exemptible(st, food, food.checklist.find((i) => i.rule === "G-HEALTH")!)).toBeUndefined();
  });
});
