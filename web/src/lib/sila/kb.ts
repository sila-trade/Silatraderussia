import type { Bi } from "../i18n";
import type { Line } from "./types";
import { ANTI_DUMPING, covers, inForce, type AntiDumping } from "./regulation/antidumping";
import { acceptedFor, groupFor } from "./conformity";
import { authorityOf, BODY_BY_KGAC } from "./law";
import { meets, readsLines, REQUIREMENTS, type Group, type Requirement } from "./regulation";
import { agencyNames, barredBy, conformityOf, lineOf, POSTPONED, type KwLine } from "./tariff";

// The library (docs/build/LEGAL-LIBRARY-PLAN.md): what Sila already applies, organised to be looked up by brokers,
// Kuwaiti importers and customs. Nothing here is a rule of its own: a goods line's page is the tariff's line with the
// requirements, measures and schemes that fire on it, each with the instrument it rests on; the customs circulars are
// customs' own list, with the English marked as Sila's translation.

/** A customs circular or instruction as customs' list gives it (web/public/data/kw-circulars.json). */
export type Circular = {
  kind: "instruction" | "circular" | "document";
  number: number;
  /** the day customs' list dates it (YYYY-MM-DD) */
  date: string;
  /** customs' own title in Arabic; the English is Sila's translation */
  title: Bi;
  /** the PDF customs publishes (answers only from Kuwait) */
  url: string;
  subject: string;
  /** the instrument in law.ts, where Sila applies it */
  law?: string;
};
export type Circulars = { source: Bi; subjects: Record<string, Bi>; items: Circular[] };

let circulars: Promise<Circulars | null> | undefined;
/** Customs' circulars and instructions, read once per page load. */
export const loadCirculars = () =>
  (circulars ??= fetch("/data/kw-circulars.json").then((r) => (r.ok ? (r.json() as Promise<Circulars>) : null)).catch(() => null));

/** The circulars a search finds: every word in the title (either language), the number or the year. */
export function findCirculars(items: Circular[], q: string, subject?: string): Circular[] {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return items
    .filter((c) => !subject || c.subject === subject)
    .filter((c) => words.every((w) => `${c.title.en} ${c.title.ar} ${c.number}/${c.date.slice(0, 4)} ${c.date}`.toLowerCase().includes(w)))
    .sort((a, b) => b.date.localeCompare(a.date) || b.number - a.number);
}

/** Everything Sila applies to one tariff line. */
export type LineReference = {
  line: KwLine;
  /** the instruction that postponed the line's rate, where one did */
  postponed?: string;
  /** the anti-dumping measures in force on the line, by origin */
  antiDumping: AntiDumping[];
  agencies: Bi[];
  /** the bodies that bar the line */
  bans: Bi[];
  conformity?: Bi;
  /** the requirements that fire on the line whatever the file says */
  always: Requirement[];
  /** the ones that fire on it depending on the file (the origin, the mode, the day): each with its condition */
  depends: Requirement[];
  /** the group each releasing authority puts the line in, with the proof it accepts (as its desk weighs it) */
  groups: { group: Group; accepts: Bi[] }[];
};

export function lineReference(code: string, day = new Date().toISOString().slice(0, 10)): LineReference | undefined {
  const line = lineOf(code);
  if (!line) return undefined;
  const t = { code: line.code, agencies: line.agencies, prohibited: line.prohibited, decree: line.decree };
  // the requirements that read the goods (those every import meets, the invoice and the declaration, aren't the line's)
  const on = REQUIREMENTS.filter((r) => readsLines(r.when)).map((r) => ({ r, v: meets(r.when, t, {}) }));
  return {
    line,
    postponed: POSTPONED[line.code],
    antiDumping: ANTI_DUMPING.filter((m) => inForce(m, day) && covers(m, line.code)),
    agencies: agencyNames(line.agencies),
    bans: barredBy(line),
    conformity: conformityOf(line),
    always: on.filter((x) => x.v === true).map((x) => x.r),
    depends: on.filter((x) => x.v === undefined).map((x) => x.r),
    // the group each releasing authority puts the line in, as its desk does (the most specific code, else its general rules)
    groups: [...new Set(line.agencies.map((n) => BODY_BY_KGAC[n]).filter(Boolean).map(authorityOf))]
      .map((a) => groupFor(a, line.code)).filter((g): g is Group => !!g)
      .map((group) => ({ group, accepts: acceptedFor(group, [{ hs: line.code } as Line]) })),
  };
}
