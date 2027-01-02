// clock.ts: the date facts at set moments (setEnv now), Moscow's day, days off, banking days, a paper's last day
import { setEnv } from "../../../app/web/src/lib/sila/env";
import { homeDay, homeDays } from "../../../app/web/src/lib/format";
import { closedOn, nextWorkingDay } from "../../../app/web/src/lib/sila/home";
import { addBankingDays, bankOpenFrom } from "../../../app/web/src/lib/sila/bank";
import { addDays } from "../../../app/web/src/lib/sila/engine";
import { arrivalCome, arrivalAhead, postToday } from "../../../app/web/src/lib/sila/arrival";
const out: Record<string, unknown> = {};
const at = (iso: string) => { const t = Date.parse(iso); setEnv({ now: () => t }); return t; };
// 1. Moscow midnight: 23:30 Moscow on 11 Jan is still the 11th; 00:30 Moscow on 12 Jan is the 12th (UTC still the 11th)
out.mskBefore = homeDay("2027-01-11T20:30:00Z"); out.mskAfter = homeDay("2027-01-11T21:30:00Z");
out.daysAcrossMidnight = homeDays("2027-01-11T21:30:00Z", "2027-01-11T20:30:00Z");
// 2. days off in 2027 (ПП 1187-2026 as home.ts holds it): 2 Jan (Sat), 8 Jan, 20 Feb (a Saturday worked), 22 Feb
out.closed = Object.fromEntries(["2027-01-02", "2027-01-08", "2027-01-11", "2027-02-20", "2027-02-22", "2027-05-10", "2027-12-31"].map((d) => [d, closedOn(d)]));
out.nextWorking = Object.fromEntries(["2027-01-02", "2027-02-21", "2027-02-20", "2027-11-04"].map((d) => [d, nextWorkingDay(d)]));
// 3. a credit's expiry on a day off moves to the next banking day (UCP 600 Art. 29 a); as stored, 06:00Z = 09:00 Moscow
out.expiryOnHoliday = homeDay(bankOpenFrom("2027-01-05T06:00:00.000Z"));
out.expiryLateEvening = homeDay(bankOpenFrom("2027-01-08T22:30:00.000Z")); // 01:30 Moscow on 9 Jan (Sat) -> 11 Jan
// 4. five banking days for examination from 30 Dec 2026 (UCP 600 Art. 14 b)
out.examineFrom30Dec = homeDay(addBankingDays("2026-12-30T10:00:00.000Z", 5));
// 5. a D/A draft, 60 days after sight, accepted 5 Nov 2026: maturity by the tenor (addDays, not moved)
out.daMaturity = homeDay(addDays("2026-11-05T09:00:00.000Z", 60)); out.daMaturityClosed = closedOn(out.daMaturity as string);
// 6. a paper valid to 15 Mar 2030 (stored 2030-03-15T06:00Z): on its last day at 10:00 Moscow the pages count it as past
const until = "2030-03-15T06:00:00.000Z", now = at("2030-03-15T07:00:00.000Z");
out.paperLeftMs = new Date(until).getTime() - now; out.paperShownAs = out.paperLeftMs as number < 0 ? "Истек" : "действует";
out.paperByHomeDay = homeDay(until) >= homeDay(now) ? "действует" : "Истек";
// 7. a file arriving at Vladivostok on 12 Jan: at 20:00 Moscow on 11 Jan (03:00 on the 12th there)
const t7 = at("2027-01-11T17:00:00.000Z");
out.vvoToday = postToday("vladivostok", t7); out.vvoCome = arrivalCome("2027-01-12T00:00:00.000Z", t7, "vladivostok"); out.vvoAhead = arrivalAhead("2027-01-12T00:00:00.000Z", t7);
console.log(JSON.stringify(out, null, 1));
