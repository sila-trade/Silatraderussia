import { dayWord, homeDay, homeDays, zoneDay } from "../format";
import { POSTS } from "./catalog";
import { clock } from "./env";
import { HOME } from "./home";
import { rowDoc } from "./rows";
import type { Shipment, State } from "./types";

// When the goods are here, and whether a file's dates run in order: one reading for every reader (the engine, the
// desks, the steps, the documents a file can take, customs' brief), never the expected date compared on the spot
// (the audit of 9 November found it compared in 13 places). Kept apart from the engine so the catalogue's own modules
// can read it too.

/**
 * Today at a customs post, by its own time zone: the day goods arrive, are released or examined there (QA DR-08:
 * Vladivostok's day starts seven hours before Moscow's). The home zone where no post is known.
 */
export const postToday = (post?: string, now: number | string = clock()) => zoneDay(now, (post && POSTS[post]?.zone) || HOME.timeZone);
/** The expected arrival day has come at the file's post (the day itself counts). */
export const arrivalCome = (eta: string | undefined, now: number | string = clock(), post?: string) => !!eta && homeDay(eta) <= postToday(post, now);
/** The arrival day said from today at the file's post ("tomorrow", "2 days ago"), the day `arrivalCome` reads: a file
 * at Vladivostok that has arrived there is never "tomorrow" by Moscow's day. */
export const arrivalWord = (eta: string, lang: "en" | "ru", now: number | string = clock(), post?: string) =>
  dayWord(Math.round((Date.parse(homeDay(eta)) - Date.parse(postToday(post, now))) / 86_400_000), lang);
/** The arrival is still to come, or today: no date known counts as to come. */
export const arrivalAhead = (eta: string | undefined, now: number | string = clock()) => !eta || homeDay(eta) >= homeDay(now);
/**
 * The goods are in: their arrival day has come in Russia. Only while the file knows no arrival date does the delivery
 * order stand for it: an agent may issue one before the ship berths, once the bill is surrendered and its charges paid,
 * and the arrival date its carrier or agent gave is the better word.
 */
export function hasArrived(s: Pick<Shipment, "eta" | "checklist"> & { post?: string }, now: number | string = clock()) {
  if (s.eta) return arrivalCome(s.eta, now, s.post);
  const order = s.checklist.find((i) => i.type === "DO");
  return !!order && (order.state === "checked" || order.state === "in_review");
}
/** Two dates of a file run in order: the later one is not before the earlier (arrival after departure, after loading). */
export const datesInOrder = (first?: string, then?: string) => !first || !then || homeDay(first) <= homeDay(then);
/** Days from today to the expected arrival in Russia (negative once it is past); none while no date is known. */
export const daysToArrival = (eta: string | undefined, now: number | string = clock()) => (eta ? homeDays(eta, now) : undefined);
/** The expected arrival falls within so many days from today (a day already past counts); no date known: not. */
export const arrivesWithin = (eta: string | undefined, days: number, now: number | string = clock()) => !!eta && homeDays(eta, now) <= days;
/**
 * The day the goods arrived, or are expected: the expected date; where they are here with none known, the day on the
 * delivery order, issued once the goods are in (the day it came into the file when it states none).
 */
export function arrivalDayOf(st: Pick<State, "docs">, s: Pick<Shipment, "eta" | "checklist">, now: number | string = clock()) {
  if (s.eta || !hasArrived(s, now)) return s.eta;
  const o = rowDoc(st, s.checklist.find((i) => i.type === "DO"));
  return o?.date || o?.at;
}
/** The planned sailing (or departure) day has come in Russia (the day itself counts). */
export const departureCome = (etd: string | undefined, now: number | string = clock()) => !!etd && homeDay(etd) <= homeDay(now);
/** Before the planned sailing day: the goods are not due to be loaded yet (no date known: not). */
export const departureAhead = (etd: string | undefined, now: number | string = clock()) => !!etd && homeDay(now) < homeDay(etd);
/** The planned sailing day has passed (the day itself doesn't count). */
export const departurePassed = (etd: string | undefined, now: number | string = clock()) => !!etd && homeDay(etd) < homeDay(now);
