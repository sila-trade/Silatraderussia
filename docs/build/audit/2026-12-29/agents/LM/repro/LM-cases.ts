// LM: each case's goods through the rules core from the angle of law and money: the tariff line, the duty, Russia's
// Run from a stand copy of server/ (it imports ../src and @core): npx tsx scripts/lm-cases.ts "$(cat LM-cases.json)"; the input here is two JSON arrays, run each.
// own rate, excise, VAT, the customs fee, the recycling fee, marking, and every requirement each authority brings.
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { lineOf, tariffLines, dutyLine, setRates } from "@core/tariff";
import { nationalRate } from "@core/regulation/national";
import { exciseOn, exciseLine, vatRateOn, customsFee, recyclingFeeBy } from "@core/payments";
import { REQUIREMENTS, requirementsAt } from "@core/regulation";
import { authorityOf } from "@core/law";
installServerEnv(); loadTariffFile(tariffPath(process.env.TARIFF_FILE));
setRates({ USD: 82.081, EUR: 96.0, CNY: 11.6, TRY: 1.9, AED: 22.3, UZS: 0.0065, BYN: 27.5 }, { date: "2026-12-30", source: "LM" });
const auth = [...new Set(REQUIREMENTS.map((r) => authorityOf(r.body)))];
const cases = JSON.parse(process.argv[2]);
for (const c of cases) {
  const [t] = tariffLines([{ hs: c.hs, desc: c.desc ? { en: c.desc, ru: c.desc } : undefined }]) ?? [];
  const l = lineOf(c.hs);
  const line: any = { hs: c.hs, qty: c.qty ?? 1, unit: c.unit ?? "pcs", netKg: c.kg ?? 0, grossKg: c.kg ?? 0, value: c.value, currency: c.cur ?? "USD", abv: c.abv, hp: c.hp, excise: c.excise, origin: c.origin, desc: c.desc ? { en: c.desc, ru: c.desc } : undefined };
  const d: any = dutyLine(line, { currency: c.cur ?? "USD" }, false, { origin: c.origin, day: c.on ?? "2027-01-11" } as any);
  const nat = nationalRate(c.hs, c.origin, c.on ?? "2027-01-11");
  const reqs = t ? auth.flatMap((a) => requirementsAt(a, [t as any], { origin: c.origin, mode: c.mode, on: c.on ?? "2027-01-11", from: c.from, through: c.through ?? [], branded: c.branded }).map((x) => `${a}:${x.r.id}${x.r.doc ? "→" + x.r.doc : ""}${x.r.kind ? "(" + x.r.kind + ")" : ""}`)) : [];
  console.log(`\n# ${c.case} ${c.hs} ${c.origin ?? ""} ${c.mode ?? ""}`);
  console.log(" tariff:", l ? `${l.desc.ru?.slice(0, 80)} | ${l.rate}% ${l.note} ${l.until ? "до " + l.until : ""} | agencies ${JSON.stringify((t as any)?.agencies)} prohibited ${JSON.stringify((t as any)?.prohibited)} listed ${((t as any)?.listed ?? []).map((x: any) => x.reg + ":" + x.doc).join(",")}` : "NOT IN TARIFF");
  console.log(" duty:", JSON.stringify({ rub: d.rub, estimated: d.estimated, rate: d.rate, open: d.open, minimumOpen: d.minimumOpen, national: d.national ? true : undefined, basis: d.basis, pref: d.pref }));
  console.log(" national:", nat ? `${nat.row.rate}% ${nat.row.note} until ${nat.row.until} covered=${nat.covered}` : "-");
  console.log(" excise:", exciseOn([c.hs]), JSON.stringify(exciseLine(line, c.on ?? "2027-01-11")), "| VAT", vatRateOn(c.hs), "| fee", customsFee(c.value * 82, [c.hs]), "| recycling", recyclingFeeBy([c.hs]).join(","));
  console.log(" requirements:", reqs.join("  "));
}
