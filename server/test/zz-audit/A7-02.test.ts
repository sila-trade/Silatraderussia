import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { FX_CBR, setRates } from "@core/tariff";
import { COMMANDS, type Entered, type NewShipment } from "@core/actions";
import { FORM } from "../form";
import { awaitingOriginals, dueFrom, heldBack } from "@core/bank";
import { POSTS } from "@core/catalog";
import { fromFiling, gateOf, isActionable, isOpen } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { planFor, type Plan } from "@core/plan";
import { canReceiveBills } from "@core/policy";
import { seed } from "@core/seed";
import type { Shipment, State } from "@core/types";
import { needsDoc, seesDoc, viewFor } from "@core/view";
import { billAtBank } from "@core/procedure";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { withProducts } from "../products";

// Every kind of import, walked from opening to the declaration through Sila's core, the way its parties work it: each
// document comes from its owner when practice asks for it. At every step, for every party on the file: nobody is asked
// for something before its time, nobody outside the sale and its banks sees the banks' papers or steps, and every
// party has a next step that says what to do when there is something for it to do.

const DAY = 86_400_000;
const AT = Date.parse("2026-10-01T09:00:00.000Z");
const iso = (t: number) => new Date(t).toISOString();
const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };

const LAMPS = "9405420039";

let st: State;
let now = AT;
const imp = { org: "yugstroy", person: "p-akuznetsov" };
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const personOf = (org: string) => Object.values(st.people).find((p) => p.org === org && !p.left)!;
const actor = (org: string) => ({ org, person: personOf(org).id });
const meFor = (org: string, v: State) => {
  const o = v.orgs[org];
  const ws = o.kind === "broker" ? "broker" : o.kind === "customs" ? "customs" : o.kind === "agency" ? "agency" : "trade";
  const p = Object.values(v.people).find((x) => x.org === org)!;
  return { ws, org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
};
const planOf = (org: string, id: string): Plan | undefined => {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id);
  return s ? planFor(s, meFor(org, v), now, words as never) : undefined;
};

/** What a document's sender states on it, as little as the product takes. */
function entered(s: Shipment, type: string, n: number): Entered {
  const lines = s.lines.map((l) => ({ ...l, desc: l.desc ?? { en: "Goods" }, qty: l.qty || 100, unit: l.unit || "kg", unitPrice: l.unitPrice || 10, value: (l.qty || 100) * (l.unitPrice || 10), netKg: l.netKg || 100, grossKg: l.grossKg || 110, packages: l.packages || 10, origin: l.origin || s.origin.country }));
  const base: Entered = { number: `${type}-${n}`, date: iso(now).slice(0, 10) } as Entered;
  if (type === "INV" || type === "PROFORMA") return { ...base, currency: "USD", incoterm: s.incoterm, lines } as Entered;
  // food's batch and expiry on the list, and the health certificate's reference to verify it: the law asks both
  if (type === "PL") return { ...base, lines: lines.map((l) => ({ ...l, batch: "B-1", expires: iso(now + 365 * DAY).slice(0, 10) })) } as Entered;
  if (type === "HEALTH") return { ...base, verifyRef: `V-${n}` } as Entered;
  // the transport document: the consignee as the terms of payment have it (to the shipper's order for a bill under the
  // banks, consigned to the importer's bank for a waybill under them, else the importer), loaded and bound for the file's
  // post, as the transport document names it (a waybill's airport, a consignment note's border post: engine.ts check "place")
  if (["BL", "EBL", "SWB", "AWB", "CMR"].includes(type)) {
    const banks = s.payment === "lc" || s.payment === "cad";
    const order = (type === "BL" || type === "EBL") && s.billKind !== "swb";
    const consignee = banks ? (order ? s.exporter : s.bank ?? s.importer) : s.importer;
    return { ...base, consignee, onBoard: iso(now).slice(0, 10), packages: lines.reduce((a, l) => a + l.packages, 0), grossKg: lines.reduce((a, l) => a + l.grossKg, 0), pod: POSTS[s.post].name.en, pol: "Origin" } as Entered;
  }
  if (type === "LC") return { ...base, currency: "USD", total: 1_000_000, latestShipment: iso(now + 30 * DAY).slice(0, 10), validUntil: iso(now + 60 * DAY).slice(0, 10), availableWith: "Any bank" } as Entered;
  return base;
}


/** An eBL is issued in Sila, never uploaded: the supplier names the line where the bill is its own, the line or
 * forwarder drafts it, the supplier approves the draft, and it is issued to the supplier. */
function issueEbl(id: string, key: string, n: number) {
  const s = file(id);
  if (file(id).checklist.find((i) => i.key === key)!.owner === s.exporter) COMMANDS.askLine(st, actor(s.exporter), id, "pearl");
  const by = actor(file(id).checklist.find((i) => i.key === key)!.owner);
  COMMANDS.startBl(st, by, id, "form");
  COMMANDS.saveBl(st, by, id, { number: `EBL-${n}`, booking: `BK-${n}`, vessel: "MSC Aurora", voyage: "V1", pol: "Origin", onBoard: iso(now), eta: iso(now + 20 * DAY),
    goods: [{ desc: "Goods", packages: 10, kind: "cartons", grossKg: 110, cbm: 2, hs: s.lines[0]?.hs.slice(0, 6) ?? "940542" }], containers: [{ no: "TCLU1234568", seal: "S1" }] });
  COMMANDS.sendBlForCheck(st, by, id);
  COMMANDS.answerBl(st, actor(s.exporter), id, true);
  COMMANDS.issueBl(st, by, id, "ebl", true);
}

/** The party that sends an item: its owner, on its link or in its workspace. */
function send(id: string, key: string, n: number) {
  const s = file(id), it = s.checklist.find((i) => i.key === key)!;
  if ((it.type === "BL" || it.type === "EBL") && s.billKind === "ebl") return issueEbl(id, key, n);
  const o = st.orgs[it.owner];
  FORM.submitDocument(st, actor(it.owner), id, key, { name: `${it.type}.pdf`, size: 1000, sha256: n.toString(16).padStart(64, "0") }, o.member ? "member" : "link", undefined, entered(s, it.type, n));
}


/**
 * The importer's bank, once nothing else moves: under a credit it takes in the originals presented to it, honours them
 * and, once the importer has settled, releases them; under a collection it presents them to the importer, which pays or
 * accepts the draft, and releases them (URC 522 Art. 5–7). Whether it did anything.
 */
function bankActs(id: string, n: number): boolean {
  const s = file(id);
  if ((s.payment !== "lc" && s.payment !== "cad") || !s.bank) return false;
  let did = false;
  for (const set of (st.bankSets ?? []).filter((x) => x.shipment === id && x.to === s.bank && !x.replacedBy && !x.acts?.some((a) => a.kind === "released" || a.kind === "accepted"))) {
    if (awaitingOriginals(set)) COMMANDS.receiveOriginals(st, actor(s.bank), id, set.id, "IN-1");
    if (s.payment === "lc") {
      COMMANDS.recordBankAct(st, actor(s.bank), id, set.id, "complying", `C-${n}`);
      COMMANDS.recordBankAct(st, actor(s.bank), id, set.id, "released", `R-${n}`);
    } else {
      const d = dueFrom(st, set);
      COMMANDS.sendAdvice(st, actor(s.bank), id, set.id, { name: "advice.pdf", size: 10 }, { number: `ADV-${n}`, currency: (d?.currency ?? "USD").toUpperCase(), total: d?.total ?? 1000 });
      COMMANDS.honourCollection(st, imp, id, set.id);
      if (s.collection === "da") COMMANDS.recordBankAct(st, actor(s.bank), id, set.id, "accepted", `A-${n}`, "", [], { maturity: iso(now + 60 * DAY) });
      else COMMANDS.recordBankAct(st, actor(s.bank), id, set.id, "released", `R-${n}`);
    }
    did = true;
  }
  return did;
}

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setRates({ USD: 80, EUR: 92 }, { date: "2026-10-01", source: FX_CBR }); now = AT; setEnv({ fabricate: false, now: () => now }); st = seed(iso(AT)); st.orgs.severny.verified = "verified"; });


function walk(id: string, until: (s: Shipment) => boolean, problems: string[]) {
  let n = 100;
  for (let round = 0; round < 60; round++) {
    const s = file(id);
    if (until(s)) return;
    const pf = s.checklist.find((i) => i.type === "PROFORMA");
    if (s.payment === "cad" && pf?.doc && !s.bank) { COMMANDS.nameBank(st, imp, id, "severny"); COMMANDS.answerCollection(st, actor("severny"), id, true, `COL-${n++}`); continue; }
    if (s.payment === "cad" && s.bank && !s.collectionTerms) { COMMANDS.setCollectionTerms(st, actor("ningbo"), id, { file: { name: "collection-instruction.pdf", size: 48000 }, charges: "drawer", protest: false, onUnpaid: "hold", ...(s.collection === "da" ? { tenor: { days: 60, from: "sight" as const } } : {}) }); continue; }
    const next = s.checklist.filter((i) => isOpen(i) && i.state === "to_submit" && i.owner !== "fts" && isActionable(i, s, now) && !heldBack(st, s, i)
      && i.type !== "MANDATE" && i.type !== "LC" && gateOf(i) !== "release" && !fromFiling(i) && !(i.type === "DO" && billAtBank(st, s).length));
    if (!next.length) {
      if (now < Date.parse(s.eta ?? iso(now))) { now = Date.parse(s.eta!) + DAY; continue; }
      if (canReceiveBills(st, s, imp)) { COMMANDS.receiveBills(st, imp, id); continue; }
      if (bankActs(id, n++)) continue;
      return;
    }
    const it = next[0];
    try { send(id, it.key, n++); } catch (e) { problems.push(`sending ${it.type} as ${it.owner}: ${(e as Error).message}`); it.state = "checked"; }
  }
}

// A7-02: the importer replaces its customs representative (correctDetails → acceptShipment) after the first
// representative's clerk prepared the declaration. The new representative inherits the other company's draft:
// told to approve it, and its signatory approves a declaration prepared by another company's person.
// The product's own rule (brokerOff, actions.ts): "the declaration its people prepared was an act under the
// appointment: it doesn't pass to the next broker". ТК ЕАЭС ст. 405: the representative acts under its own contract.
describe("A7-02 broker replaced mid-file keeps the old broker's draft declaration", () => {
  it("D/A collection by sea: tpartner prepared, the importer moves the file to deklarant", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ share: true, broker: "tpartner", exporter: "ningbo", currency: "USD", post: "spb", mode: "sea", country: "CN", incoterm: "CIF Saint Petersburg", codes: [LAMPS], payment: "cad", collection: "da", billKind: "paper",
      etd: iso(AT + 10 * DAY), eta: iso(AT + 30 * DAY) }) as NewShipment) as string;
    COMMANDS.appointBroker(st, imp, "tpartner", true, id);
    COMMANDS.acceptShipment(st, actor("tpartner"), id);
    walk(id, () => false, []);
    const unseen = file(id).checklist.filter((i) => i.doc && !seesDoc(st, file(id), "tpartner", i.doc) && needsDoc(st, file(id), "tpartner", i.doc)).map((i) => i.doc!);
    if (unseen.length) COMMANDS.releaseDocuments(st, imp, id, ["tpartner"], unseen);
    COMMANDS.prepareDeclaration(st, { org: "tpartner", person: "p-orlov" }, id);
    expect(file(id).declaration.state).toBe("draft");
    // the importer names another representative, which accepts the file
    COMMANDS.correctDetails(st, imp, id, { broker: "deklarant" });
    COMMANDS.acceptShipment(st, actor("deklarant"), id);
    expect(file(id).broker).toBe("deklarant");
    // the draft prepared by tpartner's person does not pass to deklarant
    expect(file(id).declaration.state).toBe("not_ready");
    expect(file(id).declaration.preparedBy).toBeUndefined();
    // and deklarant is not told to approve a declaration it never prepared
    expect(planOf("deklarant", id)?.title).not.toMatch(/^Approve the (customs )?declaration/);
    // nor can its signatory approve another company's draft once it has the documents
    const un2 = file(id).checklist.filter((i) => i.doc && !seesDoc(st, file(id), "deklarant", i.doc) && needsDoc(st, file(id), "deklarant", i.doc)).map((i) => i.doc!);
    if (un2.length) COMMANDS.releaseDocuments(st, imp, id, ["deklarant"], un2);
    let approvedByOther = false;
    try { COMMANDS.approveDeclaration(st, { org: "deklarant", person: "p-belov" }, id); approvedByOther = st.people[file(id).declaration.preparedBy as string]?.org === "tpartner"; } catch { /* refused: as it should be */ }
    expect(approvedByOther).toBe(false);
  });
});
