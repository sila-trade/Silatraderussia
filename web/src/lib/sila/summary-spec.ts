// Several invoices in one carriage (Анжелика's point 5, 14 December): the summary specification the declarant files with
// the declaration, one row per invoice line, drawn up by Sila from the lines each invoice's sender confirmed. Nobody types
// it again: a corrected invoice corrects it.
import { partDocs, withOrigin } from "./engine";
import { declItems, itemOfLine } from "./filing";
import { unitIn, type Bi } from "../i18n";
import type { Line, Shipment, State } from "./types";

export type SpecRow = { invoice: string; date?: string; desc: string; hs: string; origin?: string; qty: number; unit: string; packages: number; grossKg: number; netKg: number; value: number; currency: string; item: number };

/**
 * The summary specification of a file carrying goods of several invoices: each confirmed line with its invoice's number
 * and date, its description in Russian (as the invoice gives it, else as given), code, origin, quantity, packages, gross
 * and net weight, value and currency, and the number of the declaration's item it goes into (the items group the lines by
 * code and origin, filing.ts declItems; RL-05), with the totals (the value per currency). None while the file has fewer
 * than two invoices in.
 */
export function summarySpec(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment):
  { rows: SpecRow[]; invoices: number; packages: number; grossKg: number; netKg: number; values: { currency: string; value: number }[] } | undefined {
  const invs = partDocs(st, s, "INV").filter((d) => d.lines?.length);
  if (invs.length < 2) return undefined;
  const lines: (Line & { from: (typeof invs)[number] })[] = invs.flatMap((d) => withOrigin(st, s, d.lines!).map((l) => ({ ...l, from: d })));
  const items = declItems(st, s, lines);
  const rows = lines.map((l, i): SpecRow => ({
    invoice: l.from.number, ...(l.from.date ? { date: l.from.date } : {}), desc: (l.desc as Bi).ru?.trim() || l.desc.en, hs: l.hs, ...(l.origin ? { origin: l.origin } : {}),
    qty: l.qty, unit: l.unit, packages: Number(l.packages) || 0, grossKg: Number(l.grossKg) || 0, netKg: Number(l.netKg) || 0, value: Number(l.value) || 0,
    currency: l.currency ?? l.from.currency ?? s.currency, item: itemOfLine(items, i) }));
  const round = (n: number) => Math.round(n * 1000) / 1000, sum = (f: (r: SpecRow) => number) => round(rows.reduce((n, r) => n + f(r), 0));
  const values = [...new Set(rows.map((r) => r.currency))].map((currency) => ({ currency, value: round(rows.filter((r) => r.currency === currency).reduce((n, r) => n + r.value, 0)) }));
  return { rows, invoices: invs.length, packages: sum((r) => r.packages), grossKg: sum((r) => r.grossKg), netKg: sum((r) => r.netKg), values };
}

/** The summary specification's heading, as the declarant files it (in Russian). */
export const SPEC_HEAD = ["№", "№ товара в ДТ", "Инвойс", "Дата", "Наименование товара", "Код ТН ВЭД ЕАЭС", "Страна происхождения", "Количество", "Ед. изм.", "Мест", "Вес брутто, кг", "Вес нетто, кг", "Стоимость", "Валюта"];

/** The width of each column of the saved table, in characters. */
export const SPEC_WIDTHS = [5, 8, 16, 11, 40, 14, 10, 11, 8, 7, 12, 12, 13, 8];
/**
 * The summary specification as the table its Excel file is written from (xlsx-write.ts): the heading, each row with its
 * numbers as numbers and its codes and dates as text, so a spreadsheet in any locale reads them as written (PS-01), the
 * units in Russian, and the totals under the rows.
 */
export function summarySpecTable(spec: NonNullable<ReturnType<typeof summarySpec>>): (string | number | undefined)[][] {
  const day = (x?: string) => (x ? x.slice(0, 10).split("-").reverse().join(".") : undefined);
  const rows = spec.rows.map((r, i) => [i + 1, r.item, r.invoice, day(r.date), r.desc, r.hs, r.origin, r.qty, unitIn(r.unit, "ru"), r.packages, r.grossKg, r.netKg, r.value, r.currency]);
  const totals = spec.values.map((v, i) => [i ? undefined : "Итого", undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined,
    i ? undefined : spec.packages, i ? undefined : spec.grossKg, i ? undefined : spec.netKg, v.value, v.currency]);
  return [SPEC_HEAD, ...rows, ...totals];
}
