// Several invoices in one carriage (Анжелика's point 5, 14 December): the summary specification the declarant files with
// the declaration, one row per invoice line, drawn up by Sila from the lines each invoice's sender confirmed. Nobody types
// it again: a corrected invoice corrects it.
import { partDocs } from "./engine";
import { unitIn, type Bi } from "../i18n";
import type { Shipment, State } from "./types";

export type SpecRow = { invoice: string; date?: string; desc: string; hs: string; qty: number; unit: string; packages: number; grossKg: number; value: number; currency: string };

/**
 * The summary specification of a file carrying goods of several invoices: each confirmed line with its invoice's number
 * and date, its description in Russian (as the invoice gives it, else as given), code, quantity, packages, gross weight,
 * value and currency, and the totals (the value per currency). None while the file has fewer than two invoices in.
 */
export function summarySpec(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment):
  { rows: SpecRow[]; invoices: number; packages: number; grossKg: number; values: { currency: string; value: number }[] } | undefined {
  const invs = partDocs(st, s, "INV").filter((d) => d.lines?.length);
  if (invs.length < 2) return undefined;
  const rows = invs.flatMap((d) => d.lines!.map((l): SpecRow => ({
    invoice: d.number, ...(d.date ? { date: d.date } : {}), desc: (l.desc as Bi).ru?.trim() || l.desc.en, hs: l.hs, qty: l.qty, unit: l.unit,
    packages: Number(l.packages) || 0, grossKg: Number(l.grossKg) || 0, value: Number(l.value) || 0, currency: l.currency ?? d.currency ?? s.currency })));
  const round = (n: number) => Math.round(n * 1000) / 1000;
  const values = [...new Set(rows.map((r) => r.currency))].map((currency) => ({ currency, value: round(rows.filter((r) => r.currency === currency).reduce((n, r) => n + r.value, 0)) }));
  return { rows, invoices: invs.length, packages: round(rows.reduce((n, r) => n + r.packages, 0)), grossKg: round(rows.reduce((n, r) => n + r.grossKg, 0)), values };
}

/** The summary specification as a table to save (CSV, semicolon-separated as Russian spreadsheets read it). */
export function summarySpecCsv(spec: NonNullable<ReturnType<typeof summarySpec>>): string {
  const cell = (v: string | number) => { const x = String(v); return /[;"\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
  const head = ["№", "Инвойс", "Дата", "Наименование товара", "Код ТН ВЭД ЕАЭС", "Количество", "Ед. изм.", "Мест", "Вес брутто, кг", "Стоимость", "Валюта"];
  const lines = spec.rows.map((r, i) => [i + 1, r.invoice, r.date?.slice(0, 10) ?? "", r.desc, r.hs, r.qty, unitIn(r.unit, "ru"), r.packages, r.grossKg, r.value, r.currency].map(cell).join(";"));
  return [head.join(";"), ...lines].join("\n");
}
