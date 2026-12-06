import type { Bi } from "../i18n";
import { homeDay } from "../format";
import { stageName } from "./catalog";
import { declarationOf, declStage, hasArrived, isDeclared, releaseOf, shippedBy, withinUnion } from "./engine";
import { STEP, stepsOf } from "./process";
import type { Shipment, State } from "./types";
import { arrivalDayOf, departurePassed } from "./arrival";

const b = (en: string, ru?: string): Bi => ({ en, ru });

/** One stage along the top of a file: its name as it stands, the moment it is dated by, and whether it has happened. */
export type JourneyStep = { label: Bi; at?: string; done: boolean; late?: boolean };

/**
 * The stages along the top of a file, in the order they happened: opened, shipped, arrived, and the declaration. The
 * declaration's stage is named as the file's status names it (catalog.ts stageName), never by a reading of its own: the
 * bar kept "Approved" after the goods were released while the status read "Released" (the review of 9 November, D314).
 * Dates are the moments the screen formats: a day the importer recorded (customs' release) stays a day.
 */
export function journeySteps(st: Pick<State, "docs">, s: Shipment, now: number): JourneyStep[] {
  const d = declarationOf(s);
  const declared = isDeclared(s);
  // declared isn't arrived: a declaration can go in before the ship does
  const arrived = hasArrived(s, now);
  const shipped = shippedBy(s, now);
  const arrivedOn = arrivalDayOf(st, s, now);
  const steps: JourneyStep[] = [
    { label: b("Opened", "Открыто"), at: s.createdAt, done: true },
    { label: shipped ? b("Shipped", "Отгружено") : departurePassed(s.etd, now) ? b("Due to ship", "Срок отгрузки") : b("Ships", "Отгрузка"), at: s.etd, done: shipped, late: !shipped && departurePassed(s.etd, now) },
    { label: arrived ? b("Arrived", "Прибыло") : b("Arrives", "Прибытие"), at: arrivedOn, done: arrived },
    // (named as a step until it happens, so it never reads as a status the file hasn't reached)
    // (goods of the Union are declared to no customs: the bar ends with the indirect taxes step, the заявление in)
    withinUnion(s) ? { label: STEP.taxes.title, at: declared ? stepsOf(s, now, true, [], st.docs).find((x) => x.key === "taxes")?.when : undefined, done: declared }
    : { label: declared ? stageName(s, "declared") : b("Declaration", "Декларация"),
      at: declared ? (releaseOf(s) ? releaseOf(s)!.on : declStage(s) === "approved" ? d.approvedAt : d.filedAt ?? d.approvedAt) : undefined, done: declared },
  ];
  // a file opened once the goods had left, or arrived, has those stages before its opening: in the order they happened
  const day = (iso?: string) => (iso ? homeDay(iso) : "");
  let k = 1;
  while (k < 3 && steps[k].done && !!steps[k].at && day(steps[k].at) !== day(s.createdAt) && steps[k].at! < s.createdAt) k++;
  if (k > 1) steps.splice(0, k, ...steps.slice(1, k), steps[0]);
  return steps;
}
