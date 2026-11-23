import type { Bi } from "../i18n";
import type { Line } from "./types";
import { ANTI_DUMPING, covers, inForce, type AntiDumping } from "./regulation/antidumping";
import { acceptedFor, groupFor } from "./conformity";
import { authorityOf, BODY_BY_CODE } from "./law";
import { meets, readsLines, REQUIREMENTS, type Group, type Requirement } from "./regulation";
import { agencyNames, barredBy, conformityOf, lineOf, POSTPONED, type TnvedLine } from "./tariff";

// The library (docs/build/LEGAL-LIBRARY-PLAN.md): what Sila already applies, organised to be looked up by customs
// representatives, Russian importers and customs. Nothing here is a rule of its own: a goods line's page is the ТН ВЭД
// line with the requirements, measures and schemes that fire on it, each with the act it rests on.

/** Everything Sila applies to one tariff line. */
export type LineReference = {
  line: TnvedLine;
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
    groups: [...new Set(line.agencies.map((n) => BODY_BY_CODE[n]).filter(Boolean).map(authorityOf))]
      .map((a) => groupFor(a, line.code)).filter((g): g is Group => !!g)
      .map((group) => ({ group, accepts: acceptedFor(group, [{ hs: line.code } as Line]) })),
  };
}
