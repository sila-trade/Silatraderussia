import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { brokerFiles, brokerNextStep, clientsOf } from "@core/broker-words";
import { fileList } from "@core/list-page";
import { liveFiles } from "@core/desk-card";
import { correctionAskWords, seenByOf, sharedWithWords } from "@core/file-words";
import { isOpen } from "@core/engine";
import { resetEnv } from "@core/env";
import { incotermChoices, incotermTitle } from "@core/incoterm-words";
import { questionTag } from "@core/item-words";
import { originalsRoute } from "@core/originals";
import { nthOf } from "@core/catalog";
import { buyerCarries, INCOTERMS } from "@core/incoterms";
import { seatWords } from "@core/org-words";
import { bankCredit, fromBank, openFor } from "@core/policy";
import { seed } from "@core/seed";
import type { Me, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// What the screens decided and said for themselves until 9 November, now in the rules core: the broker's desk card for
// each client file (broker-words.ts), what each Incoterms 2020 rule means on the new-shipment form (incoterm-words.ts),
// and what a seat is under its company's name in the header (org-words.ts).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
const OPEN = { mode: "sea" as const, country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg", codes: ["9403301100"], payment: "open" as const };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const seat = (org: string, ws: Me["ws"], person = Object.values(st.people).find((p) => p.org === org)!) => ({ ws, org: st.orgs[org], person });

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("the broker's desk", () => {
  it("lists the brokerage's client files and says each one's next step: who it waits for, and for how many documents", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...OPEN, share: false, broker: "tpartner" })) as string;
    const s = file(id);
    if (s.awaitingBroker) COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-orlov" }, id);
    expect(brokerFiles(st, "tpartner").map((x) => x.id)).toContain(id);
    expect(brokerFiles(st, "gorizont")).toEqual([]);
    // the importer is the brokerage's client, its file open on the client's card; and the file is live for both
    const client = clientsOf({ st, org: st.orgs.tpartner }, Date.parse(AT)).find((c) => c.id === "gorizont")!;
    expect(client.open.map((x) => x.id)).toContain(id);
    expect(openFor(st, file(id), "tpartner")).toBe(true);
    expect(liveFiles({ st, org: st.orgs.gorizont }).map((x) => x.id)).toContain(id);
    expect(liveFiles({ st, org: st.orgs.tpartner }).map((x) => x.id)).toContain(id);
    const next = brokerNextStep(file(id), st, "tpartner", Date.parse(AT));
    const others = file(id).checklist.filter((i) => i.owner !== "tpartner" && isOpen(i));
    expect(next.tone).toBe(others.length ? "neutral" : "warn");
    if (others.length) expect(next.text.en).toMatch(/^Waiting for \d+ documents? from \S/);
  });

  // manual run E1 again: the importer's file list archived a file whose declaration was approved and filed while its home
  // asked it to mark the goods released, and the broker's client card counted the same file past. Every reader of
  // whether a file is still open takes policy.ts openFor: the home lists, the file list, the client cards.
  it("holds a file open on every reader until its goods are released or it is cancelled", () => {
    const ids = ["approved", "filed", "released", "cancelled", "moving"].map((k) => {
      const id = COMMANDS.createShipment(st, imp, withProducts({ ...OPEN, share: false, broker: "tpartner" })) as string;
      const s = file(id);
      if (s.awaitingBroker) COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-orlov" }, id);
      if (k === "approved" || k === "filed" || k === "released") Object.assign(s.declaration, { state: k === "approved" ? "approved" : "filed", approvedAt: AT, ...(k !== "approved" ? { filedAt: AT, ref: "SVO-26-123" } : {}) });
      if (k === "released") s.declaration.release = { ref: "R-1", on: AT.slice(0, 10), by: "p-sokolova", org: "gorizont", at: AT };
      if (k === "cancelled") s.cancelled = { at: AT, by: "p-sokolova", reason: { en: "Opened by mistake" } };
      return [k, id] as const;
    });
    const want = (k: string) => k !== "released" && k !== "cancelled";
    const me = { st, org: st.orgs.gorizont, person: st.people["p-sokolova"], ws: "trade" } as unknown as Me;
    const list = fileList(st, st.shipments.filter((s) => s.importer === "gorizont"), me);
    const card = clientsOf({ st, org: st.orgs.tpartner }, Date.parse(AT)).find((c) => c.id === "gorizont")!;
    for (const [k, id] of ids) {
      expect([k, openFor(st, file(id), "gorizont")]).toEqual([k, want(k)]);
      expect([k, liveFiles({ st, org: st.orgs.gorizont }).some((x) => x.id === id)]).toEqual([k, want(k)]);
      expect([k, liveFiles({ st, org: st.orgs.tpartner }).some((x) => x.id === id)]).toEqual([k, want(k)]);
      expect([k, list.data.archived.has(id)]).toEqual([k, !want(k)]);
      expect([k, card.open.some((x) => x.id === id)]).toEqual([k, want(k)]);
    }
  });

  it("says what to fix and from whom, or that a body's ban holds the goods with nothing on the file to fix", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...OPEN, share: false, broker: "tpartner" })) as string;
    const s = file(id);
    const inv = s.checklist.find((i) => i.type === "INV")!;
    const wrong = { ...s, checklist: s.checklist.map((i) => i.key === inv.key ? { ...i, state: "needs_correction" as const } : i), checks: [] };
    expect(brokerNextStep(wrong, st, "tpartner")).toEqual({ text: { en: `Invoice to fix · ${st.orgs[inv.owner].short.en}` }, tone: "bad" });
    const banned = { ...s, checks: [{ key: "measures", state: "fail", label: { en: "" }, detail: { en: "" } }] } as unknown as typeof s;
    expect(brokerNextStep(banned, st, "tpartner")).toEqual({ text: { en: "Held: a body's ban covers the goods" }, tone: "bad" });
  });
});

describe("the Incoterms 2020 rules on the new-shipment form", () => {
  it("offers every rule for every transport, a sea rule by air or road saying which rule fits instead", () => {
    for (const m of ["sea", "air", "land"] as const) expect(incotermChoices(m).map((x) => x.k)).toEqual([...INCOTERMS]);
    const air = Object.fromEntries(incotermChoices("air").map((x) => [x.k, x.hint]));
    expect(air.FOB.en).toBe("The supplier loads the goods on the transport you book. A sea rule: FCA fits air transport");
    expect(air.CIF.en).toBe("The supplier pays the sea freight and the insurance to Russia. A sea rule: CIP fits air transport");
    const sea = Object.fromEntries(incotermChoices("sea").map((x) => [x.k, x.hint]));
    expect(sea.CFR).toEqual({ en: "The supplier pays the sea freight to Russia, and you insure the goods", ru: "Поставщик оплачивает морскую перевозку до России, а вы страхуете товары" });
    expect(sea.DDP.en).toBe("The supplier delivers to Russia, cleared and with the duty paid");
    // (said to the broker opening the file for its client: the client books and insures, the broker clears)
    const client = Object.fromEntries(incotermChoices("air", true).map((x) => [x.k, x.hint.en]));
    expect(client.EXW).toBe("The client collects the goods at the supplier's premises");
    expect(client.FOB).toBe("The supplier loads the goods on the transport the client books. A sea rule: FCA fits air transport");
    expect(client.CPT).toBe("The supplier pays the air freight to Russia, and the client insures the goods");
    expect(client.DAP).toBe("The supplier delivers to Russia, and you clear customs");
    expect(Object.fromEntries(incotermChoices("sea", true).map((x) => [x.k, x.hint.en])).FAS).toBe("The supplier places the goods alongside the ship the client books");
  });

  it("knows who books the main transport from the rule, however the document writes it", () => {
    expect(buyerCarries("FOB Shanghai")).toBe(true);
    expect(buyerCarries("exw")).toBe(true);
    expect(buyerCarries("CIF Saint Petersburg")).toBe(false);
    expect(buyerCarries("")).toBe(false);
    expect(buyerCarries("Free on board")).toBe(false);
  });
});

describe("a seat under its company's name", () => {
  it("names an importer and whether it is verified, a brokerage by its licence, an officer by their post", () => {
    expect(seatWords(seat("gorizont", "trade"))).toEqual({ en: "Importer · verified" });
    st.orgs.gorizont.verified = "pending" as never;
    expect(seatWords(seat("gorizont", "trade")).en).toBe("Importer");
    expect(seatWords(seat("tpartner", "broker"))).toEqual({ en: "Register of customs representatives · 0384/00" });
    const officer = Object.values(st.people).find((p) => p.org === "fts")!;
    expect(seatWords(seat("fts", "customs", { ...officer, post: "spb" })).en).toBe("Baltic customs post (electronic declaration centre)");
    expect(seatWords(seat("fts", "customs", { ...officer, post: undefined })).en).toBe("Pre-arrival desk · all posts");
    expect(seatWords(seat("ningbo", "trade")).en).toBe("Supplier");
  });
});

describe("a credit its bank issued", () => {
  it("is amended, never corrected: the bank's own credit, not one the importer uploaded, nor another document", () => {
    const bank = Object.values(st.orgs).find((o) => o.kind === "bank")!.id;
    st.docs["D-LC-BANK"] = { id: "D-LC-BANK", submittedBy: bank } as never;
    st.docs["D-LC-IMP"] = { id: "D-LC-IMP", submittedBy: "gorizont" } as never;
    expect(fromBank(st, "D-LC-BANK")).toBe(true);
    expect(fromBank(st, undefined)).toBe(false);
    expect(bankCredit(st, { type: "LC", doc: "D-LC-BANK" })).toBe(true);
    expect(bankCredit(st, { type: "LC", doc: "D-LC-IMP" })).toBe(false);
    expect(bankCredit(st, { type: "LC" })).toBe(false);
    expect(bankCredit(st, { type: "INV", doc: "D-LC-BANK" })).toBe(false);
  });
});

describe("who a document goes to as it is signed into the file", () => {
  it("names the parties that use the importer's own document; nothing for another party's", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...OPEN, share: false, broker: "tpartner" })) as string;
    if (file(id).awaitingBroker) COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-orlov" }, id);
    const mine = sharedWithWords(st, imp, file(id), "INV");
    expect(mine).toHaveLength(1);
    expect(mine[0].label).toEqual({ en: "Then seen by" });
    expect(mine[0].value.en).toContain(st.orgs.tpartner.short.en);
    expect(sharedWithWords(st, { org: "tpartner", person: "p-orlov" }, file(id), "INV")).toEqual([]);
    // a document nobody has yet is seen by nobody else
    expect(seenByOf(st, file(id), "NO-SUCH-DOC", imp)).toEqual([]);
  });
});

describe("how a paper bill's originals travel, as the file has it", () => {
  it("through the banks under a credit or a collection, else by courier or surrendered at origin as agreed", () => {
    expect(originalsRoute({ payment: "lc" }).en).toBe("Sent through the banks, under the file's payment terms");
    expect(originalsRoute({ payment: "cad", originals: { how: "telex" } as never }).en).toBe("Sent through the banks, under the file's payment terms");
    expect(originalsRoute({ payment: "open" })).toEqual({ en: "Sent by courier, as agreed on the file" });
    expect(originalsRoute({ payment: "advance", originals: { how: "telex" } as never }).en).toBe("Surrendered at origin (telex release), as agreed on the file");
  });
});

describe("small names the screens composed", () => {
  it("numbers a further supplier's document, titles a rule's help, and tags what customs or an agency asked for", () => {
    expect(nthOf({ en: "Commercial invoice" }, 2)).toEqual({ en: "Commercial invoice 2" });
    expect(incotermTitle("FOB")).toEqual({ en: "FOB (Incoterms 2020)" });
    const agency = Object.values(st.orgs).find((o) => o.kind === "agency")!;
    const s = { customs: { questions: [{ id: "q1", org: agency.id }, { id: "q2" }] } } as never;
    expect(questionTag(s, st, { question: "q1" })).toEqual({ en: `Requested by ${agency.short.en}` });
    expect(questionTag(s, st, { question: "q2" })).toEqual({ en: "Requested by customs" });
  });
});

describe("what returning a document for correction says", () => {
  it("names the sender who sees the reason, or the one returning it when it is its own document", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...OPEN, share: false })) as string;
    const inv = file(id).checklist.find((i) => i.type === "INV")!;
    const w = correctionAskWords(st, file(id), imp, inv);
    expect(w.kind).toBe("return");
    expect(w.hint.en).toMatch(/sees your reason on the checklist and sends a corrected version/);
    expect(w.hint.en).not.toMatch(/^You /);
    const own = file(id).checklist.find((i) => i.owner === imp.org)!;
    expect(correctionAskWords(st, file(id), imp, own).hint.en).toMatch(/^You see your reason/);
  });
});
