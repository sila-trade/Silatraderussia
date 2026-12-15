import type { Bi } from "../i18n";
import { daysToArrival, hasArrived } from "./arrival";
import { isClosed, isDeclared, madeFrom, withinUnion } from "./engine";
import { rowChecked } from "./rows";
import { counted, countOf, msg, renderBi } from "./msg";
import { PERIODS } from "./periods";
import type { ChecklistItem, Shipment } from "./types";

// Ready by arrival (the owner's point 6, 22 November: "максимально подготовить пакет документов и информации к прибытию
// груза"): one fact per file, what the declaration is still waiting for against the days left until the goods arrive.
// The file's key facts say it to the importer's side, and the day's round reminds the importer once the documents are
// due before arrival (actions.ts remindDue). Each sender is reminded of its own documents by their own due days.

/**
 * Where a file stands against its arrival:
 * - `ready`: every document the declaration is made from is in and checked (the delivery order aside, issued once the
 *   goods are in);
 * - `on_time`: some still to come, with more days left than documents are due before arrival (PERIODS.beforeArrivalDays);
 * - `due`: some still to come, and the day they were due before arrival has come;
 * - `late`: some still to come, and the goods are in;
 * - `no_date`: some still to come, and no arrival date known yet.
 * None for a file already declared, or for goods of the Union, which are declared to no customs.
 */
export type Readiness = { state: "ready" | "on_time" | "due" | "late" | "no_date"; missing: ChecklistItem[]; days?: number };

export function readyByArrival(s: Shipment, now: number): Readiness | undefined {
  if (isDeclared(s) || isClosed(s) || withinUnion(s)) return undefined;
  const missing = s.checklist.filter((i) => madeFrom(i) && i.type !== "DO" && !rowChecked(i));
  const days = daysToArrival(s.eta, now);
  if (!missing.length) return { state: "ready", missing, days };
  if (hasArrived(s, now)) return { state: "late", missing, days };
  if (days === undefined) return { state: "no_date", missing };
  return { state: days <= PERIODS.beforeArrivalDays[s.mode] ? "due" : "on_time", missing, days };
}

/** The readiness as the file's key facts say it: its label, and where it stands in a line. */
export function readinessWords(r: Readiness): { label: Bi; value: Bi } {
  const label = renderBi(msg("ready.label"));
  if (r.state === "ready") return { label, value: renderBi(msg("ready.all")) };
  const count = counted("document", r.missing.length);
  const value = r.state === "late" ? msg("ready.late", { count })
    : r.state === "no_date" ? msg("ready.noDate", { count })
    : msg("ready.left", { count, days: { text: countOf("day", Math.max(r.days ?? 0, 0), "of") }, today: { key: (r.days ?? 0) <= 0 ? "yes" : "no" } });
  return { label, value: renderBi(value) };
}
