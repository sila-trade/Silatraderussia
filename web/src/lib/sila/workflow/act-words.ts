import type { MailKind } from "../mail";
import { counted, countOf, edged, fragment, msg, renderBi, type Msg, type Ref } from "../msg";
import { agencyDecides } from "../agency";
import { byHand, surrenderee } from "../parties";
import { throughBanks, type BankAct, type BankActKind, type BankSet, type ChecklistItem, type Doc, type DocType, type Shipment, type State, type Ebl } from "../types";
import { billForm, billOn, customsAt, DOC, docOn, docsNamed, dueWords, incotermOf, papersFor, sellerCarries, TRANSPORT_ITEMS } from "../catalog";
import { answersCall, bankCalls, advancePending, creditPending, lastToPresent, actName, actTo, honourOf, eucp, examineBy, goodsInstructionWhat, originalsLast, type OriginalsStep, chargesOnImporter, creditNames, creditOf, DISPOSAL, financedBy, refIn, heldOn, shortAsked, shortList, shortSentOf, instructionWhat, payByOf, presentationDue, presentBy, requestName, returnFreeFrom, unpaidAdvice, unpaidCalls, unpaidInstruction, unpaidInstructionKind, importerAsk, docsWithBank, awaitingOriginals } from "../bank";
import { setAtBank } from "./act-rules";
import { adviceNoticeWords, answerNoticeWords, collectingBankLine, creditRequestGoes, heldNext, releaseHow, tenorOff } from "../bank-words";
import { fileTitle } from "../titles";
import { collectAtBank, guaranteeBankFor, billRevisedForGoods, doAgainstWords, eblOnFile, eblHeldDoc, eblPasser, lastEblStep, handOverBy, originalsAt, originalsRecord, originalsSending, originalsLine, originalsReceived, guaranteeStage, guaranteeLine, guaranteeBank, deliveredOnGuarantee, billIssuerOnFile, billShipper, billStage, draftBill, eblBackOnPaper, eblDocsOf, eblInSila, eblLive, eblOf, guaranteeOf, guaranteeReturned, isEbl, originalsToReturn, telexRelease, guaranteeOut, eblActiveHolder, eblHolderOf, eblActive, eblLastStep } from "../bills";
import { actsOf, replacementOf, advanceSentOf, adviceOf, amendmentAnswer, amendmentOf, amendmentState, cancelAccepted, cancelOutcome, collectingAnswer, collectingOf, collectionDeclinedBy, creditCancelled, creditCancelOf, creditDeclinedOf, financingAnswer, financingGranted, financingKind, holdingBank, holdInstruction, holdReleased, instructionKind, instructionOf, keptOf, maturityAnswer, paysAtMaturity, presentedOn, waiverOf, waives } from "../money";
import { byDue } from "../process";
import type { Bi } from "../../i18n";
import { eblToAmend } from "./trace";
import { bankToLink, actsNow, creditHeld, leadAct, orgIn, producers, strayHold, TIMES, type ActNow, type Acts } from "./acts";
import { hadEarlier, importerSide, releasePlan, seesDoc, usersOf } from "../view";
import { previousVersion, amendmentAsked, rowAskedAt, docIn, fromQuestion, questionOpen, questionThread, keptByImporter, requestSent, rowDoc, rowDocId, rowQuestion, rowReason, refusingBank, sentBack, sentBackBy, checkSentBack } from "../rows";
import { customsQuestions, declarationOf, declStage, draftDropped, filedInCustoms } from "../declared";
import { declarationGaps, declItems, dutyOnFiling, gapsSaid } from "../filing";
import { lapseWords } from "../procedure";
import { listIn, lowerFirst, lowerFirstRu, ruOf, upperFirst } from "../../i18n";
import { versionChanges } from "../doc-words";
import { modeTerms } from "../mode-words";
import { originalsOwed, originalsWhat, sentSet } from "../originals";
import { brokerDeclinedOf, cancellationOf, clearanceParty, isCancelled, lastTurnedDown, namedBroker, openedShipped, orderAnswer, orderOf } from "../stage";
import { eblReady, kybStatus } from "../kyb";
import { awaitsVerification, bankJoined, bankKeepsGoods, byLink, canReclassify, papersMissing, remindable } from "../policy";
import { fmtDate, homeDay, sentences } from "../../format";
import { amendmentWaiting, endorsedKey, shippedOn, shipped as transportIn } from "../engine";
import { datesInOrder, departureCome } from "../arrival";
import { isAsk, agentOf, agentRoleOf, issuerOf, UNNAMED_AGENT, AGENT_ISSUES, reusedHere, suppliersOf, deliveredAgainst, askedRecently, CHECK, dueOf, isActionable, rowSender, isDeclared, isDueSoon, isOpen, isOverdue, momentPassed, namedParties, openedSinceAsked, releaseOf, remindedToday, transportDoc, underHouseBill, partiesOf } from "../engine";
import { atCustoms } from "../policy";
import { CUSTOMS } from "../gov";

/**
 * The words of the act table (docs/build/PROCESS-MODEL.md, step 3): a party's lead and the file's step list, drawn from
 * the engine (`leadAct`, `stepsNow`) in the catalogue's sentences only (msg-catalogue.ts, `plan.*`). Each act has its forms:
 * `do`, as its doer is asked to do it; `other`, as another waits for it; `done`, as it is told once done. Nothing here decides what is next.
 */

type St = Pick<State, "requests" | "notices" | "bankSets" | "docs" | "orgs" | "mandates">;

/** An act in one of its forms. */
/** The supplier's own documents, issued by it: "your proforma invoice". */
const SUPPLIER_OWN: string[] = ["PROFORMA", "INV", "PL", "BOE"];

export function actMsg(s: Shipment, a: ActNow, form: "do" | "other" | "done" | "yours", st?: Pick<State, "docs" | "bankSets"> & Partial<Pick<State, "orgs" | "papers">>): Msg {
  // (what customs or an agency asked for: by whom, as the party asked reads it; manual run E4)
  const row = a.row ? s.checklist.find((i) => i.key === a.row) : undefined;
  if (row && fromQuestion(row)) return msg("plan.asked", { form: { key: form }, org: { org: a.org ?? s.importer, role: true }, by: { text: askerOf(s, row, st) }, doc: { text: askedName(row) } });
  // (a document asked for by a name of its own, read by the others: by that name, never "the other document")
  if (row && row.type === "OTHER" && isAsk(row) && form !== "do") return msg("plan.asked", { form: { key: form }, org: { org: a.org ?? s.importer, role: true }, by: { text: { en: "", ru: "" } }, doc: { text: askedName(row) } });
  // (the carrier's agent issues the delivery order for the importer, named: an agent reads many consignees' orders)
  if (a.row && a.act.doc === "DO" && form === "do" && !!a.org && a.org !== s.importer && ["agent", "line"].includes(a.act.by)) return msg("lead.planOf.692", { order: { docType: "DO" }, name: { org: s.importer } });
  // (the delivery order of a company not on Sila, which the broker or the importer collects at its counter and records:
  // collected, never issued; matrix run, laptops, 17 December)
  // (and the order still the broker's or the importer's own row, no agent named yet: collected all the same, never sent;
  // matrix run, chicken, 17 December)
  if (row && a.act.doc === "DO" && form !== "done" && !!a.org && (a.offline ? a.org !== row.owner : !["agent", "line", "forwarder"].includes(a.act.by))) {
    const agent = row.owner !== a.org ? row.owner : s.agent;
    return msg("plan.do.collect", { form: { key: form }, org: { org: a.org, role: true }, doc: { docType: "DO" }, from: { key: agent ? "yes" : "no" }, agent: { org: agent ?? a.org } }); }
  // (the carriers, the agents and the banks issue the documents they send; any other company sends what it was given)
  // (a document another company sends for its owner, handed to it: "Send the commercial invoice for Ningbo Everbright
  // Lighting"; seller-forwarder)
  const forOwner = row && a.org && row.owner !== a.org && rowSender(s, row) === a.org ? row.owner : undefined;
  if (a.row && a.act.doc) {
    const send = { form: { key: form }, org: { org: a.org ?? s.importer, role: true as const }, verb: { key: form !== "done" && row && sentBack(row) ? "correct" : forOwner ? "for" : ["line", "forwarder", "agent", "bank"].includes(a.act.by) ? "issue" : a.act.by === "supplier" && SUPPLIER_OWN.includes(a.act.doc) ? "own" : "send" }, owner: { org: forOwner ?? s.importer } };
    // (a row of no document type of its own, a rule's: by the row's name, never "the other document")
    return msg("plan.send", { ...send, doc: { text: row && row.type === "OTHER" ? askedName(row) : docOn(s, a.act.doc), noun: true } });
  }
  // (the importer's answer to its bank: settling under a credit, paying or accepting under a collection)
  if (a.act.id === "importer.honour") { const adv = st ? adviceOf(setAtBank(st, s)) : undefined, fin = financedBy(s);
    // (financed by its bank: it signs the bank's drawdown request for the amount)
    if (form === "do" && adv && fin && st?.orgs && s.bank) return msg("lead.planOf.169", { owns: { text: shortOf(st, s.bank), owns: true as const }, adviceTotal: { money: adv.amount, currency: adv.currency } });
    return msg("plan.honour", { form: { key: form }, org: { org: a.org ?? s.importer, role: true }, kind: { key: s.payment === "lc" ? "lc" : s.collection === "da" ? "da" : "other" }, bank: { org: s.bank ?? s.importer },
      asked: { key: adv ? "yes" : "no" }, amount: { money: adv?.amount, currency: adv?.currency }, client: { key: form === "do" ? forClient(st, s) : "no" } }); }
  // (the shipper asked for a change to the line's draft: its own fix, in the shipper's words; DCSA eBL 3.0 (draft))
  if (a.act.id === "bl.draft" && form === "do" && changesAsked(s)) return msg("plan.bl.changes", { shipper: { org: billShipper(s) ?? s.exporter } });
  // (no bank named for the credit yet: naming it is the step, the request going with it; bank-space, manual run E5, F30)
  if (a.act.id === "credit.apply" && form === "do" && !s.bank && !creditDeclinedOf(s)) { const what = fragment(msg("lead.planOf.590", { credit: { docType: "LC" } }));
    return msg("lead.planOf.593", { what: { text: { en: what.en, ru: ruOf(what) } } }); }
  // (the documents released to the importer that settled under a credit or signed the bank's drawdown request: named in
  // the title, as the release is to it alone)
  if (a.act.id === "documents.release" && form === "do" && st && setAtBank(st, s)?.drawee?.pay && (s.payment === "lc" || !!financedBy(s)))
    return msg("lead.planOf.365", { buyer: { text: shortOf(st, s.importer) } });
  // (the documents refused and held under a credit: the refusal leads the seller's correction and the applicant's waiver,
  // never a bare correction; UCP 600 Art. 16(c); manual run E5, F39, F40)
  // (returned since: the bank sent them back, and the seller corrects them and presents them again while the credit allows)
  if (form === "do" && st && (a.act.id === "set.again" || a.act.id === "waiver.answer")) { const x = setAtBank(st, s);
    if (x?.to && a.act.id === "set.again" && actsOf(x)?.at(-1)?.kind === "returned") return msg("lead.planOf.277", { at: { org: x.to } });
    if (x?.to && creditHeld(st, s)) return msg(a.act.id === "set.again" ? "lead.planOf.157" : "lead.planOf.158", { bankName: { org: x.to } }); }
  // (the beneficiary's answer to an amendment: the amendment by its number and the credit it amends; UCP 600 Art. 10(c))
  if (a.act.id === "amendment.answer" && form === "do" && st) { const x = amendmentWaiting(st, s), no = amendmentOf(x)?.no;
    if (x && no) return msg("lead.planOf.619", { part2: { code: `${no}` }, number: { code: `${x.number ?? ""}` } }); }
  // (the goods consigned to the bank, the seller's instruction to release them to a party it names: that party, URC 522 Art. 10)
  if (a.act.id === "goods.release" && form === "do") { const ins = holdInstruction(s); if (ins?.kind === "release") return msg("lead.planOf.424", { to: { code: ins.to ?? "" } }); }
  // (the broker named by whoever the importer left the clearance to: the shipment it is named for, as its link reads it;
  // CI release run 399, clearance)
  if (a.act.id === "broker.name" && form === "do") return msg("lead.planOf.71", { file: { code: s.id } });
  // (a company's verification: as it stands with Sila, its own step)
  if (a.act.id.endsWith(".verify")) return verifyMsg(a, form, st);
  // (the declaration nobody has prepared on this file, as when the importer moved it to another broker: that broker's step is to prepare it)
  if (a.act.id === "declaration.approve" && form === "do" && draftDropped(s)) return { id: "plan.declaration.prepare", p: { form: { key: form }, org: { org: a.org ?? s.importer, role: true }, ...ACT_VALUES["declaration.prepare"]!(s, st) } };
  // (an act's entry is its id's, with the values it names: held to the table by the act words test)
  return { id: `plan.${a.act.id}` as Msg["id"], p: { form: { key: form }, org: { org: a.org ?? s.importer, role: true }, ...(ACT_VALUES[a.act.id]?.(s, st) ?? {}) } };
}

/** A party's own act that waits only for a time, in its `do` form and the time; an act whose words say already when it
 * is done keeps them as they are ("Mark the goods released once customs releases them", never "… once the goods arrive"). */
const onceMsg = (s: Shipment, a: ActNow, time: string, st?: Parameters<typeof actMsg>[3]): Msg =>
  a.act.saysWhen ? actMsg(s, a, "do", st) : msg("plan.once", { act: { msg: actMsg(s, a, "do", st) }, time: { key: timeKey(time) } });

/** A document's due day as its sender reads it ("Due 8 Oct 2026."; "Was due …" once passed), after the asker's words. */
function rowDueWords(row: ChecklistItem, now: number, said?: Bi): Msg | undefined {
  const at = dueOf(row), quote = said ? { en: said.en.replace(/[.。\s]+$/, "") } : undefined;
  if (!at) return quote ? msg("lead.planOf.76", { part2: { text: quote } }) : undefined;
  const late = homeDay(at) < homeDay(now) ? "yes" : "no";
  return msg("plan.due", { said: { text: quote ?? { en: "" } }, quoted: { key: quote ? "yes" : "no" }, late: { key: late }, day: { date: at } });
}

/** Who asked for a row customs or an agency asked for: the agency by its name, else customs at the file's port. */
function askerOf(s: Shipment, row: ChecklistItem, st?: Partial<Pick<State, "orgs">>): Bi {
  const q = customsQuestions(s).find((x) => x.id === rowQuestion(row));
  return (q?.org && st?.orgs?.[q.org]?.short) || customsAt(s.post);
}
/** The document asked for, as its row names it without who asked ("Amended commercial invoice"). */
const askedName = (row: ChecklistItem): Bi => ({ en: lowerFirst(row.label.en.replace(/, asked by .*$/, "")), ru: row.label.ru?.replace(/, запрашивает .*$/, "") });

/** A company's verification for the eBL, as it stands: to register from its link, to give its papers, to give what
 * verifies it, to give it again once refused; once given, Sila's reviewer is verifying it (kyb.ts kybStatus). */
function verifyMsg(a: ActNow, form: "do" | "other" | "done" | "yours", st?: Pick<State, "docs" | "bankSets"> & Partial<Pick<State, "orgs" | "papers">>): Msg {
  const o = a.org ? st?.orgs?.[a.org] : undefined;
  if (form !== "do" || !o) return msg("plan.verify", { form: { key: form }, org: { org: a.org ?? "", role: true } });
  const k = kybStatus(o);
  if (a.act.id === "holder.verify") return !o.member ? msg("lead.planOf.226") : k === "refused" ? msg("notice.supplierRejected.1") : k === "review" ? msg("lead.planOf.9") : msg("notice.askKyb.1");
  return !o.member ? msg("lead.planOf.714") : !o.kyb ? (papersGiven(st, o.id) ? msg("lead.planOf.9") : msg("lead.planOf.717")) : k === "refused" ? msg("notice.supplierRejected.1")
    : k === "review" ? msg("lead.planOf.9") : msg("notice.askKyb.1");
}
/** A company in Russia verified on its papers (policy.ts givesPapers) that has given every one: Sila's reviewer checks them. */
const papersGiven = (st: Partial<Pick<State, "orgs" | "papers" | "docs">> | undefined, org: string) =>
  !!st?.orgs?.[org] && !!st.papers && !!st.docs && papersFor(st.orgs[org]).length > 0 && !papersMissing({ orgs: st.orgs, papers: st.papers, docs: st.docs }, org).length;
/** Whether a company's verification is with Sila's reviewer now, its own part given (the eBL's holder: its details given). */
export const verifyingNow = (st: Partial<Pick<State, "orgs" | "papers" | "docs">>, a: ActNow) => a.act.id.endsWith(".verify") && !!a.org
  && (kybStatus(st.orgs?.[a.org]) === "review" || (a.act.id !== "holder.verify" && !!st.orgs?.[a.org]?.member && !st.orgs[a.org].kyb && papersGiven(st, a.org)));

/** The values an act's words take: the documents it names, as the file names them. */
// (the counterparty each act is done with, where the file has one: the importer's bank, the importer, the carrier's agent)
const bank = (s: Shipment): Ref => ({ org: s.bank ?? s.importer });
const agent = (s: Shipment): Ref => ({ org: s.agent ?? s.line ?? s.importer });
/** (the originals as the file owes them: the bills of lading, the certificates that go on paper, or both; originals.ts) */
const owedWords = (s: Shipment, st?: Pick<State, "docs" | "bankSets">): Ref => ({ text: originalsWhat(s, (st && originalsOwed(st, s)) || { bills: true, certs: [] }), noun: true });
/** Whom a paper bill's originals go back to for its correction: its issuer. */
const originalsBackTo = (s: Shipment) => originalsToReturn(s)?.to;
/** Refused at the accepted draft's maturity: what the bank records, the seller instructs on and acts on is the draft. */
const onDraft = (x: BankSet | undefined) => !!x && (paysAtMaturity(x) === false || unpaidAdvice(x)?.kind === "dishonoured");
/** What an act's doer reads under it beyond its name: what the bank found, by when, what else may happen meanwhile. */
/** The accepted draft as the importer or the seller reads it: accepted at the bank, its maturity as recorded, and the
 * tenor's own day beside it where it differs (manual run E6, file D). */
function draftWords(st: St, s: Shipment, org: string): Msg | undefined {
  const x = setAtBank(st, s), acc = x ? [...(actsOf(x) ?? [])].reverse().find((k) => k.kind === "accepted") : undefined;
  if (!x || !acc?.maturity || !s.bank) return undefined;
  const v = { bank: { org: s.bank }, ref: { code: refIn(acc.ref) }, maturity: { date: acc.maturity }, off: { text: tenorOff(acc) } };
  return org === s.importer ? msg("plan.draft.pay.body", v) : org === s.exporter ? msg("plan.draft.matures", v) : undefined;
}

/**
 * The seller's credit under its own documents and its presentation: the credit's own days, each said once (UCP 600
 * Art. 6(d), 14(c), 29(c)): before the goods ship, its latest shipment date and its expiry; once the transport document
 * is in, the last day to present; that day gone, late, at the bank it is presented to; a shipment after the latest
 * shipment date, the amendment it needs. With the days it gives, so the document's own due day isn't said again.
 */
export function creditLine(st: St, s: Shipment, now: number): { lines: Msg[]; days: string[] } | undefined {
  const credit = s.payment === "lc" ? creditOf(st as never, s) : undefined;
  if (!credit) return undefined;
  const today = homeDay(new Date(now).toISOString()), presentLast = presentBy(st as never, s), fixed = transportIn(s), shipped = fixed || departureCome(s.etd, now);
  const sailedDoc = fixed ? transportDoc(st as never, s) : undefined, sailed = sailedDoc ? shippedOn(sailedDoc) : undefined, lateOn = sailed ?? s.etd;
  const importer = { org: s.importer }, ref = { code: credit.ref ?? "" };
  const lateShip = credit.latestShipment && lateOn && !datesInOrder(lateOn, credit.latestShipment)
    ? msg(sailed ? "lead.planOf.shippedLate" : "lead.planOf.865", { etd: { date: lateOn }, latestShipment: { date: credit.latestShipment }, importer })
    : credit.latestShipment && !shipped && homeDay(credit.latestShipment) < today ? msg("lead.planOf.866", { latestShipment: { date: credit.latestShipment }, importer }) : undefined;
  const shipBy = credit.latestShipment && !shipped && !lateShip ? credit.latestShipment : undefined, expires = credit.expiry;
  // (the expiry as the last day to present has it: a day the banks are shut on runs to the next banking day, UCP 600 art. 29 a)
  const expiresOn = lastToPresent(st as never, s).expiry;
  const presentLate = !!presentLast && homeDay(presentLast) < today, sameDay = !!shipBy && !!expires && homeDay(shipBy) === homeDay(expires);
  const at = creditNames(credit), presentAt = at ? { en: at, ru: at } : shortOf(st, s.bank ?? s.importer);
  const lines: Msg[] = presentLate && presentLast ? [msg("lead.planOf.867", { ref, presentAt: { text: presentAt }, presentLast: { date: presentLast } })]
    : fixed && presentLast ? [msg("lead.planOf.868", { ref, presentLast: { date: presentLast } })]
    : [...(sameDay ? [msg("lead.planOf.869", { ref, shipBy: { date: shipBy! } })] : shipBy ? [msg("lead.planOf.887", { ref, shipBy: { date: shipBy }, expires: { date: expiresOn! } })]
      : expires ? [msg("lead.planOf.870", { ref, expires: { date: expiresOn! } })] : []), ...(shipped || lateShip ? [] : [msg("lead.planOf.871", { importer })])];
  const days = presentLate ? [] : [...(presentLast ? [homeDay(presentLast)] : []), ...(shipBy ? [homeDay(shipBy)] : [])];
  return { lines: [...lines, ...(lateShip ? [lateShip] : [])], days };
}

const ACT_BODY: Record<string, (st: St, s: Shipment, now: number) => Msg | Msg[] | undefined> = {
  // (the seller's instruction on the goods consigned to the bank, as it gave it; URC 522 Art. 10)
  "goods.release": (_st, s) => { const ins = holdInstruction(s); return ins?.kind === "release" ? msg("lead.planOf.425", { part2: { org: s.exporter }, day: { date: ins.at }, to: { code: ins.to ?? "" } }) : undefined; },
  // (a seller delivering under D terms that the importer left the clearance to: it names the broker once it accepts)
  "order.accept": (_st, s) => (s.exporter && clearanceParty(s) === s.exporter ? msg("plan.order.clears") : undefined),
  // (the eBL's holder: registered from its link, then verified, before it passes the eBL on; refused, why first)
  "holder.verify": (st, s) => {
    const h = eblPasser(st, s), o = h ? st.orgs[h] : undefined;
    if (!o) return undefined;
    if (!o.member) return msg("lead.planOf.227", { ready: { key: eblReady(st, o.id) ? "yes" : "no" } });
    const k = kybStatus(o);
    return k === "refused" && o.kyb?.refused ? [msg("notice.applyRules.lines", { lines: { list: o.kyb.refused.reasons.map((r) => ({ text: r })) } }), msg("lead.planOf.233")]
      : k === "review" ? msg("lead.planOf.234") : msg("lead.planOf.236");
  },
  // (its own carriage to book under E and F terms: with a carrier or a forwarder, the seller told when and where to hand
  // the goods over, and the dates added once booked; Incoterms 2020 B4, B10; manual run 11, M143)
  // (the importer's forwarder books it for its client, which contracts the carriage under the terms: it books with a
  // carrier, never "with a carrier or a forwarder"; Incoterms 2020 B4, Civil Code Art. 801)
  "carriage.book": (_st, s) => { if (s.etd) return undefined;
    const exw = incotermOf(s.incoterm).rule === "EXW", fwd = !!s.forwarder && orgIn(s, "booking") === s.forwarder, client = { org: s.importer };
    const sellers = { list: suppliersOf(s).map((o) => ({ org: o })) }, part2 = { text: modeTerms(s.mode).booked };
    return fwd ? (exw ? msg("lead.planOf.bookFor.exw", { client, name: { org: s.exporter } }) : msg("lead.planOf.bookFor", { incoterm: { code: s.incoterm ?? "" }, client, sellers, part2 }))
      : exw ? msg("lead.planOf.641", { name: { org: s.exporter } }) : msg("lead.planOf.642", { incoterm: { code: s.incoterm ?? "" }, sellers, part2 }); },
  // (what each agency decided on the goods from its own system, with its reference; a re-test keeps them held until the
  // results; agency-paths)
  // (and where the declaration stands first: approved, the broker files it in the customs system; CI release run 399, road)
  "release.record": (st, s, now) => { const d = agencyDecides(st as never, s), decl = declarationOf(s), at = decl.filedAt ?? decl.approvedAt;
    // (read by whoever marks the release: the broker itself where it runs the file for its client, view.ts importerSide)
    const self = importerSide({ orgs: st.orgs ?? {}, mandates: (st as Partial<Pick<State, "mandates">>).mandates ?? [] }, s) === s.broker;
    const said = [...(s.broker && at ? [msg("plan.release.declared", { self: { key: self ? "yes" : "no" }, filed: { key: decl.filedAt ? "yes" : "no" }, broker: { org: s.broker }, at: { date: at }, no: { code: decl.tempNo ?? "none" } })] : []),
      ...(d.en.trim() ? [msg("notice.applyRules.2", { note: { text: { en: d.en.trim().replace(/[.\s]+$/, ""), ru: ruOf(d).trim().replace(/[.\s]+$/, "") } } })] : []),
      // (and, the declaration filed before the delivery order as Russia's order has it (ТК ЕАЭС ст. 114), the importer's
      // part in that order meanwhile: the original bill endorsed by it, which its broker collects the order against)
      ...((): Msg[] => { const dlv = s.checklist.some((i) => i.type === "DO" && isOpen(i)), line = dlv && at ? WAIT_BODY["do.collect"]?.(st, s, s.importer, now) : undefined;
        return line ? [line] : []; })()];
    return said.length ? said : undefined; },
  // (the company the importer left the clearance to names the brokerage: one the importer appointed takes the shipment once
  // it accepts, one new to it the importer appoints first; one that declined, said first with its reason; Y3-d)
  "broker.name": (_st, s) => msg("lead.planOf.73", { name: { org: s.importer } }),
  // (the importer marked the bank's request paid: when, its reference, and the release once the funds are in; the same
  // act releases the goods consigned to the bank; run K3 on Test, 10 November)
  "documents.release": (st, s) => { const x = setAtBank(st, s), said = x?.drawee, bank = x?.to;
    if (!x || !bank || !said?.pay) return undefined;
    const held = !!eblHeldDoc(st, s, bank), goods = holdingBank(s) === bank && !holdReleased(s);
    // (financed: the importer signed the bank's drawdown request, and pays nothing now; the same act releases the goods
    // consigned to the bank)
    const withGoods = goods ? msg("plan.goods.withRelease", { held: { key: held ? "yes" : "no" } }) : undefined, part2 = { text: withGoods ? fragment(withGoods) : { en: "", ru: "" } };
    if (financedBy(s) === "trust_receipt") return joined([msg("lead.planOf.369", { day: { text: { en: fmtDate(said.on ?? said.at, "en"), ru: fmtDate(said.on ?? said.at, "ru") } } }), msg(held ? "lead.planOf.370" : "lead.planOf.371", { part2 })]);
    if (financedBy(s) || s.collection === "da") return undefined;
    return msg("plan.release.marked", { lc: { key: s.payment === "lc" ? "yes" : "no" }, day: { date: said.on ?? said.at }, ref: { code: said.ref ?? "" },
      release: { msg: held ? msg("lead.planOf.360") : s.payment === "lc" ? msg("lead.planOf.372") : msg("lead.planOf.361") }, goods: { key: !goods ? "no" : held ? "held" : "yes" } }); },
  // (the broker files the approved declaration: who approved it and when, and that the importer marks the goods released)
  "declaration.file": (st, s) => { const d = declarationOf(s), who = d.approvedBy ? (st as Partial<Pick<State, "people">>).people?.[d.approvedBy]?.name : undefined;
    return msg("lead.planOf.488", { by: { text: who ?? st.orgs?.[s.broker ?? ""]?.short ?? { en: "", ru: "" } }, on: { date: d.approvedAt }, name: { org: s.importer },
      self: { key: importerSide({ orgs: st.orgs ?? {}, mandates: (st as Partial<Pick<State, "mandates">>).mandates ?? [] }, s) === s.broker ? "yes" : "no" } }); },
  // (the originals on paper, by courier or with the truck: what they are, and who acts on one of them; manual run 9, M134)
  "originals.send": (st, s) => { const o = originalsOwed(st, s); if (!o) return undefined;
    const what = originalsWhat(s, o), one = !o.bills && o.certs.length === 1;
    return o.how === "truck" ? msg("lead.planOf.875", { length: { key: one ? "yes" : "no" }, what: { text: what } })
      : msg("lead.planOf.742", { what: { text: what }, why: { msg: o.bills ? (s.mode === "land" ? msg("lead.originals.why.land")
        : msg("lead.originals.why.agent", { agent: { text: (s.agent && st.orgs?.[s.agent]?.name) || agentOf(st as never, s) }, order: { docType: "DO" } })) : msg("lead.originals.why.cert", { n: { n: o.certs.length } }) } }); },
  // (its bank's transfer confirmation in: the seller checks the money against it)
  "advance.confirm": (st, s) => { const mt = s.checklist.find((i) => i.type === "SETTLE" && docIn(i)), doc = rowDoc(st, mt);
    const said = advanceSentOf(s);
    // (a transfer confirmation that differs from the proforma says how, the account or the currency it went in, before the
    // seller confirms what reached it; CI release run 399, defects-money)
    // (and how much it says went: the seller checks that against what reached its account; manual run 08)
    const part2 = { code: doc?.number ? ` ${doc.number}` : "" }, total = { money: doc?.total, currency: doc?.currency ?? "" }, off = s.checks.find((c) => c.key === "transfer" && c.state !== "pass");
    const how = off ? msg("notice.applyRules.2", { note: { text: { en: upperFirst(off.detail.en.replace(/[.\s]+$/, "")), ru: ruOf(off.detail).replace(/[.\s]+$/, "") } } }) : undefined;
    return mt ? (how ? [msg("lead.planOf.608", { part2, total }), how] : msg("lead.planOf.608", { part2, total })) : said ? msg("lead.planOf.606", { day: { date: said.on } }) : undefined; },
  // (what the proforma asks before shipment, and by when where it states its validity: Sila names no figure)
  "advance.pay": (st, s, now) => { const pf = rowDoc(st, s.checklist.find((x) => x.type === "PROFORMA" && docIn(x)));
    return msg("lead.planOf.680", { valid: { key: pf?.validUntil ? "yes" : "no" }, validUntil: { date: pf?.validUntil ?? new Date(now).toISOString() }, client: { key: forClient(st, s) } }); },
  // (the goods taken against the bank's shipping guarantee: the original bills, once in, go one to the agent for it)
  // (only once the agent has delivered against it, as the line says: before then the guarantee is only recorded)
  "originals.receive": (st, s) => { const g = guaranteeOf(s);
    // (outside the banks, the original bills on their way to it by courier: who sent them, and why it records them; the
    // delivery order is collected against one; CI release run 399, advance-paper)
    if (!g || !s.agent || !deliveredOnGuarantee(s)) { const sent = originalsSending(s), from = originalsOwed(st, s)?.from ?? s.exporter;
      if (!sent || throughBanks(s)) return undefined;
      // (with the bank's shipping guarantee standing for them, an original goes to the agent in its place, and the
      // guarantee back to the bank; by-hand review of advance on paper, 30 November)
      if (g && !guaranteeReturned(s)) return msg("lead.originals.guaranteed", { name: { org: from, role: true }, courier: { code: sent.courier?.trim() || "none" }, day: { date: sent.at },
        ref: { code: sent.ref?.trim() || "none" }, agent: { text: (s.agent ? st.orgs?.[s.agent]?.short : undefined) ?? agentOf(st as never, s) }, gBank: { text: guaranteeBankFor(st, s, s.importer) } });
      return msg("plan.originals.receive.body", { endorsed: endorsedKey(st, s), name: { org: from, role: true }, courier: { code: sent.courier?.trim() || "none" }, day: { date: sent.at }, ref: { code: sent.ref?.trim() || "none" },
        broker: { org: s.broker ?? s.importer, role: true }, order: { docType: "DO" }, agent: { text: (s.agent ? st.orgs?.[s.agent]?.short : undefined) ?? agentOf(st as never, s) } }); }
    const from = originalsOwed(st, s)?.from ?? s.exporter, sent = originalsSending(s);
    const where = sent ? msg("lead.planOf.215", { name: { org: from, role: true }, courier: { code: sent.courier ?? "" }, day: { date: sent.at } }) : msg("lead.planOf.216", { name: { org: from, role: true } });
    return msg("lead.planOf.219", { agent: { org: s.agent, role: true }, bank: { text: guaranteeBankFor(st, s, s.importer), owns: true }, ref: { code: g.ref }, where: { msg: where } }); },
  // (the goods delivered against the bank's guarantee and the original bills free: one handed in for it; bills.ts)
  "guarantee.handIn": (st, s) => msg("plan.guarantee.handIn.body", { ref: { code: guaranteeOf(s)?.ref ?? "" }, bank: { text: guaranteeBankFor(st, s, s.importer) }, why: { key: originalsReceived(s) ? "in" : "released" } }),
  "guarantee.toBank": (st, s) => { const line = guaranteeLine(st, s, s.importer); return [...(line ? [say(line)] : []), msg("lead.planOf.222")]; },
  "guarantee.cancel": (st, s) => { const bank = guaranteeBank(s), line = bank ? guaranteeLine(st, s, bank) : undefined; return [...(line ? [say(line)] : []), msg("lead.planOf.316")]; },
  // (what the bank does in its own system and what releases the documents, then the record of it here: the declaration
  // waits on it, until the bank's shipping guarantee frees the goods; manual run 13, M151)
  // (a bank yet to take the collection on reads its choice, Sila or its own system: never also "isn't on Sila")
  // (once the declaration is filed, the release is recorded for itself: no "so the broker can declare"; RA-123)
  "bank.settle": (st, s) => { const take = s.payment === "cad" && !collectingOf(s); return [msg("plan.bank.settle.body", { joined: { key: take || bankJoined(st, s, s.bank ?? "") ? "yes" : "no" },
    kind: { key: take ? "take" : s.payment === "lc" ? "lc" : s.collection === "da" ? "da" : "other" }, da: { key: s.collection === "da" ? "yes" : "no" },
    credit: { docType: "LC" }, draft: { docType: "BOE" }, named: { key: s.broker && !guaranteeOf(s) && !filedInCustoms(s) ? "yes" : "no" }, broker: { org: s.broker ?? s.importer } }),
    // (and the bank's shipping guarantee where it stands, once the goods were taken against it)
    ...(guaranteeOf(s) && guaranteeLine(st, s, s.importer) ? [say(guaranteeLine(st, s, s.importer)!)] : [])]; },
  // (who sent what is to go on, unless some are the importer's own: then the title alone)
  "documents.sendOn": (st, s) => { const g = releasePlan(st, s), docs = (g?.docs ?? []).map((id) => st.docs[id]).filter((d) => !!d);
    // (one a check sent back goes on to the broker alone, with why it came back: view.ts releasePlan)
    const back = docs.flatMap((d) => { const it = s.checklist.find((i) => rowDocId(i) === d.id), why = rowReason(it); return it && checkSentBack(it) && why ? [msg("plan.documents.sendOn.back", { doc: { docType: d.type }, reason: { text: why } })] : []; });
    if (!docs.length || docs.some((d) => d.submittedBy === s.importer)) return back.length ? back : undefined;
    const kinds = [...new Set(docs.map((d) => d.type))];
    // (a list of more than two kinds, named in the title where they all go to the same parties, ACT_VALUES below: said
    // here as "they", never the list again; one or two are named again with who they came from, as their rows read)
    const named = kinds.length > 2 && !!g && g.to.length > 0 && g.plan.every((x) => x.to.length === g.to.length);
    const body = msg("plan.documents.sendOn.body", { named: { key: named ? "yes" : "no" }, what: { list: kinds.map((k) => { const n = docsNamed(s, k, docs.filter((d) => d.type === k).length); return { text: { en: lowerFirst(n.en), ru: lowerFirstRu(ruOf(n)) } }; }) },
      from: { list: [...new Set(docs.map((d) => d.submittedBy))].map((o) => ({ org: o })) }, many: { key: docs.length > 1 ? "yes" : "no" } });
    // (a new version of what they had: it replaces the version sent before; R21 on Test, D269)
    const had = (g?.to ?? []).some((o) => docs.every((d) => hadEarlier(st as never, s, d.id).includes(o)));
    return had ? [body, msg("lead.planOf.203", { many: { key: docs.length > 1 ? "yes" : "no" } }), ...back] : back.length ? [body, ...back] : body; },
  // (refused and held, or returned: what the bank said, and the corrected documents presented again while the credit allows)
  "set.again": (st, s, now) => { const x = setAtBank(st, s), r = x && [...(actsOf(x) ?? [])].reverse().find((k) => k.kind === "discrepant"); if (!x || !r) return undefined;
    const by = presentBy(st, s), live = !!by && homeDay(new Date(now).toISOString()) <= homeDay(by);
    return msg("plan.set.again.body", { note: { text: { en: r.note ?? "" } }, said: { key: r.note ? "yes" : "no" }, by: { date: live ? by : undefined }, waive: { key: !waiverOf(x) && (r.disposal === "holding" || r.disposal === "waiver") ? "may" : waiverOf(x) && !waives(x) ? "no" : "other" }, importer: { org: s.importer } }); },
  // (the documents presented under the credit: what reached the bank, for its decision; UCP 600 Art. 14, 16)
  "credit.examine": (st, s) => { const x = setAtBank(st, s); if (!x) return undefined; const ref = creditOf(st, s)?.ref;
    const by = examineBy(x);
    return msg("plan.credit.examine.body", { seller: { org: s.exporter }, count: counted("document", x.docs.length), hasRef: { key: ref ? "yes" : "no" }, ref: { code: ref ?? "" }, hasBy: { key: by ? "yes" : "no" }, by: { date: by } }); },
  "bl.draft": (_st, s) => { if (billRevisedForGoods(s)) return msg("notice.correctDetails.2"); if (!changesAsked(s)) return undefined; const note = draftBill(s)?.notes.at(-1)?.text.replace(/[.\s]+$/, "");
    return msg("lead.planOf.725", { replace: { code: note ?? "" }, asked: { key: note ? "yes" : "no" } }); },
  // (a paper bill, or an eBL switched to paper: the delivery order is issued against an original endorsed by the importer,
  // as at any agent's counter; never under a shipping guarantee, which bills.ts guaranteeLine says; R22b)
  // (else the charges settled, as under a sea waybill or a released bill: issued in the name of the consignee the transport
  // document names, whoever collects it; manual run E7, D889)
  // (through the banks, the importer's bank releases the originals: by its name, or to a broker that isn't shown it, as
  // the importer's bank; D579, M3 F24)
  "do.collect": (st, s) => { if (!paperBill(st, s)) return guaranteeOf(s) ? undefined : msg("lead.planOf.551", { order: { docType: "DO" } });
    const body = msg("plan.do.collect.body", { endorsed: endorsedKey(st, s), bill: { text: billOn(s) }, importer: { org: s.importer }, order: { docType: "DO" } });
    if (originalsRecord(s)?.how !== "bank") return body;
    const x = setAtBank(st, s), gave = !!actsOf(x)?.some((k) => k.kind === "released") || originalsAt(st, s) === "importer" || !!originalsReceived(s);
    return [body, s.bank ? msg("plan.do.bankReleases", { bank: { org: s.bank }, gave: { key: gave ? "yes" : "no" }, importer: { org: s.importer } }) : msg("plan.do.importerBank", { gave: { key: gave ? "yes" : "no" } })]; },
  // (the applicant's answer: what the bank found, and the seller's corrected documents it may wait for instead)
  "waiver.answer": (st, s, now) => { const x = setAtBank(st, s), r = x && [...(actsOf(x) ?? [])].reverse().find((k) => k.kind === "discrepant"); if (!x || !r) return undefined;
    const by = presentBy(st, s), live = !!by && homeDay(new Date(now).toISOString()) <= homeDay(by);
    // (the documents the bank sent back for correction, said as that: the discrepancies may lie elsewhere, a late shipment
    // or presentation, which no document corrects; manual run E5)
    const back = (r.docs ?? []).filter((id) => !!st.docs[id]), note = r.note?.trim() ? msg("notice.applyRules.2", { note: { text: { en: r.note.trim().replace(/[.\s]+$/, ""), ru: r.note.trim().replace(/[.\s]+$/, "") } } }) : undefined;
    return [...(note ? [note] : []), ...(back.length ? [msg("lead.planOf.sentBack", { who: { key: "it" }, bank: { org: x.to! }, docs: { list: back.map((id) => ({ docType: st.docs[id]!.type })) }, seller: { org: s.exporter } })] : []),
      msg("plan.waiver.answer.body", { note: { text: { en: "", ru: "" } }, said: { key: "no" }, ref: { code: r.ref ?? "" }, seller: { org: s.exporter }, by: { date: live ? by : undefined } })]; },
  // (the corrected originals, the bank holding the rest from the first presentation)
  "set.originals": (st, s) => { const x = setAtBank(st, s), kept = keptOf(x) ?? []; if (!x || !kept.length) return undefined;
    const docs = (ids: string[]) => ({ list: ids.map((d) => st.docs[d]).filter(Boolean).map((d) => ({ docType: d.type })) });
    return msg("plan.set.originals.kept", { kept: docs(kept), fresh: docs(x.docs.filter((d) => !kept.includes(d))) }); },
  // (the bank's request under a collection: what it presented, when, what it asks and how to pay or accept, and the charges
  // the seller's instruction puts on the importer; presented again, on the seller's new terms; URC 522 Art. 21, 26)
  "importer.honour": (st, s) => { const x = setAtBank(st, s), adv = adviceOf(x), last = x ? actsOf(x)?.at(-1) : undefined; if (!x || !adv || !last) return undefined;
    // (financed by its bank, the importer pays nothing now: it signs the bank's drawdown request under its import loan)
    const fin = financedBy(s);
    if (fin && throughBanks(s)) {
      const a = financingAnswer(s), line = msg("plan.financed.line", { refIn: { code: refIn(a?.ref) }, hasDue: { key: a?.due ? "yes" : "no" }, due: { date: a?.due } });
      const how = msg("lead.planOf.173");
      if (s.payment === "lc") return [msg((actsOf(x) ?? []).some((k) => k.kind === "discrepant") ? "lead.planOf.835" : "lead.planOf.836", { ref: { code: refIn(last.ref) } }), line, how];
      return [msg("plan.honour.presented", { anew: { key: (actsOf(x) ?? []).some((k) => k.kind === "unpaid") ? "yes" : "no" }, sellerOwns: { org: s.exporter, owns: true }, count: counted("document", x.docs.length),
        day: { date: last.at }, request: { text: requestName(s), noun: true }, ref: { code: last.ref ? ` ${last.ref}` : "" } }), line, how];
    }
    // (under a credit, the bank honoured the documents, or the applicant's waiver of them, and asks to be reimbursed; UCP 600 Art. 7, 16(b))
    if (s.payment === "lc") return financedBy(s) ? undefined : msg("plan.honour.credit.body", { waived: { key: (actsOf(x) ?? []).some((k) => k.kind === "discrepant") ? "yes" : "no" },
      line: { msg: msg("bankRules.adviceLine.1", { adviceTotal: { money: adv.amount, currency: adv.currency }, by: { text: payByOf(adv.payBy) }, bank: { text: payingBank(st, s) } }) } });
    if (s.payment !== "cad") return undefined;
    // (the broker running the file for its client off Sila: the client pays or accepts, the broker records it; R2-89)
    if (forClient(st, s) === "yes") return msg("plan.honour.body.client", { sellerOwns: { org: s.exporter, owns: true }, count: counted("document", x.docs.length), day: { date: last.at },
      request: { text: requestName(s) }, hasNo: { key: last.ref ? "yes" : "no" }, no: { code: last.ref ?? "" }, kind: { key: s.collection === "da" ? "da" : "other" }, total: { money: adv.amount, currency: adv.currency } });
    const ebl = (x.docs ?? []).some((d) => !!eblOf(st.docs[d]) && !eblBackOnPaper(st.docs[d]));
    return msg("plan.honour.body", { anew: { key: (actsOf(x) ?? []).some((k) => k.kind === "unpaid") ? "yes" : "no" }, sellerOwns: { org: s.exporter, owns: true },
      count: counted("document", x.docs.length), day: { date: last.at }, request: { text: requestName(s) }, hasNo: { key: last.ref ? "yes" : "no" }, no: { code: last.ref ?? "" },
      kind: { key: s.collection === "da" ? "da" : "other" }, payBy: { text: payByOf(adv.payBy) }, ebl: { key: ebl ? "yes" : "no" },
      line: { msg: msg("bankRules.adviceLine.1", { adviceTotal: { money: adv.amount, currency: adv.currency }, by: { text: payByOf(adv.payBy) }, bank: { text: payingBank(st, s) } }) },
      charges: { key: chargesOnImporter(s, x) ? "yes" : "no" } }); },
  // (the collection unpaid, or the draft not accepted or unpaid at maturity: what the bank recorded, the importer's reason,
  // what the seller may instruct, and the day the bank may return them without its word; URC 522 Art. 26(c)(iii))
  "unpaid.instruct": (st, s) => { const x = setAtBank(st, s), a = x ? unpaidAdvice(x) : undefined; if (!x || !a) return undefined;
    const why = ((a.kind === "dishonoured" ? maturityAnswer(x)?.reason : x.drawee?.reason) ?? a.note ?? "").trim().replace(/[.。\s]+$/, "");
    // (the bank the step's heading names is "it" here: named once)
    return msg("plan.unpaid.instruct.body", { day: { date: a.at }, hasRef: { key: a.ref ? "yes" : "no" }, ref: { code: a.ref ?? "" },
      hasReason: { key: why ? "yes" : "no" }, reason: { text: { en: why } }, draft: { key: onDraft(x) ? "yes" : "no" }, until: { date: returnFreeFrom(x) },
      // (what its collection instruction already says the bank does with them unpaid, and the seller may change)
      ...((k) => ({ standing: { key: k ? "yes" : "no" }, said: { text: k ? instructionWhat(st, s, x, { kind: k, at: "", by: "" }) : { en: "" } } }))(unpaidCalls(s, x)) }); },
  // (the seller's instruction on the documents unpaid, as the bank acts on it; URC 522 Art. 26(c)(iii))
  "unpaid.act": (st, s) => { const x = setAtBank(st, s), ins = x ? unpaidInstruction(x) : undefined; if (!x || !ins) return undefined;
    // (what the seller instructed is the step's heading: here only how the bank records it)
    return msg("plan.unpaid.act.body", { what: { text: instructionWhat(st, s, x, ins) }, day: { date: ins.at }, kind: { key: unpaidInstructionKind(x) === "amend" ? "amend" : "other" }, request: { text: requestName(s) } }); },
  // (paid, by the importer or the party the seller had the documents released to: the proceeds to the seller's account, less
  // the bank's charges unless the importer bears them; URC 522 Art. 16, 21. The account is named only when the seller's
  // instruction typed it: the instruction can be its own copy alone, SC5)
  "proceeds.remit": (st, s) => { const x = setAtBank(st, s), last = x ? actsOf(x)?.at(-1) : undefined; if (!x) return undefined;
    const party = last?.kind === "delivered" ? instructionOf(x)?.to : undefined, k = s.collectionTerms, account = k?.account ? `${k.account}${k.remitting ? `, ${k.remitting}` : ""}` : "";
    // (financed by the importer's bank, the importer paid nothing: the bank's import loan paid; the seller is paid all the
    // same)
    const fin = party || last?.kind === "delivered" ? undefined : financedBy(s);
    return msg("plan.proceeds.remit.body", { fin: { key: fin === "trust_receipt" ? "trust" : "other" }, r: { code: refIn(last?.ref) }, other: { key: party ? "yes" : "no" }, party: { text: { en: party ?? "", ru: party ?? "" } }, importer: { org: s.importer },
      to: { key: account ? "yes" : "no" }, account: { code: account }, charges: { key: chargesOnImporter(s, x) ? "yes" : "no" } }); },
  // (named for a collection: what it takes on, and the goods consigned to it with it; URC 522 Art. 1(c), 10)
  "consignee.change": (_st, s) => { const bank = strayHold(s); return bank ? msg("plan.consignee.change.body", { bank: { org: bank }, declined: { key: collectionDeclinedBy(s, bank) ? "yes" : "no" }, to: { org: s.bank ?? s.importer } }) : undefined; },
  // (what goes to the bank named with the request for the credit: Sila sends it the sale's document and the licence)
  "credit.apply": (_st, s) => (!s.bank && !creditDeclinedOf(s) ? say(creditRequestGoes(s)) : undefined),
  // (a bank not on Sila: the importer reaches it as it usually does, and what it does there; manual runs M6 and M9)
  "bank.link": (st, s) => { const bank = bankToLink(st, s); if (!bank) return undefined;
    const asked = s.checklist.filter((i) => i.owner === bank && isOpen(i));
    // (the bank named to collect was e-mailed the request to take it on, on its link: actions.ts notify, QA CF-10)
    const collects = s.payment === "cad" && bank === s.bank;
    return [msg(collects ? "plan.bank.link.mailed" : "lead.planOf.655"), collects && !collectingOf(s) ? msg("lead.planOf.656", { owns: { text: shortOf(st, s.exporter), owns: true } })
      : msg("plan.bank.link.sends", { what: { list: asked.map((i) => ({ text: i.label, noun: true as const })) } })]; },
  "collection.take": (st, s) => msg("plan.collection.take.body", { importer: { org: s.importer }, sellerOwns: { org: s.exporter, owns: true }, da: { key: s.collection === "da" ? "yes" : "no" }, consigned: { key: !!s.bank && holdingBank(s) === s.bank ? "yes" : "no" } }),
  // (the documents taken up under the credit: the bank sends the applicant its request, or its drawdown request, as its
  // system issues it; UCP 600 Art. 7, 13)
  "credit.advise": (_st, s) => financedBy(s) === "trust_receipt" ? msg("lead.planOf.359") : msg("plan.credit.advise.body"),
  // (the documents in for collection: its request to the drawee is its presentation; URC 522 Art. 5)
  "collection.present": (st, s) => { const x = setAtBank(st, s); if (!x) return undefined;
    return msg("plan.collection.present.body", { seller: { org: s.exporter }, count: counted("document", x.docs.length), da: { key: s.collection === "da" ? "yes" : "no" }, request: { text: requestName(s), noun: true } }); },
  // (the accepted draft at maturity: where the importer accepted it and the day it falls due; URC 522 Art. 6, 11)
  "draft.pay": (st, s) => draftWords(st, s, s.importer),
  // (what the collecting bank advised missing or other than listed: the seller sends it, the bank records it in; URC 522
  // Art. 12(a))
  "short.send": (st, s) => { const x = setAtBank(st, s); return x && shortAsked(x) ? msg("lead.planOf.259", { list: { text: shortList(st, s, x) } }) : undefined; },
  "short.receive": (st, s) => { const x = setAtBank(st, s), sent = shortSentOf(x); if (!x || !sent) return undefined; const list = shortList(st, s, x, false);
    return msg("lead.planOf.355", { seller: { org: s.exporter }, part2: { text: { en: lowerFirst(list.en), ru: ruOf(list) } }, courier: { code: sent.courier ?? "" }, day: { date: sent.at }, ref: { code: sent.ref?.trim() || "none" } }); },
  // (the seller's collection instruction, what it gives: its documents go to the collecting bank with it; URC 522 Art. 4)
  "collection.instruct": (_st, s) => s.payment === "cad" ? msg("plan.collection.instruct.body", { da: { key: s.collection === "da" ? "yes" : "no" }, importer: { org: s.importer, role: true } }) : undefined,
  // (the bank's decision on the applicant's answer, given on its day)
  "credit.decide": (st, s) => { const x = setAtBank(st, s), w = waiverOf(x); return w ? msg("plan.credit.decide.body", { importer: { org: s.importer }, waive: { key: waives(x) ? "yes" : "no" }, day: { date: w.at } }) : undefined; },
};

/** The delivery order goes against an original bill handed in: a paper bill, or an eBL switched to paper, never a sea
 * waybill, a telex release or a shipping guarantee (bills.ts guaranteeLine says that one). */
const paperBill = (st: St, s: Shipment) => { if (s.mode !== "sea" || s.billKind === "swb" || telexRelease(s) || guaranteeOf(s)) return false;
  const bl = transportDoc(st, s);
  // (as the reader sees the file: a company the bill itself isn't shown to goes by the file's bill, paper since the switch)
  return bl ? (!isEbl(bl) || eblBackOnPaper(bl)) && bl.type !== "SWB" : s.mode === "sea" && s.billKind === "paper" || eblDocsOf(st, s).some((d) => eblBackOnPaper(d)); };
/** What a document's sender reads under its step beyond its due day: the delivery order, what it is issued against. */
const ROW_BODY: Partial<Record<DocType, (st: St, s: Shipment, org: string) => Msg | undefined>> = {
  // (against the bank's shipping guarantee, in place of an original: bills.ts guaranteeStage)
  // (and under the step of a company issuing it for the importer, whose heading names the importer: "the importer" here)
  DO: (st, s) => guaranteeOf(s) && guaranteeStage(s) === "recorded" ? guaranteeDoLine(s, guaranteeOf(s)!.ref)
    : paperBill(st, s) ? msg("plan.do.issue.body", { bill: { text: billOn(s) }, endorsed: endorsedKey(st, s) }) : undefined,
};
/** The shipper sent the line's draft back with a change asked: the line's to make. */
const changesAsked = (s: Shipment) => billStage(s) === "changes" && !billRevisedForGoods(s);
/** The file's bill as a draft's title names it: an eBL by its short name, as the trade says it; a paper bill in full. */
const billDoc = (s: Shipment) => ({ docType: billForm(s, "BL"), ...(eblInSila(s) ? { short: true as const } : {}) });
/** Whom another party waits on for an act: the company that does it, except the documents' payment or acceptance, which
 * the importer makes even where its broker records it for it off Sila (the drawee, URC 522 Art. 6–7; audit R2-89). */
const payer = (s: Shipment, a: ActNow): string => (a.act.id === "importer.honour" ? s.importer : a.org!);
/** the broker stands in for an importer off Sila (view.ts importerSide): the client pays, the broker records it */
const forClient = (st: Partial<Pick<State, "orgs" | "mandates">> | undefined, s: Shipment) =>
  importerSide({ orgs: st?.orgs ?? {}, mandates: st?.mandates ?? [] }, s) !== s.importer ? "yes" : "no";

export const ACT_VALUES: Record<string, (s: Shipment, st?: Pick<State, "docs" | "bankSets"> & Partial<Pick<State, "orgs">>) => Record<string, Ref>> = {
  // (by rail the carriage is arranged on a carriage request to the railway or its operator, not booked: Устав ж.д.
  // транспорта ст. 11; СМГС ст. 14; audit Obs-7c)
  "carriage.book": (s) => ({ rail: { key: s.mode === "rail" ? "yes" : "no" } }),
  "guarantee.handIn": (s) => ({ original: { msg: anOriginal() }, agent: { org: s.agent ?? s.line ?? s.importer } }),
  "guarantee.toBank": (s) => ({ ref: { code: guaranteeOf(s)?.ref ?? "" }, bank: { org: guaranteeBank(s) ?? s.bank ?? s.importer } }),
  "guarantee.cancel": (s) => ({ ref: { code: guaranteeOf(s)?.ref ?? "" } }),
  "bank.settle": (s) => ({ kind: { key: s.payment === "lc" ? "lc" : s.collection === "da" ? "da" : "other" }, bank: { org: s.bank ?? s.importer } }),
  // (what the importer sends on, and to whom, where every document goes to the same parties: named as the step's title;
  // else the parties that use them; view.ts releasePlan)
  // (read only where the importer's documents are seen: a party they are held from (view.ts heldItem) would name what it
  // sees instead, the broker reading "waiting for the importer to send the broker appointment to the customs post":
  // matrix run, fridges, 17 December)
  "documents.sendOn": (s, st) => { const g = st?.orgs && !s.checklist.some(keptByImporter) ? releasePlan(st as Parameters<typeof releasePlan>[0], s) : undefined;
    if (!g || !g.to.length || !g.plan.every((x) => x.to.length === g.to.length)) return { named: { key: "no" }, what: { list: [] }, to: { list: [] } };
    const types = g.docs.map((id) => st!.docs[id]?.type).filter((x): x is DocType => !!x), kinds = [...new Set(types)];
    return { named: { key: "yes" }, what: { list: kinds.map((k) => { const n = docsNamed(s, k, types.filter((x) => x === k).length); return { text: { en: lowerFirst(n.en), ru: lowerFirstRu(ruOf(n)) } }; }) },
      to: { list: g.to.map((o) => ({ org: o })) } }; },
  "collection.instruct": (s) => ({ bank: bank(s) }),
  // (the broker standing for its client off Sila names the client's bank, not its own: manual run RA-36)
  "collection.bank": (s, st) => ({ client: { key: forClient(st, s) } }),
  "proceeds.remit": (s) => ({ seller: { org: s.exporter } }),
  "ebl.forward": (s) => ({ bank: bank(s) }),
  "set.present": (s) => ({ bank: bank(s), pay: { key: s.payment === "lc" ? "lc" : "other" } }),
  "set.again": (s) => ({ bank: bank(s) }),
  // (the applicant's answer on the refused documents, and the bank's decision on it)
  "waiver.answer": (s, st) => ({ bank: bank(s), waive: { key: st && waives(setAtBank(st, s)) ? "yes" : "no" } }),
  "credit.decide": (s, st) => ({ seller: { org: s.exporter }, waive: { key: st && waives(setAtBank(st, s)) ? "yes" : "no" } }),
  // (presented again after a refusal, the bank holding the first originals: only the corrected ones go; UCP 600 Art. 16(c)(iii)(a))
  "short.send": (s) => ({ bank: bank(s) }),
  "set.originals": (s, st) => { const x = st && setAtBank(st, s), kept = keptOf(x) ?? []; return { bank: bank(s), kept: { key: kept.length ? "yes" : "no" }, fresh: { n: (x?.docs ?? []).filter((d) => !kept.includes(d)).length } }; },
  "collection.present": (s) => ({ importer: { org: s.importer }, what: { text: requestName(s), noun: true } }),
  // (the importer says it paid at the bank: the bank confirms the funds and releases; URC 522 Art. 7)
  // (under acceptance the importer's answer is its acceptance of the draft, not a payment: the bank records the acceptance,
  // with the draft's maturity, and releases the documents against it, URC 522 Art. 7; manual run 04)
  "documents.release": (s, st) => ({ paid: { key: !(st && setAtBank(st, s)?.drawee?.pay) ? "no" : s.payment === "cad" && s.collection === "da" ? "accepted" : "yes" }, importer: { org: s.importer, owns: true } }),
  "originals.send": (s, st) => ({ importer: { org: (st && originalsOwed(st, s)?.to) || s.importer }, what: owedWords(s, st) }),
  "originals.receive": (s, st) => ({ what: owedWords(s, st) }),
  "goods.release": (s) => ({ importer: { org: s.importer } }),
  // (the supplier accepts its buyer's order: "Accept or decline Gorizont Trade's order", as its sheet names it)
  "order.accept": (s) => ({ buyer: { org: s.importer }, owner: { org: s.importer, owns: true } }),
  // (a broker reads many files: the one it accepts by its number)
  "broker.accept": (s) => ({ file: { code: s.id } }),
  "credit.apply": () => ({ doc: { docType: "LC" } }),
  "credit.issue": () => ({ doc: { docType: "LC" } }),
  "advance.pay": (s, st) => ({ doc: { docType: "PROFORMA" }, supplier: { org: s.exporter }, client: { key: forClient(st, s) } }),
  "advance.confirm": (s) => ({ payer: { org: s.importer, owns: true } }),
  "bl.draft": (s) => ({ doc: billDoc(s), shipper: { org: billShipper(s) ?? s.exporter } }),
  "bl.check": (s) => { const by = billIssuerOnFile(s); return { doc: billDoc(s), hasBy: { key: by ? "yes" : "no" }, by: { org: by ?? s.exporter } }; },
  "bl.issue": (s) => ({ doc: billDoc(s) }),
  "financing.answer": (s) => ({ importer: { org: s.importer } }),
  // (the importer's refusal, as the bank records it: the documents unpaid, the draft not accepted, or the accepted draft
  // unpaid at maturity; the seller's instructions and the bank's act on them, on the documents or on the accepted draft)
  "collection.unpaid": (s, st) => { const x = st && setAtBank(st, s); return { kind: { key: onDraft(x) ? "maturity" : s.collection === "da" ? "accept" : "other" } }; },
  "originals.return": (s) => ({ issuer: { org: originalsBackTo(s) ?? s.forwarder ?? s.line ?? s.exporter } }),
  "credit.return": (s, st) => { const x = st && setAtBank(st, s), r = x && [...(actsOf(x) ?? [])].reverse().find((k) => k.kind === "discrepant");
    return { kind: { key: r?.disposal === "instructions" ? "instructions" : "other" }, seller: { org: s.exporter } }; },
  "goods.instruct": (s) => ({ bank: { org: holdingBank(s) ?? s.bank ?? s.importer } }),
  "unpaid.instruct": (s, st) => { const x = st && setAtBank(st, s); return { bank: bank(s), what: { key: onDraft(x) ? "draft" : "other" } }; },
  "ebl.toPaper": (s, st) => ({ line: { org: (st && eblOf(eblLive(st, s))?.carrier) || s.line || s.importer } }),
  "unpaid.act": (s, st) => {
    // (no instruction: the collection instruction's return, protested or not; else, 60 days on, returned or held still)
    const x = st && setAtBank(st, s), ins = x ? unpaidInstruction(x) : undefined, standing = x ? unpaidCalls(s, x) : undefined;
    const k = (x && unpaidInstructionKind(x)) ?? (standing === "return" || standing === "protest" ? standing : undefined);
    const draft = !!x && unpaidAdvice(x)?.kind === "dishonoured";
    const kind = k === "hold" ? (draft ? "draftHold" : "hold") : k === "amend" ? "amend" : k === "deliver" ? (ins?.drawee ? "drawee" : "deliver") : k === "protest" ? (draft ? "draftProtest" : "protest") : k === "return" ? (draft ? "draftReturn" : "return") : "other";
    return { kind: { key: kind }, to: { code: ins?.to ?? "" }, importer: { org: s.importer }, seller: { org: s.exporter } };
  },
  "bl.amend": (s) => ({ doc: { docType: billForm(s, "BL") } }),
  "bank.link": (s, st) => ({ bank: { org: (st && bankToLink(st as Partial<Pick<State, "requests" | "orgs">>, s)) || s.bank || s.importer } }),
  "ebl.amendAsk": (s, st) => ({ issuer: { org: (st && eblToAmend(st, s)?.owner) || s.exporter } }),
  "credit.amend": () => ({ doc: { docType: "LC" } }),
  "amendment.answer": () => ({ doc: { docType: "LC" } }),
  "cancel.send": (s) => ({ doc: { docType: "LC" }, supplier: { org: s.exporter } }),
  "cancel.answer": () => ({ doc: { docType: "LC" } }),
  "cancel.record": () => ({ doc: { docType: "LC" } }),
  "ebl.release": (s) => ({ importer: { org: s.importer } }),
  "ebl.give": (s) => ({ importer: { org: s.importer } }),
  "credit.advise": (s) => ({ importer: { org: s.importer }, what: { text: requestName(s), noun: true } }),
  "declaration.prepare": () => ({ doc: { docType: "DECL" } }),
  "declaration.approve": () => ({ doc: { docType: "DECL" } }),
  // (what it lacks, as the sheet says it: filing.ts gapsSaid)
  "declaration.complete": (s, st) => { const g = st ? declarationGaps(st, s) : []; return { doc: { docType: "DECL" }, gaps: { text: st ? gapsSaid(g, declItems(st, s).length) : { en: "" } } }; },
  // (the same name the signing step gives it: «декларация на товары», never «декларация» beside it; demo, 1 December)
  "declaration.file": () => ({ doc: { docType: "DECL" } }),
  "do.collect": (s) => ({ doc: { docType: "DO" }, from: { key: s.agent || s.line ? "yes" : "no" }, agent: agent(s) }),
  // (to the carrier's agent at the port once it is on Sila, else to the line that issued the eBL; parties.ts surrenderee)
  "ebl.surrender": (s, st) => { const e = st ? eblOf(eblLive(st, s)) : undefined, to = e && st?.orgs ? surrenderee({ orgs: st.orgs }, s, e) : undefined;
    return { doc: { docType: "DO" }, agent: to ? { org: to } : agent(s) }; },
};

/** The times the engine waits for (acts.ts TIMES), as the catalogue keys them. */
const timeKey = (t: string) => (t === "loaded" || t === "arrived" ? t : "due");

/** The seller paid through the banks, its part done: where its documents stand with the bank, once the bank took them up
 * or paid on them, and its payment coming to it through its own bank (never a bare "nothing needed" over them). */
function honouredWords(st: St, s: Shipment, org: string): LeadWords | undefined {
  const x = org === s.exporter ? setAtBank(st, s) : undefined, tail = x ? actsOf(x)?.at(-1) : undefined;
  if (!x || !tail || !["complying", "released", "paid", "remitted"].includes(tail.kind)) return undefined;
  // (the proceeds remitted to it: by whom, under which reference, when)
  if (tail.kind === "remitted") return { tone: "done", title: msg("lead.planOf.306"), body: msg("lead.planOf.307", { at: { org: x.to! }, ref: { code: tail.ref?.trim() ?? "" }, day: { date: tail.at } }) };
  // (under a credit the seller is paid on the bank's honour, never on the documents' release to the applicant; UCP 600
  // Art. 7, 15: the act it reads is the honour, whatever the bank did with the documents since; D300)
  const last = s.payment === "lc" ? [...(actsOf(x) ?? [])].reverse().find((k) => k.kind === "complying" || k.kind === "paid") ?? tail : tail;
  return { tone: "done", title: msg("lead.planOf.191", { part2: { text: actName(s, last.kind, actsOf(x), undefined, honourOf(st, s, x)) } }),
    body: msg("plan.presenter.paid", { bank: { org: x.to! }, hasRef: { key: last.ref ? "yes" : "no" }, ref: { code: last.ref ?? "" }, day: { date: last.at } }) };
}

/** A party's lead: what it does now, or what it waits on and who does it, and its own act that follows. */
export type LeadWords = { tone: "do" | "fix" | "wait" | "done"; title: Msg; body?: Msg; also?: Msg[]; offline?: true; papers?: true; hold?: "ban" | "barred" | "bar"; held?: true;
  /** a condition the importer (or the broker) settles in the file's details: another supplier or broker, a goods line's code;
   * or a document its company declined, asked again: another agent, the line or forwarder named, or it uploaded itself */
  fix?: "supplier" | "broker" | "details" | "codes" | "agent" | "carrier" | "forwarder"; row?: string;
  /** a condition on the file, not one of the party's acts: no act's button goes with it */
  cond?: true };

/**
 * A bar on the goods a check states (a ban by its body's circular, an origin the law bars, the vehicle age limit), the
 * check's own words saying what lifts it (types.ts Check.bars): where the file stands for the importer and its broker,
 * whatever else is open. The importer settles it (a document that misstates corrected by its supplier, else the file
 * closed); a ban only its body lifts. A condition on the file, not an act: no act of the declaration is approved past it.
 */
function holdWords(s: Shipment, org: string): LeadWords | undefined {
  if ((org !== s.importer && org !== s.broker) || isDeclared(s)) return undefined;
  const importer = org === s.importer;
  const ban = s.checks.find((c) => c.key === CHECK.measures && c.state === "fail");
  const barred = ban ? undefined : s.checks.find((c) => c.key === CHECK.origin && c.state === "fail" && !c.docs.length);
  const bar = ban ?? barred ?? s.checks.find((c) => c.state === "fail" && !!c.bars);
  if (!bar) return undefined;
  const line = (x: Bi) => msg("notice.applyRules.2", { note: { text: { en: x.en.replace(/[.\s]+$/, ""), ru: ruOf(x).replace(/[.\s]+$/, "") } } });
  const kind = ban ? "ban" as const : barred ? "barred" as const : "bar" as const;
  return { tone: ban || !importer ? "wait" : "fix", hold: kind, title: msg(ban ? "lead.planOf.38" : barred ? "lead.planOf.40" : "lead.planOf.44"),
    body: line(bar.detail), also: [...(bar.bars ? [line(bar.bars)] : []), ...(ban && importer ? [msg("plan.mayClose")] : [])] };
}

/**
 * A Russian importer or a customs representative acts on its files only once Sila has verified it (policy.ts awaitsVerification): its
 * company's papers first, then Sila's reviewer checks each with its issuer. A condition on the company, not an act of the
 * file: it comes before any act of its own, on every file (every command refuses it until then).
 */
function accountWords(st: St & Partial<Pick<State, "papers">>, org: string): LeadWords | undefined {
  if (!awaitsVerification(st, org)) return undefined;
  const left = st.papers ? papersMissing({ orgs: st.orgs, papers: st.papers, docs: st.docs }, org) : [];
  if (!left.length) return { tone: "wait", title: msg("lead.planOf.9"), body: msg("lead.planOf.10"), papers: true };
  const names = left.map((x) => DOC[x].name);
  return { tone: "do", title: msg("lead.planOf.6"), body: msg("lead.planOf.7", { listIn: { text: { en: listIn(names.map((x, n) => (n ? lowerFirst(x.en) : x.en)), "en"), ru: listIn(names.map((x, n) => (n ? lowerFirstRu(ruOf(x)) : ruOf(x))), "ru") } } }), papers: true };
}

/**
 * A condition on the file's parties or goods, not an act: the supplier declined the order, was removed from Sila, or a
 * supplier or broker is suspended on it; a goods line has no code of ТН ВЭД ЕАЭС. The importer settles it in the
 * file's details (another supplier, another broker, the line's code), or the broker gives the code; the others wait.
 */
function fileWords(st: St, s: Shipment, org: string): LeadWords | undefined {
  const w = fileCondition(st, s, org);
  return w && w.tone !== "do" && w.tone !== "fix" ? { ...w, cond: true } : w;
}
function fileCondition(st: St, s: Shipment, org: string): LeadWords | undefined {
  // (a company removed from Sila does nothing more on its files)
  if (st.orgs[org]?.removed) return { tone: "done", title: msg("notice.removeOrg.1") };
  // (who settles it for the importer: the importer, or its broker running its file off Sila, view.ts importerSide)
  const importer = org === importerSide(st, s), line = (x: Bi) => msg("notice.applyRules.2", { note: { text: { en: x.en.replace(/[.\s]+$/, ""), ru: ruOf(x).replace(/[.\s]+$/, "") } } });
  const own = (importer || org === s.broker) && !isDeclared(s) ? s.checks.find((c) => c.key === CHECK.hs && c.state === "fail" && !c.docs.length) : undefined;
  // (what customs or an agency asks of the importer or its broker leads, whatever else the file waits on: its deadline
  // runs, and the declaration or the agency's decision waits on it. A document asked of the party is its own row, its
  // act; a question in words, or a document asked once answered in words, is answered in the file's conversation with the
  // officer; a document asked of the importer is the request it is to its broker, who may answer in words meanwhile)
  if ((importer || org === s.broker) && !s.checklist.some((i) => fromQuestion(i) && isOpen(i) && i.owner === org)) {
    const q = customsQuestions(s).find((x) => questionOpen(x) && (!x.type || !s.checklist.some((i) => rowQuestion(i) === x.id
      && (isOpen(i) || (docIn(i) && !seesDoc(st as never, s, x.org ?? CUSTOMS, rowDocId(i)!))))));
    if (q) {
      const by = (q.org && st.orgs[q.org]?.short) || customsAt(s.post), thread = questionThread(q), last = thread[thread.length - 1];
      const end = (x: Bi): Bi => ({ en: /[.?!]$/.test(x.en.trim()) ? x.en.trim() : `${x.en.trim()}.`, ru: /[.?!]$/.test(ruOf(x).trim()) ? ruOf(x).trim() : `${ruOf(x).trim()}.` });
      if (q.type && !last && !importer) return { tone: "wait", title: msg("lead.planOf.83", { by: { text: by }, name: { org: s.importer }, what: { docType: q.type } }),
        body: joined([...(q.answerBy ? [msg("lead.planOf.831", { answerBy: { date: q.answerBy } })] : []), msg("lead.planOf.84")]) };
      return { tone: "do", title: msg("lead.planOf.86", { by: { text: by } }), body: msg("lead.planOf.87", { ended: { text: end(last?.text ?? q.text) } }) };
    }
  }
  if (own) return importer ? { tone: "fix", fix: "details", title: msg("lead.planOf.46"), body: line(own.detail) }
    : canReclassify(st, s, { org, person: "" }) ? { tone: "fix", fix: "codes", title: msg("lead.planOf.48"), body: line(own.detail) }
    : { tone: "wait", title: msg("lead.planOf.50", { name: { org: s.importer } }), body: line(own.detail) };
  // (a document its company declined, the line, forwarder or agent asked for it: the one who named it names another, the
  // importer or its broker for the agent at arrival, the party that books the carriage for its transport document; an
  // eBL's line, by its eBL step)
  const down = lastTurnedDown(s);
  if (down && !isCancelled(s) && !(down.as === "line" && s.billKind === "ebl")) {
    const namer = down.as === "line" || (down.as === "forwarder" && sellerCarries(s.incoterm)) ? s.exporter : s.importer;
    const empty = down.as === "forwarder" ? !s.forwarder : down.as === "line" ? !s.line : !s.agent;
    const left = s.checklist.find((i) => isOpen(i) && !docIn(i) && (down.as === "agent" ? i.type === "DO" : TRANSPORT_ITEMS.includes(i.type)));
    if (empty && left && (org === namer || (down.as === "agent" && org === s.broker))) {
      const why = down.reason ? msg("lead.planOf.76", { part2: { text: { en: down.reason } } }) : undefined, also = (m: Msg) => ({ ...(why ? { body: why } : {}), also: [m] });
      if (down.as === "agent") { const of = agentOf(st, s);
        return { tone: "do", fix: "agent", row: left.key, title: msg("plan.turnedDown", { org: { org: down.org }, doc: { docType: left.type } }),
          ...also(underHouseBill(st, s) ? msg("lead.planOf.625", { agentOf: { text: of } }) : msg("lead.planOf.626", { agentOf: { text: { en: of.en.replace(/^the /, ""), ru: ruOf(of) } } })) }; }
      if (org === s.exporter) return { tone: "do", fix: "carrier", row: left.key,
        title: down.as === "line" ? msg("plan.turnedDown", { org: { org: down.org }, doc: { docType: left.type } }) : msg("plan.turnedDownBooking", { org: { org: down.org } }),
        ...also(msg(down.as === "line" ? "lead.planOf.630" : "lead.planOf.631")) };
      return { tone: "do", fix: "forwarder", title: msg("plan.turnedDownBooking", { org: { org: down.org } }), ...also(msg("lead.planOf.633")) };
    }
  }
  const answer = orderAnswer(s) === "declined" ? orderOf(s) : undefined;
  if (answer) {
    const reason = answer.reason ? [line({ en: answer.reason })] : [];
    if (org === s.exporter) return { tone: "done", title: msg("lead.planOf.51", { day: { text: { en: fmtDate(answer.at, "en"), ru: fmtDate(answer.at, "ru") } } }), also: [...reason, msg("lead.planOf.52")] };
    if (importer) return { tone: "fix", fix: "supplier", title: msg("plan.declined", { org: { org: s.exporter } }), also: [...reason, msg("lead.planOf.54")] };
    return { tone: "wait", title: msg("plan.declined", { org: { org: s.exporter } }), body: msg("plan.declinedWait", { org: { org: s.importer } }) };
  }
  if (s.exporter && st.orgs[s.exporter]?.removed && org !== s.exporter)
    return importer ? { tone: "fix", fix: "supplier", title: msg("plan.removed", { org: { org: s.exporter } }), body: msg("lead.planOf.58") }
      : { tone: "wait", title: msg("plan.removed", { org: { org: s.exporter } }), body: msg("plan.removedWait", { org: { org: s.importer } }) };
  const barred = [s.exporter, s.broker].find((o) => !!o && !!st.orgs[o]?.suspended && o !== org);
  if (barred && !isDeclared(s) && org !== s.exporter) {
    const supplier = barred === s.exporter, why = line({ en: st.orgs[barred]!.suspended!.reason });
    if (importer) return { tone: "fix", fix: supplier ? "supplier" : "broker", title: msg("plan.suspended", { org: { org: barred } }), body: why, also: [msg(supplier ? "lead.planOf.61" : "lead.planOf.62")] };
    if (supplier && org === s.broker) return { tone: "wait", title: msg("plan.suspended", { org: { org: barred } }), body: why, also: [msg("plan.decides", { org: { org: s.importer } })] };
  }
  return undefined;
}

/**
 * The goods consigned to the collecting bank, the documents back with the seller unpaid: the bank holds them at the
 * seller's disposal, and the seller says where they go, or has said it (URC 522 Art. 10; owner, 13 November).
 */
function goodsHeld(st: St, s: Shipment, org: string, w: LeadWords): LeadWords | undefined {
  if (s.payment !== "cad" || org !== s.exporter || w.tone === "fix" || isCancelled(s)) return undefined;
  const x = setAtBank(st, s), acts = x ? actsOf(x) ?? [] : [], last = acts.at(-1);
  if (!x || last?.kind !== "returned" || acts.some((k) => k.kind === "accepted") || holdingBank(s) !== x.to || holdReleased(s)) return undefined;
  const ins = holdInstruction(s), head = msg("lead.planOf.448", { ref: { code: last.ref?.trim() || "none" }, day: { date: last.at } });
  const said = last.protested ? msg("plan.two", { a: { msg: head }, b: { msg: msg("plan.protested", { da: { key: s.collection === "da" ? "yes" : "no" } }) } }) : head;
  const next = !ins ? msg("lead.planOf.304", { name: { org: s.importer } }) : ins.kind === "release" ? msg("lead.planOf.302", { day: { date: ins.at }, to: { code: ins.to ?? "" } }) : msg("lead.planOf.303", { day: { date: ins.at } });
  return { ...w, tone: ins ? "wait" : "do", title: msg("lead.planOf.301", { at: { org: x.to! } }), body: msg("plan.two", { a: { msg: said }, b: { msg: next } }) };
}

/**
 * A collection that ended unpaid, as the seller and the importer read it while nothing else is theirs to do (URC 522
 * Art. 24, 26): the documents back with the seller, the goods still its own (or at the bank that holds them for it); the
 * accepted draft back with the seller unpaid, the importer holding the documents on its acceptance; or the documents
 * released to another party the seller named.
 */
function collectionEnded(st: St, s: Shipment, org: string, w: LeadWords, l: ReturnType<typeof leadAct>): LeadWords | undefined {
  // (a file closed since says only that it is closed)
  if (s.payment !== "cad" || (org !== s.importer && org !== s.exporter) || isCancelled(s)) return undefined;
  if (!(w.tone === "wait" || w.tone === "done" || (l.tone === "do" && l.act.act.id === "file.close"))) return undefined;
  const x = setAtBank(st, s), acts = x ? actsOf(x) ?? [] : [], last = acts.at(-1);
  if (!x || !last) return undefined;
  const ref = { code: last.ref?.trim() || "none" }, protest = (last.protested || instructionKind(x) === "protest" || (!instructionOf(x) && !!s.collectionTerms?.protest));
  const protested = last.protested ? renderBi(msg("plan.protested", { da: { key: s.collection === "da" ? "yes" : "no" } })) : undefined;
  const protestedEn = { text: protested ? { en: " " + protested.en, ru: " " + ruOf(protested) } : { en: "", ru: "" } };
  // (the accepted draft back with the seller, unpaid at maturity: the importer took the documents, and the goods, on its
  // acceptance; the seller's claim on the draft is pursued outside Sila)
  if (last.kind === "returned" && acts.some((k) => k.kind === "dishonoured")) {
    const how = { text: protest ? { en: ", protested", ru: ", с протестом" } : { en: "", ru: "" } };
    return org === s.exporter
      ? { tone: "done", title: msg("lead.planOf.296", { at: { org: x.to! } }), body: msg("lead.planOf.297", { part2: { text: protest ? { en: "had it protested and returned it", ru: "опротестовал ее и вернул" } : { en: "returned it", ru: "вернул ее" } }, day: { date: last.at }, ref: { code: refIn(last.ref) }, name: { org: s.importer } }) }
      : { tone: "wait", title: msg("lead.planOf.139", { name: { org: s.exporter } }), body: msg("lead.planOf.140", { bankName: { org: x.to! }, day: { date: last.at }, part2: how, ref }) };
  }
  // (the documents back with the seller, never accepted: the goods are still the seller's, to settle with the buyer outside
  // Sila; at the bank that holds them for it, the seller says where they go)
  if (last.kind === "returned" && !acts.some((k) => k.kind === "accepted")) {
    if (org === s.exporter) {
      if (w.tone !== "done") return undefined;
      const live = eblHolderOf(eblLive(st, s)) === org;
      return { tone: "fix", offline: true, title: msg("lead.planOf.301", { at: { org: x.to! } }), body: msg("lead.planOf.305", { part2: { text: last.ref ? ((r) => ({ en: r.en + " ", ru: ruOf(r) + " " }))(renderBi(msg("lead.planOf.846", { ref: { code: last.ref } }))) : { en: "", ru: "" } }, day: { date: last.at }, protestedEn, name: { org: s.importer },
        eblLive: { text: live ? { en: " You hold the eBL again. If the sale is off, ask the line for paper originals in its place, so the file can be closed.", ru: " Электронный коносамент снова у вас. Если сделка не состоится, попросите линию выпустить бумажные оригиналы вместо него, чтобы досье можно было закрыть." } : { en: "", ru: "" } } }) };
    }
    const title = msg("plan.collection.over", { kind: { key: "returned" }, bank: { org: x.to! }, seller: { org: s.exporter } });
    if (bankKeepsGoods(st, s)) return { ...w, tone: "wait", title, body: msg("lead.planOf.129", { ref, day: { date: last.at }, protestedEn }) };
    const holder = eblHolderOf(eblLive(st, s));
    if (holder) return { ...w, tone: w.tone === "do" ? "do" : "wait", title, body: msg("lead.planOf.130", { ref, day: { date: last.at }, protestedEn, offWhenEbl: { text: renderBi(msg("plan.collection.offWhenEbl", { who: { key: holder === s.exporter ? "seller" : holder === s.bank ? "bank" : "other" }, holder: { org: holder, role: true } }), { st, s }) } }) };
    return { ...w, tone: w.tone === "do" ? "do" : "wait", title, body: msg("lead.planOf.131", { ref, day: { date: last.at }, protestedEn }) };
  }
  // (released to another party the seller named, the importer out of it)
  if (org === s.importer && acts.some((k) => k.kind === "delivered") && !instructionOf(x)?.drawee)
    return { ...w, tone: w.tone === "do" ? "do" : "wait", title: msg("plan.collection.over", { kind: { key: "delivered" }, bank: { org: x.to! }, seller: { org: s.exporter } }) };
  return undefined;
}

/**
 * The issuing bank holding refused documents (UCP 600 Art. 16(c)(iii)(a), (b)): what it holds them for, what it sent back
 * for correction, and who answers it; never a correction it waits on apart, which read "Waiting for … to correct the
 * commercial invoice" over documents held for the applicant's waiver (manual run E5).
 */
function refusalHeld(st: St, s: Shipment, org: string, w: LeadWords, now: number): LeadWords | undefined {
  if (org !== s.bank || s.payment !== "lc" || w.tone !== "wait" || !creditHeld(st, s)) return undefined;
  const x = setAtBank(st, s), last = x ? [...(actsOf(x) ?? [])].reverse().find((k) => k.kind === "discrepant") : undefined;
  if (!x || !last || waiverOf(x)) return undefined;
  const disposal = DISPOSAL[last.disposal ?? "holding"], back = (last.docs ?? []).filter((id) => !!st.docs[id]);
  const by = presentBy(st as never, s), live = !!by && homeDay(new Date(now).toISOString()) <= homeDay(by);
  return { tone: "wait", title: msg("plan.waitingFor", { org: { org: s.importer }, act: { msg: msg("plan.waiver.answer", { form: { key: "other" }, org: { org: s.importer }, bank: { org }, waive: { key: "no" } }) } }),
    body: msg("notice.applyRules.2", { note: { text: disposal } }),
    also: [...(back.length ? [msg("lead.planOf.sentBack", { who: { key: "you" }, bank: { org }, docs: { list: back.map((id) => ({ docType: st.docs[id]!.type })) }, seller: { org: s.exporter } })] : []),
      last.disposal === "waiver" ? msg("lead.planOf.415", { named: { key: "yes" }, buyer: { org: s.importer } }) : msg("lead.planOf.416", { named: { key: "yes" }, buyer: { org: s.importer }, seller: { org: s.exporter } }),
      ...(live ? [msg("lead.planOf.852", { by: { date: by } })] : [])] };
}

/**
 * The issuing bank that returned refused documents, the credit still open: the seller may present corrected ones to it
 * again (UCP 600 Art. 16(c)(iii)(c), 14(c)); its act, reference and day are on the set's row under the lead (run 355, D470).
 */
function presentAgain(st: St, s: Shipment, org: string, w: LeadWords, now: number): LeadWords | undefined {
  if (org !== s.bank || s.payment !== "lc" || w.tone !== "wait") return undefined;
  const x = setAtBank(st, s), by = presentBy(st as never, s);
  if (!x || actsOf(x)?.at(-1)?.kind !== "returned" || !by || homeDay(new Date(now).toISOString()) > homeDay(by)) return undefined;
  return { tone: "wait", title: msg("lead.planOf.449", { name: { org: s.exporter }, day: { date: by } }), body: msg("lead.planOf.450") };
}

export function leadWords(st: St, s: Shipment, now: number, org: string): LeadWords {
  const l = leadAct(st, s, now, org), w = leadWordsOf(st, s, now, org, l);
  // (the collection over for the importer, the documents returned to the seller or released to another party: that is
  // where it stands while nothing is its to do; URC 522 Art. 26(c)(iii))
  // (its closing the file, once that is all that is left of it, is offered under it)
  const ended = goodsHeld(st, s, org, w) ?? collectionEnded(st, s, org, w, l);
  if (ended) return ended;
  const held = refusalHeld(st, s, org, w, now) ?? presentAgain(st, s, org, w, now);
  if (held) return held;
  // (waiting on another company's act: what it said or did that this one waits on, where that is its own to read)
  if (w.tone !== "wait" || l.tone !== "wait") return w;
  const on = l.on && !("time" in l.on) ? l.on : l.act;
  // (the order not yet accepted: nothing moves until it is, said whatever else the party has next; run 1, R1-F1)
  const other = on.org && on.org !== org ? on.org : undefined;
  // (how the order reached a supplier asked by link goes first: the order's own words end on when the file moves on; its
  // sending day is said there already)
  // (not once the supplier declined it: then the file waits on the importer's new supplier, as its lead says; matrix
  // run, the broker's file of a declined order, 17 December)
  if (on.act.id === "order.accept" && orderAnswer(s) !== "declined") return { ...w, body: joined([...(other ? asking(st, s, org, other, now).filter((m) => m.id !== "plan.request.today") : []), WAIT_BODY["order.accept"](st, s, org, now)!]) };
  // (its own act next, said last in place of "nothing for you to do until then")
  const next = w.body?.id === "plan.next" ? w.body : undefined;
  if (w.body && !next) return w;
  // (said after other sentences, it ends as one: «… Следующий шаг за вами: получение оригиналов.»; alone, it stands as a
  // line; manual run 04)
  const nextAfter = next && msg("notice.applyRules.2", { note: { text: renderBi(next) } });
  const body = WAIT_BODY[on.act.id]?.(st, s, org, now) ?? (on.act.doc && on.row ? WAIT_ROW_BODY[on.act.doc]?.(st, s, org) : undefined);
  if (body && SAYS_NEXT.has(on.act.id)) return { ...w, body };
  // (a document it asked for itself, beyond what the rules ask: when it asked, and that it comes to it once uploaded;
  // the owner, 3 November)
  { const r = on.row ? s.checklist.find((i) => i.key === on.row) : undefined, at = r && isAsk(r) && r.asker === org ? rowAskedAt(r) : undefined;
    if (r && isAsk(r) && r.asker === org) return { ...w, body: joined([msg("lead.asksOf.9", { when: { key: !at ? "none" : homeDay(at) === homeDay(now) ? "today" : "other" }, day: { date: at } }), ...(nextAfter ? [nextAfter] : [])]) }; }
  // (another company's documents: what it still owes and by when, how it was asked, and who else is awaited)
  const owing = other && on.row ? owed(st, s, org, other, now) : undefined;
  const before = [...(body ? [body] : []), ...(owing ? [...owing.lines, ...(next ? [] : [owing.last])] : [])];
  const all = [...before, ...(next ? [before.length ? nextAfter! : next] : [])];
  // (a document the carrier's agent gives, not on Sila, that the broker or the importer collects from it: the wait says so)
  const row = on.row ? s.checklist.find((i) => i.key === on.row) : undefined;
  const title = row && other && (other === s.broker || other === s.importer) && AGENT_ISSUES.includes(row.type) && issuerOf(s, row) === UNNAMED_AGENT
    ? msg("lead.collectWait", { name: { org: other }, doc: { docType: row.type }, agent: { text: ((x) => ({ en: x.en.charAt(0).toLowerCase() + x.en.slice(1), ru: x.ru && lowerFirstRu(x.ru) }))(agentRoleOf(st as never, s)) } }) : w.title;
  return all.length ? { ...w, title, body: joined(all) } : { ...w, title };
}

/** Sentences said one after the other. */
const joined = (ms: Msg[]): Msg => ms.reduce((a, b) => msg("plan.two", { a: { msg: a }, b: { msg: b } }));

/** How a company waited on was asked: the request by link (opened since or not), sent or reminded today; a bank not on
 * the file isn't e-mailed by Sila, the importer sends it the link. */
function asking(st: St, s: Shipment, org: string, owner: string, now: number): Msg[] {
  const req = st.requests.filter((r) => r.shipment === s.id && r.to === owner).pop();
  const reminded = remindedToday(st.requests, s, owner, now), asked = askedRecently(st.requests, s, owner, now);
  const unjoined = st.orgs?.[owner]?.kind === "bank" && !bankJoined(st as never, s, owner);
  const out: Msg[] = unjoined ? [msg("lead.planOf.882", { importer: { org: s.importer } })]
    : byLink(st as never, owner) ? [msg("plan.request.link", { sent: { date: requestSent(req) }, opened: { key: req && openedSinceAsked(req) ? "yes" : "no" } })]
    : asked && req && !reminded ? [msg("plan.request.today")] : [];
  return reminded ? [...out, msg("plan.request.reminded")] : out;
}

/** The companies whose open acts a company's own acts still to come wait on, however far back in the file's order. */
function awaitedBy(s: Shipment, acts: ActNow[], org: string): Set<string> {
  const out = new Set<string>(), seen = new Set<string>();
  const walk = (a: ActNow) => { for (const e of a.on) { if (seen.has(e)) continue; seen.add(e);
    for (const p of producers(s, acts, e)) { if (p.state === "open") { if (p.org) out.add(p.org); } else if (p.state === "waiting") walk(p); } } };
  acts.filter((a) => a.org === org && a.state !== "done").forEach(walk);
  return out;
}

/**
 * What a company waited on for its documents still owes, under the wait: each day with its own documents, the overdue
 * first; how it was asked; the others also awaited; and what the reader does meanwhile, a reminder once one is overdue
 * (screen-words finding 21, card-names, D256).
 */
function owed(st: St, s: Shipment, org: string, owner: string, now: number): { lines: Msg[]; last: Msg } | undefined {
  const acts = actsNow(st, s, now), rowOf = (a: ActNow) => (a.row ? s.checklist.find((i) => i.key === a.row) : undefined);
  // (a bank waits only on the documents the collection or the credit sends it, never the carriage papers that stay with
  // the parties; audit R2-81: the TIR carnet and the vehicle's papers in the collecting bank's list)
  const calls = st.orgs[org]?.kind === "bank" ? bankCalls(st, s) : undefined;
  const theirs = acts.filter((a) => a.org === owner && a.state === "open" && !a.offline).map(rowOf).filter((i): i is ChecklistItem => !!i)
    .filter((i) => !calls || calls.some((t) => answersCall(t, i.type))).sort(byDue);
  if (!theirs.length) return undefined;
  // (a document with no day of its own: due before the goods ship or arrive, within the free time, or needed now)
  const when = (m: ChecklistItem["due"]) => momentPassed(s, m, now) ? msg("lead.planOf.892", { start: { key: "no" }, m: { key: m === "before_shipping" ? "ship" : m === "before_arrival" ? "arrive" : "other" } })
    : m === "before_shipping" ? msg("lead.planOf.786") : m === "before_arrival" && s.eta ? msg("lead.planOf.787") : s.eta ? msg("lead.planOf.788") : msg("lead.planOf.789");
  const days = new Map<string, ChecklistItem[]>();
  for (const i of theirs) { const k = !dueWords(i) ? "" : dueOf(i) ? homeDay(dueOf(i)!) : `~${i.due}`; days.set(k, [...(days.get(k) ?? []), i]); }
  const groups = [...days].map(([k, xs]): Ref => { const at = dueOf(xs[0]);
    const due = !k ? undefined : isOverdue(xs[0], now) && at ? msg("lead.planOf.881", { length: { key: xs.length > 1 ? "yes" : "no" }, dueAt: { date: at } })
      : at ? msg("lead.planOf.785", { dueAt: { date: at } }) : when(xs[0].due);
    return { msg: due ? msg("plan.owed.group", { docs: rowsList(s, xs), due: { msg: due } }) : msg("plan.owed.docs", { docs: rowsList(s, xs) }) }; });
  const one = theirs.length === 1 ? theirs[0] : undefined, at = one ? dueOf(one) : undefined;
  const sentence = (m: Msg) => msg("notice.applyRules.2", { note: { text: renderBi(m) } });
  const first = !one ? msg("lead.planOf.797", { owed: { list: groups, join: "serial" } })
    : at && isOverdue(one, now) ? msg("lead.planOf.795", { dueAt: { date: at } }) : at ? msg("lead.planOf.796", { dueAt: { date: at } })
    : momentPassed(s, one.due, now) ? sentence(msg("lead.planOf.892", { start: { key: "yes" }, m: { key: one.due === "before_shipping" ? "ship" : one.due === "before_arrival" ? "arrive" : "other" } }))
    : one.due === "before_shipping" ? sentence(msg("lead.planOf.889", { start: { key: "yes" } })) : one.due === "before_arrival" && s.eta ? sentence(msg("lead.planOf.890", { start: { key: "yes" } }))
    : s.eta ? sentence(msg("lead.planOf.891", { start: { key: "yes" } })) : msg("plan.noDueYet");
  // (a document of theirs sent back for correction: who asked for it and why, as its row says; CI release run 399, defects)
  const back = theirs.filter((i) => sentBack(i) && !refusingBank(i)).flatMap((i) => { const by = sentBackBy(i), o = by ? (st as Partial<Pick<State, "people">>).people?.[by]?.org : undefined, why = rowReason(i);
    return o && why ? [msg("plan.owed.corrected", { asker: { org: o, role: true }, doc: { docType: i.type }, reason: { text: { en: why.en.replace(/[.\s]+$/, ""), ru: ruOf(why).replace(/[.\s]+$/, "") } } })] : []; });
  // (the others it waits on now, each named once: only those its own acts wait on, through the act table's chain, never
  // a company busy with something the reader doesn't wait for, as the importer's contract for customs to the collecting
  // bank; manual run 04)
  const waited = awaitedBy(s, acts, org);
  const rest = [...new Set(acts.filter((a) => a.state === "open" && !!a.row && !a.offline && !!a.org && a.org !== owner && a.org !== org && waited.has(a.org)).map((a) => a.org!))];
  // (what each still sends, by name: a lead names the act awaited, never a company alone; audit Obs-7a)
  const owedBy = (o: string) => acts.filter((a) => a.org === o && a.state === "open" && !a.offline).map(rowOf).filter((i): i is ChecklistItem => !!i).sort(byDue);
  const reminded = remindedToday(st.requests, s, owner, now), asked = askedRecently(st.requests, s, owner, now);
  const canRemind = (org === s.importer || org === s.broker) && theirs.some((i) => isDueSoon(i, now)) && !reminded && !asked && remindable(st as never, s, owner);
  return { lines: [first, ...back, ...asking(st, s, org, owner, now), ...(rest.length ? [msg("plan.alsoWaiting", { orgs: { list: rest.map((o) => ({ msg: msg("plan.owedBy", { docs: rowsList(s, owedBy(o)), org: { org: o } }) })) } })] : [])],
    last: theirs.some((i) => isOverdue(i, now)) && canRemind ? msg("lead.planOf.800") : msg("lead.planOf.801") };
}

/**
 * Documents named in a sentence: three or more by their short names, so the sentence stays readable; in a list, a
 * document customs or an agency asked for with its asker in brackets ("the export declaration (asked by customs) and
 * sea waybill", never "…, asked by customs and sea waybill"; D256).
 */
export const rowsList = (s: Shipment, items: ChecklistItem[]): Extract<Ref, { list: unknown }> => ({ list: items.map((i) => {
  const twin = items.some((o) => o !== i && o.type === i.type && o.label.en !== i.label.en), x = items.length > 2 && !fromQuestion(i) && !twin ? docOn(s, i.type, "short") : i.label;
  const br = (t: string) => (items.length > 1 ? t.replace(/, ((?:asked by|по запросу) .+)$/, " ($1)") : t);
  return { text: { en: br(x.en), ru: br(ruOf(x)) }, noun: true as const }; }) });

/** What a company waiting on another's act reads under its step: its own answer the other acts on. */
/** What a party waiting on another's document reads under it, by the document's type. */
const WAIT_ROW_BODY: Partial<Record<DocType, (st: St, s: Shipment, org: string) => Msg | undefined>> = {
  // (paid in advance: the importer pays against the proforma once it is in)
  PROFORMA: (_st, s, org) => org === s.importer && s.payment === "advance" ? msg("plan.proforma.advance") : undefined,
  // (the importer, its broker collecting the delivery order on a paper bill: the endorsed original it gives the broker; D451)
  DO: (st, s, org) => { const x = org === s.importer && s.broker ? doAgainstWords(st as never, s, org, s.broker) : undefined;
    return x ? msg("notice.applyRules.2", { note: { text: { en: x.en.replace(/[.\s]+$/, ""), ru: ruOf(x).replace(/[.\s]+$/, "") } } }) : undefined; },
};
/** The waits whose words say the reader's own act next already: never "Next for you" after them. */
const SAYS_NEXT = new Set(["collection.instruct", "set.originals"]);
const WAIT_BODY: Record<string, (st: St, s: Shipment, org: string, now: number) => Msg | undefined> = {
  // (the brokerage invited by e-mail, to register: Sila e-mailed it the invitation, and it is the file's broker once it
  // registers and accepts; D626)
  "broker.join": () => msg("lead.brokerInvited.1"),
  // (the collecting bank, the collection taken on: the seller's documents come to it for collection only with the seller's
  // collection instruction, which says its next act already; URC 522 Art. 4(a))
  // (the importer: the documents go to its bank with it, and the bank then presents them; one yet to take the collection
  // on, once it agrees; URC 522 Arts. 1(c), 4(a))
  "collection.instruct": (st, s, org) => s.payment !== "cad" ? undefined
    : org === s.bank ? msg("lead.planOf.311", { named: { key: "no" }, owns: { text: shortOf(st, s.exporter), owns: true } })
    : org !== s.importer || !s.bank ? undefined
    : collectingAnswer(s) !== "accepted" ? msg("lead.planOf.520", { owns: { text: shortOf(st, s.exporter), owns: true } })
    : msg("lead.planOf.521", { bank: { text: shortOf(st, s.bank) } }),
  // (the amendment the applicant asked its bank for: what it asked, and the credit standing as issued until the
  // beneficiary accepts it; UCP 600 Art. 10(b), (c))
  "credit.amend": (_st, s, org) => { const a = org === s.importer ? amendmentAsked(s.checklist.find((i) => i.type === "LC" && !!amendmentAsked(i))) : undefined;
    return a ? joined([msg("lead.asksOf.14", { reason: { text: { en: a.reason.en.replace(/[.\s]+$/, ""), ru: ruOf(a.reason).replace(/[.\s]+$/, "") } } }), msg("lead.asksOf.15", { name: { org: s.exporter } })]) : undefined; },
  // (the broker: the documents it declares from in with the importer, which hasn't sent them on yet; one sent back for
  // correction is with its sender, and the credit and the banks' papers never hold it up)
  "documents.sendOn": (st, s, org) => { if (org !== s.broker || declStage(s) !== "not_ready") return undefined;
    const held = s.checklist.filter((i) => keptByImporter(i) && !sentBack(i) && usersOf(st as never, s, i.type).includes(org));
    return held.length ? msg("lead.planOf.883", { held: rowsList(s, held) }) : undefined; },
  // (the order sent to the supplier: when, and what follows its acceptance as the importer reads it)
  "order.accept": (_st, s, org, now) => { const today = homeDay(s.createdAt) === homeDay(now);
    return msg("plan.order.wait", { buyer: { key: org === s.importer ? "yes" : "no" }, proforma: { docType: "PROFORMA" }, advance: { key: s.payment === "advance" ? "yes" : "no" },
      sent: { date: today ? undefined : s.createdAt } }); },
  // (the importer's payment with the seller: its transfer confirmation in, or its word that it paid)
  "advance.confirm": (st, s, org) => { if (org !== s.importer && org !== importerSide({ orgs: st.orgs ?? {}, mandates: (st as Partial<Pick<State, "mandates">>).mandates ?? [] }, s)) return undefined;
    const mt = s.checklist.find((i) => i.type === "SETTLE" && docIn(i)), doc = rowDoc(st, mt), said = advanceSentOf(s);
    // (a transfer that differs from the proforma, into another account or currency: said first, as the money may have gone
    // where a forged e-mail sent it; B4 by hand on Test, 8 November)
    const off = s.checks.find((c) => c.key === "transfer" && c.state !== "pass"), differs = off ? msg("notice.applyRules.2", { note: { text: { en: off.detail.en.replace(/[.\s]+$/, ""), ru: ruOf(off.detail).replace(/[.\s]+$/, "") } } }) : undefined;
    const line = mt ? msg("lead.asksOf.32", { part2: { code: doc?.number ? ` ${doc.number}` : "" }, client: { key: org === s.importer ? "no" : "yes" } }) : said ? msg("lead.planOf.677", { day: { text: { en: fmtDate(said.on, "en"), ru: fmtDate(said.on, "ru") } } }) : undefined;
    // (then what to do if the money went astray, and who has the confirmation, as before)
    const astray = differs ? msg("plan.two", { a: { msg: differs }, b: { msg: msg("lead.transferOff.do", { proforma: { docType: "PROFORMA" } }) } }) : undefined;
    return astray && line ? msg("plan.two", { a: { msg: astray }, b: { msg: line } }) : astray ?? line; },
  // (the importer said it paid: the bank releases the documents once it has the funds; URC 522 Art. 7)
  "documents.release": (st, s, org) => { const x = org === s.importer ? setAtBank(st, s) : undefined, said = x?.drawee; if (!x || !said?.pay) return undefined;
    return msg("plan.release.paid", { day: { date: said.on ?? said.at }, hasRef: { key: said.ref ? "yes" : "no" }, ref: { code: said.ref ?? "" }, da: { key: s.collection === "da" ? "yes" : "no" } }); },
  // (the seller, its documents in: they go to the importer's bank for collection once it takes it on, the one the importer
  // names if none is yet; URC 522 Art. 1(c), 4(a))
  "collection.take": (_st, s, org) => org === s.exporter && s.payment === "cad" ? msg("plan.collection.goes", { named: { key: s.bank ? "yes" : "no" }, importer: { org: s.importer }, da: { key: s.collection === "da" ? "yes" : "no" } }) : undefined,
  "collection.bank": (_st, s, org) => org === s.exporter && s.payment === "cad" && !s.bank ? msg("plan.collection.goes", { named: { key: "no" }, importer: { org: s.importer }, da: { key: s.collection === "da" ? "yes" : "no" } }) : undefined,
  // (the accepted draft till it falls due: the importer pays it, the seller is paid through its bank then)
  "draft.pay": (st, s, org) => draftWords(st, s, org),
  // (the bank the documents went to, on paper: what it has and under which credit, and that it records the originals once
  // they reach it, examining them within five banking days of receipt under a credit (UCP 600 Art. 14(b)), presenting them
  // to the buyer under a collection (URC 522 Art. 6); as the old lead said it, the live run's check)
  "set.originals": (st, s, org) => { const x = setAtBank(st, s); if (!x || org !== s.bank || eblOnFile(st as never, s)) return undefined;
    const lc = s.payment === "lc";
    return msg("plan.originals.awaited", { lc: { key: lc ? "yes" : "no" }, buyer: { org: s.importer } }); },
  // (the importer, its broker collecting the delivery order against an original bill endorsed by it: the bank that
  // released the originals to it, where they came through the banks)
  "do.collect": (st, s, org) => { const collector = s.broker; if (org !== s.importer || !collector || !paperBill(st, s) || guaranteeOf(s)) return undefined;
    const viaBank = originalsRecord(s)?.how === "bank" && !!s.bank, gave = !!actsOf(setAtBank(st, s))?.some((k) => k.kind === "released") || originalsAt(st, s) === "importer";
    return msg("lead.planOf.554", { endorsed: endorsedKey(st, s), named: { key: "yes" }, name: { org: collector, role: true }, anOriginal: { msg: anOriginal() }, gave: { key: gave ? "yes" : "no" }, via: { key: viaBank ? "bank" : "other" }, releasedBy: { org: s.bank ?? s.importer } }); },

  // (the seller instructed the bank on the documents unpaid: it acts on it and records it)
  // (none given, the bank acts on the one its collection instruction gave: what it recorded, and what the seller may still
  // tell it; URC 522 Art. 26(c)(iii))
  "unpaid.act": (st, s, org) => { const x = org === s.exporter ? setAtBank(st, s) : undefined, ins = x ? unpaidInstruction(x) : undefined; if (!x) return undefined;
    if (!ins) return ACT_BODY["unpaid.instruct"]?.(st, s, Date.now()) as Msg | undefined;
    return msg("plan.unpaid.instructed", { day: { date: ins.at }, what: { text: instructionWhat(st, s, x, ins) } }); },
};

/** The importer's answer to its bank, as the bank is told it (actions.ts answerPresentation): at maturity, or before. */
function answered(s: Shipment, st: St, to: string, maturity: boolean): Form | typeof SILENT {
  const x = setAtBank(st, s), answer = maturity ? maturityAnswer(x) : x?.drawee;
  if (!x || to !== x.to || !answer?.pay || !st.orgs) return SILENT;
  const ask = importerAsk(s, maturity ? { ...x, atMaturity: undefined } : { ...x, drawee: undefined });
  if (!ask || (ask === "maturity") !== maturity) return SILENT;
  const w = answerNoticeWords(st as never, s, x, ask, answer);
  return { title: say(fileTitle(s, w.head)), body: say(w.then), mail: "bank_act" };
}
/** The eBL passed through the banks to `holder`: it holds it (e-mailed), and the parties that read where title is see it
 * moved, without an e-mail: through the banks only the sale's two parties, to the importer every party (actions.ts
 * transferEbl). */
function eblThroughBanks(s: Shipment, st: St, to: string, from: string | undefined, holders: (string | undefined)[]): Form | typeof SILENT {
  // (the step that passed it, and only by the company and to one this act is: an eBL endorsed past a bank, or by the
  // bank the goods are consigned to, is told by its command, actions.ts transferEbl)
  const docs = eblDocsOf(st as never, s), d = docs.find((x) => { const last = eblLastStep(x); return !!last && last.kind !== "returned" && !!from && last.by === from && holders.includes(last.to) && eblHolderOf(x) === last.to; });
  const step = eblLastStep(d), holder = step?.to;
  if (!d || !step || !holder) return SILENT;
  if (to === holder) return { title: msg("notice.eblHeld.1", { file: { code: s.id } }), body: msg("notice.transferEbl.1", { number: { code: d.number }, from: { text: shortOf2(st, step.by) } }), mail: "ebl" };
  if (byLink(st as never, to) || !partiesOf(s).includes(to)) return SILENT;
  if (holder !== s.importer && to !== s.importer && to !== s.exporter) return SILENT;
  return { title: msg("notice.transferEbl.2", { moved: { text: eblMovedLast(d) }, file: { code: s.id } }), body: msg("notice.transferEbl.3", { toName: { text: shortOf2(st, holder) } }), mail: null };
}
/** The letter of credit its bank issued, or its amendment, as the importer is told it (actions.ts submitDocument). */
function creditIn(s: Shipment, st: St, to: string, by: string, amended: boolean): Form | typeof SILENT {
  const doc = to === s.importer ? latestLc(st, s) : undefined, sender = doc?.submittedBy;
  if (!doc || !!amendmentOf(doc) !== amended || !sender || st.orgs?.[sender]?.kind !== "bank") return SILENT;
  const bank = { ...shortOf(st, sender), org: sender };
  const am = amendmentOf(doc);
  const title = am ? msg("title.submitDocument.1", { credit: { docType: "LC", short: true }, no: { code: `${am.no}` }, number: { code: `${doc.number}` }, bank: { text: bank } })
    : msg("title.submitDocument.2", { credit: { docType: "LC", short: true }, number: { code: `${doc.number}` }, bank: { text: bank } });
  return { title: say(fileTitle(s, renderBi(title, { st: st as never, s }))), body: am ? msg("notice.submitDocument.10", { exporter: { org: s.exporter } }) : msg("notice.submitDocument.11", { bank: { text: bank } }), mail: "bank_decision" };
}
/** The letter of credit on the file as it stands: the latest the bank sent, its amendment if it is one. */
const latestLc = (st: St, s: Shipment): Doc | undefined => { const it = s.checklist.find((i) => i.type === "LC"), id = it ? rowDocId(it) : undefined; return id ? st.docs?.[id] : undefined; };
/** A sentence already worded (a fact's own line, as bills.ts words the guarantee): said as it is. */
const say = (x: Bi): Msg => msg("lead.planOf.191", { part2: { text: x } });
const anOriginal = (): Msg => msg("plan.anOriginal", { bill: { docType: "BL" } });
/** The agent's delivery order under the bank's shipping guarantee: who collects it (the importer its title names, as "it",
 * or its broker by name), against whose guarantee, in place of an original; the old lead says it the same (plan.ts). */
export const guaranteeDoLine = (s: Shipment, ref: string): Msg => { const bank = guaranteeBank(s);
  return msg("plan.do.issue.sg", { who: { key: s.broker ? "broker" : "it" }, broker: { org: s.broker ?? s.importer, role: true }, bank: { key: bank ? "named" : s.broker ? "importer" : "its" },
    bankOf: { org: bank ?? s.importer, owns: true }, ref: { code: ref }, original: { msg: anOriginal() } }); };

/**
 * The bank's shipping guarantee as the carrier's agent and the issuing bank read it while it is out: the agent holds it
 * until an original bill is handed in, and its part ends with that; the bank waits for it to come back and cancels it
 * (bills.ts guaranteeLine; the owner, 6 November; manual run E7).
 */
function guaranteeWords(st: St, s: Shipment, org: string, l: ReturnType<typeof leadAct>, now: number): LeadWords | undefined {
  const g = guaranteeOf(s), stage = guaranteeStage(s);
  if (!g || !stage || stage === "cancelled" || l.tone === "do") return undefined;
  const line = guaranteeLine(st, s, org);
  if (org === s.agent && line) {
    if (stage === "recorded" || stage === "delivered") return { tone: "wait", title: msg("lead.planOf.453", { anOriginal: { msg: anOriginal() } }), body: say(line),
      also: [msg(actsNow(st, s, now).events?.has("guarantee:free") ? "lead.planOf.454" : "lead.planOf.455", { imp: { org: s.importer } })] };
    return { tone: "done", title: msg("lead.planOf.457", { part2: { msg: anOriginal() } }), body: say(line) };
  }
  if (org === guaranteeBank(s) && line && l.tone === "wait" && l.act.act.id === "guarantee.cancel")
    return { tone: "wait", title: msg("lead.planOf.315", { ref: { code: g.ref } }), body: say(line), also: [msg("lead.planOf.317")] };
  return undefined;
}

function leadWordsOf(st: St, s: Shipment, now: number, org: string, l: ReturnType<typeof leadAct>): LeadWords {
  // (a file cancelled: the day it was, as every party reads it)
  const cancelled = cancellationOf(s);
  if (cancelled) return { tone: "done", title: msg("lead.planOf.16", { day: { text: { en: fmtDate(cancelled.at, "en"), ru: fmtDate(cancelled.at, "ru") } } }) };
  const account = accountWords(st, org);
  if (account) return account;
  // (the file being closed through its credit's cancellation: that is where it stands, whatever held it before)
  const closing = !!creditCancelOf(s) && !cancelOutcome(s);
  const hold = (closing ? undefined : holdWords(s, org)) ?? fileWords(st, s, org);
  if (hold) return hold;
  { const g = guaranteeWords(st, s, org, l, now); if (g) return g; }
  // (released by customs: the file's story ends there for the importer and its broker, who marked it when, with customs'
  // own reference where it was given)
  const rel = releaseOf(s);
  if (l.tone === "done" && rel && (org === s.importer || org === s.broker)) {
    const ref = { code: rel.ref ?? "" }, day = { date: rel.on };
    return { tone: "done", title: msg("lead.planOf.476"), body: rel.org === org ? msg("lead.planOf.477", { day, ref }) : msg("lead.planOf.478", { part2: { org: rel.org, role: true }, day, ref }) };
  }
  // (filed in the customs system: the broker's part ends there, while the importer marks the goods released)
  const decl = declarationOf(s);
  // (a broker running its client's file off Sila stands in the importer's place: it marks the release itself, and is told
  // what the importer would be)
  if (org === s.broker && decl.filedAt && !rel && l.tone !== "do" && importerSide({ orgs: st.orgs ?? {}, mandates: (st as Partial<Pick<State, "mandates">>).mandates ?? [] }, s) !== org) return { tone: "done", title: msg("lead.planOf.484"),
    body: msg("lead.planOf.485", { no: { code: decl.tempNo ?? "" }, at: { date: decl.filedAt }, name: { org: s.importer } }) };
  // (a party that handed its documents to another company to send for it, nothing of its own to do: that company sends
  // them, and it may take them back; seller-forwarder)
  const hand = l.tone !== "do" ? handOverBy(s, org) : undefined;
  const left = hand ? s.checklist.filter((i) => i.owner === org && rowSender(s, i) !== org && isOpen(i) && isActionable(i, s, now)) : [];
  if (hand && left.length) return { tone: "wait", title: msg("lead.planOf.638", { them: { org: hand.to } }),
    body: msg("lead.planOf.858", { length: { key: left.length === 1 ? "yes" : "no" }, at: { date: hand.at }, length2: { code: `${left.length}` } }) };
  // (a bank working from its link, the documents presented to it and nothing yet recorded by it here: it examines them in its own system and the importer
  // records their release under its reference, so the file never waits on it; its page says so, never that its part
  // is done; fish and strips runs, 17 December)
  if (l.tone === "done" && org === s.bank && !st.orgs?.[org]?.member && docsWithBank(st as never, s)
    && ((st as Partial<Pick<State, "bankSets">>).bankSets ?? []).some((x) => x.shipment === s.id && x.to === org && awaitingOriginals(x)))
    return { tone: "wait", title: msg("lead.bankOutside.title"), body: msg("lead.bankOutside.body", { name: { org: s.importer } }) };
  if (l.tone === "done") return honouredWords(st, s, org) ?? { tone: "done", title: l.finished ? msg("lead.planOf.451") : msg("lead.planOf.757") };
  // (its papers given, Sila's reviewer verifies it: it waits)
  if (l.tone === "do" && verifyingNow(st, l.act)) return { tone: "wait", title: msg("lead.planOf.9") };
  if (l.tone === "do") {
    // (taken up ahead of the time it waits for: the act, once that time comes)
    const time = l.act.on.length && l.act.on.every((e) => ["loaded", "arrived", "maturing", "matured"].includes(e)) ? l.act.on[0] : undefined;
    // (its documents held by Sila's check before they go to the bank: each problem, and what it may do)
    if (l.act.act.id === "set.present" && st.orgs) {
      const due = presentationDue({ docs: st.docs, orgs: st.orgs, bankSets: st.bankSets ?? [] }, s, new Date(now).toISOString());
      if (due?.held.length) {
        const line = (x: Bi) => msg("notice.applyRules.2", { note: { text: { en: upperFirst(x.en.replace(/[.\s]+$/, "")), ru: upperFirst(ruOf(x).replace(/[.\s]+$/, "")) } } });
        return { tone: "fix", title: msg("plan.presentHeld", { n: { n: due.held.length }, bank: { org: s.bank ?? s.importer } }),
          body: line(due.held[0].detail), also: [...due.held.slice(1).map((r) => line(r.detail)), line(heldNext(due.held, st.orgs[s.importer]?.short ?? { en: s.importer }))], held: true };
      }
    }
    // (a document already on another file, sent back: the one issued for this shipment is sent, never a correction of
    // it; owner's answer 9)
    { const r = l.act.row ? s.checklist.find((i) => i.key === l.act.row) : undefined;
      if (r && sentBack(r) && reusedHere(s, r)) return { tone: "fix", title: msg("lead.planOf.570", { doc: { docType: r.type } }), body: msg("lead.planOf.571") }; }
    // (a document the carrier's agent gives, brought in by the importer or its broker: collected there and added as
    // received; run I on Test)
    { const r = l.act.row ? s.checklist.find((i) => i.key === l.act.row) : undefined;
      if (r && AGENT_ISSUES.includes(r.type) && (org === s.broker || org === s.importer) && !fromQuestion(r)) { const by = agentOf(st, s);
        // (a delivery order on a paper bill: what it is issued against and who holds the originals; D451, D500)
        const against = r.type === "DO" ? doAgainstWords(st as never, s, org) : undefined, collect = msg("lead.planOf.702", { part2: { text: { en: upperFirst(by.en), ru: upperFirst(ruOf(by)) } } });
        return { tone: "do", title: msg("lead.planOf.700", { doc: { docType: r.type }, givenBy: { text: by } }),
          body: against ? msg("plan.two", { a: { msg: collect }, b: { msg: msg("notice.applyRules.2", { note: { text: { en: against.en.replace(/[.\s]+$/, ""), ru: ruOf(against).replace(/[.\s]+$/, "") } } }) } }) : collect }; } }
    // (the broker asked declined the shipment: who declined it leads the act that replaces it, its reason first; the
    // forwarder names another, the importer appoints another; R15)
    { const no = brokerDeclinedOf(s), named = l.act.act.id === "broker.name", appoint = l.act.act.id === "broker.appoint" || (l.act.row && s.checklist.find((i) => i.key === l.act.row)?.type === "MANDATE");
      if (no && (named || (appoint && org === s.importer))) {
        const why = no.reason ? msg("lead.planOf.830", { reason: { code: sentences([no.reason]) } }) : undefined, next = named ? msg("lead.planOf.72", { name: { org: s.importer } }) : msg("lead.planOf.685");
        return { tone: "do", title: msg(named ? "notice.brokerTurnedDown.1" : "notice.declineShipment.1", { org: { org: no.org, ...(named ? {} : { role: true }) }, file: { code: s.id } }),
          body: why ?? next, ...(why ? { also: [next] } : {}) };
      } }
    // (its last surrender refused, its charges unpaid or a hold: who refused it and why lead, then the surrender again, to
    // the same company once put right; R22e)
    if (l.act.act.id === "ebl.surrender") { const last = lastEblStep(eblHeldDoc(st, s, org), "surrendered");
      if (last?.code === "SREJ" && last.by) { const why = (last.note ?? "").replace(/[.\s]+$/, "");
        return { tone: "fix", title: msg("lead.planOf.96", { by: { org: last.by } }), body: msg("lead.planOf.97", { order: { docType: "DO" }, why: { code: why || "none" } }) }; } }
    // (its own carriage booked, the dates on the file: it tells the seller when its carrier collects the goods (EXW), or
    // gives it the booking (F terms), and sends the transport document its carrier issues once it has them; Incoterms
    // 2020 B4, B10, EXW B6)
    // (the importer's forwarder books it: it gives every supplier delivering to the sailing the booking, then submits the
    // transport document the carrier issues it; D546)
    if (l.act.act.id === "carriage.book" && org === s.forwarder && org !== s.exporter) {
      const doc = s.checklist.find((i) => i.owner === org && TRANSPORT_ITEMS.includes(i.type) && !docIn(i));
      if (doc) return { tone: "do", offline: true, title: actMsg(s, l.act, "do", st), body: msg("lead.planOf.694", { sellers: { list: suppliersOf(s).map((o) => ({ org: o })) }, part2: { text: modeTerms(s.mode).booked }, doc: { docType: doc.type }, etd: { date: s.etd } }) };
    }
    if (l.act.act.id === "carriage.book" && s.etd && org !== s.forwarder) {
      const doc = s.checklist.find((i) => i.owner === org && TRANSPORT_ITEMS.includes(i.type) && !docIn(i));
      if (doc) { const exw = incotermOf(s.incoterm).rule === "EXW", seller = { org: s.exporter }, day = { date: s.etd }, d = { docType: doc.type };
        return { tone: "do", offline: true, title: msg(exw ? "lead.planOf.644" : "lead.planOf.645", { seller }),
          body: exw ? msg("lead.planOf.646", { day, doc: d }) : msg("lead.planOf.647", { journey: { text: { en: lowerFirst(modeTerms(s.mode).journey.en), ru: ruOf(modeTerms(s.mode).journey) } }, day, doc: d }) }; }
    }
    // (a document it sends: by when, with what customs or an agency asked in its own words)
    const row = l.act.row ? s.checklist.find((i) => i.key === l.act.row) : undefined, why = row && fromQuestion(row) ? rowReason(row) : undefined;
    // (customs' or an agency's note is on the document's row right under the step on a party's own page, and the title
    // names who asks for it: never its note quoted again, nor the asker twice; the importer's and its broker's file shows
    // its rows on another tab, where it is quoted; manual run M5, F57)
    const onRow = !!row && !!why && org !== s.importer && org !== s.broker;
    // (the seller under a credit: the credit's days with its own documents and its presentation, each said once; its
    // document due on one of them says it there only)
    const credit = org === s.exporter && ((row && row.owner === org && !fromQuestion(row)) || l.act.act.id === "set.present") ? creditLine(st, s, now) : undefined;
    const sameDay = !!row && !!credit && !!dueOf(row) && credit.days.includes(homeDay(dueOf(row)!));
    const said = onRow ? rowDueWords(row!, now)
      : row ? (sameDay ? undefined : rowDueWords(row, now, why)) ?? ROW_BODY[row.type]?.(st, s, org) : ACT_BODY[l.act.act.id]?.(st, s, now);
    const [body0, ...more0] = [...(Array.isArray(said) ? said : said ? [said] : []), ...(credit?.lines ?? [])];
    const body = body0, more = more0;
    // (the bank's request leads; the documents to send on follow under it, as they go whatever the bank's answer: "also",
    // never "then"; the owner, 8 November, run K3 on Test, 10 November)
    const sendOn = l.act.act.id === "importer.honour" ? actsNow(st, s, now).find((a) => a.act.id === "documents.sendOn" && a.org === org && a.state === "open") : undefined;
    // (the importer's or its broker's own step leading while another party is past the day its documents were due: said
    // beside it, with the earliest such day; it chases them meanwhile; defects-money, late-importer)
    const lateActs = org === s.importer || org === s.broker ? actsNow(st, s, now).filter((a) => { const i = a.state === "open" && !!a.row && !!a.org && a.org !== org && !a.offline ? s.checklist.find((x) => x.key === a.row) : undefined;
      return !!i && isOverdue(i, now) && !sentBack(i); }) : [];
    const lateOrgs = [...new Set(lateActs.map((a) => a.org!))];
    const lateSince = lateActs.map((a) => dueOf(s.checklist.find((x) => x.key === a.row)!)).filter((d): d is string => !!d).sort()[0];
    const late = lateOrgs.length && lateSince ? [msg("lead.planOf.lateWith", { length: { key: lateOrgs.length > 1 ? "yes" : "no" }, late: { list: lateOrgs.map((o) => ({ org: o })) }, due: { date: lateSince } })] : [];
    const also = [...more, ...late, ...(sendOn ? [actMsg(s, sendOn, "do", st)] : [])];
    // (an act of its own, not a document it may send ahead, held by the day the goods load where the sailing is known: the
    // eBL issued once on board, never before; DCSA eBL 3.0 (shipped on board). With no sailing day, the issuer states it)
    const ahead = time === "loaded" && !l.act.row && !!s.etd;
    return { tone: ahead ? "wait" : l.act.act.fix || (l.act.act.id === "bl.draft" && changesAsked(s)) ? "fix" : "do", title: time ? onceMsg(s, l.act, time, st) : actMsg(s, l.act, "do", st),
      ...(body ? { body } : {}), ...(also.length ? { also } : {}), ...(l.act.offline ? { offline: true as const } : {}) };
  }
  const on = l.on, mine = l.act.org === org;
  // (a company waited on for several documents it owes now: all of them named, as one wait; manual run 8, M120)
  const waited = (a: ActNow): Msg => { if (!a.row || !a.act.doc || !a.org) return actMsg(s, a, "other", st);
    // (a document sent back is a correction, waited on as such: never among those it is yet to send)
    const owed = actsNow(st, s, now).filter((x) => x.org === a.org && !!x.row && !!x.act.doc && !sentBack(s.checklist.find((i) => i.key === x.row)) && (x.state === "open" || (x.state === "waiting" && x.on.every((e) => !!TIMES[e]))));
    return owed.length > 1 && owed.some((x) => x.row === a.row) ? msg("plan.sendMany", { docs: { list: owed.map((x) => ({ docType: x.act.doc! })) } }) : actMsg(s, a, "other", st); };
  // (the carrier's agent's delivery order waiting on the original bills: an original handed in is what it waits for,
  // whoever sends them)
  // (said to the agent that issues it: the broker or the importer collecting it from the agent reads the wait for the
  // originals as any other)
  if (mine && on && !("time" in on) && on.act.id.startsWith("originals.") && s.checklist.find((i) => i.key === l.act.row)?.type === "DO" && org !== s.broker && org !== s.importer)
    return { tone: "wait", title: msg("lead.planOf.453", { anOriginal: { msg: anOriginal() } }), ...(originalsLine(st, s, org) ? { body: msg("lead.planOf.756", { endorsed: endorsedKey(st, s), order: { docType: "DO" },
      where: { text: { en: upperFirst(originalsLine(st, s, org)!.en), ru: upperFirst(ruOf(originalsLine(st, s, org)!)) } },
      courier: { code: originalsSending(s)?.courier ?? "" },
      name2: { org: s.broker ?? s.importer, role: true }, name3: { org: s.importer } }) } : {}) };
  // (the agent's delivery order its broker (or the importer) collects once the charges are settled: the title names the
  // agent that issues it, the body who collects it; card-names, run n3112 on Test)
  if (on && !("time" in on) && on.act.id === "do.collect" && on.org !== org && s.agent && !paperBill(st, s) && !guaranteeOf(s)
    && actsNow(st, s, now).some((x) => x.org === s.agent && x.state === "open" && !!x.row && s.checklist.find((i) => i.key === x.row)?.type === "DO"))
    return { tone: "wait", title: msg("lead.planOf.552", { order: { docType: "DO" }, agentName: { text: st.orgs?.[s.agent]?.short ?? { en: s.agent, ru: s.agent } } }),
      body: msg("lead.planOf.555", { name: { org: on.org!, role: true } }) };
  // (a company beside the deal whose documents wait for the seller's proforma, as the forwarder the seller handed its
  // documents to: the deal comes first; manual run E2)
  const besides = org !== s.importer && org !== s.exporter && org !== s.broker && st.orgs?.[org]?.kind !== "bank";
  if (besides && on && !("time" in on) && on.org === s.exporter && on.row && s.checklist.find((i) => i.key === on.row)?.type === "PROFORMA" && st.orgs && heldOn({ docs: st.docs, orgs: st.orgs }, s, org) === "proforma") {
    const handers = [...new Set(s.checklist.filter((i) => rowSender(s, i) === org && i.owner !== org).map((i) => i.owner))];
    const handed = !s.checklist.some((i) => i.owner === org && isOpen(i)), by = handers.length === 1 && handers[0] !== s.exporter ? handers[0] : undefined;
    return { tone: "wait", title: msg("lead.planOf.612", { proforma: { docType: "PROFORMA" }, owns: { org: s.exporter, owns: true } }),
      body: !handed ? msg("lead.planOf.616") : by ? msg("lead.heldHanded.proforma.named", { from: { org: by } }) : msg("lead.heldHanded.proforma.it") };
  }
  // (the importer marks the release once the goods are here: where the declaration stands, when they arrive, and the mark
  // once customs releases them; customs releases goods that have arrived, the owner, 6 November)
  if (mine && l.act.act.id === "release.record" && l.act.on.length > 0 && l.act.on.every((e) => e === "arrived")) {
    const d = declarationOf(s), at = d.filedAt ?? d.approvedAt;
    return { tone: "wait", title: msg("lead.planOf.480"), body: joined([
      // (the broker marking it for its client reads its own filing as its own: audit R2-94)
      ...(s.broker && at ? [msg("plan.release.declared", { self: { key: org === s.broker ? "yes" : "no" }, filed: { key: d.filedAt ? "yes" : "no" }, broker: { org: s.broker }, at: { date: at }, no: { code: d.tempNo ?? "none" } })] : []),
      s.eta ? msg("lead.planOf.466", { day: { text: { en: fmtDate(s.eta, "en"), ru: fmtDate(s.eta, "ru") } } }) : msg("lead.planOf.467"), msg("lead.planOf.468")]) };
  }
  // (its own act waiting only for a time: the act, once that time comes)
  if (on && !("time" in on) && on.act.id === l.act.act.id && on.row === l.act.row && mine) {
    const time = on.on.find((e) => ["loaded", "arrived", "maturing", "matured"].includes(e));
    return { tone: "wait", title: time ? onceMsg(s, l.act, time, st) : actMsg(s, l.act, "do", st) };
  }
  // (the broker approves the declaration once the delivery order is in: by sea and air the customs system takes it only
  // against the order, which the carrier's agent issues once the goods arrive; prepare-before-arrival)
  if (mine && l.act.act.id === "declaration.approve" && l.act.on.length === 1 && l.act.on[0] === "in:DO") {
    const prepared = declStage(s) === "draft", came = !!actsNow(st, s, now).events?.has("arrived");
    const doWaits = msg("plan.do.waits", { arrived: { key: came ? "yes" : "no" }, against: { text: deliveredAgainst(s, st) }, eta: { date: s.eta } });
    const agentName = { text: (s.agent ? st.orgs?.[s.agent]?.short : undefined) ?? agentOf(st, s) };
    return { tone: "wait", title: msg(prepared ? "lead.planOf.558" : "lead.planOf.535", { order: { docType: "DO" } }),
      body: msg(prepared ? (came ? "lead.planOf.559" : "lead.planOf.560") : "lead.planOf.536", { order: { docType: "DO" }, agentName, doWaits: { msg: doWaits } }) };
  }
  // (a company's act waiting on a document of its own this party's view doesn't hold, as the supplier's proforma the
  // broker doesn't read: that company's document is what it waits for; run 1, R1-F1)
  if (on && !("time" in on) && on.unseen && on.org && on.org !== org) return { tone: "wait", title: msg("lead.planOf.612", { owns: { org: on.org, owns: true }, proforma: { docType: on.unseen as DocType } }) };
  if (on && "time" in on) return { tone: "wait", title: mine ? onceMsg(s, l.act, on.time, st) : msg("plan.waitingTime", { time: { key: timeKey(on.time) } }) };
  // (waiting on a company its view doesn't name, as a company asked only for its own part: nothing for it now, and its own
  // act next; the owner, 1 November)
  // (waiting on a company its view doesn't name, or on a bank's dealings it doesn't read: its own act as it sees it, once
  // the time it waits for comes, or what it needs next from a company it knows; the broker's "once the goods arrive")
  if (on && !("time" in on) && !on.org) {
    const need = l.need;
    // (the money the goods wait for, between companies it doesn't deal with: the importer's payment to its supplier, or
    // the letter of credit; the forwarder's runs). Said before any document: nothing is shipped until it is in
    // (the broker too, whose own act waits only on what is asked yet: the seller's documents aren't asked until the money
    // is in, as its view says; matrix run, sheep and fish, 17 December)
    if (mine && (l.act.on.includes("advance:received") || (org === s.broker && advancePending(s)))) return { tone: "wait", title: msg("lead.planOf.614", { owns: { org: s.importer, owns: true }, name: { org: s.exporter } }) };
    if (mine && (l.act.on.includes("credit:in") || (org === s.broker && creditPending(st, s)))) return { tone: "wait", title: msg("lead.planOf.600", { credit: { docType: "LC" } }) };
    // (the one document it waits for, as the broker approves the declaration once the delivery order arrives; where
    // several are still to come, naming the first said it waited for the contract alone; and only where that document is
    // all it waits for: the broker read that it issued the delivery order once the proforma came, while the order waits
    // for the bill and the arrival too; matrix run, laptops, 17 December)
    const docs = l.act.on.filter((e) => /^in:[A-Z]+$/.test(e)), doc = docs.length === 1 && l.act.on.length === 1 ? docs[0].slice(3) : undefined;
    if (mine && doc) return { tone: "wait", title: msg("plan.onceIn", { act: { msg: actMsg(s, l.act, "do", st) }, doc: { docType: doc as DocType } }) };
    // (the importer's payment in advance, between the two companies of the deal: who acts on it next, and that the
    // supplier is asked for its shipping documents once it confirms the money reached it; card-names, run H on Test)
    if (on.act.id === "advance.pay" || on.act.id === "advance.confirm") { const sent = on.act.id === "advance.confirm", seller = st.orgs?.[s.exporter]?.short;
      return { tone: "wait", title: sent ? msg("lead.planOf.613", { name: { org: s.exporter }, owns: { org: s.importer, owns: true } }) : msg("lead.planOf.609", { owns: { org: s.importer, owns: true } }),
        body: msg("lead.planOf.776", { part2: { text: sent || !seller ? { en: "the supplier", ru: "" } : { en: seller.en, ru: " " + ruOf(seller) } } }) }; }
    const time = need && "time" in need ? need.time : l.act.on.find((e) => ["loaded", "arrived", "maturing", "matured"].includes(e));
    if (mine && time) return { tone: "wait", title: onceMsg(s, l.act, time, st) };
    // (an act it asked of a company it knows: that company is who it waits for, whatever that company waits on in turn)
    if (!mine && l.act.org && l.act.org !== org) return { tone: "wait", title: msg("plan.waitingFor", { org: { org: payer(s, l.act) }, act: { msg: waited(l.act) } }) };
    // (else the first company it knows that its act waits on directly)
    const acts = actsNow(st, s, now), seen = l.act.on.flatMap((e) => producers(s, acts, e)).find((p) => !!p.org && p.org !== org && p.state !== "done");
    // (the order not yet accepted: nothing moves until it is, and it is said so; run 1, R1-F1)
    if (seen?.org && seen.act.id === "order.accept") return { tone: "wait", title: msg("plan.waitingFor", { org: { org: seen.org }, act: { msg: actMsg(s, seen, "other", st) } }), body: WAIT_BODY["order.accept"](st, s, org, now)! };
    if (seen?.org) return { tone: "wait", title: msg("plan.waitingFor", { org: { org: payer(s, seen) }, act: { msg: waited(seen) } }), ...(mine ? { body: msg("plan.next", { act: { msg: actMsg(s, l.act, "other", st) } }) } : {}) };
    return { tone: "done", title: msg("lead.planOf.757"), ...(mine ? { body: msg("plan.next", { act: { msg: actMsg(s, l.act, "other", st) } }) } : {}) };
  }
  const by = on?.org ?? l.act.org;
  // (several documents it owes now, named each with its day in the lines under the title: the title says whose they are,
  // never the list twice; as the old lead read)
  // (a document it asked for itself leads by itself, the oldest ask first: the owner, 3 November)
  const several = !!on && !!on.row && !!on.act.doc && !!by && by !== org && s.checklist.find((i) => i.key === on.row)?.asker !== org
    && actsNow(st, s, now).filter((a) => a.org === by && a.state === "open" && !!a.row && !a.offline).length > 1;
  // (another company's act it asked for, waiting on nothing it can name: that company, and its act)
  // (the bank the seller's documents go to on paper: that the originals are awaited, said once, the owner c55)
  const title = on?.act.id === "set.originals" && org === s.bank ? msg("plan.originals.awaitedTitle") : several ? msg("lead.planOf.793", { owns: { org: by!, owns: true } }) : on && by ? msg("plan.waitingFor", { org: { org: on.org ? payer(s, on) : by }, act: { msg: waited(on) } })
    : !mine && l.act.org ? msg("plan.waitingFor", { org: { org: payer(s, l.act) }, act: { msg: waited(l.act) } }) : actMsg(s, l.act, "do", st);
  return { tone: "wait", title, ...(mine && on && on.act.id !== l.act.act.id ? { body: msg("plan.next", { act: { msg: actMsg(s, l.act, "other", st) } }) } : {}) };
}


/** An act's notice form, where its opening is news to its doer before it is a task: who sends what (the order). */
const NOTICE: Record<string, (s: Shipment, st: St) => Form | undefined | null> = {
  "order.accept": (s) => msg("notice.orderSent.1", { importer: { org: s.importer, role: true } }),
  // (the importer's forwarder is told to book once it may: its own act, as practice has it, never the deal's terms; the
  // importer booking its own carriage reads it on its page)
  "carriage.book": (s) => orgIn(s, "booking") === s.importer ? null : undefined,
  // (paid in advance: the transfer confirmation in, its line the page's; or the buyer's word it paid, its line its own,
  // the page's saying it again)
  "advance.confirm": (s, st) => { const mt = s.checklist.find((i) => i.type === "SETTLE" && docIn(i)), doc = mt ? rowDoc(st, mt) : undefined;
    // (a transfer that differs from the proforma: the e-mail says so and sends the seller to Sila, its page saying how;
    // never the account itself in an e-mail; manual run 9, M133)
    const off = s.checks.some((c) => c.key === "transfer" && c.state !== "pass"), title = msg("notice.submitDocument.4", { proforma: { docType: "PROFORMA" }, org: { org: s.importer, role: true } });
    return mt ? (off ? { title, body: msg("plan.advance.sentOff", { part2: { code: doc?.number ? ` ${doc.number}` : "" }, proforma: { docType: "PROFORMA" } }) } : title)
    // (as news: the "paid" e-mail's ask would say its line again)
    : { title: msg("notice.markPaid.1", { imp: { text: st.orgs?.[s.importer]?.short ?? { en: s.importer, ru: s.importer } }, file: { code: s.id } }), body: msg("notice.markPaid.2"), mail: "update" }; },
  // (the brokerage asked to clear the shipment: on its requests, with what the shipment is)
  "broker.accept": (s, st) => ({ title: msg("notice.askBroker.1", { importer: { org: s.importer }, file: { code: s.id } }), body: msg("notice.askBroker.2"),
    mail: "appointment_asked", href: "/broker/requests/", lines: [askBrokerLine(st, s)] }),
  // (the party the clearance is left to, asked to name the brokerage; the seller whose order is still to be read hears of
  // it with the order)
  "broker.name": (s) => clearanceParty(s) === s.exporter && !!s.exporter && !orderOf(s) && !openedShipped(s) ? null : { title: msg("notice.clearanceAsked.1", { org: { org: s.importer } }), mail: "clearance_asked" },
  // (the draft eBL to check, from its issuer; asked again with a change, to its issuer, with the shipper's note)
  "bl.check": (s) => { const bl = draftBill(s); return bl ? { title: msg("notice.sendBlForCheck.1", { file: { code: s.id } }), body: msg("notice.sendBlForCheck.2", { org: { org: bl.issuer } }), mail: "bill_of_lading" } : undefined; },
  // (or sent back because the goods on the file changed: revised to them, and checked again)
  "bl.draft": (s, st) => billRevisedForGoods(s) ? { title: msg("notice.correctDetails.1", { file: { code: s.id } }), body: msg("notice.correctDetails.2"), mail: "bill_of_lading" }
    : billStage(s) === "changes" ? { title: msg("notice.answerBl.changes", { file: { code: s.id } }), body: draftAnswer(st, s, Date.parse(draftBill(s)?.notes.at(-1)?.at ?? ""), false), mail: "bill_of_lading" } : null,
  // (the eBL surrendered to the agent: what it is to do with it)
  "ebl.accept": (s, st) => { const x = surrendered(st, s); return x?.by ? { title: msg("notice.askBack.toYou", { file: { code: s.id } }), body: msg("notice.askBack.3", { holder: { text: shortOf2(st, x.by) }, order: { docType: "DO" } }), mail: "ebl" } : undefined; },
  // (the originals' receipt opens as they are sent: their sending is the news)
  "originals.receive": (s, st) => originalsSentNews(st, s),
};
/** One line for each part said, each a sentence of its own, the empty ones left out. */
const lines = (parts: Bi[]): Msg | undefined => { const ms = parts.filter((x) => !!x.en.trim()).map((x) => msg("notice.applyRules.2", { note: { text: { en: x.en.trim().replace(/[.\s]+$/, ""), ru: ruOf(x).trim().replace(/[.\s]+$/, "") } } }));
  return ms.length ? joined(ms) : undefined; };
const shortOf = (st: Partial<Pick<State, "orgs">>, org: string): Bi => st.orgs?.[org]?.short ?? { en: org, ru: org };
/** The bank the importer pays the documents through: "the bank" in English, the title naming it (D570); in Russian its
 * name, since the sentence already says «через банк» (manual run 03: «через банк the bank», «через банк банк»). */
const payingBank = (st: Partial<Pick<State, "orgs">>, s: Shipment): Bi => ({ en: lowerFirst(renderBi(msg("lead.planOf.127")).en), ru: s.bank ? ruOf(shortOf(st, s.bank)) : "" });
/** The declaration approved, to the importer: its broker files it, and what each agency decided. */
const approvedNews = (st: Partial<Pick<State, "orgs">>, s: Shipment, by: string): Form => ({ title: msg("notice.approveDeclaration.1", { file: { code: s.id } }),
  body: lines([renderBi(msg("notice.approveDeclaration.2", { broker: { text: shortOf(st, by) } })), agencyDecides(st as never, s)]), mail: "update" });
/** How the originals went: through the banks to whom, with the truck, or by the courier named, with its tracking number. */
export const originalsVia = (st: Partial<Pick<State, "orgs">>, owed: { how: "courier" | "bank" | "truck" | "train"; to: string }, sent?: { courier?: string; ref?: string }): Bi =>
  owed.how === "bank" ? fragment(msg("act.sendOriginals.1", { to: { org: owed.to } }), { st: st as never })
    : owed.how === "truck" ? { en: "with the truck", ru: "с грузовиком" }
    : owed.how === "train" ? { en: "with the train, attached to the consignment note", ru: "с поездом в приложении к накладной" }
    : fragment(msg("act.sendOriginals.2", { trim: { code: sent?.courier ?? "" }, trim2: { code: sent?.ref ?? "" } }));
/** The originals sent, as their sender recorded them: who sent them, what they are, and how they went. */
const originalsSentNews = (st: St, s: Shipment): Form | undefined => {
  const owed = originalsOwed(st, s), sent = originalsSending(s);
  if (!owed) return undefined;
  return { title: msg("notice.sendOriginals.1", { from: { org: owed.from, role: true }, file: { code: s.id } }),
    body: msg("notice.sendOriginals.2", { what: { text: originalsWhat(s, sentSet(sent, owed)) }, via: { text: originalsVia(st, owed, sent) } }), mail: "update" };
};
/** The original bills in the importer's hands, to its broker: one goes to the agent against the bank's shipping guarantee
 * given meanwhile, else the broker is given one, endorsed, to collect the delivery order. */
export const billsInLine = (st: Partial<Pick<State, "orgs" | "docs">>, s: Shipment): Msg => {
  const agent = s.agent && st.orgs?.[s.agent] ? st.orgs[s.agent].short : agentOf(st as never, s);
  return guaranteeOut(s) ? msg("notice.receiveBills.3", { imp: { text: st.orgs?.[s.importer]?.short ?? { en: s.importer, ru: s.importer } }, agent: { text: agent } })
    : msg("notice.receiveBills.4", { endorsed: endorsedKey(st, s), imp: { org: s.importer, role: true }, agent: { text: { en: agent.en.replace(/\.$/, ""), ru: ruOf(agent).replace(/\.$/, "") } }, order: { docType: "DO" } });
};
/** The shipment a brokerage is asked to clear, for its request's e-mail: its goods, and from whom. */
export const askBrokerLine = (st: Partial<Pick<State, "orgs">>, s: Shipment): Bi => renderBi(msg("act.askBroker.1", { id: { code: s.id }, goods: { text: s.goods },
  from: { text: s.exporter ? edged(fragment(msg("act.askBroker.2", { exporter: { org: s.exporter } }), { st: st as never }), " ", "") : { en: "", ru: "" } } }));
/** The brokerage named by the party the importer left the clearance to, to the importer: its broker already, asked at
 * once; one to appoint; or one Sila invited, to appoint once it registers. */
const brokerNamedNews = (st: St, s: Shipment): Form | undefined => {
  const by = clearanceParty(s), id = namedBroker(s);
  if (!by || !id) return undefined;
  const appointed = st.mandates.some((m) => m.importer === s.importer && m.broker === id && m.state === "active");
  return { title: msg("notice.nameBroker.1", { org: { org: by, role: true }, file: { org: id } }), mail: appointed ? "update" : "broker_named",
    body: lines([appointed ? { en: "It is your broker already: the shipment goes to it once it accepts.", ru: "Он уже ваш таможенный представитель: поставка перейдет к нему после ее принятия." }
      : st.orgs?.[id]?.member ? { en: "Sign its appointment: the shipment goes to it once it accepts.", ru: "Подпишите договор с ним: поставка перейдет к нему после ее принятия." }
      : { en: "It isn't on Sila yet: Sila invited it. Once it registers, you sign its appointment.", ru: "Его еще нет в Sila: Sila направила ему приглашение. После его регистрации вы подпишете с ним договор." }]) };
};
/** How title passed on an eBL, by the step that passed it: a straight bill transferred, one to a named party's order
 * handed over to that party, endorsed from there on (parties.ts byHand). */
export const eblMoved = (e: { form: "to_order" | "straight"; steps: { to: string }[] }, consignee?: string): Bi =>
  e.form === "straight" ? { en: "transferred", ru: "передан" } : byHand(e, consignee) ? { en: "handed over", ru: "вручен" } : { en: "endorsed", ru: "индоссирован" };
/** How title passed by the eBL's last step. */
const eblMovedLast = (d: { ebl?: Ebl; consignee?: string }) => { const e = eblOf(d)!; return eblMoved({ form: e.form, steps: e.steps.slice(0, -1) }, d.consignee); };
/** The file's eBL surrendered for delivery: the document, who surrendered it and to whom. */
const surrendered = (st: St, s: Shipment) => { const d = eblDocsOf(st, s).find((x) => !!lastEblStep(x, "surrendered")), step = lastEblStep(d, "surrendered"); return d && step ? { d, by: step.by, to: step.to } : undefined; };
const shortOf2 = (st: Partial<Pick<State, "orgs">>, org: string): Bi => st.orgs?.[org]?.short ?? { en: org, ru: org };
/** The shipper's answer on the draft eBL, to its issuer: its note, given with it, else whether the eBL can be issued now
 * (both companies verified) or what it waits for. */
const draftAnswer = (st: St, s: Shipment, now?: number, approved = true): Msg => {
  const bl = draftBill(s), note = bl?.notes.at(-1);
  if (note && now !== undefined && Date.parse(note.at) === now) return msg("notice.applyRules.2", { note: { text: { en: note.text.replace(/[.\s]+$/, ""), ru: note.text.replace(/[.\s]+$/, "") } } });
  const waits = bl && approved ? [bl.issuer, bl.shipper].find((o) => !eblReady(st as never, o)) : undefined;
  return !waits ? msg("notice.applyRules.2", { note: { text: { en: "Ready to issue", ru: "Готов к выпуску" } } })
    : waits === bl!.issuer ? msg("notice.applyRules.2", { note: { text: { en: "Issued once Sila has verified your company", ru: "Выпускается после проверки вашей компании в Sila" } } })
    : msg("act.answerBl.1", { waits: { org: waits } });
};
/** The bank's kinds of act each act of the table is recorded as (actions.ts bankAct). */
const BANK_KINDS: Record<string, BankActKind[]> = {
  "credit.examine": ["complying", "discrepant"], "credit.decide": ["complying", "returned"], "credit.return": ["returned", "complying"],
  "collection.present": ["presented"], "documents.release": ["released", "accepted"], "collection.unpaid": ["unpaid", "dishonoured"],
  "unpaid.act": ["presented", "returned", "delivered"], "draft.record": ["paid"], "proceeds.remit": ["remitted"],
};
/** The bank's last act on the documents presented to it. */
const lastBankAct = (st: St, s: Shipment, bank: string) => {
  let best: { set: BankSet; k: BankAct } | undefined;
  for (const set of st.bankSets ?? []) { const k = set.shipment === s.id && set.to === bank ? actsOf(set)?.at(-1) : undefined; if (!k) continue; if (!best || Date.parse(k.at) >= Date.parse(best.k.at)) best = { set, k }; }
  return best;
};
/**
 * A bank's act on the documents, as the seller, the importer and the seller's bank the documents came through hear it,
 * with its reference ("Severny Bank: documents released to you"): each but those it is said to in words of their own, the
 * seller asked to correct a refused document or to instruct on unpaid ones, the importer asked to pay or accept, to
 * answer a refusal, or told the documents went elsewhere on the seller's instruction (actions.ts bankAct, which says
 * those). Null to anyone else, and for an act the bank didn't just record.
 */
const bankActNews = (act: string) => (s: Shipment, st: St, to: string, by: string): Form | null => {
  const x = lastBankAct(st, s, by);
  if (!x || !BANK_KINDS[act]?.includes(x.k.kind)) return null;
  const { set, k } = x, kind = k.kind, known = (o?: string) => !!o && !!st.orgs?.[o];
  const presenting = kind === "presented" && s.payment === "cad" && known(s.importer);
  const unpaid = s.payment === "cad" && (kind === "unpaid" || kind === "dishonoured") && known(s.exporter);
  const applicant = s.payment === "lc" && set.to === s.bank && (kind === "complying" || kind === "discrepant") && known(s.importer);
  const handed = kind === "delivered" && instructionKind(set) === "deliver";
  const told = [s.exporter, s.importer, set.via].filter((o): o is string => known(o) && o !== by && !(kind === "discrepant" && o === s.exporter) && !(presenting && o === s.importer)
    && !(unpaid && o === s.exporter) && !(applicant && o === s.importer) && !(handed && o === s.importer));
  if (!told.includes(to)) return null;
  const what = actName(s, kind, actsOf(set), undefined, honourOf(st, s, set)), bank = { ...shortOf(st, by), org: by }, ref = k.ref.trim(), note = k.note?.trim() ?? "";
  const also = kind === "discrepant" && k.disposal ? fragment(msg("act.bankAct.disposal", { what: { text: DISPOSAL[k.disposal] } }))
    : kind === "accepted" && k.maturity ? fragment(msg("act.bankAct.1", { maturity: { date: k.maturity } })) : { en: "", ru: "" };
  return { title: msg("notice.instructBankOnGoods.1", { seller: { text: bank }, what: { text: actTo(what, to === s.importer ? "importer" : to === s.exporter ? "seller" : undefined, collectAtBank(st as never, s)), noun: true }, file: { code: s.id } }),
    body: msg("notice.bankAct.11", { file: { code: set.id }, r: { key: ref ? "yes" : "no" }, ref: { code: ref }, also: { text: also }, note: { code: note ? ` · ${note}` : "" } }), mail: "bank_decision" };
};
/** The set the seller presented last, to the importer's bank. */
const presentedSet = (st: St, s: Shipment) => {
  let best: BankSet | undefined;
  for (const x of st.bankSets ?? []) { const at = presentedOn(x); if (x.shipment === s.id && !!at && x.to === s.bank && (!best || Date.parse(at) >= Date.parse(presentedOn(best)!))) best = x; }
  return best;
};
/** The credit's cancellation by agreement as each told hears it (actions.ts sendCreditCancel, answerCreditCancel, recordCreditCancel). */
const cancelNews = (st: St, s: Shipment, to: string, by: string, step: "send" | "answer" | "record"): Form | null => {
  const k = creditOf(st as never, s), c = creditCancelOf(s);
  if (!k || !c || !st.orgs?.[to]) return null;
  const name = (o: string) => ({ text: { ...shortOf(st, o), org: o } }), file = { code: s.id }, credit = { docType: "LC" as const, short: true as const };
  const until = k.expiry ? edged(fragment(msg("lead.planOf.853", { approvedAt: { date: k.expiry } })), " ", "") : { en: "", ru: "" };
  if (step === "send") {
    if (to === s.exporter || to === s.sellerBank) return { title: msg("notice.sendCreditCancel.1", { credit, bank: name(by), ref: { code: `${k.ref}` }, file }), mail: "update",
      body: msg("notice.sendCreditCancel.2", { buyer: name(s.importer), reason: { text: c.reason }, you: { key: to === s.exporter ? "yes" : "no" }, seller: { org: s.exporter }, until: { text: until } }) };
    return to === s.importer ? { title: msg("notice.sendCreditCancel.3", { bank: name(by), file }), body: msg("notice.sendCreditCancel.4", { seller: name(s.exporter), bank: name(by) }), mail: null, href: `/trade/shipment/?id=${s.id}` } : null;
  }
  const issuer = st.docs?.[k.doc]?.submittedBy;
  if (step === "answer") {
    const accept = !!cancelAccepted(s), title = titled(st, s, msg(accept ? "title.answerCreditCancel.1" : "title.answerCreditCancel.2", { credit, seller: name(by), ref: { code: `${k.ref}` } }));
    if (to === issuer) return { title, body: accept ? msg("notice.answerCreditCancel.4") : msg("notice.answerCreditCancel.1", { until: { text: until } }), mail: "decision" };
    return to === s.importer && issuer ? { title, body: accept ? msg("notice.answerCreditCancel.2", { bank: name(issuer) }) : msg("notice.answerCreditCancel.3", { until: { text: until }, seller: name(by) }), mail: "decision", href: `/trade/shipment/?id=${s.id}` } : null;
  }
  if (creditCancelled(s) !== false || (to !== s.importer && to !== s.exporter)) return null;
  const ref = cancelOutcome(s)?.ref ?? "";
  return { title: msg("notice.recordCreditCancel.1", { credit, ref: { code: `${k.ref}` }, file }), body: msg("notice.recordCreditCancel.2", { bank: name(by), part2: { code: refIn(ref) }, until: { text: until } }), mail: "bank_decision" };
};
/** The importer's answer to its bank's refusal (actions.ts answerWaiver), on the set it answered last. */
const waiverNews = (st: St, s: Shipment, to: string, by: string): Form | null => {
  let set: BankSet | undefined;
  for (const x of st.bankSets ?? []) { const w = waiverOf(x); if (x.shipment === s.id && w && (!set || w.at >= waiverOf(set)!.at)) set = x; }
  const bank = set?.to, waive = !!waives(set), name = (o: string) => ({ text: { ...shortOf(st, o), org: o } });
  if (!set || !bank) return null;
  const title = msg("title.answerWaiver.1", { org: name(by), waive: { key: waive ? "yes" : "no" }, file: { code: s.id } });
  if (to === bank) return { title, body: msg("notice.answerWaiver.1", { file: { code: set.id } }), mail: "bank_act" };
  return to === s.exporter && st.orgs?.[s.exporter] ? { title, body: msg(waive ? "notice.answerWaiver.2" : "notice.answerWaiver.3", { bank: name(bank) }), mail: "bank_decision" } : null;
};
/** The originals of a set sent to the importer's bank, and received there (actions.ts sendSetOriginals, receiveOriginals). */
const originalsNews = (st: St, s: Shipment, to: string, by: string, step: OriginalsStep): Form | null => {
  const last = originalsLast(st as never, s, step), set = last?.set, bank = set?.to;
  if (!last || !set || !bank) return null;
  const file = { code: s.id }, name = (o: string) => ({ text: { ...shortOf(st, o), org: o } }), known = (o?: string) => !!o && !!st.orgs?.[o];
  const via = fragment(msg("act.returnOriginals.1", { trim: { code: last.courier ?? "" }, trim2: { code: last.ref ?? "" } })), lc = s.payment === "lc";
  if (step === "sent") {
    if (to === bank) return { title: msg("notice.sendSetOriginals.3", { seller: name(by), file }), mail: "bank_act",
      body: lc && eucp(st as never, s) ? msg("notice.sendSetOriginals.6", { id: { code: set.id }, via: { text: via } })
        : msg("notice.sendSetOriginals.7", { id: { code: set.id }, via: { text: via }, lc: { key: lc ? "yes" : "no" } }) };
    return to === s.importer && known(s.importer) ? { title: msg("notice.sendSetOriginals.4", { seller: name(by), bank: name(bank), file }), body: msg("notice.sendSetOriginals.5", { file: { code: set.id }, via: { text: via } }), mail: "update" } : null;
  }
  if (step === "shortSent") return to === bank ? { title: msg("notice.sendSetOriginals.1", { seller: name(by), file }), body: msg("notice.sendSetOriginals.2", { file: { code: set.id }, list: { text: shortList(st as never, s, set, false) }, via: { text: via } }), mail: "bank_act" } : null;
  const from = [s.exporter, set.via].filter((o): o is string => known(o) && o !== bank), ref = last.ref ?? "";
  if (step === "shortIn") return from.includes(to) ? { title: msg("notice.receiveOriginals.1", { bank: name(bank), file }), body: msg("notice.receiveOriginals.2", { file: { code: set.id }, list: { text: shortList(st as never, s, set, false) }, r: { key: ref ? "yes" : "no" }, ref: { code: ref } }), mail: "update" } : null;
  // (received with documents missing or other than listed: the seller and its bank hear the advice, which says it all)
  if (last.listed && from.includes(to)) return { title: msg("notice.receiveOriginals.3", { bank: name(bank), file }), mail: "correction", href: `/trade/bank-set/?id=${s.id}&set=${set.id}`,
    body: msg("notice.receiveOriginals.4", { file: { code: set.id }, list: { text: shortList(st as never, s, set) }, importer: { org: s.importer }, seller: { key: to === s.exporter ? "yes" : "no" } }) };
  // (the paper alone, beside an eBL or under eUCP: recorded, nothing said)
  if (last.quiet || ![...from, s.importer].includes(to) || !known(to)) return null;
  const until = examineBy(set), then = lc || to === s.importer ? msg("act.receiveOriginals.then", { lc: { key: lc ? "yes" : "no" }, hasBy: { key: until ? "yes" : "no" }, by: { date: until } }) : msg("act.receiveOriginals.1", { importer: { org: s.importer } });
  return { title: msg("notice.receiveOriginals.5", { bank: name(bank), file }), body: msg("notice.receiveOriginals.6", { file: { code: set.id }, r: { key: ref ? "yes" : "no" }, ref: { code: ref }, then: { text: renderBi(then, { st: st as never }) } }), mail: "update" };
};
/** A file's title for a notice: what it says, then the file. */
const titled = (st: St, s: Shipment, m: Msg): Msg => msg("notice.toldTaken.1", { what: { text: renderBi(m, { st: st as never, s }) }, file: { code: s.id } });
/** The documents presented to the importer's bank (actions.ts presentSet), as each told hears it. */
const presentedNews = (st: St, s: Shipment, to: string, by: string): Form | null => {
  const set = presentedSet(st, s), bank = set?.to;
  if (!set || !bank) return null;
  const lc = s.payment === "lc", count = countOf("document", set.docs.length), kindOf = fragment(msg("word.kindOf", { lc: { key: lc ? "yes" : "no" }, credit: { docType: "LC" } }));
  if (to === set.via) return { title: titled(st, s, lc ? msg("title.presentSet.1", { kindOf: { text: kindOf } }) : msg("title.presentSet.sent", { via: { key: "yes" } })),
    body: msg("notice.presentSet.1", { org: { org: by }, bank: { org: bank }, part2: { text: count } }), mail: "update" };
  if (to === bank) {
    const electronic = eucp(st as never, s), holder = eblActiveHolder(st as never, s), eblAway = !!holder && holder !== bank;
    const via = set.through ? edged(fragment(msg("act.presentSet.3", { through: { code: set.through } })), " ", "") : { en: "", ru: "" };
    // (documents the bank refused, presented again once corrected: said as such, with the refusal it answers, never in
    // the first presentation's words, which the e-mail guard then held as the same e-mail; manual run 05)
    const earlier = (st.bankSets ?? []).find((x) => x.shipment === s.id && replacementOf(x) === set.id);
    const refusal = earlier ? (actsOf(earlier) ?? []).filter((k) => k.kind === "discrepant").at(-1) : undefined;
    const body = electronic ? msg("act.presentSet.1", { eblAway: { key: eblAway ? "yes" : "no" }, actor: { org: by }, via: { text: via }, count: counted("document", set.docs.length) })
      : earlier ? msg("act.presentSet.again", { hasRef: { key: refusal?.ref ? "yes" : "no" }, ref: { code: refusal?.ref ?? "" }, count: counted("document", set.docs.length), actor: { org: by } })
      : msg("act.presentSet.2", { actor: { org: by }, via: { text: via }, count: counted("document", set.docs.length) });
    return { title: titled(st, s, lc ? msg(earlier ? "title.presentSet.again" : "title.presentSet.2", { kindOf: { text: kindOf } }) : msg("title.presentSet.sent", { via: { key: "no" } })), body: renderBi(body, { st: st as never }) as never, mail: "bank_act", href: `/trade/shipment/?id=${s.id}` };
  }
  // (the importer hears it by the command's own words beside the document that made it: two notices of one change,
  // actions.ts presentSet)
  return null;
};
/** An act's notice: its title, and its own line and e-mail where it has them (`mail` null: a notice with no e-mail). */
type Form = Msg | { title: Msg; body?: Msg; mail?: MailKind | null; href?: string; lines?: Bi[] };
/** An act done whose news to this company is its command's own words (a request, a document, a cancellation): it holds
 * the company's one notice of the change for them, saying nothing itself (actNotices). */
export const SILENT = { silent: true } as const;
const isSilent = (x: unknown): x is typeof SILENT => x === SILENT;
/** An act's notice form once done, where its words to those told are its own: the payer told its payment arrived. */
const DONE: Record<string, (s: Shipment, st: St, to: string, by: string, now?: number) => Form | typeof SILENT | undefined | null> = {
  // (a bank's act on the documents it holds: to the seller, the importer and the seller's bank, as it records it)
  ...Object.fromEntries(Object.keys(BANK_KINDS).map((id) => [id, bankActNews(id)])),
  // (the documents presented, or sent for collection: to the bank as the documents it is to examine or present, and to the
  // seller's bank they went through; the importer and the seller, when Sila presented on its last document, by the
  // command's own words)
  "set.present": (s, st, to, by) => presentedNews(st, s, to, by),
  // (the set's originals sent to the bank, and received by it, or what a collecting bank found missing: as each told
  // hears it, with the courier, the bank's reference, and what follows)
  // (the importer's answer to its bank's refusal: the bank told to decide, the presenter what follows)
  "waiver.answer": (s, st, to, by) => waiverNews(st, s, to, by),
  // (the credit cancelled by agreement, UCP 600 Art. 10(a): the beneficiary and its bank asked, the applicant told; the
  // beneficiary's answer to the issuing bank and the applicant; the credit recorded standing to both sides; recorded
  // cancelled, the file's closing says it)
  // (the shipping guarantee given back to the bank that issued it, the importer recording it: the bank, to cancel it;
  // and cancelled, the bank recording it: the importer)
  "guarantee.toBank": (s, st, to) => {
    const g = guaranteeOf(s), bank = g?.bank;
    if (!g || !bank || to !== bank || !st.orgs?.[bank] || !remindable(st as never, s, bank)) return null;
    const agent = s.agent ? { ...shortOf(st, s.agent), org: s.agent } : agentOf(st as never, s), imp = { ...shortOf(st, s.importer), org: s.importer };
    return { title: msg("notice.returnGuaranteeToBank.1", { imp: { text: imp }, file: { code: s.id } }), body: msg("notice.returnGuaranteeToBank.2", { bill: { docType: "BL" }, ref: { code: `${g.ref}` }, part2: { text: agent } }), mail: "update" };
  },
  "guarantee.cancel": (s, st, to, by) => {
    const g = guaranteeOf(s);
    if (!g || to !== s.importer) return null;
    const bank = { ...shortOf(st, by), org: by };
    return { title: msg("notice.cancelGuarantee.1", { bank: { text: bank }, file: { code: s.id } }), ...(g.ref ? { body: msg("notice.bankReleased.2", { trim: { code: `${g.ref}` } }) } : {}), mail: "update" };
  },
  // (the seller's instruction to the collecting bank, on the unpaid documents or the goods consigned to it: the bank)
  "unpaid.instruct": (s, st, to, by) => {
    let set: BankSet | undefined;
    for (const x of st.bankSets ?? []) { const i = instructionOf(x); if (x.shipment === s.id && i && (!set || i.at >= instructionOf(set)!.at)) set = x; }
    const ins = instructionOf(set);
    if (!set || !ins || to !== set.to) return null;
    const note = ins.note?.trim() ?? "", seller = { ...shortOf(st, by), org: by };
    return { title: msg("notice.instructBankOnGoods.1", { seller: { text: seller }, what: { text: instructionWhat(st as never, s, set, ins) }, file: { code: s.id } }), body: msg("notice.instructCollection.1", { file: { code: set.id }, part2: { code: note ? ` ${note}` : "" } }), mail: "bank_act" };
  },
  "goods.instruct": (s, st, to, by) => {
    const ins = holdInstruction(s), bank = holdingBank(s);
    if (!ins || !bank || to !== bank) return null;
    const seller = { ...shortOf(st, by), org: by };
    return { title: msg("notice.instructBankOnGoods.1", { seller: { text: seller }, what: { text: goodsInstructionWhat(ins) }, file: { code: s.id } }), body: msg("notice.instructBankOnGoods.2", { kind: { key: ins.kind } }), mail: "bank_act" };
  },
  // (the importer's bank deciding the financing asked: the importer, when the bank records it)
  "financing.answer": (s, st, to) => {
    const ans = financingAnswer(s), granted = !!financingGranted(s), kind = financingKind(s), bank = s.bank;
    if (!ans || !kind || !bank) return null;
    if (to === s.importer && ans.recordedBy === bank) {
      const ref = ans.ref ?? "", named = { ...shortOf(st, bank), org: bank }, what = fragment(msg("word.financing"));
      const body = granted ? renderBi(msg("act.answerFinancing.2", { what: { text: what }, theirs: { code: refIn(ref) }, until: { text: fragment(msg("word.financingUntil")) }, due: { date: ans.due } }), { st: st as never })
        : fragment(msg("act.answerFinancing.3", { theirs: { code: ref }, replace: { code: (ans.reason ?? "").replace(/[.\s]+$/, "") } }));
      return { title: titled(st, s, msg(granted ? "title.answerFinancing.1" : "title.answerFinancing.2", { bank: { text: named } })), body: body as never, mail: "bank_decision", href: `/trade/shipment/?id=${s.id}` };
    }
    return null;
  },
  // (the credit asked of the bank: it hears it from the importer's request for it, the documents it asks of the bank, as
  // every document asked is told: actions.ts shareWithBank)
  "credit.apply": () => SILENT,
  // (the credit the bank issued, or its amendment: the importer, to check against its application, or to know the
  // beneficiary accepts or rejects it, and that the credit stands as it was until then; UCP 600 Art. 10)
  "credit.issue": (s, st, to, by) => creditIn(s, st, to, by, false),
  "credit.amend": (s, st, to, by) => creditIn(s, st, to, by, true),
  // (the issuing bank's advice to the applicant of the documents it took up and what it asks: the importer; UCP 600 Art. 7(c), 13)
  "credit.advise": (s, st, to, by) => { const x = to === s.importer && s.payment === "lc" ? setAtBank(st, s) : undefined;
    const bank = { ...shortOf(st, by), org: by }, w = x && st.orgs && st.docs ? adviceNoticeWords(st as never, s, x, bank) : undefined;
    return w ? { title: say(w.title), body: w.body, href: w.href, mail: "presented" } : SILENT; },
  // (the importer's answer to its bank: paid, accepted or settled, or the accepted draft paid at maturity, with the day it
  // did it at the bank and its reference: the bank; URC 522 Art. 10-11, UCP 600 Art. 7)
  "importer.honour": (s, st, to) => answered(s, st, to, false),
  "draft.pay": (s, st, to) => answered(s, st, to, true),
  // (settled with its bank, the importer's act told as its answer is: importer.honour)
  "bank.settle": () => SILENT,
  // (the bank the goods are consigned to gave its release: the carrier's agent, who delivers on it; the importer hears it
  // with the documents' release, or by the command where nothing else tells it; URC 522 Art. 10)
  "goods.release": (s, st, to, by) => { const r = holdReleased(s);
    if (!r || to !== s.agent || eblActive(st as never, s)) return SILENT;
    const held = holdingBank(s) ?? by, bank = { ...shortOf(st, held), org: held };
    return { title: msg("notice.bankReleased.1", { bank: { text: bank }, part2: { text: releaseHow(st as never, s, to, r.to) }, file: { code: s.id } }),
      ...(r.ref.trim() ? { body: msg("notice.bankReleased.2", { trim: { code: r.ref.trim() } }) } : {}), mail: "update" }; },
  // (the bank the importer named for its collection: the bank, asked to take it on, and the seller, whose documents go to
  // it; URC 522 Art. 1(c), 3, 4)
  "collection.bank": (s, st, to) => s.payment !== "cad" || !s.bank ? SILENT
    : to === s.bank ? { title: msg("notice.nameBank.1", { org: { org: s.importer, role: true }, file: { code: s.id } }), body: msg("notice.nameBank.4", { exporter: { org: s.exporter, owns: true } }), mail: "collection_asked" }
    : to === s.exporter ? { title: msg("notice.nameBank.3", { who: { org: s.importer, owns: true }, file: { org: s.bank }, fileId: { code: s.id } }), body: say(collectingBankLine(s)), mail: "update" }
    : SILENT,
  // (the link sent, the instruction given, presented again, the bank's account, the file closed, the documents sent on, the
  // consignee changed: each told by what its command says, the link's e-mail, the presentation, the cancellation, the
  // documents sent, as every document sent on and every cancellation is)
  "bank.link": () => SILENT, "collection.instruct": () => SILENT, "set.again": () => SILENT, "bank.account": () => SILENT,
  "file.close": () => SILENT, "documents.sendOn": () => SILENT, "consignee.change": () => SILENT,
  // (the eBL through the banks: its new holder, and the parties that read title move: the seller's to a bank, the seller's
  // bank's to the importer's, the importer's bank's to the importer; DCSA eBL 3.0, UCP 600 Art. 14, URC 522 Art. 6)
  "ebl.pass": (s, st, to) => eblThroughBanks(s, st, to, s.exporter, [s.bank, s.sellerBank]),
  "ebl.forward": (s, st, to) => eblThroughBanks(s, st, to, s.sellerBank, [s.bank]),
  "ebl.release": (s, st, to) => eblThroughBanks(s, st, to, s.bank, [s.importer]),
  // (the originals sent back for the corrected bill, and the bill amended: each act ends as it is done, off the file's
  // acts, so their commands tell them, actions.ts returnOriginals, the bill's own notices; the eBL's amendment asked is a
  // correction asked, as every correction is; the switch to paper, the line's answer to the holder, actions.ts
  // answerSurrender, which no walk reaches yet)
  "originals.return": () => SILENT, "bl.amend": () => SILENT, "ebl.amendAsk": () => SILENT, "ebl.toPaper": () => SILENT, "ebl.issuePaper": () => SILENT,
  "cancel.send": (s, st, to, by) => cancelNews(st, s, to, by, "send"),
  "cancel.answer": (s, st, to, by) => cancelNews(st, s, to, by, "answer"),
  "cancel.record": (s, st, to, by) => cancelNews(st, s, to, by, "record"),
  // (the beneficiary's answer to an amendment: the bank that issued it, the applicant and the bank that advised it to the
  // beneficiary; UCP 600 Art. 9(d), 10(c))
  "amendment.answer": (s, st, to, by) => {
    let d: Doc | undefined;
    for (const id of s.docs) { const x = st.docs?.[id], k = amendmentState(x); if ((k === "accepted" || k === "rejected") && (!d || (amendmentOf(x)!.at ?? "") >= (amendmentOf(d)!.at ?? ""))) d = x; }
    if (!d || ![d.submittedBy, s.importer, s.sellerBank].includes(to) || !st.orgs?.[to]) return null;
    const said = fragment(msg("word.amendmentAnswered", { a: { key: amendmentAnswer(d) === "presented" ? "presented" : amendmentState(d) === "accepted" ? "yes" : "no" } }));
    return { title: msg("notice.answerAmendment.1", { org: { org: by }, said: { text: said }, no: { code: `${amendmentOf(d)!.no}` }, file: { code: s.id } }),
      body: msg("notice.answerAmendment.2", { credit: { docType: "LC", short: true }, number: { code: `${d.number}` } }), mail: "update" };
  },
  // (the collecting bank takes on the collection: the importer and the seller, who gives its instruction next if it hasn't)
  "collection.take": (s, st, to) => {
    const c = collectingOf(s), bank = s.bank;
    if (!c || !bank || collectingAnswer(s) !== "accepted" || (to !== s.importer && to !== s.exporter) || !st.orgs?.[to]) return null;
    const r = c.ref ?? "", goods = holdingBank(s) === bank && !holdReleased(s), named = { ...shortOf(st, bank), org: bank };
    return { title: msg("notice.answerCollection.1", { bank: { text: named }, file: { code: s.id } }), mail: "bank_decision",
      body: msg("notice.answerCollection.2", { r: { key: r ? "yes" : "no" }, ref: { code: r }, you: { key: to === s.exporter ? "yes" : "no" }, owed: { key: s.collectionTerms ? "no" : "yes" }, seller: { org: s.exporter }, sellers: { org: s.exporter, owns: true }, goods: { key: goods ? "yes" : "no" } }) };
  },
  "set.originals": (s, st, to, by) => originalsNews(st, s, to, by, "sent"),
  "short.send": (s, st, to, by) => originalsNews(st, s, to, by, "shortSent"),
  "set.receive": (s, st, to, by) => originalsNews(st, s, to, by, "in"),
  "short.receive": (s, st, to, by) => originalsNews(st, s, to, by, "shortIn"),
  // (the payment is between the buyer and its seller: the forwarder hears only that its booking opens, NOTICE)
  "advance.confirm": (s, st, to) => to === s.importer || (!!st.orgs && to === importerSide({ orgs: st.orgs, mandates: (st as Partial<Pick<State, "mandates">>).mandates ?? [] }, s)) ? msg("notice.confirmPayment.1", { seller: { text: st.orgs?.[s.exporter]?.short ?? { en: s.exporter, ru: s.exporter } }, file: { code: s.id } }) : to === s.forwarder ? null : undefined,
  // (the original bill handed in for the guarantee, as the importer records it: the agent told what it took and gave back;
  // the importer, as the agent records it, by the command's own words)
  "guarantee.handIn": (s, st, to, by) => { if (to !== s.agent || by !== s.importer) return null;
    const imp = { ...shortOf(st, s.importer), org: s.importer }, bank = guaranteeBank(s) ? { ...shortOf(st, guaranteeBank(s)!), org: guaranteeBank(s)! } : fragment(msg("lead.planOf.89", { owns: { text: imp, owns: true } }));
    return { title: msg("notice.returnGuarantee.1", { bill: { docType: "BL" }, imp: { text: imp }, file: { code: s.id } }), body: msg("notice.returnGuarantee.2", { bank: { text: bank, owns: true }, ref: { code: `${guaranteeOf(s)?.ref ?? ""}` } }) }; },
  // (customs' desk hears who files it; the importer, the agencies' decisions with it)
  "declaration.approve": (s, st, to, by) => to === CUSTOMS ? { title: msg("notice.approveDeclaration.1", { file: { code: s.id } }), body: msg("notice.approveDeclaration.2", { broker: { text: shortOf(st, by) } }) } : approvedNews(st, s, by),
  // (its temporary number: to the importer with the duty and the agencies' decisions)
  "declaration.file": (s, st, to, by) => { const no = declarationOf(s).tempNo ?? "";
    return to === CUSTOMS ? { title: msg("notice.recordFiled.2", { file: { code: s.id } }), body: msg("notice.recordFiled.3", { no: { code: no } }) }
      : { title: msg("notice.recordFiled.1", { broker: { text: shortOf(st, by) }, file: { code: s.id } }), body: lines([renderBi(msg("notice.recordFiled.3", { no: { code: no } })), lapseWords(s) ?? { en: "", ru: "" }, dutyOnFiling(st as State, s), agencyDecides(st as never, s)]), mail: "filed" }; },
  // (the brokerage took the shipment, to the importer: one it was taken from hears so on its own, toldTaken; the brokerage
  // named, to the importer)
  "broker.accept": (s, _st, to, by) => to === s.importer ? { title: msg("notice.acceptShipment.1", { org: { org: by, role: true }, file: { code: s.id } }), body: msg("notice.acceptShipment.2"), mail: "appointment_answered" } : null,
  "broker.name": (s, st, to) => to === s.importer ? brokerNamedNews(st, s) : undefined,
  // (the draft approved, to its issuer: ready to issue, or what it waits for)
  "bl.check": (s, st, to, _by, now) => to === draftBill(s)?.issuer ? { title: msg("notice.answerBl.approved", { file: { code: s.id } }), body: draftAnswer(st, s, now), mail: "bill_of_lading" } : null,
  // (the eBL issued, to the importer and its shipper: its number and who holds it, under the title that names it)
  "bl.issue": (s, st, to) => { const d = eblDocsOf(st, s)[0], holder = eblActiveHolder(st, s);
    if (!d || !holder || (to !== s.importer && to !== billShipper(s))) return null;
    return { title: msg("notice.toldTaken.1", { what: { text: renderBi(msg("wentAhead.issued", { type: { docType: "EBL", short: true } }), { st: st as never, s }) }, file: { code: s.id } }),
      body: to === holder ? msg("notice.eblIssued.heldYou", { number: { code: d.number } }) : msg("notice.eblIssued.held", { number: { code: d.number }, holder: { org: holder } }), mail: "bill_of_lading" }; },
  // (the eBL handed to the importer: the new holder by e-mail, who has to act; the others see where title is, on the
  // file, no e-mail, nor those on a link)
  "ebl.give": (s, st, to, by) => { const d = eblHeldDoc(st, s, s.importer);
    if (!d) return undefined;
    if (to === s.importer) return { title: msg("notice.eblHeld.1", { file: { code: s.id } }), body: msg("notice.transferEbl.1", { number: { code: d.number }, from: { text: shortOf2(st, by) } }), mail: "ebl" };
    if (byLink(st as never, to) || !partiesOf(s).includes(to)) return null;
    return { title: msg("notice.transferEbl.2", { moved: { text: eblMovedLast(d) }, file: { code: s.id } }), body: msg("notice.transferEbl.3", { toName: { text: shortOf2(st, s.importer) } }), mail: null }; },
  // (the eBL surrendered, and the surrender accepted: to the file's parties, the line not among them; no e-mail, nor to
  // those on a link)
  "ebl.surrender": (s, st, to) => { const x = surrendered(st, s);
    return !x || byLink(st as never, to) || !partiesOf(s).includes(to) ? null : { title: msg("notice.askBack.surrendered", { file: { code: s.id } }), body: msg("notice.askBack.1", { them: { text: shortOf2(st, x.to) } }), mail: null }; },
  "ebl.accept": (s, st, to, by) => byLink(st as never, to) || !partiesOf(s).includes(to) ? null : { title: msg("notice.answerSurrender.3", { file: { code: s.id } }), body: msg("notice.answerSurrender.4", { order: { docType: "DO" }, by: { text: shortOf2(st, by) } }), mail: null },
  // (the carriage booked and the line named: what follows is told by the bill's own notices, actions.ts askLine)
  "carriage.book": () => null,
  "line.name": () => null,
  // (the originals sent: who, what, how)
  "originals.send": (s, st) => originalsSentNews(st, s),
  // (the bills in: the broker given one for the delivery order, or one to go to the agent for the guarantee; the agent
  // that issues the order against one, none while a guarantee stands for it)
  "originals.receive": (s, st, to) => to === s.broker ? { title: msg("notice.receiveBills.1", { file: { code: s.id } }), body: billsInLine(st, s) }
    : to === s.agent ? (guaranteeOf(s) ? null : { title: msg("notice.receiveBills.1", { file: { code: s.id } }), body: msg("notice.receiveBills.2", { endorsed: endorsedKey(st, s), order: { docType: "DO" }, who: { org: s.broker ?? s.importer, role: true }, imp: { org: s.importer } }) })
    : undefined,
  // (who marked it: customs' desk by name, the broker with customs' reference where given)
  "release.record": (s, _st, to, by) => { const ref = releaseOf(s)?.ref;
    return to === CUSTOMS ? { title: msg("notice.recordRelease.2", { file: { code: s.id } }), body: msg("notice.recordRelease.3", { org: { org: by, role: true } }) }
      : { title: msg("notice.recordRelease.1", { org: { org: by, role: true }, file: { code: s.id } }), ...(ref ? { body: msg("act.recordRelease.2", { ref: { code: ref } }) } : {}), mail: "goods_released" }; },
};
/** What Sila tells an act's doer it did for it (acts.ts `receipt`): the seller's documents presented with the last of them. */
const RECEIPT: Record<string, (s: Shipment, st: St) => { title: Msg; body?: Msg } | undefined> = {
  "set.present": (s, st) => { const set = presentedSet(st, s), bank = set?.to;
    if (!set || !bank) return undefined;
    const kindOf = fragment(msg("word.kindOf", { lc: { key: s.payment === "lc" ? "yes" : "no" }, credit: { docType: "LC" } }));
    return { title: titled(st, s, s.payment === "lc" ? msg("title.presentSet.3", { bank: { org: bank } }) : msg("title.presentSet.4", { bank: { org: bank } })),
      body: msg("notice.presentSet.yours", { n: { n: set.docs.length }, kindOf: { text: kindOf },
        how: { key: eblOnFile(st as never, s) ? "ebl" : eucp(st as never, s) ? "eucp" : "other" }, bank: { org: bank } }) }; },
};
/** The line under an act's notice once done, where what follows from it is news: the order accepted, its documents come. */
export const NEWS: Record<string, (s: Shipment) => Msg> = {
  "order.accept": () => msg("plan.order.accepted"),
  "advance.confirm": () => msg("notice.confirmPayment.2"),
};

/**
 * A document in, as the importer hears it (actions.ts submitDocument): submitted, corrected with what changed, or in and
 * sent on as it came (the day's e-mail tells that); and the company that asked for it, that it is in. Those it then goes
 * to hear it from its sending on (actions.ts sendDocs), the importer's act.
 */
function sentForm(s: Shipment, st: St, to: string, by: string, row: ChecklistItem): Form | null {
  const doc = rowDoc(st, row);
  if (!doc) return null;
  const what = row.type === "OTHER" ? row.label : docOn(s, row.type), file = { code: s.id }, ask = isAsk(row);
  if (to === s.importer) {
    // (a client off Sila hears nothing from Sila; its broker, which stands for it, sent the document itself: view.ts importerSide)
    if (st.orgs && importerSide({ orgs: st.orgs, mandates: (st as Partial<Pick<State, "mandates">>).mandates ?? [] }, s) !== s.importer) return null;
    // (another company's ask: the importer hears it only where it asked or sent it itself, engine.ts isAsk)
    if (ask && row.asker !== s.importer && row.owner !== s.importer) return null;
    const name = { text: { ...shortOf(st, by), org: by } }, was = doc.version > 1 && st.docs ? previousVersion({ docs: st.docs }, doc) : undefined;
    // (a corrected version replacing one the importer had: said as a correction, with what it changed; the owner, 7 Nov)
    if (was) { const changed = versionChanges(was, doc, s.mode);
      return { title: msg("notice.submitDocument.fixed", { what: { text: what, noun: true }, file }), body: changed ? msg("notice.submitDocument.12", { by: name, changed: { text: changed } }) : msg("notice.submitDocument.13", { by: name }) }; }
    if (s.autoRelease && !ask) return { title: msg("notice.submitDocument.in", { what: { text: what, noun: true }, file }), body: msg("act.submitDocument.2", { by: name }), mail: null };
    return { title: msg("notice.submitDocument.in", { what: { text: what, noun: true }, file }), body: msg("notice.submitDocument.8", { by: name }), mail: "received" };
  }
  // (a document another company asked for is that company's: it hears it is in; a bank by its own e-mail)
  if (ask && row.asker === to) return { title: msg("notice.submitDocument.6", { by: { org: by, role: true }, what: { text: what, noun: true }, file }), mail: st.orgs?.[to]?.kind === "bank" ? "bank" : "update" };
  return null;
}

/** A notice the act table sends: to whom, what it says, the e-mail it makes, and the documents it asks for (their rows). */
export type ActNotice = { to: string; title: Msg; body?: Msg; act: string; mail?: MailKind; asks?: string[]; href?: string; lines?: Bi[]; named?: true; beside?: true; silent?: true };

/**
 * The notices a change on the file sends, from the acts alone (CMMN's human task and Pega's assignment, routed by the
 * row): an act that opens tells its doer, an act done tells whoever asked for it. Given the file's acts before and after.
 * One notice to a company for one change: what it is to do now, where something is; else what was done.
 */
/** The e-mail an act's opening sends its doer: a document asked of it (or sent back to it), else its row's (acts.ts `mail`). */
function opensMail(s: Shipment, a: ActNow): Pick<ActNotice, "mail" | "asks"> {
  const row = a.row ? s.checklist.find((i) => i.key === a.row) : undefined;
  if (row) return { mail: sentBack(row) ? "correction" : "documents_asked", asks: [row.key] };
  return { mail: a.act.mail ?? "update" };
}

export function actNotices(st: St & Pick<State, "mandates">, s: Shipment, before: Acts, after: Acts, by?: string, now?: number, only?: (actId: string) => boolean): ActNotice[] {
  // (an act that opens is said to its doer as its own page says it, where that is the act itself: title and line)
  const opened = (a: ActNow): (Pick<ActNotice, "title" | "body" | "href" | "lines"> & { mail?: MailKind }) | undefined => {
    const w = now !== undefined && a.org ? leadWordsOf(st, s, now, a.org, { tone: "do", act: a }) : undefined;
    const parts = w && (w.tone === "do" || w.tone === "fix") ? [...(w.body ? [w.body] : []), ...(w.also ?? [])] : [];
    const form = NOTICE[a.act.id]?.(s, st);
    if (form === null) return undefined;
    if (form && "title" in form) return { title: form.title, ...(form.body ? { body: form.body } : {}), ...(form.mail ? { mail: form.mail } : {}), ...(form.href ? { href: form.href } : {}), ...(form.lines ? { lines: form.lines } : {}) };
    return { title: form ?? actMsg(s, a, "do", st), ...(parts.length ? { body: joined(parts) } : {}) };
  };
  const key = (a: ActNow) => `${a.act.id}|${a.row ?? ""}`;
  const was = new Map(before.map((a) => [key(a), a]));
  const side = importerSide(st, s);
  // (the clock alone tells no one: each company reads its own step, and its morning e-mail what falls due that day)
  const fresh = [...(after.events ?? [])].filter((e) => !before.events?.has(e));
  if (before.events && fresh.length && fresh.every((e) => !!TIMES[e])) return [];
  const todo: ActNotice[] = [], told: ActNotice[] = [];
  // (the companies that just acted: each sees its own next act on its screen, never a notice of it)
  const acted = new Set([by, ...after.filter((a) => a.state === "done" && was.get(key(a))?.state !== "done").map((a) => was.get(key(a))?.org)].filter(Boolean));
  // (the documents newly asked of a company: one request for them all, even of a company that just sent one, as the seller
  // whose proforma is in is asked for its shipping documents; a company that answered reads its next step on its screen)
  const asked = new Map<string, ActNow[]>();
  const rowOf = (a: ActNow) => (a.row ? s.checklist.find((i) => i.key === a.row) : undefined);
  const sent = new Set(after.filter((a) => (!!a.row || !!a.act.doc) && a.state === "done" && was.get(key(a))?.state !== "done").map((a) => was.get(key(a))?.org).filter(Boolean));
  for (const a of after) {
    const w = was.get(key(a));
    // (an act done again once the document sent back for correction came in corrected is no news to the others: it was
    // done before; its sender's command tells whoever sent it back, release run of 30 November)
    if (a.state === "done" && w && w.state !== "done" && !w.fix) {
      // (who asked for it, and every company whose own act was waiting on it: told once each)
      // (on what this change made happen: the agent whose delivery order waits on the bills in the importer's hands isn't
      // told they were sent)
      const made = (e: string) => !after.events || e.split("|").some((x) => after.events!.has(x) && !before.events?.has(x));
      const waiting = before.filter((y) => y.state === "waiting" && !!y.org && y.on.some((e) => made(e) && producers(s, before, e).some((p) => key(p) === key(w)))).map((y) => y.org!);
      // (an act Sila doesn't see done, or a step inside others' dealings: only those waiting on it)
      const quiet = (!!a.act.outside && !a.act.recorded) || !!a.act.inner;
      // (and the importer, whose file it is, of every act it asked for or not; a document only to those who see it)
      // (the importer's part goes to whoever stands for it: its broker on a client's file it runs off Sila, view.ts importerSide)
      const asker = a.act.asks && !quiet ? (a.act.asks === "importer" ? side : orgIn(s, a.act.asks)) : undefined;
      const row = rowOf(a), doc = row ? rowDocId(row) : undefined;
      // (those who follow it, and for a document every party on the file that sees it)
      const tells = quiet ? [] : (a.act.tells ?? []).map((r) => (r === "customs" ? (atCustoms(s) ? CUSTOMS : undefined) : r === "importer" ? side : orgIn(s, r))).filter((x): x is string => !!x);
      const seers = doc && !quiet ? namedParties(s).filter((o) => seesDoc(st, s, o, doc)) : [];
      for (const to of new Set([...(asker ? [asker] : []), ...waiting, ...(a.act.optional || quiet ? [] : [side]), ...tells, ...seers]))
        if (to !== w.org && to !== by && (!doc || seesDoc(st, s, to, doc))) {
          // (customs' desk is where a post's files are: no e-mail)
          const f = row ? sentForm(s, st, to, w.org ?? by ?? s.importer, row) : DONE[a.act.id]?.(s, st, to, w.org ?? by ?? s.importer, now), mail = to === CUSTOMS ? undefined : "update" as const;
          if (f === null) continue;
          if (isSilent(f)) { told.push({ to, title: msg("plan.next", { act: { msg: actMsg(s, w, "done", st) } }), act: key(a), silent: true }); continue; }
          told.push(f && "title" in f ? { to, title: f.title, ...(f.body ? { body: f.body } : {}), act: key(a), mail: f.mail === null ? undefined : f.mail ?? mail, ...(f.href ? { href: f.href } : {}), ...(f.lines ? { lines: f.lines } : {}) }
            : { to, title: f ?? actMsg(s, w, "done", st), ...(NEWS[a.act.id] ? { body: NEWS[a.act.id](s) } : {}), act: key(a), mail }); }
      // (taken by Sila with the document its doer sent: its doer is told, in its own words)
      // (or with another company's document that completed it, as Sila presents the seller's set on the bill its line sent)
      if (a.act.receipt && !!w.org && (sent.has(w.org) || w.org !== by)) { const r = RECEIPT[a.act.id]?.(s, st);
        todo.push({ ...(r ? { title: r.title, ...(r.body ? { body: r.body } : {}) } : { title: actMsg(s, w, "yours", st) }), to: w.org, act: key(a), mail: "update", beside: true }); }
    }
    const row = rowOf(a);
    // (a document newly asked of a company other than the importer: its request)
    // (or open still, and passed to another company: the forwarder the supplier named, the company it handed its documents to)
    if (row && a.state === "open" && (w?.state !== "open" || w.org !== a.org) && !!a.org && a.org !== s.importer && !a.offline && (!acted.has(a.org) || sent.has(a.org))) asked.set(a.org, [...(asked.get(a.org) ?? []), a]);
    else if (row && a.state === "open" && acted.has(a.org)) continue;
    // (open now, or open to another company than before: a new supplier named in place of one that declined)
    // (an act done outside Sila, the carriage booked with the carrier, is told on opening to a doer that is on Sila where it
    // has its notice: the importer's forwarder told to book)
    // (a document's row is told by its request and once in, never on opening or on changing hands: its asker's request and
    // who sends it are the commands' own, "asks" and "named")
    else if (!row && a.state === "open" && (w?.state !== "open" || w.org !== a.org) && (!a.offline || (!!a.act.outside && !!NOTICE[a.act.id] && !!st.orgs?.[a.org!])) && !!a.org && !a.act.optional && !a.act.quietOpen && !acted.has(a.org) && a.act.openByCommand) todo.push({ to: a.org, title: actMsg(s, a, "do", st), act: key(a), silent: true });
    else if (!row && a.state === "open" && (w?.state !== "open" || w.org !== a.org) && (!a.offline || (!!a.act.outside && !!NOTICE[a.act.id] && !!st.orgs?.[a.org!])) && !!a.org && !a.act.optional && !a.act.quietOpen && !acted.has(a.org)) { const o = opened(a); if (o) todo.push({ to: a.org, title: o.title, ...(o.body ? { body: o.body } : {}), act: key(a), ...opensMail(s, a), ...(o.mail ? { mail: o.mail } : {}), ...(o.href ? { href: o.href } : {}), ...(o.lines ? { lines: o.lines } : {}) }); }
    // (named to it while it still waits: the company newly named to the act hears what is coming, as the line or agent
    // named for the file is told what it will issue)
    else if (!row && a.state === "waiting" && !!w && w.org !== a.org && !!a.org && !a.offline && !a.act.optional && !a.act.quietOpen && !NOTICE[a.act.id] && !acted.has(a.org)) todo.push({ to: a.org, title: actMsg(s, a, "do", st), act: key(a), mail: "update", ...(a.act.openByCommand ? { silent: true as const } : {}) });
    // (a document given to another company to send or issue: the importer and its broker hear who does, and the seller
    // too for the transport document, its goods going to that carrier)
    // (a row's: the bill issued in Sila has its issuer named by its own notice, actions.ts askLine)
    const named = row;
    if (named && a.state !== "done" && !!w && !!a.org && w.org !== a.org)
      for (const to of [side, s.broker, ...(TRANSPORT_ITEMS.includes(named.type) ? [s.exporter] : [])])
        if (to && to !== a.org && !acted.has(to)) told.push({ to, title: msg("title.askLine.2", { billOn: { text: named.label }, id: { org: a.org } }), act: key(a), mail: "update", named: true });
  }
  // (a document sent back by hand for correction: its sender hears what to correct, by the correction e-mail, and the
  // importer that it went back where it neither sent it back nor sent it; its act opens again as a correction, never a new
  // request: actions.ts returnItem)
  for (const e of fresh) {
    const m = /^back:(.+)@/.exec(e), row = m ? s.checklist.find((i) => i.key === m[1]) : undefined;
    const said = rowReason(row);
    if (!row || !said) continue;
    const sender = after.find((a) => a.row === row.key)?.org ?? row.owner, what = docOn(s, row.type, "short"), why = msg("lead.planOf.191", { part2: { text: said } }), act = `send.${row.key}`;
    if (sender !== by) todo.push({ to: sender, title: msg("notice.submitDocument.7", { what: { text: what }, file: { code: s.id } }), body: why, act, mail: "correction" });
    if (by !== s.importer && sender !== s.importer) todo.push({ to: s.importer, title: msg("notice.returnItem.3", { part2: { text: what }, owner: { org: sender }, file: { code: s.id } }), body: why, act });
  }
  for (const [to, rows] of asked) {
    // (who asks: the company whose open request names them, else the importer, whose file it is)
    const keys = rows.map((a) => a.row!), from = st.requests.find((r) => r.shipment === s.id && r.to === to && keys.some((k) => r.keys.includes(k)))?.from ?? s.importer;
    const proforma = acted.has(to) && after.some((a) => rowOf(a)?.type === "PROFORMA" && a.state === "done" && was.get(key(a))?.state !== "done" && was.get(key(a))?.org === to);
    const one = rows.length === 1 ? rowOf(rows[0]) : undefined;
    todo.push({ to, act: rows.map(key).join(","), mail: "documents_asked", asks: keys, title: proforma ? msg("notice.askAfterProforma.1", { imp: { org: s.importer }, file: { code: s.id } })
      : one ? msg("notice.askFreight.1", { importer: { org: from }, label: { text: one.label, noun: true } })
      : msg("notice.nameForwarder.1", { org: { org: from, role: true }, count: counted("document", rows.length, "obj") }) });
  }
  // (the forwarder asked for its transport document as its booking opens: the request is its notice)
  for (let i = todo.length - 1; i >= 0; i--) if (todo[i].act.startsWith("carriage.book|") && asked.has(todo[i].to)) todo.splice(i, 1);
  // (one notice to a company: what it does now, where it has something to do)
  const out: ActNotice[] = [], seen = new Set<string>();
  // (`only`: the acts asked about, once one is kept per company, what it is to do first: a company asked for its documents
  // hears that, not what it waited on; those told from their rows, actions.ts tellActs)
  // (a request for documents, and who sends one in another's place, as their own kinds: "asks", "named")
  // (what Sila did for a company, its receipt, goes beside that one notice: the seller whose eBL was issued hears that too)
  for (const n of [...todo, ...told]) if (n.beside || !seen.has(n.to)) { if (!n.beside) seen.add(n.to);
    if (n.silent) continue;
    if (!only || (n.asks ? only("asks") : n.named ? only("named") : n.act.split(",").every((k) => only(k.split("|")[0])))) out.push(n); }
  return out;
}
