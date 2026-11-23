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
      const both = (l: "en" | "ar" | "ru") => `${o.short[l] ?? o.short.en} · ${p.name[l] ?? p.name.en}`;
      return [{ org: o.id, person: p.id, label: { en: both("en"), ar: both("ar"), ru: both("ru") } }];
    });
}
