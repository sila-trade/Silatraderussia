import { describe, expect, it } from "vitest";
import { readLines } from "../../src/reader/rules";
import { prefill } from "../../src/reader/fields";
import type { TextLine } from "../../src/reader/text";

// A3-01 (QA RD-04, partly reopened): a Russian packing list whose weights are all printed with three decimals after a
// comma, kilograms and grams as 1C and Excel print them ("162,840" is 162,84 kg), with no figure of one or two decimals
// on the page. The reader takes the comma for a thousands separator and lays 162 840 and 177 000 kg on the form as sure.
const line = (y: number, h: number, words: [string, number, number][]): TextLine =>
  ({ page: 1, y, text: words.map((w) => w[0]).join(" "), words: words.map(([s, x0, x1]) => ({ s, x: x0, y, w: x1 - x0, h })) });
const PL: TextLine[] = [
  line(760, 12, [["Упаковочный лист", 46, 140]]),
  line(710.1, 7.5, [["Номер", 46, 80], ["Дата", 174, 194]]),
  line(699.0, 9.1, [["PL-26-0217", 46, 130], ["12.11.2026", 174, 234]]),
  line(604.5, 7.5, [["Наименование товара", 45, 140], ["Код ТН ВЭД", 250, 300], ["Мест", 320, 345], ["Нетто, кг", 370, 410], ["Брутто, кг", 450, 495]]),
  line(581.7, 9.1, [["Сыр полутвердый", 45, 140], ["0406908800", 250, 300], ["12", 320, 330], ["162,840", 380, 405], ["177,000", 450, 495]]),
  line(551.4, 9.1, [["Итого", 45, 70], ["12", 320, 330], ["162,840", 380, 405], ["177,000", 450, 495]]),
];

describe("A3-01: three-decimal comma weights on a Russian packing list", () => {
  it("are read as kilograms with grams, or left for the sender to check; never a thousand times heavier and sure", () => {
    const { entered, doubt } = prefill(readLines("PL", PL), 0.9);
    const weights = [
      ...(["netKg", "grossKg"] as const).map((k) => ({ at: k, v: (entered as Record<string, unknown>)[k] as number | undefined })),
      ...(entered.lines ?? []).flatMap((l, i) => [{ at: `lines.${i}.netKg`, v: l.netKg }, { at: `lines.${i}.grossKg`, v: l.grossKg }]),
    ].filter((w) => w.v);
    expect(weights.length).toBeGreaterThan(0);
    // each weight laid on the form unmarked is the document's: 162,84 or 177 kg
    for (const w of weights.filter((x) => !doubt.includes(x.at))) expect(w.v!, w.at).toBeLessThan(1000);
  });
});
