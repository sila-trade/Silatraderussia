// Worked examples: the customs value, duty, VAT, excise and fee Sila's sheet gives, against the same worked by hand
// from the line, the rate, the value and the day, to the kopeck (ТК ЕАЭС ст. 38-40, 51, 52; НК РФ ст. 160, 164, 193;
// ПП № 1637 в ред. № 1638; Решение № 160 ДТС-1; Решение КТС № 257 графа 47).
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { customsValue, itemValues } from "@core/value";
import { sheetDuty, sheetVatOf, sheetExcise, lineValues, sheetRows } from "@core/filing";
import { dts1, valueInDt } from "@core/dts";
import { customsFee } from "@core/payments";
import { seed } from "@core/seed";
import { setRates, lineOf, ettRateOn } from "@core/tariff";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../../app/server/src/core/env";
import { FORM } from "../../../app/server/test/form";
import { withProducts } from "../../../app/server/test/products";

installServerEnv(); loadTariffFile(tariffPath());
const AT = "2027-01-15T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" }, broker = { org: "tpartner", person: "p-orlov" };
let st: State; let k = 0;
const R: Record<string, number> = { USD: 78.2912, EUR: 91.5543, CNY: 10.8321, TRY: 1.9817 };
const kop = (x: number) => Math.round(x * 100 + 1e-9) / 100;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const itemOf = (id: string, type: string) => file(id).checklist.find((i) => i.type === type && !i.part && !i.question);
const addDoc = (id: string, type: string, fields: Record<string, unknown>) => {
  const doc = `DOC-W-${++k}`;
  st.docs[doc] = { id: doc, type, number: `${type}-${k}`, date: "2027-01-05", at: new Date(Date.parse("2027-01-05T00:00:00Z") + k * 3_600_000).toISOString(), version: 1, fingerprint: "x", source: "link", ...fields } as never;
  file(id).docs.push(doc); return doc;
};
type L = { hs: string; desc: string; origin: string; qty: number; unit: string; value: number; currency?: string; netKg: number; grossKg: number; abv?: number; excise?: string; hp?: number; year?: number };
type Ex = { name: string; incoterm: string; mode?: "sea" | "land" | "air" | "rail"; post?: string; country?: string; currency: string; lines: L[]; freight?: { cur: string; amt: number; after?: number }[]; ins?: { cur: string; prem: number }; afterImport?: number; after?: (id: string) => void;
  hand: { valueRub: number[]; duty: number[]; excise?: number[]; vatRate?: number[]; note: string } };
function run(e: Ex) {
  resetEnv(); st = seed(AT); setEnv({ fabricate: false, now: () => Date.parse(AT) }); setRates(R, { date: "2027-01-15", source: "Bank of Russia" });
  const codes = e.lines.map((l) => l.hs);
  const id = COMMANDS.createShipment(st, imp, withProducts({ mode: e.mode ?? "sea", country: e.country ?? e.lines[0].origin, post: e.post ?? "spb", exporter: "ningbo", currency: e.currency,
    incoterm: e.incoterm, codes, share: true, broker: "tpartner", payment: "open", ...(e.mode && e.mode !== "sea" ? {} : { billKind: "swb" }) } as never)) as string;
  COMMANDS.appointBroker(st, imp, "tpartner", true, id); COMMANDS.acceptShipment(st, broker, id);
  const total = e.lines.every((l) => !l.currency || l.currency === e.currency) ? e.lines.reduce((a, l) => a + l.value, 0) : undefined;
  const lines = e.lines.map((l) => ({ hs: l.hs, desc: { en: l.desc }, unit: l.unit, origin: l.origin, qty: l.qty, unitPrice: l.value / l.qty, value: l.value, netKg: l.netKg, grossKg: l.grossKg, packages: 1, ...(l.currency ? { currency: l.currency } : {}), ...(l.abv ? { abv: l.abv } : {}), ...(l.excise ? { excise: l.excise } : {}), ...(l.hp ? { hp: l.hp } : {}), ...(l.year ? { year: l.year } : {}) }));
  const it = itemOf(id, "INV");
  FORM.submitDocument(st, seller, id, it!.key, pdf(`INV-${e.name}`), "link", undefined, { number: `INV-${e.name}`, currency: e.currency, incoterm: e.incoterm, ...(total !== undefined ? { total } : {}), ...(e.afterImport ? { afterImport: e.afterImport } : {}),
    grossKg: e.lines.reduce((a, l) => a + l.grossKg, 0), packages: e.lines.length, lines } as never);
  const pl = itemOf(id, "PL");
  if (pl) FORM.submitDocument(st, seller, id, pl.key, pdf(`PL-${e.name}`), "link", undefined, { number: `PL-${e.name}`, packages: e.lines.length, grossKg: e.lines.reduce((a, l) => a + l.grossKg, 0), lines: lines.map((l) => ({ ...l, unitPrice: 0, value: 0 })) } as never);
  for (const f of e.freight ?? []) addDoc(id, "FREIGHT", { currency: f.cur, total: f.amt, ...(f.after ? { afterImport: f.after } : {}) });
  if (e.ins) addDoc(id, "INSPOL", { currency: e.ins.cur, total: 1, premium: e.ins.prem });
  e.after?.(id);
  const s = file(id), v = customsValue(st, s), lv = lineValues(st, s), d = sheetDuty(st, s), vat = sheetVatOf(st, s), x = sheetExcise(st, s), dt = dts1(st, s), vd = valueInDt(st, s);
  const fee = customsFee(vd, codes);
  // by hand
  const hv = e.hand.valueRub.map(kop), hd = e.hand.duty.map(kop), hx = (e.hand.excise ?? hv.map(() => 0)).map(kop);
  const hvat = hv.map((vv, i) => kop((vv + hd[i] + hx[i]) * (e.hand.vatRate?.[i] ?? 0.22)));
  const hsum = kop(hv.reduce((a, b) => a + b, 0));
  const sila = { value: vd, items: dt?.map((i) => i.box25.rub) ?? lv?.map(kop), duty: kop(d.claim.rub), dutyEach: d.claim.each.map((q) => q.rub), vat: vat?.rub, vatEach: vat?.each, excise: x.rub, fee, complete: v.complete, freight: v.freight.state, ins: v.insurance.state, unweighed: (d as { unweighed?: boolean }).unweighed };
  const hand = { value: hsum, items: hv, duty: kop(hd.reduce((a, b) => a + b, 0)), dutyEach: hd, vat: kop(hvat.reduce((a, b) => a + b, 0)), vatEach: hvat, excise: kop(hx.reduce((a, b) => a + b, 0)), fee: customsFee(hsum, codes) };
  const diff = (a?: number, b?: number) => (a === undefined || b === undefined ? "n/a" : kop(a - b));
  const ok = [diff(sila.value, hand.value), diff(sila.duty, hand.duty), diff(sila.vat, hand.vat), diff(sila.excise, hand.excise), diff(sila.fee, hand.fee)];
  const verdict = ok.every((q) => q === 0) ? "pass" : "DIFF";
  const rows = sheetRows(st, s, st.orgs["tpartner"], { L: (b: { en: string; ru?: string }) => b.ru ?? b.en, tx: (_en: string, ru: string) => ru, lang: "ru" } as never).filter((r) => r.group === "value").map((r) => `${r.k}: ${r.v}`);
  return { name: e.name, incoterm: e.incoterm, note: e.hand.note, verdict, diffs: { value: ok[0], duty: ok[1], vat: ok[2], excise: ok[3], fee: ok[4] }, sila, hand, rows };
}
const r = R;
const EX: Ex[] = [
  // 10 roasted coffee of Germany from 2 January 2027: ПП № 1807 of 26.12.2026 put 25 %, not less than 2,69 EUR/kg
  { name: "W10-coffee-DE-pp1807", incoterm: "FOB Hamburg", country: "DE", currency: "EUR", lines: [{ hs: "0901210001", desc: "Roasted coffee beans, arabica", origin: "DE", qty: 1000, unit: "kg", value: 9000, netKg: 1000, grossKg: 1100 }],
    freight: [{ cur: "EUR", amt: 500 }], hand: { valueRub: [9500 * r.EUR], duty: [Math.max(0.25 * kop(9500 * r.EUR), 2.69 * 1000 * r.EUR)], note: "ПП 2240 в ред. ПП 1807: 25 %, не менее 2,69 EUR/кг" } },
  // 11 reduced VAT 10 % (ПП № 908): potato flour 1105100000 of Belarus? no, of China
  { name: "W11-vat10-flour", incoterm: "CFR Saint Petersburg", currency: "USD", lines: [{ hs: "1105100000", desc: "Potato flour", origin: "CN", qty: 20000, unit: "kg", value: 14000, netKg: 20000, grossKg: 20400 }],
    hand: { valueRub: [14000 * r.USD], duty: [], vatRate: [0.10], note: "НДС 10 % (ПП 908), CFR: страхование не добавлено" } },
  // 12 the preference without its certificate: Egyptian goods on the list, duty at the full ЕТТ rate
  { name: "W12-pref-EG-no-certificate", incoterm: "FOB Alexandria", country: "EG", currency: "USD", lines: [{ hs: "0604201100", desc: "Fresh moss and lichens", origin: "EG", qty: 500, unit: "kg", value: 3000, netKg: 500, grossKg: 550 }],
    freight: [{ cur: "USD", amt: 400 }], hand: { valueRub: [3400 * r.USD], duty: [], note: "преференция без сертификата: ставка ЕТТ полностью" } },
  // 13 CIP by air with the seller's insurance: the price only, nothing added
  { name: "W13-CIP-air", incoterm: "CIP Moscow Sheremetyevo", mode: "air", post: "airport", country: "DE", currency: "EUR", lines: [{ hs: "8482109001", desc: "Ball bearings", origin: "DE", qty: 100, unit: "PCE", value: 2500, netKg: 40, grossKg: 45 }],
    hand: { valueRub: [2500 * r.EUR], duty: [], note: "CIP: страхование продавца в цене" } },
];
for (const e of EX) if (!e.hand.duty.length) e.hand.duty = e.hand.valueRub.map((vv, i) => { const t = ettRateOn(e.lines[i].hs, "2027-01-15"); return ((t?.rate ?? 0) / 100) * kop(vv); });
const out = EX.map((e) => { try { return run(e); } catch (err) { return { name: e.name, error: String(err).slice(0, 400) }; } });
console.log(JSON.stringify(out, null, 1));
// the fee at each band's edge (ПП № 1637 в ред. № 1638, п. 1: «не превышает … включительно»)
const edges = [200_000, 200_000.01, 450_000, 450_000.01, 1_200_000, 1_200_000.01, 2_700_000, 2_700_000.01, 4_200_000, 4_200_000.01, 5_500_000, 5_500_000.01, 10_000_000, 10_000_000.01];
console.log(JSON.stringify(edges.map((v) => [v, customsFee(v)])));
