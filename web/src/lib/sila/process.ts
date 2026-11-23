import { type Bi, lowerFirst, listIn, ruOf } from "../i18n";
import { homeAt, kwDay } from "../format";
import { triggerText } from "./regulation/words";
import { AGENT_ISSUES, cmpDate, declarationOf, declStage, dueOf, fromFiling, hasArrived, isActionable, isDeclared, isOpen, issuerOf, orderOf, preparable, UNNAMED_AGENT } from "./engine";
import { agencyNames, agencyRef } from "./tariff";
import { GOODS, MODE, PERMIT_DOCS, TRANSPORT_ITEMS } from "./catalog";
import { modeTerms } from "./mode-words";
import type { BankSet, ChecklistItem, ClearanceBy, Doc, DocType, Financing, Mode, Rule, Shipment } from "./types";
import { advancePending, BEFORE_PAYMENT, bankOpen, docsWithBank, proformaPending } from "./bank";
import { choicesOf, holds, ORDERS } from "./workflow/flows";
import { telexRelease } from "./bills";
import { askedByBank, isRequested, rowDocId } from "./rows";
import { brokerAskedOn, brokerAwaited, clearanceOf, clearanceRole, openedShipped, orderAnswer } from "./stage";
import { actsOf, advanceReceivedOf, bankReleaseOf, financingKind, financingOf, presentedOn, releasedToImporter, replacementOf } from "./money";

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

export type StepKey = "papers" | "order" | "proforma" | "credit" | "advance" | "supplier" | "asked" | "approvals" | "shipping" | "payment" | "arrival" | "declaration";
export type StepState = "done" | "now" | "upcoming";
/** One step of the import, in the order it happens: who acts, which documents belong to it, and where it stands. */
/** `released`: the documents it holds are out (released, or against a draft accepted while it is still to pay): what
 * follows their release no longer waits on the step, which stands by its own date. */
/** A step; `when` is the date it shows (when it finished, or when it is due), `since` only where it stands in the order
 *  when it has no such date: the order sent and the payment asked for on opening the file, still open, carry no date of
 *  their own, and the day the file opened read as a deadline beside them (run H, 10 November: D376). */
export type Step = { key: StepKey; who: string[]; items: ChecklistItem[]; state: StepState; when?: string; since?: string; released?: true };
export { UNNAMED_AGENT } from "./engine";

/** the broker's appointment (the company's own papers are its account's, not a file's) */
// (the importer's for the declaration: its representative's appointment, and the contract the goods are bought under)
const PAPERS: DocType[] = ["MANDATE", "CONTRACT"];
const TRANSPORT = TRANSPORT_ITEMS;
const APPROVALS: DocType[] = PERMIT_DOCS;
/** the payment's own documents: a letter of credit */
const CREDIT: DocType[] = ["PROFORMA", "LC"];
/** An approval from another agency: applied for, sometimes inspected or sampled, then a certificate. */
export const isApproval = (t: DocType) => APPROVALS.includes(t);
/** The agency that grants each approval. */
export const AGENCY: Partial<Record<DocType, Bi>> = {
  COC: b("the Public Authority for Industry (KUCAS)", "الهيئة العامة للصناعة (KUCAS)", "аккредитованный орган по сертификации (реестр Росаккредитации)"),
  TYPE: b("the Communication and Information Technology Regulatory Authority (CITRA)", "هيئة الاتصالات وتقنية المعلومات", "Роскомнадзор"),
  CHEM: b("the Environment Public Authority", "الهيئة العامة للبيئة", "Росприроднадзор"),
  FOOD: b("the Public Authority for Food and Nutrition", "الهيئة العامة للغذاء والتغذية", "Роспотребнадзор"),
  PAAF: b("the Public Authority for Agriculture and Fish Resources", "الهيئة العامة لشؤون الزراعة والثروة السمكية", "Россельхознадзор"),
  MOH: b("the Ministry of Health", "وزارة الصحة", "Росздравнадзор"),
};
/** Who grants an approval: the agencies Kuwait's tariff names for the goods, or the usual one for its type. */
export function agencyOf(it: Pick<ChecklistItem, "type" | "agencies">): Bi | undefined {
  if (it.agencies?.length) {
    // one body's departments named once: "the Ministry of Health (drug registration and radiation protection)", not
    // the ministry three times over
    const groups = new Map<string, { base: Bi; en: string[]; ar: string[]; all: Bi[] }>();
    for (const n of it.agencies.map(agencyRef)) {
      const m = /^(.*?)\s*\((.+)\)$/.exec(n.en), key = m ? m[1] : n.en;
      const [arBase, ...arPart] = n.ar.split(/\s+[-–]\s+/);
      const g = groups.get(key) ?? { base: { en: key, ar: arBase, ru: ruOf(n).replace(/\s*\(.+\)$/, "") }, en: [], ar: [], all: [] };
      g.all.push(n);
      if (m) { g.en.push(m[2]); g.ar.push(arPart.join(" – ") || n.ar); } else g.base = { en: key, ar: n.ar, ru: ruOf(n) };
      groups.set(key, g);
    }
    const and = (xs: string[]) => listIn(xs, "en");
    // a body named once stays as the tariff names it ("the Public Authority for Food and Nutrition (PAFN)")
    const names = [...groups.values()].map((g) => (g.all.length === 1 ? g.all[0] : g.en.length ? { en: `${g.base.en} (${and(g.en)})`, ar: `${g.base.ar} (${listIn(g.ar, "ar", { and: false })})`, ru: `${ruOf(g.base)} (${and(g.en)})` } : g.base));
    return { en: listIn(names.map((n) => n.en), "en"), ar: listIn(names.map((n) => n.ar), "ar"), ru: listIn(names.map((n) => ruOf(n)), "ru") };
  }
  return AGENCY[it.type];
}
/** When a rule applies, in words: transport, origin and terms, then the goods (the tariff's agencies, and the type of goods until the codes are known). */
export function whenOf(r: Rule): Bi {
  const w = r.when;
  const list = (xs: string[], lang: "en" | "ar") => listIn(xs, lang, { or: true });
  const goodsEn = [
    w.agencies?.length ? `released by ${list(agencyNames(w.agencies).map((a) => a.en), "en")}` : "",
    w.hs?.length ? `under ${listIn(w.hs, "en", { and: false })}` : "",
    w.conformity ? "on PAI's conformity list" : "",
    w.trigger ? lowerFirst(triggerText(w.trigger).en) : "",
  ].filter(Boolean);
  const goodsAr = [
    w.agencies?.length ? `تُفرج عنها ${list(agencyNames(w.agencies).map((a) => a.ar), "ar")}` : "",
    w.hs?.length ? `ضمن ${listIn(w.hs, "ar", { and: false })}` : "",
    w.conformity ? "في قائمة المطابقة لدى الهيئة العامة للصناعة" : "",
    w.trigger ? triggerText(w.trigger).ar : "",
  ].filter(Boolean);
  const before = w.goods?.length ? { en: w.goods.map((g) => GOODS[g].name.en).join(" / "), ar: w.goods.map((g) => GOODS[g].name.ar).join(" / "), ru: w.goods.map((g) => ruOf(GOODS[g].name)).join(" / ") } : undefined;
  const en = [
    w.modes?.map((m) => MODE[m].en).join(" / "),
    w.origin === "developing" ? "Goods of a developing country (tariff preferences)" : w.origin === "least" ? "Goods of a least developed country (tariff preferences)" : w.origin === "other" ? "Goods of a country outside the tariff preferences" : "",
    w.incoterms?.join(" / "),
    goodsEn.length ? `Goods ${listIn(goodsEn, "en", { or: true })}${before ? ` (before the codes are known: ${before.en})` : ""}` : before?.en,
  ].filter(Boolean).join(" · ");
  const ar = [
    w.modes?.map((m) => MODE[m].ar).join(" / "),
    w.origin === "developing" ? "بضائع دولة نامية (أفضليات تعريفية)" : w.origin === "least" ? "بضائع دولة أقل نمواً (أفضليات تعريفية)" : w.origin === "other" ? "بضائع دولة خارج الأفضليات التعريفية" : "",
    w.incoterms?.join(" / "),
    goodsAr.length ? `بضائع ${goodsAr.join(" أو ")}${before ? ` (قبل معرفة الرموز: ${before.ar})` : ""}` : before?.ar,
  ].filter(Boolean).join(" · ");
  return en ? { en, ar } : b("Every import", "جميع عمليات الاستيراد", "Любой ввоз");
}
/** what the carrier's agent gives on arrival: the delivery order, the journey's temperature records, the master's report on live animals */
const ARRIVAL: DocType[] = AGENT_ISSUES;
/**
 * Where a document falls in the import's order (stepsOf): of two with no due date, the earlier step's comes first. The
 * supplier's proforma comes first, then the permits the goods need before they ship (PAAF's import permit is applied
 * for with the proforma, and a bank opens a credit against it), then the credit. The broker's appointment is due before
 * the declaration: of two due the same day, it comes last, as in the steps. The bill of exchange is drawn once the goods
 * are shipped, with the transport document, and goes with the documents for collection (URC 522 Art. 2): after the
 * transport document (run C, D347).
 */
export const stepRank = (i: Pick<ChecklistItem, "type"> & Partial<Pick<ChecklistItem, "addedBy" | "due">>): number =>
  PAPERS.includes(i.type) ? 8 : i.type === "PROFORMA" ? 1 : APPROVALS.includes(i.type) && i.due === "before_shipping" ? 2
    : CREDIT.includes(i.type) || askedByBank(i) ? 3 : APPROVALS.includes(i.type) ? 5 : TRANSPORT.includes(i.type) || i.type === "FREIGHT" ? 6 : i.type === "BOE" ? 6.5 : ARRIVAL.includes(i.type) ? 7 : 4;
/**
 * The order a party sends its documents in, the one its next step and its list both follow: the earliest deadline
 * first, one not known yet (its dates aren't) last; at the same date, by step; at the same step, the commercial invoice
 * first (it says whether the packing list and the certificate of origin are still asked, Customs Instruction 43/2024).
 * A list that put the CMR, due before arrival, among documents due before shipping read apart from the step above it
 * (manual run 6, M84).
 */
export const byDue = (a: ChecklistItem, b: ChecklistItem) => cmpDate(dueOf(a), dueOf(b)) || stepRank(a) - stepRank(b) || Number(b.type === "INV") - Number(a.type === "INV");
/**
 * Under a credit or paid in advance, the permits the goods need before they ship: the importer gets them, with the
 * seller's proforma, before it asks its bank for the credit or sends the money.
 */
export const permitsFirst = (s: Pick<Shipment, "payment" | "checklist">) =>
  s.payment === "lc" || s.payment === "advance" ? s.checklist.filter((i) => APPROVALS.includes(i.type) && i.due === "before_shipping") : [];

/**
 * The import as a sequence of steps, worked out from the file: the supplier's documents, approvals from Kuwaiti
 * authorities, loading, arrival and the delivery order, the broker's appointment, and the declaration, Sila's last step
 * (the duty, customs' check, the release and the port follow in the systems that own them), in the order the trade runs
 * the file's own choices in (arranged). Several steps can be under way at once (the supplier's documents and an
 * approval, say). With the file's documents (`docs`), a finished step is dated by when it finished.
 */
export function stepsOf(s: Shipment, now: number, creditIn = true, sets: Pick<BankSet, "id" | "shipment" | "to" | "acts" | "replacedBy" | "presentedAt">[] = [], docs?: Record<string, Pick<Doc, "at">>): Step[] {
  const d = declarationOf(s);
  const filed = isDeclared(s);
  // a document customs or an agency asks for is in the step of the document, with whoever owes it
  // (a document a company on the file asked another for, of anyone but the supplier: a step of its own, in no other)
  const askedElse = (i: ChecklistItem) => isRequested(i) && i.owner !== s.exporter && !(s.suppliers ?? []).includes(i.owner);
  const items = (types: DocType[] | ((i: ChecklistItem) => boolean)) => s.checklist.filter((i) => !askedElse(i) && (typeof types === "function" ? types(i) : types.includes(i.type)));
  const docState = (its: ChecklistItem[]): StepState =>
    filed || its.every((i) => !isOpen(i)) ? "done" : its.some((i) => isActionable(i, s, now)) ? "now" : "upcoming";
  const owners = (its: ChecklistItem[]) => [...new Set(its.map((i) => i.owner))];
  const firstDue = (its: ChecklistItem[]) => its.map((i) => dueOf(i)).sort()[0];

  const papers = items(PAPERS);
  // the credit: the pro-forma it is applied for with, the credit itself, and what its bank asked the importer for
  const bankAsk = (i: ChecklistItem) => askedByBank(i);
  // paid in advance (files opened with the proforma first): the proforma and the product's own papers, the importer's
  // transfer against it, and the seller's word that the money arrived
  const prepaid = s.payment === "advance" && (s.checklist.some((i) => i.rule === "P-PROFORMA" || i.rule === "P-SETTLE") || !!advanceReceivedOf(s));
  const advance = prepaid ? items((i) => !bankAsk(i) && (i.type === "SETTLE" || (i.owner === s.exporter && BEFORE_PAYMENT.includes(i.type)))) : [];
  const credit = items((i) => (CREDIT.includes(i.type) && !advance.includes(i)) || bankAsk(i));
  // (the freight invoice is the carriage's, issued with the booking: it goes with the transport document; so does the
  // transit declaration a multimodal bill's goods move under from the border to the office of destination)
  const carriage = (i: ChecklistItem) => TRANSPORT.includes(i.type) || i.type === "FREIGHT" || (i.type === "ENTRYDECL" && !!s.multimodal);
  const asked = s.checklist.filter(askedElse);
  // the importer's own papers for the goods: its permits and approvals, and whatever else a goods rule asks of it (its
  // letter asking the Ministry of Health to release cosmetics, its undertaking not to dispose of chemicals), by the rule
  // that asks for them, not a list of types: never among the supplier's documents (manual run 5, M75: "The supplier's
  // documents, by Maison Lumière Cosmétiques SAS and you")
  const permit = (i: ChecklistItem) => APPROVALS.includes(i.type) || (i.layer === "goods" && i.owner === s.importer);
  const supplier = items((i) => !bankAsk(i) && !advance.includes(i) && !PAPERS.includes(i.type) && !CREDIT.includes(i.type) && !carriage(i) && !permit(i) && !ARRIVAL.includes(i.type));
  // (a broker or forwarder sees neither the proforma nor the transfer, but is told the payment is pending)
  const paying = s.payment === "advance" && advancePending(s) && !filed;
  const approvals = items(permit);
  const shipping = items(carriage);
  // by land the pre-clearance is the declaration itself, filed before the truck reaches the border: it is in that step
  const arrival = items((i) => ARRIVAL.includes(i.type) && !fromFiling(i));
  const preclear = items(fromFiling);
  // (what the importer's bank asked it for is between the two of them: it holds neither the credit nor the declaration)
  const docsDone = s.checklist.every((i) => !isOpen(i) || fromFiling(i) || bankAsk(i));

  // the document steps in the order their dates fall; the customs steps always follow them
  // the permits the goods need before they ship come before the supplier's documents, whatever the payment: the
  // exporting country's certificate has to meet the permit's conditions before the goods leave (GCC Agricultural
  // Quarantine Law, Art. 15(2)); under a credit they come before it too, as the bank opens the credit against them
  const approvalsStep: Step = { key: "approvals", who: owners(approvals), items: approvals, state: docState(approvals), when: firstDue(approvals) };
  const permitsBefore = approvals.some((i) => i.due === "before_shipping");
  // the proforma the permits are applied for with comes before them, in a step of its own; by collection or on open
  // account it is the deal's own first step, the rest following it
  const proforma = permitsBefore || s.payment === "cad" || s.payment === "open" ? items((i) => i.type === "PROFORMA" && !bankAsk(i)) : [];
  const dealFirst = proformaPending(s) && !filed;
  const after = (its: ChecklistItem[]) => its.filter((i) => !proforma.includes(i));
  // what holds the supplier and whoever books the carriage until the deal stands: the proforma, the credit, the payment
  // in advance (bank.ts heldBack)
  // (and, on a file its broker opened, until the importer names its supplier: nobody is asked before)
  const unnamed = !s.exporter && !filed;
  const held = unnamed || (s.payment === "lc" && !filed && (credit.some((i) => !bankAsk(i) && isOpen(i)) || !creditIn)) || paying || dealFirst;
  // the importer's purchase order, which the supplier accepts before anything of its own (TRADE-FLOWS S2–S3; the owner,
  // 31 October): by its answer, or by its first document (orderOf). A file opened once the goods had shipped stands on
  // an order long accepted; declined, it stays open until the importer names another supplier, with no day of its own
  // (the day is the acceptance's: a declined order's read as if accepted on it, manual run E2)
  const answer = orderOf(s);
  const steps: Step[] = [
    ...(s.exporter && !openedShipped(s) ? [{ key: "order" as const, who: [s.exporter], items: [], state: filed || orderAnswer(s) === "accepted" ? "done" as const : "now" as const, when: orderAnswer(s) === "accepted" ? answer?.at : undefined, since: s.createdAt }] : []),
    ...(proforma.length ? [{ key: "proforma" as const, who: owners(proforma), items: proforma, state: unnamed ? "upcoming" as const : docState(proforma), when: firstDue(proforma) }] : []),
    ...(permitsBefore ? [approvalsStep] : []),
    // (the importer applies for the credit, with the supplier's proforma, and its bank issues it)
    ...(after(credit).length ? [{ key: "credit" as const, who: [...new Set([s.importer, ...owners(after(credit).filter((i) => i.type !== "PROFORMA"))])], items: after(credit), state: docState(after(credit).filter((i) => !bankAsk(i))), when: firstDue(after(credit)) }] : []),
    ...(prepaid ? [{ key: "advance" as const, who: [s.exporter, s.importer], items: after(advance), state: paying ? "now" as const : "done" as const, when: firstDue(after(advance)), since: s.createdAt }] : []),
    // under a credit the supplier is asked for the rest once the credit is in (what its bank asks the importer for
    // doesn't hold the supplier back)
    { key: "supplier", who: owners(supplier).length ? owners(supplier) : [s.exporter], items: supplier, state: held ? "upcoming" : docState(supplier), when: firstDue(supplier) ?? s.etd },
  ];
  if (asked.length) steps.push({ key: "asked", who: owners(asked), items: asked, state: docState(asked), when: firstDue(asked) });
  if (approvals.length && !permitsBefore) steps.push(approvalsStep);
  // (the carriage is booked once the deal stands, as the supplier is asked: held as it is)
  steps.push({ key: "shipping", who: owners(shipping).length ? owners(shipping) : [s.forwarder ?? s.exporter], items: shipping, state: held && docState(shipping) !== "done" ? "upcoming" : docState(shipping), when: s.etd });
  // under a credit or a collection, the money: the supplier presents the documents to the importer's bank once they are
  // in and the goods have shipped, and the bank decides (its own decision, recorded with its reference)
  if (s.payment === "lc" || s.payment === "cad") {
    const presented = sets.filter((x) => x.shipment === s.id && !!x.to && !!presentedOn(x) && !replacementOf(x)).sort((a, c) => presentedOn(a)!.localeCompare(presentedOn(c)!));
    const last = presented.at(-1);
    const due = docState(supplier) === "done" && docState(shipping) === "done";
    // (a bank not on Sila released the documents in its own system, and the importer recorded it with the bank's reference)
    const state: StepState = bankReleaseOf(s) ? "done" : last ? (bankOpen(s, last, presented) ? "now" : "done") : due ? "now" : "upcoming";
    // (dated by what is next on it: the presentation, or the accepted draft's maturity; finished, the bank's last act)
    const acts = actsOf(last) ?? [], maturity = acts.find((x) => x.kind === "accepted")?.maturity;
    const when = state === "done" ? bankReleaseOf(s)?.on ?? acts.at(-1)?.at ?? presentedOn(last) : maturity ?? presentedOn(last);
    const out = releasedToImporter(last);
    // (the supplier presents, the bank decides, and the importer settles, pays or accepts: all three are the step's, run
    // F, 10 November: "By Ningbo Kaida and Sila Test Bank" while the importer's step was to settle)
    steps.push({ key: "payment", who: s.bank ? [s.exporter, s.bank, s.importer] : [s.exporter, s.importer], items: [], state, when, ...(out ? { released: true as const } : {}) });
  }
  // the carrier's agent gives what arrives with the goods; until the file names it, the items wait with the importer or its
  // broker, but the step is still the agent's to take
  // (once the goods are in, the step is under way, whatever its documents still wait on)
  const landed = !!s.eta && hasArrived(s, now);
  if (arrival.length) steps.push({ key: "arrival", who: arrival.some((i) => issuerOf(s, i) === UNNAMED_AGENT) ? [UNNAMED_AGENT] : owners(arrival), items: arrival, state: docState(arrival) === "upcoming" && landed ? "now" : docState(arrival), when: s.eta });
  // the broker's appointment: any time once the broker is named, and before it declares (where it was signed at
  // opening, the file's first step; not signed yet, where it is due)
  // (signed and waiting on the broker named to accept it, the step is the broker's: a first-time run read "By you", 7 November)
  steps.push({ key: "papers", who: !s.broker && brokerAwaited(s) && brokerAskedOn(s) ? [brokerAwaited(s)!] : [s.importer], items: papers, state: docState(papers), when: firstDue(papers) });
  // a finished step is dated by when it finished: its last document in (to a party that doesn't hold the documents, the
  // broker before the importer sends them on, when their senders sent them, as the file's history has it: never the day
  // they were due, which put the order after the documents it came before; review after batch AC, D312)
  const sentAt = (i: ChecklistItem) => s.events.filter((e) => e.docType === i.type && e.by === i.owner).map((e) => e.at).sort().at(-1);
  // (the loading is dated by the day the goods went on board, as its transport document states it, to every party alike:
  // the importer read the day the waybill came in, its broker, not sent it yet, the day on board, run L3 on Test; D445)
  if (docs) for (const x of steps) {
    if (x.key === "shipping" && s.etd) continue;
    const last = x.state === "done" ? x.items.map((i) => (rowDocId(i) ? docs[rowDocId(i)!]?.at : undefined) ?? sentAt(i)).filter((t): t is string => !!t).sort().at(-1) : undefined;
    if (last) x.when = last;
  }
  const arranged = inFileOrder(s, arrange(s, steps));
  // paid for through the banks, the declaration follows the bank's release of the documents (docsWithBank): the broker
  // may prepare it from the copies on the file meanwhile
  const atBank = !!docsWithBank({ bankSets: sets }, s);
  arranged.push(
    { key: "declaration", who: s.broker ? [s.broker] : [], items: preclear, state: filed ? "done" : declStage(s) !== "not_ready" || (!atBank && (docsDone || preparable(s))) ? "now" : "upcoming", when: d.approvedAt ?? d.filedAt },
  );
  return arranged;
}

/**
 * The step an event of the trade's orders (workflow/flows.ts) falls in on this file: by the document it is, or what it
 * is about. What comes late within a step (a credit amended or cancelled) places none.
 */
export function stepOfEvent(ev: string, steps: Pick<Step, "key" | "items">[]): StepKey | undefined {
  const on = (k: StepKey) => (steps.some((x) => x.key === k) ? k : undefined);
  const [k, v = ""] = ev.split(":");
  if (ev === "in:seller-docs" || ev === "asked:seller-docs") return on("supplier");
  if (ev === "in:transport" || ev === "loaded" || (k === "asked" && v.startsWith("transport"))) return on("shipping");
  // (the permits the goods need before they ship: an approvals step holding only what is due before the declaration,
  // a declaration of conformity, is no permit the shipment waits on)
  if (ev === "in:permits-first") return steps.some((x) => x.key === "approvals" && x.items.some((i) => i.due === "before_shipping")) ? "approvals" : undefined;
  if (k === "in") return steps.find((x) => x.items.some((i) => i.type === v))?.key;
  if (ev === "credit:asked" || ev === "credit:in") return on("credit");
  if (ev === "advance:received") return on("advance");
  if (k === "set" || k === "bank" || k === "terms" || ev === "importer:honoured") return on("payment");
  if (ev === "arrived" || ev === "guarantee" || ev === "bill:in") return on("arrival");
  if (ev === "broker:in") return on("papers");
  if (k === "decl" || ev === "told:ready") return on("declaration");
  return undefined;
}

/**
 * Which steps come after which on this file, by the trade's orders for its own choices (the payment, the collection's
 * terms, the mode, the bill, who books the carriage, a guarantee, a file opened after the goods left): a step
 * follows every step an event of it must follow. (An order that would put two steps each before the other, one spanning
 * the other, leaves them to their dates.)
 */
export function stepsAfter(s: Shipment, steps: (Pick<Step, "key" | "items"> & Partial<Pick<Step, "released">>)[]): Map<StepKey, Set<StepKey>> {
  const c = choicesOf(s), next = new Map<StepKey, Set<StepKey>>(steps.map((x) => [x.key, new Set<StepKey>()]));
  const reaches = (from: StepKey, to: StepKey) => {
    const todo = [from], seen = new Set<StepKey>();
    while (todo.length) { const k = todo.pop()!; if (k === to) return true; if (!seen.has(k)) { seen.add(k); todo.push(...(next.get(k) ?? [])); } }
    return false;
  };
  for (const o of ORDERS) {
    const d = holds(o, c) ? stepOfEvent(o.does, steps) : undefined;
    if (!d) continue;
    for (const ev of o.after) {
      // ("a|b", whichever comes first: an order between steps only where both are the same step's)
      const from = [...new Set(ev.split("|").map((x) => stepOfEvent(x, steps)))];
      const a = from.length === 1 ? from[0] : undefined;
      if (a && a !== d && !reaches(d, a) && !steps.find((x) => x.key === a)?.released) next.get(a)!.add(d);
    }
  }
  return next;
}

/**
 * The steps in the order the trade runs this file in (stepsAfter); where it leaves two in either order, the finished
 * before the open, then by their dates: a finished step by when it finished, the rest by when they are due (one with no date yet keeps its place after the
 * step before it); at the same moment, in the import's usual order.
 */
function arrange(s: Shipment, steps: Step[]): Step[] {
  const next = stepsAfter(s, steps);
  let last = 0;
  // (a step dated by a day, the sailing or the arrival, happened some time that day: after that day's acts of the hour,
  // never at its midnight. The day is read as every date rule reads it, its Kuwait day (arrival.ts, format.ts kwDay),
  // whatever form it is kept in: a bare date (run H, D380: "Loading and the sea waybill" above the order's acceptance)
  // or the start of Kuwait's day a date field sends (manual run 2, 15 November: the same, on the broker's file))
  const byDay = (x: Step, t: string) => /^\d{4}-\d{2}-\d{2}$/.test(t) || (x.key === "shipping" && t === s.etd) || (x.key === "arrival" && t === s.eta);
  const instant = (x: Step, t: string) => Date.parse(byDay(x, t) ? homeAt(kwDay(t), "23:59") : t);
  const at = new Map(steps.map((x) => { const t = x.when ?? x.since; last = t ? instant(x, t) || last : last; return [x.key, last] as const; }));
  const place = new Map(steps.map((x, i) => [x.key, i]));
  const out: Step[] = [], left = [...steps];
  while (left.length) {
    const ready = left.filter((x) => !left.some((y) => next.get(y.key)!.has(x.key)));
    // (what is finished before what is still open: goods taken against a shipping guarantee arrive before the payment)
    const open = (x: Step) => (x.state === "done" ? 0 : 1);
    const first = ready.sort((a, b) => open(a) - open(b) || at.get(a.key)! - at.get(b.key)! || place.get(a.key)! - place.get(b.key)!)[0];
    out.push(first);
    left.splice(left.indexOf(first), 1);
  }
  return out;
}

/**
 * A party's steps in the order the whole file has them (Shipment.stepOrder, worked out from everything on the file as
 * the view is made): a party shown less of the file (the broker sees neither the proforma nor when the documents came
 * in) read its steps in an order of its own, the loading above the order's acceptance (manual runs 1 and 2, 15
 * November; the same as D312, D380 and D445, each of which gave the views one more fact). A step the whole file
 * doesn't have stays after the step it followed.
 */
function inFileOrder(s: Pick<Shipment, "stepOrder">, own: Step[]): Step[] {
  const order = s.stepOrder;
  if (!order?.length) return own;
  let prev = -1;
  const rank = new Map(own.map((x) => { const i = order.indexOf(x.key); prev = i >= 0 ? i : prev + 0.001; return [x.key, prev] as const; }));
  return [...own].sort((a, b) => rank.get(a.key)! - rank.get(b.key)!);
}

/** The file's steps in their order, from everything on it (view.ts gives each party this order: inFileOrder). */
export const stepOrderOf = (s: Shipment, now: number, creditIn: boolean, sets: Parameters<typeof stepsOf>[3], docs: Parameters<typeof stepsOf>[4]): string[] =>
  stepsOf({ ...s, stepOrder: undefined }, now, creditIn, sets, docs).map((x) => x.key);

/** Each step in plain words: its name, and what happens in it. `{x}` placeholders are filled by the screen. */
export const STEP: Record<StepKey, { title: Bi; sea?: Bi; air?: Bi; land?: Bi; swb?: Bi; telex?: Bi; paper?: Bi; ebl?: Bi; detail: Bi; detailBy?: Partial<Record<Mode, Bi>> }> = {
  order: {
    // (the step is the supplier's, "By" it: named for its act, the order's acceptance, never "The purchase order", which
    // read as the supplier's own order, run F, 10 November)
    title: b("Order acceptance", "قبول الطلب", "Принятие заказа"),
    detail: b("The supplier reads the order and accepts it, or declines it with its reason. Once it accepts, its proforma invoice follows.", "يطّلع المورد على الطلب فيقبله، أو يعتذر عنه مع ذكر السبب. وبعد قبوله تأتي فاتورته المبدئية.", "Поставщик читает заказ и принимает его или отклоняет с указанием причины. После принятия следует его проформа-инвойс."),
  },
  papers: {
    // (the step is the broker's, "By" it, and its one row is the appointment: named for the party, never the row's own
    // name, which read twice on the importer's file, run H, 10 November)
    title: b("The customs broker", "المخلّص الجمركي", "Таможенный представитель"),
    detail: b("Your appointment of your broker, signed once in Sila, covers this shipment; the broker accepts the shipment. Your company's own papers are on your account; customs and your broker use them from there.", "تفويضكم لمخلّصكم، يُوقَّع مرة واحدة في صلة ويغطّي هذه الشحنة، ويقبل المخلّص الشحنة. أوراق شركتكم في حسابكم، وتستخدمها الجمارك ومخلّصكم من هناك.", "Ваш договор с таможенным представителем, подписанный в Sila один раз, охватывает эту поставку; таможенный представитель принимает поставку. К декларации вы даете внешнеторговый контракт со спецификацией на эти товары (при сумме от 3 млн руб. — с УНК). Документы вашей компании хранятся в вашей учетной записи; таможня и ваш таможенный представитель используют их оттуда."),
  },
  proforma: {
    title: b("The proforma invoice", "الفاتورة المبدئية", "Проформа-инвойс"),
    detail: b("Once the supplier accepts the order, its proforma invoice comes first: the goods, the price, the terms and the supplier's bank. The import permit the goods need is applied for with it, then the letter of credit.", "بعد قبول المورد الطلب تأتي فاتورته المبدئية أولاً: البضاعة والسعر والشروط وبنك المورد. ويُطلب بموجبها إذن الاستيراد الذي تحتاجه البضاعة، ثم الاعتماد المستندي.", "После принятия заказа поставщиком первой идет его проформа-инвойс: товары, цена, условия и банк поставщика. С ней запрашивается разрешение на ввоз, если оно нужно товарам, затем аккредитив."),
  },
  credit: {
    title: b("The letter of credit", "الاعتماد المستندي", "Аккредитив"),
    detail: b("Once the supplier accepts the order, its proforma invoice comes first: the importer applies to its bank for the credit with it, and with the import permit where the goods need one. Once the bank issues the credit, the supplier ships and presents its documents under it, and the banks examine them.", "بعد قبول المورد الطلب تأتي فاتورته المبدئية أولاً، ويتقدّم المستورد بها إلى بنكه لفتح الاعتماد، ومعها إذن الاستيراد إن احتاجت البضاعة إليه. بعد أن يصدر البنك الاعتماد يشحن المورد ويقدّم مستنداته بموجبه، وتفحصها البنوك.", "После принятия заказа поставщиком первой идет его проформа-инвойс: с ней импортер подает в свой банк заявление на аккредитив, а при необходимости — и разрешение на ввоз. После открытия аккредитива поставщик отгружает товары и представляет по нему документы, а банки их проверяют."),
  },
  advance: {
    title: b("Payment in advance", "الدفع المقدّم", "Авансовый платеж"),
    detail: b("Once the supplier accepts the order, its proforma invoice comes first, with the product's own papers, and the import permit the goods need is applied for with it. The importer then pays against it through its bank and uploads the transfer confirmation; once the money reaches the supplier, it confirms here, then makes and ships the goods.", "بعد قبول المورد الطلب تأتي فاتورته المبدئية أولاً، مع أوراق المنتج، ويُطلب بموجبها إذن الاستيراد الذي تحتاجه البضاعة. ثم يدفع المستورد بموجبها عبر بنكه ويرفع تأكيد التحويل، وبعد وصول المبلغ إلى المورد يؤكّد ذلك هنا، ثم يجهّز البضاعة ويشحنها.", "После принятия заказа поставщиком первой идет его проформа-инвойс с документами на продукцию, и с ней запрашивается нужное товарам разрешение на ввоз. Затем импортер платит по ней через свой банк и загружает подтверждение перевода; когда деньги поступают поставщику, он подтверждает это здесь, затем изготавливает и отгружает товары."),
  },
  supplier: {
    title: b("The supplier's documents", "مستندات المورد", "Документы поставщика"),
    detail: b("The supplier sends its invoice before the goods ship, with the packing list and certificates the file asks for; an invoice that gives each line's packages and gross and net weight stands for the packing list. Each is checked against the others as it arrives.", "يرسل المورد فاتورته قبل الشحن مع قائمة التعبئة والشهادات التي يطلبها الملف، وتغني الفاتورة التي تذكر طرود كل بند ووزنه القائم والصافي عن قائمة التعبئة. ويُطابَق كل منها مع البقية فور وصوله.", "Поставщик направляет инвойс до отгрузки вместе с упаковочным листом и сертификатами, которые запрашивает досье; инвойс с местами, весом брутто и нетто по каждой строке заменяет упаковочный лист. Каждый документ сверяется с остальными при поступлении."),
  },
  asked: {
    title: b("Documents the parties asked for", "مستندات طلبها الأطراف", "Документы, запрошенные сторонами"),
    detail: b("Documents a company on the file asked another for, beyond what the rules ask: each goes to whoever asked for it, and none holds up the declaration.", "مستندات طلبتها شركة في الملف من أخرى، زيادةً على ما تطلبه القواعد: يصل كلٌّ منها إلى من طلبه، ولا يؤخّر أيٌّ منها البيان.", "Документы, которые одна компания досье запросила у другой сверх требований правил: каждый направляется тому, кто его запросил, и ни один не задерживает декларацию."),
  },
  approvals: {
    title: b("Permits and approvals", "التصاريح والموافقات", "Разрешения и одобрения"),
    detail: b("What the goods need before they ship or are declared: an import permit (PAAF's, for animals and plants), a type approval or a chemicals approval. The agencies' release of the goods follows the declaration, in their own systems.", "ما تحتاجه البضاعة قبل شحنها أو التصريح عنها: إذن استيراد (من الهيئة العامة للزراعة للحيوانات والنباتات)، أو اعتماد نوع، أو موافقة على المواد الكيميائية. ويأتي إفراج الجهات عن البضاعة بعد البيان، في أنظمتها.", "Что нужно товарам до отгрузки или декларирования: разрешение Россельхознадзора на ввоз подконтрольных товаров, декларация или сертификат соответствия ТР ЕАЭС, свидетельство о государственной регистрации. Ведомства проверяют товары после подачи декларации, в своих системах."),
  },
  shipping: {
    title: b("Loading", "التحميل", "Погрузка"),
    sea: b("Loading and the bill of lading", "التحميل وسند الشحن", "Погрузка и коносамент"),
    swb: b("Loading and the sea waybill", "التحميل ومستند الشحن البحري غير القابل للتداول", "Погрузка и морская накладная"),
    air: b("The flight and the air waybill", "الرحلة ووثيقة الشحن الجوي", "Рейс и авианакладная"),
    land: b("The truck and the road consignment note", "الشاحنة وسند النقل البري", "Грузовик и автотранспортная накладная"),
    detail: b("When the goods are loaded, the transport document is issued and comes into the file.", "عند تحميل البضاعة يصدر مستند النقل ويصل إلى الملف.", "При погрузке товаров выдается транспортный документ, и он поступает в досье."),
  },
  payment: {
    title: b("Payment under the letter of credit", "السداد بموجب الاعتماد المستندي", "Оплата по аккредитиву"),
    detail: b("The documents the credit calls for reach the importer's bank as they come into the file, and are presented to it with the last one, after the goods ship (within the last day the credit allows). The bank checks them against the credit within five banking days: if they comply, it pays the supplier and charges the importer; if not, it asks the importer whether to accept them anyway. The decision is the bank's, recorded here with its reference.",
      "تصل المستندات التي يطلبها الاعتماد إلى بنك المستورد عند ورودها إلى الملف، وتُقدَّم إليه مع آخرها بعد شحن البضاعة (في موعد أقصاه آخر يوم يسمح به الاعتماد). ويفحصها البنك مقابل الاعتماد خلال خمسة أيام عمل مصرفية: إن طابقت سدّد للمورد وقيّد المبلغ على المستورد، وإن لم تطابق سأل المستورد إن كان يقبلها رغم ذلك. القرار للبنك، ويُسجَّل هنا بمرجعه.", "Документы, предусмотренные аккредитивом, поступают в банк импортера по мере их появления в досье и представляются вместе с последним — после отгрузки товаров (не позднее последнего дня по аккредитиву). Банк проверяет их на соответствие аккредитиву в течение пяти банковских дней: если они соответствуют, он платит поставщику и списывает средства с импортера; если нет — спрашивает импортера, принять ли их все же. Решение принимает банк, оно записывается здесь с его номером."),
  },
  arrival: {
    title: b("Arrival and the delivery order", "الوصول وإذن التسليم", "Прибытие и деливери-ордер"),
    // (by road no delivery order is issued and no shipping agent acts: the truck reaches the border post)
    land: b("Arrival at the border", "الوصول إلى المنفذ الحدودي", "Прибытие на границу"),
    detailBy: {
      land: b("The truck reaches the road crossing with its documents. The preliminary information, and the declaration where it was filed, are in before it arrives, so customs and the agencies check the goods there and release them.", "تصل الشاحنة إلى المنفذ البري بمستنداتها. وقد وردت المعلومات المسبقة والبيان إن قُدّم قبل وصولها، فتفحص الجمارك والجهات البضاعة هناك وتفرج عنها.", "Грузовик прибывает в пункт пропуска с документами. Предварительная информация и декларация поданы до прибытия, поэтому таможня и ведомства проверяют товары на месте и выпускают их."),
      air: b("When the flight lands, the airline's cargo agent issues the delivery order once its charges are paid and the air waybill is presented.", "عند هبوط الرحلة يصدر وكيل الشحن الجوي لشركة الطيران إذن التسليم بعد دفع رسومه وتقديم وثيقة الشحن الجوي.", "Когда рейс приземляется, грузовой агент авиакомпании выдает деливери-ордер после оплаты его сборов и предъявления авианакладной."),
    },
    detail: b("When the goods arrive, the shipping agent issues the delivery order once its charges are paid and the original bill of lading, or the electronic one, is handed over.", "عند وصول البضاعة يصدر الوكيل الملاحي إذن التسليم بعد دفع رسومه وتسليمه أصل سند الشحن أو سند الشحن الإلكتروني.", "Когда товары прибывают, морской агент выдает деливери-ордер после оплаты его сборов и передачи оригинала коносамента или электронного коносамента."),
    swb: b("When the goods arrive, the shipping agent issues the delivery order to the consignee the sea waybill names once its charges are paid: no original to hand over.", "عند وصول البضاعة يصدر الوكيل الملاحي إذن التسليم للمرسل إليه المسمّى في مستند الشحن البحري بعد دفع رسومه، دون أصل يُسلَّم.", "Когда товары прибывают, морской агент выдает деливери-ордер грузополучателю, названному в морской накладной, после оплаты его сборов: передавать оригинал не нужно."),
    ebl: b("When the goods arrive, the shipping agent issues the delivery order once its charges are paid and the eBL is surrendered for delivery.", "عند وصول البضاعة يصدر الوكيل الملاحي إذن التسليم بعد دفع رسومه وتسليم سند الشحن الإلكتروني لاستلام البضاعة.", "Когда товары прибывают, морской агент выдает деливери-ордер после оплаты его сборов и сдачи электронного коносамента для выдачи груза."),
    telex: b("When the goods arrive, the shipping agent issues the delivery order once its charges are paid: the bill was surrendered at origin (telex release), so no original is handed over.", "عند وصول البضاعة يصدر الوكيل الملاحي إذن التسليم بعد دفع رسومه: سُلّم سند الشحن في بلد الشحن (إفراج برقي)، فلا أصل يُسلَّم.", "Когда товары прибывают, морской агент выдает деливери-ордер после оплаты его сборов: коносамент сдан в месте отправления (телекс-релиз), поэтому оригинал не передается."),
  },
  declaration: {
    title: b("The customs declaration", "البيان الجمركي", "Таможенная декларация"),
    land: b("Preliminary information and the customs declaration", "المعلومات المسبقة والبيان الجمركي", "Предварительная информация и декларация на товары"),
    detailBy: {
      land: b("The carrier or the broker sends the preliminary information on the goods before the truck reaches the border (EAEU Customs Code, Art. 11). The broker prepares the declaration from the checked documents, the licensed broker approves it, and it is filed in the customs system, before the goods arrive if it will (Art. 114); customs releases them once they have (Art. 119).",
        "يرسل الناقل أو المخلّص المعلومات المسبقة عن البضاعة قبل وصول الشاحنة إلى الحدود (مدونة الجمارك للاتحاد، المادة 11). ويُعدّ المخلّص البيان من المستندات المفحوصة، ويعتمده المخلّص المرخّص، ويُقدَّم في النظام الجمركي، قبل وصول البضاعة إن شاء (المادة 114)، وتُفرج الجمارك عنها بعد وصولها (المادة 119).",
        "Перевозчик или таможенный представитель направляет предварительную информацию о товарах до прибытия грузовика на границу (ТК ЕАЭС, ст. 11). Таможенный представитель готовит декларацию на товары по проверенным документам, уполномоченный сотрудник ее утверждает, и она подается в таможенную систему, при желании до прибытия товаров (ст. 114); таможня выпускает товары после их прибытия (ст. 119)."),
      air: b("The broker prepares the declaration from the checked documents as soon as they are in. The licensed broker approves it and it is filed in the customs system, before the flight lands if it will (EAEU Customs Code, Art. 114); customs releases the goods once they have arrived (Art. 119). The delivery order the airline's cargo agent issues then collects them.",
        "يُعدّ المخلّص البيان من المستندات المفحوصة فور اكتمالها. ويعتمده المخلّص المرخّص ويُقدَّم في النظام الجمركي، قبل هبوط الطائرة إن شاء (مدونة الجمارك للاتحاد، المادة 114)، وتُفرج الجمارك عن البضاعة بعد وصولها (المادة 119). ثم تُستلم بإذن التسليم الذي يصدره وكيل الشحن الجوي لشركة الطيران.",
        "Таможенный представитель готовит декларацию на товары по проверенным документам, как только они поступили. Уполномоченный сотрудник ее утверждает, и она подается в таможенную систему, при желании до прибытия рейса (ТК ЕАЭС, ст. 114); таможня выпускает товары после их прибытия (ст. 119). Затем товары получают по распоряжению грузового агента авиакомпании."),
    },
    detail: b("The broker prepares the declaration from the checked documents as soon as they are in. The licensed broker approves it and it is filed in the customs system, before the ship arrives if it will (EAEU Customs Code, Art. 114); customs releases the goods once they have arrived (Art. 119). The delivery order the shipping agent issues then collects them from the terminal.",
      "يُعدّ المخلّص البيان من المستندات المفحوصة فور اكتمالها. ويعتمده المخلّص المرخّص ويُقدَّم في النظام الجمركي، قبل وصول السفينة إن شاء (مدونة الجمارك للاتحاد، المادة 114)، وتُفرج الجمارك عن البضاعة بعد وصولها (المادة 119). ثم يُستلم بها من المحطة إذن التسليم الذي يصدره الوكيل الملاحي.",
      "Таможенный представитель готовит декларацию на товары по проверенным документам, как только они поступили. Уполномоченный сотрудник ее утверждает, и она подается в таможенную систему, при желании до прибытия судна (ТК ЕАЭС, ст. 114); таможня выпускает товары после их прибытия (ст. 119). Затем товары забирают с терминала по распоряжению судового агента."),
  },
};

/** Paid in advance, the proforma is what the importer pays against: no credit, and the bank is the importer's own business. */
const PROFORMA_ADVANCE = b("Once the supplier accepts the order, its proforma invoice comes first: the goods, the price, the terms and where to pay. The import permit the goods need is applied for with it, then the payment.", "بعد قبول المورد الطلب تأتي فاتورته المبدئية أولاً: البضاعة والسعر والشروط وجهة الدفع. ويُطلب بموجبها إذن الاستيراد الذي تحتاجه البضاعة، ثم الدفع.", "После принятия заказа поставщиком первой идет его проформа-инвойс: товары, цена, условия и реквизиты для оплаты. С ней запрашивается нужное товарам разрешение на ввоз, затем производится платеж.");
/** By collection or on open account, the proforma is the deal's: no credit, no payment before shipping. */
const PROFORMA_DEAL = b("Once the supplier accepts the order, its proforma invoice comes first: the goods, the price, the Incoterm and the payment term. Its shipping documents follow it.", "بعد قبول المورد الطلب تأتي فاتورته المبدئية أولاً: البضاعة والسعر وشرط التسليم وشرط الدفع، وتليها مستندات الشحن.", "После принятия заказа поставщиком первой идет его проформа-инвойс: товары, цена, правило Инкотермс и условие оплаты. За ней следуют отгрузочные документы.");
const PROFORMA_COLLECTION = b("Once the supplier accepts the order, its proforma invoice comes first: the goods, the price, the Incoterm and the payment term, documents through the importer's bank. Its shipping documents and its collection instruction follow it.", "بعد قبول المورد الطلب تأتي فاتورته المبدئية أولاً: البضاعة والسعر وشرط التسليم وشرط الدفع، والمستندات عبر بنك المستورد، وتليها مستندات الشحن وتعليمات التحصيل.", "После принятия заказа поставщиком первой идет его проформа-инвойс: товары, цена, правило Инкотермс и условие оплаты — документы через банк импортера. За ней следуют отгрузочные документы и инкассовое поручение.");
/** Under a collection the banks pass the documents on against payment: no credit, no examination. */
/** By road under one multimodal bill from origin: the forwarder carries the goods by sea and on by truck. */
const MULTIMODAL = {
  title: b("Carriage and the multimodal bill of lading", "النقل وسند الشحن متعدد الوسائط", "Перевозка и мультимодальный коносамент"),
  detail: b("The forwarder takes the goods in charge at origin and issues one multimodal bill of lading, for the sea leg and the road leg on to the Russian border. The goods are declared at the road crossing they enter by, or move from it under customs transit to the customs office of destination.",
    "يتسلّم وكيل الشحن البضاعة في بلد المنشأ ويصدر سند شحن متعدد الوسائط واحد، للرحلة البحرية والرحلة البرية حتى حدود روسيا. وتُعلن البضاعة في المنفذ البري الذي تدخل منه، أو تنتقل منه بالعبور الجمركي إلى جمرك المقصد.",
    "Экспедитор принимает груз в месте отправления и выдает один мультимодальный коносамент — на морской и автомобильный участки до границы России. Товары декларируются в автомобильном пункте пропуска, через который ввозятся, или следуют от него в режиме таможенного транзита до таможни назначения."),
};
const COLLECTION = {
  title: b("Payment under the documentary collection", "السداد بموجب التحصيل المستندي", "Оплата по документарному инкассо"),
  detail: b("The importer's bank agrees to handle the collection, and the supplier's documents go to it with the supplier's collection instruction once the last one is in. The bank presents them to the importer with the amount due: the importer opens them here and pays, or accepts a bill of exchange, or says why not. The bank then releases the documents and sends the payment to the supplier. What each bank does is recorded here with its reference.",
    "يقبل بنك المستورد التحصيل، وتُرسل إليه مستندات المورد مع تعليمات التحصيل منه بعد ورود آخرها. ويقدّمها البنك إلى المستورد مع المبلغ المستحق، فيفتحها المستورد هنا ويسدّد، أو يقبل كمبيالة، أو يذكر سبب عدم ذلك. ثم يفرج البنك عن المستندات ويحوّل السداد إلى المورد. ويُسجَّل هنا ما يفعله كل بنك بمرجعه.", "Банк импортера соглашается вести инкассо, и документы поставщика поступают в него с инкассовым поручением поставщика после последнего документа. Банк предъявляет их импортеру с суммой к оплате: импортер открывает их здесь и платит, акцептует переводной вексель или указывает причину отказа. Затем банк выдает документы и переводит платеж поставщику. Действия каждого банка записываются здесь с его номером."),
  // against payment, or against acceptance: the documents released on the bill accepted, paid when it falls due (URC 522 Art. 7)
  dp: b("The importer's bank agrees to handle the collection, and the supplier's documents go to it with the supplier's collection instruction once the last one is in. The bank presents them to the importer with the amount due: the importer opens them here and pays, or says why not. The bank then releases the documents and sends the payment to the supplier. What each bank does is recorded here with its reference.",
    "يقبل بنك المستورد التحصيل، وتُرسل إليه مستندات المورد مع تعليمات التحصيل منه بعد ورود آخرها. ويقدّمها البنك إلى المستورد مع المبلغ المستحق، فيفتحها المستورد هنا ويسدّد، أو يذكر سبب عدم ذلك. ثم يفرج البنك عن المستندات ويحوّل السداد إلى المورد. ويُسجَّل هنا ما يفعله كل بنك بمرجعه.", "Банк импортера соглашается вести инкассо, и документы поставщика поступают в него с инкассовым поручением поставщика после последнего документа. Банк предъявляет их импортеру с суммой к оплате: импортер открывает их здесь и платит или указывает причину отказа. Затем банк выдает документы и переводит платеж поставщику. Действия каждого банка записываются здесь с его номером."),
  da: b("The importer's bank agrees to handle the collection, and the supplier's documents go to it with the supplier's collection instruction once the last one is in. The bank presents them to the importer with the bill of exchange to accept: the importer opens them here and accepts it, or says why not. The bank then releases the documents; the importer pays the bill when it falls due, and the bank sends the payment to the supplier. What each bank does is recorded here with its reference.",
    "يقبل بنك المستورد التحصيل، وتُرسل إليه مستندات المورد مع تعليمات التحصيل منه بعد ورود آخرها. ويقدّمها البنك إلى المستورد مع الكمبيالة لقبولها، فيفتحها المستورد هنا ويقبلها، أو يذكر سبب عدم ذلك. ثم يفرج البنك عن المستندات، ويسدّد المستورد الكمبيالة في تاريخ استحقاقها، ويحوّل البنك السداد إلى المورد. ويُسجَّل هنا ما يفعله كل بنك بمرجعه.", "Банк импортера соглашается вести инкассо, и документы поставщика поступают в него с инкассовым поручением поставщика после последнего документа. Банк предъявляет их импортеру с переводным векселем для акцепта: импортер открывает их здесь и акцептует вексель или указывает причину отказа. Затем банк выдает документы; импортер оплачивает вексель в срок, и банк переводит платеж поставщику. Действия каждого банка записываются здесь с его номером."),
};
/** The supplier's documents under a credit: worded as the credit says, due by the last day to present them under it. */
const SUPPLIER_CREDIT = b("The supplier makes the invoice and the other documents the credit calls for as the credit words them, and sends them as they are ready, by the last day to present them under the credit (sooner where customs needs them before arrival). Each is checked against the others, and against the credit, as it arrives.", "يُعدّ المورد الفاتورة والمستندات الأخرى التي يطلبها الاعتماد وفق صيغته، ويرسلها عند جاهزيتها، في موعد أقصاه آخر يوم لتقديمها بموجب الاعتماد (أو قبله إن احتاجتها الجمارك قبل الوصول)، ويُطابَق كل منها مع البقية ومع الاعتماد فور وصوله.", "Поставщик составляет инвойс и другие требуемые аккредитивом документы в формулировках аккредитива и направляет их по готовности, не позднее последнего дня представления по аккредитиву (раньше, если таможне они нужны до прибытия). Каждый сверяется с другими и с аккредитивом по мере поступления.");
/** On a file opened once the goods had shipped: the supplier's documents are for goods on their way. */
const SUPPLIER_SHIPPED = b("The goods have shipped: the supplier sends the invoice it made for them, with the packing list and certificates the file asks for. Each is checked against the others as it arrives.", "شُحنت البضاعة: يرسل المورد الفاتورة التي أعدّها لها مع قائمة التعبئة والشهادات التي يطلبها الملف، ويُطابَق كل منها مع البقية فور وصوله.", "Товары отгружены: поставщик направляет составленный на них инвойс вместе с упаковочным листом и сертификатами, которых требует досье. Каждый сверяется с другими по мере поступления.");
/** By sea on a paper bill, where the original the delivery order is issued against comes from: the importer's bank, through the banks; else by courier from the shipper. */
const ARRIVAL_BANKS = b("When the goods arrive, the shipping agent issues the delivery order once its charges are paid and an original bill of lading is handed over: the importer's bank releases the originals against payment or acceptance, or its shipping guarantee stands in for one until then.", "عند وصول البضاعة يصدر الوكيل الملاحي إذن التسليم بعد دفع رسومه وتسليمه أصل سند الشحن: يفرج بنك المستورد عن الأصول مقابل السداد أو القبول، أو يقوم ضمانه الملاحي مقامها إلى حينه.", "Когда товары прибывают, морской агент выдает деливери-ордер после оплаты его сборов и передачи оригинала коносамента: банк импортера выдает оригиналы против оплаты или акцепта, а до этого их может заменить его гарантия на выдачу груза.");
const ARRIVAL_COURIER = b("When the goods arrive, the shipping agent issues the delivery order once its charges are paid and an original bill of lading is handed over: the shipper sends the originals by courier, and one is handed in, endorsed by the importer.", "عند وصول البضاعة يصدر الوكيل الملاحي إذن التسليم بعد دفع رسومه وتسليمه أصل سند الشحن: يرسل الشاحن الأصول بالبريد السريع، ويُسلَّم أحدها مظهّراً من المستورد.", "Когда товары прибывают, морской агент выдает деливери-ордер после оплаты его сборов и передачи оригинала коносамента: грузоотправитель направляет оригиналы курьером, и один из них, индоссированный импортером, передается агенту.");
/** The broker's appointment where another party arranges the clearance: it names the brokerage; one the importer
 * appointed already takes the shipment under that appointment, one new to it the importer appoints first. */
const PAPERS_ARRANGED: Record<ClearanceBy, Bi> = {
  forwarder: b("The forwarder arranges the clearance and names the brokerage; your appointment of it covers the shipment (one new to you, you appoint in Sila first), and the broker accepts the shipment. Your company's own papers are on your account; customs and your broker use them from there.", "يتولى وكيل الشحن ترتيب التخليص ويسمّي مكتب التخليص، ويغطّي تفويضكم له الشحنة (ومكتب جديد عليكم تفوّضونه في صلة أولاً)، ويقبل المخلّص الشحنة. أوراق شركتكم في حسابكم، وتستخدمها الجمارك ومخلّصكم من هناك.", "Экспедитор организует таможенное оформление и указывает таможенного представителя; ваше назначение представителя охватывает поставку (нового для вас вы сначала назначаете в Sila), и таможенный представитель принимает поставку. Документы вашей компании хранятся в вашей учетной записи; таможня и ваш таможенный представитель используют их оттуда."),
  line: b("The shipping line or its agent arranges the clearance and names the brokerage; your appointment of it covers the shipment (one new to you, you appoint in Sila first), and the broker accepts the shipment. Your company's own papers are on your account; customs and your broker use them from there.", "يتولى الخط الملاحي أو وكيله ترتيب التخليص ويسمّي مكتب التخليص، ويغطّي تفويضكم له الشحنة (ومكتب جديد عليكم تفوّضونه في صلة أولاً)، ويقبل المخلّص الشحنة. أوراق شركتكم في حسابكم، وتستخدمها الجمارك ومخلّصكم من هناك.", "Судоходная линия или ее агент организует таможенное оформление и указывает таможенного представителя; ваше назначение представителя охватывает поставку (нового для вас вы сначала назначаете в Sila), и таможенный представитель принимает поставку. Документы вашей компании хранятся в вашей учетной записи; таможня и ваш таможенный представитель используют их оттуда."),
  supplier: b("The supplier arranges the clearance and names the brokerage; your appointment of it covers the shipment (one new to you, you appoint in Sila first), and the broker accepts the shipment. Your company's own papers are on your account; customs and your broker use them from there.", "يتولى المورد ترتيب التخليص ويسمّي مكتب التخليص، ويغطّي تفويضكم له الشحنة (ومكتب جديد عليكم تفوّضونه في صلة أولاً)، ويقبل المخلّص الشحنة. أوراق شركتكم في حسابكم، وتستخدمها الجمارك ومخلّصكم من هناك.", "Поставщик организует таможенное оформление и указывает таможенного представителя; ваше назначение представителя охватывает поставку (нового для вас вы сначала назначаете в Sila), и таможенный представитель принимает поставку. Документы вашей компании хранятся в вашей учетной записи; таможня и ваш таможенный представитель используют их оттуда."),
};
/** The importer's bank financing the payment, as asked: decided by the bank under its own reference. */
const FINANCED: Record<Financing, Bi> = {
  trust_receipt: b("The importer asked its bank for an import loan against a trust receipt: the bank decides it under its own reference, and releases the documents against the trust receipt.", "طلب المستورد من بنكه قرض استيراد مقابل إيصال أمانة: يقرّره البنك بمرجعه، ويفرج عن المستندات مقابل إيصال الأمانة.", "Импортер попросил свой банк о кредите на импорт под трастовую расписку: банк принимает решение под своим номером и выдает документы под трастовую расписку."),
  murabaha: b("The importer asked its bank to finance it by Murabaha: the bank decides it under its own reference, and sells the goods to the importer before it releases the documents.", "طلب المستورد من بنكه تمويلها بالمرابحة: يقرّره البنك بمرجعه، ويبيع البضاعة للمستورد قبل الإفراج عن المستندات.", "Импортер попросил банк о финансировании по мурабахе: банк принимает решение под своим номером и продает товары импортеру до выдачи документов."),
};
/** A step's name on a file, by its mode (a sea waybill named as one) and how it is paid for. */
export const stepTitle = (s: Pick<Shipment, "mode" | "billKind" | "payment"> & Partial<Pick<Shipment, "multimodal">>, k: StepKey) => (k === "payment" && s.payment === "cad" && COLLECTION.title)
  || (s.multimodal && k === "shipping" && MULTIMODAL.title) || (s.billKind === "swb" && k === "shipping" && STEP[k].swb) || STEP[k][s.mode] || STEP[k].title;
/**
 * What happens in a step on a file, by its mode and its bill (a sea waybill has no original to hand over, an eBL is
 * surrendered in Sila, a paper bill's originals come through the banks or by courier), how it is paid for (a credit's
 * documents due by its presentation date) and financed, who arranges the clearance, and
 * whether the goods had shipped when the file was opened.
 */
export function stepDetail(s: Pick<Shipment, "mode" | "billKind" | "originals" | "payment"> & Partial<Pick<Shipment, "financing" | "clearance" | "shippedAtOpening" | "collection" | "multimodal">>, k: StepKey, agent?: Bi): Bi {
  const banks = s.payment === "lc" || s.payment === "cad";
  const base = (k === "payment" && s.payment === "cad" && ((s.collection && COLLECTION[s.collection]) || COLLECTION.detail)) || (k === "proforma" && s.payment === "advance" && PROFORMA_ADVANCE) || (k === "proforma" && s.payment === "cad" && PROFORMA_COLLECTION) || (k === "proforma" && s.payment === "open" && PROFORMA_DEAL)
    || (k === "papers" && clearanceOf(s) && PAPERS_ARRANGED[clearanceRole(s)!]) || (k === "shipping" && s.multimodal && MULTIMODAL.detail)
    || (k === "supplier" && openedShipped(s) && SUPPLIER_SHIPPED) || (k === "supplier" && s.payment === "lc" && SUPPLIER_CREDIT)
    || (s.mode === "sea" && k === "arrival" && ((s.billKind === "swb" && STEP[k].swb) || (telexRelease(s) && STEP[k].telex) || (s.billKind === "paper" && (banks ? ARRIVAL_BANKS : ARRIVAL_COURIER)) || (s.billKind === "ebl" && STEP[k].ebl)))
    || STEP[k].detailBy?.[s.mode] || STEP[k].detail;
  const financed = k === "payment" && financingOf(s) ? FINANCED[financingKind(s)!] : undefined;
  // (the agent that issues the delivery order as the file's bill makes it, where it isn't the carrier's: under a
  // forwarder's house bill, the forwarder's agent at the port; run I, D388)
  const by = modeTerms(s.mode).theAgent, said = agent && agent.en !== by.en ? { en: base.en.split(by.en).join(agent.en), ar: base.ar.split(by.ar).join(agent.ar), ru: ruOf(base).split(ruOf(by)).join(ruOf(agent)) } : base;
  return financed ? { en: `${said.en} ${financed.en}`, ar: `${said.ar} ${financed.ar}`, ru: `${ruOf(said)} ${ruOf(financed)}` } : said;
}
