import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { actName, callsOnFile, dueFrom } from "@core/bank";
import { collectionStepsWords, recordGuaranteeWords } from "@core/bank-words";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { Doc, State } from "@core/types";

// The documents a collection calls for, as they stand on the file (bank.ts callsOnFile): the bank's lists and counts,
// and the seller's, read them from one place (RUN-PLAN D183). And the collecting bank's words for its steps
// (bank-words.ts collectionStepsWords), which its page lays out.

const AT = "2026-10-01T09:00:00.000Z", FILE = "SF-26-0415";
const seller = { org: "siam", person: "p-somchai" }, bank = { org: "severny", person: "p-romanova" };
let st: State, now = Date.parse(AT);
const file = () => st.shipments.find((s) => s.id === FILE)!;
const itemOf = (t: string) => file().checklist.find((i) => i.type === t)!;
const collect = (collection: "dp" | "da") => {
  Object.assign(file(), { payment: "cad", collection, collecting: undefined, order: { org: "siam", answer: "accepted", at: AT, by: "p-somchai" } });
  for (const r of st.reviews) if (r.shipment === FILE) r.state = "done" as never;
};

beforeEach(() => { resetEnv(); now = Date.parse(AT); setEnv({ now: () => now } as never); st = seed(AT); setEnv({ fabricate: false }); });

describe("what a collection calls for, as it stands on the file", () => {
  it("each asked document with its checklist item, in once checked; a bill of exchange added unasked, in once on the file", () => {
    collect("dp");
    const before = callsOnFile(st, file());
    expect(before.every((c) => !!c.item)).toBe(true);
    for (const c of before) expect(c.in).toBe(c.item!.state === "checked");
    expect(before.find((c) => c.type === "INV")?.doc?.id).toBe(itemOf("INV").doc);
    expect(before.some((c) => c.type === "BOE")).toBe(false);
    // the seller draws a sight draft under D/P, which the collection doesn't ask for: it goes with the others
    const inv = st.docs[itemOf("INV").doc!];
    const boe = { ...inv, id: "d-boe-1", type: "BOE", supersedes: undefined } as Doc;
    st.docs[boe.id] = boe;
    file().docs.push(boe.id);
    const after = callsOnFile(st, file()).find((c) => c.type === "BOE");
    expect(after).toMatchObject({ type: "BOE", in: true, doc: { id: "d-boe-1" } });
    expect(after?.item).toBeUndefined();
  });

  it("the collecting bank's steps say what is in, and what it lists", () => {
    collect("dp");
    const w = collectionStepsWords(st, file(), "severny")!;
    expect(w.title.en).toBe("Documents against payment");
    const listed = callsOnFile(st, file());
    const inCount = listed.filter((c) => c.in).length;
    expect(w.docs.count?.en).toBe(inCount === listed.length ? expect.stringMatching(/^All \d+ documents are in\./) : `${inCount} of ${listed.length} documents are in. The collection instruction comes with them.`);
    // (when they reach it is its lead's to say, "as each comes in": never "with the last of them" under it; D519, M9 F99)
    expect(w.docs.hint.en).toMatch(/^The instruction lists: /);
    expect(`${w.docs.hint.en} ${w.docs.count?.en}`).not.toMatch(/with the last of them|reach you/);
    expect(w.docs.list).toHaveLength(listed.length);
    expect(w.present.name.en).toBe("Present them to Avtodetal Import for payment");
    // (the importer's answer is the bank's step that leads the file, never this card's: D421)
    expect(w).not.toHaveProperty("answer");
    expect(collectionStepsWords(st, file(), "siam")).toBeUndefined();
  });
});

describe("an accepted draft returned unpaid at maturity, the seller not calling for protest", () => {
  it("reads as returned, not protested (URC 522 Art. 26)", () => {
    collect("da");
    COMMANDS.answerCollection(st, bank, FILE, true, "QB-COL");
    COMMANDS.setCollectionTerms(st, seller, FILE, { file: { name: "collection-instruction.pdf", size: 48000 }, charges: "drawee", protest: false, onUnpaid: "hold", tenor: { days: 30, from: "bl" } });
    const set = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, set, "");
    COMMANDS.receiveOriginals(st, bank, FILE, set, "QB-IN");
    const x = (st.bankSets ?? []).find((y) => y.id === set)!, d = dueFrom(st, x);
    COMMANDS.sendAdvice(st, bank, FILE, set, undefined, { number: "ACC-1", currency: (d?.currency ?? "USD").toUpperCase(), total: d?.total ?? 1000 });
    COMMANDS.recordBankAct(st, bank, FILE, set, "accepted", "QB-ACC", "", [], { maturity: new Date(now + 30 * 864e5).toISOString() } as never);
    const w = collectionStepsWords(st, file(), "severny")!;
    expect(w.matures[0]?.en).toMatch(/^ · matures /);
    expect(w.draft?.fallsDue?.en).toMatch(/^It falls due on /);
    now += 31 * 864e5;
    // (past maturity it fell due, which the step in hand says: never "It falls due on …" under it, D468)
    expect(collectionStepsWords(st, file(), "severny")!.draft?.fallsDue).toBeUndefined();
    COMMANDS.recordBankAct(st, bank, FILE, set, "dishonoured", "QB-DSH");
    COMMANDS.recordBankAct(st, bank, FILE, set, "returned", "QB-RET");
    const acts = (st.bankSets ?? []).find((y) => y.id === set)!.acts!;
    expect(acts.find((a) => a.kind === "returned")?.protested).toBeUndefined();
    expect(actName(file(), "returned", acts).en).toBe("Accepted draft returned to the seller");
    expect(collectionStepsWords(st, file(), "severny")!.draft?.fallsDue).toBeUndefined();
  });
});

describe("the importer records its bank's shipping guarantee", () => {
  it("before a bank is named, the sentence still opens with a capital (the walks' text audit, M3)", () => {
    Object.assign(file(), { bank: undefined, agent: undefined });
    const w = recordGuaranteeWords(st, file());
    expect(w.body.en).toContain("original bill of lading. Your bank's shipping guarantee to the carrier lets the shipping agent issue the delivery order");
    expect(w.signTitle.en).toBe("Shipping guarantee from your bank");
  });
});
