import { TRANSPORT_ITEMS } from "./catalog";
import { docOf, houseBillExpected } from "./engine";
import { isHome } from "./home";
import { nameKey } from "./review";
import type { Bi } from "../i18n";
import type { Mode, Org, Shipment, State } from "./types";

import { ruOf } from "../i18n";
// The carrier a file's transport document names, as a company on Sila: the one offered first to issue the delivery
// order (sailing.tsx AgentPicker). At the port of discharge it is the carrier's agent that issues it, often the line's own
// office there; the importer knows it from the bill or the arrival notice, and the carrier on the bill comes first (the
// owner, 7 November: W4, the line that carried the goods wasn't offered, being registered abroad).

/**
 * The company on Sila that carries the file's goods: the line that issued its transport document on Sila, or the one
 * whose name the transport document sent into the file states as its issuer. `undefined` where it isn't on Sila, or the
 * name fits more than one company.
 */
export function billCarrier(st: Pick<State, "orgs" | "docs">, s: Shipment): Org | undefined {
  if (s.line && st.orgs[s.line] && !st.orgs[s.line].removed) return st.orgs[s.line];
  const tr = TRANSPORT_ITEMS.map((t) => docOf(st, s, t)).find(Boolean);
  return carrierNamed(st, tr?.issuingBody?.en);
}

/** The carrier on Sila a transport document names as its issuer, by its name: one only, else none. */
export function carrierNamed(st: Pick<State, "orgs">, named?: string): Org | undefined {
  const key = named?.trim() ? nameKey(named.trim()) : "";
  if (!key) return undefined;
  const same = Object.values(st.orgs).filter((o) => o.kind === "carrier" && !o.removed && nameKey(o.name.en) === key);
  return same.length === 1 ? same[0] : undefined;
}

/** The carrier as the agent list offers it: its name, and that it is the carrier the transport document names. */
export const carrierOptionWords = (o: Org): Bi => ({ en: `${o.short.en} (the carrier)`, ar: `${o.short.ar} (الناقل)`, ru: `${ruOf(o.short)} (перевозчик)` });
/** The forwarder on the file as the agent list offers it under its own house bill. */
export const forwarderOptionWords = (o: Org): Bi => ({ en: `${o.short.en} (issued the house bill)`, ar: `${o.short.ar} (أصدر سند الشحن الفرعي)`, ru: `${ruOf(o.short)} (выпустил домашний коносамент)` });

/**
 * The agents at arrival the delivery order can be asked of, the likeliest first: under a forwarder's house bill the
 * forwarder on the file where it is in Kuwait, then the forwarders and agents here (engine.ts underHouseBill);
 * otherwise the carrier the transport document names, then the shipping agents here. Sila's directory, the ones on
 * Sila and the ones already named on files the reader sees; an agent listed for other modes isn't offered.
 */
export function agentsFor(st: Pick<State, "orgs"> & Partial<Pick<State, "shipments" | "docs">>, mode: Mode, s?: Shipment, issuer?: string): { org: Org; label: Bi }[] {
  const named = new Set((st.shipments ?? []).map((x) => x.agent).filter((x): x is string => !!x));
  const house = !!s && !!st.docs && houseBillExpected({ orgs: st.orgs, docs: st.docs }, s);
  const here = (o: Org) => !o.removed && isHome(o.country) && (o.verified === "verified" || !!o.member || named.has(o.id));
  const listed = Object.values(st.orgs).filter((o) => here(o) && (o.kind === "carrier" ? !o.modes?.length || o.modes.includes(mode) : house && o.kind === "trading" && o.profile === "forwarder"));
  const fwd = house && s?.forwarder ? st.orgs[s.forwarder] : undefined;
  // (`issuer`: the carrier named on the transport document being entered, before it is on the file: run K, 10 November)
  const first = house ? (fwd && !fwd.removed && isHome(fwd.country) ? fwd : undefined)
    : carrierNamed(st, issuer) ?? (s && st.docs ? billCarrier({ orgs: st.orgs, docs: st.docs }, s) : undefined);
  return [...(first ? [{ org: first, label: house ? forwarderOptionWords(first) : carrierOptionWords(first) }] : []),
    ...listed.filter((o) => o.id !== first?.id).map((o) => ({ org: o, label: o.short }))];
}
