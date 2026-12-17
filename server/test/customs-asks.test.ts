import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { askableDocs, GOV_ASKS } from "@core/customs-card";
import { askSendWords } from "@core/customs-words";
import { landInRu } from "@core/countries";
import { questionMessages } from "@core/rows";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// Customs asks for several documents in one question, as an officer does of a declaration (ТК ЕАЭС ст. 324,
// 325): the question box offers every document on the file and those asked beyond it in practice, and one ask makes a
// request per document, the importer and its broker hearing once with all of them.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, supplier = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t && !i.question)!;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000 });

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("customs asks for several documents at once", () => {
  it("offers the file's documents and those asked in practice, each once", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB",
      share: true, broker: "tpartner", billKind: "paper", codes: ["1006302100"], payment: "open" })) as string;
    const offered = askableDocs(file(id));
    expect(new Set(offered).size).toBe(offered.length);
    expect(offered).toEqual(expect.arrayContaining(["INV", ...GOV_ASKS]));
    expect(offered).not.toContain("OTHER");
    expect(askSendWords(0).en).toBe("Send");
    expect(askSendWords(3)).toEqual({ en: "Ask for these 3 documents" });
  });

  it("makes a request per document from one question, and tells the importer and its broker once", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB",
      share: true, broker: "tpartner", billKind: "paper", codes: ["1006302100"], payment: "open" })) as string;
    COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-orlov" }, id);
    for (const t of ["INV", "PL"]) FORM.submitDocument(st, supplier, id, item(id, t).key, pdf(t), "link", undefined, { number: `${t}-1` });
    COMMANDS.setDistribution(st, imp, id, true);
    const officer = { org: "fts", person: Object.values(st.people).find((p) => p.org === "fts")!.id };
    const why = { en: "The declared value is low for these goods" };
    COMMANDS.askDocuments(st, officer, id, ["CONTRACT", "REMIT", "INSCERT"].map((type) => ({ type: type as "CONTRACT", text: why })));
    const asked = file(id).checklist.filter((i) => i.question);
    expect(asked.map((i) => i.type).sort()).toEqual(["CONTRACT", "INSCERT", "REMIT"]);
    expect(asked.every((i) => i.reason?.en === why.en && i.addedBy === "customs")).toBe(true);
    const told = st.notices.filter((n) => n.title.en.endsWith("asks for 3 documents"));
    expect(told.map((n) => n.org).sort()).toEqual(["gorizont", "tpartner"]);
  });
});

describe("one document asked, answered in words, then followed up (manual run E3)", () => {
  const open = () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB",
      share: true, broker: "tpartner", billKind: "paper", codes: ["1006302100"], payment: "open" })) as string;
    COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-orlov" }, id);
    for (const t of ["INV", "PL"]) FORM.submitDocument(st, supplier, id, item(id, t).key, pdf(t), "link", undefined, { number: `${t}-1` });
    COMMANDS.setDistribution(st, imp, id, true);
    return id;
  };
  const officer = () => ({ org: "fts", person: Object.values(st.people).find((p) => p.org === "fts")!.id });
  const why = { en: "Does the price include the pallets?" };

  it("the notice names the document once, by its name: who asked is in the sentence", () => {
    const id = open();
    st.mails.length = 0;
    COMMANDS.askDocuments(st, officer(), id, [{ type: "CONTRACT", text: why }]);
    const mails = st.mails.filter((m) => m.shipment === id && m.to === "gorizont");
    expect(mails.length).toBeGreaterThan(0);
    // (it read "... asks for the sales contract, asked by customs", the line "Sales contract, asked by customs: ...")
    for (const m of mails) {
      expect(m.subject.en).toMatch(/asks for the sales contract · /);
      expect(m.subject.en).not.toMatch(/asked by/);
      expect((m.lines ?? []).map((l) => l.en)).toEqual(["Sales contract: Does the price include the pallets?"]);
    }
  });

  it("the conversation keeps the answer when the officer follows it up, and says a reply that answers once", () => {
    const id = open();
    COMMANDS.askDocuments(st, officer(), id, [{ type: "CONTRACT", text: why }]);
    const q = () => file(id).customs.questions[0];
    COMMANDS.answerQuestion(st, imp, id, q().id, { en: "Yes, the pallets are included." });
    COMMANDS.replyQuestion(st, officer(), id, q().id, { en: "Then state the pallet count." });
    // (the answer went from the conversation once the officer replied)
    expect(questionMessages(q()).map((m) => [m.text.en, m.asker])).toEqual([
      ["Does the price include the pallets?", true], ["Yes, the pallets are included.", false], ["Then state the pallet count.", true]]);
    // (answered again in words: it replaced the first answer)
    COMMANDS.answerQuestion(st, imp, id, q().id, { en: "40 pallets." });
    expect(questionMessages(q()).map((m) => m.text.en)).toEqual(["Does the price include the pallets?", "Yes, the pallets are included.", "Then state the pallet count.", "40 pallets."]);
    COMMANDS.replyQuestion(st, officer(), id, q().id, { en: "And the seller's name on the pallets?" });
    COMMANDS.replyQuestion(st, imp, id, q().id, { en: "Cerámica Azahar." });
    expect(questionMessages(q()).map((m) => m.text.en).slice(-2)).toEqual(["And the seller's name on the pallets?", "Cerámica Azahar."]);
  });
});

// a country after «в» in the request for the export declaration (A4-04)
describe("a country after «в»", () => {
  it("is put in the prepositional case, or named as «стране …» where its ending won't say", () => {
    expect(["Индия", "Турция", "Китай", "Германия", "Таиланд", "Египет", "Объединенные Арабские Эмираты", "США", "Корея", "Новая Зеландия"].map(landInRu))
      .toEqual(["Индии", "Турции", "Китае", "Германии", "Таиланде", "Египте", "Объединенных Арабских Эмиратах", "США", "Корее", "стране «Новая Зеландия»"]);
  });
});
