import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { financingWords } from "@core/acts-words";
import { anotherBankFor } from "@core/policy";
import { originalsOwed } from "@core/originals";
import { resetEnv, setEnv } from "@core/env";
import { planFor } from "@core/plan";
import { seed } from "@core/seed";
import { ACTS } from "@core/workflow/acts";
import { actMsg } from "@core/workflow/act-words";
import { renderBi } from "@core/msg";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { ownFilePage } from "@core/own-page";
import { withProducts } from "./products";




// The bank financing the goods (docs/build/READY-PLAN.md step 4), one choice beside the payment through the banks: an
// import loan to post-finance the documents (post-financing, the Russian banks' practice). The importer asks; the bank decides under its own reference (or the importer
// records the bank's decision from its letter).

const AT = "2026-10-01T09:00:00.000Z";
const FILE = "SF-26-0415";
const imp = { org: "kap", person: "p-kap" }, seller = { org: "siam", person: "p-somchai" }, bank = { org: "severny", person: "p-romanova" };
let st: State;
const file = (id = FILE) => st.shipments.find((s) => s.id === id)!;
const itemOf = (type: string) => file().checklist.find((i) => i.type === type)!;
// the financing chosen as the file opened (it stays fixed after: the owner, 3 November)
const financed = (kind: "trust_receipt") => { file().financing = { kind, at: AT, by: "p-kap" }; };
const code = (f: () => unknown) => { try { f(); return "none"; } catch (e) { return (e as { code?: string }).code; } };
const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
function planOf(org: string, id = FILE) {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
  const me = { ws: o.kind === "broker" ? "broker" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
  return planFor(s, me, Date.parse(AT), words as never);
}


beforeEach(() => { resetEnv(); st = seed(AT); setEnv({ fabricate: false }); });

describe("financing by the importer's bank", () => {
  // what the importer's file asks of it about the financing is on the tab that asks it: its file said "If it has approved
  // it already, add its approval letter here" over an overview whose only card for it sat on the Documents tab (manual run
  // E7). The card is drawn under the step while it carries an act of the importer's, its record on Documents once decided.
  it("the importer's financing card is under its step while it acts on it, on Documents once decided", () => {
    financed("trust_receipt");
    const tabOf = () => { const v = viewFor(st, "kap"), s = v.shipments.find((x) => x.id === FILE)!, pg = ownFilePage(v, s, "kap", imp);
      return (Object.keys(pg) as (keyof typeof pg)[]).filter((t) => pg[t].some((b) => b.id === "the financing" && b.shown)); };
    expect(tabOf()).toEqual(["overview"]);
    COMMANDS.answerFinancing(st, bank, FILE, true, "QB-TR-2610", "2027-01-29");
    expect(tabOf()).toEqual(["documents"]);
  });

  it("honoured, the bank is asked for its drawdown request by that name (B6, 8 Nov: not \"Send your request\")", () => {
    financed("trust_receipt");
    COMMANDS.answerFinancing(st, bank, FILE, true, "QB-TR-2610", "2027-01-29");
    const set = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, set, "");
    COMMANDS.receiveOriginals(st, bank, FILE, set, "QB-IN-1");
    COMMANDS.recordBankAct(st, bank, FILE, set, "complying", "QB-EX-1");
    expect(planOf("severny")?.primary).toMatchObject({ kind: "link", label: "Send the drawdown request" });
  });

  it("declined under the bank's reference: every line gives it, the key fact says it, another bank only while none is bound (B1)", () => {
    financed("trust_receipt");
    COMMANDS.answerFinancing(st, bank, FILE, false, "QB-FIN-0877", undefined, "No import loan on this facility.");
    // the reference the bank gave is on the history, the importer's notice and the card, as a declined credit's is
    expect(file().events.at(-1)?.action.en).toBe("Severny Kapital Bank declined an import loan to post-finance the documents (QB-FIN-0877): No import loan on this facility.");
    expect(st.notices.find((n) => n.org === "kap" && /declines the financing/.test(n.title.en))?.body.en).toBe("Reference QB-FIN-0877: No import loan on this facility. You settle with the bank yourselves.");
    expect(financingWords(st, file(), "kap").where?.en).toBe("Declined by Severny Kapital Bank (QB-FIN-0877): No import loan on this facility.");
    // said to the bank, its own decision is its own
    expect(financingWords(st, file(), "severny").where?.en).toBe("You declined it (QB-FIN-0877): No import loan on this facility.");
    // the file's key fact says where it stands, not only what was asked
    expect(financingWords(st, file(), "kap").fact?.en).toBe("Import loan (post-financing) · declined by Severny Kapital Bank");
    // the credit Severny issued binds it (UCP 600 Art. 7(b)): no other bank is offered, and naming one says why
    expect(anotherBankFor(st, file(), imp)).toBeUndefined();
    st.orgs.volgacredit = { ...st.orgs.severny, id: "volgacredit", email: "tf@volgacredit.com", name: { en: "Volga Credit Bank" }, short: { en: "Volga Credit Bank" } };
    expect(code(() => COMMANDS.nameBank(st, imp, FILE, "volgacredit"))).toBe("credit_issued");
    // before the credit is issued, with the request still out with Severny: asked afresh of another bank, the first withdrawn
    const lc = itemOf("LC"); file().docs = file().docs.filter((id) => id !== lc.doc); delete lc.doc; lc.state = "to_submit";
    expect(anotherBankFor(st, file(), imp)).toBe("ask");
    // with no request out, a bank is simply named
    lc.owner = "kap";
    expect(anotherBankFor(st, file(), imp)).toBe("name");
  });

  it("granted: the key fact gives the bank's reference", () => {
    financed("trust_receipt");
    expect(financingWords(st, file(), "kap").fact?.en).toBe("Import loan (post-financing)");
    COMMANDS.answerFinancing(st, bank, FILE, true, "QB-TR-2610", "2027-01-29");
    expect(financingWords(st, file(), "kap").fact?.en).toBe("Import loan (post-financing) · granted by Severny Kapital Bank (QB-TR-2610)");
    expect(financingWords(st, file(), "severny").where?.en).toBe("You granted it, reference QB-TR-2610, repaid by 29 Jan 2027.");
  });

  it("under a collection, the bank named decides the financing before it takes the collection on", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "TH", post: "spb", exporter: "siam", currency: "USD", incoterm: "FOB Bangkok",
      codes: ["9405420039"], share: false, billKind: "paper", payment: "cad", collection: "dp", financing: "trust_receipt" }) as NewShipment) as string;
    COMMANDS.nameBank(st, imp, id, "severny");
    expect(planOf("severny", id)).toMatchObject({ tone: "do", title: "Grant or decline the financing Avtodetal Import asked for" });
    const desk = { org: "severny", person: Object.values(st.people).find((p) => p.org === "severny")!.id };
    COMMANDS.answerFinancing(st, desk, id, true, "QB-TR-C", "2027-05-01");
    expect(planOf("severny", id)).toMatchObject({ tone: "do", title: "Handle the collection, or decline it" });
  });

  it("under a collection, the seller with its documents in waits on the bank taking the collection on", () => {
    Object.assign(file(), { payment: "cad", collection: "da", collecting: undefined, order: { org: "siam", answer: "accepted", at: AT, by: "p-somchai" } });
    for (const i of file().checklist) if (i.owner === "siam" && i.state !== "checked") Object.assign(i, { state: "checked" });
    // (what Sila read with low confidence, confirmed)
    for (const r of st.reviews) if (r.shipment === FILE) r.state = "done" as never;
    COMMANDS.setCollectionTerms(st, seller, FILE, { file: { name: "collection-instruction.pdf", size: 48000 }, charges: "drawee", protest: true, onUnpaid: "hold", tenor: { days: 30, from: "bl" } });
    expect(planOf("siam")?.body).toMatch(/^Your documents are in\. They go to it for collection once it agrees to handle it, and it presents them to Avtodetal Import for acceptance of your draft\.$/);
  });

  it("under a collection with no bank named yet, the seller's documents wait on the bank the importer names, never 'the importer takes it from here' (B2)", () => {
    Object.assign(file(), { payment: "cad", collection: "da", bank: undefined, collecting: undefined, order: { org: "siam", answer: "accepted", at: AT, by: "p-somchai" } });
    for (const i of file().checklist) if (i.owner === "siam" && i.state !== "checked") Object.assign(i, { state: "checked" });
    for (const r of st.reviews) if (r.shipment === FILE) r.state = "done" as never;
    // the bill is in: its originals go through the bank, never by courier to the buyer before one is named
    expect(itemOf("BL").doc).toBeTruthy();
    expect(originalsOwed(st, file(), "siam")).toBeUndefined();
    expect(planOf("siam")?.body).toBe("Your documents are in. They go for collection, with your collection instruction, to the bank it names, once that bank agrees to handle it, and the bank presents them to it for acceptance of your draft.");
    // the importer's lead is naming its bank, the one the documents go to
    expect(planOf("kap")?.title).toBe("Name your bank for the collection");
    // and its act at the bank names what it does there: under D/A it accepts the draft, it doesn't "settle"
    const settle = { act: ACTS.find((a) => a.id === "bank.settle")!, org: "kap", state: "open", on: [] } as never;
    const named = { ...file(), bank: "severny" };
    expect(renderBi(actMsg(named, settle, "do", st), { st, s: named, viewer: "kap" }).en).toBe(`Accept the draft at ${st.orgs.severny.short.en} to receive the documents`);
  });

});
