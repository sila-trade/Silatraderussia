// The tariff codes the requirements read (requirements.ts) beyond the bodies' marks on each line (the marks themselves
// come from the EAEU's and Russia's lists: scripts/tariff/ru/ru_marks.py), each list from the text that sets it. A line
// is on a list when its 10-digit ТН ВЭД code starts with one of the list's codes. Nothing here depends on the rest of the
// app, so every module can read the same lists.

/** The goods on a list of codes: a line's code starts with one of them. */
export const onList = (list: readonly string[], hs: string) => { const code = hs.replace(/\D/g, ""); return list.some((p) => code.startsWith(p)); };

/**
 * The goods of Appendix 1 to the Instruction on filling in the declaration (Решение КТС № 257, «Перечень товаров»; the
 * portal's text, docs.eaeunion.org/documents/214/946/, read 8 December 2026), which, entered for home use, are declared as
 * one item only if they also share a trademark, make, model and article and the same technical and commercial
 * characteristics (Инструкция, раздел I, п. 6). Each row is a code prefix of the list with the codes the list excepts
 * («кроме»); the list itself says to read it by the code alone. Row 33, «из 8523» (blank media, in part), is read as the
 * whole heading: the declarant's to narrow.
 */
const APPENDIX_1: readonly { codes: readonly string[]; except?: readonly string[] }[] = [
  { codes: ["2204"] },
  { codes: ["2710197100", "2710197500", "2710198100", "2710198300", "2710198500", "2710198700", "2710199100", "2710199300", "2710199900"] },
  { codes: ["3403191000", "3403199100", "3403991000", "3403999000"] }, { codes: ["4011"] }, { codes: ["732111", "732181"] },
  { codes: ["841451000", "841459", "8414600000"] }, { codes: ["841510", "841520000", "84158100", "8415820009", "8415830009"] },
  { codes: ["841810", "841821", "8418290000", "841830", "841840", "841850"] }, { codes: ["8421120000"] }, { codes: ["8422110000", "8422190000"] },
  { codes: ["8423"] }, { codes: ["8427"] }, { codes: ["8429"] }, { codes: ["8430200000"] }, { codes: ["844331", "844332", "844339"] },
  { codes: ["845011", "8450120000", "8450190000", "8450200000"] }, { codes: ["845210", "8452210000", "8452290000"] },
  { codes: ["846711", "8467190000", "846721", "846722", "846729", "8467810000", "8467890000"] }, { codes: ["8470"] }, { codes: ["8471"] }, { codes: ["8472"] },
  { codes: ["8476"], except: ["8476900000"] }, { codes: ["8509400000", "8508110000", "850819000"] }, { codes: ["8508600000", "8509800000"] },
  { codes: ["8510100000", "8510200000", "8510300000"] }, { codes: ["8513100000"] }, { codes: ["8515"], except: ["8515900000"] },
  { codes: ["8516"], except: ["851680", "8516900000"] }, { codes: ["8517110000", "8517120000", "8517180000", "851761000", "851762000", "8517691000"] },
  { codes: ["8518"], except: ["8518900000"] }, { codes: ["8519"] }, { codes: ["8521"] }, { codes: ["8523"] }, { codes: ["8525"] },
  { codes: ["8526"], except: ["8526100001", "8526920001"] }, { codes: ["8527"], except: ["8527212001", "8527215201", "8527215901", "8527290001"] },
  { codes: ["8528"] }, { codes: ["8542"] }, { codes: ["8703101100"] }, { codes: ["890391", "890392", "890399"], except: ["8903991000"] },
  { codes: ["9005"], except: ["9005900000"] }, { codes: ["9006100000", "9006300000", "9006400000", "9006510000", "900652000", "900653", "900659000"] },
  { codes: ["9007110000", "9007190000", "9007200000"] }, { codes: ["9008"], except: ["9008900000"] }, { codes: ["9013"], except: ["901390"] },
  { codes: ["9014"], except: ["9014900000"] }, { codes: ["9015"], except: ["9015900000"] }, { codes: ["9101", "9102"] }, { codes: ["9207"] },
  { codes: ["9504100000", "9504301000", "9504909002"] },
];
/** Whether a code is a good of Appendix 1 to the Instruction: its items are told apart by trademark, make, model and article. */
export const onAppendix1 = (hs: string) => APPENDIX_1.some((r) => onList(r.codes, hs) && !(r.except && onList(r.except, hs)));

/**
 * The agricultural products, raw materials and food Russia bars from the countries below to EMBARGO_TO
 * (Постановление Правительства РФ от 07.08.2014 № 778: its list, read by scripts/tariff/ru/ru_marks.py into
 * ru-tariff.json `lists.embargo`). The list's own exceptions (pedigree pigs, seed potatoes, lactose-free milk for
 * diets, …) are the body's to apply: the requirement says so.
 */
export const EMBARGO = ["0103", "0201", "0202", "0203", "0206", "0207", "0209", "0210", "0301", "0302", "0303", "0304", "0305", "0306", "0307",
  "0308", "0309", "0401", "0402", "0403", "0404", "0405", "0406", "0701", "070200000", "0703", "0704", "0705", "0706", "070700", "0708", "0709",
  "0710", "0711", "0712", "0713", "0714", "0801", "0802", "0803", "0804", "0805", "0806", "0807", "0808", "0809", "0810", "0811", "0813", "1501",
  "1502", "150300", "160100", "1604", "1605", "1901901100", "1901909200", "1901909800", "2106909300",
  "2106909804", "2106909805", "2106909808", "250100"];
/** The European Union's member states, which Russia's lists name together («государства - члены Европейского союза»). */
const EU = ["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE"];
/** The countries of origin the embargo names (its п. 1 and the list's heading): the USA, the EU's states, Canada, Australia,
 * Norway, Ukraine, Albania, Montenegro, Iceland, Liechtenstein, the United Kingdom and New Zealand. */
export const EMBARGO_COUNTRIES = ["US", "CA", "AU", "NO", "UA", "AL", "ME", "IS", "LI", "GB", "NZ", ...EU];
/**
 * The states and territories that commit unfriendly actions against Russia (Распоряжение Правительства РФ от 05.03.2022
 * № 430-р, its list in the wording of 29.10.2022: the corpus' ru-rp-430-2022 A1; a test reads it there). The United
 * Kingdom with the Crown's dependencies (Guernsey, Jersey, the Isle of Man) and its overseas territories, as the list says.
 * Paying their suppliers isn't barred: a payment through their banks carries a sanctions risk, the banks' to weigh (CW-08).
 */
export const UNFRIENDLY_COUNTRIES = ["AU", "AL", "AD", "BS", "GB", "GG", "JE", "IM", "AI", "BM", "IO", "VG", "KY", "FK", "GI", "MS", "PN", "SH", "TC", "GS",
  ...EU, "IS", "CA", "LI", "FM", "MC", "NZ", "NO", "KR", "SM", "MK", "SG", "US", "TW", "UA", "ME", "CH", "JP"];
/** The embargo's last day: «по 31 декабря 2028 г.», ПП № 778 п. 1 in its wording from 18.11.2026 (the corpus'
 * ru-pp-778-2014 D1; a test reads it there). Past it the ban stands, flagged until a decree extending it is checked. */
export const EMBARGO_TO = "2028-12-31";

/**
 * What Russia's citizens and companies may not buy from the DPRK, whatever the goods' origin, under the special economic
 * measures implementing the UN Security Council's resolutions 2270 and 2321 (Указ Президента РФ от 29.12.2016 № 729,
 * п. 1 пп. 13–14, as amended by Указ от 14.10.2017 № 484): coal (2701, 2702), iron (groups 72, 73) and iron ore (2601);
 * gold (7108, 7112 91 000 0), titanium ore (2614 00 000 0), vanadium ore (2615 90 000 9) and rare earth metals
 * (2805 30 100 0, 2805 30 900 0, 2844, 2846, 3606), by the codes the decree gives (its two of 2805 30 are the whole
 * subheading, which today's nomenclature splits otherwise). (The 2017 resolutions 2371, 2375 and 2397 have no decree of
 * Russia's: their goods aren't barred here.)
 */
export const KP_BAN = ["2701", "2702", "72", "73", "2601", "7108", "7112910000", "2614000000", "2615900009", "280530", "2844", "2846", "3606"] as const;
/**
 * Copper, nickel, silver and zinc, and statues, which Указ № 484 (п. 1 пп. 19–20) bars buying from the DPRK and names
 * without codes: their ores, the metals and their articles (2603, 74; 2604, 75; 2616 10, 7106; 2608, 79), and statuary
 * (9703). The code alone doesn't settle them.
 */
export const KP_BAN_NAMED = ["2603", "74", "2604", "75", "261610", "7106", "2608", "79", "9703"] as const;
/**
 * Arms of every kind and their related materiel, which Russia's citizens may not buy from the DPRK, whatever their origin,
 * nor carry on ships and aircraft under Russia's flag (Указ Президента РФ от 27.05.2007 № 665, п. 1 «б», which reaches the
 * heavy arms and their spare parts of п. 1 «а»; Указ от 29.12.2016 № 729, п. 1 пп. 1, which extends it to all arms, small
 * arms and light weapons included): arms and ammunition, their parts and accessories (group 93), tanks and other armoured
 * fighting vehicles and their parts (8710), warships (8906 10). Combat aircraft and helicopters, and the items of the
 * export-control lists (ПП РФ от 16.07.2022 № 1284–1288) the decree also names, have no code of their own.
 */
export const KP_ARMS = ["93", "8710", "890610"] as const;
/** Live animals and fish: the veterinary import permit (Положение, утв. Решением КТС № 317, п. 6.1). */
export const LIVE_ANIMALS = ["01", "0301"];
/** Cat and dog food put up for retail sale: it comes in without an import permit (Решение КТС № 317, the Single
 * requirements, chapter 37). */
export const PET_FOOD_RETAIL = ["230910"];
/** Medicines (ФЗ № 61-ФЗ ст. 13, 47): the headings of medicaments; Решение № 30's section 2.14 names their substances too,
 * whose import the Ministry of Health licenses, not registers. */
export const MEDICINES = ["3002", "3003", "3004"];
/** Wheeled vehicles under ТР ТС 018/2011: their type approval (ОТТС) or the safety certificate of one vehicle's design (СБКТС). */
export const VEHICLES = ["8701", "8702", "8703", "8704", "8705", "8711", "871631", "871639", "871640"];
/**
 * The wheeled vehicles ТР ТС 018/2011 governs whole (its Annex 1: categories L, M, N, O): road tractors for
 * semi-trailers, buses, cars, lorries, motorcycles and trailers. Their conformity is the type approval or the safety
 * certificate of the design (vehicle-type), not a technical regulation's certificate or declaration: ТР ТС 010/2011
 * leaves them out (art. 1 p. 4: «колесные транспортные средства, кроме установленных на них машин и (или)
 * оборудования»), and a list that names their codes for other goods (ТР ЕАЭС 050/2021's civil-defence vehicles) names
 * special vehicles, not the car or the lorry. A special-purpose vehicle (8705: a crane lorry, a concrete mixer) keeps the
 * certificate for the machinery on it. A passenger car was asked a certificate under ТР ТС 010/2011 beside its ОТТС
 * (29 November).
 */
export const ROAD_VEHICLES = ["870121", "870122", "870123", "870124", "870129", "8702", "8703", "8704", "8711", "871631", "871639", "871640"];
/**
 * The vehicles asked the type approval (ОТТС) or the safety certificate of the design (СБКТС): the road vehicles and the
 * special-purpose ones (8705). VEHICLES names heading 8701 whole, farm and track-laying tractors too, which ТР ТС 018/2011
 * leaves out (its п. 2: categories L, M, N, O); their conformity is ТР ТС 031/2012's certificate (Решение Коллегии ЕЭК № 136).
 */
export const TYPE_APPROVED = [...ROAD_VEHICLES, "8705"];

/**
 * Alcohol under Federal Law 171-ФЗ: wine and sparkling wine, vermouth and spirits (alcohol products), and ethyl alcohol.
 * Beer and beer drinks, cider, poiré and mead are left out of its licence and its special marks (art. 12 p. 1, art. 18
 * p. 1: they are labelled through «Честный знак»), so heading 2206, where they sit beside fruit wines, isn't named whole.
 */
export const ALCOHOL = ["2204", "2205", "2207", "2208"];
/** The alcohol products of those that carry federal special marks (171-ФЗ ст. 12 п. 1): ethyl alcohol carries none. */
export const ALCOHOL_MARKED = ["2204", "2205", "2208"];
/** The goods Rosalkogoltabakkontrol's licence covers when imported for circulation (203-ФЗ ст. 8 ч. 1 пп. 3–4, from
 * 1 March 2024): tobacco raw material (2401), tobacco products (2402, 2403), nicotine-containing products (2404), and the
 * electronic nicotine delivery systems sold filled with a nicotine liquid (8543 40). Nicotine raw material, liquids and
 * salts of nicotine over 20 mg/ml, is declared under headings that hold other goods too (2939, 3824): not read by code. */
export const TOBACCO = ["2401", "2402", "2403", "2404", "854340"];
/** The alcohol products ТР ЕАЭС 047/2018 governs (its point 5: food with more than 0.5 % ethyl alcohol by volume, of the
 * kinds it names, ethyl alcohol from food raw material among them): beer, wine, vermouth, cider, perry and mead, undenatured
 * ethyl alcohol, spirits. What its annex No. 1 leaves out is not food of these headings. */
export const ALCOHOL_PRODUCTS = ["2203", "2204", "2205", "2206", "220710", "2208"];

/** Meat of all kinds, poultry and their products (the veterinary list's meat headings): the goods a file names meat. */
export const MEAT_HS = ["0201", "0202", "0203", "0204", "0205", "0206", "0207", "0208", "0209", "0210", "1601", "1602"];

/** The radio-electronics whose release pays the top customs fee, 73,860 roubles, whatever the declaration's value: the codes
 * of Постановление Правительства РФ от 28.11.2024 № 1637, приложение № 1, in the wording of Постановление от 23.10.2025
 * № 1638 (the goods "defined solely by their ТН ВЭД codes", the annex's note); the parts of heading 8473 it names are the
 * rows 8473 30 and 8473 50. */
export const RADIO_FEE = [
  "844331", "844332", "8471", "847330", "847350", "8517130000", "8517140000", "851761000", "851762000", "851769",
  "851771", "851810", "851822000", "851840", "8518500000", "851920", "8519300000", "851981", "851989", "852110",
  "852190000", "852351", "852560000", "852610000", "852691", "852692000", "852712", "852713", "8527190000", "852721",
  "852729000", "852791", "852792", "8527990000", "852842", "852849", "852859", "852869", "852871", "852872",
  "8528730000", "853110", "853620", "8544700000", "9006300000", "9006400000", "900653", "900659000", "900669000",
  "9007100000", "9007200000", "9008500000", "9010500000", "9010600000", "901210", "9014100000", "901420", "9014800000",
  "901510", "901520", "901540", "901580", "901600", "901710", "901720", "902410", "902480", "902511", "902519",
  "902580", "902610", "902620", "902680", "902710", "9027200000", "9027300000", "9027500000", "902790", "9028100000",
  "9028200000", "902830", "902910000", "902920", "9030100000", "903020", "9030310000", "903033", "903039000",
  "9030400000", "903089", "9031200000", "9031410000", "903149", "903180", "903210", "9032200000", "9032810000",
  "9032890000", "9101910000", "9102120000", "9102190000", "9102910000", "910400000", "9106100000", "9106900000",
  "950450000"
];

/**
 * The goods Russia bars whose country of origin or of dispatch is Ukraine, or that move through it (Указ Президента РФ
 * от 22.10.2018 № 592; Постановление Правительства РФ от 29.12.2018 № 1716-83, п. 1 and its Annex 1 in the wording of
 * 08.05.2025 № 621, every deferral in its footnotes past): the rows that name the goods by their code alone, each code
 * covering the lines under it. QA RC-06.
 */
export const UA_BAN = [
  // food, drink, feed
  "1001", "1003900000", "1108120000", "1511901902", "1511909902", "1512", "1602", "160300", "1604", "1605", "1701910015", "1701991009",
  "1702305000", "1702409000", "1702609500", "1702905000", "1704", "1803100000", "1806", "190230", "1904101000", "1904109000", "1904201000",
  "1905", "2001", "2002", "2004", "2005", "200600", "2007", "2009", "2103200000", "2103909001", "2103909009", "2104100000", "210500",
  "2202100000", "220300", "2204", "2208", "2303101100", "230690", "2309",
  // stone, chemicals, wood, paper, clothing, footwear
  "2517102000", "2517108000", "2517490000", "3402", "3507", "4407", "4410", "4415", "4802", "4804", "4805", "480700", "4808", "4814", "4819",
  "590500", "6104", "6109", "6110", "6115", "6204", "6212", "6402", "6403", "6406",
  // wire, pipes, ropes, mesh, fasteners, radiators, enamelware, closures
  "7217101000", "7217103100", "7217103900", "7217105000", "7217109000", "7217203000", "7217205000", "7217209000", "7217902000",
  "730419", "730424000", "730429", "730439", "730441000", "730449", "730459", "730490000", "7306290000", "730630", "730661",
  "7312104909", "7312106109", "7312108101", "7312108108", "7312108301", "7312108308", "7312108501", "7312108508",
  "7314140000", "7314190000", "7314410000", "7318158100", "7318158900", "7318159008", "7318169109", "7318169900",
  "7322110000", "7322190000", "7323940000", "8309901000", "830990900",
  // boilers, turbines, pumps, refrigeration, machinery, transmissions, motors, generators, transformers, cables, tractors
  "8402", "8403101000", "8403109000", "8406", "8411810002", "8411810003", "8411810008", "841182", "8413910008", "8418109000", "841850",
  "8426490091", "8428700001", "8428907800", "8429110010", "8429110090", "8429519900", "843231", "843239", "8432900000", "8433900000",
  "8434", "8436100000", "8437", "8438101000", "8438300000", "8474320000", "8483109500", "8483405109", "8483405900",
  "850110", "850120000", "8501310000", "850132000", "8501340000", "850140", "850151000", "850152", "850153", "850161", "8501620000",
  "8501630000", "8501640000", "8501710000", "8501800000", "8502", "8504210000", "8504221000", "8504229000", "8504230001", "8504230009",
  "854411", "854419000", "8544200000", "854449", "854460", "8701", "8716200000", "961900",
] as const;
/** The codes Annex 1 leaves out of the rows above ("за исключением"). */
export const UA_BAN_EXCEPT = ["1602100099", "1602909901", "730449930", "730449950", "8402110001", "8402120001", "8402191001", "8402199001",
  "8402200001", "8402900001", "840690", "8411828001", "8544492000", "8544499102", "8544499301", "8544499302", "8544609001"] as const;
/**
 * Annex 1's rows that name the goods by their code and their name both (<***>: medical tubes and stoppers, PVC syringes,
 * placebo kits, catheters, display modules for pumps, wagon axles, wheels and bogie frames), and its row of gravel,
 * barred but where the Ministry of Industry and Trade confirms GOST 8267-93: the code alone doesn't settle them.
 */
export const UA_BAN_NAMED = ["2517101000", "3006930000", "3917", "3926", "4014900000", "4016", "8501720000", "8524110019", "8524120019",
  "8524190019", "8524910019", "8524920019", "8524990019", "8529901019", "860719100", "8607199009", "9018390000"] as const;
/** Fish and seafood (ТН ВЭД 03, 1604, 1605): the goods Rosselkhoznadzor asked Japan to stop certifying from 16.10.2023. */
export const FISH_SEAFOOD = ["03", "1604", "1605"] as const;

/**
 * The goods the recycling fee is due on at import (Федеральный закон № 89-ФЗ ст. 24.1), by the codes each decree's list
 * names: wheeled vehicles (chassis) and their trailers, Постановление Правительства РФ № 1291; self-propelled machines and
 * their trailers, Постановление № 81, its list's sections I–XIX (payments.ts recyclingFeeBy; QA RG-11).
 */
export const RECYCLING_FEE: Record<"ru-pp-1291-2013" | "ru-pp-81-2016", readonly string[]> = {
  "ru-pp-1291-2013": ["8702", "8703", "8704", "8705", "870121", "870122", "870123", "870124", "870129", "871631", "871639", "871640"],
  "ru-pp-81-2016": [
    "842920", "842911", "842919", "8701300009", "842951", "842952", "8429590000", "842940", "842710", "842720", "842641", "842649",
    "8716200000", "8716310000", "8716391000", "8716393009", "8716395001", "8716395009", "8716398005", "8716398008", "8716400000",
    "8705", "8479100000", "84368010", "8704229201", "8704229801", "870423", "8704429101", "8704429901", "8704431001", "8704439101",
    "8704439102", "8704439103", "8704439901", "8704439902", "8704439903", "8427201901", "8427201902", "842790000", "8701941001",
    "8701941009", "8701945000", "8701951001", "8701955000", "870321109", "870321909", "870310", "8703311090", "8704600000",
    "8704900000", "870191", "870192", "870193", "8701949000", "8701951009", "8701959000", "8701211090", "8701219090",
    "8701221090", "8701229090", "8701231090", "8701239090", "8701241090", "8701249090", "8701291090", "8701299090", "8709",
    "843351000", "843359110", "842482", "8433201000", "870410",
  ],
};
/** Every code the recycling fee is due on, by either decree. */
export const RECYCLING_FEE_CODES: readonly string[] = [...new Set(Object.values(RECYCLING_FEE).flat())];

/**
 * The codes of sturgeon goods, each of them goods of Acipenseriformes, which section 2.7 lists whole in Appendix II of
 * CITES (caviar included): the tariff names them "осетровых". Russia's administrative authority for them is
 * Rosrybolovstvo, not Rosprirodnadzor (the Rosprirodnadzor's regulation, п. 12).
 */
export const STURGEON = ["0304491010", "0304891010", "0305399010", "0305498010", "0511919011", "0511998591", "1604199710", "1604209010", "1604310000"];
