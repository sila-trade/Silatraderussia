import type { Bi } from "../i18n";
import type { State } from "./types";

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

/** The desks a demo account opens, one person each (the owner, 1 December: the brokers' account, "one seat per place"):
 * its importer, its brokerage, its customs post and Sila's own desk. */
export const DESK_SEATS: Partial<Record<"trade" | "broker" | "customs" | "admin", string>> = { trade: "p-sokolova", broker: "p-orlov", customs: "p-petrov", admin: "p-grigorieva" };

/** The parties that work on a file beside the importer and its broker, each a registered company with its own seat in the
 * trade workspace, opened as the person who signs for it (the owner, 1 December: "make them as registered, like normal
 * seats"): the supplier, the shipping line, its agent at the port, the forwarder and the bank. */
export const PARTY_SEATS: { role: "exporter" | "line" | "agent" | "forwarder" | "bank"; org: string; person: string }[] = [
  { role: "exporter", org: "ningbo", person: "p-chen" },
  { role: "line", org: "pearl", person: "p-pearl" },
  { role: "agent", org: "gma", person: "p-gma" },
  { role: "forwarder", org: "severput", person: "p-smirnov" },
  { role: "bank", org: "severny", person: "p-romanova" },
];
