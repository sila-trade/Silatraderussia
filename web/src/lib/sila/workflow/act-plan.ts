import { inLang, msg, type Msg } from "../msg";
import { surrenderee } from "../parties";
import type { Me, Shipment, State } from "../types";
import { stepsOf, type Step } from "../process";
import { creditPending, requestName, unpaidInstructionKind } from "../bank";
import type { Action, Plan, Words } from "../plan";
import { bankSetHref, partyLabel, reachable } from "../plan";
import { bankSpace } from "../view";
import { docIn, requestOpen, toAskOf } from "../rows";
import { DOC } from "../catalog";
import { bankJoined, canCancelGuarantee, canConfirmPayment, canPassOn, canReceiveBills, canRecordBankReleaseFromNotice, canRecordGuarantee, canReturnGuarantee } from "../policy";
import { eblHeldDoc, eblOf, guaranteeBank } from "../bills";
import { brokerAwaited } from "../stage";
import { advanceSentOf } from "../money";
import { setAtBank } from "./act-rules";
import { leadAct, orgIn, stepsNow, type ActNow } from "./acts";
import { leadWords } from "./act-words";
import { fromActs } from "./source";

/**
 * A party's lead as the page draws it (plan.ts Plan), from the act table alone (docs/build/PROCESS-MODEL.md, step 3):
 * its words from `leadWords`, its button from where the act is taken. One place per act, as Pega's assignment opens its
 * own form: the doer goes where it acts; one waiting writes to whoever it waits on.
 */
export function actPlan(s: Shipment, me: Me, now: number, words: Words): Plan {
  const st = me.st, org = me.org.id, ctx = { st, s, viewer: org };
  const say = (m?: Msg) => (m ? inLang(words.tx, m, ctx) : "");
  const label = (m: Msg) => inLang(words.tx, m, ctx);
  const l = leadAct(st, s, now, org), w = leadWords(st, s, now, org);
  const base: Plan = { tone: w.tone, title: say(w.title), body: [w.body, ...(w.also ?? [])].map(say).filter(Boolean).join(" "), ...(w.offline ? { offline: true as const } : {}) };
  // (a company the party can write to on the file, never itself)
  const message = (to?: string): Action | undefined => (to && to !== org && st.orgs[to] && reachable(st, st.orgs[to], s)
    ? { kind: "message", org: to, label: label(msg("lead.planOf.3", { name: { code: words.L(partyLabel(st, s, to)) } })) } : undefined);
  // (a company that works from its link and hasn't joined the file: the link is the party's to send it)
  const link = (to?: string): Action | undefined => {
    const r = to && !st.orgs[to]?.member ? st.requests.filter((x) => x.shipment === s.id && x.to === to && requestOpen(x) && !!x.token).pop() : undefined;
    return r ? { kind: "share", request: r.id, label: label(msg("lead.planOf.114")) } : undefined;
  };
  // (a bar on the goods: the importer opens the document that states it, or writes to its supplier; its broker writes to
  // the importer; a ban, to the other side)
  if (w.hold) {
    const stating = w.hold === "barred" ? s.checklist.find((i) => (i.type === "INV" || i.type === "COO") && docIn(i)) : undefined;
    const primary: Action | undefined = org !== s.importer || w.hold === "ban" ? message(org === s.importer ? s.broker : s.importer)
      : stating ? { kind: "sheet", key: stating.key, label: label(msg("lead.planOf.42", { doc: { code: words.L(DOC[stating.type].name) } })) }
      : w.hold === "bar" ? { kind: "link", href: "#documents", label: label(msg("lead.planOf.45")) } : message(s.exporter);
    const secondary = org === s.importer && w.hold !== "ban" && primary?.kind !== "message" ? message(s.exporter) : undefined;
    return { ...base, hold: true, ...(primary ? { primary } : {}), ...(secondary ? { secondary } : {}) };
  }
  // (a condition settled in the file's details: another supplier or broker, a goods line's code)
  // (a condition on the file it waits on: whoever settles it is the one it writes to, the importer, else nothing)
  if (w.cond) { const to = message(org === s.importer ? undefined : s.importer); return to && w.tone === "wait" ? { ...base, primary: to } : base; }
  // (a document its company declined: another agent asked, the bill uploaded itself, another forwarder named)
  if (w.fix === "agent" && w.row) return { ...base, primary: { kind: "sheet", key: w.row, label: label(msg("lead.planOf.627")) } };
  if (w.fix === "carrier" && w.row) { const other = message(s.importer); return { ...base, primary: { kind: "submit", key: w.row, label: label(msg("lead.planOf.632")) }, ...(other ? { secondary: other } : {}) }; }
  if (w.fix === "forwarder") return { ...base, primary: { kind: "details", label: label(msg("lead.planOf.634")), only: "forwarder" } };
  if (w.fix) {
    const fixLabel = w.fix === "supplier" ? msg("lead.planOf.55") : w.fix === "broker" ? msg("lead.planOf.63") : w.fix === "details" ? msg("lead.planOf.47") : msg("lead.planOf.49");
    const other = message(w.fix === "supplier" ? s.exporter : org === s.importer ? s.broker : s.importer);
    return { ...base, primary: { kind: "details", label: label(fixLabel) }, ...(other ? { secondary: other } : {}) };
  }
  // (its company's papers, before any act of its own: on its account's papers page)
  if (w.papers) return w.tone === "do" ? { ...base, primary: { kind: "link", href: me.ws === "broker" ? "/broker/papers/" : "/trade/papers/", label: label(msg("lead.planOf.8")) } } : base;
  if (l.tone === "done") return base;
  if (l.tone === "do") {
    const at = placeOf(s, me, l.act, label, message, words, !!w.held), asker = l.act.act.asks ? orgIn(s, l.act.act.asks) : undefined;
    const second = at.secondary ?? message(asker);
    return { ...base, ...(at.primary ? { primary: at.primary } : {}), ...(second && second.kind !== at.primary?.kind ? { secondary: second } : {}), ...(at.step ? { step: at.step } : {}) };
  }
  const on = l.on && !("time" in l.on) ? l.on : undefined, by = on?.org ?? (l.act.org !== org ? l.act.org : undefined);
  // (waiting on its bank, a bank on Sila holding the documents: the importer may record their release from the bank's
  // notice all the same, so the file never waits on a bank acting here; the goods in and the original bills still at the
  // bank: the bank's shipping guarantee recorded in their place)
  const aside: Action | undefined = canRecordBankReleaseFromNotice(st, s, me.actor) ? { kind: "bankRelease", label: label(msg("lead.planOf.115")) }
    : canRecordGuarantee(st, s, me.actor) ? { kind: "guarantee", label: label(msg("lead.planOf.90")) } : undefined;
  // (the carrier's agent holding the bank's guarantee, the originals free: it may record the original it took; the
  // bank, its guarantee handed back: it may record it cancelled)
  // (the importer waiting for the original bills, on their way to it: it records them received once they reach it)
  // (the seller paid in advance confirms the money in its account whenever it comes, the importer's word or not; the
  // importer that said it paid may still send its bank's transfer confirmation: the owner, 1 November)
  const settle = s.checklist.find((i) => i.type === "SETTLE" && !docIn(i));
  const own: Action | undefined = org === s.exporter && canConfirmPayment(st, s, me.actor) ? { kind: "payment", act: "arrived", label: label(msg("lead.planOf.604")) }
    : org === s.importer && canReceiveBills(st, s, me.actor) ? { kind: "billsIn", label: label(msg("lead.planOf.220")) }
    : org === s.agent && canReturnGuarantee(st, s, me.actor) ? { kind: "guaranteeBack", label: label(msg("lead.planOf.456")) }
    : org === guaranteeBank(s) && canCancelGuarantee(st, s, me.actor) ? { kind: "guaranteeCancel", label: label(msg("lead.planOf.318")) } : undefined;
  const sendProof: Action | undefined = org === s.importer && !!settle && !!advanceSentOf(s) ? { kind: "submit", key: settle.key, label: label(msg("lead.planOf.678")) } : undefined;
  const primary = own ?? message(by), secondary = aside ?? sendProof ?? (own ? message(by) : link(by));
  return { ...base, ...(primary ? { primary } : {}), ...(secondary ? { secondary } : {}) };
}

/** The collecting bank's step each of its acts is, on its collection's step list (bank-card.ts collectionStepList). */
const BANK_STEP: Record<string, Plan["step"]> = {
  "collection.take": "agree", "set.receive": "docs", "collection.present": "present", "documents.release": "settle", "draft.record": "draft", "proceeds.remit": "remit",
  "collection.unpaid": "settle", "unpaid.act": "settle", "credit.return": "settle", "credit.decide": "settle",
};

/** Where an act is taken: the page or form its doer opens, and the collecting bank's step it is. */
function placeOf(s: Shipment, me: Me, a: ActNow, label: (m: Msg) => string, message: (to?: string) => Action | undefined, words: Words, held = false): { primary?: Action; secondary?: Action; step?: Plan["step"] } {
  const st = me.st, id = a.act.id;
  const step = s.payment === "cad" ? BANK_STEP[id] : undefined;
  // (a checklist row: sent from its own form, with what it needs beside it)
  // (what customs or an agency asks for, the document another company issues: passed on to that company, or sent by the
  // party itself; policy.ts canPassOn)
  const row = a.row ? s.checklist.find((i) => i.key === a.row) : undefined;
  if (row && canPassOn(s, me.actor, row)) {
    const from = toAskOf(row)!, keys = s.checklist.filter((i) => toAskOf(i) === from && canPassOn(s, me.actor, i)).map((i) => i.key);
    const name = { code: words.L(partyLabel(me.st, s, from)) };
    return { primary: { kind: "passOn", keys, label: label(msg(keys.length > 1 ? "lead.planOf.79" : "lead.planOf.80", { name })) }, secondary: { kind: "submit", key: row.key, label: label(msg("lead.planOf.81")) } };
  }
  if (a.row) return { primary: { kind: "submit", key: a.row, label: label(msg("lead.planOf.637")) }, secondary: { kind: "sheet", key: a.row, label: label(msg("lead.planOf.665")) } };
  const set = setAtBank(st, s);
  const atSet = (anchor = ""): Action => ({ kind: "link", href: `${bankSetHref(me, s, set?.id)}${anchor}`, label: label(msg("lead.planOf.138")) });
  const space = bankSpace(st, s, me.org.id), req = st.requests.filter((r) => r.shipment === s.id && r.to === me.org.id).pop();
  const sheet: Action = { kind: "link", href: `/broker/declaration/?id=${s.id}`, label: label(msg("lead.planOf.479")) };
  switch (id) {
    // (the importer books the carriage itself under E and F terms: its dates, or a forwarder named to book it)
    case "carriage.book": return { primary: { kind: "dates", label: label(msg("lead.bookCarriage.dates")) }, secondary: { kind: "details", label: label(msg("lead.planOf.643")), only: "forwarder" } };
    case "order.accept": return { primary: { kind: "link", href: "#order", label: label(msg("lead.planOf.653")) } };
    case "broker.accept": return { primary: { kind: "link", href: "/broker/requests/", label: label(msg("lead.planOf.15")) } };
    // (the appointment is signed with the broker chosen: the one the file waits for, confirmed; else one chosen now)
    case "broker.appoint": return { primary: { kind: "broker", label: label(msg(brokerAwaited(s) ? "lead.planOf.589" : "lead.planOf.687")) } };
    case "broker.name": return { primary: { kind: "nameBroker", label: label(msg("lead.planOf.75")) } };
    case "credit.apply": case "collection.bank": return { primary: { kind: "bank", label: label(msg("lead.planOf.531")) } };
    case "credit.issue": { const lc = s.checklist.find((i) => i.type === "LC"); return lc ? { primary: { kind: "submit", key: lc.key, label: label(msg("lead.planOf.637")) }, secondary: { kind: "sheet", key: lc.key, label: label(msg("lead.planOf.665")) } } : {}; }
    // (paid at its bank: its transfer confirmation sent, or its word that it paid)
    case "advance.pay": { const proof = s.checklist.find((i) => i.type === "SETTLE"); const paid: Action = { kind: "payment", act: "paid", label: label(msg("lead.planOf.681")) };
      return proof ? { primary: { kind: "submit", key: proof.key, label: label(msg("lead.planOf.637")) }, secondary: paid } : { primary: paid }; }
    case "advance.confirm": return { primary: { kind: "payment", act: "arrived", label: label(msg("lead.planOf.604")) } };
    case "collection.take": return { step, ...(space ? { primary: { kind: "link", href: `/request/?t=${space.token}#steps`, label: label(msg("lead.planOf.15")) } } : {}) };
    case "collection.instruct": return { primary: { kind: "link", href: "#collection", label: label(msg("lead.planOf.746")) } };
    case "set.originals": return { primary: atSet("#set-originals") };
    // (the bank's own document, its request for payment or acceptance: sending it is presenting them; URC 522 Art. 5)
    case "credit.advise": case "collection.present": return { step, primary: { ...atSet("#advice"), label: label(msg("lead.planOf.313", { requestName: { text: requestName(s) } })) } };
    // (the seller presents from its bank card on the file; held by Sila's check, it reviews and decides there)
    case "set.present": return { step, primary: { kind: "link", href: "#bank", label: label(msg(held ? "lead.planOf.751" : "lead.planOf.755")) } };
    // (the importer opens the bank's request for payment: its advice, the documents it holds)
    case "importer.honour": case "draft.pay": return { step, primary: { ...atSet(), label: label(msg("lead.planOf.177")) } };
    // (the applicant's answer to the refusal, given at the set: "Answer the refusal")
    case "waiver.answer": return { step, primary: { ...atSet(), label: label(msg("lead.planOf.161")) } };
    case "set.receive": case "credit.examine": case "credit.decide": case "credit.return": case "set.again": case "documents.release": case "draft.record": case "proceeds.remit":
      return { step, primary: atSet() };
    // (refused: recorded at the set; the seller instructs on it, and the bank acts there, presenting again with its advice)
    case "collection.unpaid": return { step, primary: atSet() };
    case "unpaid.instruct": return { primary: { ...atSet(), label: label(msg("lead.planOf.287")) }, secondary: message(s.bank) };
    case "unpaid.act": return { step, primary: atSet(set && unpaidInstructionKind(set) === "amend" ? "#advice" : "") };
    // (the sale off with the collection: agreed with the seller first, outside Sila)
    case "goods.instruct": return { primary: { kind: "goodsInstruction", label: label(msg("lead.planOf.300")) }, secondary: message(s.bank) };
    case "file.close": return { primary: { kind: "close", label: label(msg("plan.file.close", { form: { key: "do" }, org: { org: s.importer } })) }, secondary: message(s.exporter) };
    case "originals.return": return { primary: { kind: "link", href: "#originals-back", label: label(msg("lead.planOf.251")) } };
    case "originals.send": return { primary: { kind: "link", href: "#originals", label: label(msg("lead.planOf.251")) } };
    case "originals.receive": return { primary: { kind: "billsIn", label: label(msg("lead.planOf.220")) } };
    // (the eBL's own page: its link's for a company working from one, its workspace's otherwise)
    // (verified from its link where it works from one, else on its account's papers)
    case "issuer.verify": case "shipper.verify": return { primary: { kind: "link", href: req ? `/request/?t=${req.token}#verify` : "/trade/papers/", label: label(msg("lead.planOf.231")) } };
    case "line.name": return { primary: { kind: "link", href: req ? `/request/?t=${req.token}#line` : "#line", label: label(msg("lead.planOf.712")) } };
    case "bl.draft": case "bl.issue": case "bl.amend": return { primary: { kind: "link", href: req ? `/request/bl/?t=${req.token}` : `/trade/bl/?id=${s.id}`, label: label(msg(id === "bl.issue" ? "lead.planOf.730" : "lead.planOf.722")) } };
    case "bl.check": return { primary: { kind: "link", href: req ? `/request/?t=${req.token}#draft` : `/trade/bl/?id=${s.id}`, label: label(msg("lead.planOf.138")) } };
    case "ebl.release": case "ebl.give": return { primary: { kind: "link", href: me.via ? `/request/?t=${me.via}#ebl` : "/trade/#titles", label: label(msg("lead.planOf.239")) } };
    case "ebl.toPaper": return { primary: { kind: "link", href: me.via ? `/request/?t=${me.via}#ebl` : "/trade/#titles", label: label(msg("lead.planOf.239")) } };
    case "ebl.pass": case "ebl.forward": return { primary: { kind: "link", href: "/trade/#titles", label: label(msg("lead.planOf.239")) } };
    case "ebl.surrender": { const doc = eblHeldDoc(st, s, me.org.id), e = eblOf(doc), to = e ? surrenderee(st, s, e) : undefined;
      return doc ? { primary: { kind: "surrender", doc: doc.id, label: label(to ? msg("lead.planOf.100", { line: { code: words.L(partyLabel(st, s, to)) } }) : msg("lead.planOf.688")) } } : {}; }
    case "ebl.issuePaper": case "ebl.accept": return { primary: { kind: "link", href: me.via ? `/request/?t=${me.via}#ebl` : "/trade/#asked", label: label(msg("lead.planOf.15")) } };
    // (the financing card on the bank's space for the file: its decision)
    case "financing.answer": return { primary: { kind: "link", href: space ? `/request/?t=${space.token}#financing` : `/trade/shipment/?id=${s.id}#financing`, label: label(msg("lead.planOf.325")) } };
    // (the documents the importer sends on itself: all at once, or each by hand)
    case "documents.sendOn": return { primary: { kind: "send", label: label(msg("lead.planOf.210")) }, secondary: { kind: "release", label: label(msg("lead.planOf.211")) } };
    case "goods.release": return { primary: { kind: "link", href: space ? `/request/?t=${space.token}#goods` : `/trade/shipment/?id=${s.id}#goods`, label: label(msg("lead.planOf.423")) } };
    // (at the carrier's agent's counter, outside Sila: the agent is who it writes to)
    case "do.collect": return { primary: message(s.agent ?? s.line) };
    case "declaration.prepare": case "declaration.approve": case "declaration.file": return me.ws === "broker" ? { primary: sheet } : {};
    case "credit.amend": { const lc = s.checklist.find((i) => i.type === "LC"); return lc ? { primary: { kind: "submit", key: lc.key, label: label(msg("lead.planOf.637")) } } : {}; }
    case "amendment.answer": return { primary: { kind: "link", href: "#amendment", label: label(msg("lead.planOf.621")) } };
    case "cancel.send": case "cancel.answer": case "cancel.record":
      return { primary: { kind: "link", href: req ? `/request/?t=${req.token}#credit-cancel` : "#credit-cancel", label: label(msg(id === "cancel.send" ? "lead.planOf.572" : id === "cancel.answer" ? "lead.planOf.621" : "lead.planOf.318")) } };
    // (settled with its bank in the bank's own system: its release recorded here; the link to send a bank that hasn't
    // joined the file, else a message to it)
    case "bank.settle": { const r = s.bank && !bankJoined(st, s, s.bank) ? st.requests.filter((x) => x.shipment === s.id && x.to === s.bank && requestOpen(x) && !!x.token).pop() : undefined;
      // (the goods in and the original bills still at the bank: its shipping guarantee in their place, offered beside it)
      const sg: Action | undefined = canRecordGuarantee(st, s, me.actor) ? { kind: "guarantee", label: label(msg("lead.planOf.90")) } : undefined;
      return { primary: { kind: "bankRelease", label: label(msg("lead.planOf.113")) }, secondary: r ? { kind: "share", request: r.id, label: label(msg("lead.planOf.114")) } : sg ?? message(s.bank) }; }
    // (the bank's shipping guarantee: an original handed in for it, the guarantee returned to the bank, cancelled there)
    case "guarantee.handIn": return { primary: { kind: "guaranteeBack", label: label(msg("lead.planOf.214")) }, ...(message(s.agent) ? { secondary: message(s.agent) } : {}) };
    case "guarantee.toBank": return { primary: { kind: "guaranteeToBank", label: label(msg("lead.planOf.223")) }, ...(message(guaranteeBank(s)) ? { secondary: message(guaranteeBank(s)) } : {}) };
    case "guarantee.cancel": return { primary: { kind: "guaranteeCancel", label: label(msg("lead.planOf.318")) } };
    case "release.record": return { primary: { kind: "released", label: label(msg("lead.planOf.483")) } };
    default: return {};
  }
}

/**
 * The file's step list from the act table (acts.ts stepsNow): each step, where it stands and who does it, with the
 * documents its acts send. A step's day is the one the file's dates give it (process.ts stepsOf).
 */
export function stepsFromActs(st: State, s: Shipment, now: number): Step[] {
  const dated = new Map(stepsOf(s, now, !creditPending(st, s), st.bankSets ?? [], st.docs).map((x) => [x.key, x]));
  return stepsNow(st, s, now).map((x): Step => {
    const was = dated.get(x.key), rows = x.acts.flatMap((a) => (a.row ? s.checklist.filter((i) => i.key === a.row) : []));
    // (who does it: whoever has an act in it still to do; finished, whoever did it)
    const doing = x.acts.filter((a) => a.state !== "done" && !!a.org);
    const who = [...new Set((doing.length ? doing : x.acts).map((a) => a.org).filter((o): o is string => !!o))];
    return { key: x.key, state: x.state, who, items: rows, ...(was?.when ? { when: was.when } : {}), ...(was?.since ? { since: was.since } : {}), ...(was?.released ? { released: true as const } : {}) };
  });
}

/** The file's steps: from the act table where the walks prove it (source.ts), else as stepsOf draws them. */
export const fileSteps = (st: State, s: Shipment, now: number): Step[] => (fromActs() ? stepsFromActs(st, s, now) : stepsOf(s, now, !creditPending(st, s), st.bankSets ?? [], st.docs));
