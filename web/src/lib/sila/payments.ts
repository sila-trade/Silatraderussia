// The customs payments a Russian import owes besides the import duty (ЕТТ ЕАЭС, tariff.ts dutyEstimate): the import VAT
// and the customs fee for the customs operations. One function per fact (docs/build/FACTS-PLAN.md); every screen and
// sheet reads these. Excise, where the goods carry it (НК РФ гл. 22), is customs' to assess and isn't estimated here.

/**
 * Import VAT: 22 % of the customs value with the duty (and any excise) on it (НК РФ ст. 160 п. 1, ст. 164 п. 3 as
 * amended by 425-ФЗ of 28.11.2025), 10 % for goods on the Government's lists (ст. 164 п. 2: food, children's goods,
 * medicines and medical devices). Sila estimates at the general rate.
 */
export const IMPORT_VAT_RATE = 0.22;
export const importVat = (customsValue: number, duty: number) => Math.round((customsValue + duty) * IMPORT_VAT_RATE * 100) / 100;

/**
 * The customs fee for the customs operations of the release of goods, by the total customs value the declaration
 * declares, in roubles (Постановление Правительства РФ от 26.03.2020 № 342, п. 1).
 */
const FEE_SCALE: readonly [upTo: number, fee: number][] = [
  [200_000, 775], [450_000, 1_550], [1_200_000, 3_100], [2_700_000, 8_530], [4_200_000, 12_000], [5_500_000, 15_500],
  [7_000_000, 20_000], [8_000_000, 23_000], [9_000_000, 25_000], [10_000_000, 27_000], [Infinity, 30_000],
];
export const customsFee = (customsValueRub: number) => FEE_SCALE.find(([upTo]) => customsValueRub <= upTo)![1];
