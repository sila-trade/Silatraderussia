import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { isOpen } from "@core/engine";
import { stepsOf } from "@core/process";
import { lawRequires } from "@core/agency";
import { goodToAdd } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// An agency asks for documents again: all at once, to the importer, who decides how to answer (the supplier's document,
// or another way: an inspection in Kuwait). The importer and its broker hear once, with the agency named in full; the
// supplier hears only when the importer passes it on, once for all of it. The request sits with the documents, a reply
// in words doesn't settle it, and the importer's answer without the document does.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gulf", person: "p-fatima" }, broker = { org: "mirqab", person: "p-khalid" }, supplier = { org: "ningbo", person: "p-chen" };
const RICE = { mode: "sea" as const, country: "IN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "FOB", codes: ["100630000000"], payment: "open" as const, billKind: "paper" as const };
let st: State;
// the broker takes on the shipment its client asked it to clear
const take = (id: string) => { const s = st.shipments.find((x) => x.id === id)!; if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, { org: s.awaitingBroker, person: Object.values(st.people).find((p) => p.org === s.awaitingBroker && !p.left)!.id }, id); return id; };
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const pafn = () => ({ org: "pafn", person: Object.values(st.people).find((p) => p.org === "pafn")!.id });
const ASKS = [
  { type: "PL" as const, text: { en: "No batch number or expiry date for the rice. Please send a corrected one.", ar: "لا رقم تشغيلة ولا تاريخ انتهاء للأرز. يرجى إرسال نسخة مصحّحة." } },
  { type: "HEALTH" as const, text: { en: "No reference number or QR code to verify it. Please send a corrected one.", ar: "لا رقم مرجعي ولا رمز QR للتحقق منها. يرجى إرسال نسخة مصحّحة." } },
];

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
// (the agencies' own acts, built for when they act on Sila: env.ts agenciesAct; the MVP has them view only)
beforeEach(() => { resetEnv(); setEnv({ agenciesAct: true }); st = seed(AT); });
// agencies on Sila and what follows the filing: built for a later stage, off in the MVP (env.ts)
beforeEach(() => { setEnv({ agencies: true, afterFiling: true }); });

// the supplier's invoice, packing list and health certificate in and the goods shipped (the bill of lading), sent on as
// they come: the file reaches PAFN with them
function sentIn() {
  const id = take(COMMANDS.createShipment(st, imp, { ...RICE, share: true, broker: "mirqab" }) as string);
  for (const t of ["INV", "PL", "HEALTH", "BL"]) {
    const it = file(id).checklist.find((i) => i.type === t)!;
    const by = it.owner === supplier.org ? supplier : { org: it.owner, person: Object.values(st.people).find((p) => p.org === it.owner && !p.left)!.id };
    FORM.submitDocument(st, by, id, it.key, { name: `${t}.pdf`, size: 1000 }, by === supplier ? "link" : "member", undefined, { number: `${t}-1` });
  }
  COMMANDS.setDistribution(st, imp, id, true);
  return id;
}

describe("documents an agency asks for again", () => {
  it("go to the importer, who decides; the importer and its broker hear once, the supplier nothing yet", () => {
    const id = sentIn();
    const notices = st.notices.length, mails = st.mails.length;
    COMMANDS.askDocuments(st, pafn(), id, ASKS);
    const asked = file(id).checklist.filter((i) => i.question);
    expect(asked.map((i) => [i.type, i.owner, i.from, i.label.en])).toEqual([["PL", "gulf", "ningbo", "Amended packing list"], ["HEALTH", "gulf", "ningbo", "Replacement health certificate"]]);
    const fresh = st.notices.slice(0, st.notices.length - notices);
    for (const org of ["gulf", "mirqab"]) {
      const theirs = fresh.filter((n) => n.org === org);
      expect(theirs).toHaveLength(1);
      expect(theirs[0].title.en).toBe("Public Authority for Food and Nutrition asks for 2 documents");
      expect(theirs[0].body.en).toMatch(/Amended packing list: No batch number/);
      expect(theirs[0].body.en).toMatch(/ask Ningbo .* for them, or reply instead/);
    }
    // nothing to the supplier until the importer passes it on
    expect(st.mails.slice(0, st.mails.length - mails).filter((m) => m.to === "ningbo")).toHaveLength(0);
    const said = file(id).events.map((e) => e.action.en);
    expect(said.some((x) => /^PAFN asked Gulf .+ for amended packing list: No batch number/.test(x))).toBe(true);
  });

  it("passed on by the importer, reach the supplier in one e-mail with what was asked, by whom and by when", () => {
    const id = sentIn();
    // the day to answer by is the agency's to give
    COMMANDS.askDocuments(st, pafn(), id, ASKS, new Date(Date.now() + 5 * 86_400_000).toISOString());
    const keys = file(id).checklist.filter((i) => i.question).map((i) => i.key);
    // the supplier can't send them before the importer asks it to
    expect(() => FORM.submitDocument(st, supplier, id, keys[0], { name: "pl2.pdf", size: 1000 }, "link", undefined, { number: "PL-2" })).toThrow();
    // only the importer's side passes it on
    expect(() => COMMANDS.passOn(st, supplier, id, keys)).toThrow();
    const mails = st.mails.length;
    COMMANDS.passOn(st, imp, id, keys);
    expect(file(id).checklist.filter((i) => i.question).map((i) => [i.owner, i.from])).toEqual([["ningbo", undefined], ["ningbo", undefined]]);
    // the supplier works in Sila: one e-mail to each of its people, saying what is asked, with no link
    const toSupplier = st.mails.slice(0, st.mails.length - mails).filter((m) => m.to === "ningbo");
    expect(toSupplier.length).toBeGreaterThan(0);
    expect(new Set(toSupplier.map((m) => m.person)).size).toBe(toSupplier.length);
    expect(toSupplier.every((m) => !m.token && !!m.person)).toBe(true);
    expect(toSupplier[0].body?.en).toMatch(/^Asked by the Public Authority for Food and Nutrition, before /);
    expect(toSupplier[0].lines?.map((l) => l.en)).toEqual([expect.stringMatching(/^Amended packing list: No batch number/), expect.stringMatching(/^Replacement health certificate: /)]);
    expect(st.requests.find((r) => r.shipment === id && r.to === "ningbo" && r.state === "open")?.keys).toEqual(expect.arrayContaining(keys));
    // and once passed on, it isn't passed on again
    expect(() => COMMANDS.passOn(st, imp, id, keys)).toThrow();
    FORM.submitDocument(st, supplier, id, keys[0], { name: "pl2.pdf", size: 1000 }, "link", undefined, { number: "PL-2" });
    expect(isOpen(file(id).checklist.find((i) => i.key === keys[0])!)).toBe(false);
  });

  it("sit with the supplier's documents, not with the declaration", () => {
    const id = sentIn();
    COMMANDS.askDocuments(st, pafn(), id, ASKS);
    const steps = stepsOf(file(id), Date.parse(AT));
    const supplierStep = steps.find((x) => x.key === "supplier")!;
    expect(supplierStep.items.filter((i) => i.question)).toHaveLength(2);
    expect(supplierStep.state).not.toBe("done");
    expect(steps.find((x) => x.key === "declaration")!.items.some((i) => i.question)).toBe(false);
  });

  it("a reply in words keeps it open; the importer's answer without the document settles it", () => {
    const id = sentIn();
    COMMANDS.askDocuments(st, pafn(), id, ASKS.slice(0, 1));
    const q = file(id).customs.questions.at(-1)!;
    COMMANDS.replyQuestion(st, broker, id, q.id, { en: "Checking with the supplier", ar: "نتحقق مع المورد" });
    expect(file(id).customs.questions.at(-1)!.state).toBe("open");
    expect(isOpen(file(id).checklist.find((i) => i.question === q.id)!)).toBe(true);
    COMMANDS.answerQuestion(st, imp, id, q.id, { en: "We'll have the goods inspected on arrival", ar: "سنعرض البضاعة للفحص عند الوصول" });
    expect(file(id).customs.questions.at(-1)!.state).toBe("answered");
    expect(file(id).checklist.some((i) => i.question === q.id)).toBe(false);
  });

  it("a question in words is still answered in words", () => {
    const id = sentIn();
    COMMANDS.askQuestion(st, pafn(), id, { en: "Which cold store will hold the goods?", ar: "أي مخزن مبرد سيحفظ البضاعة؟" });
    const q = file(id).customs.questions.at(-1)!;
    expect(file(id).checklist.some((i) => i.question === q.id)).toBe(false);
    COMMANDS.replyQuestion(st, broker, id, q.id, { en: "Our licensed store in Sabhan", ar: "مخزننا المرخّص في صبحان" });
    expect(file(id).customs.questions.at(-1)!.state).toBe("answered");
  });
});

describe("what the law asks a document to state", () => {
  it("food on the file: each food line of the packing list needs its batch and expiry, the health certificate its reference", () => {
    const id = take(COMMANDS.createShipment(st, imp, { ...RICE, share: true, broker: "mirqab" }) as string);
    const lines = [{ desc: { en: "Rice", ar: "أرز" }, hs: "100630000000", qty: 1, unit: "kg", unitPrice: 1, value: 1, netKg: 1, grossKg: 1, packages: 1, origin: "IN" }];
    const pl = lawRequires(st, file(id), "PL", { lines });
    expect(pl.map((f) => f.key)).toEqual(["lines.0.batch", "lines.0.expires"]);
    expect(pl[0].why.en).toMatch(/Resolution 6\/2023 .* Art\. 15/);
    expect(lawRequires(st, file(id), "HEALTH", {}).map((f) => f.key)).toEqual(["verifyRef"]);
    // nothing on the invoice; a line is the file's line at its place (rice, whatever code the list prints), and a line
    // beyond the file's goods goes by its own code: one that isn't food asks nothing
    expect(lawRequires(st, file(id), "INV", { lines })).toEqual([]);
    expect(lawRequires(st, file(id), "PL", { lines: [{ ...lines[0], hs: "" }] }).map((f) => f.key)).toEqual(["lines.0.batch", "lines.0.expires"]);
    expect(lawRequires(st, file(id), "PL", { lines: [lines[0], { ...lines[0], hs: "940542000000" }] }).map((f) => f.key)).toEqual(["lines.0.batch", "lines.0.expires"]);
  });

  it("medical, health or cosmetic goods: the invoice gives each line's batch and dates, and their maker, before it is signed (MOH Resolution 340/2025 Art. 3; manual run 5, M62)", () => {
    const id = take(COMMANDS.createShipment(st, imp, { ...RICE, codes: ["330410000000"], share: true, broker: "mirqab" }) as string);
    const lines = [{ desc: { en: "Lipstick", ar: "أحمر شفاه" }, hs: "330410000000", qty: 1, unit: "pcs", unitPrice: 1, value: 1, netKg: 1, grossKg: 1, packages: 1, origin: "FR" }];
    const inv = lawRequires(st, file(id), "INV", { lines });
    expect(inv.map((f) => f.key)).toEqual(["lines.0.batch", "lines.0.produced", "lines.0.expires", "producerName"]);
    expect(inv.at(-1)!.why.en).toMatch(/names their maker \(Resolution 340\/2025, Art\. 3\)/);
  });

  it("goods that aren't food: nothing of the food rules", () => {
    const id = take(COMMANDS.createShipment(st, imp, { ...RICE, codes: ["940542000000"], share: true, broker: "mirqab" }) as string);
    expect(lawRequires(st, file(id), "PL", { lines: [] })).toEqual([]);
  });
});

describe("a document good to add, not required", () => {
  const LAMPS = { mode: "sea" as const, country: "CN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "FOB", codes: ["940542000000"], share: true, broker: "mirqab", payment: "open" as const, billKind: "paper" as const };

  it("the inspection report stays off the file unless the importer asks for it", () => {
    const id = take(COMMANDS.createShipment(st, imp, LAMPS) as string);
    expect(file(id).checklist.some((i) => i.type === "KTIR")).toBe(false);
    // (and, on FOB, the importer's own insurance certificate: its choice whether it insured, T-INSBUYER)
    expect(goodToAdd(st, file(id)).map((r) => r.id).sort()).toEqual(["G-KTIR", "T-INSBUYER"]);
    expect(goodToAdd(st, file(id)).find((r) => r.id === "G-KTIR")!.optional?.en).toMatch(/clear the goods on the report instead of inspecting them at the point of entry/);
  });

  it("asked for later, it goes on the file, and to the supplier with its shipping documents once the deal stands", () => {
    const id = take(COMMANDS.createShipment(st, imp, LAMPS) as string);
    expect(() => COMMANDS.askOptional(st, supplier, id, "G-KTIR")).toThrow();
    let mails = st.mails.length;
    COMMANDS.askOptional(st, imp, id, "G-KTIR");
    const ktir = file(id).checklist.find((i) => i.type === "KTIR")!;
    expect(ktir.owner).toBe("ningbo");
    expect(goodToAdd(st, file(id)).map((r) => r.id)).toEqual(["T-INSBUYER"]);
    // (on open account the proforma comes first: the report is made for the shipment, and asked with the rest after it)
    expect(st.mails.slice(0, st.mails.length - mails).filter((m) => m.to === "ningbo")).toEqual([]);
    expect(st.requests.some((r) => r.shipment === id && r.to === "ningbo" && r.keys.includes(ktir.key))).toBe(false);
    mails = st.mails.length;
    const pi = file(id).checklist.find((i) => i.type === "PROFORMA")!;
    FORM.submitDocument(st, supplier, id, pi.key, { name: "pi.pdf", size: 1000, sha256: "c".repeat(64) }, "link", undefined, { number: "PI-1", currency: "USD", total: 1000 });
    expect(st.requests.some((r) => r.shipment === id && r.to === "ningbo" && r.keys.includes(ktir.key))).toBe(true);
    const sent = st.mails.slice(0, st.mails.length - mails).filter((m) => m.to === "ningbo");
    expect(sent.length).toBeGreaterThan(0);
    expect(new Set(sent.map((m) => m.person)).size).toBe(sent.length);
    expect(() => COMMANDS.askOptional(st, imp, id, "G-KTIR")).toThrow();
  });

  it("asked for as the file opens, it's on the checklist from the start; a required document can't be 'asked' away", () => {
    const id = take(COMMANDS.createShipment(st, imp, { ...LAMPS, asked: ["G-KTIR", "B-INV"] }) as string);
    expect(file(id).checklist.some((i) => i.type === "KTIR")).toBe(true);
    expect(file(id).asked).toEqual(["G-KTIR"]);
  });
});
