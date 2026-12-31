import { agentToName, billOn, DOC, hasAgent } from "./catalog";
import { carriageBooker, sellerCarries } from "./incoterms";
import { clearanceParty } from "./stage";
import { throughBanks, type Shipment, type State } from "./types";
import { actsNow, orgIn, type Role } from "./workflow/acts";
import type { Bi } from "../i18n";
import { msg, renderBi } from "./msg";
import { clock } from "./env";
import { docOf, isReleased, transportDoc } from "./engine";

import { banking } from "./view";
import { lineNamer } from "./policy";

// The file's participants (the owner's point 2, 22 November: "система … выдает запросы на назначения перевозчика, брокера и
// других необходимых в зависимости от конфигурации заказа лиц"): every party the file's own acts need, read from the act
// table, each named or still to be named, and the company that names it. Who's on the file lists them (bits.tsx Parties);
// the acts that name them (the broker's appointment, the line, the bank) are the table's own.

/** A part a company plays on the file, in the order the goods meet them. */
export type Part = "supplier" | "forwarder" | "line" | "agent" | "broker" | "bank" | "sellerBank";
const PARTS: Part[] = ["supplier", "forwarder", "line", "agent", "broker", "bank", "sellerBank"];
/** The act table's roles, by the part they are. */
const PART_OF: Partial<Record<Role, Part>> = { supplier: "supplier", forwarder: "forwarder", line: "line", agent: "agent", broker: "broker", awaited: "broker", bank: "bank", sellerBank: "sellerBank" };

/** One participant: its part, the company where the file names one, and the company that names it where none is. */
export type Participant = { part: Part; org?: string; namedBy?: string };

/**
 * Every part the file's acts call for, in order: the companies named, and the parts still to be named with who names
 * each. The broker by the importer, or the party it left the clearance to (ТК ЕАЭС ст. 401); the forwarder and the line
 * by whoever contracts the carriage (Incoterms 2020 A4/B4); the agent at arrival by the line, or by whoever books where
 * the line is not named yet; the importer's bank by the importer; the seller's bank by the seller. Several suppliers: one
 * row each. A bank's part is one only on a file paid through the banks.
 */
export function participantsOf(st: Pick<State, "requests" | "notices" | "bankSets" | "docs" | "orgs">, s: Shipment, now: number): Participant[] {
  const acts = actsNow(st, s, now);
  const needed = new Set(acts.map((a) => PART_OF[a.act.by]).filter((p): p is Part => !!p));
  // (the file's suppliers and the parties named on it are on it, whether or not an act of theirs is left)
  needed.add("supplier");
  for (const p of PARTS) if (p !== "supplier" && orgOf(s, p)) needed.add(p);
  // (by sea the line issues the bill, and an agent at the port the delivery order, whatever act is open yet: catalog.ts
  // agentToName; by air the terminal releases, overland the carrier hands the goods over)
  if (s.mode === "sea") needed.add("line");
  if (hasAgent(s.mode) && agentToName(s)) needed.add("agent");
  if (!throughBanks(s)) { needed.delete("bank"); needed.delete("sellerBank"); }
  const booker = carriageBooker(s);
  const namer: Record<Part, string | undefined> = {
    supplier: s.importer, broker: clearanceParty(s) ?? s.importer,
    forwarder: booker, line: lineNamer(s),
    agent: s.line ?? (sellerCarries(s.incoterm) ? s.exporter : s.forwarder ?? s.importer),
    bank: s.importer, sellerBank: s.exporter,
  };
  const out: Participant[] = [];
  for (const p of PARTS.filter((x) => needed.has(x))) {
    if (p === "supplier") { for (const o of [s.exporter, ...(s.suppliers ?? [])].filter((x, i, xs) => !!x && xs.indexOf(x) === i)) out.push({ part: p, org: o }); continue; }
    // (the line standing in for its agent until the bill names one: the agent is still to be named)
    const o = p === "agent" && agentToName(s) ? undefined : orgOf(s, p);
    // (released goods: nothing on the file is named any more, so a part never named is no one to show)
    if (!o && isReleased(s)) continue;
    // (a company already on the file in another part, a forwarder that is its own agent at the port: one row, its first)
    if (o && out.some((x) => x.org === o)) continue;
    out.push(o ? { part: p, org: o } : { part: p, namedBy: namer[p] });
  }
  return out;
}
/** The company in a part, as the act table reads it (the brokerage the file waits for counts as named). */
const orgOf = (s: Shipment, p: Part) => (p === "sellerBank" ? s.sellerBank : orgIn(s, p as Role));

/** A part still to be named, as Who's on the file says it to `viewer`: the part, and who names it. */
export function toNameWords(st: Pick<State, "orgs" | "docs">, s: Shipment, p: Participant, viewer?: string): { label: Bi; line: Bi } {
  const lc = { lc: { key: s.payment === "lc" ? "yes" : "no" } };
  const label = renderBi(p.part === "bank" ? msg("part.bank", lc) : p.part === "sellerBank" ? msg("part.sellerBank", lc)
    : p.part === "line" ? msg("part.line") : p.part === "agent" ? msg("part.agent") : p.part === "broker" ? msg("part.broker") : msg("part.forwarder"));
  // (the line that issued the transport document in, by the name it prints: read, the company not on the file; audit
  // Obs-17h, «Судоходная линия — Пока нет» on a file whose B/L COSCO SHIPPING Lines issued)
  const issued = p.part === "line" ? transportDoc(st, s)?.issuingBody : undefined;
  if (issued?.en) return { label, line: renderBi(msg("part.namedOnBill", { name: { text: issued }, bill: { text: billOn(s), noun: true } })) };
  // (the agent at the port: the one that issued the delivery order in, by the name it prints, before the agent is on the
  // file; audit 3 US-11, «Морской агент — Пока нет» beside the delivery order its agent had issued)
  const order = p.part === "agent" ? docOf(st, s, "DO")?.issuingBody : undefined;
  if (order?.en) return { label, line: renderBi(msg("part.namedOnBill", { name: { text: order }, bill: { text: DOC.DO.name, noun: true } })) };
  // (the agent at the port: the bill of lading names it, catalog.ts agentToName)
  const line = p.part === "agent" || !p.namedBy ? renderBi(msg("part.toName.onBill", { bill: { text: billOn(s), noun: true } }))
    : renderBi(msg("part.toName", { self: { key: p.namedBy === viewer ? "yes" : "no" }, who: { org: p.namedBy } }), { st, s });
  return { label, line };
}

/** Who's on the file's rows for the parts still to be named, as `viewer` reads them now. */
// (never the banks to a party the sale's banks are hidden from, view.ts banking: the broker read "Issuing bank: not named
// yet" on a credit its importer's bank had issued; matrix run, fridges, 17 December)
export const stillToName = (st: Pick<State, "requests" | "notices" | "bankSets" | "docs" | "orgs"> & Partial<Pick<State, "mandates">>, s: Shipment, viewer?: string) =>
  participantsOf(st, s, clock()).filter((p) => !p.org && !(viewer && (p.part === "bank" || p.part === "sellerBank") && !banking({ orgs: st.orgs, mandates: st.mandates ?? [] }, s, viewer)))
    .map((p) => toNameWords(st, s, p, viewer));
