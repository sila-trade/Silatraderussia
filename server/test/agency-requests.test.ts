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

// A body asks for documents again: all at once, to the importer, who decides how to answer (the supplier's document,
// or another way: an inspection on arrival). The importer and its broker hear once, with the agency named in full; the
// supplier hears only when the importer passes it on, once for all of it. The request sits with the documents, a reply
// in words doesn't settle it, and the importer's answer without the document does.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, broker = { org: "tpartner", person: "p-orlov" }, supplier = { org: "ningbo", person: "p-chen" };
const BEEF = { mode: "sea" as const, country: "BR", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB", codes: ["0201300004"], payment: "open" as const, billKind: "paper" as const };
let st: State;
// the broker takes on the shipment its client asked it to clear
const take = (id: string) => { const s = st.shipments.find((x) => x.id === id)!; if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, { org: s.awaitingBroker, person: Object.values(st.people).find((p) => p.org === s.awaitingBroker && !p.left)!.id }, id); return id; };
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const rsn = () => ({ org: "rsn", person: Object.values(st.people).find((p) => p.org === "rsn")!.id });
const ASKS = [
  { type: "PL" as const, text: { en: "No batch number or production date for the beef. Please send a corrected one.", ar: "No batch number or production date for the beef. Please send a corrected one.", ru: "Нет номера партии и даты выработки говядины. Пришлите исправленный." } },
  { type: "VET" as const, text: { en: "Not entered in FGIS Argus. Please send the certificate as issued.", ar: "Not entered in FGIS Argus. Please send the certificate as issued.", ru: "Не внесен во ФГИС «Аргус». Пришлите сертификат в выданном виде." } },
];

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
// (the agencies' own acts, built for when they act on Sila: env.ts agenciesAct; the MVP has them view only)
beforeEach(() => { resetEnv(); setEnv({ agenciesAct: true }); st = seed(AT); });
// agencies on Sila and what follows the filing: built for a later stage, off in the MVP (env.ts)
beforeEach(() => { setEnv({ agencies: true, afterFiling: true }); });

// the supplier's invoice, packing list and veterinary certificate in and the goods shipped (the bill of lading), sent on
// as they come: the file reaches Rosselkhoznadzor with them
function sentIn() {
  const id = take(COMMANDS.createShipment(st, imp, { ...BEEF, share: true, broker: "tpartner" }) as string);
  for (const t of ["INV", "PL", "VET", "BL"]) {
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
    COMMANDS.askDocuments(st, rsn(), id, ASKS);
    const asked = file(id).checklist.filter((i) => i.question);
    expect(asked.map((i) => [i.type, i.owner, i.from, i.label.en])).toEqual([["PL", "gorizont", "ningbo", "Amended packing list"], ["VET", "gorizont", "ningbo", "Replacement veterinary certificate"]]);
    const fresh = st.notices.slice(0, st.notices.length - notices);
    for (const org of ["gorizont", "tpartner"]) {
      const theirs = fresh.filter((n) => n.org === org);
      expect(theirs).toHaveLength(1);
      expect(theirs[0].title.en).toBe("Federal Service for Veterinary and Phytosanitary Surveillance asks for 2 documents");
      expect(theirs[0].body.en).toMatch(/Amended packing list: No batch number/);
      expect(theirs[0].body.en).toMatch(/ask Ningbo .* for them, or reply instead/);
    }
    // nothing to the supplier until the importer passes it on
    expect(st.mails.slice(0, st.mails.length - mails).filter((m) => m.to === "ningbo")).toHaveLength(0);
    const said = file(id).events.map((e) => e.action.en);
    expect(said.some((x) => /^Rosselkhoznadzor asked Gorizont .+ for amended packing list: No batch number/.test(x))).toBe(true);
  });

  it("passed on by the importer, reach the supplier in one e-mail with what was asked, by whom and by when", () => {
    const id = sentIn();
    // the day to answer by is the agency's to give
    COMMANDS.askDocuments(st, rsn(), id, ASKS, new Date(Date.now() + 5 * 86_400_000).toISOString());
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
    expect(toSupplier[0].body?.en).toMatch(/^Asked by the Federal Service for Veterinary and Phytosanitary Surveillance, before /);
    expect(toSupplier[0].lines?.map((l) => l.en)).toEqual([expect.stringMatching(/^Amended packing list: No batch number/), expect.stringMatching(/^Replacement veterinary certificate: /)]);
    expect(st.requests.find((r) => r.shipment === id && r.to === "ningbo" && r.state === "open")?.keys).toEqual(expect.arrayContaining(keys));
    // and once passed on, it isn't passed on again
    expect(() => COMMANDS.passOn(st, imp, id, keys)).toThrow();
    FORM.submitDocument(st, supplier, id, keys[0], { name: "pl2.pdf", size: 1000 }, "link", undefined, { number: "PL-2" });
    expect(isOpen(file(id).checklist.find((i) => i.key === keys[0])!)).toBe(false);
  });

  it("sit with the supplier's documents, not with the declaration", () => {
    const id = sentIn();
    COMMANDS.askDocuments(st, rsn(), id, ASKS);
    const steps = stepsOf(file(id), Date.parse(AT));
    const supplierStep = steps.find((x) => x.key === "supplier")!;
    expect(supplierStep.items.filter((i) => i.question)).toHaveLength(2);
    expect(supplierStep.state).not.toBe("done");
    expect(steps.find((x) => x.key === "declaration")!.items.some((i) => i.question)).toBe(false);
  });

  it("a reply in words keeps it open; the importer's answer without the document settles it", () => {
    const id = sentIn();
    COMMANDS.askDocuments(st, rsn(), id, ASKS.slice(0, 1));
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
    COMMANDS.askQuestion(st, rsn(), id, { en: "Which cold store will hold the goods?", ar: "أي مخزن مبرد سيحفظ البضاعة؟" });
    const q = file(id).customs.questions.at(-1)!;
    expect(file(id).checklist.some((i) => i.question === q.id)).toBe(false);
    COMMANDS.replyQuestion(st, broker, id, q.id, { en: "Our licensed cold store in Shushary", ar: "Our licensed cold store in Shushary", ru: "Наш холодильный склад в Шушарах" });
    expect(file(id).customs.questions.at(-1)!.state).toBe("answered");
  });
});

describe("what the law asks a document to state", () => {
  const CARS = { ...BEEF, country: "DE", codes: ["8703231981"] };
  const car = { desc: { en: "Passenger car", ar: "Passenger car", ru: "Легковой автомобиль" }, hs: "8703231981", qty: 1, unit: "pcs", unitPrice: 1, value: 1, netKg: 1, grossKg: 1, packages: 1, origin: "DE" };

  it("a vehicle on the invoice: its year of manufacture, which decides its line and duty and its type approval", () => {
    const id = take(COMMANDS.createShipment(st, imp, { ...CARS, share: true, broker: "tpartner" }) as string);
    const inv = lawRequires(st, file(id), "INV", { lines: [car] });
    expect(inv.map((f) => f.key)).toEqual(["lines.0.year"]);
    expect(inv[0].why.ru).toMatch(/год выпуска определяет подсубпозицию ТН ВЭД ЕАЭС/);
    // nothing on the packing list; a line beyond the file's goods goes by its own code
    expect(lawRequires(st, file(id), "PL", { lines: [car] })).toEqual([]);
    expect(lawRequires(st, file(id), "INV", { lines: [car, { ...car, hs: "9405420039" }] }).map((f) => f.key)).toEqual(["lines.0.year"]);
  });

  it("goods that aren't vehicles: nothing", () => {
    const id = take(COMMANDS.createShipment(st, imp, { ...BEEF, share: true, broker: "tpartner" }) as string);
    expect(lawRequires(st, file(id), "INV", { lines: [{ ...car, hs: "0201300004" }] })).toEqual([]);
    expect(lawRequires(st, file(id), "PL", { lines: [] })).toEqual([]);
  });
});

describe("a document good to add, not required", () => {
  const LAMPS = { mode: "sea" as const, country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB", codes: ["9405420039"], share: true, broker: "tpartner", payment: "open" as const, billKind: "paper" as const };

  it("the importer's own insurance certificate, on terms that leave the insurance to it, stays off the file unless it asks for it", () => {
    const id = take(COMMANDS.createShipment(st, imp, LAMPS) as string);
    expect(file(id).checklist.some((i) => i.type === "INSCERT")).toBe(false);
    expect(goodToAdd(st, file(id)).map((r) => r.id)).toEqual(["T-INSBUYER"]);
    expect(goodToAdd(st, file(id))[0].optional?.en).toMatch(/If you insured the goods/);
  });

  it("asked for later, it goes on the file as the importer's own, and isn't asked twice", () => {
    const id = take(COMMANDS.createShipment(st, imp, LAMPS) as string);
    expect(() => COMMANDS.askOptional(st, supplier, id, "T-INSBUYER")).toThrow();
    COMMANDS.askOptional(st, imp, id, "T-INSBUYER");
    expect(file(id).checklist.find((i) => i.type === "INSCERT")?.owner).toBe("gorizont");
    expect(goodToAdd(st, file(id))).toEqual([]);
    expect(() => COMMANDS.askOptional(st, imp, id, "T-INSBUYER")).toThrow();
  });

  it("asked for as the file opens, it's on the checklist from the start; a required document can't be 'asked' away", () => {
    const id = take(COMMANDS.createShipment(st, imp, { ...LAMPS, asked: ["T-INSBUYER", "B-INV"] }) as string);
    expect(file(id).checklist.some((i) => i.type === "INSCERT")).toBe(true);
    expect(file(id).asked).toEqual(["T-INSBUYER"]);
  });
});
