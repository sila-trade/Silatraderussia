import { BEFORE_PAYMENT, callsOnFile } from "../bank";
import { CARRIAGE_TYPES } from "../catalog";
import { permitsFirst } from "../process";
import { BANK_ACTS, type Shipment, type State } from "../types";
import { readyTitle } from "../titles";
import { guaranteeOf, originalsReceived, telexRelease } from "../bills";
import { amendmentAsked, docIn, rowDocId } from "../rows";
import { declStage } from "../engine";
import { isCancelled } from "../stage";
import { actsOf, advanceReceivedOf, advanceSentOf, amendmentOf, amendmentState, bankReleaseOf, cancelAnswer, cancelOutcome, cancelSent, collectingAnswer, creditCancelOf, presentedOn, receivedOf } from "../money";

/**
 * What a file shows has happened, as the events the orders (flows.ts) are written in. Read from the state at a moment;
 * a walk through the file reads it after each act and keeps the order in which each event first holds:
 *
 * - `open`; `broker:in` once the broker has the file
 * - `asked:<TYPE>@<role>`: Sila asked the party in that role for the document (`supplier`, `forwarder`, `bank`, `agent`,
 *   `importer`); `asked:seller-docs`: the seller asked for its shipping documents (anything but its proforma and the
 *   product's own papers); `asked:transport@<role>`: whoever issues the transport document asked for it
 * - `in:<TYPE>`: the document is on the file; `in:seller-docs`, `in:transport`: all of them; `in:credit-docs`: all a
 *   credit calls for, its transport document aside; `in:permits-first`: the
 *   permits the goods need before they ship
 * - `bank:named`, `bank:taken` (the collecting bank took the collection on), `credit:asked`, `credit:in`,
 *   `advance:received`, `terms:given` (the seller's collection instruction)
 * - `set:sent` (the documents went to the importer's bank) and `bank:<act>` for what that bank recorded on them;
 *   `importer:honoured`: the importer paid, accepted the draft, or settled with its bank, as it answered the presentation
 *   (a bank not on Sila: the importer's record of its release stands for these, as the release follows them)
 * - `loaded`, `arrived` (by the file's dates and the clock); `told:ready` (the broker told the file is ready to
 *   declare); `decl:draft`, `decl:approved`, `decl:filed`
 * - a credit amended: `amend:asked` (the applicant asked its bank), `amend:issued` (the bank's amendment is in),
 *   `amend:answered` (the beneficiary accepted or rejected it)
 * - a credit cancelled by agreement: `cancel:asked` (the applicant asked its bank), `cancel:sent` (the bank sent it to
 *   the beneficiary), `cancel:answered` (the beneficiary agreed or kept the credit), `cancel:recorded` (the bank
 *   recorded the outcome); `cancelled`: the file closed; `cancelled:credit`: closed by its credit's cancellation
 */
export function observe(st: Pick<State, "requests" | "notices" | "bankSets" | "docs">, s: Shipment, now: number): Set<string> {
  const e = new Set<string>(["open"]);
  // (the importer's forwarder may be the shipping agent at the port too: asked for the transport document, it is the forwarder)
  const role = (org: string) => org === s.exporter ? "supplier" : org === s.importer ? "importer" : org === s.bank ? "bank" : org === s.forwarder ? "forwarder" : org === s.agent ? "agent" : org === s.broker ? "broker" : "other";
  const asked = new Set(st.requests.filter((r) => r.shipment === s.id).flatMap((r) => r.keys.map((k) => `${k}@${r.to}`)));
  if (s.broker) e.add("broker:in");
  const transport = (t: string) => CARRIAGE_TYPES.includes(t as never);
  const shipping = s.checklist.filter((i) => i.owner === s.exporter && i.type !== "PROFORMA" && !BEFORE_PAYMENT.includes(i.type) && !transport(i.type));
  for (const i of s.checklist) {
    if (asked.has(`${i.key}@${i.owner}`)) {
      e.add(`asked:${i.type}@${role(i.owner)}`);
      if (shipping.includes(i)) e.add("asked:seller-docs");
      if (transport(i.type)) e.add(`asked:transport@${role(i.owner)}`);
    }
    if (rowDocId(i)) e.add(`in:${i.type}`);
  }
  if (shipping.length && shipping.every((i) => docIn(i))) e.add("in:seller-docs");
  // the documents a credit calls for, the transport document aside: a presentation waits for them, never for a document
  // of the seller's the credit doesn't call for (a regulatory paper that comes later; the walks after D526)
  if (s.payment === "lc") { const calls = callsOnFile(st, s).filter((c) => !transport(c.type) && (!c.item || c.item.owner === s.exporter));
    if (calls.length && calls.every((c) => docIn(c.item) || !!c.doc)) e.add("in:credit-docs"); }
  if (s.checklist.some((i) => transport(i.type) && docIn(i))) e.add("in:transport");
  if (permitsFirst(s).every((i) => docIn(i))) e.add("in:permits-first");
  if (s.bank) e.add("bank:named");
  if (collectingAnswer(s) === "accepted") e.add("bank:taken");
  if (s.checklist.some((i) => i.type === "LC" && i.owner !== s.importer)) e.add("credit:asked");
  if (s.checklist.some((i) => i.type === "LC" && docIn(i))) e.add("credit:in");
  if (advanceReceivedOf(s)) e.add("advance:received");
  // the buyer has paid, by its own word: its bank's transfer confirmation may never come (the owner, 1 November)
  if (advanceSentOf(s)) e.add("advance:said");
  // an original bill in the importer's hands outside the banks (or released by telex)
  if (originalsReceived(s) || (telexRelease(s) && e.has("in:transport"))) e.add("bill:in");
  if (s.collectionTerms) e.add("terms:given");
  for (const x of (st.bankSets ?? []).filter((y) => y.shipment === s.id && !!y.to && y.to === s.bank)) {
    if (presentedOn(x)) e.add("set:sent");
    if (receivedOf(x)) e.add("bank:received");
    // the importer's answer to the presentation: it paid, accepted the draft, or settled with its bank
    if (x.drawee?.pay) e.add("importer:honoured");
    for (const a of actsOf(x) ?? []) e.add(`bank:${a.kind}`);
  }
  // a bank not on Sila released the documents in its own system, as the importer recorded: what that release follows
  // happened there too (the documents reached it, a credit's were taken up, the importer paid, accepted or settled)
  if (bankReleaseOf(s)) {
    for (const x of ["set:sent", "importer:honoured", ...(s.payment === "lc" ? ["bank:complying"] : [])]) e.add(x);
    e.add(s.payment === "cad" && s.collection === "da" ? "bank:accepted" : "bank:released");
  }
  // the goods taken against the bank's shipping guarantee, before the original bills were released
  if (guaranteeOf(s)) e.add("guarantee");
  const amendments = s.docs.map((d) => st.docs[d]).filter((d) => d?.type === "LC" && !!amendmentOf(d));
  if (amendments.length || s.checklist.some((i) => i.type === "LC" && !!amendmentAsked(i))) e.add("amend:asked");
  if (amendments.length) e.add("amend:issued");
  if (amendments.some((d) => amendmentState(d) !== "pending")) e.add("amend:answered");
  const cc = creditCancelOf(s);
  if (cc) e.add("cancel:asked");
  if (cancelSent(s)) e.add("cancel:sent");
  if (cancelAnswer(s)) e.add("cancel:answered");
  if (cancelOutcome(s)) e.add("cancel:recorded");
  if (isCancelled(s)) e.add("cancelled");
  if (isCancelled(s) && cc) e.add("cancelled:credit");
  if (s.etd && now >= Date.parse(s.etd)) e.add("loaded");
  if (s.eta && now >= Date.parse(s.eta)) e.add("arrived");
  if (s.broker && st.notices.some((n) => n.org === s.broker && n.title.en.startsWith(readyTitle(s).en))) e.add("told:ready");
  const d = declStage(s);
  if (d === "draft" || d === "approved" || d === "filed") e.add("decl:draft");
  if (d === "approved" || d === "filed") e.add("decl:approved");
  if (d === "filed") e.add("decl:filed");
  return e;
}

/** Whether `observe` records this event: what an order may be written in (a document type by the catalog's names). */
export function recorded(ev: string, types: string[]): boolean {
  const [k, v = ""] = ev.split(":");
  if (["open", "loaded", "arrived", "guarantee", "cancelled", "cancelled:credit"].includes(ev)) return true;
  if (k === "amend") return ["asked", "issued", "answered"].includes(v);
  if (k === "cancel") return ["asked", "sent", "answered", "recorded"].includes(v);
  if (k === "asked") { const [what, who] = v.split("@"); return (what === "seller-docs" && !who) || ((what === "transport" || types.includes(what)) && ["supplier", "importer", "bank", "agent", "forwarder", "broker", "other"].includes(who)); }
  if (k === "in") return ["seller-docs", "credit-docs", "transport", "permits-first"].includes(v) || types.includes(v);
  if (k === "bank") return ["named", "taken", "received"].includes(v) || (BANK_ACTS as readonly string[]).includes(v);
  return ["broker:in", "credit:asked", "credit:in", "advance:said", "advance:received", "bill:in", "terms:given", "set:sent", "importer:honoured", "told:ready", "decl:draft", "decl:approved", "decl:filed"].includes(ev);
}

/** The choices a file was opened with, as the orders read them (flows.ts, where the file's steps read them too). */
export { choicesOf } from "./flows";
