import { type Bi, listIn, ruOf, upperFirst } from "../i18n";
import { homeAt, homeDay } from "../format";
import { triggerText } from "./regulation/words";
import { AGENT_ISSUES, cmpDate, declarationOf, declStage, dueOf, fromFiling, hasArrived, isActionable, isDeclared, isOpen, issuerOf, orderOf, preparable, UNNAMED_AGENT, withinUnion } from "./engine";
import { agencyNames, agencyRef } from "./tariff";
import { CARRIAGE_TYPES, carriagePaper, GOODS, MODE, onByRail, PERMIT_DOCS, POSTS } from "./catalog";
import { msg, renderBi } from "./msg";
import { modeTerms, ON_BY_RAIL } from "./mode-words";
import type { BankSet, ChecklistItem, ClearanceBy, Doc, DocType, Financing, Mode, Rule, Shipment } from "./types";
import { throughBanks } from "./types";
import { advancePending, BEFORE_PAYMENT, bankOpen, docsWithBank, proformaPending } from "./bank";
import { choicesOf, holds, ORDERS } from "./workflow/flows";
import { telexRelease } from "./bills";
import { askedByBank, isRequested, rowDocId } from "./rows";
import { brokerAskedOn, brokerAwaited, clearanceOf, clearanceRole, dealBehind, openedShipped, orderAnswer } from "./stage";
import { actsOf, advanceReceivedOf, bankReleaseOf, financingKind, financingOf, presentedOn, releasedToImporter, replacementOf } from "./money";

const b = (en: string, ru?: string): Bi => ({ en, ru });

export type StepKey = "papers" | "order" | "proforma" | "credit" | "advance" | "supplier" | "asked" | "approvals" | "shipping" | "payment" | "arrival" | "declaration" | "taxes";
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
const PAPERS: DocType[] = ["MANDATE", "CONTRACT", "TAXAPP", "STATFORM"];
const APPROVALS: DocType[] = PERMIT_DOCS;
/** the payment's own documents: a letter of credit */
const CREDIT: DocType[] = ["PROFORMA", "LC"];
/** An approval from another agency: applied for, sometimes inspected or sampled, then a certificate. */
export const isApproval = (t: DocType) => APPROVALS.includes(t);
/** The agency that grants each approval. */
export const AGENCY: Partial<Record<DocType, Bi>> = {
  COC: b("an accredited certification body (Rosaccreditation's register)", "аккредитованный орган по сертификации (реестр Росаккредитации)"),
  TYPE: b("an accredited certification body (type approval) or a testing laboratory (certificate of the construction's safety)", "аккредитованный орган по сертификации (ОТТС) или испытательная лаборатория (СБКТС)"),
  IMPPERMIT: b("Rosselkhoznadzor", "Россельхознадзор"),
  REGCERT: b("Roszdravnadzor", "Росздравнадзор"),
};
/** Who grants an approval: the bodies the ТН ВЭД line's requirements name for the goods, or the usual one for its type. */
export function agencyOf(it: Pick<ChecklistItem, "type" | "agencies">): Bi | undefined {
  if (it.agencies?.length) {
    // one body's departments named once: "the Ministry of Health (drug registration and radiation protection)", not
    // the ministry three times over
    const groups = new Map<string, { base: Bi; en: string[]; all: Bi[] }>();
    for (const n of it.agencies.map(agencyRef)) {
      const m = /^(.*?)\s*\((.+)\)$/.exec(n.en), key = m ? m[1] : n.en;
      const g = groups.get(key) ?? { base: { en: key, ru: ruOf(n).replace(/\s*\(.+\)$/, "") }, en: [], all: [] };
      g.all.push(n);
      if (m) g.en.push(m[2]); else g.base = { en: key, ru: ruOf(n) };
      groups.set(key, g);
    }
    const and = (xs: string[]) => listIn(xs, "en");
    // a body named once stays as the tariff names it ("the Federal Service for Surveillance on Consumer Rights Protection and Human Wellbeing (Rospotrebnadzor)")
    const names = [...groups.values()].map((g) => (g.all.length === 1 ? g.all[0] : g.en.length ? { en: `${g.base.en} (${and(g.en)})`, ru: `${ruOf(g.base)} (${and(g.en)})` } : g.base));
    return { en: listIn(names.map((n) => n.en), "en"), ru: listIn(names.map((n) => ruOf(n)), "ru") };
  }
  return AGENCY[it.type];
}
/** When a rule applies, in words: transport, origin and terms, then the goods (the tariff's agencies, and the type of goods until the codes are known). */
export function whenOf(r: Rule): Bi {
  const w = r.when;
  const list = (xs: string[], lang: "en") => listIn(xs, lang, { or: true });
  const goodsEn = [
    w.agencies?.length ? `released by ${list(agencyNames(w.agencies).map((a) => a.en), "en")}` : "",
    w.hs?.length ? `under ${listIn(w.hs, "en", { and: false })}` : "",
    w.conformity ? "on Minpromtorg's conformity list" : "",
  ].filter(Boolean);
  const goodsRu = [
    w.agencies?.length ? `под контролем: ${listIn(agencyNames(w.agencies).map((a) => ruOf(a)), "ru", { or: true })}` : "",
    w.hs?.length ? `по кодам ${listIn(w.hs, "ru", { and: false })}` : "",
    w.conformity ? "из перечня Минпромторга по оценке соответствия" : "",
  ].filter(Boolean);
  // the trigger names the goods in its own words ("Lines the tariff…", "товары видов СИТЕС…"): it stands beside "Goods …", not under it
  const trig = w.trigger ? triggerText(w.trigger) : undefined;
  const scopeEn = [goodsEn.length ? `Goods ${listIn(goodsEn, "en", { or: true })}` : "", trig ? upperFirst(trig.en) : ""].filter(Boolean);
  const scopeRu = [goodsRu.length ? `Товары ${goodsRu.join(" или ")}` : "", trig ? upperFirst(ruOf(trig)) : ""].filter(Boolean);
  const before = w.goods?.length ? { en: w.goods.map((g) => GOODS[g].name.en).join(" / "), ru: w.goods.map((g) => ruOf(GOODS[g].name)).join(" / ") } : undefined;
  const en = [
    w.modes?.map((m) => MODE[m].en).join(" / "),
    w.origin === "developing" ? "Goods of a developing country (tariff preferences)" : w.origin === "least" ? "Goods of a least developed country (tariff preferences)" : w.origin === "other" ? "Goods of a country outside the tariff preferences" : "",
    w.incoterms?.join(" / "),
    scopeEn.length ? `${listIn(scopeEn, "en", { or: true })}${before ? ` (before the codes are known: ${before.en})` : ""}` : before?.en,
  ].filter(Boolean).join(" · ");
  const ru = [
    w.modes?.map((m) => ruOf(MODE[m])).join(" / "),
    w.origin === "developing" ? "Товары развивающейся страны (тарифные преференции)" : w.origin === "least" ? "Товары наименее развитой страны (тарифные преференции)" : w.origin === "other" ? "Товары страны вне тарифных преференций" : "",
    w.incoterms?.join(" / "),
    scopeRu.length ? `${listIn(scopeRu, "ru", { or: true })}${before ? ` (до определения кодов: ${before.ru})` : ""}` : before?.ru,
  ].filter(Boolean).join(" · ");
  return en ? { en, ru } : b("Every import", "Любой ввоз");
}
/** what the carrier's agent gives on arrival: the delivery order, the journey's temperature records, the master's report on live animals */
const ARRIVAL: DocType[] = AGENT_ISSUES;
/**
 * Where a document falls in the import's order (stepsOf): of two with no due date, the earlier step's comes first. The
 * supplier's proforma comes first, then the permits the goods need before they ship (Rosselkhoznadzor's import permit is applied
 * for with the proforma: the importer's order of work, never a bank's rule: UCP 600 Art. 4, 5), then the credit. The broker's appointment is due before
 * the declaration: of two due the same day, it comes last, as in the steps. The bill of exchange is drawn once the goods
 * are shipped, with the transport document, and goes with the documents for collection (URC 522 Art. 2): after the
 * transport document (run C, D347).
 */
export const stepRank = (i: Pick<ChecklistItem, "type"> & Partial<Pick<ChecklistItem, "addedBy" | "due" | "rule">>): number =>
  PAPERS.includes(i.type) ? 8 : i.type === "PROFORMA" ? 1 : APPROVALS.includes(i.type) && i.due === "before_shipping" ? 2
    : CREDIT.includes(i.type) || askedByBank(i) ? 3 : APPROVALS.includes(i.type) ? 5 : carriageRow({}, i) ? 6 : i.type === "BOE" ? 6.5 : ARRIVAL.includes(i.type) ? 7 : 4;
/**
 * The order a party sends its documents in, the one its next step and its list both follow: the earliest deadline
 * first, one not known yet (its dates aren't) last; at the same date, by step; at the same step, the commercial invoice
 * first (it says whether the packing list and the certificate of origin are still asked, ТК ЕАЭС ст. 108).
 * A list that put the CMR, due before arrival, among documents due before shipping read apart from the step above it
 * (manual run 6, M84).
 */
export const byDue = (a: ChecklistItem, b: ChecklistItem) => cmpDate(dueOf(a), dueOf(b)) || stepRank(a) - stepRank(b) || Number(b.type === "INV") - Number(a.type === "INV");

/**
 * The import as a sequence of steps, worked out from the file: the supplier's documents, approvals from Russian
 * authorities, loading, arrival and the delivery order, the broker's appointment, and the declaration, Sila's last step
 * (the duty, customs' check, the release and the port follow in the systems that own them), in the order the trade runs
 * the file's own choices in (arranged). Several steps can be under way at once (the supplier's documents and an
 * approval, say). With the file's documents (`docs`), a finished step is dated by when it finished.
 */
/**
 * A row of the carriage's, in the loading step: the transport document, the freight invoice issued with the booking, the
 * transit declaration a multimodal bill's goods move under from the border, and the carrier's own papers, whoever
 * contracts the carriage owes them (its vehicle's documents, its TIR carnet, its contracts, the transit declaration it
 * runs inland under: catalog.ts carriagePaper). Never among the supplier's documents (the real shipments' run of 1 January
 * 2027: «Документы поставщика», by the supplier and the importer, with the truck's papers in it). The steps' dates and the
 * act table's steps both read it (acts.ts stageOfRow).
 */
export const carriageRow = (s: Pick<Shipment, "multimodal">, i: Pick<ChecklistItem, "type"> & { rule?: string }) =>
  CARRIAGE_TYPES.includes(i.type) || i.type === "FREIGHT" || (i.type === "ENTRYDECL" && !!s.multimodal) || carriagePaper(i);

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
  const carriage = (i: ChecklistItem) => carriageRow(s, i);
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
  // exporting country's certificate has to meet the permit's conditions before the goods leave (EAEU Agricultural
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
    ...(s.exporter && !dealBehind(s) ? [{ key: "order" as const, who: [s.exporter], items: [], state: filed || orderAnswer(s) === "accepted" ? "done" as const : "now" as const, when: orderAnswer(s) === "accepted" ? answer?.at : undefined, since: s.createdAt }] : []),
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
  if (throughBanks(s)) {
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
  // (goods of the Union: no broker; the importer's заявление о ввозе to the tax authority, with its contract, instead)
  const union = withinUnion(s);
  steps.push({ key: union ? "taxes" : "papers", who: !s.broker && brokerAwaited(s) && brokerAskedOn(s) ? [brokerAwaited(s)!] : [s.importer], items: papers, state: docState(papers), when: firstDue(papers) });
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
  // (goods of the Union are declared to no customs: no declaration step)
  if (!union) arranged.push(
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
  // never at its midnight. The day is read as every date rule reads it, its Moscow day (arrival.ts, format.ts homeDay),
  // whatever form it is kept in: a bare date (run H, D380: "Loading and the sea waybill" above the order's acceptance)
  // or the start of Moscow's day a date field sends (manual run 2, 15 November: the same, on the broker's file))
  const byDay = (x: Step, t: string) => /^\d{4}-\d{2}-\d{2}$/.test(t) || (x.key === "shipping" && t === s.etd) || (x.key === "arrival" && t === s.eta);
  const instant = (x: Step, t: string) => Date.parse(byDay(x, t) ? homeAt(homeDay(t), "23:59") : t);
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
export const STEP: Record<StepKey, { title: Bi; sea?: Bi; air?: Bi; land?: Bi; rail?: Bi; swb?: Bi; telex?: Bi; paper?: Bi; ebl?: Bi; detail: Bi; detailBy?: Partial<Record<Mode, Bi>> }> = {
  order: {
    // (the step is the supplier's, "By" it: named for its act, the order's acceptance, never "The purchase order", which
    // read as the supplier's own order, run F, 10 November)
    title: b("Order acceptance", "Принятие заказа"),
    detail: b("The supplier reads the order and accepts it, or declines it with its reason. Once it accepts, its proforma invoice follows.", "Поставщик рассматривает заказ и принимает его или отклоняет, указав причину. Приняв заказ, он выставляет проформу-инвойс."),
  },
  papers: {
    // (the step is the broker's, "By" it, and its one row is the appointment: named for the party, never the row's own
    // name, which read twice on the importer's file, run H, 10 November)
    title: b("The customs broker", "Таможенный представитель"),
    detail: b("Your appointment of your broker, signed once in Sila, covers this shipment; the broker accepts the shipment. Your company's own papers are on your account; customs and your broker use them from there.", "Договор с таможенным представителем подписывается в Sila один раз и действует для этой поставки; представитель принимает ее в работу. Для декларации вы представляете внешнеторговый контракт со спецификацией на эти товары (при сумме от 3 млн руб. — с УНК). Документы вашей компании хранятся в вашей учетной записи: таможенный представитель и таможня берут их оттуда."),
  },
  proforma: {
    title: b("The proforma invoice", "Проформа-инвойс"),
    detail: b("Once the supplier accepts the order, its proforma invoice comes first: the goods, the price, the terms and the supplier's bank. The import permit the goods need is applied for with it, then the letter of credit.", "Приняв заказ, поставщик выставляет проформу-инвойс: товары, цена, условия поставки и банк поставщика. На ее основании оформляется разрешение на ввоз, если оно нужно товарам, а затем аккредитив."),
  },
  credit: {
    title: b("The letter of credit", "Аккредитив"),
    detail: b("Once the supplier accepts the order, its proforma invoice comes first: the importer applies to its bank for the credit with it, and with the import permit where the goods need one. Once the bank issues the credit, the supplier ships and presents its documents under it, and the banks examine them.", "Приняв заказ, поставщик выставляет проформу-инвойс. На ее основании импортер подает в свой банк заявление на открытие аккредитива, а при необходимости оформляет разрешение на ввоз. После открытия аккредитива поставщик отгружает товары и представляет документы по аккредитиву, а банки их проверяют."),
  },
  advance: {
    title: b("Payment in advance", "Авансовый платеж"),
    detail: b("Once the supplier accepts the order, its proforma invoice comes first, with the product's own papers, and the import permit the goods need is applied for with it. The importer then pays against it through its bank and uploads the transfer confirmation; once the money reaches the supplier, it confirms here, then makes and ships the goods.", "Приняв заказ, поставщик выставляет проформу-инвойс вместе с документами на продукцию; на ее основании оформляется разрешение на ввоз, если оно нужно товарам. Затем импортер оплачивает проформу через свой банк и загружает подтверждение перевода; получив деньги, поставщик подтверждает это здесь, изготавливает и отгружает товары."),
  },
  supplier: {
    title: b("The supplier's documents", "Документы поставщика"),
    detail: b("The supplier sends its invoice before the goods ship, with the packing list and certificates the file asks for; an invoice that gives each line's packages and gross and net weight stands for the packing list. Each is checked against the others as it arrives.", "Поставщик направляет инвойс до отгрузки вместе с упаковочным листом и сертификатами, которые требуются по досье; если в инвойсе по каждой позиции указаны места, вес брутто и нетто, упаковочный лист не нужен. Каждый документ при поступлении сверяется с остальными."),
  },
  asked: {
    title: b("Documents the parties asked for", "Документы, запрошенные сторонами"),
    detail: b("Documents a company on the file asked another for, beyond what the rules ask: each goes to whoever asked for it, and none holds up the declaration.", "Документы, которые одна компания запросила у другой сверх требований правил: каждый направляется тому, кто его запросил, и ни один из них не задерживает декларацию."),
  },
  approvals: {
    title: b("Permits and approvals", "Разрешения и одобрения"),
    // (each one the goods' codes call for is the step's own row: no example of one the file may not need)
    detail: b("The permits and approvals the goods' codes call for before they ship or are declared, each listed in this step. The agencies' release of the goods follows the declaration, in their own systems.", "Разрешения и одобрения, которых требуют коды товаров до отгрузки или декларирования; каждое указано в этом шаге. Контролирующие органы проверяют товары после подачи декларации, в своих системах."),
  },
  shipping: {
    title: b("Loading", "Погрузка"),
    sea: b("Loading and the bill of lading", "Погрузка и коносамент"),
    swb: b("Loading and the sea waybill", "Погрузка и морская накладная"),
    air: b("The flight and the air waybill", "Рейс и авиагрузовая накладная"),
    land: b("Loading and the CMR note", "Погрузка и накладная CMR"),
    detail: b("When the goods are loaded, the transport document is issued and comes into the file.", "При погрузке перевозчик выдает транспортный документ, и он поступает в досье."),
  },
  payment: {
    title: b("Payment under the letter of credit", "Оплата по аккредитиву"),
    detail: b("The documents the credit calls for reach the importer's bank as they come into the file, and are presented to it with the last one, after the goods ship (within the last day the credit allows). The bank checks them against the credit within five banking days: if they comply, it pays the supplier and charges the importer; if not, it asks the importer whether to accept them anyway. The decision is the bank's, recorded here with its reference.", "Документы, предусмотренные аккредитивом, поступают в банк импортера по мере появления в досье и представляются вместе с последним из них — после отгрузки, не позднее последнего дня представления по аккредитиву. Банк проверяет их на соответствие условиям аккредитива в течение пяти банковских дней: если документы соответствуют, он платит поставщику и списывает средства со счета импортера; если нет — запрашивает у импортера согласие принять их с расхождениями. Решение принимает банк, оно записывается здесь с номером банка."),
  },
  arrival: {
    title: b("Arrival and the delivery order", "Прибытие и деливери-ордер"),
    // (by road no delivery order is issued and no shipping agent acts: the truck reaches the border post)
    land: b("Arrival at the border", "Прибытие на границу"),
    air: b("Arrival by air", "Прибытие самолетом"),
    rail: b("Arrival at the station of destination", "Прибытие на станцию назначения"),
    detailBy: {
      land: b("The truck reaches the road crossing with its documents. The preliminary information, and the declaration where it was filed, are in before it arrives, so customs and the agencies check the goods there and release them.", "Грузовик прибывает в пункт пропуска с документами. Предварительная информация и декларация поданы до прибытия, поэтому таможня и контролирующие органы проверяют товары на месте и выпускают их."),
      air: b("When the flight lands, the goods go to the airport's temporary storage warehouse. The consignee the air waybill names takes them there on paying the charges due, once customs has released them.", "Когда рейс приземляется, товары помещаются на склад временного хранения аэропорта. Получатель, названный в авианакладной, забирает их там после оплаты причитающихся платежей и выпуска товаров таможней."),
      rail: b("When the wagons reach the station of destination, the railway hands the goods over to the consignee the consignment note names, once the charges are paid and the note is presented.", "Когда вагоны прибывают на станцию назначения, железная дорога выдает груз получателю, названному в накладной, после оплаты провозных платежей и предъявления накладной."),
    },
    // (the sea's: every other mode has its own above)
    detail: b("When the goods arrive, the shipping agent issues the delivery order once its charges are paid and the original bill of lading, or the electronic one, is handed over.", "Когда товары прибывают, морской агент выдает деливери-ордер после оплаты его сборов и передачи оригинала коносамента или электронного коносамента."),
    swb: b("When the goods arrive, the shipping agent issues the delivery order to the consignee the sea waybill names once its charges are paid: no original to hand over.", "Когда товары прибывают, морской агент выдает деливери-ордер грузополучателю, названному в морской накладной, после оплаты его сборов: передавать оригинал не нужно."),
    ebl: b("When the goods arrive, the shipping agent issues the delivery order once its charges are paid and the eBL is surrendered for delivery.", "Когда товары прибывают, морской агент выдает деливери-ордер после оплаты его сборов и сдачи электронного коносамента для выдачи груза."),
    telex: b("When the goods arrive, the shipping agent issues the delivery order once its charges are paid: the bill was surrendered at origin (telex release), so no original is handed over.", "Когда товары прибывают, морской агент выдает деливери-ордер после оплаты его сборов: коносамент сдан в месте отправления (телекс-релиз), поэтому оригинал не передается."),
  },
  taxes: {
    title: b("Indirect taxes", "Косвенные налоги"),
    detail: b("Goods of the Union move from another member state without a customs declaration and without duty. You pay the import VAT to your tax authority and file the application for the import of goods with your VAT return, by the 20th of the month after you take the goods on your books (EAEU Treaty, Annex 18, paras 13, 19 and 20).",
      "Товары Союза перемещаются из другого государства-члена без таможенного декларирования и без пошлины. Вы уплачиваете НДС в свой налоговый орган и подаете заявление о ввозе товаров вместе с налоговой декларацией до 20-го числа месяца, следующего за месяцем принятия товаров на учет (Договор о ЕАЭС, приложение № 18, пп. 13, 19, 20)."),
  },
  declaration: {
    title: b("The customs declaration", "Таможенная декларация"),
    land: b("Preliminary information and the customs declaration", "Предварительная информация и декларация на товары"),
    detailBy: {
      land: b("The carrier or the broker sends the preliminary information on the goods before the truck reaches the border (EAEU Customs Code, Art. 11). The broker prepares the declaration from the checked documents, the authorised signatory approves it, and it is filed in the customs system, before the goods arrive if it will (Art. 114); customs releases them once they have (Art. 119).",
        "Перевозчик или таможенный представитель направляет предварительную информацию о товарах до прибытия грузовика на границу (ТК ЕАЭС, ст. 11). Таможенный представитель готовит декларацию на товары по проверенным документам, уполномоченное лицо ее подписывает, и она подается в таможенную систему, в том числе до прибытия товаров (ст. 114); таможня выпускает товары после их прибытия (ст. 119)."),
      rail: b("The broker prepares the declaration from the checked documents as soon as they are in. The authorised signatory approves it and it is filed in the customs system, before the train arrives if it will (EAEU Customs Code, Art. 114); customs releases the goods once they have arrived (Art. 119). The railway then hands them to the consignee the consignment note names.",
        "Таможенный представитель готовит декларацию на товары по проверенным документам, как только они поступили. Уполномоченное лицо ее подписывает, и она подается в таможенную систему, в том числе до прибытия поезда (ТК ЕАЭС, ст. 114); таможня выпускает товары после их прибытия (ст. 119). Затем железная дорога выдает их получателю, названному в накладной."),
      air: b("The broker prepares the declaration from the checked documents as soon as they are in. The authorised signatory approves it and it is filed in the customs system, before the flight lands if it will (EAEU Customs Code, Art. 114); customs releases the goods once they have arrived (Art. 119). The airport's temporary storage warehouse then hands them to the consignee the air waybill names.",
        "Таможенный представитель готовит декларацию на товары по проверенным документам, как только они поступили. Уполномоченное лицо ее подписывает, и она подается в таможенную систему, в том числе до прибытия рейса (ТК ЕАЭС, ст. 114); таможня выпускает товары после их прибытия (ст. 119). Затем склад временного хранения аэропорта выдает их получателю, названному в авианакладной."),
    },
    detail: b("The broker prepares the declaration from the checked documents as soon as they are in. The authorised signatory approves it and it is filed in the customs system, before the ship arrives if it will (EAEU Customs Code, Art. 114); customs releases the goods once they have arrived (Art. 119). The delivery order the shipping agent issues then collects them from the terminal.",
      "Таможенный представитель готовит декларацию на товары по проверенным документам, как только они поступили. Уполномоченное лицо ее подписывает, и она подается в таможенную систему, в том числе до прибытия судна (ТК ЕАЭС, ст. 114); таможня выпускает товары после их прибытия (ст. 119). Затем товары забирают с терминала по деливери-ордеру морского агента."),
  },
};

/** Paid in advance, the proforma is what the importer pays against: no credit, and the bank is the importer's own business. */
const PROFORMA_ADVANCE = b("Once the supplier accepts the order, its proforma invoice comes first: the goods, the price, the terms and where to pay. The import permit the goods need is applied for with it, then the payment.", "Приняв заказ, поставщик выставляет проформу-инвойс: товары, цена, условия поставки и реквизиты для оплаты. На ее основании оформляется разрешение на ввоз, если оно нужно товарам, затем производится платеж.");
/** By collection or on open account, the proforma is the deal's: no credit, no payment before shipping. */
const PROFORMA_DEAL = b("Once the supplier accepts the order, its proforma invoice comes first: the goods, the price, the Incoterm and the payment term. Its shipping documents follow it.", "Приняв заказ, поставщик выставляет проформу-инвойс: товары, цена, условия поставки и условия оплаты. Затем он направляет отгрузочные документы.");
const PROFORMA_COLLECTION_TITLE = b("The proforma invoice and the collecting bank", "Проформа-инвойс и банк по инкассо");
const PROFORMA_COLLECTION = b("Once the supplier accepts the order, its proforma invoice comes first: the goods, the price, the Incoterm and the payment term, documents through the importer's bank. Its shipping documents and its collection instruction follow it.", "Приняв заказ, поставщик выставляет проформу-инвойс: товары, цена, условия поставки и условия оплаты — расчет через банк импортера. Затем он направляет отгрузочные документы и инкассовое поручение.");
/** Under a collection the banks pass the documents on against payment: no credit, no examination. */
/** By road under one multimodal bill from origin: the forwarder carries the goods by sea and on by truck. */
const MULTIMODAL = {
  title: b("Carriage and the multimodal bill of lading", "Перевозка и мультимодальный коносамент"),
  // (to a post at the crossing; to one inland the goods move on under customs transit: stepDetail, by the post)
};
const COLLECTION = {
  title: b("Payment under the documentary collection", "Оплата по документарному инкассо"),
  detail: b("The importer's bank agrees to handle the collection, and the supplier's documents go to it with the supplier's collection instruction once the last one is in. The bank presents them to the importer with the amount due: the importer opens them here and pays, or accepts a bill of exchange, or says why not. The bank then releases the documents and sends the payment to the supplier. What each bank does is recorded here with its reference.", "Банк импортера соглашается принять инкассо к исполнению; когда поступает последний документ, документы поставщика направляются в банк вместе с его инкассовым поручением. Банк предъявляет их импортеру с суммой к оплате: импортер открывает их здесь и платит, акцептует переводной вексель или указывает причину отказа. Затем банк выдает документы и переводит платеж поставщику. Действия каждого банка записываются здесь с номером банка."),
  // against payment, or against acceptance: the documents released on the bill accepted, paid when it falls due (URC 522 Art. 7)
  dp: b("The importer's bank agrees to handle the collection, and the supplier's documents go to it with the supplier's collection instruction once the last one is in. The bank presents them to the importer with the amount due: the importer opens them here and pays, or says why not. The bank then releases the documents and sends the payment to the supplier. What each bank does is recorded here with its reference.", "Банк импортера соглашается принять инкассо к исполнению; когда поступает последний документ, документы поставщика направляются в банк вместе с его инкассовым поручением. Банк предъявляет их импортеру с суммой к оплате: импортер открывает их здесь и платит или указывает причину отказа. Затем банк выдает документы и переводит платеж поставщику. Действия каждого банка записываются здесь с номером банка."),
  da: b("The importer's bank agrees to handle the collection, and the supplier's documents go to it with the supplier's collection instruction once the last one is in. The bank presents them to the importer with the bill of exchange to accept: the importer opens them here and accepts it, or says why not. The bank then releases the documents; the importer pays the bill when it falls due, and the bank sends the payment to the supplier. What each bank does is recorded here with its reference.", "Банк импортера соглашается принять инкассо к исполнению; когда поступает последний документ, документы поставщика направляются в банк вместе с его инкассовым поручением. Банк предъявляет их импортеру с переводным векселем для акцепта: импортер открывает их здесь и акцептует вексель или указывает причину отказа. Затем банк выдает документы; импортер оплачивает вексель в срок, и банк переводит платеж поставщику. Действия каждого банка записываются здесь с номером банка."),
};
/** The supplier's documents under a credit: worded as the credit says, due by the last day to present them under it. */
const SUPPLIER_CREDIT = b("The supplier makes the invoice and the other documents the credit calls for as the credit words them, and sends them as they are ready, by the last day to present them under the credit (sooner where customs needs them before arrival). Each is checked against the others, and against the credit, as it arrives.", "Поставщик составляет инвойс и другие требуемые аккредитивом документы в формулировках аккредитива и направляет их по готовности, не позднее последнего дня представления по аккредитиву (раньше, если таможне они нужны до прибытия). Каждый сверяется с другими и с аккредитивом по мере поступления.");
/** On a file opened once the goods had shipped: the supplier's documents are for goods on their way. */
const SUPPLIER_SHIPPED = b("The goods have shipped: the supplier sends the invoice it made for them, with the packing list and certificates the file asks for. Each is checked against the others as it arrives.", "Товары отгружены: поставщик направляет составленный на них инвойс вместе с упаковочным листом и сертификатами, которых требует досье. Каждый сверяется с другими по мере поступления.");
/** By sea on a paper bill, where the original the delivery order is issued against comes from: the importer's bank,
 * through the banks (process.arrival.banks, by the file's payment); else by courier from the shipper. */
const ARRIVAL_COURIER = b("When the goods arrive, the shipping agent issues the delivery order once its charges are paid and an original bill of lading is handed over: the shipper sends the originals by courier, and one is handed in, endorsed by the importer.", "Когда товары прибывают, морской агент выдает деливери-ордер после оплаты его сборов и передачи оригинала коносамента: грузоотправитель направляет оригиналы курьером, и один из них, индоссированный импортером, передается агенту.");
/** The broker's appointment where another party arranges the clearance: it names the brokerage; one the importer
 * appointed already takes the shipment under that appointment, one new to it the importer appoints first. */
const PAPERS_ARRANGED: Record<ClearanceBy, Bi> = {
  forwarder: b("The forwarder arranges the clearance and names the brokerage; your appointment of it covers the shipment (one new to you, you appoint in Sila first), and the broker accepts the shipment. Your company's own papers are on your account; customs and your broker use them from there.", "Экспедитор организует таможенное оформление и указывает таможенного представителя; ваш договор с представителем распространяется на эту поставку (с новым представителем вы сначала заключаете договор в Sila), и представитель принимает ее в работу. Документы вашей компании хранятся в вашей учетной записи: таможенный представитель и таможня берут их оттуда."),
  line: b("The shipping line or its agent arranges the clearance and names the brokerage; your appointment of it covers the shipment (one new to you, you appoint in Sila first), and the broker accepts the shipment. Your company's own papers are on your account; customs and your broker use them from there.", "Судоходная линия или ее агент организует таможенное оформление и указывает таможенного представителя; ваш договор с представителем распространяется на эту поставку (с новым представителем вы сначала заключаете договор в Sila), и представитель принимает ее в работу. Документы вашей компании хранятся в вашей учетной записи: таможенный представитель и таможня берут их оттуда."),
  supplier: b("The supplier arranges the clearance and names the brokerage; your appointment of it covers the shipment (one new to you, you appoint in Sila first), and the broker accepts the shipment. Your company's own papers are on your account; customs and your broker use them from there.", "Поставщик организует таможенное оформление и указывает таможенного представителя; ваш договор с представителем распространяется на эту поставку (с новым представителем вы сначала заключаете договор в Sila), и представитель принимает ее в работу. Документы вашей компании хранятся в вашей учетной записи: таможенный представитель и таможня берут их оттуда."),
};
/** The importer's bank financing the payment, as asked: decided by the bank under its own reference. */
const FINANCED: Record<Financing, Bi> = {
  trust_receipt: b("The importer asked its bank for an import loan (post-financing): the bank decides it under its own reference, pays for the documents from the loan and releases them once the importer signs its drawdown request.", "Импортер обратился в свой банк за импортным кредитом (постфинансирование): банк принимает решение под своим номером, оплачивает документы за счет кредита и выдает их после того, как импортер подпишет заявление на выдачу транша."),
};
/** A step's name on a file, by its mode (a sea waybill named as one) and how it is paid for. */
export const stepTitle = (s: Pick<Shipment, "mode" | "billKind" | "payment"> & Partial<Pick<Shipment, "multimodal" | "post" | "checklist" | "importer">>, k: StepKey) => (k === "payment" && s.payment === "cad" && COLLECTION.title)
  // (the importer's foreign trade contract is the declarant's, given with the broker's appointment: acts.ts stageOfRow)
  || (k === "papers" && s.checklist?.some((i) => i.type === "CONTRACT" && i.owner === s.importer) && PAPERS_WITH_CONTRACT)
  // (under a collection the step also holds the importer naming its bank and the bank taking the collection on: acts.ts)
  || (k === "proforma" && s.payment === "cad" && PROFORMA_COLLECTION_TITLE)
  || (s.multimodal && k === "shipping" && MULTIMODAL.title) || (s.billKind === "swb" && k === "shipping" && STEP[k].swb)
  // (by road to a post inland the truck arrives there, under customs transit from the crossing: never "at the border")
  || (k === "arrival" && inlandRoad(s) && renderBi(msg("process.arrival.inlandTitle")))
  // (by sea and on by rail to a station inland, the goods arrive there, under customs transit from the port: catalog.ts onByRail)
  || (k === "arrival" && byRailOn(s) && ON_BY_RAIL.title) || STEP[k][s.mode] || STEP[k].title;
const PAPERS_WITH_CONTRACT = b("The customs broker and the contract", "Таможенный представитель и контракт");
/** By sea to an EAEU port, then on by rail in customs transit to a station inland, declared there (catalog.ts onByRail). */
const byRailOn = (s: Pick<Shipment, "mode"> & Partial<Pick<Shipment, "post">>) => !!s.post && onByRail({ mode: s.mode, post: s.post });
/** By road to a customs post inland: the goods come on from the crossing under customs transit. */
const inlandRoad = (s: Pick<Shipment, "mode"> & Partial<Pick<Shipment, "post">>) => s.mode === "land" && !!s.post && !!POSTS[s.post]?.inland;
/**
 * What happens in a step on a file, by its mode and its bill (a sea waybill has no original to hand over, an eBL is
 * surrendered in Sila, a paper bill's originals come through the banks or by courier), how it is paid for (a credit's
 * documents due by its presentation date) and financed, who arranges the clearance, and
 * whether the goods had shipped when the file was opened.
 */
export function stepDetail(s: Pick<Shipment, "mode" | "billKind" | "originals" | "payment"> & Partial<Pick<Shipment, "financing" | "clearance" | "shippedAtOpening" | "collection" | "multimodal" | "post">>, k: StepKey, agent?: Bi): Bi {
  const banks = throughBanks(s);
  // (the originals released by the importer's bank as the file is paid: a credit's issuing bank once reimbursed, a
  // collection's against payment or against acceptance, URC 522 Art. 7)
  const arrivalBanks = () => renderBi(msg("process.arrival.banks", { order: { docType: "DO" }, bl: { docType: "BL" }, pay: { key: s.payment === "lc" ? "lc" : s.collection === "da" ? "da" : "dp" } }), { s });
  // (one multimodal bill by road: declared at the crossing, or on under customs transit to a post inland)
  const multimodal = () => renderBi(msg(inlandRoad(s) ? "process.multimodal.roadInland" : "process.multimodal.roadBorder", { fbl: { docType: "FBL" } }), { s });
  const base = (k === "payment" && s.payment === "cad" && ((s.collection && COLLECTION[s.collection]) || COLLECTION.detail)) || (k === "proforma" && s.payment === "advance" && PROFORMA_ADVANCE) || (k === "proforma" && s.payment === "cad" && PROFORMA_COLLECTION) || (k === "proforma" && s.payment === "open" && PROFORMA_DEAL)
    || (k === "papers" && clearanceOf(s) && PAPERS_ARRANGED[clearanceRole(s)!]) || (k === "shipping" && s.multimodal && multimodal())
    || (k === "supplier" && openedShipped(s) && SUPPLIER_SHIPPED) || (k === "supplier" && s.payment === "lc" && SUPPLIER_CREDIT)
    || (s.mode === "sea" && k === "arrival" && ((s.billKind === "swb" && STEP[k].swb) || (telexRelease(s) && STEP[k].telex) || (s.billKind === "paper" && (banks ? arrivalBanks() : ARRIVAL_COURIER)) || (s.billKind === "ebl" && STEP[k].ebl)))
    || (k === "arrival" && inlandRoad(s) && renderBi(msg("process.arrival.inland")))
    || STEP[k].detailBy?.[s.mode] || STEP[k].detail;
  const financed = k === "payment" && financingOf(s) ? FINANCED[financingKind(s)!] : undefined;
  // (the agent that issues the delivery order as the file's bill makes it, where it isn't the carrier's: under a
  // forwarder's house bill, the forwarder's agent at the port; run I, D388)
  const by = modeTerms(s.mode).theAgent, said = agent && agent.en !== by.en ? { en: base.en.split(by.en).join(agent.en), ru: ruOf(base).split(ruOf(by)).join(ruOf(agent)) } : base;
  // (and what follows it: the financing of a payment; by sea on to a station inland, the rail leg from the port in transit)
  const more = financed ?? (k === "arrival" && byRailOn(s) ? ON_BY_RAIL.detail : undefined);
  return more ? { en: `${said.en} ${more.en}`, ru: `${ruOf(said)} ${ruOf(more)}` } : said;
}
