// The customs payments a Russian import owes besides the import duty (ЕТТ ЕАЭС, tariff.ts dutyEstimate): the import VAT
// and the customs fee for the customs operations. One function per fact (docs/build/FACTS-PLAN.md); every screen and
// sheet reads these. Excise (НК РФ гл. 22) is estimated where ст. 193 gives a rate a line's quantity works out
// (exciseLine), and said where it doesn't (exciseOn); the recycling fee on vehicles and self-propelled machines is said
// (recyclingFeeBy): the payer works it out and customs checks its calculation.
import { EXCISE_KINDS, exciseRule, type ExciseChoice, type ExciseKey, type ExciseKind } from "./regulation/excise";
import { onList, RADIO_FEE, RECYCLING_FEE } from "./regulation/lists";
import { COUNTS, kgPer, unitKey } from "./units";
import type { Line, State } from "./types";
import { balanceMove, feeOn } from "./finance";
import { toRub } from "./tariff";
import { VAT_DEVICES, VAT_MEDICINES } from "./regulation/vat-medical";
import { VAT_REDUCED_WHOLE } from "./regulation/vat-reduced";

/**
 * Import VAT: 22 % of the customs value with the duty (and any excise) on it (НК РФ ст. 160 п. 1, ст. 164 п. 3 as
 * amended by 425-ФЗ of 28.11.2025), 10 % for goods on the Government's lists (ст. 164 п. 2): the food and the
 * children's goods of Постановление № 908 where its list names the line whole (regulation/vat-reduced.ts), and the
 * medicines and medical devices of Постановление № 688 once they are registered, as the registration certificate the
 * file asks shows (its notes 1 and 1.1; regulation/vat-medical.ts). A line a list names only in part is estimated at
 * the general rate; a device Постановление № 1042 frees of VAT is so by the ОКПД 2 code its certificate names, the
 * declarant's claim, and is estimated at 10 %.
 */
export const IMPORT_VAT_RATE = 0.22;
export const REDUCED_VAT_RATE = 0.1;
/** The VAT rate Sila estimates a goods line at, by its code, and whether the goods are registered as medicines or
 * medical devices (the file asks their registration certificate). */
export const vatRateOn = (hs?: string, registered = false) =>
  hs && (onList(VAT_REDUCED_WHOLE, hs) || (registered && (onList(VAT_MEDICINES, hs) || onList(VAT_DEVICES, hs)))) ? REDUCED_VAT_RATE : IMPORT_VAT_RATE;
/** The import VAT on an item, as the declaration works it: its customs value, duty and excise each in roubles and
 * kopecks, the VAT on their sum rounded half up to the kopeck, in whole kopecks (a binary 0.22 put 5.75 ₽ at 1.26, not
 * 1.27: DR-12; the excise is in the base, НК РФ ст. 160 п. 1: DT-11). */
export const importVat = (customsValue: number, duty: number, rate = IMPORT_VAT_RATE, excise = 0) => {
  const base = Math.round(customsValue * 100) + Math.round(duty * 100) + Math.round(excise * 100), bp = Math.round(rate * 10_000);
  return Math.floor((base * bp + 5_000) / 10_000) / 100;
};

/**
 * Goods excise is due on at import (НК РФ ст. 181 п. 1, ст. 185): alcohol (wine, beer, cider, spirits, ethyl alcohol),
 * tobacco and nicotine products and the devices that deliver them, and passenger cars, by their codes; "maybe" where
 * the article adds what a code doesn't tell (a motorcycle's power over 112.5 kW, a drink's sugar over 5 g in 100 ml,
 * the motor fuels and oils among mineral oils). Customs assesses it with the other payments; this says it is due,
 * exciseLine estimates it where the Tax Code's rate gives an amount (В-04).
 */
const EXCISE_DUE = ["2203", "2204", "2205", "2206", "2207", "2208", "2402", "2403", "2404", "854340", "8703"];
const EXCISE_MAYBE = ["8711", "2202", "2710"];
export const exciseOn = (codes: (string | undefined)[]): "due" | "maybe" | undefined => {
  const hs = codes.filter((c): c is string => !!c);
  return hs.some((c) => onList(EXCISE_DUE, c)) ? "due" : hs.some((c) => onList(EXCISE_MAYBE, c)) ? "maybe" : undefined;
};
/** What an excise estimate of a line still needs: which of the code's kinds the goods are (the invoice line says), their
 * strength, the engine's power, or their quantity in the rate's unit. */
export type ExciseNeed = "kind" | "abv" | "hp" | "litres" | "kg" | "pieces";
/**
 * The excise on an invoice line at import (НК РФ ст. 193 п. 1; regulation/excise.ts), in roubles to the kopeck, at the
 * rate of the year of `on` (the rates run 2026 to 2028): the subparagraph its code gives, or the line's stated kind where
 * the code leaves several, its strength or engine power picking the rest. What it still needs instead, where the line
 * doesn't say it; undefined for goods the table doesn't rate (none due, or said only: exciseOn).
 */
export function exciseLine(l: Pick<Line, "hs" | "qty" | "unit" | "netKg" | "abv" | "hp" | "excise"> & { desc?: Line["desc"] }, on: string, stated?: number): { kind: ExciseKind; rub: number } | { need: ExciseNeed } | undefined {
  const rule = exciseRule(l.hs), year = Number(on.slice(0, 4)) - 2026;
  if (!rule || year < 0 || year > 2) return undefined;
  const abv = l.abv && l.abv > 0 && l.abv <= 100 ? l.abv : undefined, hp = l.hp && l.hp > 0 ? l.hp : undefined;
  const byAbv = (k: (a: number) => ExciseKey) => (abv ? k(abv) : "abv" as const);
  const alcohol = (a: number): ExciseKey => (a <= 9 ? "light" : a <= 18 ? "strong18" : "strong");
  const choice = (c: ExciseChoice): ExciseKey | "abv" => (c === "alcohol" ? byAbv(alcohol) : c);
  const key: ExciseKey | ExciseNeed | null = "kind" in rule ? rule.kind
    : "ask" in rule ? (l.excise && rule.ask.includes(l.excise) ? choice(l.excise) : "kind")
    : rule.by === "abvBeer" ? byAbv((a) => (a <= 0.5 ? "beerFree" : a <= 8.6 ? "beer" : "beerStrong"))
    : rule.by === "abvAlcohol" ? byAbv(alcohol) : rule.by === "abvSpirit" ? (abv ? "spirit" : "abv")
    : !hp ? "hp" : rule.by === "hpMotorcycle" ? (hp > 150 ? "motorcycle" : null)
    : hp <= 90 ? "car90" : hp <= 150 ? "car150" : hp <= 200 ? "car200" : hp <= 300 ? "car300" : hp <= 400 ? "car400" : hp <= 500 ? "car500" : "carTop";
  // (a motorcycle of 150 hp or less carries none)
  if (key === null) return undefined;
  if (!(key in EXCISE_KINDS)) return { need: key as ExciseNeed };
  const kind: ExciseKind = EXCISE_KINDS[key as ExciseKey], rate = kind.rates[year], u = unitKey(l.unit);
  // (the litres the line gives, else those the broker stated for it on the declaration)
  const litres = litresOf(l) ?? (stated && stated > 0 ? stated : undefined), pieces = COUNTS.unit.test(u) && l.qty > 0 ? l.qty : undefined;
  const kg = l.netKg > 0 ? l.netKg : l.qty * (kgPer(l.unit) ?? 0) || undefined;
  const base: number | ExciseNeed = kind.per === "l" ? litres ?? "litres" : kind.per === "l100" ? (litres ? litres * abv! / 100 : "litres")
    : kind.per === "ml" ? (litres ? litres * 1000 : "litres") : kind.per === "kg" ? kg ?? "kg"
    : kind.per === "pc" ? pieces ?? "pieces" : kind.per === "1000pc" ? (pieces ? pieces / 1000 : "pieces") : pieces ? pieces * hp! : "pieces";
  return typeof base === "string" ? { need: base } : { kind, rub: Math.round(base * rate * 100) / 100 };
}
/** The volume each piece of a line holds, as its confirmed description states it ("0,75 л", "750 ml", "0.75L"), in litres;
 * none where it states none, or two different ones. */
const perPiece = (desc?: Line["desc"]): number | undefined => {
  const found = [desc?.en, desc?.ru].flatMap((x) => [...(x ?? "").matchAll(/(\d+(?:[.,]\d+)?)\s*(ml|мл|l|л|ltr|lt|литр\p{L}*)(?![\p{L}])/giu)])
    .map((m) => Number(m[1].replace(",", ".")) / (/^(ml|мл)$/i.test(m[2]) ? 1000 : 1)).filter((v) => v > 0 && v <= 1000);
  return found.length && found.every((v) => v === found[0]) ? found[0] : undefined;
};
/**
 * A line's quantity in litres, the excise's base on alcohol (НК РФ ст. 193, the declaration's additional unit «л», box 41):
 * the quantity itself where the line counts litres, else the pieces (bottles) times the volume of each its confirmed
 * description states (1 000 bottles of 0,75 л: 750 л; the owner, 21 December 2026, audit Obs-18j); none otherwise, which
 * the broker enters.
 */
export const litresOf = (l: Pick<Line, "qty" | "unit"> & { desc?: Line["desc"] }): number | undefined => {
  const u = unitKey(l.unit);
  if (!(l.qty > 0)) return undefined;
  if (COUNTS.litre.test(u)) return l.qty;
  const each = COUNTS.unit.test(u) ? perPiece(l.desc) : undefined;
  return each ? Math.round(l.qty * each * 1000) / 1000 : undefined;
};
/**
 * The decrees whose recycling fee a file's goods are due by their codes (regulation/lists.ts RECYCLING_FEE), paid to
 * customs before release; none where the goods are no decree's. A code both lists name (a road tractor, a trailer, a
 * road maintenance machine, an off-road dump truck) is the one decree's or the other's by what the goods are, a wheeled
 * vehicle or a self-propelled machine: the declarant says which in its calculation, so both are named. Its amount, by the
 * machine's kind, its engine's power or capacity and its age, the payer works out by the decree's list and customs
 * checks (the Rules of each decree, points 5, 11): Sila estimates none (QA RG-11: an excavator, a loader, a tractor and a
 * combine came in without a word of it, and a car's row said customs assessed it).
 */
export const recyclingFeeBy = (codes: (string | undefined)[]): ("ru-pp-1291-2013" | "ru-pp-81-2016")[] =>
  (Object.keys(RECYCLING_FEE) as (keyof typeof RECYCLING_FEE)[]).filter((d) => codes.some((c) => !!c && onList(RECYCLING_FEE[d], c)));

/**
 * The customs fee for the customs operations of the release of goods imported into Russia, by the total customs value
 * the declaration declares, in roubles: Постановление Правительства РФ от 28.11.2024 № 1637, п. 1, in the wording of
 * Постановление от 23.10.2025 № 1638, in force from 1 January 2026 (as officially published, publication.pravo.gov.ru
 * 0001202510250001). № 1637 replaced Постановление № 342 of 26.03.2020 on 1 January 2025.
 */
const FEE_SCALE: readonly [upTo: number, fee: number][] = [
  [200_000, 1_231], [450_000, 2_462], [1_200_000, 4_924], [2_700_000, 13_541], [4_200_000, 18_465], [5_500_000, 21_344],
  [10_000_000, 49_240], [Infinity, 73_860],
];
/** The customs fee for the declaration: by its value, or the top fee where any of its goods is on the radio-electronics
 * list (№ 1637, п. 4, приложение № 1), whatever the value. */
export const customsFee = (customsValueRub: number, codes: readonly (string | undefined)[] = []) =>
  codes.some((c) => !!c && onList(RADIO_FEE, c)) ? 73_860 : FEE_SCALE.find(([upTo]) => customsValueRub <= upTo)![1];

/**
 * Sila's own price (the owner, 8 December 2026; decision В-41): the importer pays once, when it opens a shipment file, by
 * the goods' approximate value it states, in roubles, VAT included at Sila's tax system (finance.ts vatIn). The bands are the customs fee's (FEE_SCALE's
 * bounds, one list), so the edge of a band belongs to the lower one. Nothing else in the file is charged for.
 */
const SETUP_FEE = [1_000, 1_500, 2_500, 4_000, 6_000, 8_000, 10_000, 15_000] as const;
export const setupFee = (valueRub: number) => SETUP_FEE[FEE_SCALE.findIndex(([upTo]) => valueRub <= upTo)];
/** The smallest top-up: the lowest fee step, so that a balance topped up opens at least one file (FD-11). */
export const MIN_TOP_UP: number = SETUP_FEE[0];
/** The fee's bands as «Финансы» lists them: from (exclusive, but the first), up to (inclusive), the fee. */
export const FEE_BANDS: readonly [from: number, upTo: number, fee: number][] = FEE_SCALE.map(([upTo], i) => [i ? FEE_SCALE[i - 1][0] : 0, upTo, SETUP_FEE[i]]);
/** An importer's balance with Sila, in roubles: the top-ups recorded less the fees charged and the refunds paid (its
 * journal, State.billing; finance.ts balanceMove). */
export const balanceOf = (st: Pick<State, "billing">, org: string) =>
  Math.round((st.billing ?? []).reduce((sum, e) => (e.org !== org ? sum : sum + balanceMove(e)), 0) * 100) / 100;

/**
 * Sila's fee for opening a file of the importer's with goods of this approximate value (decision В-41), as the wizard
 * shows it and the opening takes it: none while the fee is off; else the value in roubles at the Bank of Russia's rate
 * of the day, its band's fee, the balance and whether it covers the fee; or what is missing to work it out (the value,
 * or the day's rate for its currency).
 */
export function openingFee(st: Pick<State, "billing" | "finance">, importer: string, value: number | undefined, currency: string):
  undefined | { missing: "value" | "rate" } | { rub: number; valueRub: number; rate: number; balance: number; covered: boolean } {
  if (!feeOn(st)) return undefined;
  if (!value || !(value > 0)) return { missing: "value" };
  const valueRub = toRub(value, currency);
  if (!Number.isFinite(valueRub) || !(valueRub > 0)) return { missing: "rate" };
  const rub = setupFee(valueRub), balance = balanceOf(st, importer);
  return { rub, valueRub, rate: valueRub / value, balance, covered: balance >= rub };
}
