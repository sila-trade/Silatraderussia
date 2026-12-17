// Audit 2026-12-07 (wave 1, L6): a file built by hand to its declaration sheet, for the L6 proofs. Not a test.
import { COMMANDS, type Entered, type NewShipment } from "@core/actions";
import { setEnv, resetEnv } from "@core/env";
import { seed } from "@core/seed";
import { setRates } from "@core/tariff";
import type { State } from "@core/types";
import { FORM } from "../form";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { filingPdf } from "../../src/pdf/filing";
import { pdfText } from "../../src/reader/text";
import { withProducts } from "../products";

export const AT = "2026-10-01T09:00:00.000Z";
export const RU = { L: (b: { en: string; ru?: string }) => b.ru ?? b.en, tx: (en: string, ru?: string) => ru ?? en, lang: "ru" as const };
const imp = { org: "gorizont", person: "p-sokolova" };
export const world: { st: State } = { st: undefined as unknown as State };
let n = 0;
export const file = (id: string) => world.st.shipments.find((s) => s.id === id)!;
export const as = (org: string) => ({ org, person: Object.values(world.st.people).find((p) => p.org === org && !p.left)!.id });
const pdf = () => ({ name: `d${++n}.pdf`, size: 1000, sha256: (1000 + n).toString(16).padStart(64, "0") });
type L = { hs: string; desc: string; qty: number; unit: string; unitPrice: number; origin: string; packages: number; grossKg: number; netKg: number; [k: string]: unknown };

export function setup() { installServerEnv(); loadTariffFile(tariffPath()); }
export function fresh() {
  resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); world.st = seed(AT);
  setRates({ USD: 80, EUR: 90, CNY: 11 }, { date: "2026-10-01", source: "Bank of Russia" });
}

/** A file opened by the importer, every document of its checklist sent with the fields given. */
export function build(tag: string, ns: Partial<NewShipment> & { mode: NewShipment["mode"]; country: string; post: string; exporter: string; incoterm: string; currency: string },
  lines: L[], docs: Record<string, Record<string, unknown>> = {}) {
  const st = world.st;
  const id = COMMANDS.createShipment(st, imp, withProducts({ codes: [...new Set(lines.map((l) => l.hs))], share: true, broker: "tpartner", payment: "open", etd: "2026-09-20", eta: "2026-10-10", ...ns }) as NewShipment) as string;
  const s = file(id);
  if (s.awaitingBroker) try { COMMANDS.acceptShipment(st, as(s.awaitingBroker), id); } catch { /* already accepted */ }
  const inv = s.checklist.find((i) => i.type === "INV" && !i.part && !i.question)!;
  const total = lines.reduce((a, l) => a + l.qty * l.unitPrice, 0);
  FORM.submitDocument(st, as(inv.owner), id, inv.key, pdf(), "link", undefined, { number: `INV-${tag}`, date: "2026-09-15", currency: ns.currency, incoterm: ns.incoterm, total,
    lines: lines.map((l) => ({ ...l, desc: { en: l.desc }, value: l.qty * l.unitPrice })) } as unknown as Entered);
  for (const it of [...file(id).checklist]) {
    if (it.doc || it.question || it.type === "INV") continue;
    try { FORM.submitDocument(st, as(it.owner), id, it.key, pdf(), "link", undefined, { number: `${it.type}-${tag}`, date: "2026-09-16", ...(docs[it.type] ?? {}) } as unknown as Entered); } catch { /* not this party's */ }
  }
  return id;
}

export const heater = { hs: "8516101100", desc: "Instantaneous water heaters", qty: 1000, unit: "PCE", unitPrice: 10, packages: 100, grossKg: 2000, netKg: 1800 };
/** P1: sea CIF Saint Petersburg from China, a Chinese and a Vietnamese item, the sea waybill's shipper a forwarder. */
export const p1 = () => build("P1", { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", incoterm: "CIF Saint Petersburg", currency: "USD", billKind: "swb" },
  [{ ...heater, origin: "CN" }, { ...heater, origin: "VN", qty: 500, packages: 50, grossKg: 1000, netKg: 900 }],
  { BL: { shipper: "NINGBO HAITIAN INTERNATIONAL FORWARDING CO., LTD.", consignee: "gorizont" } });

export async function pdfOf(id: string) {
  return (await pdfText(Buffer.from((await filingPdf(world.st, file(id), world.st.orgs.tpartner, async () => null, "https://sila.test")).bytes)))!.text.replace(/\s+/g, " ");
}
