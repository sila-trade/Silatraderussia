import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { goodsLines, originClaim, recheck, shippedInvoice } from "@core/engine";
import { customsValue } from "@core/value";
import { ownDuty, sheetDuty } from "@core/filing";
import { seed } from "@core/seed";
import { attentionOf, dutyAtStake, signalsOf, valueReview } from "@core/signals";
import { setRates } from "@core/tariff";
import type { Doc, State } from "@core/types";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Customs' value and the duty at stake on it, as the file pays duty (findings 58, 59, 60 and 49; coverage G4, G5): a
// line's price against Kuwait's imports of the product carries the duty a file would pay on the gap, so none under its
// exemption, on duty paid at the goods' first point of entry into the GCC, or on goods repaired abroad; of an invoice
// shipped in parts, the part the file carries; the estimate every screen shows is the declaration sheet's.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gulf", person: "p-fatima" }, seller = { org: "ningbo", person: "p-chen" }, broker = { org: "mirqab", person: "p-khalid" };
const words = { L: (x: { en: string }) => x.en, tx: (en: string) => en, lang: "en" as const };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const itemOf = (id: string, type: string) => file(id).checklist.find((i) => i.type === type && !i.part && !i.question)!;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const fans = (origin: string) => ({ hs: "841451100001", desc: { en: "Table fans", ar: "مراوح طاولة" }, unit: "PCE", origin });
const open = (o: { country?: string; mode?: "sea" | "land"; post?: string; incoterm?: string } = {}) => {
  const id = COMMANDS.createShipment(st, imp, { mode: o.mode ?? "sea", country: o.country ?? "CN", post: o.post ?? "shuwaikh", exporter: "ningbo", currency: "USD",
    incoterm: o.incoterm ?? "CIF Shuwaikh", codes: ["841451100001"], share: true, broker: "mirqab", payment: "open", ...(o.mode === "land" ? {} : { billKind: "swb" }) }) as string;
  COMMANDS.appointBroker(st, imp, "mirqab", true, id);
  COMMANDS.acceptShipment(st, broker, id);
  return id;
};
const send = (id: string, type: string, entered: Record<string, unknown>) => FORM.submitDocument(st, seller, id, itemOf(id, type).key, pdf(`${type}-${id}`), "link", undefined, entered);
// 1,000 fans at USD 10 (USD 5.56 a kilo), against Kuwait's imports of them from China at USD 20 a kilo
const invoice = (id: string, o: { partial?: boolean; origin?: string; incoterm?: string } = {}) => send(id, "INV", { number: `NB-INV-${id}`, currency: "USD", incoterm: o.incoterm ?? "CIF Shuwaikh",
  total: 10000, grossKg: 2000, packages: 100, partial: !!o.partial, lines: [{ ...fans(o.origin ?? "CN"), qty: 1000, unitPrice: 10, value: 10000, netKg: 1800, grossKg: 2000, packages: 100 }] });
const packing = (id: string, qty: number, origin = "CN") => send(id, "PL", { number: `NB-PL-${id}`, packages: qty / 10, grossKg: qty * 2,
  lines: [{ ...fans(origin), qty, unitPrice: 0, value: 0, netKg: qty * 1.8, grossKg: qty * 2, packages: qty / 10 }] });
// (the invoice first, without the shipping marks: the packing list is then asked, Customs Instruction 43/2024)
const valuation = (id: string) => signalsOf(st, file(id)).find((x) => x.key.startsWith("valuation-"));

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); st = seed(AT);
  setEnv({ fabricate: false, now: () => Date.parse(AT) });
  setRates({ USD: 0.307 }, { date: "2026-10-01", source: "Central Bank of Kuwait" });
  st.benchmarks = { "841451-CN": { usdKg: 20, years: "2024–2025" } };
});

describe("why there is no price to compare (manual run 2, 15 November)", () => {
  it("with the value complete and no exchange rate, says the rate, not the freight invoice", () => {
    // an invoice in a currency the rate table doesn't have, the value otherwise complete (CIF: no freight owed)
    const id = open();
    send(id, "INV", { number: `NB-INV-${id}`, currency: "MYR", incoterm: "CIF Shuwaikh", total: 47000, grossKg: 2000, packages: 100,
      lines: [{ ...fans("CN"), qty: 1000, unitPrice: 47, value: 47000, netKg: 1800, grossKg: 2000, packages: 100 }] });
    packing(id, 1000);
    expect(customsValue(st, file(id))).toMatchObject({ complete: true, rated: false });
    expect(valueReview(st, file(id))!.lines[0].bench.text.en).toBe("No exchange rate for one of the file's currencies, so no CIF price to compare");
  });
});

describe("the duty at stake, as the file pays duty", () => {
  it("on an ordinary file, the tariff's rate on the gap: (KWD 6.14 − 1.71) a kilo × 1,800 kg × 5%", () => {
    const id = open(); invoice(id); packing(id, 1000);
    expect(valuation(id)).toMatchObject({ level: "high", stake: 399.1 });
    // the desk's order and its figure: the file leads, with its duty at stake (G5)
    expect(attentionOf(signalsOf(st, file(id)))).toBe("high");
    expect(dutyAtStake(signalsOf(st, file(id)))).toBe(399);
  });

  it("none under a recorded exemption: no signal, the comparison still shown, one estimate everywhere (58, 49)", () => {
    const id = open(); invoice(id); packing(id, 1000);
    COMMANDS.setIndustry(st, imp, { ref: "PAI-IE-1", on: AT, codes: ["841451"] });
    COMMANDS.recordIndustry(st, imp, id, "B9-1");
    expect(valuation(id)).toBeUndefined();
    expect(dutyAtStake(signalsOf(st, file(id)))).toBe(0);
    const line = valueReview(st, file(id))!.lines[0].bench;
    expect(line.state).toBe("bad");
    expect(line.stake).toBeUndefined();
    // the declaration sheet's estimate, which customs' value card, the goods panel and the file's duty row now show
    expect(sheetDuty(st, file(id)).kwd).toBe(0);
    expect(ownDuty(st, file(id), words)).toMatch(/^None, under .*B9-1$/);
  });

  it("none on goods repaired abroad: their duty falls on the repair's value, which no price of the goods measures", () => {
    const id = open(); invoice(id); packing(id, 1000);
    COMMANDS.recordDutyExempt(st, imp, id, "repaired", "EXP-2", "2026-08-01T09:00:00.000Z", undefined, 1000);
    expect(valuation(id)).toBeUndefined();
    // the sheet charges the repair's share alone
    expect(sheetDuty(st, file(id)).kwd).toBe(15.35);
  });

  it("none on duty paid at the goods' first point of entry into the GCC", () => {
    const id = open({ mode: "land", post: "nuwaiseeb", incoterm: "CIP Nuwaiseeb" }); invoice(id, { incoterm: "CIP Nuwaiseeb" }); packing(id, 1000);
    // (without it, the gap carries the tariff's duty)
    expect(valuation(id)?.stake).toBe(399.1);
    FORM.submitDocument(st, seller, id, itemOf(id, "ENTRYDECL").key, pdf(`E-${id}`), "link", undefined, { number: "SA-DMM-26-778812", issuedIn: "SA", issuingBody: "Dammam port customs", dutyPaid: true });
    expect(valuation(id)).toBeUndefined();
    expect(sheetDuty(st, file(id)).kwd).toBe(0);
    expect(ownDuty(st, file(id), words)).toBe("None, paid at the first point of entry, Saudi Arabia, declaration SA-DMM-26-778812");
  });

  it("a duty-free origin claim the certificate doesn't back: the tariff's duty at stake, none under the file's exemption", () => {
    const id = open({ country: "SA" }); invoice(id, { origin: "SA" }); packing(id, 1000, "SA");
    expect(originClaim(st, file(id))!.stake).toBe(154);
    COMMANDS.setIndustry(st, imp, { ref: "PAI-IE-1", on: AT, codes: ["841451"] });
    COMMANDS.recordIndustry(st, imp, id, "B9-1");
    expect(originClaim(st, file(id))!.stake).toBe(0);
  });

  it("of an invoice shipped in parts, the part the file carries: its lines, its duty at stake, its value (59)", () => {
    const id = open(); invoice(id, { partial: true }); packing(id, 400);
    expect(valueReview(st, file(id))!.lines.map((x) => x.line.qty)).toEqual([400]);
    // 400 fans, 720 kg: (6.14 − 1.71) × 720 × 5%
    expect(valuation(id)?.stake).toBe(159.64);
    // what the declared value is compared with on customs' value card, and what the sheet declares
    expect(shippedInvoice(st, file(id))!.total).toBe(4000);
    expect(goodsLines(st, file(id)).map((l) => l.qty)).toEqual([400]);
    expect(sheetDuty(st, file(id)).kwd).toBe(61.4);
  });

  it("a D-term price shipped in parts takes off its part's share of what it shows after import; two suppliers' invoices each their own (review, 9 Nov)", () => {
    const ddp = (n: string, total: number, after: number, qty: number, partial = false) => ({ number: n, currency: "USD", incoterm: "DDP Hawalli", total, afterImport: after, grossKg: qty * 2, packages: qty / 10, partial,
      lines: [{ ...fans("CN"), qty, unitPrice: 10, value: total, netKg: qty * 1.8, grossKg: qty * 2, packages: qty / 10 }] });
    // 400 of the invoice's 1,000 fans: USD 4,000 of its USD 10,000, and so USD 400 of the USD 1,000 it shows after import
    const id = open({ incoterm: "DDP Hawalli" });
    send(id, "INV", ddp(`NB-INV-${id}`, 10000, 1000, 1000, true)); packing(id, 400);
    expect(shippedInvoice(st, file(id))!.total).toBe(4000);
    expect(customsValue(st, file(id)).afterImport?.amount).toBe(400);
    // two suppliers, each invoice showing its own: both come off
    const two = open({ incoterm: "DDP Hawalli" });
    send(two, "INV", ddp(`NB-INV-${two}`, 10000, 1000, 1000));
    COMMANDS.addInvoice(st, imp, two, { name: "Yiwu Sunrise Toys Co., Ltd.", email: "sales@sunrise-toys.example", country: "CN" });
    const o = file(two).suppliers![0], it2 = file(two).checklist.find((i) => i.type === "INV" && i.part === 2)!;
    FORM.submitDocument(st, { org: o, person: Object.values(st.people).find((p) => p.org === o)!.id }, two, it2.key, pdf(`SR-${two}`), "link", undefined, ddp("SR-INV-1", 5000, 500, 500));
    expect(customsValue(st, file(two)).afterImport?.amount).toBe(1500);
  });
});

describe("the export declaration's signal (G4)", () => {
  // the export declaration states USD 15,000 FOB: the invoice's USD 10,000 CIF is lower on a rule that includes more
  const declared = (id: string) => {
    const s = file(id), doc = "DOC-EXPORT-VAL";
    st.docs[doc] = { id: doc, type: "EXPORTDECL", number: "CN-EXP-26-9", date: AT, at: AT, version: 1, fingerprint: "x", source: "link", currency: "USD", incoterm: "FOB Ningbo",
      lines: [{ ...fans("CN"), qty: 1000, unitPrice: 15, value: 15000, netKg: 1800, grossKg: 2000, packages: 100 }] } as Doc;
    s.docs.push(doc);
    recheck(st, s);
  };

  it("an invoice under it carries the duty on the difference, and the import price's signal stands aside for that product", () => {
    const id = open(); invoice(id); packing(id, 1000);
    declared(id);
    const sig = signalsOf(st, file(id));
    // (USD 5,000 × 0.307 × 5%)
    expect(sig.find((x) => x.key === "check-export")).toMatchObject({ level: "high", stake: 76.75 });
    expect(sig.some((x) => x.key.startsWith("valuation-"))).toBe(false);
    expect(valueReview(st, file(id))!.stake).toBe(76.75);
  });

  it("under the file's exemption the difference carries no duty: a failed check, nothing at stake", () => {
    const id = open(); invoice(id); packing(id, 1000);
    COMMANDS.setIndustry(st, imp, { ref: "PAI-IE-1", on: AT, codes: ["841451"] });
    COMMANDS.recordIndustry(st, imp, id, "B9-1");
    declared(id);
    expect(signalsOf(st, file(id)).find((x) => x.key === "check-export")).toMatchObject({ level: "medium" });
    expect(signalsOf(st, file(id)).find((x) => x.key === "check-export")?.stake).toBeUndefined();
  });
});

describe("customs' request for proof of the price paid (60)", () => {
  it("is held in customs' own view of the file, open until the importer's remittance answers it", () => {
    const id = open(); invoice(id); packing(id, 1000);
    const officer = Object.values(st.people).find((p) => p.org === "kgac")!;
    COMMANDS.releaseDocuments(st, imp, id, ["kgac"], file(id).checklist.filter((i) => i.doc).map((i) => i.doc!));
    COMMANDS.askDocuments(st, { org: "kgac", person: officer.id }, id, [{ type: "REMIT", text: { en: "Proof of the price paid", ar: "إثبات الثمن المدفوع" } }]);
    // what the value card reads: the request in customs' own questions (the item it opens is the importer's)
    const seen = () => viewFor(st, "kgac").shipments.find((x) => x.id === id)!;
    expect(seen().checklist.some((i) => i.type === "REMIT")).toBe(false);
    expect(seen().customs.questions.filter((q) => q.type === "REMIT" && !q.org).map((q) => q.state)).toEqual(["open"]);
    const item = file(id).checklist.find((i) => i.type === "REMIT" && i.question)!;
    FORM.submitDocument(st, imp, id, item.key, pdf("remit"), "member", undefined, { number: "MT103-777", date: "2026-10-01T06:00:00.000Z", currency: "USD", total: 10000 });
    expect(seen().customs.questions.filter((q) => q.type === "REMIT" && !q.org).map((q) => q.state)).toEqual(["answered"]);
  });
});
