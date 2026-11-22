import type { Bi } from "../../i18n";
import { INSTRUMENT } from "../law";

// The GCC's final anti-dumping duties in force in Kuwait, each as customs' instruction applying it states it: on the
// tariff lines it names, for goods originating in or exported from the countries it names, a margin of the CIF value on
// top of the tariff's duty, by the producer or exporter it names, and a rate for all the others, for five years
// (the GCC Common Law on Anti-Dumping, Countervailing and Safeguard Measures, approved in Kuwait by Law 110 of 2015,
// Kuwait Al-Youm 24 January 2016, as each instruction recites). Read from the page images of the instructions customs
// publishes (docs/build/KUWAIT-SOURCES-REVIEW.md, K15); 41/2023, 22/2025 and 64/2025 from the full set fetched in Kuwait
// on 28–29 October 2026 (the research repository), 64/2025 with the GCC secretariat's English translation it carries.

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

export type AntiDumping = {
  /** the instrument in law.ts */
  law: string;
  goods: Bi;
  /** the tariff lines it covers: as the instruction names them at 8 digits (a 12-digit line under one is covered), or the
   * 12-digit lines that carry the goods it describes where the tariff splits the code */
  hs: string[];
  /** lines under those it leaves out, as the instruction does */
  except?: string[];
  /** what the instruction limits it to beyond what a line's code says (a kind the code doesn't split): said with the duty */
  only?: Bi;
  /** applied from, for five years; with no end, in force until the GCC's expiry review of it ends */
  from: string;
  until?: string;
  /** by origin: each producer or exporter's margin, as the instruction names it, and the rate for all the others;
   * `annex`: the rate for the cooperating companies outside the sample an annex lists, where Sila doesn't hold the annex */
  origins: Record<string, { named: [string, number][]; others: number; annex?: number }>;
};

/** A measure in force on the day. */
export const inForce = (m: AntiDumping, day: string) => day >= m.from && (!m.until || day <= m.until);
/** A measure covers a line's code. */
export const covers = (m: AntiDumping, hs: string) => m.hs.some((c) => hs.startsWith(c)) && !m.except?.some((c) => hs.startsWith(c));

export const ANTI_DUMPING: AntiDumping[] = [
  {
    law: "kgac-instr-16-2025",
    goods: b("Coated or painted aluminium alloy sheet, plates, coils and strips, 0.2 to 8 mm", "صفائح وألواح ولفائف وأشرطة من خلائط الألمنيوم مطلية أو ملونة بسمك 0.2 إلى 8 مليمتر"),
    // (the instruction names 7606.12.10, .20 and .30; Kuwait's tariff splits each at 12 digits into the uncoated line,
    // ending 0001, and the coated, polished or heat-treated one, ending 0002: the measure is on coated or painted sheet)
    hs: ["760612100002", "760612200002", "760612300002"],
    from: "2025-04-25", until: "2030-04-24",
    origins: {
      CN: {
        named: [
          ["Zouping Zenwin Aluminium Technology Co., Ltd", 7.6],
          ["Litong Aluminium Industry (Guangdong) Co., Ltd", 8],
          ["Litong Aluminium Industrial (Wuxi) Co., Ltd", 8],
          ["Litong Aluminum Industry (Shanghai) Co., Ltd", 8],
          ["United Aluminum Co., Ltd", 7.1],
        ],
        others: 20,
      },
    },
  },
  {
    law: "kgac-instr-25-2025",
    goods: b("Ceramic sinks, wash basins and pedestals, baths, bidets, water closet pans, flushing cisterns, urinals and similar sanitary fixtures", "أحواض غسيل (مجالي) وقواعد مغاسل وأحواض استحمام وأحواض استبراء (بيديه) ومقاعد مراحيض وخزانات تفريغ المياه (سيفون) ومباول وأصناف صحية مماثلة ثابتة من خزف"),
    hs: ["69101000", "69109000"],
    from: "2025-07-08", until: "2030-07-07",
    origins: {
      CN: {
        named: [
          ["Guangdong Zhiru Technology Co. Ltd.", 35.6],
          ["Huida Sanitary Ware Co. Ltd.", 38.7],
          ["Guangdong Akit Sanitary Ware Technology Co. Ltd.", 33.8],
          // the cooperating companies outside the sample (the instruction's annex)
          ["Guangdong Anbi Technology Co., Ltd.", 37.5],
          ["Chaozhou Chaoan Ouni Ceramics Industrial Co., Ltd.", 37.5],
        ],
        others: 51,
      },
      IN: {
        named: [
          ["Ariston Ceramic", 47.4],
          ["Anchor Sanitary Ware Pvt. Ltd.", 47.4],
          ["Aimler Ceramic", 47.4],
          ["Racy Sanitary Wares", 21.4],
          ["Eros For Sanitarywares", 69.5],
          // the cooperating companies outside the sample (the instruction's annex)
          ["Cera Sanitaryware Limited", 36.2],
          ["Somany Ceramics Limited", 36.2],
          ["Neolex Sanitaryware", 36.2],
          ["Scotlane Ceramics", 36.2],
        ],
        others: 83.4,
      },
    },
  },
  {
    // the 2017 measure (Instruction 114/2017, from 25 June 2017) continued for five years from the end of its first five,
    // at the margins of the GCC secretariat's bulletin 10: Atlas BX is Hankook & Company since, Dong Ah Tire & Rubber is
    // DN Automotive (the bulletin's print of DN Automotive's margin is unclear; the ministerial committee's copy reads 25%)
    law: "kgac-instr-41-2023",
    goods: b("Lead-acid car batteries of 35 to 115 Ah, for starting piston engines", "مدخرات كهربائية (بطاريات السيارات) بالرصاص والحامض سعة 35 إلى 115 أمبير، لإطلاق الحركة للمحركات ذات المكابس"),
    // (Kuwait's tariff splits 8507.10 by capacity: 35 Ah to 115 Ah are its lines ending 0002 to 0014; the rest is "Other")
    hs: ["850710000002", "850710000003", "850710000004", "850710000005", "850710000006", "850710000007", "850710000008", "850710000009",
      "850710000010", "850710000011", "850710000012", "850710000013", "850710000014"],
    only: b("not on AGM or EFB batteries", "لا يشمل بطاريات AGM وEFB"),
    from: "2023-10-15", until: "2027-06-24",
    origins: {
      KR: {
        named: [
          ["Hankook & Company Co., Ltd", 21],
          ["Atlas BX Co., Ltd", 21],
          ["Sebang Global Battery Co., Ltd", 19],
          ["Hyundai Sungwoo Solite Co., Ltd", 12],
          ["DN Automotive Corporation", 25],
          ["Dong Ah Tire & Rubber Co., Ltd", 25],
        ],
        others: 25,
      },
    },
  },
  {
    // under the GCC's expiry review of the 2020 measure (Instruction 92/2020): in force until the review ends
    law: "kgac-instr-22-2025",
    goods: b("Hydraulic cement of every kind, clinker included, coloured or not", "الأسمنت المائي بكافة أنواعه بما فيه الأسمنت المكتل غير المطحون المسمى كلنكر، وإن كان ملوناً"),
    hs: ["2523"],
    from: "2025-05-08",
    origins: { IR: { named: [], others: 67.5 } },
  },
  {
    law: "kgac-instr-22-2025",
    goods: b("Ceramic and porcelain flags, paving and wall tiles", "بلاط السيراميك والبورسلان"),
    hs: ["6907"],
    except: ["690730"],
    from: "2025-05-08",
    origins: {
      CN: {
        named: [
          ["Guangdong Winto Ceramics Co. Ltd.", 23.5],
          ["Honghai Ceramics Industrial Co. Ltd.", 23.5],
          ["Enping Fengze Ceramics Co. Ltd.", 58],
          ["Jiangxi Sun Ceramics Co. Ltd.", 53],
        ],
        others: 76,
        annex: 23.5,
      },
      IN: {
        named: [
          ["Lexus Granito India Ltd", 70.2],
          ["Sunshine Tiles Company Pvt. Ltd", 37],
          ["Comet Granito Pvt. Ltd", 17.6],
        ],
        others: 106,
        annex: 41.2,
      },
    },
  },
  {
    // Kuwait's Instruction 64 of 2025 (issued 29 December 2025; numbered 64/2026 in customs' list), applying the GCC's
    // final measure from 13 January 2026 for five years
    law: "kgac-instr-64-2025",
    goods: b("Lead-acid electric accumulators for starting piston engines, separators included", "مدخرات كهربائية بالرصاص والحامض بما فيها فواصلها، من الأنواع المستعملة لإطلاق الحركة للمحركات ذات المكابس"),
    hs: ["85071000"],
    from: "2026-01-13", until: "2031-01-12",
    origins: {
      CN: {
        named: [
          ["Guangdong Aokly Group Co., Ltd", 63.7],
          ["Camel Group Xiangyang Storage Battery Co., Ltd", 50.7],
          ["Camel Group Huazhong Storage Battery Co., Ltd", 50.7],
          ["Jujiang Power Group Co., Ltd", 25.8],
          ["Zhejiang Jujiang Power Supply Manufacturing Co., Ltd", 25.8],
          // the cooperating companies outside the sample (the annex)
          ["Zhejiang Just Electrical Appliances Co., Ltd", 25.8],
          ["Jiangxi Oursun New Energy Co., Ltd", 25.8],
          ["Herou (Jiangxi) Power Supply Technology Co., Ltd", 25.8],
          ["Zhangjiakou Powsea New Energy-Tech Co., Ltd", 25.8],
        ],
        others: 74,
      },
      MY: {
        named: [
          ["Camel Power (M) Sdn. Bhd.", 68],
          ["Just Energy Sdn. Bhd.", 43.2],
        ],
        others: 77,
      },
    },
  },
];

/** A company name's words, the way the instructions say they may be written: case folded, "Limited" as "Ltd", "Private" as
 * "Pvt", "Sendirian Berhad" as "Sdn Bhd". */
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
    const hit = names.map((n) => o.named.find(([c]) => sameCompany(n, c))).find(Boolean);
    return { law: m.law, rate: hit ? hit[1] : o.others, named: hit?.[0], annex: hit ? undefined : o.annex, only: m.only, measure: m, one: namesNone(o) };
  }
  return undefined;
}

/** An origin the measure names no producer for: one rate for all of them, whichever made the goods (Iran's cement,
 * Customs Instruction 22/2025; manual run M10, 13 November: "the rate for producers the instruction doesn't name"). */
export const namesNone = (o: { named: unknown[]; annex?: number }) => !o.named.length && o.annex === undefined;
/** The origins of a measure where naming the producer can change the rate. */
export const namedOrigins = (m: AntiDumping) => Object.keys(m.origins).filter((c) => !namesNone(m.origins[c]));

/** A measure's goods and period, in words: from its start to its end, or until the GCC's expiry review of it ends. */
export function measureSaid(m: AntiDumping, date: (d: string, lang: "en" | "ar") => string): Bi {
  return m.until ? b(`${m.goods.en}, from ${date(m.from, "en")} to ${date(m.until, "en")}`, `${m.goods.ar}، من ${date(m.from, "ar")} إلى ${date(m.until, "ar")}`)
    : b(`${m.goods.en}, from ${date(m.from, "en")} until the GCC's expiry review of it ends`, `${m.goods.ar}، من ${date(m.from, "ar")} إلى حين انتهاء مراجعة نهاية المدة الخليجية`);
}

/** The anti-dumping duty on a line, in words: its rate, whose rate it is, what it is limited to, and the instruction. */
export function antiDumpingSaid(ad: { law: string; rate: number; named?: string; annex?: number; only?: Bi; one?: boolean }): Bi {
  const by = INSTRUMENT[ad.law]?.short ?? { en: ad.law, ar: ad.law };
  const whose = ad.named ? b(`the rate for ${ad.named}`, `وهي نسبة ${ad.named}`)
    : ad.one ? b("the one rate for every producer from this origin", "وهي النسبة الواحدة لكل المنتجين من هذا المنشأ")
    : ad.annex !== undefined ? b(`the rate for producers the instruction doesn't name; ${ad.annex}% for the cooperating companies its annex lists`, `وهي نسبة المنتجين غير المذكورين في التعليمات؛ و${ad.annex}% للشركات المتعاونة المذكورة في ملحقها`)
      : b("the rate for producers the instruction doesn't name", "وهي نسبة المنتجين غير المذكورين في التعليمات");
  const only = ad.only ? b(`, ${ad.only.en}`, `، ${ad.only.ar}`) : b("", "");
  return b(`Anti-dumping duty: ${ad.rate}% of the CIF value on top of the duty, ${whose.en}${only.en} (${by.en})`, `رسم مكافحة الإغراق: ${ad.rate}% من القيمة (CIF) إضافة إلى الرسوم، ${whose.ar}${only.ar} (${by.ar})`);
}
