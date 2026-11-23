import { beforeAll, describe, expect, it } from "vitest";
import { COMMANDS, type Entered } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { acceptRulebook } from "@core/parties";
import { seed } from "@core/seed";
import type { BankActKind, Disposal, State } from "@core/types";
import { installServerEnv } from "../src/core/env";
import { RULES, STAGES, type Act, type Bill, type Party, type Pay, type Rule, type Stage } from "./spec/title-rules";

// Sila's commands against the rules table (spec/title-rules.ts, written from UCP 600, URC 522 and the eBL rules apart
// from the code): every file taken to every stage by the commands themselves, then every act tried by every party on a
// copy of it. What a row forbids is refused, what it allows goes through. Then random orders of acts by every party,
// with what must always hold checked after each one. Every difference is reported at once.

const DAY = 86_400_000, AT = Date.parse("2026-10-01T09:00:00.000Z");
const iso = (t: number) => new Date(t).toISOString();
const FILE = "SF-26-0415", SET = "BS-T", EBL = "d-ebl-t";
const ORG: Record<Party, string> = { seller: "siam", bank: "severny", importer: "kap" };
const WHO: Record<Party, { org: string; person: string }> = { seller: { org: "siam", person: "p-somchai" }, bank: { org: "severny", person: "p-romanova" }, importer: { org: "kap", person: "p-kap" } };
const PARTIES: Party[] = ["seller", "bank", "importer"];
const MATURITY = iso(AT + 30 * DAY);
let now = AT;

type Ctx = { pay: Pay; bill: Bill };
const file = (st: State) => st.shipments.find((s) => s.id === FILE)!;

/** The file as the payment and the bill have it: the seller holds the transport document, nothing presented. */
function issued({ pay, bill }: Ctx): State {
  resetEnv(); now = AT;
  const st = seed(iso(AT));
  setEnv({ now: () => now, fabricate: false });
  st.orgs.severny = { ...st.orgs.severny, verified: "verified", member: true };
  for (const o of ["severny", "kap", "siam", "pearl"]) acceptRulebook(st.orgs[o], "test", iso(AT));
  const f = file(st);
  f.payment = pay === "lc" ? "lc" : "cad"; f.bank = "severny";
  if (pay !== "lc") f.collection = pay;
  if (bill === "ebl") {
    const bl = st.docs[f.checklist.find((i) => i.type === "BL")!.doc!];
    st.docs[EBL] = { ...bl, id: EBL, type: "EBL", number: "PGL-EBL-T", consignee: "siam",
      ebl: { carrier: "pearl", form: "to_order", state: "active", holder: "siam", platform: { en: "Sila", ar: "صلة" }, steps: [{ at: iso(AT), kind: "issued", by: "pearl", to: "siam" }] } };
    f.docs.push(EBL);
  }
  return st;
}

/** The documents presented to the importer's bank and received by it: with an eBL, the seller endorses it to the bank. */
function present(st: State, { bill }: Ctx) {
  const f = file(st);
  if (bill === "ebl") COMMANDS.transferEbl(st, WHO.seller, FILE, EBL, "severny", "", "");
  const inv = f.checklist.find((i) => i.type === "INV")?.doc;
  const docs = [bill === "ebl" ? EBL : f.checklist.find((i) => i.type === "BL")!.doc!, ...(inv ? [inv] : [])];
  st.bankSets = [...(st.bankSets ?? []), { id: SET, shipment: FILE, org: "siam", by: "p-somchai", at: iso(now), docs, terms: [], to: "severny", presentedAt: iso(now),
    received: { at: iso(now), by: "p-romanova" }, acts: [] } as never];
}

/** One act, by one party: each concrete way Sila takes it (with an eBL, a return is also the eBL passed back). */
function tries(act: Act, p: Party, { pay, bill }: Ctx, disposal: Disposal = "holding"): [string, (st: State) => void][] {
  const a = WHO[p], rec = (kind: BankActKind, note = "", extra = {}) => (st: State) => COMMANDS.recordBankAct(st, a, FILE, SET, kind, `R-${kind}`, note, [], extra);
  switch (act) {
    case "honour": return [["complying", rec("complying")]];
    case "refuse": return [["discrepant", rec("discrepant", "Late presentation", { disposal })]];
    // (by anyone but the bank, these are the bank's acts recorded by someone else: a seller passing its own eBL to the
    // buyer is its contract's business, spec/title-rules.ts)
    case "release": return bill === "ebl" && p === "bank"
      ? [["eBL endorsed to the importer", (st) => COMMANDS.transferEbl(st, a, FILE, EBL, "kap", "R-rel", "", false, pay === "da" ? MATURITY : undefined)]]
      : [[pay === "da" ? "accepted" : "released", rec(pay === "da" ? "accepted" : "released", "", pay === "da" ? { maturity: MATURITY } : {})]];
    case "return": return [["returned", rec("returned", "Returned to the presenter")],
      ...(bill === "ebl" && p === "bank" ? [["eBL passed back to the seller", (st: State) => COMMANDS.transferEbl(st, a, FILE, EBL, "siam", "R-ret", "Refused")] as [string, (st: State) => void]] : [])];
    case "advise": return [["advice", (st) => COMMANDS.sendAdvice(st, a, FILE, SET, undefined, { number: "ADV-1", total: 1000, currency: "USD" } as Entered)]];
    case "unpaid": return [["unpaid", rec("unpaid", "The drawee doesn't pay")]];
    case "paid": return [["paid", rec("paid")]];
    case "dishonour": return [["dishonoured", rec("dishonoured", "Unpaid at maturity")]];
    case "remit": return [["remitted", rec("remitted")]];
    case "waive": return [["waiver", (st) => COMMANDS.answerWaiver(st, a, FILE, SET, true)]];
    case "surrender": return bill === "ebl" ? [["surrender", (st) => COMMANDS.surrenderEbl(st, a, FILE, EBL)]] : [];
    case "hand_back": return bill === "ebl" ? [["eBL handed back to the seller", (st) => COMMANDS.transferEbl(st, a, FILE, EBL, "siam", "R-hb", "Not a presentation")]] : [];
    case "pass": return bill === "ebl" ? ["siam", "severny", "kap", "pearl"].filter((o) => o !== a.org).map((o) => [`eBL to ${o}`, (st: State) => COMMANDS.transferEbl(st, a, FILE, EBL, o, "R-p", "Passed")]) : [];
  }
}
const run = (st: State, f: (st: State) => void) => { try { f(st); return ""; } catch (e) { return (e as { code?: string }).code ?? String(e); } };

/** The file taken to a stage by the commands, the clock moved where a stage is reached by time. */
function reach(stage: Stage, c: Ctx): State {
  const st = issued(c);
  const doit = (act: Act, p: Party, disposal?: Disposal) => { const [, f] = tries(act, p, c, disposal)[0]; f(st); };
  const steps: Record<Stage, () => void> = {
    issued: () => {},
    presented: () => present(st, c),
    honoured: () => { present(st, c); doit("honour", "bank"); },
    refused_holding: () => { present(st, c); doit("refuse", "bank"); },
    refused_returning: () => { present(st, c); doit("refuse", "bank", "returning"); },
    waived: () => { present(st, c); doit("refuse", "bank"); doit("waive", "importer"); },
    not_waived: () => { present(st, c); doit("refuse", "bank"); COMMANDS.answerWaiver(st, WHO.importer, FILE, SET, false); },
    released: () => { present(st, c); if (c.pay === "lc") doit("honour", "bank"); else doit("advise", "bank"); doit("release", "bank"); },
    returned: () => { present(st, c); doit("refuse", "bank"); doit("return", "bank"); },
    passed_again: () => { present(st, c); doit("refuse", "bank", "returning"); doit("return", "bank"); if (c.bill === "ebl") COMMANDS.transferEbl(st, WHO.seller, FILE, EBL, "severny", "", ""); },
    advised: () => { present(st, c); doit("advise", "bank"); },
    unpaid: () => { present(st, c); doit("advise", "bank"); doit("unpaid", "bank"); },
    unpaid_return: () => { present(st, c); doit("advise", "bank"); doit("unpaid", "bank"); COMMANDS.instructCollection(st, WHO.seller, FILE, SET, "return"); },
    unpaid_lapsed: () => { present(st, c); doit("advise", "bank"); doit("unpaid", "bank"); now += 61 * DAY; },
    accepted: () => { present(st, c); doit("advise", "bank"); doit("release", "bank"); },
    matured: () => { present(st, c); doit("advise", "bank"); doit("release", "bank"); now = Date.parse(MATURITY) + DAY; },
    paid: () => { present(st, c); doit("advise", "bank"); doit("release", "bank"); doit("paid", "bank"); },
  };
  steps[stage]();
  return st;
}

const applies = (r: Rule, c: Ctx, stage: Stage) => r.pay.includes(c.pay) && (!r.bill || r.bill.includes(c.bill)) && (r.at === "any" || r.at.includes(stage));
function parties(r: Rule, st: State, c: Ctx): Party[] {
  if (r.who === "not the bank") return ["seller", "importer"];
  if (r.who === "not the holder") { const h = c.bill === "ebl" ? st.docs[EBL].ebl!.holder : ""; return PARTIES.filter((p) => ORG[p] !== h); }
  return Array.isArray(r.who) ? r.who : [r.who];
}

beforeAll(() => installServerEnv());

describe("who may act when, against the rules table", () => {
  const CASES: Ctx[] = (["lc", "dp", "da"] as Pay[]).flatMap((pay) => (["ebl", "paper"] as Bill[]).map((bill) => ({ pay, bill })));
  for (const c of CASES) it(`${c.pay}, ${c.bill} bill`, () => {
    const problems: string[] = [];
    for (const stage of STAGES[c.pay]) {
      let st: State, at = 0;
      try { st = reach(stage, c); at = now; } catch (e) { problems.push(`${stage}: not reached (${(e as { code?: string }).code ?? e})`); continue; }
      for (const r of RULES.filter((x) => applies(x, c, stage))) for (const p of parties(r, st, c)) for (const act of r.acts) for (const [how, f] of tries(act, p, c)) {
        now = at;
        const got = run(structuredClone(st), f);
        if (r.may && got) problems.push(`${stage}: the ${p} may ${act} (${how}) but Sila refused it (${got}). Rule: ${r.id}. ${r.why}`);
        if (!r.may && !got) problems.push(`${stage}: the ${p} may not ${act} (${how}) but Sila took it. Rule: ${r.id}. ${r.why}`);
      }
    }
    expect(problems).toEqual([]);
  });
});

// ------------------------------------------------------------------------------------------------- any order of acts
/** A small seeded generator: the same walks every run. */
const rand = (seed: number) => { let x = seed >>> 0 || 1; return (n: number) => { x = (x * 1664525 + 1013904223) >>> 0; return x % n; }; };
const WALK_ACTS: Act[] = ["honour", "refuse", "release", "return", "advise", "unpaid", "paid", "dishonour", "remit", "waive", "surrender", "pass"];

function holds(st: State, c: Ctx): string[] {
  const out: string[] = [];
  const set = (st.bankSets ?? []).find((x) => x.id === SET);
  const acts = set?.acts ?? [], kinds = acts.map((x) => x.kind);
  const first = (k: BankActKind) => kinds.indexOf(k), last = (k: BankActKind) => kinds.lastIndexOf(k);
  // title reaches the importer only once honoured, paid or accepted
  // (from the bank: a seller the eBL came back to may pass it to the buyer itself, under its contract)
  const steps = c.bill === "ebl" ? st.docs[EBL].ebl!.steps : [];
  const titled = c.bill === "ebl" ? steps.some((x) => x.by === "severny" && x.to === "kap") : kinds.includes("released") || kinds.includes("accepted");
  if (steps.some((x) => x.by === "severny" && (x.kind === "surrendered" || x.kind === "paper")) && !(c.pay === "lc" && last("complying") > last("discrepant"))) out.push("the bank took delivery of goods it hadn't honoured documents for");
  if (titled) {
    if (c.pay === "lc" && !(last("complying") >= 0 && last("complying") > last("discrepant"))) out.push("title reached the importer without the bank honouring");
    if (c.pay === "dp" && !kinds.includes("released")) out.push("title reached the importer without payment");
    if (c.pay === "da" && !kinds.includes("accepted")) out.push("title reached the importer without acceptance");
  }
  if (c.pay === "lc") {
    if (first("complying") >= 0 && last("returned") > first("complying")) out.push("returned after the bank honoured");
    if (first("complying") >= 0 && last("discrepant") > first("complying")) out.push("refused after the bank honoured");
    const rel = first("released");
    if (rel >= 0 && kinds.slice(0, rel).lastIndexOf("complying") < kinds.slice(0, rel).lastIndexOf("discrepant")) out.push("released while the last decision was a refusal");
  }
  if (first("remitted") >= 0 && !kinds.slice(0, first("remitted")).some((k) => k === "paid" || (c.pay === "dp" && k === "released"))) out.push("proceeds remitted before payment");
  const dis = acts.find((x) => x.kind === "dishonoured"), mat = acts.find((x) => x.kind === "accepted")?.maturity;
  if (dis && (!mat || dis.at.slice(0, 10) < mat.slice(0, 10))) out.push("dishonoured before maturity");
  if (acts.some((x) => x.by !== "p-romanova")) out.push("an act on the set by someone other than its bank");
  return out;
}

describe("any order of acts, by any party", () => {
  const CASES: Ctx[] = (["lc", "dp", "da"] as Pay[]).flatMap((pay) => (["ebl", "paper"] as Bill[]).map((bill) => ({ pay, bill })));
  for (const c of CASES) it(`${c.pay}, ${c.bill} bill: 150 walks of 14 tries`, () => {
    const problems: string[] = [];
    for (let s = 1; s <= 150; s++) {
      const r = rand(s * 7919 + c.pay.length * 31 + c.bill.length), st = reach("presented", c), done: string[] = [];
      for (let k = 0; k < 14 && problems.length < 20; k++) {
        if (r(6) === 0) { now += 20 * DAY; done.push("20 days pass"); continue; }
        const p = PARTIES[r(3)], act = WALK_ACTS[r(WALK_ACTS.length)];
        if (p === "seller" && r(4) === 0 && c.pay !== "lc") { if (!run(st, (x) => COMMANDS.instructCollection(x, WHO.seller, FILE, SET, "return"))) done.push("seller instructs return"); continue; }
        const ways = tries(act, p, c, (["holding", "returning", "waiver", "instructions"] as Disposal[])[r(4)]);
        if (!ways.length) continue;
        const [how, f] = ways[r(ways.length)];
        if (run(st, f)) continue;
        done.push(`${p}: ${how}`);
        for (const x of holds(st, c)) problems.push(`walk ${s}: ${x}, after ${done.join(" > ")}`);
      }
    }
    expect(problems).toEqual([]);
  });
});
