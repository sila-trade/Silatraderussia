import type { Bi } from "../i18n";
import type { State } from "./types";
import { roleOn } from "./parties-card";
import { requestOpen } from "./rows";

// Who the demo's sign-in offers in a workspace: every company that works in it, each as the person who signs for it
// (its admin), the account sets first (demo-accounts.ts), then the demo's own companies.

export type DemoSeat = { org: string; person: string; label: Bi };

const FIRST = ["own-", "cl-"];
const rank = (id: string) => { const i = FIRST.findIndex((p) => id.startsWith(p)); return i < 0 ? FIRST.length : i; };

export function demoSeats(st: Pick<State, "orgs" | "people">, ws: "trade" | "broker"): DemoSeat[] {
  const kinds = ws === "broker" ? ["broker"] : ["trading", "carrier"];
  return Object.values(st.orgs)
    .filter((o) => kinds.includes(o.kind) && o.member && !o.removed)
    .sort((x, y) => rank(x.id) - rank(y.id))
    .flatMap((o) => {
      const team = Object.values(st.people).filter((p) => p.org === o.id && !p.left);
      const p = team.find((x) => x.admin) ?? team[0];
      if (!p) return [];
      const both = (l: "en" | "ru") => `${o.short[l] ?? o.short.en} · ${p.name[l] ?? p.name.en}`;
      return [{ org: o.id, person: p.id, label: { en: both("en"), ru: both("ru") } }];
    });
}

/** A party that answers by secure link (a supplier, a shipping line or its agent, a forwarder, a bank), with the files it
 * has an open request on. It has no workspace: the demo opens its page from here, as the link in its e-mail would (the
 * owner, 1 December: "what about banks, shipping agents"). */
export type LinkSeat = { org: string; name: Bi; role: Bi; kind: "supplier" | "carrier" | "forwarder" | "bank"; links: { token: string; shipment: string; goods: Bi }[] };

export function linkSeats(st: Pick<State, "orgs" | "docs" | "requests" | "shipments">): LinkSeat[] {
  const kindOf = (o: State["orgs"][string]): LinkSeat["kind"] | undefined =>
    o.kind === "bank" ? "bank" : o.kind === "carrier" ? "carrier" : o.kind === "trading" ? (o.profile === "forwarder" ? "forwarder" : "supplier") : undefined;
  const order: LinkSeat["kind"][] = ["supplier", "carrier", "forwarder", "bank"];
  const seats = new Map<string, LinkSeat>();
  for (const r of st.requests) {
    const o = st.orgs[r.to], s = st.shipments.find((x) => x.id === r.shipment), kind = o && kindOf(o);
    if (!requestOpen(r) || !o || !s || !kind || o.removed || r.to === s.importer) continue;
    const seat = seats.get(o.id) ?? { org: o.id, name: o.short, role: roleOn(st, s, o.id), kind, links: [] };
    seat.links.push({ token: r.token, shipment: s.id, goods: s.goods });
    seats.set(o.id, seat);
  }
  return [...seats.values()].sort((x, y) => order.indexOf(x.kind) - order.indexOf(y.kind));
}
