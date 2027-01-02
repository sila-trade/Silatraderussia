// ПП № 1807 от 26.12.2026 (в силу 02.01.2027) against Sila's national rates: the duty on a line from an unfriendly state
// on 2027-01-15, as the core gives it, and by the amended row.
import { resetEnv, setEnv } from "@core/env";
import { setRates, dutyLine } from "@core/tariff";
import { installServerEnv, loadTariffFile, tariffPath } from "../../../app/server/src/core/env";
installServerEnv(); loadTariffFile(tariffPath()); resetEnv(); setEnv({ fabricate: false, now: () => Date.parse("2027-01-15T09:00:00Z") });
const EUR = 91.5543; setRates({ USD: 78.2912, EUR }, { date: "2027-01-15", source: "Bank of Russia" });
const kop = (x: number) => Math.round(x * 100 + 1e-9) / 100;
const cases = [
  { hs: "0901210001", desc: "Кофе жареный в зернах, арабика", origin: "DE", qty: 1000, unit: "kg", netKg: 1000, value: 9000, currency: "EUR", rate: 25, min: 2.69, per: "kg" },
  { hs: "2202910000", desc: "Безалкогольное пиво", origin: "DE", qty: 10000, unit: "l", netKg: 10000, value: 6000, currency: "EUR", rate: 0, min: 0.45, per: "l", only: true },
];
for (const c of cases) {
  const l = { hs: c.hs, desc: c.desc, origin: c.origin, qty: c.qty, unit: c.unit, netKg: c.netKg, grossKg: c.netKg, value: c.value, currency: c.currency } as never;
  const got = dutyLine(l, { currency: c.currency } as never, false, undefined, 1, 1, c.value * EUR);
  const v = c.value * EUR, spec = c.min * c.qty * EUR;
  const should = c.only ? spec : Math.max(v * c.rate / 100, spec);
  console.log(JSON.stringify({ hs: c.hs, origin: c.origin, sila: kop(got.rub), silaNote: (got as { note?: string }).note ?? null, pp1807: kop(should), short: kop(should - got.rub) }));
}
