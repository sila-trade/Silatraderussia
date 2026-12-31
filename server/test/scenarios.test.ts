import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { FX_CBR, setRates } from "@core/tariff";
import { COMMANDS, type Entered, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { advancePending, awaitingOriginals, docsWithBank, dueFrom, heldBack } from "@core/bank";
import { POSTS } from "@core/catalog";
import { fromFiling, gateOf, isActionable, isOpen, waitsFor } from "@core/engine";
import { boxesToFill } from "@core/filing";
import { resetEnv, setEnv } from "@core/env";
import { planFor, type Plan } from "@core/plan";
import { canReceiveBills } from "@core/policy";
import { titleNext } from "@core/parties";
import { seed } from "@core/seed";
import type { Shipment, State } from "@core/types";
import { needsDoc, seesDoc, viewFor } from "@core/view";
import { billAtBank } from "@core/procedure";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// Every kind of import, walked from opening to the declaration through Sila's core, the way its parties work it: each
// document comes from its owner when practice asks for it. At every step, for every party on the file: nobody is asked
// for something before its time, nobody outside the sale and its banks sees the banks' papers or steps, and every
// party has a next step that says what to do when there is something for it to do.

const DAY = 86_400_000;
const AT = Date.parse("2026-10-01T09:00:00.000Z");
const iso = (t: number) => new Date(t).toISOString();
const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
const BANK_PAPERS = ["LC", "BOE", "PN", "GUARANTEE", "PAYREQ", "REMIT", "SETTLE", "DCA", "BANKREF"];
const PAID_PROOF = ["SETTLE", "REMIT"];

type Scenario = { name: string; d: Omit<NewShipment, "share" | "exporter" | "currency" | "post"> & Partial<NewShipment> };
const RICE = "1006302100", SALMON = "0303120000", LAMPS = "9405420039", TYRES = "4011100003";
const SCENARIOS: Scenario[] = [
  { name: "sea, letter of credit, paper bill, CIF, food", d: { mode: "sea", country: "IN", incoterm: "CIF Saint Petersburg", codes: [RICE], payment: "lc", billKind: "paper" } },
  { name: "sea, letter of credit, paper bill, FOB, importer's forwarder", d: { mode: "sea", country: "CN", incoterm: "FOB Ningbo", codes: [LAMPS], payment: "lc", billKind: "paper", forwarder: "severput" } },
  { name: "sea, letter of credit, sea waybill, CFR", d: { mode: "sea", country: "CN", incoterm: "CFR Saint Petersburg", codes: [LAMPS], payment: "lc", billKind: "swb" } },
  { name: "sea, documents against payment, paper bill, FOB, importer's forwarder", d: { mode: "sea", country: "IN", incoterm: "FOB Mundra", codes: [TYRES], payment: "cad", collection: "dp", billKind: "paper", forwarder: "severput" } },
  { name: "sea, documents against acceptance, sea waybill, CIF", d: { mode: "sea", country: "CN", incoterm: "CIF Saint Petersburg", codes: [LAMPS], payment: "cad", collection: "da", billKind: "swb" } },
  { name: "sea, open account, eBL, CIF", d: { mode: "sea", country: "CN", incoterm: "CIF Saint Petersburg", codes: [LAMPS], payment: "open", billKind: "ebl" } },
  { name: "sea, advance, paper bill, EXW, importer's forwarder, food", d: { mode: "sea", country: "IN", incoterm: "EXW Mundra", codes: [RICE], payment: "advance", billKind: "paper", forwarder: "severput" } },
  { name: "air, open account, CPT, conformity goods", d: { mode: "air", country: "CN", incoterm: "CPT Moscow", codes: [LAMPS], payment: "open" } },
  { name: "air, letter of credit, FCA, importer's forwarder, food", d: { mode: "air", country: "FO", incoterm: "FCA Torshavn", codes: [SALMON], payment: "lc", forwarder: "severput" } },
  // (Uzbekistan's trucks enter the Union at Kazakhstan's border and come on to a post inland in customs transit)
  { name: "land, documents against payment, DAP, CIS free-trade origin food", d: { mode: "land", country: "UZ", incoterm: "DAP Moscow", codes: [RICE], payment: "cad", collection: "dp", post: "lvovsky" } },
  { name: "land, advance, EXW, CIS free-trade origin", d: { mode: "land", country: "UZ", incoterm: "EXW Tashkent", codes: [TYRES], payment: "advance", post: "lvovsky", forwarder: "severput" } },
];

let st: State;
let now = AT;
const imp = { org: "gorizont", person: "p-sokolova" };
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

/** An eBL's title, carried as the parties carry it: each holder passes it to the next on the file's path (a bank, to
 * the importer once the goods have arrived), and the importer surrenders it for the delivery order. */
function walkTitle(id: string, n: number): string | undefined {
  const s = file(id);
  const e = s.docs.map((d) => st.docs[d]).find((d) => d?.ebl?.state === "active");
  if (!e?.ebl) return;
  const arrived = now >= Date.parse(s.eta ?? iso(now));
  try {
    if (e.ebl.holder === s.importer) {
      if (!arrived || !s.checklist.some((i) => i.type === "DO" && isOpen(i))) return;
      COMMANDS.surrenderEbl(st, actor(s.importer), id, e.id);
      // accepted by the agent or the line it went to
      const to = st.docs[e.id].ebl!.ask!.to;
      COMMANDS.answerSurrender(st, actor(to), id, e.id, true);
      return "eBL surrendered";
    }
    const to = titleNext(st, s, e.ebl, e.consignee).find((x) => x.expected)?.to;
    if (!to || (st.orgs[e.ebl.holder]?.kind === "bank" && to === s.importer && !arrived)) return;
    COMMANDS.transferEbl(st, actor(e.ebl.holder), id, e.id, to, `T-${n}`, "", true, iso(now + 60 * DAY));
    return "eBL passed on";
  } catch { return; }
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

/** The checks that hold at every step. */
function invariants(id: string, where: string) {
  const s = file(id);
  const problems: string[] = [];
  // 1. nobody is asked, on a request still open, for a document that waits for the credit
  for (const r of st.requests.filter((x) => x.shipment === id && x.state === "open"))
    for (const k of r.keys) {
      const it = s.checklist.find((i) => i.key === k);
      if (it && isOpen(it) && heldBack(st, s, it)) problems.push(`${r.to} asked for ${it.type} before the credit counts, or before the payment arrived`);
    }
  // 2. the banks' papers and steps reach nobody outside the sale and its banks (save the proof the goods were paid,
  // which the broker declares with: box 44, code 04023)
  const outside = [s.broker, s.forwarder, s.agent, s.line, "fts", "rsn", "rpn"].filter((x): x is string => !!x && !!st.orgs[x]);
  for (const org of outside) {
    const v = viewFor(st, org), x = v.shipments.find((y) => y.id === id);
    if (!x) continue;
    for (const d of x.docs) if (BANK_PAPERS.includes(v.docs[d]?.type ?? "") && !(org === s.broker && PAID_PROOF.includes(v.docs[d].type))) problems.push(`${org} sees a ${v.docs[d].type}`);
    if (x.checklist.some((i) => BANK_PAPERS.includes(i.type))) problems.push(`${org} sees a bank row`);
    if (x.events.some((e) => e.audience === "banks" || e.audience === "applicant")) problems.push(`${org} sees a banks' step`);
    if (v.requests.some((r) => r.shipment === id && st.orgs[r.to]?.kind === "bank" && r.to !== org)) problems.push(`${org} sees a bank's link`);
  }
  // 3. one request per party on the file (its one link, or its desk), besides a bank's exchange space
  const per = new Map<string, number>();
  for (const r of st.requests.filter((x) => x.shipment === id && !x.until)) per.set(r.to, (per.get(r.to) ?? 0) + 1);
  for (const [to, n] of per) if (n > 1) problems.push(`${to} has ${n} requests on the file`);
  // 4. customs' and the agencies' side reaches only the importer's side and the bodies
  for (const org of [s.exporter, s.forwarder, s.agent, s.line, s.bank].filter((x): x is string => !!x && !!st.orgs[x])) {
    const x = viewFor(st, org).shipments.find((y) => y.id === id);
    if (!x) continue;
    if (x.customs.reviewed || x.customs.views.length || x.customs.notes.length || x.agencies) problems.push(`${org} sees customs' or an agency's side`);
    if (x.customs.questions.some((q) => !x.checklist.some((i) => i.question === q.id && i.owner === org))) problems.push(`${org} sees a question asked of someone else`);
    if (x.events.some((e) => e.audience === "gov")) problems.push(`${org} sees a customs step`);
    if (x.declaration.preparedBy || x.declaration.approvedBy) problems.push(`${org} sees the declaration`);
  }
  // 5. every party on the file has a next step; one with something due now is told to act on it
  const parties = [s.importer, s.exporter, s.broker, s.forwarder].filter((x): x is string => !!x && !!st.orgs[x]);
  for (const org of parties) {
    const p = planOf(org, id);
    if (!p || !p.title.trim()) { problems.push(`${org} has no next step`); continue; }
    // (the delivery order against an original bill still with the importer's bank: issued once one is handed in)
    const owes = s.checklist.some((i) => i.owner === org && i.state === "to_submit" && isActionable(i, s, now) && !heldBack(st, s, i) && !waitsFor(i, s) && i.type !== "MANDATE"
      && gateOf(i) !== "release" && !fromFiling(i) && !(i.type === "DO" && billAtBank(st, s).length) && !(i.type === "CONTRACT" && docsWithBank(st, s)));
    if (owes && p.tone !== "do" && p.tone !== "fix") problems.push(`${org} owes a document but its step says "${p.title}"`);
    if (/e-mailed the request|sent the request today/i.test(p.body) && /^Waiting for /.test(p.title)) {
      const on = p.title.replace(/^Waiting for /, "").replace(/('s?)? (documents|to send .*)$/, "").replace(/'$/, "");
      const o = Object.values(st.orgs).find((x) => x.short.en === on);
      if (o && !st.requests.some((r) => r.shipment === id && r.to === o.id)) problems.push(`${org} is told a request went to ${on}, but none did`);
    }
  }
  return problems.map((x) => `${where}: ${x}`);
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

describe("every kind of import, walked through", () => {
  for (const sc of SCENARIOS) it(sc.name, () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ share: true, broker: "tpartner", exporter: "ningbo", currency: "USD", post: sc.d.mode === "air" ? "airport" : "spb", ...sc.d,
      etd: iso(AT + 10 * DAY), eta: iso(AT + (sc.d.mode === "sea" ? 30 : sc.d.mode === "air" ? 12 : 14) * DAY) }) as NewShipment) as string;
    // the broker's appointment for this shipment, signed as the file opens
    COMMANDS.appointBroker(st, imp, "tpartner", true, id);
    COMMANDS.acceptShipment(st, actor("tpartner"), id);
    const problems: string[] = [...invariants(id, "opened")];
    let n = 1;
    for (let round = 0; round < 60; round++) {
      const s = file(id);
      // the credit, once the proforma is in: the importer asks its bank, which issues it
      const lc = s.checklist.find((i) => i.type === "LC" && isOpen(i));
      const pf = s.checklist.find((i) => i.type === "PROFORMA");
      if (lc && (!pf || pf.doc)) {
        if (!s.bank) COMMANDS.shareWithBank(st, imp, id, "severny", pf?.doc ? [pf.doc] : [], [lc.key]);
        const it = file(id).checklist.find((i) => i.type === "LC")!;
        FORM.submitDocument(st, actor("severny"), id, it.key, { name: "lc.pdf", size: 1000, sha256: "ab".repeat(32) }, "link", undefined, entered(file(id), "LC", n++));
        problems.push(...invariants(id, "credit issued"));
        continue;
      }
      // a collection, once the deal stands: the importer names its bank, which takes the collection on, and the seller
      // gives its collection instruction, which its documents go with (URC 522 Art. 1(c), 4)
      if (s.payment === "cad" && pf?.doc && !s.bank) { COMMANDS.nameBank(st, imp, id, "severny"); COMMANDS.answerCollection(st, actor("severny"), id, true, `COL-${n++}`); problems.push(...invariants(id, "collecting bank")); continue; }
      if (s.payment === "cad" && s.bank && !s.collectionTerms) { COMMANDS.setCollectionTerms(st, actor("ningbo"), id, { file: { name: "collection-instruction.pdf", size: 48000 }, charges: "drawer", protest: false, onUnpaid: "hold", ...(s.collection === "da" ? { tenor: { days: 60, from: "sight" as const } } : {}) }); problems.push(...invariants(id, "collection instruction")); continue; }
      const t = walkTitle(id, n++);
      if (t) { problems.push(...invariants(id, t)); continue; }
      // paid in advance: once the importer's transfer confirmation is in, the seller confirms the money arrived
      if (advancePending(s) && s.checklist.some((i) => i.rule === "P-SETTLE" && !!i.doc)) { COMMANDS.confirmPayment(st, actor("ningbo"), id); problems.push(...invariants(id, "paid in advance")); continue; }
      const next = s.checklist.filter((i) => isOpen(i) && i.state === "to_submit" && i.owner !== "fts" && isActionable(i, s, now) && !heldBack(st, s, i)
        && i.type !== "MANDATE" && i.type !== "LC" && gateOf(i) !== "release" && !fromFiling(i) && !(i.type === "DO" && billAtBank(st, s).length));
      if (!next.length) {
        if (now < Date.parse(s.eta ?? iso(now))) { now = Date.parse(s.eta!) + DAY; problems.push(...invariants(id, "arrived")); continue; }
        // outside the banks, the original bills come to the importer by courier, and it records them in hand
        if (canReceiveBills(st, s, imp)) { COMMANDS.receiveBills(st, imp, id); problems.push(...invariants(id, "original bills in")); continue; }
        if (bankActs(id, n++)) { problems.push(...invariants(id, "documents released")); continue; }
        if (s.bankHold && !s.bankHold.released && !s.docs.some((d) => st.docs[d]?.ebl)) { COMMANDS.releaseGoods(st, actor(s.bankHold.bank), id, `REL-${n++}`); problems.push(...invariants(id, "bank released")); continue; }
        break;
      }
      // customs reviews the file once it has reached the post
      if (s.customs.reachedAt && !s.customs.reviewed) { COMMANDS.markReviewed(st, actor("fts"), id); problems.push(...invariants(id, "reviewed")); }
      // goods consigned to a bank: the importer settles, and the bank gives its release under its own reference
      if (s.bankHold && !s.bankHold.released && !s.docs.some((d) => st.docs[d]?.ebl) && now >= Date.parse(s.eta ?? iso(now))) { COMMANDS.releaseGoods(st, actor(s.bankHold.bank), id, `REL-${n++}`); problems.push(...invariants(id, "bank released")); continue; }
      const it = next[0];
      try { send(id, it.key, n++); } catch (e) { problems.push(`sending ${it.type} as ${it.owner}: ${(e as Error).message}`); it.state = "checked"; }
      problems.push(...invariants(id, `after ${it.type}`));
    }
    // the declaration: the importer sends its broker what it declares from, the broker prepares it, and the licensed
    // broker approves it once it has every document
    try {
      const unseen = file(id).checklist.filter((i) => i.doc && !seesDoc(st, file(id), "tpartner", i.doc) && needsDoc(st, file(id), "tpartner", i.doc)).map((i) => i.doc!);
      if (unseen.length) COMMANDS.releaseDocuments(st, imp, id, ["tpartner"], unseen);
      COMMANDS.prepareDeclaration(st, { org: "tpartner", person: "p-orlov" }, id);
      problems.push(...invariants(id, "prepared"));
      // what no document gives (by road the preliminary information's number, графа 44): the broker fills it in
      const fill = boxesToFill(st, file(id));
      if (fill.length) COMMANDS.stateDeclarationBoxes(st, { org: "tpartner", person: "p-orlov" }, id, { ...(fill.includes("preNo") ? { preNo: "RU/150126/000000001" } : {}), ...(fill.includes("wagons") ? { wagons: "52012345" } : {}), ...(fill.includes("entryPost") ? { entryPost: "10702030" } : {}) });
      COMMANDS.approveDeclaration(st, { org: "tpartner", person: "p-orlov" }, id);
      problems.push(...invariants(id, "approved"));
    } catch (e) { problems.push(`declaring: ${(e as Error).message}`); }
    if (!["approved", "filed"].includes(file(id).declaration.state)) problems.push(`not declared: ${file(id).declaration.state}`);
    // what the declaration went ahead with, as the broker and customs read it: never the sale's money
    for (const org of ["tpartner", "fts"]) {
      const x = viewFor(st, org).shipments.find((y) => y.id === id);
      // (the bank a waybill consigns the goods to, and its release, are the transport document's, which they read)
      const said = JSON.stringify((x?.wentAhead ?? []).map((w) => w.open.filter((o) => o.code !== "bank_release"))).match(/[^"]*(credit|collection|bank)[^"]*/i);
      if (said) problems.push(`${org} reads the banks in what the declaration went ahead with: ${said[0]}`);
    }
    // what is still open when nobody has anything left to send
    const left = file(id).checklist.filter((i) => isOpen(i) && gateOf(i) !== "release" && !fromFiling(i)).map((i) => `${i.type}(${i.owner}${i.state === "needs_correction" ? `, returned: ${i.reason?.en ?? ""}` : ""})`);
    if (left.length) problems.push(`left open: ${left.join(", ")}`);
    expect([...new Set(problems)]).toEqual([]);
  });
});
