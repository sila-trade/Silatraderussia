import type { EblStep, Shipment, State } from "./types";
import { docsOn, seesDoc } from "./view";
import { eblOf, eblStage } from "./bills";
import { releasesOf } from "./engine";

// Which company sent which document to which, on a file (docs/adr/0022): each delivery goes in the public distributed ledger as a
// token held by the recipient, signed by the sender, the way CargoX records its document transfers. One rule decides it,
// the same one that decides who sees what (docs/adr/0014): a document reaches a company by a release (the importer's
// signed act, or its broker's) or by the rules of its step (the importer, an eBL's holders, the broker for the
// importer's papers, ...), and the second come from the company that sent the document into Sila.

/** One document to one company. */
export type Delivery = { doc: string; to: string };

/**
 * An act of sending: a company (and the person who acted) sent these documents to these companies. `id` names the act
 * in Sila: a release (its id), or a document sent into the file (`sent:<doc>`).
 */
export type DeliveryAct = { id: string; from: string; by: string; at: string; deliveries: Delivery[] };

type St = Pick<State, "docs" | "orgs" | "mandates">;

/** Every delivery on a file, grouped by the act that made it; each document reaches each company once from a sender. */
export function deliveryActs(st: St, s: Shipment): DeliveryAct[] {
  const acts = new Map<string, DeliveryAct>();
  const seen = new Set<string>();
  const add = (act: Omit<DeliveryAct, "deliveries">, doc: string, to: string) => {
    const d = st.docs[doc];
    if (!d || to === act.from || to === d.submittedBy || to === d.issuer || st.orgs[to]?.kind === "operator") return;
    const key = `${doc}|${act.from}|${to}`;
    if (seen.has(key)) return;
    seen.add(key);
    const a = acts.get(act.id) ?? { ...act, deliveries: [] };
    a.deliveries.push({ doc, to });
    acts.set(act.id, a);
  };
  // released: whatever happened since (a bank's space closed, a newer version), the release delivered it
  for (const r of releasesOf(s)) for (const doc of r.docs) for (const to of r.to) add({ id: r.id, from: r.org, by: r.by, at: r.at }, doc, to);
  // by the rules of the step: from the company that sent it into Sila
  const ruled = { ...s, releases: [] };
  for (const doc of docsOn(s)) {
    const d = st.docs[doc];
    if (!d) continue;
    for (const to of Object.keys(st.orgs)) {
      if (to === d.submittedBy || to === d.issuer || !seesDoc(st, ruled, to, doc)) continue;
      add({ id: `sent:${doc}`, from: d.submittedBy, by: d.person, at: d.at }, doc, to);
    }
  }
  return [...acts.values()].sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
}

/**
 * An eBL's title on chain, move by move (SilaTitles): each step in Sila's register becomes the moves that record it,
 * signed by the company holding the bill. `stay` names the token: the eBL's own while it was issued on Sila, a new one
 * each time it comes from another platform.
 */
export type TitleMove =
  | { key: string; stay: string; kind: "issue"; carrier: string; to: string; person?: string }
  | { key: string; stay: string; kind: "arrive"; carrier: string; to: string; platform: string }
  | { key: string; stay: string; kind: "move"; action: TitleAction; by: string; to?: string; amended?: true; platform?: string; person?: string };

export type TitleAction = "TRANSFER_POSSESSION" | "REQUEST_SURRENDER_FOR_DELIVERY" | "ACCEPT_SURRENDER_FOR_DELIVERY"
  | "REQUEST_SURRENDER_FOR_AMENDMENT" | "AMEND" | "REJECT_SURRENDER" | "SWITCH_TO_PAPER" | "LEAVE_TO_PLATFORM";

/** The chain's moves for an eBL on a file, in order, as far as Sila's register has gone. */
export function titleMoves(st: Pick<State, "docs">, s: Shipment, docId: string): TitleMove[] {
  const doc = st.docs[docId], ebl = eblOf(doc), stage = eblStage(doc);
  if (!ebl) return [];
  const out: TitleMove[] = [];
  let stay = "";
  const steps: EblStep[] = ebl.steps;
  steps.forEach((x, i) => {
    const key = `${docId}:${i}`;
    // signed by the key of the person who took the step, where one did (the company's own key otherwise)
    const who = x.person ? { person: x.person } : {};
    if (x.kind === "issued") { stay = docId; out.push({ key, stay, kind: "issue", carrier: x.by, to: x.to, ...who }); return; }
    if (x.kind === "received") { stay = `${docId}:${i}`; out.push({ key, stay, kind: "arrive", carrier: ebl.carrier, to: x.to, platform: x.platform ?? "" }); return; }
    if (!stay) return;
    // a move to another platform is final once that platform took it: the next step (or the eBL's state) says so
    const gone = (j: number) => steps[j + 1]?.kind === "received" || (j === steps.length - 1 && (stage === "elsewhere" || (stage === "surrendered" && !!x.platform)));
    switch (x.kind) {
      // a bank returning documents it refused gives possession back the same way
      case "endorsed": case "returned": out.push({ key, stay, kind: "move", action: "TRANSFER_POSSESSION", by: x.by, to: x.to, ...who }); break;
      // paper asked of the line (AREQ) moves nothing; once it agrees (SURR), the holder's switch burns the token, signed
      // by whoever asked for it; a refusal (SREJ) leaves it where it was
      case "paper":
        if (!x.code) out.push({ key, stay, kind: "move", action: "SWITCH_TO_PAPER", by: x.by, ...who });
        else if (x.code === "SURR") {
          const asked = steps.slice(0, i).reverse().find((y) => y.kind === "paper" && y.code === "AREQ");
          out.push({ key, stay, kind: "move", action: "SWITCH_TO_PAPER", by: x.to, ...(asked?.person ? { person: asked.person } : {}) });
        }
        break;
      case "amended":
        out.push({ key: `${key}:asked`, stay, kind: "move", action: "REQUEST_SURRENDER_FOR_AMENDMENT", by: x.to });
        out.push({ key, stay, kind: "move", action: "AMEND", by: x.by, amended: true, ...who });
        break;
      case "surrendered":
        if (x.platform) { if (gone(i)) out.push({ key, stay, kind: "move", action: "LEAVE_TO_PLATFORM", by: x.by, platform: x.platform, ...who }); break; }
        // a surrender the line or its agent answers: asked (SREQ) moves the token to it, which accepts (burned) or
        // refuses (back to the holder)
        if (x.code) {
          const action = x.code === "SREQ" ? "REQUEST_SURRENDER_FOR_DELIVERY" : x.code === "SURR" ? "ACCEPT_SURRENDER_FOR_DELIVERY" : "REJECT_SURRENDER";
          out.push({ key, stay, kind: "move", action, by: x.by, ...(x.code === "SREQ" ? { to: x.to } : {}), ...who });
          break;
        }
        out.push({ key, stay, kind: "move", action: "REQUEST_SURRENDER_FOR_DELIVERY", by: x.by, to: x.to, ...who });
        // accepted when the company it was surrendered to (the carrier's agent) issues the delivery order into the file
        if (docsOn(s).some((id) => st.docs[id]?.type === "DO" && st.docs[id].submittedBy === x.to && st.docs[id].at >= x.at))
          out.push({ key: `${key}:accepted`, stay, kind: "move", action: "ACCEPT_SURRENDER_FOR_DELIVERY", by: x.to });
        break;
      case "transferred": if (gone(i)) out.push({ key, stay, kind: "move", action: "LEAVE_TO_PLATFORM", by: x.by, platform: x.platform, ...who }); break;
    }
  });
  return out;
}
