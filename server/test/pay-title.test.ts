import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { FX_CBR, setRates } from "@core/tariff";
import { COMMANDS, type Confirmed, type Entered, type NewShipment } from "@core/actions";
import { boxesToFill } from "@core/filing";
import { FORM } from "./form";
import { nextActs, presentationDue } from "@core/bank";
import { isActionable, isOpen } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { titleNext, acceptRulebook } from "@core/parties";
import { planFor, type Plan } from "@core/plan";
import { approveBlockers, billAtBank, prepareBlockers, refusals, submitBlockers } from "@core/procedure";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { docsOn, seesDoc, viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { originalsOwed } from "@core/originals";
import { withProducts } from "./products";

// Every way the goods are paid for, by every bill form by sea and by air and road, walked through Sila's commands. At each
// step: who sees which document; the documents go to the importer's bank by themselves with the last of them, once, only
// when due, and again only after a refusal is corrected; goods consigned to a bank wait for its release; an eBL passes
// through the banks and is surrendered only to a registered shipping agent (or the line when there is none); the delivery
// order comes after arrival; the declaration is prepared before it and approved against it; every party has a next step.

type Pay = "lc" | "dp" | "da" | "open" | "advance";
type Form = "paper" | "swb" | "ebl" | "air" | "land";
const PAYS: Record<Pay, Partial<NewShipment>> = { lc: { payment: "lc" }, dp: { payment: "cad", collection: "dp" }, da: { payment: "cad", collection: "da" }, open: { payment: "open" }, advance: { payment: "advance" } };
const FORMS: Record<Form, Partial<NewShipment>> = {
  paper: { mode: "sea", billKind: "paper", post: "spb", country: "CN", incoterm: "CIF Saint Petersburg" },
  swb: { mode: "sea", billKind: "swb", post: "spb", country: "CN", incoterm: "CIF Saint Petersburg" },
  ebl: { mode: "sea", billKind: "ebl", post: "spb", country: "CN", incoterm: "CFR Saint Petersburg" },
  air: { mode: "air", post: "airport", country: "CN", incoterm: "CIP Russia" },
  land: { mode: "land", post: "pogranichny", country: "CN", incoterm: "DAP Pogranichny" },
};
const DAY = 86_400_000, AT = Date.parse("2026-10-01T09:00:00.000Z"), ETA = AT + 30 * DAY;
const iso = (t: number) => new Date(t).toISOString();
const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
const BANK_PAPERS = ["LC", "BOE"], SELLERS = ["INV", "PL", "COO", "INSCERT", "BOE"], TRANSPORT = ["BL", "SWB", "EBL", "AWB", "CMR"];

let st: State, now = AT, n = 1, id = "", problems: string[] = [];
const file = () => st.shipments.find((x) => x.id === id)!;
const actor = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
const item = (type: string) => file().checklist.find((i) => i.type === type || (type === "BL" && TRANSPORT.includes(i.type)))!;
const sets = () => (st.bankSets ?? []).filter((x) => x.shipment === id);
const live = () => sets().filter((x) => !x.replacedBy);
const ebl = () => { const d = item("BL")?.doc; return d && st.docs[d].ebl ? st.docs[d] : undefined; };
const banks = () => file().payment === "lc" || file().payment === "cad";
const due = () => presentationDue(st, file(), iso(now));
const fail = (where: string, what: string) => problems.push(`${where}: ${what}`);
const refused = (f: () => void, code: string) => { try { f(); return `went through (expected ${code})`; } catch (e) { return (e as { code?: string }).code === code ? "" : `refused with ${(e as { code?: string }).code}, expected ${code}`; } };

function planOf(org: string): Plan | undefined {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id), o = v.orgs[org];
  if (!s) return undefined;
  const p = Object.values(v.people).find((x) => x.org === org)!;
  const me = { ws: o.kind === "broker" ? "broker" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
  return planFor(s, me, now, words as never);
}
const plan = (org: string, where: string, title: RegExp, tone?: Plan["tone"]) => {
  const p = planOf(org);
  if (!p || !title.test(p.title) || (tone && p.tone !== tone)) fail(where, `${org}'s step is "${p?.tone} | ${p?.title}", expected ${title}${tone ? ` (${tone})` : ""}`);
};

/** What each document's sender states on it. The transport document names the consignee as the payment has it. */
function entered(type: string): Entered {
  const s = file(), day = iso(now).slice(0, 10), base = { number: `${type}-${n}`, date: day } as Entered;
  const lines = s.lines.map((l) => ({ ...l, desc: l.desc ?? { en: "Lamps" }, qty: 100, unit: "pcs", unitPrice: 10, value: 1000, netKg: 100, grossKg: 110, packages: 10, origin: s.origin.country }));
  // (the invoice states the goods' origin, certified by the exporter: ТК ЕАЭС ст. 29, Решение Совета ЕЭК № 49 п. 23;
  // графы 31, 35 и 38 ДТ, Решение КТС № 257)
  // (and the shipping marks, with each line's packages and weights: then no packing list either)
  if (type === "INV") return { ...base, currency: "USD", incoterm: s.incoterm, lines, marks: "LAMPS / RUSSIA / 1-10" };
  if (type === "PROFORMA") return { ...base, currency: "USD", incoterm: s.incoterm, lines: lines.map((l) => ({ ...l, hs: "", origin: "", packages: 0, netKg: 0, grossKg: 0 })) };
  if (type === "PL") return { ...base, lines };
  if (TRANSPORT.includes(type)) return { ...base, consignee: !banks() ? s.importer : s.billKind === "paper" ? s.exporter : s.bank ?? s.importer, packages: 10, grossKg: 110, pol: "Origin", pod: "Russia" };
  if (type === "LC") return { ...base, currency: "USD", total: s.mode === "land" ? 500 : 100_000, latestShipment: iso(now + 30 * DAY).slice(0, 10), validUntil: iso(now + 60 * DAY).slice(0, 10), availableWith: "Any bank" };
  return base;
}
function send(type: string, confirmed?: Confirmed, by?: string) {
  const it = file().checklist.find((i) => (i.type === type || (type === "BL" && TRANSPORT.includes(i.type))) && isOpen(i))!;
  const o = by ?? it.owner;
  FORM.submitDocument(st, actor(o), id, it.key, { name: `${type}.pdf`, size: 1000, sha256: (n++).toString(16).padStart(64, "0") }, st.orgs[o].member ? "member" : "link", confirmed, entered(it.type));
}

/** What holds at every step. */
function check(where: string) {
  const s = file(), all = docsOn(s).map((d) => st.docs[d]), on = all.filter((d) => !all.some((x) => x.supersedes === d.id));
  const credit = on.some((d) => d.type === "LC"), bankOn = !!s.bank && (s.payment === "lc" ? credit : s.payment === "cad") && !s.bankSettled && !s.cancelled;
  for (const d of on) {
    // the credit and the draft stay between the sale's parties and their banks
    if (BANK_PAPERS.includes(d.type)) for (const o of ["tpartner", "gma", "pearl", "fts"]) if (seesDoc(st, s, o, d.id)) fail(where, `${o} sees the ${d.type}`);
    if (d.type === "LC" && !seesDoc(st, s, "ningbo", d.id)) fail(where, "the beneficiary doesn't see its credit");
    // the bank sees what the credit or the collection calls for as it comes in, and never anything before it is on the file
    const off = !s.bank || (s.payment === "lc" && !credit);
    if ([...SELLERS, ...TRANSPORT].includes(d.type) && (bankOn || off) && seesDoc(st, s, "severny", d.id) !== bankOn) fail(where, `severny ${bankOn ? "doesn't see" : "sees"} the ${d.type}`);
    if (d.type === "MANDATE" && seesDoc(st, s, "severny", d.id)) fail(where, "the bank sees the broker's appointment");
    // the shipping agent issues the delivery order: the sale's papers aren't its business
    if ([...SELLERS, "LC"].includes(d.type) && seesDoc(st, s, "gma", d.id)) fail(where, `the agent sees the ${d.type}`);
    // an eBL: its carrier and everyone who held it
    if (d.ebl) for (const o of new Set([d.ebl.carrier, ...d.ebl.steps.flatMap((x) => [x.by, x.to])])) if (!seesDoc(st, s, o, d.id)) fail(where, `${o} held the eBL but doesn't see it`);
  }
  // presented only to the importer's bank, by the seller, one set at a time; never without a bank to present to
  if (!banks() && sets().length) fail(where, "a set was presented without a credit or a collection");
  if (live().length > 1 || sets().some((x) => x.to !== "severny" || x.org !== "ningbo")) fail(where, `sets: ${sets().map((x) => `${x.org}>${x.to}`).join(", ")}`);
  // every party on the file has a next step; one with something to send now is told to; a bank with a decision to record too
  for (const org of [s.importer, s.exporter, s.broker!, s.bank, s.agent, s.line].filter((x): x is string => !!x)) {
    const p = planOf(org);
    if (!p?.title.trim()) { fail(where, `${org} has no next step`); continue; }
    // (not what Sila refuses from it yet: the delivery order before the eBL is surrendered to its issuer; nor the delivery
    // order against an original bill still with the importer's bank)
    const owes = s.checklist.some((i) => i.owner === org && isOpen(i) && isActionable(i, s, now) && i.type !== "MANDATE" && !refusals(submitBlockers(st, s, actor(org), i)).length && !(i.type === "DO" && billAtBank(st, s).length)) && !(org === s.exporter && s.payment === "lc" && !credit);
    if (owes && p.tone !== "do" && p.tone !== "fix") fail(where, `${org} owes a document but its step is "${p.title}"`);
    const decide = org === s.bank && live().some((x) => x.to === org && !x.acts?.length && nextActs(s, x, st.bankSets).length);
    // (the seller holding its eBL under a collection whose bank the importer hasn't named yet: it waits for that)
    if ((decide || ebl()?.ebl?.holder === org && ebl()!.ebl!.state === "active" && org !== s.importer && st.orgs[org]?.kind !== "bank" && !(s.payment === "cad" && !s.bank)) && p.tone !== "do") fail(where, `${org} has a step to take but its plan is "${p.title}"`);
  }
}

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); setRates({ USD: 80, EUR: 92 }, { date: "2026-10-01", source: FX_CBR }); // (the server's rate feed: no declaration is signed without it, DT-10)
   now = AT; n = 1; problems = []; setEnv({ fabricate: false, now: () => now });
  st = seed(iso(AT));
  // the importer's bank and the parties an eBL passes through are registered on Sila and accepted its eBL terms
  st.orgs.severny = { ...st.orgs.severny, member: true }; acceptRulebook(st.orgs.severny, "test", iso(AT));
  for (const o of ["gorizont", "ningbo", "pearl", "gma"]) acceptRulebook(st.orgs[o], "test", iso(AT));
});

describe("payment and title, every combination", () => {
  for (const pay of Object.keys(PAYS) as Pay[]) for (const form of Object.keys(FORMS) as Form[]) it(`${pay}, ${form}`, () => {
    const d = { ...PAYS[pay], ...FORMS[form] }, byBank = pay === "lc" || pay === "dp" || pay === "da";
    // by sea the shipping agent issues the delivery order; an eBL paid in advance names none (surrendered to the line); by
    // air the airport terminal hands the goods out on customs' notice of their release, by road the truck delivers
    const agent = d.mode === "sea" && !(pay === "advance" && form === "ebl");
    // a short credit (by road): Sila's pre-check holds the documents; the other credits are refused once, then corrected
    const short = pay === "lc" && form === "land", refuse = pay === "lc" && !short;
    // a waybill under a collection names the bank as consignee, so the bank is named first; a bill to order, after
    const bankFirst = (pay === "dp" || pay === "da") && ["swb", "air", "land"].includes(form);
    id = COMMANDS.createShipment(st, actor("gorizont"), withProducts({ share: true, broker: "tpartner", exporter: "ningbo", currency: "USD", codes: ["6907211000"], autoRelease: true, etd: iso(AT + 10 * DAY), eta: iso(ETA), ...d }) as NewShipment) as string;
    COMMANDS.appointBroker(st, actor("gorizont"), "tpartner", true, id);
    COMMANDS.acceptShipment(st, actor("tpartner"), id);
    check("opened");
    // by collection or on open account the deal comes first too: the seller's proforma, then its shipping documents
    if (pay === "dp" || pay === "da" || pay === "open") {
      // (the seller reads the order and accepts it before anything it sends)
      plan("ningbo", "opened", /^Accept or decline .* order$|^Accept the purchase order$/, "do");
      COMMANDS.answerOrder(st, actor("ningbo"), id, true);
      plan("ningbo", "order accepted", /^Send (your|the) proforma invoice$/, "do");
      plan("tpartner", "opened", /^Waiting for Ningbo Everbright Lighting's proforma invoice$|^Waiting for |once the goods/, "wait");
      if (bankFirst) { COMMANDS.nameBank(st, actor("gorizont"), id, "severny"); const r = refused(() => COMMANDS.setCollectionTerms(st, actor("ningbo"), id, { file: { name: "collection-instruction.pdf", size: 48000 }, charges: "drawer", protest: false, onUnpaid: "hold" }), "wait_for_proforma"); if (r) fail("before the proforma", `the collection instruction: ${r}`); }
      send("PROFORMA");
      check("proforma in");
    }
    if (pay === "lc") {
      send("PROFORMA");
      COMMANDS.shareWithBank(st, actor("gorizont"), id, "severny", [item("PROFORMA").doc!], [item("LC").key]);
      check("credit asked");
      send("LC");
      check("credit in");
    }
    // paid in advance: the proforma, the importer's transfer against it, and the seller's word that the money arrived
    if (pay === "advance") {
      send("PROFORMA");
      send("SETTLE");
      check("transfer sent");
      plan("ningbo", "transfer sent", /payment reached (you|your account)$/, "do");
      COMMANDS.confirmPayment(st, actor("ningbo"), id);
      check("paid in advance");
    }
    // a collection's bank takes it on as it is named (URC 522, Art. 1(c)); its documents go to it once it has
    const takeOn = () => { if (pay !== "lc") { plan("severny", "named", /^Handle the collection/, "do"); COMMANDS.answerCollection(st, actor("severny"), id, true, "QB-COL"); COMMANDS.setCollectionTerms(st, actor(file().exporter), id, { file: { name: "collection-instruction.pdf", size: 48000 }, charges: "drawer", protest: false, onUnpaid: "hold", ...(pay === "da" ? { tenor: { days: 60, from: "sight" as const } } : {}) }); } };
    if (bankFirst) { COMMANDS.nameBank(st, actor("gorizont"), id, "severny"); check("bank named"); takeOn(); }
    for (const t of SELLERS) if (file().checklist.some((i) => i.type === t && isOpen(i))) {
      send(t);
      if (sets().length) fail(t, "presented before the transport document");
      check(`after ${t}`);
    }
    // the transport document: a waybill or a bill sent in, or an eBL the line issues in Sila
    if (form === "ebl") {
      const pearl = actor("pearl");
      COMMANDS.askLine(st, actor("ningbo"), id, "pearl");
      COMMANDS.startBl(st, pearl, id, "form");
      COMMANDS.saveBl(st, pearl, id, { number: "PGL-1", booking: "BK-1", vessel: "MSC Aurora", voyage: "V1", pol: "Ningbo", onBoard: iso(now), eta: iso(ETA),
        goods: [{ desc: "Lamps", packages: 10, kind: "cartons", grossKg: 110, cbm: 2, hs: "940542" }], containers: [{ no: "TCLU1234568", seal: "S1" }] });
      COMMANDS.sendBlForCheck(st, pearl, id);
      COMMANDS.answerBl(st, actor("ningbo"), id, true);
      COMMANDS.issueBl(st, pearl, id, "ebl", true, agent ? "gma" : undefined);
    } else {
      send(item("BL").type, { dates: { etd: iso(now), eta: iso(ETA) }, ...(agent ? { agent: "gma" } : {}) });
    }
    check("transport in");
    // goods consigned to a bank: a waybill under the banks names it; a bill to order or an eBL to the bank's order holds them too
    const held = byBank && (form !== "paper" && !(form === "ebl" && pay !== "lc"));
    if (!!file().bankHold !== held) fail("transport in", `bank hold ${JSON.stringify(file().bankHold)}, expected ${held}`);
    if (byBank && !bankFirst && pay !== "lc") {
      // a collection with no bank named: nothing is presented until the importer names it, then everything at once
      if (sets().length || due()) fail("transport in", "presented before the bank was named");
      COMMANDS.nameBank(st, actor("gorizont"), id, "severny");
      check("bank named");
      if (sets().length) fail("bank named", "presented before the bank took the collection on");
      takeOn();
    }
    // under CIF and CIP the seller's insurance certificate is on the file, and goes with the documents to the bank
    const insured = /^(CIF|CIP)\b/.test(file().incoterm ?? "");
    if (insured !== file().checklist.some((i) => i.type === "INSCERT")) fail("opened", `insurance certificate on the file: ${!insured}, terms ${file().incoterm}`);
    // (no packing list: the invoice gives each line's packages and weights; and a certificate of origin only for goods the
    // tariff preference reaches: of a user country, on its list)
    const duty = file().checklist.some((i) => i.rule === "O-COO-A");
    const expected = ["INV", ...(duty ? ["COO"] : []), st.docs[item("BL").doc!].type, ...(insured ? ["INSCERT"] : []), ...(pay === "da" ? ["BOE"] : []), ...(pay !== "lc" ? ["COLLINS"] : [])].sort();
    if (short) {
      // Sila's pre-check finds the invoice over the credit: held for the seller to decide, never by anyone else
      if (sets().length || !due()?.held.some((r) => r.label.en === "Amount")) fail("short credit", "not held by the pre-check");
      plan("ningbo", "short credit", /^Sila found a problem before presenting to /, "fix");
      const r = refused(() => COMMANDS.presentAsTheyAre(st, actor("severny"), id), "not_seller");
      if (r) fail("short credit", `the bank presenting: ${r}`);
      COMMANDS.presentAsTheyAre(st, actor("ningbo"), id);
    }
    if (byBank) {
      const set = sets()[0];
      if (sets().length !== 1 || set.to !== "severny" || JSON.stringify(set.docs.map((x) => st.docs[x].type).sort()) !== JSON.stringify(expected)) fail("presented", `sets ${JSON.stringify(sets().map((x) => [x.to, x.docs.map((y) => st.docs[y].type)]))}, expected one of ${expected}`);
      if (!short && !file().events.some((e) => /are all in: (presented|sent for collection) to Severny Kapital Bank/.test(e.action.en))) fail("presented", "not presented by Sila with the last document");
      // the scans are in; the seller sends the originals, and the bank examines or presents them once it holds them; an
      // eBL goes on the register, never by courier: the set is received once the eBL reaches the bank (below)
      // (against acceptance the draft is the exception: a bill of exchange is signed, presented and protested on paper,
      // so it goes by courier beside the eBL, and the bank records it in hand; the owner, 6 November)
      if (form === "ebl" && pay === "da") {
        if (!originalsOwed(st, file())?.certs.includes("BOE")) fail("presented", "the draft isn't owed on paper");
        COMMANDS.sendSetOriginals(st, actor("ningbo"), id, set.id, "DHL", "DHL-1");
        plan("severny", "draft sent", /^Record the original bill of exchange received$|^Record the originals received$/, "do");
        COMMANDS.receiveOriginals(st, actor("severny"), id, set.id, "QB-IN-1");
        plan("severny", "draft in", /^Waiting for the eBL from Ningbo Everbright Lighting$|^Waiting for Ningbo Everbright Lighting to pass the eBL on to (the bank|you)$/, "wait");
      } else if (form === "ebl") {
        plan("severny", "presented", /^Waiting for the eBL from Ningbo Everbright Lighting$|^Waiting for Ningbo Everbright Lighting to pass the eBL on to (the bank|you)$/, "wait");
        const r = refused(() => COMMANDS.sendSetOriginals(st, actor("ningbo"), id, set.id, "DHL", "DHL-1"), "not_now");
        if (r) fail("presented", `originals sent by courier with an eBL: ${r}`);
      } else {
        plan("severny", "presented", /^Waiting for Ningbo Everbright Lighting's originals$|^The original documents are awaited$/, "wait");
        plan("ningbo", "presented", /^Send the originals to Severny Kapital Bank$/, "do");
        COMMANDS.sendSetOriginals(st, actor("ningbo"), id, set.id, "DHL", "DHL-1");
        plan("severny", "originals sent", /^Record the originals received$/, "do");
        COMMANDS.receiveOriginals(st, actor("severny"), id, set.id, "QB-IN-1");
        plan("severny", "originals in", pay === "lc" ? /^Examine the documents( presented)?$/ : /^Present the documents to Gorizont Trade$/, "do");
      }
    } else if (sets().length || due()) fail("transport in", "a presentation without the banks");
    // an eBL is issued to its shipper, and passes through the banks when they are paid through them
    if (form === "ebl") {
      const e = ebl()!;
      const next = titleNext(st, file(), e.ebl!, e.consignee).find((x) => x.expected)?.to;
      if (next !== (byBank ? "severny" : "gorizont")) fail("eBL issued", `title goes next to ${next}`);
      plan("ningbo", "eBL issued", /^Pass the eBL on( to the bank)?$|^Hand over the eBL to Gorizont Trade$/, "do");
      const r = refused(() => COMMANDS.surrenderEbl(st, actor("gorizont"), id, e.id), "not_holder");
      if (r) fail("eBL issued", `the importer surrendering: ${r}`);
      COMMANDS.endorseEbl(st, actor("ningbo"), id, e.id, true);
      if (ebl()!.ebl!.holder !== (byBank ? "severny" : "gorizont")) fail("eBL endorsed", `held by ${ebl()!.ebl!.holder}`);
      if (byBank) plan("severny", "eBL endorsed", pay === "lc" ? /^Examine the documents( presented)?$/ : /^Present the documents to Gorizont Trade$/, "do");
      check("eBL endorsed");
    }
    // the importer's own foreign trade contract, which the declaration is made from (ТК ЕАЭС ст. 108 п. 1 пп. 1), once
    // the supplier's invoice states the goods
    if (file().checklist.some((i) => i.type === "CONTRACT" && isOpen(i))) send("CONTRACT");
    // the broker prepares the declaration once everything it is made from is in, before the goods arrive and before any
    // bank's release; it is approved against the delivery order, after arrival
    // (the declaration is filed without the delivery order and before arrival, ТК ЕАЭС ст. 104, 114, by every mode; and
    // paid through the banks it doesn't wait for their release either: the importer, the party to the deal, declares on
    // the copies the file holds, ст. 83 п. 1 пп. 1, ст. 80 п. 6, ст. 108 п. 3)
    plan("tpartner", "all in", /^Approve and sign the (customs )?declaration$|^Complete the customs declaration: /, "do");
    if (refusals(prepareBlockers(st, file(), actor("tpartner"))).length) fail("all in", "the declaration can't be prepared");
    // nothing waits on the bank: preparing and approving go ahead while it still holds the documents or the goods
    if (prepareBlockers(st, file(), actor("tpartner")).some((b) => b.code === "bank_release")) fail("all in", "preparing waits on the bank");
    COMMANDS.prepareDeclaration(st, actor("tpartner"), id);
    const before = approveBlockers(st, file(), actor("tpartner")).map((b) => b.code);
    if (before.includes("no_delivery_order") || before.includes("not_arrived")) fail("prepared", `approval held for the delivery order or the arrival: ${before}`);
    if (before.includes("bank_documents") || before.includes("bank_release")) fail("prepared", `approval held for the bank's release: ${before}`);
    check("prepared");
    // a credit's documents refused once: they go again only once what the bank sent back is corrected
    if (refuse) {
      COMMANDS.recordBankAct(st, actor("severny"), id, sets()[0].id, "discrepant", "QB-D1", "Invoice doesn't state the credit number", [item("INV").doc!], { disposal: "holding" });
      if (item("INV").state !== "needs_correction" || due()) fail("refused", "the refusal didn't send the invoice back, or the set is due again");
      plan("ningbo", "refused", /^Correct the commercial invoice$|refused the documents|^Correct the refused documents/, "fix");
      FORM.addDocument(st, actor("ningbo"), id, "INSPECTION", { name: "insp.pdf", size: 10 }, { number: "INSP-0" });
      if (sets().length !== 1) fail("refused", "presented again before the correction");
      send("INV");
      const again = live()[0];
      if (sets().length !== 2 || again.id === sets()[0].id || sets()[0].replacedBy !== again.id || !again.docs.includes(item("INV").doc!)) fail("corrected", "the corrected set wasn't presented in place of the refused one");
      check("corrected");
      // the bank holding the documents holds the eBL too: the corrected set is received as it is presented
      if (form !== "ebl") {
        plan("severny", "corrected", /^Waiting for Ningbo Everbright Lighting's originals$|^The original documents are awaited$/, "wait");
        COMMANDS.sendSetOriginals(st, actor("ningbo"), id, again.id, "DHL", "DHL-2");
        COMMANDS.receiveOriginals(st, actor("severny"), id, again.id, "QB-IN-2");
      }
      plan("severny", "corrected", /^Examine the documents( presented)?$/, "do");
    }
    // the bank takes the documents up: examined (credit) or presented to the buyer (collection)
    if (byBank) {
      // the originals reach it first (UCP 600 Art. 14(b), URC 522 Art. 6)
      if (!live()[0].received) COMMANDS.receiveOriginals(st, actor("severny"), id, live()[0].id, "IN-1");
      // a credit's documents taken up as complying; then the bank's advice to the importer, its own document (under a
      // collection, sending it presents the documents)
      if (pay === "lc") COMMANDS.recordBankAct(st, actor("severny"), id, live()[0].id, "complying", "QB-1");
      COMMANDS.sendAdvice(st, actor("severny"), id, live()[0].id, { name: "advice.pdf", size: 10 }, { number: "QB-ADV-1", currency: "USD", total: 1000 });
      plan("gorizont", "taken up", pay === "lc" ? /^Settle USD 1,000 with Severny Kapital Bank$/ : pay === "dp" ? /^Pay Severny Kapital Bank USD 1,000 for the documents$/ : /^Accept the draft for USD 1,000 at Severny Kapital Bank$/, "do");
      // a document waiting for the importer to send on as the bank asks to be paid: the bank's request leads, the
      // sending under it (the owner, 8 November: Y2 led with "Send 3 documents", the settlement second), naming what goes
      // to whom, whatever the bank's answer (K3 on Test, 10 November: "Then send 3 documents to the parties that use them")
      if (pay === "lc" || pay === "dp") {
        const keep = structuredClone(st);
        delete file().autoRelease;
        FORM.addDocument(st, actor("ningbo"), id, "INSPECTION", { name: "insp-w.pdf", size: 10 }, { number: "INSP-W" });
        const p = planOf("gorizont");
        if (!p || !(pay === "lc" ? /^Settle USD 1,000 with Severny Kapital Bank$/ : /^Pay Severny Kapital Bank USD 1,000 for the documents$/).test(p.title))
          fail("taken up, a document to send", `the importer's step: "${p?.title}" | …${String(p?.body).slice(-140)}`);
        // (the broker has it as it comes in, never waiting for the importer to send it on: the owner, 21 December 2026, R2-43)
        const insp = file().docs.find((d) => st.docs[d]?.number === "INSP-W");
        if (!insp || !seesDoc(st, file(), "tpartner", insp)) fail("taken up, a document to send", "the broker doesn't have the inspection certificate");
        st = keep;
      }
      // (the bank waits for the importer's answer; releasing is its step once the importer has paid, settled or accepted)
      plan("severny", "taken up", pay === "lc" ? /^Waiting for Gorizont Trade to settle (USD 1,000|the documents)$/ : pay === "dp" ? /^Waiting for Gorizont Trade to pay (USD 1,000|for the documents)$/ : /^Waiting for Gorizont Trade to accept the draft$|^Record the draft's payment once the draft falls due$/, "wait");
      // taken up: never presented again, whatever changes on the file
      FORM.addDocument(st, actor("ningbo"), id, "INSPECTION", { name: "insp.pdf", size: 10 }, { number: "INSP-1" });
      if (due() || live().length !== 1 || refused(() => COMMANDS.presentAsTheyAre(st, actor("ningbo"), id), "not_due")) fail("taken up", "due again after the bank took the documents up");
      check("taken up");
    }
    // the delivery order is the agent's once the goods have arrived (by sea: by air the terminal releases the goods)
    if (d.mode === "sea") {
      const r = refused(() => send("DO"), "do_before_arrival");
      if (r) fail("at sea", `the delivery order before arrival: ${r}`);
      // (nothing for the agent at sea: the goods' arrival, the eBL's surrender or the original bills is what it waits on)
      if (agent) { const p = planOf("gma"); if (p?.tone === "do" || !/arrive|surrender|original/.test(`${p?.title} ${p?.body ?? ""}`)) fail("at sea", `the agent's step: ${p?.title} | ${p?.body}`); }
    }
    now = ETA + DAY;
    check("arrived");
    // goods consigned to a bank: no delivery order until it releases them (by sea; by air the terminal hands them out to
    // whom the bank, the consignee, releases them)
    if (held && d.mode === "sea") {
      const dlv = item("DO");
      if (isActionable(dlv, file(), now) || !submitBlockers(st, file(), actor(dlv.owner), dlv).some((b) => b.code === "bank_release")) fail("held", "the delivery order isn't held for the bank's release");
      if (agent && planOf("gma")?.tone === "do") fail("held", "the agent is told to issue the delivery order before the bank's release");
    }
    // the bank releases, under its own reference: with an eBL by endorsing it to the importer
    const maturity = iso(now + 60 * DAY);
    if (byBank) {
      // (against acceptance, a maturity before the day it is accepted is refused, on paper as by endorsing the eBL)
      if (pay === "da") { const r = refused(() => form === "ebl" ? COMMANDS.transferEbl(st, actor("severny"), id, ebl()!.id, "gorizont", "QB-2", "", true, iso(now - 2 * DAY)) : COMMANDS.recordBankAct(st, actor("severny"), id, live()[0].id, "accepted", "QB-2", "", [], { maturity: iso(now - 2 * DAY) }), "maturity_past"); if (r) fail("released", `a maturity before the acceptance: ${r}`); }
      if (form === "ebl") COMMANDS.transferEbl(st, actor("severny"), id, ebl()!.id, "gorizont", "QB-2", "", true, pay === "da" ? maturity : undefined);
      else COMMANDS.recordBankAct(st, actor("severny"), id, live()[0].id, pay === "da" ? "accepted" : "released", "QB-2", "", [], pay === "da" ? { maturity } : {});
      if (file().bankHold && !file().bankHold!.released) fail("released", "the goods are still held");
      if (due() || live().length !== 1) fail("released", "presented again after the release");
      check("released");
    }
    // an eBL is surrendered for the delivery order: to the agent once it is registered on Sila, to the line without one
    if (form === "ebl") {
      const e = ebl()!;
      // (an agent not on Sila: the surrender would go to the line, the journeys suite walks that)
      if (agent) {
        st.orgs.gma.member = false;
        plan("gorizont", "agent not registered", /^Surrender the eBL (to .+ )?for the delivery order$/, "do");
        st.orgs.gma.member = true;
      }
      // the delivery order follows the eBL's surrender for delivery, never comes before it
      if (agent) { const r = refused(() => send("DO"), "ebl_not_surrendered"); if (r) fail("before surrender", r); }
      plan("gorizont", "surrender", /^Surrender the eBL (to .+ )?for the delivery order$/, "do");
      COMMANDS.surrenderEbl(st, actor("gorizont"), id, e.id);
      // the agent (or the line) accepts it, and only then does the delivery order follow
      const to = agent ? "gma" : "pearl";
      plan(to, "surrender asked", /^Accept the eBL's surrender$/, "do");
      COMMANDS.answerSurrender(st, actor(to), id, e.id, true);
      if (ebl()!.ebl!.state !== "surrendered" || ebl()!.ebl!.holder !== to) fail("surrendered", `${ebl()!.ebl!.state} with ${ebl()!.ebl!.holder}`);
      check("surrendered");
    }
    // outside the banks a paper bill's originals come to the importer by courier: the agent issues the delivery order
    // against one handed in, once the importer has recorded them in hand
    if (!byBank && form === "paper") {
      if (agent) plan("gma", "originals on the way", /^Waiting for an original bill of lading$|^Waiting for .+ to send the original bills of lading$/, "wait");
      COMMANDS.receiveBills(st, actor("gorizont"), id);
      check("originals in");
    }
    // (by sea only: by air the airport terminal hands the goods out on customs' notice of their release, by road the
    // truck delivers)
    if (d.mode === "sea") {
      if (agent) plan("gma", "arrived", /^Issue the delivery order( for Gorizont Trade)?$/, "do");
      send("DO");
      check("delivery order in");
      // at a port of several control posts the broker is told boxes 29 and 30 need the warehouse's DO-1 report, and the
      // importer adds it from the warehouse (live run of 14 December)
      if (!approveBlockers(st, file(), actor("tpartner")).some((b) => b.code === "no_storage_report")) fail("delivery order in", "no word of the DO-1 report");
      COMMANDS.addDocument(st, actor("gorizont"), id, "DO1", { name: "do1.pdf", size: 900 }, { number: "DO1-26-0001", storedOn: file().eta, warehouse: "АО «Петербургский контейнерный терминал»" } as never);
      const left = approveBlockers(st, file(), actor("tpartner")).map((b) => b.code);
      if (left.length) fail("delivery order in", `approval still waits: ${left}`);
    }
    // what no document gives (by road the preliminary information's number, графа 44): the broker fills it in, and
    // signing waits for it (filing.ts boxesToFill)
    const fill = boxesToFill(st, file());
    if (fill.length) {
      plan("tpartner", "to complete", /^Complete the customs declaration: /, "do");
      COMMANDS.stateDeclarationBoxes(st, actor("tpartner"), id, { ...(fill.includes("preNo") ? { preNo: "RU/150126/000000001" } : {}), ...(fill.includes("wagons") ? { wagons: "52012345" } : {}), ...(fill.includes("entryPost") ? { entryPost: "10702030" } : {}) });
    }
    plan("tpartner", "to approve", /^Approve and sign the (customs )?declaration$/, "do");
    COMMANDS.approveDeclaration(st, actor("tpartner"), id);
    plan("tpartner", "approved", /^File the declaration in the customs system$|^File the customs declaration in the customs system$/, "do");
    check("approved");
    // against acceptance the bank's part runs past the declaration, to the draft's maturity
    if (pay === "da") {
      // (accepted, the acceptance is done on the bank's collection list; its step is the draft's maturity: D425)
      plan("severny", "accepted", /^Waiting for the draft to fall due$|^Record the draft's payment once the draft falls due$/, "wait");
      now = Date.parse(maturity) + DAY;
      COMMANDS.recordBankAct(st, actor("severny"), id, live()[0].id, "paid", "QB-3");
      check("paid");
    }
    // a collection paid: the proceeds go to the seller, and that ends the bank's part (URC 522, Art. 16)
    if (pay === "dp" || pay === "da") {
      if (file().bankSettled) fail("paid", "the bank's part ended before the proceeds were remitted");
      plan("severny", "paid", /^Remit the proceeds to Ningbo/, "do");
      COMMANDS.recordBankAct(st, actor("severny"), id, live()[0].id, "remitted", "QB-4");
      if (!file().bankSettled) fail("remitted", "the bank's part didn't end with the proceeds remitted");
      check("remitted");
    }
    expect([...new Set(problems)]).toEqual([]);
  });
});

