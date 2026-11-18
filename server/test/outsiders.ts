import { fileParties } from "@core/engine";
import { agencySees, customsSees, type Actor } from "@core/policy";
import type { State } from "@core/types";

/**
 * The companies with no part in a file: what core/execute.ts calls not seeing it, Sila's own staff aside. Customs sees
 * a file by the post its officer works at, so each officer is a case of its own; of the other companies, one of each
 * kind (the rules read the part a company plays, not which company it is).
 */
export function outsiders(st: State, fileId: string): Actor[] {
  const s = st.shipments.find((x) => x.id === fileId);
  if (!s) return [];
  const ebls = s.docs.map((d) => st.docs[d]?.ebl).filter((e) => !!e);
  const onLink = new Set([...st.requests.filter((r) => r.shipment === s.id).map((r) => r.to), ...ebls.flatMap((e) => [e.holder, e.carrier, e.ask?.to, e.ask?.by])].filter((x): x is string => !!x));
  const seen = new Set<string>();
  return Object.values(st.people).filter((p) => !p.left).flatMap((p) => {
    const o = st.orgs[p.org];
    if (!o || o.kind === "operator" || o.removed || o.suspended) return [];
    const a = { org: o.id, person: p.id };
    // (the companies the server shows the file to: its parties, the line and the bill's issuer, the banks on it; and those
    // that work it from a link: a request on it, or a part in its eBL's title, its holder, its carrier, or one asked to
    // take it back)
    if (fileParties(s).includes(o.id) || s.awaitingBroker === o.id || customsSees(st, a, s) || agencySees(st, a, s) || onLink.has(o.id)) return [];
    const kind = o.kind === "customs" ? `customs:${p.post ?? ""}` : o.kind === "trading" ? `trading:${o.profile ?? ""}` : o.kind;
    if (seen.has(kind)) return [];
    seen.add(kind);
    return [a];
  });
}
