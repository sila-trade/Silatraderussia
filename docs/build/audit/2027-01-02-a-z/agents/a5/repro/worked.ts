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
  // 1 FOB Ningbo, office desks 9403105100: 10 % + 0,06 EUR/kg (ЕТТ); freight USD; buyer's insurance premium USD
  { name: "W01-FOB-USD", incoterm: "FOB Ningbo", currency: "USD", lines: [{ hs: "9403105100", desc: "Steel office desks", origin: "CN", qty: 20, unit: "PCE", value: 4000, netKg: 1000, grossKg: 1100 }],
    freight: [{ cur: "USD", amt: 650 }], ins: { cur: "USD", prem: 12.5 },
    hand: { valueRub: [(4000 + 650 + 12.5) * r.USD], duty: [Math.max(0, 0.10 * kop((4000 + 650 + 12.5) * r.USD)) + 0.06 * 1000 * r.EUR], note: "10 % + 0,06 EUR/кг нетто" } },
  // 2 CIF Saint Petersburg in EUR, bearings 8482100009 (ЕТТ rate read from the tariff), no additions
  { name: "W02-CIF-EUR", incoterm: "CIF Saint Petersburg", currency: "EUR", lines: [{ hs: "8482109001", desc: "Ball bearings", origin: "DE", qty: 1000, unit: "PCE", value: 12345.67, netKg: 400, grossKg: 450 }],
    hand: { valueRub: [12345.67 * r.EUR], duty: [], note: "ЕТТ ad valorem" } },
  // 3 FCA Shenzhen in CNY, routers 8517620003, freight in USD, two lines (carriage by gross weight)
  { name: "W03-FCA-CNY-freightUSD", incoterm: "FCA Shenzhen", mode: "air", post: "airport", currency: "CNY", lines: [
      { hs: "8517620003", desc: "Wi-Fi routers", origin: "CN", qty: 500, unit: "PCE", value: 98765.43, netKg: 300, grossKg: 360 },
      { hs: "8544429007", desc: "Cables", origin: "CN", qty: 500, unit: "PCE", value: 4321.09, netKg: 90, grossKg: 100 }],
    freight: [{ cur: "USD", amt: 1234.56 }],
    hand: { valueRub: [98765.43 * r.CNY + 1234.56 * r.USD * 360 / 460, 4321.09 * r.CNY + 1234.56 * r.USD * 100 / 460], duty: [], note: "фрахт по весу брутто" } },
  // 4 one invoice in two currencies
  { name: "W04-two-currencies", incoterm: "CIF Saint Petersburg", currency: "USD", lines: [
      { hs: "8482109001", desc: "Ball bearings", origin: "CN", qty: 100, unit: "PCE", value: 1000, netKg: 40, grossKg: 45 },
      { hs: "8482109001", desc: "Ball bearings", origin: "CN", qty: 100, unit: "PCE", value: 900, currency: "EUR", netKg: 40, grossKg: 45 }],
    hand: { valueRub: [1000 * r.USD, 900 * r.EUR], duty: [], note: "две валюты" } },
  // 5 DAP Moscow by road, after-import costs shown apart on the invoice
  { name: "W05-DAP-afterImport", incoterm: "DAP Moscow", mode: "land", post: "verkhny_lars", currency: "EUR", lines: [{ hs: "6302310009", desc: "Bed linen of cotton", origin: "TR", qty: 1000, unit: "PCE", value: 20000, netKg: 900, grossKg: 1000 }],
    afterImport: 1500, hand: { valueRub: [(20000 - 1500) * r.EUR], duty: [0.49 * 900 * r.EUR], note: "минус доставка после ввоза" } },
  // 6 DDP
  { name: "W06-DDP", incoterm: "DDP Moscow", mode: "land", post: "verkhny_lars", currency: "EUR", lines: [{ hs: "8482109001", desc: "Ball bearings", origin: "TR", qty: 100, unit: "PCE", value: 5000, netKg: 40, grossKg: 45 }],
    hand: { valueRub: [5000 * r.EUR], duty: [], note: "DDP как есть" } },
  // 7 EXW with freight in EUR and USD (two carriers)
  { name: "W07-EXW-two-carriers", incoterm: "EXW Munich", mode: "air", post: "airport", country: "DE", currency: "EUR", lines: [{ hs: "9018905001", desc: "Medical instruments", origin: "DE", qty: 10, unit: "PCE", value: 30000, netKg: 20, grossKg: 25 }],
    freight: [{ cur: "EUR", amt: 300 }, { cur: "USD", amt: 900 }], hand: { valueRub: [30000 * r.EUR + 300 * r.EUR + 900 * r.USD], duty: [], note: "два перевозчика" } },
  // 8 wine 2204217900 from Italy (unfriendly: national rate?), 0,75 l bottles, excise 158 ₽/l (2027)
  { name: "W08-wine-IT", incoterm: "FOB Genoa", country: "IT", currency: "EUR", lines: [{ hs: "2204217900", desc: "White wine PGI, 0.75 l bottles, 12 %", origin: "IT", qty: 1200, unit: "bottles", value: 4800, netKg: 1100, grossKg: 1500, abv: 12, excise: "wine" }],
    freight: [{ cur: "EUR", amt: 700 }], hand: { valueRub: [(4800 + 700) * r.EUR], duty: [Math.max(0.25 * kop((4800 + 700) * r.EUR), 2 * 900 * r.USD)], excise: [900 * 158], note: "вино, ПП 2240: 25 %, не менее 2 USD/л" } },
  { name: "W08b-wine-IT-cartons", incoterm: "FOB Genoa", country: "IT", currency: "EUR", lines: [{ hs: "2204217900", desc: "White wine PGI 12 %, carton 12 x 0,75 l", origin: "IT", qty: 100, unit: "cartons", value: 4800, netKg: 1100, grossKg: 1500, abv: 12, excise: "wine" }],
    freight: [{ cur: "EUR", amt: 700 }], hand: { valueRub: [(4800 + 700) * r.EUR], duty: [Math.max(0.25 * kop((4800 + 700) * r.EUR), 2 * 900 * r.USD)], excise: [900 * 158], note: "вино в коробках: литры не из бутылок" } },
  { name: "W08c-wine-cartons-litres-stated", incoterm: "FOB Genoa", country: "IT", currency: "EUR", lines: [{ hs: "2204217900", desc: "White wine PGI 12 %, carton 12 x 0,75 l", origin: "IT", qty: 100, unit: "cartons", value: 4800, netKg: 1100, grossKg: 1500, abv: 12, excise: "wine" }],
    freight: [{ cur: "EUR", amt: 700 }], hand: { valueRub: [(4800 + 700) * r.EUR], duty: [Math.max(0.25 * kop((4800 + 700) * r.EUR), 2 * 900 * r.USD)], excise: [900 * 158], note: "литры указаны брокером (гр. 41)" }, after: (id) => COMMANDS.stateDeclarationBoxes(st, broker, id, { litres: { "1": 900 } }) },
  // 9 car 8703 (excise by hp)
  { name: "W09-car-CN", incoterm: "FOB Shanghai", post: "vladivostok", currency: "CNY", lines: [{ hs: "8703800003", desc: "Electric passenger car", origin: "CN", qty: 1, unit: "PCE", value: 150000, netKg: 1900, grossKg: 2000, hp: 218, year: 2026 }],
    freight: [{ cur: "USD", amt: 1500 }], hand: { valueRub: [150000 * r.CNY + 1500 * r.USD], duty: [], excise: [218 * 1069], note: "акциз 1069 ₽/л.с." } },
];
// fill the ad valorem duty from the tariff on the day (the ЕТТ, no national rate here) where the hand list is empty
for (const e of EX) if (!e.hand.duty.length) e.hand.duty = e.hand.valueRub.map((vv, i) => { const t = ettRateOn(e.lines[i].hs, "2027-01-15"); return ((t?.rate ?? 0) / 100) * kop(vv); });
const out = EX.map((e) => { try { return run(e); } catch (err) { return { name: e.name, error: String(err).slice(0, 400) }; } });
console.log(JSON.stringify(out, null, 1));
