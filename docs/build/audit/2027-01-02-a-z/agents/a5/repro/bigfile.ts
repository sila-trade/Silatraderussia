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
// A big file: an invoice of N lines (3 000, 5 000) through the real commands, each step timed, and the size of what
// a submission sends and what the file holds.
import { runChecks as checks } from "@core/engine";
const ms = (t: number) => Math.round(performance.now() - t);
for (const N of [500, 3000, 5000]) {
  resetEnv(); st = seed(AT); setEnv({ fabricate: false, now: () => Date.parse(AT) }); setRates(R, { date: "2027-01-15", source: "Bank of Russia" });
  const codes = ["8482109001", "8517620003", "9403105100", "8544429007"];
  const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB Ningbo", codes, share: true, broker: "tpartner", payment: "open", billKind: "swb" } as never)) as string;
  COMMANDS.appointBroker(st, imp, "tpartner", true, id); COMMANDS.acceptShipment(st, broker, id);
  const lines = Array.from({ length: N }, (_, i) => ({ hs: codes[i % 4], desc: { en: `Article ${i + 1}, steel ball bearing type 62${i % 100} with seals` }, unit: "PCE", origin: "CN", qty: 10 + (i % 7), unitPrice: 3.5, value: (10 + (i % 7)) * 3.5, netKg: 2 + (i % 5), grossKg: 2.5 + (i % 5), packages: 1 }));
  const total = Math.round(lines.reduce((a, l) => a + l.value, 0) * 100) / 100;
  const inv = { number: `INV-BIG-${N}`, currency: "USD", incoterm: "FOB Ningbo", total, grossKg: lines.reduce((a, l) => a + l.grossKg, 0), packages: N, lines };
  const body = JSON.stringify({ fields: inv });
  const out: Record<string, unknown> = { lines: N, bodyBytes: body.length, over1MB: body.length > 1024 * 1024 };
  let t = performance.now();
  try { FORM.submitDocument(st, seller, id, itemOf(id, "INV")!.key, pdf(`INV-${N}`), "link", undefined, inv as never); out.submitInvMs = ms(t); } catch (e) { out.submitInv = String(e).slice(0, 200); }
  t = performance.now();
  try { FORM.submitDocument(st, seller, id, itemOf(id, "PL")!.key, pdf(`PL-${N}`), "link", undefined, { number: `PL-${N}`, packages: N, grossKg: inv.grossKg, lines: lines.map((l) => ({ ...l, unitPrice: 0, value: 0 })) } as never); out.submitPlMs = ms(t); } catch (e) { out.submitPl = String(e).slice(0, 200); }
  addDoc(id, "FREIGHT", { currency: "USD", total: 4000 });
  const s = file(id);
  t = performance.now(); customsValue(st, s); out.valueMs = ms(t);
  t = performance.now(); const d = sheetDuty(st, s); out.dutyMs = ms(t); out.duty = Math.round(d.claim.rub);
  t = performance.now(); const v = sheetVatOf(st, s); out.vatMs = ms(t);
  t = performance.now(); sheetRows(st, s, st.orgs["tpartner"], { L: (b: { en: string; ru?: string }) => b.ru ?? b.en, tx: (_en: string, ru: string) => ru, lang: "ru" } as never); out.sheetMs = ms(t);
  t = performance.now(); try { const c = (checks as unknown as (a: State, b: typeof s) => unknown[])(st, s); out.checksMs = ms(t); out.checks = Array.isArray(c) ? c.length : typeof c; } catch (e) { out.checks = String(e).slice(0, 120); }
  t = performance.now(); dts1(st, s); out.dtsMs = ms(t);
  out.fileStateBytes = JSON.stringify({ s, docs: s.docs.map((x) => st.docs[x]) }).length;
  console.log(JSON.stringify(out));
}
