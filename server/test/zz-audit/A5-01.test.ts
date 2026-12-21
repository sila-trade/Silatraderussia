import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "../form";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { withProducts } from "../products";

// A5-01: an e-mail about a customs question (the officer's question to the importer and its broker, the answer back to
// the officer) is written without the file it is about: notify() reads the file's id from the link with
// /[?&]id=([^&]+)/, which takes "#questions" with it, so "SF-…#questions" matches no file. The e-mail then has no file
// (no thread, no File/Goods box), and the officer's "Your question was answered" has no file number in its subject, so a
// second answer within 30 minutes on another file is held as a duplicate (mail/burst.ts SAME_MINUTES).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, supplier = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t && !i.question)!;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000 });

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

const open = () => {
  const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB",
    share: true, broker: "tpartner", billKind: "paper", codes: ["1006302100"], payment: "open" })) as string;
  COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-orlov" }, id);
  for (const t of ["INV", "PL"]) FORM.submitDocument(st, supplier, id, item(id, t).key, pdf(t), "link", undefined, { number: `${t}-${id}` });
  COMMANDS.setDistribution(st, imp, id, true);
  return id;
};

describe("A5-01: the notices of a customs question name the file they are about", () => {
  it("the importer's and broker's 'Customs asks' notice and the officer's 'answered' notice carry the file", () => {
    const officer = { org: "fts", person: Object.values(st.people).find((p) => p.org === "fts" && p.email)!.id };
    const a = open(), b = open();
    for (const id of [a, b]) {
      COMMANDS.askQuestion(st, officer, id, { en: "Is the price the one in the proforma?", ru: "Цена та же, что в проформе?" });
      const asked = st.notices.filter((n) => (n.org === "gorizont" || n.org === "tpartner") && n.href.includes(id) && /asks/i.test(n.title.en));
      expect(asked.length).toBeGreaterThan(0);
      // the question notice to the importer's side knows its file
      expect(asked.map((n) => n.shipment)).toEqual(asked.map(() => id));
      const q = file(id).customs.questions.find((x) => x.state === "open")!;
      COMMANDS.answerQuestion(st, imp, id, q.id, { en: "Yes, the same price.", ru: "Да, та же цена." });
    }
    const answered = st.notices.filter((n) => n.org === "fts" && !!n.person && (n.shipment === a || n.shipment === b));
    expect(answered.length).toBe(2);
    // each answer names its own file
    expect(answered.map((n) => n.shipment).sort()).toEqual([a, b].sort());
  });
});
