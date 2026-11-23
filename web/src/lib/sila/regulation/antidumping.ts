import { type Bi, ruOf } from "../../i18n";
import { INSTRUMENT } from "../law";

// The EAEU's anti-dumping duties in force on imports into the Union, each as the EEC Board's decision applying it states
// it: on the lines of ТН ВЭД ЕАЭС it names, for goods originating in the countries it names, a rate of the customs value
// on top of the import duty, by the producer it names, and a rate for all the others, for its term (Договор о ЕАЭС,
// ст. 48, 49; Протокол о применении специальных защитных, антидемпинговых и компенсационных мер, приложение № 8 к
// Договору). Read from the decisions as the EAEU's legal portal publishes them (docs.eaeunion.org: the decision and the
// decisions that amended or extended it; checked against them 23 November 2026), held in the corpus as eec-board-*; the
// Commission's register of measures in force (remedies.eaeunion.org) is the place to add the others from.

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

export type AntiDumping = {
  /** the instrument in law.ts */
  law: string;
  goods: Bi;
  /** the lines of ТН ВЭД ЕАЭС it covers, as the decision names them (a line under a shorter code is covered) */
  hs: string[];
  /** lines under those it leaves out, as the decision does */
  except?: string[];
  /** what the decision limits it to beyond what a line's code says (a kind the code doesn't split): said with the duty */
  only?: Bi;
  /** applied from, to the end of its term (as the decisions extending it set it); with no end, until the Commission's
   * review of it ends */
  from: string;
  until?: string;
  /** by origin: each producer's rate, as the decision names it, and the rate for all the others; `annex`: the rate for
   * the companies an annex lists, where Sila doesn't hold the annex */
  origins: Record<string, { named: [string, number][]; others: number; annex?: number }>;
};

/** A measure in force on the day. */
export const inForce = (m: AntiDumping, day: string) => day >= m.from && (!m.until || day <= m.until);
/** A measure covers a line's code. */
export const covers = (m: AntiDumping, hs: string) => m.hs.some((c) => hs.startsWith(c)) && !m.except?.some((c) => hs.startsWith(c));

export const ANTI_DUMPING: AntiDumping[] = [
  {
    law: "eec-board-12-2021",
    goods: b("Welded pipes, tubes and hollow profiles of stainless steel", "أنابيب ومواسير وقطاعات مجوفة ملحومة من الفولاذ المقاوم للصدأ", "Сварные трубы, трубки и профили полые из коррозионностойкой (нержавеющей) стали"),
    hs: ["7306402009", "7306408001", "7306408008", "7306611009"],
    only: b("for walls of 0.4 to 6 mm: round, 6 to 115 mm across; square, a perimeter of up to 400 mm; rectangular, a perimeter of up to 400 mm and no side over 120 mm",
      "لجدران من 0.4 إلى 6 مم: الدائرية بقطر 6 إلى 115 مم، والمربعة بمحيط حتى 400 مم، والمستطيلة بمحيط حتى 400 مم وأكبر ضلع حتى 120 مم",
      "с толщиной стенки от 0,4 до 6 мм: круглого сечения наружным диаметром от 6 до 115 мм, квадратного — периметром не более 400 мм, прямоугольного — периметром не более 400 мм и наибольшей стороной до 120 мм"),
    // (applied from 14 March 2021 for five years; extended to 7 September 2031 by Решение Коллегии ЕЭК от 08.09.2026 № 121)
    from: "2021-03-14", until: "2031-09-07",
    origins: {
      CN: { named: [["Foshan Vinmay Stainless Steel Co., Ltd.", 14.62], ["Guangdong Sumwin New Material Group Co., Ltd.", 17.28]], others: 17.28 },
    },
  },
  {
    law: "eec-board-115-2020",
    goods: b("Aluminium strip, over 0.2 mm and under 3 mm thick", "أشرطة الألمنيوم بسمك يزيد على 0.2 مم ويقل عن 3 مم", "Алюминиевая лента толщиной более 0,2 мм, но менее 3 мм"),
    hs: ["7606119100", "7606122003", "7606122008", "7606129203", "7606129208"],
    only: b("but for the kinds of alloys 5182 and 3104 its annex 2 leaves out", "عدا أنواع السبيكتين 5182 و3104 التي يستثنيها ملحقها 2", "кроме разновидностей из сплавов 5182 и 3104, исключенных приложением № 2"),
    // (applied from 24 October 2020, as amended by Решение № 102 of 27 August 2024; extended to 24 May 2031 by Решение
    // Коллегии ЕЭК от 25.05.2026 № 62)
    from: "2020-10-24", until: "2031-05-24",
    origins: {
      AZ: { named: [["Азералюминиум", 16.18]], others: 16.18 },
      CN: { named: [["Nantong Hengjin Composite Material Co., Ltd.", 13.14]], others: 13.14 },
    },
  },
  {
    // (Решение № 102 of 27 August 2024 brought the foil heading's 7607 11 900 0 under the measure for Azerbaijan's strip)
    law: "eec-board-115-2020",
    goods: b("Aluminium strip, over 0.2 mm and under 3 mm thick", "أشرطة الألمنيوم بسمك يزيد على 0.2 مم ويقل عن 3 مم", "Алюминиевая лента толщиной более 0,2 мм, но менее 3 мм"),
    hs: ["7607119000"],
    from: "2024-09-27", until: "2031-05-24",
    origins: { AZ: { named: [["Азералюминиум", 16.18]], others: 16.18 } },
  },
  {
    law: "eec-board-97-2025",
    goods: b("Aluminium foil, 0.0046 to 0.2 mm thick, 20 to 1,616 mm wide, in rolls over 150 m long", "رقائق الألمنيوم بسمك 0.0046 إلى 0.2 مم وعرض 20 إلى 1,616 مم، في لفائف يزيد طولها على 150 م", "Алюминиевая фольга толщиной от 0,0046 до 0,2 мм, шириной от 20 до 1 616 мм, в рулонах длиной более 150 м"),
    hs: ["7607111109", "7607111909", "7607119000", "7607191000", "7607199009", "7607201000", "7607209000"],
    only: b("but for the nine kinds of foil the decision leaves out", "عدا الأنواع التسعة من الرقائق التي يستثنيها القرار", "кроме девяти разновидностей фольги, исключенных решением"),
    from: "2025-11-16", until: "2030-11-15",
    origins: {
      CN: {
        named: [
          ["Dingsheng Aluminium Industries (HongKong) Trading Co., Ltd.", 20.24],
          ["Hangzhou Dingsheng Import&Export Co., Ltd.", 20.24],
          ["Jiangsu Dingsheng New Materials Joint-Stock Co., Ltd.", 20.24],
          ["Inner Mongolia Lian Sheng New Energy Material Co., Ltd.", 20.24],
          ["Hangzhou Five Star Aluminium Co., Ltd.", 20.24],
          ["Shanghai Sunho Aluminum Foil Co., Ltd.", 17.16],
          ["Sunho New Materials Technology Co., Ltd.", 17.16],
          ["Xiamen Xiashun Aluminium Foil Co., Ltd.", 19.52],
        ],
        others: 20.24,
      },
    },
  },
];

/** A company name's words, the way the decisions and the documents may write them: case folded, "Limited" as "Ltd",
 * "Private" as "Pvt", "Sendirian Berhad" as "Sdn Bhd". */
const words = (x: string) => x.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\blimited\b/g, "ltd").replace(/\bprivate\b/g, "pvt")
  .replace(/\bsendirian\b/g, "sdn").replace(/\bberhad\b/g, "bhd")
  .replace(/\baluminum\b/g, "aluminium").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const sameCompany = (a: string, c: string) => { const x = words(a), y = words(c); return x.length > 0 && x.join(" ") === y.join(" "); };

/**
 * The anti-dumping duty on a line, where a measure in force covers its code and origin on the day: the margin of the
 * producer or exporter the file names (the certificate of origin's producer, then the exporter), or the rate for all
 * the others. A fixed rule on the line's code, its origin and the confirmed names.
 */
export function antiDumping(hs: string | undefined, origin: string | undefined, names: string[], day: string) {
  if (!hs || !origin) return undefined;
  for (const m of ANTI_DUMPING) {
    const o = m.origins[origin];
    if (!o || !inForce(m, day) || !covers(m, hs)) continue;
    const hit = namesNone(o) ? undefined : names.map((n) => o.named.find(([c]) => sameCompany(n, c))).find(Boolean);
    return { law: m.law, rate: hit ? hit[1] : o.others, named: hit?.[0], annex: hit ? undefined : o.annex, only: m.only, measure: m, one: namesNone(o) };
  }
  return undefined;
}

/** An origin the measure sets one rate for, whichever made the goods: it names no producer, or each it names takes the
 * rate for all the others (Azerbaijan's aluminium strip: ООО «Азералюминиум» at 16.18%, as every other producer; manual
 * run M10, 13 November: "the rate for producers the instruction doesn't name" read of one rate for all). */
export const namesNone = (o: { named: [string, number][]; others: number; annex?: number }) => o.annex === undefined && o.named.every(([, r]) => r === o.others);
/** The origins of a measure where naming the producer can change the rate. */
export const namedOrigins = (m: AntiDumping) => Object.keys(m.origins).filter((c) => !namesNone(m.origins[c]));

/** A measure's goods and period, in words: from its start to its end, or until the Commission's review of it ends. */
export function measureSaid(m: AntiDumping, date: (d: string, lang: "en" | "ar" | "ru") => string): Bi {
  return m.until ? b(`${m.goods.en}, from ${date(m.from, "en")} to ${date(m.until, "en")}`, `${m.goods.ar}، من ${date(m.from, "ar")} إلى ${date(m.until, "ar")}`, `${ruOf(m.goods)}, с ${date(m.from, "ru")} по ${date(m.until, "ru")}`)
    : b(`${m.goods.en}, from ${date(m.from, "en")} until the Commission's review of it ends`, `${m.goods.ar}، من ${date(m.from, "ar")} إلى حين انتهاء مراجعة اللجنة`, `${ruOf(m.goods)}, с ${date(m.from, "ru")} до окончания повторного расследования Комиссии`);
}

/** The anti-dumping duty on a line, in words: its rate, whose rate it is, what it is limited to, and the decision. */
export function antiDumpingSaid(ad: { law: string; rate: number; named?: string; annex?: number; only?: Bi; one?: boolean }): Bi {
  const by = INSTRUMENT[ad.law]?.short ?? { en: ad.law, ar: ad.law, ru: ad.law };
  const whose = ad.named ? b(`the rate for ${ad.named}`, `وهي نسبة ${ad.named}`, `ставка для ${ad.named}`)
    : ad.one ? b("the one rate for every producer from this origin", "وهي النسبة الواحدة لكل المنتجين من هذا المنشأ", "единая ставка для всех производителей этой страны")
    : ad.annex !== undefined ? b(`the rate for producers the decision doesn't name; ${ad.annex}% for the companies its annex lists`, `وهي نسبة المنتجين غير المذكورين في القرار؛ و${ad.annex}% للشركات المذكورة في ملحقه`, `ставка для производителей, не названных в решении; ${ad.annex}% для компаний из приложения к нему`)
      : b("the rate for producers the decision doesn't name", "وهي نسبة المنتجين غير المذكورين في القرار", "ставка для прочих производителей, не названных в решении");
  const only = ad.only ? b(`, ${ad.only.en}`, `، ${ad.only.ar}`, `, ${ruOf(ad.only)}`) : b("", "", "");
  return b(`Anti-dumping duty: ${ad.rate}% of the customs value on top of the import duty, ${whose.en}${only.en} (${by.en})`, `رسم مكافحة الإغراق: ${ad.rate}% من القيمة الجمركية إضافة إلى الرسوم، ${whose.ar}${only.ar} (${by.ar})`,
    `Антидемпинговая пошлина: ${ad.rate}% таможенной стоимости сверх ввозной таможенной пошлины, ${ruOf(whose)}${ruOf(only)} (${ruOf(by)})`);
}
