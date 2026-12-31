// The goods of the declaration sheet as a file the declarant's program reads (audit 3, BC-02; the owner, 31 December):
// the same columns in the same order in every file, in the order of the declaration's boxes, so a program's import is set
// up once. Excel (xlsx-write.ts) keeps numbers as numbers and codes as text; the CSV is the Russian-locale one: «;»
// between values, a decimal comma, UTF-8 with its BOM.
import { box31, box44, declItems, itemOfLine, packedLines, tariffQty } from "./filing";
import { ruOf } from "../i18n";
import type { Line, Shipment, State } from "./types";

/** The heading, in Russian, each column with its box of the declaration (Решение КТС № 257). */
export const GOODS_HEAD = ["№ товара (32)", "Код ТН ВЭД ЕАЭС (33)", "Описание товара (31)", "Страна происхождения (34)", "Вес брутто, кг (35)",
  "Вес нетто, кг (38)", "Количество в доп. ед. (41)", "Доп. ед. изм. (41)", "Фактурная стоимость (42)", "Валюта (22)", "Количество мест (31)", "Документы, коды (44)"];
/** The width of each column of the saved workbook, in characters. */
export const GOODS_WIDTHS = [8, 14, 48, 10, 12, 12, 12, 16, 14, 8, 10, 30];

/**
 * The sheet's goods as rows under GOODS_HEAD: each line of the goods with the declaration's item it goes into, its code
 * as text, its box 31 description, its origin's code, its weights and packages as packed, its quantity in the tariff's
 * supplementary unit where the code has one, its value and currency, and the codes of the documents in box 44.
 */
export function goodsExport(st: State, s: Shipment, lines: Line[], currency?: string): (string | number | undefined)[][] {
  const packed = packedLines(st, s, lines), items = declItems(st, s, lines);
  const docs = [...new Set(box44(st, s).map((x) => x.code).filter((c): c is string => !!c))].join("; ");
  return [GOODS_HEAD, ...lines.map((l, i) => {
    const p = packed.lines[i], tq = tariffQty(l, p), extra = tq && tq.unit.en !== "kg" ? tq : undefined;
    return [itemOfLine(items, i), l.hs, ruOf(box31(l)), l.origin, p.grossKg || undefined, p.netKg || undefined, extra?.qty, extra ? ruOf(extra.unit) : undefined,
      Number(l.value) || 0, l.currency ?? currency ?? s.currency, p.packages || undefined, docs || undefined];
  })];
}

/** Rows as a Russian-locale CSV: «;» between values, a decimal comma, a value with «;», a quote or a line break quoted,
 * lines ended CRLF, UTF-8 with its BOM so a spreadsheet reads the Cyrillic. */
export function csvOf(rows: (string | number | undefined)[][]): string {
  const cell = (v: string | number | undefined) => {
    if (v === undefined) return "";
    const t = typeof v === "number" ? String(v).replace(".", ",") : v;
    return /[;"\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  return "\uFEFF" + rows.map((r) => r.map(cell).join(";")).join("\r\n") + "\r\n";
}
