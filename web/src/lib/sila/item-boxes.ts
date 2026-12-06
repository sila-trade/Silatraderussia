// The declaration's boxes of each item that Sila can fill from the file (Решение КТС № 257, графы 36, 37, 45, 46, 47), each
// from the one reading of the fact it states: the customs value and the dollars from the declaration of customs value
// (dts.ts), the duty, VAT and excise from the estimate the sheet shows (filing.ts), by the lines of the item (DT-06).
// A box whose code or amount Sila doesn't hold is left out, never guessed: it is the broker's.
import { docOf, goodsLines } from "./engine";
import { declItems, prefClaimUnmet, sheetDuty, sheetExcise, sheetVatOf } from "./filing";
import { BENEFIT_CODES } from "./classifiers";
import { dts1 } from "./dts";
import { exciseOn } from "./payments";
import { dutyUnsure } from "./tariff";
import type { Shipment, State } from "./types";

export type ItemBoxes = {
  no: number; hs: string;
  /** графа 36: the benefit asked for each charge, as the box takes it: fees, duty, excise, VAT */
  box36?: string;
  /** графа 37, first subsection: the procedure asked for and the one before it (the second subsection's width differs in
   * the order and its classifier: the broker's) */
  box37?: string;
  /** графа 45: the customs value in roubles; графа 46: the statistical value in US dollars */
  box45?: number; box46?: number;
  /** графа 47: the charges the item owes, in roubles, each where Sila can work it out */
  box47: { duty?: number; vat?: number; excise?: number };
};

const kop = (x: number) => Math.round(x * 100) / 100;

export function itemBoxes(st: State, s: Shipment): ItemBoxes[] {
  // (the invoice's lines, as the sheet's duty reads them: a file whose invoice has none has no items here)
  const lines = docOf(st, s, "INV")?.lines?.length ? goodsLines(st, s) : [], items = declItems(st, s, lines), est = sheetDuty(st, s), values = dts1(st, s);
  const union = "union" in est, vat = union ? undefined : sheetVatOf(st, s), xs = lines.length ? sheetExcise(st, s) : undefined;
  // (the VAT's base takes the excise: where Sila can't work the excise out for every line, the sheet says the VAT is without
  // it, and neither is stated by item)
  const exciseKnown = !lines.some((l) => exciseOn([l.hs])) || !!xs?.whole;
  const sum = (it: { lines: number[] }, each: number[]) => kop(it.lines.reduce((a, i) => a + (each[i] ?? 0), 0));
  const sure = !union && est.rated && !est.unweighed;
  // (a benefit is claimed only on the goods' own tariff preference the document of origin bears out; an exemption or a free
  // trade agreement's rate is another code, which the library's edition doesn't hold: the broker's)
  const benefit = (it: { lines: number[] }) => {
    if (s.dutyExempt || prefClaimUnmet(st, s) || it.lines.some((i) => est.each[i]?.fta)) return undefined;
    const p = it.lines.map((i) => est.each[i]?.pref);
    const duty = p.every((x) => !x) ? BENEFIT_CODES.none : p.every((x) => x === "developing") ? BENEFIT_CODES.developing : p.every((x) => x === "least") ? BENEFIT_CODES.least : undefined;
    return duty && [BENEFIT_CODES.none, duty, BENEFIT_CODES.none, BENEFIT_CODES.none].join("/");
  };
  return items.map((it, k) => ({
    no: k + 1, hs: it.hs,
    ...(sure ? { box36: benefit(it) } : {}),
    // (goods returned or repaired come under a procedure of their own: Sila's sheet states «ИМ 40» for the file, and no
    // previous procedure is held)
    ...(s.dutyExempt ? {} : { box37: "4000" }),
    ...(values?.[k] ? { box45: values[k].box25.rub, box46: values[k].box25.usd } : {}),
    box47: {
      ...(sure && it.lines.every((i) => !dutyUnsure(est.each[i])) ? { duty: sum(it, est.each.map((x) => x.rub)) } : {}),
      ...(sure && vat && exciseKnown ? { vat: sum(it, vat.each) } : {}),
      ...(sure && exciseKnown && xs?.whole && it.lines.some((i) => exciseOn([lines[i].hs])) ? { excise: sum(it, xs.each.map((x) => (x && "rub" in x ? x.rub : 0))) } : {}),
    },
  }));
}
