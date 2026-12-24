import { msg, inLang } from "./msg";
import { collectionDue, instructionWhat, maturityOf, unpaidInstruction, unpaidInstructionKind } from "./bank";
import { fmtDate, fmtWhen, homeDay } from "../format";
import { customsAt } from "./catalog";
import { tenorOff } from "./bank-words";
import { isAsk, askedOnly, askersOf, cmpDate, collectingOf, fileParties, isDone, isOpen, orderOf } from "./engine";
import { addsFor, flags, refusals, sendsFor, submitBlockers } from "./procedure";
import type { Blocker } from "./refuse";
import { bankSpace, CUSTOMS } from "./view";
import { canConfirmPriceChange, messageable, onImporterSide, partDone, type Actor } from "./policy";
import { type Bi, type Lang, lowerFirst, lowerFirstRu, noStop, tidy, listIn, ruOf } from "../i18n";
import { type BankSet, type ChecklistItem, type Org, type Shipment, type State, type Me } from "./types";
import { guaranteeBank, guaranteeGivenBack, guaranteeLine, guaranteeOf, guaranteeOut, isEbl } from "./bills";
import type { Term } from "./terms";
import { underLead } from "./file-page";
import { pageNames, pageSeen, pageThings } from "./page";
import { leftToSay } from "./workflow/text-props";
import { amendmentAsked, askedByBank, brokerAskOpen, brokerRequest, askingBank, docIn, refusingBank, rowAskedAt, rowAskedBy, rowDoc, rowDocId, rowReason, sentBack, sentBackAt, toSend } from "./rows";
import { brokerAskedOn, brokerAwaited, isCancelled, openedShipped, orderChange } from "./stage";
import { actsOf, lastAct as lastActOf, advanceReceivedOf, advanceSentOf, financingAnswer, financingOf, maturityAnswer, presentedOn, replacementOf } from "./money";
import { flagsFor } from "./open";
import { flagLine } from "./flag-words";
import { actPlan } from "./workflow/act-plan";
import { leadAct } from "./workflow/acts";

// Every party's next step on a file, worked out from the file alone: the screens show it, the e-mails and lists can use
// it, and the server tests it for every party at every stage.

/** A company the viewer can write to about a file: on Sila, or on a link it was sent for the file. */
export const reachable = (st: State, o: Org, s?: Shipment) => o.member || st.requests.some((r) => r.to === o.id && (!s || r.shipment === s.id));

/** The other parties on a file this organisation can message about it. */
export function fileContacts(st: State, s: Shipment, mine: string): Org[] {
  // a bank talks with the importer that shared the file with it, and the importer with the banks it shares it with
  const banks = st.requests.filter((r) => r.shipment === s.id && st.orgs[r.to]?.kind === "bank" && bankSpace(st, s, r.to)).map((r) => r.to);
  // the broker the file waits for (asked to take it, not yet answered) talks with its importer about it, no one else
  const asked = brokerAwaited(s) && brokerAwaited(s) !== s.broker ? brokerAwaited(s) : undefined;
  // a company on the file only by a document asked of it writes to whoever asked it, and whoever asked it to it
  const askedOf = s.checklist.filter((i) => rowAskedBy(i, mine) && askedOnly(s, i.owner)).map((i) => i.owner);
  const who = askedOnly(s, mine) ? askersOf(s, mine)
    : st.orgs[mine]?.kind === "bank" || (asked && mine === asked) ? [s.importer]
    : [s.importer, s.broker, ...(asked && mine === s.importer ? [asked] : []), s.exporter, s.forwarder, s.agent, ...(mine === s.importer ? banks : []), ...askedOf];
  // (only those Sila takes a message to: policy.ts messageable, as sendMessage holds it)
  return who.filter((x): x is string => !!x && x !== mine).map((x) => st.orgs[x])
    .filter((o): o is Org => !!o && reachable(st, o, s) && messageable(st, mine, o.id, s)).filter((o, i, a) => a.indexOf(o) === i);
}

/** A party by name: customs by its post. */
export const partyLabel = (st: Pick<State, "orgs">, s: Shipment, org: string): Bi =>
  org === CUSTOMS ? customsAt(s.post) : st.orgs[org]?.short ?? { en: org };

/** The parties a document goes to, each by its role on the file where it has one: "Customs (the Big Port of Saint Petersburg) and your broker
 * Tamozhenny Partner", never "your broker, Tamozhenny Partner", which in a list reads as one more party (run G, 10
 * November). */
export function partiesUsingWords(st: Pick<State, "orgs">, s: Shipment, to: string[]): Bi {
  const one = (o: string, l: "en" | "ru") => (o === s.broker ? (l === "en" ? `your broker ${partyLabel(st, s, o).en}` : `ваш таможенный представитель ${ruOf(partyLabel(st, s, o))}`) : l === "en" ? partyLabel(st, s, o).en : ruOf(partyLabel(st, s, o)));
  return { en: listIn(to.map((o) => one(o, "en")), "en"), ru: listIn(to.map((o) => one(o, "ru")), "ru") };
}


/** Where a set lives for this viewer: in their workspace, or on their request link. */
export function bankSetHref(me: Pick<Me, "ws" | "via">, s: Shipment, set?: string, token?: string) {
  const q = set ? `&set=${set}` : "", t = token ?? me.via;
  return t ? `/request/bank-set/?t=${t}${q}` : `/${me.ws === "broker" ? "broker" : "trade"}/bank-set/?id=${s.id}${q}`;
}

/** Why `actor` can't send this checklist item, its own or one it adds for a party that won't use its link (procedure.ts
 * refusals: the file was cancelled, an eBL issued in Sila only). Nothing when it can. */
export const submitWhy = (st: State, s: Shipment, actor: Actor, it: ChecklistItem): Bi | undefined => submitRefusal(st, s, actor, it)?.reason;
/** The refusal itself, with its code; and whether it only says when the goods arrive (a row under "Later" says that already). */
export const submitRefusal = (st: State, s: Shipment, actor: Actor, it: ChecklistItem): Blocker | undefined =>
  it.owner === actor.org || addsFor(st, s, actor, it) || sendsFor(s, actor, it) ? refusals(submitBlockers(st, s, actor, it)).find((x) => x.code !== "already_in") : undefined;
export const onlyArrivalDate = (x: Blocker | undefined) => x?.code === "do_before_arrival" || x?.code === "before_arrival";

/** A document in that `actor` may still send a corrected version of, of its own accord (procedure.ts: correctsOwn). */
export const correctable = (st: State, s: Shipment, actor: Actor, it: ChecklistItem) =>
  !isOpen(it) && docIn(it) && !refusals(submitBlockers(st, s, actor, it)).length;

/**
 * What is still open before this item (procedure.ts flags): what it is made from isn't in, the declaration isn't filed
 * for an agency's release, the delivery order waits for the charges or the bill. Said beside it; sending it anyway is
 * the sender's call, and the file records what was open.
 */
export const submitOpen = (st: State, s: Shipment, actor: Actor, it: ChecklistItem): Blocker[] =>
  it.owner === actor.org ? flags(submitBlockers(st, s, actor, it)) : [];

export type Action =
  | { kind: "submit"; key: string; label: string }
  | { kind: "remind"; owner: string; keys: string[]; label: string }
  /** what customs or an agency asked for, passed on to whoever issues it */
  | { kind: "passOn"; keys: string[]; label: string }
  /** under a credit, the broker's request on a document presented to the bank: the importer asks the seller for it */
  | { kind: "askSeller"; key: string; label: string }
  | { kind: "message"; org: string; label: string }
  | { kind: "link"; href: string; label: string; external?: boolean }
  | { kind: "sheet"; key: string; label: string }
  | { kind: "surrender"; doc: string; label: string }
  | { kind: "details"; label: string; only?: "forwarder" }
  /** the file's departure and arrival dates, once the carriage is booked */
  | { kind: "dates"; label: string }
  /** choose the documents to send, and see who gets each */
  | { kind: "release"; label: string }
  /** the importer or its broker marks the goods released by customs, once the declaration is filed */
  | { kind: "released"; label: string }
  /** send what is waiting, each document to the parties that use it */
  | { kind: "send"; label: string }
  | { kind: "confirm"; review: string; label: string }
  | { kind: "broker"; label: string }
  /** the party the importer left the customs clearance to names the brokerage */
  | { kind: "nameBroker"; label: string }
  | { kind: "bank"; label: string }
  /** the importer records its bank's release of the documents, where the bank isn't on Sila */
  | { kind: "bankRelease"; label: string }
  | { kind: "collectionTaken"; label: string }
  /** the importer records its bank's shipping guarantee, the goods in before the original bills */
  | { kind: "guarantee"; label: string }
  /** and an original bill handed to the shipping agent afterwards, which gives the guarantee back to the importer */
  | { kind: "guaranteeBack"; label: string }
  /** the importer returns the guarantee to its bank */
  | { kind: "guaranteeToBank"; label: string }
  /** and the bank records it cancelled */
  | { kind: "guaranteeCancel"; label: string }
  /** the importer records the original bills of lading received, outside the banks */
  | { kind: "billsIn"; label: string }
  | { kind: "takeBack"; label: string }
  /** the importer names its supplier, on a file its broker opened */
  | { kind: "supplier"; label: string }
  /** the request link of a party that works from one: copied, or shared from the device */
  | { kind: "share"; request: string; label: string }
  /** paid in advance, said in the step itself, with a confirm: the importer that it has paid, the seller that the money
   * arrived (one place to say it, never a second card that repeats the step) */
  | { kind: "payment"; act: "paid" | "arrived"; label: string }
  /** the seller instructs the bank its goods are consigned to, once its collection ended unpaid (instructBankOnGoods) */
  | { kind: "goodsInstruction"; label: string }
  /** closing the file, the sale off: the file page's close dialog */
  | { kind: "close"; label: string }


/**
 * `help`: a term the step turns on, explained on demand beside its title. `auto`: the importer's choice, under the step,
 * to send the file's documents on automatically, with whom they would go to.
 */
/** `offline`: the step is taken outside Sila (at a counter, in another system), and Sila records what comes of it. */
/** `also`: what else the party waits on that the step doesn't say: what it asked others for on the file, one line each. */
export type Plan = { tone: "do" | "wait" | "fix" | "done"; title: string; body: string; primary?: Action; secondary?: Action; help?: Term; auto?: true; offline?: true; also?: string[];
  /** a hold another body put on the file (its ban): it leads whatever the party waits on, which goes in lines under it */
  hold?: true;
  /** the lines of `also` that are the checks' findings left to this party to settle, not what it waits on (next-step.tsx
   * draws them as such: a check digit to verify read as a wait, by-hand review of 30 November) */
  settle?: string[];
  /** the collecting bank's step it is, on its collection's step list (bank-card.ts collectionStepList): while that step
   * is in hand, the list leads the page with it, and the step isn't said a second time above it (file-page.ts) */
  step?: "agree" | "docs" | "present" | "settle" | "draft" | "remit";
  /** its lines are the block under it on the page, which says them all (file-page.ts underLead): the lead is its title
   * and its button (run L1 on Test, 11 November) */
  below?: true };


export type Words = { L: (b: Bi) => string; lang: Lang; tx: (en: string, ru?: string) => string };

/** The plan for one file, for one person: worked out from the file alone, so lists can show it for every file. */

/**
 * What a party asked another for on the file and still waits on, oldest first: a document asked or sent back for
 * correction, its credit's amendment, its bank's financing decision, the broker it named, a change to the order, its
 * payment confirmed. Each as the step would lead with it, and as one line under another step.
 */
type Ask = { at?: string; title: string; body: string; line: string; with?: string; seen: (text: string) => boolean; doc?: true };
/** a company as the text a decision reads names it: by whose it is, never by its name (a name like "Payment Exchange
 * Trading" or "Finance Bank" holds the words the decisions look for) */
const tokenOf = (id: string) => `⟦${id}⟧`;
/** the text a decision reads: the names of the file's companies (and of every company it holds a document from) put as
 * whose they are, longest first */
function unnamed(st: Pick<State, "orgs">, s: Shipment, text: string): string {
  const ids = new Set([...fileParties(s), ...s.checklist.map((i) => i.owner)]);
  const names = [...ids].flatMap((id) => { const o = st.orgs[id]; return o ? [o.short.en, o.name.en].filter((n) => n && n.length > 1).map((n) => [n, tokenOf(id)] as const) : []; });
  for (const [n, k] of names.sort((a, c) => c[0].length - a[0].length)) text = text.split(n).join(k);
  return text;
}
/** the words a decision reads the plan in: English, whatever the screen's language */
const ENGLISH: Words = { L: (b) => b.en, lang: "en", tx: (en) => en };
/** Whether the reader's step on a file is its own to take (do), a correction (fix), a wait or nothing (done): what its
 * lists say of the file beside it (list-page.ts fileBadge). */
export const stepTone = (s: Shipment, me: Me, now: number): Plan["tone"] => planFor(s, me, now, ENGLISH).tone;
/** What a collection waits on before its bank takes it on, said once for the step and the line under another step alike
 * (URC 522 Art. 1(c): a bank is never bound to handle a collection). */
const collectAgreeWait = (tx: Words["tx"], bank: string) => inLang(tx, msg("lead.collectAgreeWait.1", { bank: { code: `${bank}` } }));
/** The brokerage the importer named, waited on: to register on Sila first, then to accept; the step and the file's lead
 * alike (manual run 3, 15 November: the lead said the appointment was "in its requests" of a brokerage not on Sila yet). */
const brokerWait = (tx: Words["tx"], broker: string, joined: boolean) => joined
  ? inLang(tx, msg("lead.brokerWait.1", { broker: { text: { en: broker } } })) : inLang(tx, msg("lead.brokerWait.2", { broker: { code: `${broker}` } }));
const brokerInvited = (tx: Words["tx"]) => inLang(tx, msg("lead.brokerInvited.1"));

/** The accepted draft as the importer reads it, wherever it does (its lead, the line under another): its amount and the
 * day it falls due, with the day the tenor gives where the bank recorded another (manual run E6, file D: the same line was
 * built twice by hand, and neither said the maturity was off the tenor). */
function draftAccepted(tx: Words["tx"], amount: Bi | undefined, set: BankSet): string {
  const matures = maturityOf(set), off = tenorOff(lastActOf(set, "accepted"));
  return inLang(tx, msg("lead.asksOf.24", { part2: { code: amount ? `: ${tx(amount.en, ruOf(amount))}` : "" }, part3: { text: { en: `${matures ? `, due ${fmtDate(matures, "en")}${off.en}` : ""}`, ru: `${matures ? `, срок оплаты ${fmtDate(matures, "ru")}${ruOf(off)}` : ""}` } } }));
}
/** The verbs a request's line ends with, in Russian ("запрошено · 3 нояб."). */
const ON_RU: Record<string, string> = { asked: "запрошено", returned: "возвращено", sent: "отправлено", "marked paid": "отмечено как оплаченное" };
function asksOf(s: Shipment, me: Me, now: number, { L, lang, tx }: Words): Ask[] {
  const st = me.st, mine = me.org.id;
  if (isCancelled(s)) return [];
  const name = (id?: string) => (id ? L(st.orgs[id]?.short ?? { en: id }) : "");
  const on = (at: string | undefined, en: string) => { const ru = ON_RU[en] ?? en; return !at ? "" : homeDay(at) === homeDay(now) ? inLang(tx, msg("lead.asksOf.1", { part2: { text: { en, ru } } })) : inLang(tx, msg("lead.asksOf.2", { part2: { text: { en, ru } }, fmtWhen: { text: { en: fmtWhen(at, "en", now, false), ru: fmtWhen(at, "ru", now, false) } } })); };
  /** the day, inside a sentence: "today", or "on 3 Nov" */
  const onDay = (at: string) => (homeDay(at) === homeDay(now) ? inLang(tx, msg("lead.asksOf.3")) : inLang(tx, msg("lead.asksOf.4", { fmtWhen: { text: { en: fmtWhen(at, "en", now, false), ru: fmtWhen(at, "ru", now, false) } } })));
  const has = (...words: string[]) => (text: string) => words.every((w) => !w || text.toLowerCase().includes(w.toLowerCase()));
  const out: Ask[] = [];
  const add = (at: string | undefined, title: string, body: string, when: string, withOrg: string | undefined, seen: Ask["seen"], doc = false) =>
    out.push({ at, title, body, line: when ? `${title} · ${when}` : title, with: withOrg, seen, ...(doc ? { doc: true as const } : {}) });
  const importerSide = mine === s.importer || mine === s.broker;
  for (const i of s.checklist) {
    // under a credit, the broker's request to the importer on a document presented to the bank, until it answers
    if (mine === s.broker && mine !== s.importer && brokerAskOpen(i)) {
      const label = L(i.label), the = lang === "en" ? `the ${lowerFirst(label)}` : lowerFirstRu(label), ask = brokerRequest(i)!;
      add(ask.at, inLang(tx, msg("lead.asksOf.broker", { who: { code: `${name(s.importer)}` }, the: { text: { en: the } } })),
        inLang(tx, msg("lead.asksOf.6", { reason: { code: `${L(ask.reason).replace(/[.\s]+$/, "")}` } })),
        on(ask.at, "asked"), s.importer, has(label, tokenOf(s.importer)));
      continue;
    }
    if (i.owner === mine || !isOpen(i)) continue;
    const label = L(i.label), the = lang === "en" ? `the ${lowerFirst(label)}` : lowerFirstRu(label), who = name(i.owner);
    // sent back for correction: on the importer's side, by it, its broker or Sila's checks; a bank's refusal in a
    // presentation, by the bank (the importer's step says the bank refused them). A credit is amended, never corrected,
    // below; an eBL is amended by its issuer in place
    if (sentBack(i) && i.type !== "LC" && !(rowDocId(i) && isEbl(rowDoc(st, i))) && (refusingBank(i) ? refusingBank(i) === mine : importerSide)) {
      const reason = rowReason(i) ? L(rowReason(i)!).replace(/[.\s]+$/, "") : "";
      add(sentBackAt(i), inLang(tx, msg("lead.asksOf.5", { who: { code: `${who}` }, the: { text: { en: the } } })),
        `${reason ? inLang(tx, msg("lead.asksOf.6", { reason: { code: `${reason}` } })) : ""} ${inLang(tx, msg("lead.asksOf.7"))}`,
        on(sentBackAt(i), "returned"), i.owner, has(label, tokenOf(i.owner)), true);
      continue;
    }
    // asked by this party, beyond what the rules ask
    if (toSend(i) && (i.asker === mine || (askedByBank(i) && askingBank(i) === mine)))
      add(rowAskedAt(i), inLang(tx, msg("lead.asksOf.8", { who: { code: `${who}` }, the: { text: { en: the } } })),
        inLang(tx, msg("lead.asksOf.9", { when: { key: !rowAskedAt(i) ? "none" : homeDay(rowAskedAt(i)!) === homeDay(now) ? "today" : "other" }, day: { date: rowAskedAt(i) } })),
        on(rowAskedAt(i), "asked"), i.owner, has(label, tokenOf(i.owner)), true);
  }
  // the order, until the supplier answers it: the file moves on once it accepts
  // (the importer's own: its broker's step doesn't wait on it)
  if (mine === s.importer && !orderOf(s) && !openedShipped(s) && st.orgs[s.exporter] && !s.checklist.some((i) => i.owner === s.exporter && docIn(i))) {
    const order = inLang(tx, msg("lead.asksOf.10"));
    add(s.createdAt, inLang(tx, msg("lead.asksOf.11", { name: { code: `${name(s.exporter)}` }, order: { code: `${order}` } })),
      inLang(tx, msg("lead.asksOf.12", { onDay: { code: `${onDay(s.createdAt)}` } })),
      on(s.createdAt, "sent"), s.exporter, (t) => t.includes(tokenOf(s.exporter)) && /order/i.test(t));
  }
  if (mine === s.importer) {
    // the amendment to its credit it asked its bank for
    const lc = s.checklist.find((i) => i.type === "LC" && !!amendmentAsked(i));
    const amend = amendmentAsked(lc);
    if (lc && amend) {
      const bank = name(lc.owner), reason = { en: amend.reason.en.replace(/[.\s]+$/, ""), ru: ruOf(amend.reason).replace(/[.\s]+$/, "") };
      add(amend.at, inLang(tx, msg("lead.asksOf.13", { credit: { docType: "LC" }, bank: { code: `${bank}` } }), { s }),
        `${inLang(tx, msg("lead.asksOf.14", { reason: { text: reason } }))} ${inLang(tx, msg("lead.asksOf.15", { name: { org: s.exporter } }), { s, st, viewer: me.org.id })}`,
        on(amend.at, "asked"), lc.owner, (t) => /amend|изменени/i.test(t));
    }
    // the letter of credit it asked its bank for, not issued yet
    const credit = s.payment === "lc" ? s.checklist.find((i) => i.type === "LC" && i.owner !== mine && toSend(i)) : undefined;
    if (credit && s.bank && credit.owner === s.bank) {
      const bank = name(s.bank), asked = (st.requests ?? []).filter((r) => r.shipment === s.id && r.to === s.bank && r.keys.includes(credit.key)).map((r) => r.at).sort()[0];
      add(asked, inLang(tx, msg("lead.asksOf.16", { credit: { docType: "LC" }, bank: { code: `${bank}` } }), { s }),
        inLang(tx, msg("lead.asksOf.17", { part2: { code: `${asked ? ` ${onDay(asked)}` : ""}` }, name: { code: `${name(s.exporter)}` } })),
        on(asked, "asked"), s.bank, (t) => /letter of credit|аккредитив/i.test(t));
    }
    // its bank's decision on the financing asked with the file
    const f = financingOf(s);
    if (f && !financingAnswer(s) && s.bank) {
      const bank = name(s.bank), kind = inLang(tx, msg("lead.asksOf.19"));
      add(undefined, inLang(tx, msg("lead.asksOf.20", { bank: { code: `${bank}` }, kind: { code: `${kind}` } })),
        inLang(tx, msg("lead.asksOf.21")),
        "", s.bank, (t) => /financ|drawdown|финансир|транш/i.test(t));
    }
    // its bank's answer to the collection: it handles it, or declines it (a bank is never bound to, URC 522 Art. 1(c))
    if (s.payment === "cad" && s.bank && !collectingOf(s)) {
      const bank = name(s.bank);
      add(undefined, collectAgreeWait(tx, bank),
        inLang(tx, msg("lead.asksOf.22")),
        "", s.bank, (t) => /handle the collection|инкассо/i.test(t));
    }
    // the brokerage it named for the file, not on Sila yet or yet to answer
    const b = brokerAwaited(s) && !s.broker ? brokerAwaited(s) : "";
    if (b) {
      const joined = !!st.orgs[b]?.member;
      add(brokerAskedOn(s), brokerWait(tx, name(b), joined),
        joined ? inLang(tx, msg("lead.asksOf.23")) : brokerInvited(tx),
        on(brokerAskedOn(s), "asked"), b, has(name(b)));
    }
    // the draft it accepted under a collection against acceptance, until it falls due and is paid: what it still owes,
    // under whatever leads (run C by hand on Test, 10 November: once customs released the goods, "Released by customs"
    // led alone, and the draft due on 9 January was nowhere on the importer's file)
    const daSet = s.payment === "cad" && s.collection === "da" && s.bank ? (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === s.bank && !replacementOf(x)).sort((a, c) => (presentedOn(c) ?? "").localeCompare(presentedOn(a) ?? ""))[0] : undefined;
    const accepted = actsOf(daSet)?.[actsOf(daSet)!.length - 1]?.kind === "accepted" && !maturityAnswer(daSet) ? daSet : undefined;
    if (accepted) {
      const bank = name(s.bank);
      add(undefined, draftAccepted(tx, collectionDue(st, accepted), accepted),
        inLang(tx, msg("lead.asksOf.25", { bank: { code: `${bank}` } })),
        "", s.bank, (t) => /draft|тратт/i.test(t));
    }
    // the collection not paid (or the draft not accepted, or unpaid at maturity): the bank holds the documents, or the
    // accepted draft, for the seller and acts on its instruction or on the collection instruction (URC 522 Art. 26(c)),
    // said until it does. The importer's file said nothing of it, its lead the next document to send on: the owner, 15
    // November
    const cadSet = s.payment === "cad" && s.bank && mine === s.importer ? (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === s.bank && !replacementOf(x)).sort((a, c) => (presentedOn(c) ?? "").localeCompare(presentedOn(a) ?? ""))[0] : undefined;
    const stopped = actsOf(cadSet)?.[actsOf(cadSet)!.length - 1];
    if (cadSet && stopped && (stopped.kind === "unpaid" || stopped.kind === "dishonoured")) {
      const ins = unpaidInstruction(cadSet), k = unpaidInstructionKind(cadSet) ?? s.collectionTerms?.onUnpaid, bank = name(s.bank), seller = name(s.exporter), draft = stopped.kind === "dishonoured";
      const what = ins ? instructionWhat(st, s, cadSet, ins) : k === "protest" || k === "return" || k === "hold" ? instructionWhat(st, s, cadSet, { kind: k, at: "", by: "" }) : undefined;
      add(stopped.at, inLang(tx, msg("lead.asksOf.26", { bank: { code: `${bank}` }, part2: { text: { en: draft ? "accepted draft" : "documents", ru: draft ? "акцептованную тратту" : "документы" } }, seller: { code: `${seller}` } })),
        // (the seller is named in the line above: the line under it names nobody again)
        what ? (ins ? inLang(tx, msg("lead.asksOf.27", { what: { text: what } })) : inLang(tx, msg("lead.asksOf.28", { what: { text: what } })))
          : inLang(tx, msg("lead.asksOf.29")),
        "", s.bank, (t) => /holds the (documents|accepted draft)|хранит/i.test(t));
    }
    // its payment, marked sent or its bank's transfer confirmation sent, until the seller confirms it arrived (a file
    // still waiting on its broker says this too: before shipment, the money is what the supplier waits on)
    const sent = advanceSentOf(s), transfer = s.checklist.find((i) => i.type === "SETTLE" && i.rule === "P-SETTLE" && docIn(i)), mt = transfer ? rowDoc(st, transfer) : undefined;
    // (the title names the supplier: the body doesn't again, D499)
    const paidWait = inLang(tx, msg("lead.asksOf.30", { name: { code: `${name(s.exporter)}` } })), seenPaid = (t: string) => /payment|paid|money|оплат|платеж|деньг/i.test(t);
    // (a transfer that differs from the proforma, in another account or currency, said here as the seller reads it: the
    // importer's money may have gone where a forged e-mail sent it, B4 by hand on Test, 8 Nov)
    const off = s.checks.find((c) => c.key === "transfer" && c.state !== "pass"), differs = off ? `${L(off.detail).replace(/[.\s]+$/, "")}. ` : "";
    if (sent && !advanceReceivedOf(s)) add(sent.at, paidWait,
        inLang(tx, msg("lead.asksOf.31", { on: { date: sent.on } })),
        on(sent.at, "marked paid"), s.exporter, seenPaid);
    else if (mt && s.payment === "advance" && !advanceReceivedOf(s)) add(mt.at, paidWait,
        `${differs}${inLang(tx, msg("lead.asksOf.32", { part2: { code: `${mt.number ? ` ${mt.number}` : ""}` }, client: { key: mine === s.importer ? "no" : "yes" } }))}`,
        on(mt.at, "sent"), s.exporter, seenPaid);
  }
  // a change to the order, made after the supplier accepted it, until the supplier answers it
  const ch = orderChange(s);
  if (ch && importerSide)
    add(ch.at, inLang(tx, msg("lead.asksOf.33", { name: { code: `${name(s.exporter)}` } })),
      inLang(tx, msg("lead.asksOf.34")),
      on(ch.at, "asked"), s.exporter, (t) => /change|изменени/i.test(t));
  return out.sort((x, y) => cmpDate(x.at, y.at));
}

/** The step leading a page in both languages, as the page model reads it (file-page.ts): its title, its lines, the
 * collection step it is, and where its buttons lead. */
export function planBi(s: Shipment, me: Me, now: number) {
  const en = planFor(s, me, now, { L: (x) => x.en, lang: "en", tx: (e) => e });
  const ru = planFor(s, me, now, { L: (x) => ruOf(x), lang: "ru", tx: (e, r) => r ?? e });
  return { title: { en: en.title, ru: ru.title }, body: { en: en.body, ru: ru.body }, step: en.step, links: [en.primary, en.secondary].flatMap((x) => x?.kind === "link" ? [x.href] : []),
    // (the payment is the step's own act: the advance payment card would only repeat it)
    pays: [en.primary, en.secondary].some((x) => x?.kind === "payment"),
    // (the act the step leads with: the one dark button on each tab, the Documents tab's row or its sending too)
    act: primaryAct(en.primary) };
}

/** The act a step leads with, by what it acts on: the screen gives that act, and only that, its dark button. */
export type LeadAct = { kind: Action["kind"]; keys: string[] };
const primaryAct = (a?: Action): LeadAct | undefined => a && { kind: a.kind, keys: "key" in a ? [a.key] : "keys" in a ? a.keys : "review" in a ? [a.review] : [] };

export function planFor(s: Shipment, me: Me, now: number, words: Words): Plan {
  // (as it reads: one space between words and sentences, one full stop at the end of each)
  const read = (x: string) => tidy(x.replace(/ {2,}/g, " ").trim());
  let p = planWith(s, me, now, words);
  // what the party asked others for and still waits on, where the step doesn't say it already: with nothing of its own
  // to do, the oldest leads; with a step of its own, a line each under it (the owner, 3 November: each screen shows
  // exactly where the file stands, so the next step is clear)
  // (decided once, on what the step says in English with the companies' names put aside: neither a company's name nor
  // the language the screen is read in changes which show)
  const en = words.lang === "en" ? p : planWith(s, me, now, ENGLISH), said = unnamed(me.st, s, `${en.title} ${en.body}`);
  const enAsks = asksOf(s, me, now, ENGLISH), asks = asksOf(s, me, now, words).filter((_, i) => !enAsks[i].seen(said));
  // (the engine's lead already ranks what the party waits on, what it asked of others among it: the rest go under it)
  // (on the engine's lead a document it sent back or asked for still leads a wait, as before: what it waits on, dated)
  // (a document it asked for itself leads the same way: the others it waits on go under it)
  const ownWait = p.tone === "wait" && (() => { const l = leadAct(me.st, s, now, me.org.id); if (l.tone !== "wait") return false;
    const r = l.act.row ? s.checklist.find((i) => i.key === l.act.row) : undefined;
    return l.act.act.askedBy?.(me.st, s) === me.org.id || (!!r && isAsk(r) && r.asker === me.org.id); })();
  if (asks.length && (p.tone === "do" || p.tone === "fix" || p.hold || (p.tone === "wait" && (!asks[0].doc || ownWait)))) p = { ...p, also: [...(p.also ?? []), ...asks.map((x) => read(x.line))] };
  else if (asks.length) {
    const [first, ...rest] = asks;
    const write = first.with && first.with !== me.org.id && me.st.orgs[first.with] && reachable(me.st, me.st.orgs[first.with], s)
      ? { kind: "message" as const, org: first.with, label: inLang(words.tx, msg("lead.planOf.3", { name: { code: `${words.L(me.st.orgs[first.with].short)}` } })) } : undefined;
    p = { tone: "wait", title: first.title, body: first.body, ...(write ? { primary: write } : p.primary ? { primary: p.primary } : {}), ...(p.auto ? { auto: true as const } : {}),
      also: [...rest.map((x) => read(x.line)), ...(p.tone === "wait" ? [read(p.title)] : [])] };
  }
  // the invoice's prices against the proforma, the importer's to settle (engine.ts proformaCheck, never a hold): where it
  // would only wait, its decision leads, what it waits on under it; with a step of its own, a line under that (C1 by hand
  // on Test, 8 November: the decision sat in the checks alone, and Documents said "nothing for you to do")
  // (what the file's checks leave this party to settle, one list for every reader: open.ts flagsOnFile)
  const flags = flagsFor(me.st, s, me.org.id);
  const priced = canConfirmPriceChange(me.st, s, me.actor) ? flags.find((f) => f.kind === "price")?.check : undefined;
  if (priced) {
    const sup = words.L(me.st.orgs[s.exporter]?.short ?? { en: "the supplier", ru: "поставщик" });
    const title = words.tx("The invoice's prices differ from the proforma", "Цены в инвойсе отличаются от проформы-инвойса");
    const ask = words.tx(`If the change was agreed with ${sup}, confirm it; if not, ask for a corrected commercial invoice.`, `Если изменение согласовано с компанией ${sup}, подтвердите его; если нет, запросите исправленный коммерческий инвойс.`);
    p = p.tone === "wait" && !p.hold
      ? { tone: "do", title, body: `${noStop(words.L(priced.detail))}. ${ask}`, primary: { kind: "link", href: "#documents", label: words.tx("Review the prices", "Проверить цены") }, also: [read(p.title), ...(p.also ?? [])] }
      : ((x) => ({ ...p, also: [...(p.also ?? []), x], settle: [...(p.settle ?? []), x] }))(read(`${title}: ${noStop(words.L(priced.detail))}. ${ask}`));
  }
  // the rest of what the checks leave this party to settle, never a hold: said under its step as the prices are (manual
  // run E1: the invoice's origin sat in the checks alone, and the codes that differ from the file's still did)
  for (const f of flags) {
    const line = f.kind === "price" ? undefined : flagLine(f);
    if (line) { const x = read(inLang(words.tx, line, { st: me.st, s })); p = { ...p, also: [...(p.also ?? []), x], settle: [...(p.settle ?? []), x] }; }
  }
  const body = leadSaysOnce(s, me, p, words.lang, now);
  return { ...p, title: read(p.title), body: read(body), ...(p.body.trim() && !body.trim() ? { below: true as const } : {}) };
}
/**
 * The lead, less what the page under it says already (file-page.ts underLead), sentence by sentence by the walks' own
 * measure: a collecting bank's "You returned the documents to …" above its list's "Documents returned to the seller"
 * with its reference (D435, the walks' file-page check); the seller's lead over the amendment it answers, saying the
 * card's two sentences (D440, run L1). The list leading the page with its step in hand says the lead there
 * (file-page.ts stepsLead).
 */
function leadSaysOnce(s: Shipment, me: Me, p: Plan, lang: Lang, now: number): string {
  const st = me.st;
  if (!p.body) return p.body;
  const below = underLead(st, s, me.org.id, me.actor, p.step, now);
  if (!below.length) return p.body;
  const said = pageSeen(below, lang).flatMap((x) => [x.named ? "" : x.heading ?? "", ...x.lines]).filter(Boolean).join("\n");
  return leftToSay(p.body, said, pageNames(st, s), pageThings(s));
}
function planWith(s: Shipment, me: Me, now: number, words: Words): Plan {
  const p = actPlan(s, me, now, words);
  // the supplier and the carrier's side, their part done: that is what they read, not where the importer's clearance
  // stands (the declaration and what follows it are none of theirs: policy.ts partDone); the file stays open for them
  // until the goods are released, in case more is asked
  const away = !onImporterSide(s, me.org.id) && me.org.id !== s.bank && me.org.id !== s.sellerBank && me.ws === "trade";
  // (the seller paid through the banks reads where its documents stand with the bank, and its payment: never a bare
  // "nothing needed" once the bank has acted on them)
  const atBank = me.org.id === s.exporter && (me.st.bankSets ?? []).some((x) => x.shipment === s.id && x.org === me.org.id && !!x.to && !replacementOf(x) && !!actsOf(x)?.length);
  // (the shipping agent an original was handed to against a bank's shipping guarantee reads that it gave it back)
  const guaranteeBack = me.org.id === s.agent && guaranteeGivenBack(s);
  // (never on a file that is done: its part is over, not open "in case more is asked"; the supplier read it after the
  // release, below "Your part on this file is done" it had read before: matrix run, fish, 17 December)
  if (away && !atBank && !guaranteeBack && !isCancelled(s) && !isDone(s) && p.tone === "done" && partDone(s, me.org.id))
    return { tone: "done", title: words.tx("Nothing needed from you right now", "Сейчас от вас ничего не требуется"),
      // (true whatever stage the clearance is at: these parties' views don't carry customs' side, so the release isn't
      // theirs to be told here, and "until the goods are released" read on after it; D189)
      body: words.tx("Everything asked of you is in. The file stays open in case more is asked.", "Все, что у вас запрашивалось, получено. Досье остается открытым на случай новых запросов.") };
  // a bank's part on the file isn't done while its shipping guarantee is out with the carrier's agent: its liability under
  // it runs until an original bill is handed in in its place and the guarantee comes back to it, cancelled (manual run
  // E7: the bank read "Your part on this file is done" over its guarantee GB-SG-26-00418, still out). It waits for it.
  const sg = guaranteeOf(s);
  if (p.tone === "done" && sg && guaranteeBank(s) === me.org.id && guaranteeOut(s) && !isCancelled(s))
    return { ...p, tone: "wait", title: inLang(words.tx, msg("lead.planOf.315", { ref: { code: sg.ref } })),
      body: `${words.L(guaranteeLine(me.st, s, me.org.id)!)} ${inLang(words.tx, msg("lead.planOf.317"))}` };
  return p;
}
