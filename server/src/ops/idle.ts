import { homeClock } from "../../../web/src/lib/format";
import { PERIODS } from "@core/periods";
// The database may sleep while nobody uses Sila (Neon's scale to zero suspends it after a few minutes without queries).
// With IDLE_AFTER_MINUTES set, the background work runs only while someone has used the app in the last that many
// minutes, and in a short window every six hours from the daily round's hour (07:00 in Kuwait) so the day's jobs still run:
// the daily round, screening, exchange rates. A request wakes it again; each job catches up then. Unset (0), it never
// rests.

let after = 0;
let last = Date.now();
let until = 0;

/** Rest after this many minutes without a request (0: never rest). */
export const restAfter = (minutes: number) => { after = minutes * 60_000; };
/** Someone used the app. */
export const touch = () => { last = Date.now(); };
/** Stay awake for this long whatever the requests (the six-hourly window). */
export const wakeFor = (ms: number) => { until = Math.max(until, Date.now() + ms); };
/** Whether the background work, and the health check's query, may touch the database now. */
export const awake = () => !after || Date.now() - last < after || Date.now() < until;

/** The six-hourly window opens at these hours of the home day, in its first two minutes: the daily round's hour, and
 *  every six hours from it. */
const WINDOW_HOURS = [0, 6, 12, 18].map((h) => (PERIODS.dailyRoundHour + h) % 24);
export const windowOpens = (now = Date.now()) => {
  const at = homeClock(now);
  return WINDOW_HOURS.includes(at.hour) && at.minute < 2;
};
