import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { stage } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { filingDocs, originalsOf } from "@core/filing";
import { govNeeds } from "@core/gov";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { CUSTOMS, docsOn, seesDoc, toRelease, viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { scenarioState } from "../src/core/fixtures";
import { withProducts } from "./products";

// Customs and each agency get the documents they use under Russia's import procedure, and nothing else: not the credit
// or the bank's papers, not the agent's charges. They see the rest only when it answers a question they asked.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
const BANK = { name: "Severny Kapital Bank", email: "tf@severny.example", country: "RU" };
// rice from India, paid by a letter of credit: plant quarantine control (Rosselkhoznadzor)
const RICE = { mode: "sea" as const, country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB India", codes: ["1006302100"], payment: "lc" as const };
let st: State;
// the broker takes on the shipment its client asked it to clear
const take = (id: string) => { const s = st.shipments.find((x) => x.id === id)!; if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, { org: s.awaitingBroker, person: Object.values(st.people).find((p) => p.org === s.awaitingBroker && !p.left)!.id }, id); return id; };
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const supplier = { org: "ningbo", person: "p-chen" };

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

/** the supplier's proforma invoice, which the credit is applied for with (bank.ts creditWaitsForSale) */
const piIn = (id: string) => {
  const pi = st.shipments.find((x) => x.id === id)!.checklist.find((i) => i.type === "PROFORMA");
  if (pi && !pi.doc) FORM.submitDocument(st, { org: pi.owner, person: Object.values(st.people).find((p) => p.org === pi.owner)!.id }, id, pi.key, { name: "pi.pdf", size: 1000 }, "link");
};
function opened(types = ["INV", "PL", "PHYTO"]) {
  const id = take(COMMANDS.createShipment(st, imp, withProducts({ ...RICE, share: false, broker: "tpartner", forwarder: "severput" })) as string);
  const lc = file(id).checklist.find((i) => i.type === "LC")!;
  piIn(id);
  COMMANDS.shareWithBank(st, imp, id, BANK, [], [lc.key]);
  const bank = Object.values(st.orgs).find((o) => o.kind === "bank" && o.email === BANK.email)!;
  FORM.submitDocument(st, { org: bank.id, person: `p-${bank.id}` }, id, lc.key, { name: "lc.pdf", size: 1000 }, "link");
  for (const t of types) {
    const it = file(id).checklist.find((i) => i.type === t);
    if (it) FORM.submitDocument(st, supplier, id, it.key, { name: `${t}.pdf`, size: 1000 }, "link");
  }
  const doc = (t: string) => file(id).checklist.find((i) => i.type === t)!.doc!;
  return { id, doc };
}

describe("what customs and the agencies get from a file", () => {
  it("customs uses the trade documents, never the credit; an agency its own certificates", () => {
    const { id, doc } = opened();
    const s = file(id);
    expect(govNeeds(st, s, CUSTOMS, doc("INV"))).toBe(true);
    expect(govNeeds(st, s, CUSTOMS, doc("LC"))).toBe(false);
    expect(govNeeds(st, s, "rsn", doc("PHYTO"))).toBe(true);
    expect(govNeeds(st, s, "rpn", doc("PHYTO"))).toBe(false);
    // the broker and the forwarder: whatever the importer releases
    expect(govNeeds(st, s, "tpartner", doc("LC"))).toBe(true);
  });

  it("sharing suggests to customs and the agencies only what each uses", () => {
    // (agencies on Sila: a later stage, off in the MVP)
    setEnv({ agencies: true, afterFiling: true });
    // (the phytosanitary certificate not in yet: with it, every document Rosselkhoznadzor uses would be in, and the file
    // would reach it before the goods ship)
    const { id, doc } = opened(["INV", "PL"]);
    COMMANDS.setShared(st, imp, id, true);
    const to = (d: string) => toRelease(st, file(id)).find((r) => r.doc === d)?.to ?? [];
    // customs from the commercial set; Rosselkhoznadzor once the goods ship
    expect(to(doc("INV"))).toContain(CUSTOMS);
    expect(to(doc("INV"))).not.toContain("rsn");
    const bl = file(id).checklist.find((i) => i.type === "BL")!;
    const by = bl.owner === supplier.org ? supplier : { org: bl.owner, person: Object.values(st.people).find((p) => p.org === bl.owner && !p.left)!.id };
    FORM.submitDocument(st, by, id, bl.key, { name: "bl.pdf", size: 1000 }, by === supplier ? "link" : "member", undefined, { number: "BL-1" });
    expect(to(doc("INV"))).toEqual(expect.arrayContaining([CUSTOMS, "rsn"]));
    expect(to(doc("LC"))).not.toContain(CUSTOMS);
    expect(to(doc("LC"))).not.toContain("rsn");
    const phyto = file(id).checklist.find((i) => i.type === "PHYTO")!;
    FORM.submitDocument(st, supplier, id, phyto.key, { name: "phyto.pdf", size: 1000 }, "link");
    expect(to(doc("PHYTO"))).toContain("rsn");
  });

  it("a release sends a government party only what it uses, and refuses one with nothing it uses", () => {
    const { id, doc } = opened();
    expect(() => COMMANDS.releaseDocuments(st, imp, id, [CUSTOMS], [doc("LC")])).toThrow(expect.objectContaining({ code: "not_used_by_gov" }));
    COMMANDS.releaseDocuments(st, imp, id, ["tpartner", CUSTOMS], [doc("INV"), doc("LC")]);
    // nobody gets what they have no use for: the broker doesn't declare from the credit
    expect(seesDoc(st, file(id), "tpartner", doc("LC"))).toBe(false);
    expect(seesDoc(st, file(id), "tpartner", doc("INV"))).toBe(true);
    expect(seesDoc(st, file(id), CUSTOMS, doc("INV"))).toBe(true);
    expect(seesDoc(st, file(id), CUSTOMS, doc("LC"))).toBe(false);
    // what customs is sent of the file: no credit, no checklist row for it
    const seen = viewFor(st, CUSTOMS).shipments.find((s) => s.id === id)!;
    expect(seen.checklist.some((i) => i.type === "LC" || i.type === "ARRIVAL")).toBe(false);
    expect(seen.docs).not.toContain(doc("LC"));
  });

  it("a release to customs from before the rule still doesn't show customs the credit", () => {
    const { id, doc } = opened();
    file(id).releases = [...(file(id).releases ?? []), { id: "RL-OLD", at: AT, org: "gorizont", by: "p-sokolova", to: [CUSTOMS], docs: [doc("LC")] }];
    expect(seesDoc(st, file(id), CUSTOMS, doc("LC"))).toBe(false);
  });

  it("the importer answers customs with a document not on the file yet: added, then sent with the answer (owner, 8 Nov, Y11)", () => {
    // (Y11: customs asked for the sales contract, which wasn't on the file; the answer could attach only what was)
    const { id, doc } = opened();
    COMMANDS.setShared(st, imp, id, true);
    COMMANDS.releaseDocuments(st, imp, id, [CUSTOMS], [doc("INV")]);
    const officer = { org: CUSTOMS, person: Object.values(st.people).find((p) => p.org === CUSTOMS)!.id };
    COMMANDS.askQuestion(st, officer, id, { en: "The sales contract, please" });
    const q = file(id).customs.questions.at(-1)!;
    const before = docsOn(file(id));
    FORM.addDocument(st, imp, id, "OTHER", { name: "sales-contract.pdf", size: 1000 });
    const added = docsOn(file(id)).find((d) => !before.includes(d))!;
    expect(added).toBeDefined();
    expect(seesDoc(st, file(id), CUSTOMS, added)).toBe(false);
    COMMANDS.replyQuestion(st, imp, id, q.id, { en: "Attached" }, added);
    expect(seesDoc(st, file(id), CUSTOMS, added)).toBe(true);
    expect(file(id).customs.questions.find((x) => x.id === q.id)!.state).toBe("answered");
  });

  it("an agency doesn't see the row of a question customs asked", () => {
    const { id, doc } = opened();
    COMMANDS.setShared(st, imp, id, true);
    COMMANDS.releaseDocuments(st, imp, id, [CUSTOMS], [doc("INV")]);
    COMMANDS.askQuestion(st, { org: CUSTOMS, person: Object.values(st.people).find((p) => p.org === CUSTOMS)!.id }, id, { en: "The freight invoice, please" }, "OTHER");
    const row = file(id).checklist.find((i) => i.question && i.type === "OTHER");
    expect(row).toBeDefined();
    expect(viewFor(st, CUSTOMS).shipments.find((s) => s.id === id)!.checklist.some((i) => i.key === row!.key)).toBe(true);
    const rsn = viewFor(st, "rsn").shipments.find((s) => s.id === id);
    if (rsn) expect(rsn.checklist.some((i) => i.key === row!.key)).toBe(false);
  });

  it("an agency's view isn't ready to declare while an item it doesn't see is still to come", () => {
    const { id } = opened();
    COMMANDS.setShared(st, imp, id, true);
    // everything in but the foreign trade contract, which Rosselkhoznadzor doesn't use (milled rice asks no document of
    // conformity at customs: the grain regulation's list names rice in the husk, Решение Коллегии ЕЭК № 20/2014)
    for (const i of file(id).checklist) if (i.type !== "CONTRACT") i.state = "checked";
    expect(file(id).checklist.some((i) => i.type === "CONTRACT" && i.state !== "checked")).toBe(true);
    const seen = viewFor(st, "rsn").shipments.find((s) => s.id === id)!;
    expect(seen.checklist.some((i) => i.type === "CONTRACT")).toBe(false);
    expect(stage(seen)).toBe("collecting");
    expect(stage(file(id))).toBe("collecting");
    // the browser makes the view again from the server's: it still isn't ready
    expect(stage(viewFor(viewFor(st, "rsn"), "rsn").shipments.find((s) => s.id === id)!)).toBe("collecting");
    // once it is in, nothing it doesn't see holds the file back (what it waits for then is the importer sending it on)
    for (const i of file(id).checklist) i.state = "checked";
    expect(viewFor(st, "rsn").shipments.find((s) => s.id === id)!.openElsewhere).toBeUndefined();
    expect(stage(file(id))).toBe("ready");
  });

  it("the documents to attach in the customs system are customs' only", () => {
    const { id } = opened();
    const types = filingDocs(st, file(id)).map((d) => d.type);
    expect(types).toEqual(expect.arrayContaining(["INV", "PL"]));
    expect(types).not.toContain("LC");
  });
});

describe("each document to attach on its own (M35, the owner's «Скачать документы»)", () => {
  it("is given as the file it came in; a record Sila made with no file of its own has none to give", () => {
    const all = scenarioState("demo");
    const rows = all.shipments.flatMap((s) => originalsOf(all, s));
    for (const r of rows) expect(r.sha256).toBe(r.doc.file!.sha256);
    const without = all.shipments.flatMap((s) => filingDocs(all, s)).filter((d) => !d.file?.sha256);
    expect(without.some((d) => d.type === "MANDATE")).toBe(true);
    for (const d of without) expect(rows.some((r) => r.doc.id === d.id)).toBe(false);
  });
});
