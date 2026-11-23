import { describe, expect, it } from "vitest";
import { homeDay } from "../../web/src/lib/format";
import { arrivalAhead } from "@core/arrival";
import { seed } from "@core/seed";

// The demo's days are the days it says in Kuwait, whatever the hour it is built: an event "today" is today there and
// never later than now (release run 332 built it at 00:28 in Kuwait, and the file arriving today read as arrived).

describe("the demo built at any hour of the day in Kuwait", () => {
  for (const utc of ["2026-11-10T21:05:00.000Z", "2026-11-10T21:28:00.000Z", "2026-11-11T02:00:00.000Z", "2026-11-11T08:00:00.000Z", "2026-11-11T20:59:00.000Z"]) {
    it(`keeps today's dates today and none after now, built at ${utc}`, () => {
      const st = seed(utc), now = Date.parse(utc);
      // the airport file arrives today: still to arrive, as its day says
      const today = st.shipments.find((s) => s.id === "SF-26-0398")!;
      expect(homeDay(today.eta!)).toBe(homeDay(utc));
      expect(arrivalAhead(today.eta, utc)).toBe(true);
      // nothing in a file's history after the moment the demo is built
      for (const s of st.shipments) for (const e of s.events) expect(Date.parse(e.at), `${s.id}: ${e.action.en}`).toBeLessThanOrEqual(now);
    });
  }
});
