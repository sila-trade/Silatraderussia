import type { Bi } from "../i18n";

/**
 * A command the rules refuse: who may not do it, or what the record can't hold (a number it needs, a step already
 * taken, nothing to act on). Every action says why in plain words; the browser shows it, the server answers 409 with it
 * and logs the command as refused, and nothing changes. A command that finds the change already made (a link opened
 * twice, a page seen again) is not refused: it changes nothing.
 */
export class Refused extends Error {
  constructor(public code: string, public reason: Bi) { super(reason.en); }
}

/** Go on only if `ok`; otherwise refuse with the reason. */
export function need(ok: unknown, code: string, en: string, ru?: string): asserts ok {
  if (!ok) throw new Refused(code, { en, ...(ru ? { ru } : {}) });
}

/**
 * What stands before a step, in order: its code and the reason in both languages. A refusal stops it; a flag is
 * something still open (a document out for correction, the goods not here yet, an agency's release not in) that whoever
 * takes the step may go past, at their discretion: the step then records what was open (docs/adr/0018).
 */
// (`on`: the checklist item it is about, where it is about one, so a screen listing what is open and what holds the
// signing says each document once)
export type Blocker = { code: string; reason: Bi; flag?: true; on?: string;
  /** `false`: said on the sheet, never held and never one the step goes past (an open question of customs' or an agency's) */
  hold?: false;
  /** the check it comes from (a check that fails, a plain error a check found): a page says it once (declaration-card.ts) */
  check?: string;
  /** what stands, without what to do about it ("The importer hasn't sent the delivery order yet"): a page listing several
   * says each one's fact and what to do once (declaration-card.ts, D466) */
  fact?: Bi;
  /** what the file keeps of it once someone went past it, for anyone who reads the file: said of the parties by name,
   * never to the one taking the step ("you"). Its reason where that is already so (went-ahead.test.ts holds it). */
  record?: Bi };
/** A step refused, with why, in both languages: the Russian is required, so no refusal reads English on a Russian screen. */
export const blocker = (code: string, en: string, ru: string): Blocker => ({ code, reason: { en, ru } });
/** A step taken anyway, said and recorded, in both languages; `record` the line the file's history keeps. */
export function flag(code: string, en: string, ru: string): Blocker;
export function flag(code: string, en: string, record: Bi, ru: string): Blocker;
export function flag(code: string, en: string, record: Bi | string, ru?: string): Blocker {
  const said = typeof record === "string" ? record : ru!, kept = typeof record === "string" ? undefined : record;
  return { code, reason: { en, ru: said }, flag: true, ...(kept ? { record: kept } : {}) };
}

/** The ones that stop the step. */
export const refusals = (bs: readonly Blocker[]) => bs.filter((x) => !x.flag);
/** The ones the step may go past. */
export const flags = (bs: readonly Blocker[]) => bs.filter((x) => x.flag);

/** The first refusal, refused; otherwise the flags the step goes past, for it to record. */
export function needNone(blockers: readonly Blocker[]): Blocker[] {
  const first = blockers.find((x) => !x.flag);
  if (first) throw new Refused(first.code, first.reason);
  return flags(blockers).filter((x) => x.hold !== false);
}
