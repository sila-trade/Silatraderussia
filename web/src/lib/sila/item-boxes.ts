// The declaration's boxes of each item that Sila can fill from the file (Решение КТС № 257, графы 36, 37, 45, 46, 47), each
// from the one reading of the fact it states: the customs value and the dollars from the declaration of customs value
// (dts.ts), the duty, VAT and excise from the estimate the sheet shows (filing.ts), by the lines of the item (DT-06).
// A box whose code or amount Sila doesn't hold is left out, never guessed: it is the broker's.
import { docOf, goodsLines } from "./engine";
import { declItems, sheetDuty, sheetExcise, sheetVatOf } from "./filing";
import { BENEFIT_CODES, EXEMPT_BENEFIT, FTA_BENEFIT } from "./classifiers";
import { dts1 } from "./dts";
import { customsFee, exciseOn } from "./payments";
import { customsValue } from "./value";
import { dutyUnsure } from "./tariff";
import type { Shipment, State } from "./types";

/**
 * One line of box 47: a payment's kind in the classifier of payments (Решение КТС № 378, прил. 9: 1010 the customs fee,
 * 2010 the import duty, 2050 the anti-dumping duty, 5010 the VAT), its base in roubles, its rate and its amount. The
 * excise has no kind here: the classifier's code runs by the goods (the broker's), `excise` names it. The method of
 * payment (СП) is the broker's.
 */
export type Box47Row = { kind?: "1010" | "2010" | "2050" | "5010"; excise?: true; base: number; rate: string; rub: number };
/** The rows, with the import duty's, the VAT's and the excise's amounts by name for a reader that wants one of them. */
export type Box47 = Box47Row[] & { duty?: number; vat?: number; excise?: number };
export type ItemBoxes = {
  no: number; hs: string;
  /** графа 36: the benefit asked for each charge, as the box takes it: fees, duty, excise, VAT, written together */
  box36?: string;
  /** графа 37, first subsection: the procedure asked for and the one before it (the second subsection's width differs in
   * the order and its classifier: the broker's) */
  box37?: string;
  /** графа 45: the customs value in roubles; графа 46: the statistical value in US dollars */
  box45?: number; box46?: number;
  /** графа 47: the charges the item owes, a row for each kind, each where Sila can work it out; a duty at the rate of nothing has no row */
  box47: Box47;
};
/** The amount of a kind of charge in an item's box 47, none where it has no row. */
export const box47Of = (rows: Box47Row[], kind: "2010" | "2050" | "5010" | "excise") => rows.find((r) => (kind === "excise" ? r.excise : r.kind === kind))?.rub;
const named = (rows: Box47Row[]): Box47 => Object.assign(rows, { duty: box47Of(rows, "2010"), vat: box47Of(rows, "5010"), excise: box47Of(rows, "excise") });

const kop = (x: number) => Math.round(x * 100) / 100;
const pct = (x: number) => `${String(x).replace(".", ",")} %`;

export function itemBoxes(st: State, s: Shipment): ItemBoxes[] {
  // (the invoice's lines, as the sheet's duty reads them: a file whose invoice has none has no items here)
  const lines = docOf(st, s, "INV")?.lines?.length ? goodsLines(st, s) : [], items = declItems(st, s, lines), est = sheetDuty(st, s), values = dts1(st, s);
  const union = "union" in est, vat = union ? undefined : sheetVatOf(st, s), xs = lines.length ? sheetExcise(st, s) : undefined;
  // (the VAT's base takes the excise: where Sila can't work the excise out for every line, the sheet says the VAT is without
  // it, and neither is stated by item)
  const exciseKnown = !lines.some((l) => exciseOn([l.hs])) || !!xs?.whole;
  const sum = (it: { lines: number[] }, each: number[]) => kop(it.lines.reduce((a, i) => a + (each[i] ?? 0), 0));
  const sure = !union && est.rated && !est.unweighed;
  // (the rate each line may claim: its agreement's or its preference's only where the document of origin bears it out, L6-04)
  const may = est.claim.each;
  const exciseOf = (i: number) => { const x = xs?.each[i]; return x && "rub" in x ? x.rub : 0; };
  // (a line's duty element: the exemption's code, the agreement's, the preference's, or none asked; «-» where no rate is
  // set; none where the classifier of the library holds no code for the benefit, the broker's)
  const dutyBenefit = (i: number): string | undefined => {
    const ex = s.dutyExempt;
    if (ex && ex.basis !== "repaired" && ex.basis !== "industry" && ex.codes.some((c) => !!lines[i]?.hs && lines[i].hs.startsWith(c))) return EXEMPT_BENEFIT[ex.basis];
    if (ex?.basis === "repaired") return undefined;
    const x = may[i];
    if (!x) return undefined;
    if (dutyUnsure(x)) return BENEFIT_CODES.unset;
    return x.fta ? FTA_BENEFIT[x.fta.country] : x.pref === "developing" ? BENEFIT_CODES.developing : x.pref === "least" ? BENEFIT_CODES.least : BENEFIT_CODES.none;
  };
  const benefit = (it: { lines: number[] }) => {
    const d = [...new Set(it.lines.map(dutyBenefit))];
    if (d.length !== 1 || !d[0]) return undefined;
    return `${BENEFIT_CODES.none}${d[0]}${it.lines.some((i) => exciseOn([lines[i].hs])) ? BENEFIT_CODES.exciseNone : BENEFIT_CODES.unset}${BENEFIT_CODES.none}`;
  };
  const rateOf = (it: { lines: number[] }) => [...new Set(it.lines.map((i) => (may[i].specific ? may[i].note : pct(may[i].rate))))].join("; ");
  const total = customsValue(st, s);
  return items.map((it, k) => {
    const duty = sum(it, may.map((x) => x.rub)), ad = sum(it, may.map((x) => x.adRub)), base = sum(it, may.map((x) => x.valueRub));
    const exciseKop = sum(it, lines.map((_, i) => exciseOf(i)));
    const rows: Box47Row[] = !sure ? [] : [
      // (the customs fee is the declaration's, by its whole value: on its first item)
      ...(k === 0 && total.invoice && total.rated ? [{ kind: "1010" as const, base: kop(total.rub), rate: "", rub: customsFee(total.rub, lines.map((l) => l.hs)) }] : []),
      ...(it.lines.every((i) => !dutyUnsure(may[i])) && duty > 0 ? [{ kind: "2010" as const, base, rate: rateOf(it), rub: duty }] : []),
      ...(ad > 0 ? [{ kind: "2050" as const, base, rate: [...new Set(it.lines.filter((i) => may[i].adRub > 0).map((i) => pct(may[i].antiDumping!.rate)))].join("; "), rub: ad }] : []),
      ...(exciseKnown && xs?.whole && it.lines.some((i) => exciseOn([lines[i].hs])) ? [{ excise: true as const, base, rate: "", rub: exciseKop }] : []),
      ...(vat && exciseKnown ? [{ kind: "5010" as const, base: kop(base + duty + exciseKop), rate: [...new Set(it.lines.map((i) => pct(Math.round(vat.rateEach[i] * 100))))].join("; "), rub: sum(it, vat.each) }] : []),
    ];
    return {
      no: k + 1, hs: it.hs,
      ...(sure ? { box36: benefit(it) } : {}),
      // (goods returned or repaired come under a procedure of their own: Sila's sheet states «ИМ 40» for the file, and no
      // previous procedure is held). Box 37 is seven digits: the procedure declared, the previous one, then the feature of
      // the declaring, «4000000» with neither (Решение КТС № 257, графа 37)
      ...(s.dutyExempt ? {} : { box37: "4000000" }),
      ...(values?.[k] ? { box45: values[k].box25.rub, box46: values[k].box25.usd } : {}),
      box47: named(rows),
    };
  });
}
