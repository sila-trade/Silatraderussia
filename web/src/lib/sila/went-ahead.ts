import type { Bi } from "../i18n";
import { actName } from "./bank";
import { msg, renderBi, type Msg } from "./msg";
import type { PageBlock } from "./page";
import { wentAheadOf } from "./stage";
import type { LedgerEvent, Shipment, State, WentAhead } from "./types";

// A step taken while something was still open (docs/adr/0018): who took it, when, and what was open, kept on the file.
// Every kind of such step is in WENT_AHEAD, with its name and who reads it, so the action that records it (actions.ts
// goneAhead), who sees it (view.ts), its line in the file's history and what each party's page shows of it (this block)
// all read the one entry. A kind recorded and not listed here fails went-ahead.test.ts; so does one no page shows.
//
// Before 18 November only customs' card read the approval's kind: the other eleven were kept on the file and said only
// in its history, the maturity off the tenor among them (manual run E6, D877).

type Kind = {
  /** the step as it was taken, heading its row: a document's name where it sent one */
  name: (w: WentAhead, s: Pick<Shipment, "payment" | "collection">) => Msg | Bi;
  /** who reads it, as its history line (view.ts): the sale's parties and their banks, the applicant and its bank, or
   * the importer's side with customs; none, everyone on the file */
  audience?: LedgerEvent["audience"];
  /** said beside the act it qualifies wherever that act is said, never on its own row: the maturity a bank recorded off
   * the tenor, beside the maturity (bank-words.ts tenorOff) */
  withAct?: true;
};

const sent = (w: WentAhead): Msg => (w.type ? msg("wentAhead.sent", { type: { docType: w.type } }) : msg("wentAhead.aDocSent"));

/** Every kind of step taken past something still open, by its step (actions.ts goneAhead; `submit:` and `outcome:` with
 *  the document's type or the agency after them). */
export const WENT_AHEAD = {
  // a waybill naming the importer as consignee under a credit or a collection: the goods go to it without the banks
  consigned: { name: sent, audience: "banks" },
  submit: { name: sent },
  "credit:early": { name: sent, audience: "banks" },
  "payment:early": { name: sent, audience: "banks" },
  "credit:asks": { name: sent, audience: "applicant" },
  "bl:issue": { name: (w) => msg("wentAhead.issued", { type: { docType: w.type ?? "EBL" } }) },
  "bank:lc": { name: () => msg("wentAhead.creditAsked", { type: { docType: "LC" } }), audience: "applicant" },
  "bank:permit": { name: () => msg("wentAhead.creditAsked", { type: { docType: "LC" } }), audience: "applicant" },
  "bank:present": { name: () => msg("wentAhead.presented"), audience: "banks" },
  "bank:received": { name: () => msg("wentAhead.received"), audience: "banks" },
  "bank:late": { name: () => msg("wentAhead.lateRefusal"), audience: "banks" },
  "bank:maturity": { name: (_w, s) => actName(s, "accepted"), audience: "banks", withAct: true },
  // (the declaration is the importer's side's and customs': the seller and the carrier never read it, view.ts seesGovSide)
  prepare: { name: () => msg("wentAhead.prepared"), audience: "gov" },
  approve: { name: () => msg("lead.planOf.491"), audience: "gov" },
  outcome: { name: () => msg("wentAhead.outcome") },
} satisfies Record<string, Kind>;
export type WentKind = keyof typeof WENT_AHEAD;

/** The kind of a step taken past something open, by its step ("submit:INV" is a submit). */
export const wentKind = (step: string): Kind | undefined =>
  (WENT_AHEAD as Record<string, Kind>)[step] ?? (WENT_AHEAD as Record<string, Kind>)[step.split(":")[0]];
/** Who reads a step taken past something open, and its history line. */
export const wentAheadAudience = (step: string): LedgerEvent["audience"] => wentKind(step)?.audience;

/** What was still open as a step went past it, as its history line says it: "Went ahead with this still open: …". */
export const wentAheadSaid = (open: readonly { reason: Bi }[]): Msg =>
  msg("history.goneAhead.1", { open: { list: open.map((x) => ({ text: x.reason })), join: "semi" } });

/** The steps taken on the file with something still open, as a party reads them (the file as its view gives it): each
 *  its step, who took it and when, and what was open. One the act carries beside itself is said there. */
export function wentAheadRows(st: Pick<State, "orgs" | "docs">, s: Shipment): NonNullable<PageBlock["rows"]> {
  // (the same step by the same company past the same things, taken again, a corrected version sent: once, the latest; a
  // certificate sent back twice read "Veterinary certificate sent" three times, by-hand review of the meat shipment)
  const said = (w: ReturnType<typeof wentAheadOf>[number]) => `${w.step}|${w.org}|${w.open.map((x) => x.reason.en).join("|")}`;
  // (and only what is still open: one whose open things came in since is its history's, actions.ts settleWentAhead)
  const all = wentAheadOf(s).filter((w) => !w.settled), last = new Map(all.map((w, i) => [said(w), i]));
  return all.filter((w, i) => last.get(said(w)) === i).flatMap((w) => {
    const k = wentKind(w.step);
    if (k?.withAct) return [];
    const name = k ? k.name(w, s) : msg("wentAhead.aStep");
    return [{ heading: "id" in name ? renderBi(name, { st, s }) : name, meta: { who: st.orgs[w.org]?.short, at: w.at }, more: w.open.map((x) => x.reason), kind: "went-ahead" }];
  });
}

/** The block on a party's page for the file that lists them (file-page.ts, own-page.ts). */
export function wentAheadBlock(st: Pick<State, "orgs" | "docs">, s: Shipment): PageBlock {
  const rows = wentAheadRows(st, s);
  return { id: "steps taken with something open", shown: rows.length > 0, title: rows.length ? renderBi(msg("wentAhead.title")) : undefined, rows };
}
