import { capital, inLang, msg, type Msg } from "../msg";
import { isLicensed, teamOf } from "../roles";
import { owns, ruOf } from "../../i18n";
import { surrenderee } from "../parties";
import type { Me, Shipment, State } from "../types";
import { stepsOf, type Step } from "../process";
import { creditPending, requestName, unpaidInstructionKind } from "../bank";
import type { Action, Plan, Words } from "../plan";
import { bankSetHref, correctable, partyLabel, reachable } from "../plan";
import { bankSpace, importerSide } from "../view";
import { docIn, requestOpen, sentBack, toAskOf } from "../rows";
import { DOC, TRANSPORT_ITEMS } from "../catalog";
import { bankJoined, canRecordCollectionAnswer, canCancelGuarantee, canConfirmPayment, canPassOn, canReceiveBills, canRecordBankReleaseFromNotice, canRecordGuarantee, canReturnGuarantee, instructsBankOnGoods } from "../policy";
import { eblHeldDoc, eblOf, guaranteeBank, handOverBy, lastEblStep } from "../bills";
import { UNNAMED_BROKER } from "../engine";
import { brokerAwaited } from "../stage";
import { advanceReceivedOf, advanceSentOf, holdInstruction, holdingBank } from "../money";
import { setAtBank } from "./act-rules";
import { bankToLink, leadAct, orgIn, stepsNow, type ActNow } from "./acts";
import { leadWords } from "./act-words";
import { placementDue } from "../procedure";

/** The collecting bank's step on its collection's list (bank-card.ts collectionStepList) that each of its acts is. */
const COLLECTION_STEP: Record<string, NonNullable<Plan["step"]>> = {
  "collection.take": "agree", "set.receive": "docs", "short.receive": "docs", "collection.present": "present",
  "importer.honour": "settle", "documents.release": "settle", "collection.unpaid": "settle", "unpaid.act": "settle",
  "draft.pay": "draft", "draft.record": "draft", "proceeds.remit": "remit",
};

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
  // (a title opens its sentence: "An original bill of lading was handed in", whatever its first value)
  // (the collecting bank's step on its collection's list the lead is: the list leads its page with it; file-page.ts)
  const step = org === s.bank && s.payment === "cad" && l.tone !== "done" ? COLLECTION_STEP[l.act.act.id] : undefined;
  const base: Plan = { tone: w.tone, title: capital(say(w.title)), body: [w.body, ...(w.also ?? [])].map(say).filter(Boolean).join(" "), ...(w.offline ? { offline: true as const } : {}), ...(step ? { step } : {}) };
  // (a company the party can write to on the file, never itself)
  const message = (to?: string): Action | undefined => (to && to !== org && st.orgs[to] && reachable(st, st.orgs[to], s)
    ? { kind: "message", org: to, label: label(msg("lead.planOf.3", { name: { code: words.L(partyLabel(st, s, to)) } })) } : undefined);
  // (a company that works from its link and hasn't joined the file: the link is the party's to send it)
  const link = (to?: string): Action | undefined => {
    // (never its own link; a bank that has worked on the file has it already)
    const r = to && to !== org && !st.orgs[to]?.member && !(st.orgs[to]?.kind === "bank" && bankJoined(st, s, to)) ? st.requests.filter((x) => x.shipment === s.id && x.to === to && requestOpen(x) && !!x.token).pop() : undefined;
    return r ? { kind: "share", request: r.id, label: label(msg("lead.planOf.114")) } : undefined;
  };
  // (registered from its link, the password e-mail not used yet: that e-mail is its step, never "Register" again; D533)
  // (whom it deals with on the file: the company whose request it answers, else the importer)
  const asker = () => st.requests.filter((r) => r.shipment === s.id && r.to === org && r.from !== org && !!st.orgs[r.from]).pop()?.from ?? s.importer;
  if (me.claimSent && l.tone === "do" && l.act.act.id.endsWith(".verify") && l.act.org === org && !st.orgs[org]?.member)
    return { ...base, tone: "do", title: label(msg("lead.planOf.4")), body: label(msg("lead.planOf.5", { then: { msg: msg("plan.password.then", { as: { key: l.act.act.id.startsWith("issuer") ? "issuer" : "holder" }, ready: { key: "no" } }) } })), ...(message(asker()) ? { secondary: message(asker())! } : {}) };
  // (what customs or an agency asks: answered in the file's conversation with the officer)
  if (w.title.id === "lead.planOf.83" || w.title.id === "lead.planOf.86") return { ...base, primary: { kind: "link", href: "#questions", label: label(msg(w.title.id === "lead.planOf.83" ? "lead.planOf.85" : "lead.planOf.15")) } };
  // (a bar on the goods: the importer opens the document that states it, or, before any does, corrects the file's own
  // origin or codes (the food embargo, line by line), and writes to its supplier; its broker writes to the importer; a
  // ban, to the other side)
  if (w.hold) {
    const stating = w.hold === "barred" ? s.checklist.find((i) => (i.type === "INV" || i.type === "COO") && docIn(i)) : undefined;
    const primary: Action | undefined = org !== s.importer || w.hold === "ban" ? message(org === s.importer ? s.broker : s.importer)
      : stating ? { kind: "sheet", key: stating.key, label: label(msg("lead.planOf.42", { doc: { code: words.L(DOC[stating.type].name) } })) }
      : w.hold === "bar" ? { kind: "link", href: "#documents", label: label(msg("lead.planOf.45")) } : { kind: "details", label: label(msg("lead.planOf.46")) };
    const secondary = org === s.importer && w.hold !== "ban" && primary?.kind !== "message" ? message(s.exporter) : undefined;
    // (only a ban holds the file: a bar the check states is a flag, with what lifts it; law-bars)
    return { ...base, ...(w.hold === "ban" ? { hold: true } : {}), ...(primary ? { primary } : {}), ...(secondary ? { secondary } : {}) };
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
  // (the seller that instructed the bank holding the goods: it may change its instruction until the bank releases them;
  // URC 522 Art. 10; owner, 13 November)
  const regoods: Action | undefined = holdInstruction(s) && instructsBankOnGoods(st, s, me.actor) ? { kind: "goodsInstruction", label: label(msg("lead.planOf.299")) } : undefined;
  // (the goods in under a declaration registered ahead of them: the broker's step is the notice of their placement, ст. 114 п. 3)
  const placing = l.tone === "done" && org === s.broker ? placementDue(s) : undefined;
  if (placing) return { ...base, tone: "do", offline: true, title: capital(label(msg("procedure.placement.title", { file: { code: s.id } }))), body: label(msg("procedure.placement", { no: { code: placing.no }, last: { date: placing.last } })) };
  if (l.tone === "done") { const to = regoods ? message(holdingBank(s)) : undefined; return regoods ? { ...base, ...(to ? { primary: to } : {}), secondary: regoods } : base; }
  // (nobody at the brokerage holds a licence Sila has checked: said wherever the declaration waits on one, from preparing it
  // to approving it; one being checked, it waits for that; D236, R18)
  if (me.ws === "broker" && !me.licensed && l.act.org === org && ["declaration.prepare", "declaration.approve"].includes(l.act.act.id)) {
    const team = teamOf(st, me.person), checking = !team.some(isLicensed) ? team.find((p) => !!p.licence && !!p.checking) : undefined;
    if (!team.some(isLicensed)) return checking
      ? { tone: "wait", title: label(msg("lead.planOf.508", { owns: { text: { en: owns(checking.name.en), ru: ruOf(checking.name) } } })),
        body: label(msg("plan.licence.checking", { licence: { code: checking.licence ?? "" }, name: { person: checking.id } })), primary: { kind: "link", href: `/broker/declaration/?id=${s.id}`, label: label(msg("lead.planOf.479")) } }
      : { tone: "do", title: label(msg("lead.planOf.509")), body: label(msg("lead.planOf.510", { part2: { code: words.L(me.org.short) } })), primary: { kind: "link", href: "/broker/team/", label: label(msg("lead.planOf.511")) } };
  }
  // what the party records when it happens, whatever else it has to do: the originals reaching the importer, the money
  // reaching the seller, the guarantee coming back. Offered beside its own task too, or a contract still to upload hides
  // the originals' arrival and the delivery order waits on it (CI release run, 22 December 2026)
  const own: Action | undefined = org === s.exporter && canConfirmPayment(st, s, me.actor) ? { kind: "payment", act: "arrived", label: label(msg("lead.planOf.604")) }
    : org === s.importer && canReceiveBills(st, s, me.actor) ? { kind: "billsIn", label: label(msg("lead.originalsIn")) }
    : org === s.agent && canReturnGuarantee(st, s, me.actor) ? { kind: "guaranteeBack", label: label(msg("lead.planOf.456")) }
    : org === guaranteeBank(s) && canCancelGuarantee(st, s, me.actor) ? { kind: "guaranteeCancel", label: label(msg("lead.planOf.318")) } : undefined;
  if (l.tone === "do") {
    const at = placeOf(s, me, l.act, label, message, words, !!w.held), asker = l.act.act.asks ? orgIn(s, l.act.act.asks) : undefined;
    const second = (own && own.kind !== at.primary?.kind ? own : undefined) ?? at.secondary ?? message(asker);
    return { ...base, ...(at.primary ? { primary: at.primary } : {}), ...(second && second.kind !== at.primary?.kind ? { secondary: second } : {}), ...(at.step ? { step: at.step } : {}) };
  }
  const on = l.on && !("time" in l.on) ? l.on : undefined, by = on?.org ?? (l.act.org !== org ? l.act.org : undefined);
  // (waiting on its bank, a bank on Sila holding the documents: the importer may record their release from the bank's
  // notice all the same, so the file never waits on a bank acting here; the goods in and the original bills still at the
  // bank: the bank's shipping guarantee recorded in their place)
  // (a bank not on Sila that took the collection on in its own system: the importer records it, owner c77)
  const aside: Action | undefined = regoods ?? (canRecordCollectionAnswer(st, s, me.actor) ? { kind: "collectionTaken", label: label(msg("lead.collectionTaken")) }
    : canRecordBankReleaseFromNotice(st, s, me.actor) ? { kind: "bankRelease", label: label(msg("lead.planOf.115")) }
    : canRecordGuarantee(st, s, me.actor) ? { kind: "guarantee", label: label(msg("lead.planOf.90")) } : undefined);
  // (the carrier's agent holding the bank's guarantee, the originals free: it may record the original it took; the
  // bank, its guarantee handed back: it may record it cancelled)
  // (the importer waiting for the original bills, on their way to it: it records them received once they reach it)
  // (the seller paid in advance confirms the money in its account whenever it comes, the importer's word or not; the
  // importer that said it paid may still send its bank's transfer confirmation: the owner, 1 November)
  const settle = s.checklist.find((i) => i.type === "SETTLE" && !docIn(i));
  const sendProof: Action | undefined = org === s.importer && !!settle && !!advanceSentOf(s) ? { kind: "submit", key: settle.key, label: label(msg("lead.planOf.678")) } : undefined;
  // (its transfer to another account than the proforma's: the new transfer's confirmation, one click away; manual run 9,
  // M132)
  const sent = s.checklist.find((i) => i.type === "SETTLE" && docIn(i));
  // (never once the seller has confirmed the money reached it: nothing to recall; matrix run, medicine, 17 December)
  const resend: Action | undefined = org === s.importer && !!sent && !advanceReceivedOf(s) && s.checks.some((c) => c.key === "transfer" && c.state !== "pass") && correctable(st, s, me.actor, sent)
    ? { kind: "submit", key: sent.key, label: label(msg("lead.transferOff.send")) } : undefined;
  // (its documents handed to another company to send for it: it may take them back)
  const hand = w.title.id === "lead.planOf.638" ? handOverBy(s, org) : undefined;
  if (hand) return { ...base, primary: { kind: "takeBack", label: label(msg("lead.planOf.639")) }, ...(message(hand.to) ? { secondary: message(hand.to) } : {}) };
  const primary = own ?? message(by), secondary = aside ?? sendProof ?? resend ?? (own ? message(by) : link(by));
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
  // (a document sent back: its correction, as its row's button says)
  if (a.row) return { primary: { kind: "submit", key: a.row, label: label(msg(row && sentBack(row) ? "lead.planOf.correct" : "lead.planOf.637")) }, secondary: { kind: "sheet", key: a.row, label: label(msg("lead.planOf.665")) } };
  const set = setAtBank(st, s);
  const atSet = (anchor = ""): Action => ({ kind: "link", href: `${bankSetHref(me, s, set?.id)}${anchor}`, label: label(msg("lead.planOf.138")) });
  const space = bankSpace(st, s, me.org.id), req = st.requests.filter((r) => r.shipment === s.id && r.to === me.org.id).pop();
  const sheet: Action = { kind: "link", href: `/broker/declaration/?id=${s.id}`, label: label(msg("lead.planOf.479")) };
  switch (id) {
    // (the importer books the carriage itself under E and F terms: its dates, or a forwarder named to book it)
    // (booked, its dates on the file: it tells the seller, and sends the transport document its carrier issues it once the
    // goods are loaded; Incoterms 2020 B4, B10, EXW B6)
    case "carriage.book": { const doc = s.etd ? s.checklist.find((i) => i.owner === me.org.id && TRANSPORT_ITEMS.includes(i.type) && !docIn(i)) : undefined;
      if (doc) return { primary: message(s.exporter), secondary: { kind: "submit", key: doc.key, label: label(msg("lead.planOf.637")) } };
      // (naming a forwarder to book it is the importer's: never offered to the forwarder that books it; manual run 01)
      return { primary: { kind: "dates", label: label(msg("lead.bookCarriage.dates", { rail: { key: s.mode === "rail" ? "yes" : "no" } })) }, ...(me.org.id === s.importer ? { secondary: { kind: "details", label: label(msg("lead.planOf.643")), only: "forwarder" } } : {}) }; }
    case "order.accept": return { primary: { kind: "link", href: "#order", label: label(msg("lead.planOf.653")) } };
    // (the link to a bank not on Sila: the importer sends it as it reaches that bank)
    case "bank.link": { const bank = bankToLink(st, s), r = bank ? st.requests.filter((x) => x.shipment === s.id && x.to === bank && requestOpen(x) && !!x.token).pop() : undefined;
      // (or the bank answered it in its own system: the importer records it, owner c77)
      const taken: Action | undefined = canRecordCollectionAnswer(st, s, me.actor) ? { kind: "collectionTaken", label: label(msg("lead.collectionTaken")) } : undefined;
      return r ? { primary: { kind: "share", request: r.id, label: label(msg("lead.planOf.114")) }, ...(taken ? { secondary: taken } : {}) } : taken ? { primary: taken } : {}; }
    case "broker.accept": return { primary: { kind: "link", href: "/broker/requests/", label: label(msg("lead.planOf.15")) } };
    // (the appointment is signed with the broker chosen: the one the file waits for, confirmed; else one chosen now)
    case "broker.appoint": return { primary: { kind: "broker", label: label(msg(brokerAwaited(s) ? "lead.planOf.589" : "lead.planOf.687")) } };
    case "broker.name": return { primary: { kind: "nameBroker", label: label(msg("lead.planOf.75")) } };
    case "credit.apply": case "collection.bank": return { primary: { kind: "bank", label: label(msg("lead.planOf.531", { client: { key: importerSide(st, s) !== s.importer ? "yes" : "no" } })) } };
    case "credit.issue": { const lc = s.checklist.find((i) => i.type === "LC"); return lc ? { primary: { kind: "submit", key: lc.key, label: label(msg("lead.planOf.637")) }, secondary: { kind: "sheet", key: lc.key, label: label(msg("lead.planOf.665")) } } : {}; }
    // (paid at its bank: its transfer confirmation sent, or its word that it paid)
    case "advance.pay": { const proof = s.checklist.find((i) => i.type === "SETTLE"); const paid: Action = { kind: "payment", act: "paid", label: label(msg("lead.planOf.681")) };
      return proof ? { primary: { kind: "submit", key: proof.key, label: label(msg("lead.planOf.637")) }, secondary: paid } : { primary: paid }; }
    case "advance.confirm": return { primary: { kind: "payment", act: "arrived", label: label(msg("lead.planOf.604")) } };
    case "collection.take": return { step, ...(space ? { primary: { kind: "link", href: `/request/?t=${space.token}#steps`, label: label(msg("lead.planOf.15")) } } : {}) };
    case "collection.instruct": return { primary: { kind: "link", href: "#collection", label: label(msg("lead.planOf.746")) } };
    // (and what the collecting bank advised missing, sent the same way; URC 522 Art. 12(a))
    case "set.originals": case "short.send": return { primary: atSet("#set-originals") };
    // (the bank's own document, its request for payment or acceptance: sending it is presenting them; URC 522 Art. 5)
    case "credit.advise": case "collection.present": return { step, primary: { ...atSet("#advice"), label: label(msg("lead.planOf.313", { requestName: { text: requestName(s) } })) } };
    // (the seller presents from its bank card on the file; held by Sila's check, it reviews and decides there)
    case "set.present": return { step, primary: { kind: "link", href: "#bank", label: label(msg(held ? "lead.planOf.751" : "lead.planOf.755")) } };
    // (the importer opens the bank's request for payment: its advice, the documents it holds)
    case "importer.honour": case "draft.pay": return { step, primary: { ...atSet(), label: label(msg("lead.planOf.177")) } };
    // (the applicant's answer to the refusal, given at the set: "Answer the refusal")
    case "waiver.answer": return { step, primary: { ...atSet(), label: label(msg("lead.planOf.161")) } };
    case "set.receive": case "short.receive": case "credit.examine": case "credit.decide": case "credit.return": case "set.again": case "documents.release": case "draft.record": case "proceeds.remit":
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
    // (the goods in before the original bills: the importer's bank's shipping guarantee may stand in, offered beside it)
    case "originals.receive": return { primary: { kind: "billsIn", label: label(msg("lead.originalsIn")) }, ...(canRecordGuarantee(st, s, me.actor) ? { secondary: { kind: "guarantee", label: label(msg("lead.planOf.90")) } } : {}) };
    // (the eBL's own page: its link's for a company working from one, its workspace's otherwise)
    // (verified from its link where it works from one, else on its account's papers)
    // (the eBL's holder: registers from its link first; then gives its papers on its account, a member, else from its link)
    case "holder.verify": {
      const o = st.orgs[me.org.id];
      if (!o?.member) return req ? { primary: { kind: "link", href: `/request/?t=${req.token}#register`, label: label(msg("lead.planOf.228")) } } : {};
      return { primary: { kind: "link", href: "/trade/papers/", label: label(msg("lead.planOf.229")) } };
    }
    // (a foreign supplier gives its details on the verification form, on its link or its account's settings; any other
    // company, a line or a forwarder abroad among them, registers and gives its papers on its account, as the holder does:
    // a line that had registered was sent to its link's form, which it has none of: fridges run, 17 December)
    case "issuer.verify": case "shipper.verify": {
      const o = st.orgs[me.org.id];
      if (o?.kyb) return { primary: { kind: "link", href: o.member ? "/trade/settings/" : req ? `/request/?t=${req.token}#verify` : "/trade/settings/", label: label(msg("lead.planOf.231")) } };
      if (!o?.member) return req ? { primary: { kind: "link", href: `/request/?t=${req.token}#register`, label: label(msg("lead.planOf.228")) } } : {};
      return { primary: { kind: "link", href: "/trade/papers/", label: label(msg("lead.planOf.229")) } };
    }
    case "line.name": return { primary: { kind: "link", href: req ? `/request/?t=${req.token}#line` : "#line", label: label(msg("lead.planOf.712")) } };
    case "bl.draft": case "bl.issue": case "bl.amend": return { primary: { kind: "link", href: req ? `/request/bl/?t=${req.token}` : `/trade/bl/?id=${s.id}`, label: label(msg(id === "bl.issue" ? "lead.planOf.730" : "lead.planOf.722")) } };
    case "bl.check": return { primary: { kind: "link", href: req ? `/request/?t=${req.token}#draft` : `/trade/bl/?id=${s.id}`, label: label(msg("lead.planOf.138")) } };
    case "ebl.release": case "ebl.give": return { primary: { kind: "link", href: me.via ? `/request/?t=${me.via}#ebl` : "/trade/#titles", label: label(msg("lead.planOf.239")) } };
    case "ebl.toPaper": return { primary: { kind: "link", href: me.via ? `/request/?t=${me.via}#ebl` : "/trade/#titles", label: label(msg("lead.planOf.239")) } };
    case "ebl.pass": case "ebl.forward": case "ebl.amendAsk": return { primary: { kind: "link", href: "/trade/#titles", label: label(msg("lead.planOf.239")) } };
    case "ebl.surrender": { const doc = eblHeldDoc(st, s, me.org.id), e = eblOf(doc), to = e ? surrenderee(st, s, e) : undefined;
      const no = lastEblStep(doc, "surrendered");
      if (doc && no?.code === "SREJ" && no.by) return { primary: { kind: "surrender", doc: doc.id, label: label(msg("lead.planOf.98", { by: { org: no.by } })) }, secondary: message(no.by) };
      return doc ? { primary: { kind: "surrender", doc: doc.id, label: label(to ? msg("lead.planOf.100", { line: { code: words.L(partyLabel(st, s, to)) } }) : msg("lead.planOf.688")) } } : {}; }
    // (the agent's answer to a surrender names what it does: accept it, the owner, 18 December)
    case "ebl.issuePaper": case "ebl.accept": return { primary: { kind: "link", href: me.via ? `/request/?t=${me.via}#ebl` : "/trade/#asked", label: label(msg(id === "ebl.accept" ? "lead.planOf.893" : "lead.planOf.15")) } };
    // (the financing card on the bank's space for the file: its decision)
    case "financing.answer": return { primary: { kind: "link", href: space ? `/request/?t=${space.token}#financing` : `/trade/shipment/?id=${s.id}#financing`, label: label(msg("lead.planOf.325")) } };
    // (the documents the importer sends on itself: all at once, or each by hand)
    case "documents.sendOn": return { primary: { kind: "send", label: label(msg("lead.planOf.210")) }, secondary: { kind: "release", label: label(msg("lead.planOf.211")) } };
    case "goods.release": return { primary: { kind: "link", href: space ? `/request/?t=${space.token}#goods` : `/trade/shipment/?id=${s.id}#goods`, label: label(msg("lead.planOf.423")) } };
    // (at the carrier's agent's counter, outside Sila: the agent is who it writes to)
    case "do.collect": return { primary: message(s.agent ?? s.line) };
    case "declaration.prepare": case "declaration.complete": case "declaration.approve": case "declaration.file": return me.ws === "broker" ? { primary: sheet } : {};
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
  const drawn = stepsOf(s, now, !creditPending(st, s), st.bankSets ?? [], st.docs), dated = new Map(drawn.map((x) => [x.key, x]));
  // (in the order the file's steps fall due, as every party reads them: the broker's papers where they are due, after the
  // supplier's documents and before the loading; steps-order, manual run 2)
  // (the whole file's order where the view carries it, so a party shown less of the file reads its steps in the same
  // order as everyone; a step that order doesn't have stays after the step it followed: one rank each, a total order)
  const order = s.stepOrder?.length ? s.stepOrder : drawn.map((x) => x.key), live = stepsNow(st, s, now);
  let prev = -1;
  const rank = new Map(live.map((x) => { const i = order.indexOf(x.key); prev = i >= 0 ? i : prev + 0.001; return [x.key, prev] as const; }));
  return [...live].sort((x, y) => rank.get(x.key)! - rank.get(y.key)!).map((x): Step => {
    const was = dated.get(x.key), rows = x.acts.flatMap((a) => (a.row ? s.checklist.filter((i) => i.key === a.row) : []));
    // (who does it: whoever has an act in it still to do; finished, whoever did it)
    // (an act of the broker's while the file has none is the broker's still, not named: engine.ts UNNAMED_BROKER)
    const orgOf = (a: (typeof x.acts)[number]) => a.org ?? (a.act.by === "broker" ? brokerAwaited(s) ?? UNNAMED_BROKER : undefined);
    const doing = x.acts.filter((a) => a.state !== "done" && !!orgOf(a));
    // (in a view of the file, the day and the name the whole file gives the step: the importer and its broker read the
    // same, whatever either isn't shown; view.ts stepFactsOf)
    const f = s.stepFacts?.[x.key];
    const who = f?.who ?? [...new Set((doing.length ? doing : x.acts).map(orgOf).filter((o): o is string => !!o))];
    const when = f ? f.when : was?.when, since = f ? f.since : was?.since;
    return { key: x.key, state: x.state, who, items: rows, ...(when ? { when } : {}), ...(since ? { since } : {}), ...(was?.released ? { released: true as const } : {}) };
  });
}

/** The file's steps, from the act table, each dated as stepsOf dates it. */
export const fileSteps = (st: State, s: Shipment, now: number): Step[] => stepsFromActs(st, s, now);
