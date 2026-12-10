import { msg, renderBi, fragment } from "./msg";
import { type Bi, ruOf } from "../i18n";

import { heldBack, heldForCredit, heldForProforma } from "./bank";
import { availableFrom, billsAwaited, customsQuestions, fromFiling, gateOf, hasArrived, heldByBank, isLater, isOpen, ON_ARRIVAL, waitsFor } from "./engine";
import { docOn, TRANSPORT_ITEMS } from "./catalog";
import { wentAheadOf } from "./stage";
import type { Actor } from "./policy";
import { submitBlockers } from "./procedure";
import type { ChecklistItem, Shipment, State } from "./types";
import { docIn, rowQuestion } from "./rows";

// What a document asked on a file says about when it can be sent, as a function of the file (the owner, 5 November:
// every sentence about a file is a function in the core, the screens lay it out). The checklist, the declaration sheet,
// a client's list, the guide and a party's page all say it from here.

const b = (en: string, ru?: string): Bi => ({ en, ru });

/**
 * When a document that can't be sent yet can be: after the report it is made from, when the goods arrive, or once they
 * are loaded. `short` for a line in a list ("once the goods are loaded"), otherwise a sentence start with the date.
 */
export function laterWords(it: ChecklistItem, s: Shipment, st: Pick<State, "orgs" | "docs">, short = false): Bi {
  // not asked yet: under a credit, once it is in; paid in advance, once the seller has the money; by collection or on
  // open account, once the deal is (the proforma)
  if (isOpen(it) && heldBack(st, s, it)) return heldForCredit(st, s, it)
    ? b(`${short ? "once" : "Once"} the letter of credit is in`, `${short ? "после" : "После"} поступления аккредитива`)
    : heldForProforma(s, it) ? b(`${short ? "once" : "Once"} the proforma invoice is in`, `${short ? "после" : "После"} поступления проформы-инвойса`)
    : fragment(msg("item.laterWords.7", { v: { key: short ? "yes" : "no" } }));
  const pre = waitsFor(it, s);
  if (pre) {
    // (from the supplier, when the file doesn't name it yet)
    const who = st.orgs[pre.owner]?.short ?? { en: "the supplier", ru: "поставщик" };
    // the credit is no bar to the proforma: asked without it (actions.ts askBank, the no_proforma flag), or sent before it, as the button lets it
    if (it.type === "LC") return wentAheadOf(s).some((w) => (w.step === "bank:lc" || w.type === "LC") && w.open.some((o) => o.code === "no_proforma"))
      ? fragment(msg("item.laterWords.askedWithout", { v: { key: short ? "yes" : "no" }, label: { text: pre.label, noun: true } }))
      : fragment(msg("item.laterWords.usually", { v: { key: short ? "yes" : "no" }, who: { text: who, owns: true }, label: { text: pre.label, noun: true } }));
    return fragment(msg("item.laterWords.1", { v: { key: short ? "yes" : "no" }, who: { text: who, owns: true }, label: { text: pre.label, noun: true } }));
  }
  // an agency's release, or a pre-clearance that follows the filing: given on the declaration, in the agency's own system
  if (gateOf(it) === "release") return short ? b("after the declaration", "после подачи декларации") : b("After the declaration, in the agency's own system", "После подачи декларации, в собственной системе контролирующего органа");
  if (fromFiling(it)) return fragment(msg("item.laterWords.8", { v: { key: short ? "yes" : "no" } }));
  // what follows the transport document (engine.ts isActionable, in its order): what the carrier gives once the goods are
  // in, the freight invoice that follows the booking, the delivery order against the bill, a multimodal bill's declaration
  // at the first EAEU port; then the delivery order on the bank's release, or an original bill (or the bank's guarantee)
  // (the delivery order waits for a bill not in yet; the freight invoice and the declaration for one not checked either)
  // the contract with its specification for the goods shipped, once the supplier's invoice states them (engine.ts
  // isActionable)
  // (due then, and sent any time before: the words say so, as the button lets it; QA LB-04)
  if (it.type === "CONTRACT" && s.checklist.some((i) => i.type === "INV" && isOpen(i))) return fragment(msg("item.laterWords.anyTime", { v: { key: short ? "yes" : "no" }, t: { text: docOn(s, "INV"), noun: true } }));
  const transport = s.checklist.find((i) => TRANSPORT_ITEMS.includes(i.type) && isOpen(i) && (it.type !== "DO" || !docIn(i)));
  const waitTransport = () => { const t = docOn(s, transport!.type); return fragment(msg("item.laterWords.2", { v: { key: short ? "yes" : "no" }, t: { text: t, noun: true } })); };
  if (ON_ARRIVAL.includes(it.type) && (!s.eta || !hasArrived(s))) return short || !s.eta ? b(short ? "when the goods arrive" : "When the goods arrive", short ? "по прибытии товаров" : "По прибытии товаров") : renderBi(msg("item.laterWords.3", { eta: { date: s.eta } }));
  if (transport && (it.type === "DO" || it.type === "FREIGHT" || it.type === "ENTRYDECL")) return waitTransport();
  if (it.type === "DO" && heldByBank(s)) return fragment(msg("item.laterWords.9", { v: { key: short ? "yes" : "no" } }));
  if (it.type === "DO" && billsAwaited(s)) return b(`${short ? "once" : "Once"} an original bill of lading, or the bank's shipping guarantee, is handed in`, `${short ? "после" : "После"} предъявления оригинала коносамента или банковской гарантии на выдачу груза`);
  // the transport document itself, and a multimodal bill's declaration before the goods sail: once the goods are loaded
  return short || !s.etd ? b(short ? "once the goods are loaded" : "Once the goods are loaded", short ? "после погрузки товаров" : "После погрузки товаров") : renderBi(msg("item.laterWords.4", { etd: { date: s.etd } }));
}

/**
 * Not for now: it can't be sent yet (isLater), or it isn't asked yet, held until the credit is in or the seller confirms
 * the payment reached it. Either way it is neither due nor reminded.
 */
export const notYet = (st: Pick<State, "orgs" | "docs">, s: Shipment, it: ChecklistItem, now: number) => isLater(it, s, now) || (isOpen(it) && heldBack(st, s, it));

/**
 * Beside a document its party may send now all the same: when it is usually sent (its date, or what comes first), or
 * what the procedure still has open before it. The file records what was open when it went. Undefined when nothing is.
 */
export function usuallyWords(st: State, s: Shipment, a: Actor, it: ChecklistItem, now: number): Bi | undefined {
  if (isLater(it, s, now)) { const from = availableFrom(it, s); return from ? renderBi(msg("item.usuallyWords.1", { from: { date: from } })) : laterWords(it, s, st); }
  // (what a bank asked the importer for and is still out is said once, at the top)
  return submitBlockers(st, s, a, it).find((x) => x.code !== "already_in" && x.flag && x.code !== "asks_open")?.reason;
}

/** The tag on a document customs or an agency asked for: "Requested by customs", or by the agency ("Requested by Rospotrebnadzor"). */
export function questionTag(s: Pick<Shipment, "customs">, st: Pick<State, "orgs">, it: Pick<ChecklistItem, "question">): Bi {
  const org = customsQuestions(s).find((q) => q.id === rowQuestion(it))?.org;
  const a = org ? st.orgs[org]?.short : undefined;
  return a ? { en: `Requested by ${a.en}`, ru: `По запросу: ${ruOf(a)}` } : { en: "Requested by customs", ru: "По запросу таможни" };
}
