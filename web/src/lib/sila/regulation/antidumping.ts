import { type Bi, ruOf } from "../../i18n";
import { INSTRUMENT } from "../law";

// The EAEU's anti-dumping duties in force on imports into the Union, each as the EEC Board's decision applying it states
// it: on the lines of ТН ВЭД ЕАЭС it names, for goods originating in the countries it names, a rate of the customs value
// on top of the import duty, by the producer it names, and a rate for all the others, for its term (Договор о ЕАЭС,
// ст. 48, 49; Протокол о применении специальных защитных, антидемпинговых и компенсационных мер, приложение № 8 к
// Договору). Every measure the Commission's register lists as in force (remedies.eaeunion.org, «Действующие меры»), read
// from the decisions as the EAEU's legal portal publishes them (docs.eaeunion.org: the decision, and the decisions that
// amended, extended or suspended it), checked against both on 6 December 2026: 28 measures on 15 origins. Each is in the
// corpus by the decision that sets it as it stands (law-ru.ts). Not held: a producer's price undertaking, under which its
// goods pay no duty on its certificate (the decision's annex lists the producers): their goods show the producer's rate.
// The decisions that set, extend, review or end a measure are watched where they are published, the Union's legal portal
// (server/src/regulation/sources.ts, eaeu-trade-defence and eaeu-new-decisions); the register itself is an application with
// no public text to read and isn't. A measure missing here is a duty Sila doesn't estimate (QA RC-08).

const b = (en: string, ru?: string): Bi => ({ en, ru });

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
  /** the periods the Commission suspended it, each to the day its decision sets (Протокол, п. 272) */
  paused?: { from: string; until: string }[];
  /** by origin: each producer's rate, as the decision names it, and the rate for all the others; `annex`: the rate for
   * the companies an annex lists, where Sila doesn't hold the annex */
  origins: Record<string, { named: [string, number][]; others: number; annex?: number }>;
};

/** A measure in force on the day: within its term, and not suspended. */
export const inForce = (m: AntiDumping, day: string) => day >= m.from && (!m.until || day <= m.until) && !m.paused?.some((p) => day >= p.from && day <= p.until);
/** A measure covers a line's code. */
export const covers = (m: AntiDumping, hs: string) => m.hs.some((c) => hs.startsWith(c)) && !m.except?.some((c) => hs.startsWith(c));

export const ANTI_DUMPING: AntiDumping[] = [
  {
    law: "eec-board-12-2021",
    goods: b("Welded pipes, tubes and hollow profiles of stainless steel", "Сварные трубы, трубки и профили полые из коррозионностойкой (нержавеющей) стали"),
    hs: ["7306402009", "7306408001", "7306408008", "7306611009"],
    only: b("for walls of 0.4 to 6 mm: round, 6 to 115 mm across; square, a perimeter of up to 400 mm; rectangular, a perimeter of up to 400 mm and no side over 120 mm",
      "с толщиной стенки от 0,4 до 6 мм: круглого сечения наружным диаметром от 6 до 115 мм, квадратного — периметром не более 400 мм, прямоугольного — периметром не более 400 мм и наибольшей стороной до 120 мм"),
    // (applied from 14 March 2021 for five years; extended to 7 September 2031 by Решение Коллегии ЕЭК от 08.09.2026 № 121)
    from: "2021-03-14", until: "2031-09-07",
    origins: {
      CN: { named: [["Foshan Vinmay Stainless Steel Co., Ltd.", 14.62], ["Guangdong Sumwin New Material Group Co., Ltd.", 17.28]], others: 17.28 },
    },
  },
  {
    law: "eec-board-115-2020",
    goods: b("Aluminium strip, over 0.2 mm and under 3 mm thick", "Алюминиевая лента толщиной более 0,2 мм, но менее 3 мм"),
    hs: ["7606119100", "7606122003", "7606122008", "7606129203", "7606129208"],
    only: b("but for the kinds of alloys 5182 and 3104 its annex 2 leaves out", "кроме разновидностей из сплавов 5182 и 3104, исключенных приложением № 2"),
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
    goods: b("Aluminium strip, over 0.2 mm and under 3 mm thick", "Алюминиевая лента толщиной более 0,2 мм, но менее 3 мм"),
    hs: ["7607119000"],
    from: "2024-09-27", until: "2031-05-24",
    origins: { AZ: { named: [["Азералюминиум", 16.18]], others: 16.18 } },
  },
  {
    law: "eec-board-97-2025",
    goods: b("Aluminium foil, 0.0046 to 0.2 mm thick, 20 to 1,616 mm wide, in rolls over 150 m long", "Алюминиевая фольга толщиной от 0,0046 до 0,2 мм, шириной от 20 до 1 616 мм, в рулонах длиной более 150 м"),
    hs: ["7607111109", "7607111909", "7607119000", "7607191000", "7607199009", "7607201000", "7607209000"],
    only: b("but for the nine kinds of foil the decision leaves out", "кроме девяти разновидностей фольги, исключенных решением"),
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
  {
    law: "eec-board-96-2025",
    goods: b("Titanium dioxide pigments", "Пигменты на основе диоксида титана"),
    hs: ["3206110000"],
    only: b("but for the kinds its annex 2 leaves out: for making only food, medicines or cosmetics", "кроме разновидностей по приложению № 2: исключительно для производства пищевой, фармацевтической или парфюмерно-косметической продукции"),
    from: "2025-11-16", until: "2030-11-15",
    // (not applied from 3 October 2026 to 10 August 2027: Решение Коллегии ЕЭК от 21.09.2026 № 124)
    paused: [{ from: "2026-10-03", until: "2027-08-10" }],
    origins: {
      CN: {
        named: [
          ["LB Group Co., Ltd.", 14.27],
          ["Henan Billions Advanced Material Co., Ltd.", 14.27],
          ["LB Lufeng Titanium Industry Co., Ltd.", 14.27],
          ["LB Sichuan Titanium Industry Co., Ltd.", 14.27],
          ["LB Xiangyang Titanium Industry Co., Ltd.", 14.27],
          ["Shandong Dawn Titanium Industry Co., Ltd.", 16.25],
        ],
        others: 16.25,
      },
    },
  },
  {
    law: "eec-board-101-2025",
    goods: b("Graphite electrodes", "Графитированные электроды"),
    hs: ["8545110020"],
    only: b("round, over 520 mm and up to 650 mm across, or of another section over 2,700 cm² and up to 3,300 cm²", "круглого сечения диаметром более 520 мм, но не более 650 мм, или иного сечения площадью более 2 700 см², но не более 3 300 см²"),
    // (as amended by Решение Коллегии ЕЭК от 16.12.2025 № 130)
    from: "2026-01-18", until: "2031-01-17",
    origins: {
      CN: {
        named: [
          ["Jilin Carbon Company Ltd.", 19.92],
          ["Jimeng Carbon Co., Ltd.", 19.92],
          ["Fangda Carbon New Material Co., Ltd.", 21.73],
          ["Anshan Carbon Co., Ltd.", 20.83],
          ["Yingkou Deyuan Carbon Co., Ltd.", 20.83],
          ["Liaoning Dantan New Materials Co., Ltd.", 20.83],
          ["Jiangsu Jianglong New Energy Technology Co., Ltd.", 22.51],
        ],
        others: 22.51,
      },
    },
  },
  {
    law: "eec-board-129-2021",
    goods: b("Graphite electrodes", "Графитированные электроды"),
    hs: ["8545110089"],
    only: b("round, up to 520 mm across, or of another section up to 2,700 cm²", "круглого сечения диаметром не более 520 мм или иного сечения площадью не более 2 700 см²"),
    // (its start moved by Решение Коллегии ЕЭК от 07.12.2021 № 173 and after; applied for five years from 1 October 2022,
    // as the Commission's register gives it)
    from: "2022-10-01", until: "2027-09-30",
    origins: {
      CN: {
        named: [
          ["Shandong Basan Graphite New Material Plant", 28.2],
          ["Fangda Carbon New Material Co., Ltd.", 14.04],
          ["Chengdu Rongguang Carbon Co., Ltd.", 14.04],
          ["Fushun Carbon Co., Ltd.", 14.04],
          ["Hefei Carbon Co., Ltd.", 14.04],
          ["Liaoyang Carbon Co., Ltd.", 28.2],
          ["Sichuan Guanghan Shida Carbon Co., Ltd.", 28.2],
          ["Liaoyang Shoushan Carbon Factory", 28.2],
          ["Jianglong Carbon (Shanghai) Co., Limited", 28.2],
          ["Asahi Fine Carbon Dalian Co., Ltd.", 28.2],
          ["Shandong Asahi Graphite New Material Technology Co., Ltd.", 28.2],
          ["Jilin City Zhaochen Carbon Co., Ltd.", 28.2],
          ["Jilin Carbon Company, Ltd.", 28.2],
          ["Anshan Carbon Co., Ltd.", 28.2],
          ["Dandong Xinxing Carbon Co., Ltd.", 28.2],
          ["Hebei Ruitong Carbon Co., Ltd.", 28.2],
          ["Linzhang Send Carbon Technology Co., Ltd.", 28.2],
          ["Jilin City Chengxin Carbon Co., Ltd.", 28.2],
          ["Fushun Oriental Carbon Co., Ltd.", 28.2],
        ],
        others: 28.2,
      },
    },
  },
  {
    law: "eec-board-156-2018",
    goods: b("Graphite electrodes", "Графитированные электроды"),
    hs: ["8545110020"],
    // (applied from 28 October 2018 as Решение № 156 extended it; extended to 31 March 2029 by Решение Коллегии ЕЭК от
    // 01.04.2024 № 34)
    from: "2018-10-28", until: "2029-03-31",
    origins: {
      IN: { named: [["Graphite India Limited", 32.83], ["HEG Limited", 16.04]], others: 32.83 },
    },
  },
  {
    law: "eec-board-35-2024",
    goods: b("Rolling bearings, but for needle roller bearings", "Подшипники качения (за исключением игольчатых)"),
    hs: ["8482101001", "8482101002", "8482101009", "8482109001", "8482109002", "8482109003", "8482109008", "8482200001", "8482200002", "8482200009",
      "8482300001", "8482300009", "8482500001", "8482500002", "8482500009", "8482800001", "8482800002", "8482800009", "8482911000", "8482919000", "8482990000"],
    from: "2024-05-02", until: "2029-03-31",
    origins: {
      CN: { named: [["Wuxi Rolling Bearing Co., Ltd.", 31.3]], others: 41.5 },
    },
  },
  {
    law: "eec-board-7-2024",
    goods: b("Cold-formed seamless pipes and tubes of stainless steel", "Холоднодеформированные бесшовные трубы из нержавеющей стали"),
    hs: ["7304410005", "7304410008"],
    // (the rate as amended by Решение Коллегии ЕЭК от 23.01.2024 № 6, from 25 February 2024)
    from: "2024-02-25", until: "2029-01-22",
    origins: {
      CN: { named: [], others: 29.39 },
      MY: { named: [], others: 29.39 },
    },
  },
  {
    law: "eec-board-218-2019",
    goods: b("Hot-formed seamless pipes and tubes of corrosion-resistant steel", "Горячедеформированные бесшовные трубы из коррозионностойкой стали"),
    hs: ["7304491000", "7304499301", "7304499309", "7304499501", "7304499509", "7304499900"],
    only: b("round, of up to 650 mm outer diameter", "круглого сечения наружным диаметром не более 650 мм"),
    // (extended to 23 June 2030 by Решение Коллегии ЕЭК от 24.06.2025 № 56)
    from: "2020-02-01", until: "2030-06-23",
    origins: { CN: { named: [], others: 15.5 } },
  },
  {
    law: "eec-board-209-2019",
    goods: b("Galvanized flat-rolled steel", "Оцинкованный прокат"),
    hs: ["7210490001", "7210490009", "7210610000", "7212300000", "7212506100", "7225920000"],
    // (extended to 9 June 2030 by Решение Коллегии ЕЭК от 10.06.2025 № 50)
    from: "2020-01-05", until: "2030-06-09",
    origins: {
      CN: {
        named: [
          ["Angang Steel Company Limited", 17],
          ["Shandong Esdawn Metal Technology Development Co., Ltd.", 15.12],
          ["Xinjiang Bayi Iron & Steel Co., Ltd.", 14.39],
          ["DongE Yike Panel Co., Ltd.", 12.69],
          ["Shandong Sino Steel Co., Ltd.", 14.93],
          ["Gansu Jiu Steel Group Hongxing Iron And Steel Co., Ltd.", 14.93],
          ["Dalian Posco Co., Ltd", 14.93],
        ],
        others: 17,
      },
      UA: { named: [], others: 23.9 },
    },
  },
  {
    law: "eec-board-101-2015",
    goods: b("Seamless steel pipes for drilling and operating oil and gas wells", "Стальные бесшовные трубы, применяемые для бурения и эксплуатации нефтяных и газовых скважин"),
    hs: ["730422", "730423", "730424", "730429"],
    only: b("but for the kinds its annex 2 leaves out", "кроме разновидностей, исключенных приложением № 2"),
    // (extended to 5 October 2031 by Решение Коллегии ЕЭК от 06.10.2026 № 127)
    from: "2015-09-23", until: "2031-10-05",
    origins: {
      CN: {
        named: [
          ["Tianjin Pipe Manufacturing Co., Ltd.", 31],
          ["Hengyang Valin Steel Tube Co., Ltd.", 25.21],
          ["Hengyang Valin MPM Co., Ltd.", 25.21],
          ["Hunting Energy (Wuxi) Co. Ltd.", 12.23],
          ["Shanghai Hilong Drill Pipe Co., Ltd", 12.3],
          ["Nantong Hilong Steel Tube Co., Ltd.", 12.3],
          ["Shanghai Tube-Cote Petroleum Pipe Coating Co., Ltd.", 12.3],
          ...(["Shengli Oil Field Freet Petroleum Equipment Co., Ltd.", "Shengli Oil Field Freet Petroleum Steel Pipe Co., Ltd.", "Jiangsu ChangBao Steel Tube Limited Co.",
            "Jiangsu ChangBao Precision Steel Tube Co., Ltd.", "Shandong Molong Petroleum Machinery Co., Ltd.", "DongyingWeima Petroleum Drilling Tools Co., Ltd.",
            "Tianjin Tiangang Special Petroleum Pipe Manufacture Co., Ltd.", "TianJinBinHaiTianCheng Drill Equipment Co., Ltd.", "Dalipal Pipe Company",
            "Anhui Tianda Oil Pipe Company Limited", "Pan Gang Group Chengdu Steel & Vanadium Co., Ltd.", "Baoji Petroleum Steel Pipe Co., Ltd."].map((n): [string, number] => [n, 23.18])),
        ],
        others: 31,
      },
    },
  },
  {
    law: "eec-board-154-2015",
    goods: b("Truck tyres", "Грузовые шины"),
    hs: ["4011201000", "4011209000", "8708709909"],
    only: b("new pneumatic radial tyres for rims of 17.5 to 24.5 inches, of a load index over 115, not of speed category V, W or Y, and road wheels supplied with them; but for the kinds its annex 2 leaves out",
      "новые пневматические радиальные шины посадочным диаметром от 17,5 до 24,5 дюйма, с индексом нагрузки более 115, кроме категорий скорости V, W, Y, и колеса в сборе с ними; кроме разновидностей по приложению № 2"),
    // (as amended by Решение Коллегии ЕЭК от 31.01.2023 № 14; extended to 13 February 2027 by Решения от 24.03.2026 № 37 and
    // от 27.10.2026 № 137, while the Commission reviews it)
    from: "2015-12-18", until: "2027-02-13",
    origins: {
      CN: {
        named: [
          ["Aeolus Tyre Co., Ltd.", 19.86],
          ["Triangle Tyre Co., Ltd.", 14.79],
          ["Shandong Wanda Boto Tyre Co., Ltd.", 28.03],
          ["Deruibao Tire Co., Ltd.", 35.35],
          ["Guizhou Tyre Co., Ltd.", 32.14],
          ...(["Chaoyang Long March Tyre Co., Ltd.", "Cooper Chengshan (Shandong) Tire Co, Ltd.", "Double Coin Holdings Ltd.", "Double Coin Group (Jiang Su) Tyre Co., Ltd.",
            "Xinjiang Kunlun Engineering Co., Ltd.", "Giti Tire (Chongqing) Co., Ltd.", "Giti Tire (Fujian) Co., Ltd.", "Giti Tire (Anhui) Co., Ltd.", "Shandong Hengyu Rubber Co., Ltd.",
            "Shandong Hengyu Science & Technology Co., Ltd.", "Jiangsu General Science Technology Co., Ltd.", "Jiangsu Hankook Tire Co., Ltd.", "Shandong Linglong Tyre Co., Ltd.",
            "Sailun Group Co., Ltd.", "Shandong Hengfeng Rubber & Plastic Co., Ltd.", "Shandong Hawk International Rubber Industry Co., Ltd.", "Shandong Huasheng Rubber Co., Ltd.",
            "Shandong Jinyu Tire Co., Ltd.", "Shandong O’Green Tyres Co., Ltd.", "Shandong Wanshine Tire Co., Ltd.", "Shengtai Group Co., Ltd.", "Sichuan Kalevei Technology Co., Ltd.",
            "South China Tire & Rubber Co., Ltd.", "Techking Tires Limited", "Weifang Yuelong Rubber Co., Ltd.", "Xingyuan Tire Group Co., Ltd.", "Shandong Yinbao Tyre Group Co., Ltd.",
            "Shandong Shouguang Yinbao Rubber Industry Co., Ltd.", "Shandong Yongtai Chemical Co., Ltd.", "Weifang Shunfuchang Rubber and Plastic Products Co., Ltd."].map((n): [string, number] => [n, 19.52])),
        ],
        others: 35.35,
      },
    },
  },
  {
    law: "eec-board-148-2015",
    goods: b("Crawler bulldozers with fixed and angle blades of up to 250 hp", "Гусеничные бульдозеры с неповоротным и поворотным отвалом мощностью до 250 л. с."),
    hs: ["8429110090"],
    // (Caterpillar's rate added by Решение Коллегии ЕЭК от 20.11.2018 № 188; extended to 25 February 2027 by Решение от
    // 25.05.2026 № 63, while the Commission reviews it)
    from: "2015-12-12", until: "2027-02-25",
    origins: {
      CN: {
        named: [
          ["Xuanhua Construction Machinery Co., Ltd", 9.65],
          ["Shantui Construction Machinery Co., Ltd", 11.31],
          ["Shanxi Zoomlion Heavy Industry Science & Technology Machinery Co., Ltd", 13.8],
          ["Caterpillar (Qingzhou) Ltd.", 18.5],
          ["Tianjin Liugong Machinery Co., Ltd.", 44.65],
        ],
        others: 44.65,
      },
    },
  },
  {
    law: "eec-board-17-2021",
    goods: b("Leaf springs and leaves for them", "Рессоры листовые и листы для них"),
    hs: ["732010"],
    only: b("hot-worked, for trucks", "горячедеформированные, для грузовых автомобилей"),
    // (extended to 24 August 2031 by Решение Коллегии ЕЭК от 25.08.2026 № 111)
    from: "2021-03-21", until: "2031-08-24",
    origins: { CN: { named: [], others: 14.11 } },
  },
  {
    law: "eec-board-107-2021",
    goods: b("Aluminium cookware", "Алюминиевая посуда"),
    hs: ["7615101000", "7615108009", "7616991008", "7616999008"],
    only: b("stamped and cast, for cooking or heating food", "штампованная и литая, для приготовления или подогрева пищи"),
    // (extended to 28 May 2027 by Решение Коллегии ЕЭК от 25.08.2026 № 108, while the Commission reviews it)
    from: "2021-09-25", until: "2027-05-28",
    origins: { CN: { named: [], others: 21.89 } },
  },
  {
    law: "eec-board-43-2019",
    goods: b("Cast aluminium road wheels", "Литые алюминиевые колесные диски"),
    hs: ["8708705009"],
    only: b("of 13 to 20 inches, for a maximum load of up to 1,150 kg and a centre bore of up to 131 mm", "диаметром от 13 до 20 дюймов, с максимальной нагрузкой не более 1 150 кг и диаметром центрального отверстия не более 131 мм"),
    // (extended to 18 November 2029, and narrowed to 8708 70 500 9, by Решение Коллегии ЕЭК от 19.11.2024 № 128)
    from: "2019-04-28", until: "2029-11-18",
    origins: { CN: { named: [], others: 33.69 } },
  },
  {
    law: "eec-board-7-2025",
    goods: b("Cast aluminium road wheels", "Литые алюминиевые колесные диски"),
    hs: ["8708705009"],
    only: b("new and used, of 13 to 20 inches, for a maximum load of up to 1,150 kg and a centre bore of up to 131 mm, with or without tyres",
      "новые и бывшие в употреблении, диаметром от 13 до 20 дюймов, с максимальной нагрузкой не более 1 150 кг и диаметром центрального отверстия не более 131 мм, в том числе с шинами"),
    // (as amended by Решение Коллегии ЕЭК от 18.02.2025 № 20)
    from: "2025-03-22", until: "2030-03-21",
    origins: {
      JP: { named: [], others: 36.54 },
      TH: { named: [], others: 42.82 },
      TR: { named: [["CMS Jant Sanayi A.Ş.", 35.29], ["CMS Jant ve Makina Sanayii A.Ş.", 35.29]], others: 35.29 },
      MY: { named: [], others: 9.38 },
    },
  },
  {
    law: "eec-board-46-2026",
    goods: b("Spark plugs", "Свечи зажигания искровые"),
    hs: ["8511100001", "8511100009"],
    from: "2026-05-10", until: "2031-05-09",
    origins: { CN: { named: [], others: 17.23 } },
  },
  {
    law: "eec-board-197-2022",
    goods: b("Steel wedge gate valves", "Стальные клиновые задвижки"),
    hs: ["8481806310", "8481806320", "8481806390"],
    only: b("of a nominal diameter of 50 to 1,000 mm and a nominal pressure of 16 to 250 kgf/cm²", "номинальным диаметром от 50 до 1 000 мм и номинальным давлением от 16 до 250 кгс/см²"),
    from: "2023-01-22", until: "2028-01-21",
    origins: {
      CN: { named: [["Neway Valve (Suzhou) Co., Ltd.", 25.57], ["Yuanda Valve Group Co., Ltd.", 29.73], ["Zhejiang Neoval Valve Co., Ltd.", 36.23]], others: 36.23 },
    },
  },
  {
    law: "eec-board-201-2022",
    goods: b("Ferrosilicomanganese", "Ферросиликомарганец"),
    hs: ["7202300000"],
    from: "2023-01-22", until: "2028-01-21",
    origins: {
      GE: { named: [["Джорджиан Манганези", 21.4], ["Чиатурманганум Джорджия", 24.22]], others: 24.22 },
    },
  },
  {
    law: "eec-board-58-2016",
    goods: b("Ferrosilicomanganese", "Ферросиликомарганец"),
    hs: ["7202300000"],
    // (extended to 5 December 2027 by Решение Коллегии ЕЭК от 06.12.2022 № 193)
    from: "2016-10-28", until: "2027-12-05",
    origins: { UA: { named: [], others: 26.35 } },
  },
  {
    law: "eec-board-56-2022",
    goods: b("Melamine", "Меламин"),
    hs: ["2933610000"],
    from: "2022-05-08", until: "2027-05-07",
    origins: {
      CN: {
        named: [
          ["Xinjiang Xinlianxin Energy Chemical Co., Ltd.", 15.22],
          ["Yuxiang-Diversifous Poplar Chemical Co., Ltd.", 19.08],
          ["Sichuan Golden-Elephant Sincerity Chemical Co., Ltd.", 19.08],
          ["Xinjiang Golden Elephant Sincerity Coal Chemicals&T Co., Ltd.", 19.08],
        ],
        others: 19.08,
      },
    },
  },
  {
    law: "eec-board-17-2022",
    goods: b("Primary high-density polyethylene", "Первичный полиэтилен высокой плотности"),
    hs: ["3901209009"],
    only: b("of a density of 0.94 or more", "удельным весом 0,94 или более"),
    from: "2022-02-25", until: "2027-02-24",
    origins: { UZ: { named: [], others: 20.3 } },
  },
  {
    law: "eec-board-106-2023",
    goods: b("Flat-rolled steel with a polymer coating", "Металлопрокат с полимерным покрытием"),
    // (the decision names its goods by description under headings 7210, 7212 and 7225: the lines coated with plastics)
    hs: ["721070", "721240", "722599"],
    only: b("cold-rolled, over 0.2 mm and up to 2 mm thick, over 50 mm wide, coated with a polymer, galvanized or not", "холоднокатаный, толщиной более 0,2 мм, но не более 2 мм, шириной более 50 мм, с полимерным покрытием, в том числе оцинкованный"),
    // (applied by Решение Коллегии ЕЭК от 24.05.2012 № 49, its rates as amended; extended to 17 July 2028 by Решение № 106)
    from: "2023-08-20", until: "2028-07-17",
    origins: {
      CN: { named: [["Angang Steel Co, Ltd.", 11.87], ["Dalian POSCO Co., Ltd.", 10.34], ["Shandong Guanzhou Co., Ltd.", 6.98]], others: 20.2 },
    },
  },
  {
    law: "eec-board-133-2017",
    goods: b("Hot-rolled steel angles", "Уголки стальные горячекатаные"),
    hs: ["7216210000", "7216401000", "7216501000", "7216509900", "7228701000"],
    only: b("equal-leg, of 20 to 200 mm, of carbon, low-alloy and alloy steel other than stainless", "равнополочные, с шириной полки от 20 до 200 мм, из углеродистой, низколегированной и легированной (кроме нержавеющей) стали"),
    // (extended to 6 March 2028 by Решение Коллегии ЕЭК от 07.03.2023 № 26)
    from: "2017-11-03", until: "2028-03-06",
    origins: { UA: { named: [], others: 37.89 } },
  },
  {
    law: "eec-board-6-2016",
    goods: b("Seamless pipes and tubes of corrosion-resistant (stainless) steel", "Бесшовные трубы из коррозионностойкой (нержавеющей) стали"),
    hs: ["7304410001", "7304410005", "7304410008", "7304491000", "7304499301", "7304499309", "7304499501", "7304499509", "7304499900", "7304900001", "7304900009"],
    only: b("of up to 426 mm across", "диаметром до 426 мм"),
    // (extended to 29 April 2027 by Решение Коллегии ЕЭК от 07.07.2026 № 84, while the Commission reviews it; before the
    // pipes of Решение КТС № 702 below, which it names more closely)
    from: "2016-02-26", until: "2027-04-29",
    origins: {
      UA: { named: [["Сентравис Продакшн Юкрейн", 4.32], ["Интерпайп Нико Тьюб", 4.32], ["ПО «ОСКАР»", 18.96]], others: 18.96 },
    },
  },
  {
    // (Решение КТС № 702 sets casing at 18.9% and tubing at 19.9% on the same lines: the lower is held, the higher said)
    law: "cu-702-2011",
    goods: b("Casing and tubing", "Обсадные и насосно-компрессорные трубы"),
    hs: ["730424", "730429"],
    only: b("casing; tubing pays 19.9%", "обсадные трубы; для насосно-компрессорных труб — 19,9%"),
    // (as amended by Решение КТС от 18.11.2011 № 859; extended to 12 August 2027 by Решение Коллегии ЕЭК от 10.11.2026 № 140)
    from: "2011-10-01", until: "2027-08-12",
    origins: { UA: { named: [], others: 18.9 } },
  },
  {
    law: "cu-702-2011",
    goods: b("Oil and gas line pipes and hot-formed general-purpose pipes, up to 820 mm across", "Нефтепроводные и газопроводные трубы и горячедеформированные трубы общего назначения диаметром до 820 мм включительно"),
    hs: ["7304", "7305", "7306"],
    except: ["730424", "730429"],
    from: "2011-10-01", until: "2027-08-12",
    origins: {
      UA: {
        named: [
          ["ИНТЕРПАЙП Нижнеднепровский трубопрокатный завод", 19.4],
          ["ИНТЕРПАЙП Нико Тьюб", 19.4],
          ["ИНТЕРПАЙП Новомосковский трубный завод", 19.4],
          ["Днепропетровский трубный завод", 37.8],
        ],
        others: 37.8,
      },
    },
  },
];

/**
 * How the measures in force on the day reach a line of goods of this origin, for what the file has to show: a measure
 * names the origin, with a lower rate for the producers it names ("named") or one rate for all ("one"); or measures
 * cover the line's code for other origins only, so that the goods' origin is to be confirmed by a certificate of origin
 * ("other": Правила определения происхождения товаров, ввозимых на таможенную территорию ЕАЭС, п. 35, в ред. Решения
 * Совета ЕЭК от 26.01.2024 № 3). Undefined where none covers the code.
 */
export function antiDumpingReach(hs: string, origin: string, day: string): "named" | "one" | "other" | undefined {
  const on = ANTI_DUMPING.filter((m) => inForce(m, day) && covers(m, hs));
  if (!on.length) return undefined;
  const o = on.map((m) => m.origins[origin]).find(Boolean);
  return !o ? "other" : namesNone(o) ? "one" : "named";
}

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
export function measureSaid(m: AntiDumping, date: (d: string, lang: "en" | "ru") => string): Bi {
  return m.until ? b(`${m.goods.en}, from ${date(m.from, "en")} to ${date(m.until, "en")}`, `${ruOf(m.goods)}, с ${date(m.from, "ru")} по ${date(m.until, "ru")}`)
    : b(`${m.goods.en}, from ${date(m.from, "en")} until the Commission's review of it ends`, `${ruOf(m.goods)}, с ${date(m.from, "ru")} до окончания повторного расследования Комиссии`);
}

/** The anti-dumping duty on a line, in words: its rate, whose rate it is, what it is limited to, and the decision. */
export function antiDumpingSaid(ad: { law: string; rate: number; named?: string; annex?: number; only?: Bi; one?: boolean }): Bi {
  const by = INSTRUMENT[ad.law]?.short ?? { en: ad.law, ru: ad.law };
  const whose = ad.named ? b(`the rate for ${ad.named}`, `ставка для ${ad.named}`)
    : ad.one ? b("the one rate for every producer from this origin", "единая ставка для всех производителей этой страны")
    : ad.annex !== undefined ? b(`the rate for producers the decision doesn't name; ${ad.annex}% for the companies its annex lists`, `ставка для производителей, не названных в решении; ${ad.annex}% для компаний из приложения к нему`)
      : b("the rate for producers the decision doesn't name", "ставка для прочих производителей, не названных в решении");
  const only = ad.only ? b(`, ${ad.only.en}`, `, ${ruOf(ad.only)}`) : b("", "");
  return b(`Anti-dumping duty: ${ad.rate}% of the customs value on top of the import duty, ${whose.en}${only.en} (${by.en})`,
    `Антидемпинговая пошлина: ${ad.rate}% таможенной стоимости сверх ввозной таможенной пошлины, ${ruOf(whose)}${ruOf(only)} (${ruOf(by)})`);
}
