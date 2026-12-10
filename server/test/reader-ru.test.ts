import { describe, expect, it } from "vitest";
import { applicantIn, dateIn, eaeuNumber, readRows, ruPlate, titleOf } from "../src/reader/rules";
import type { TextLine } from "../src/reader/text";

// Russian documents as Sila's reader takes them (reader/rules.ts): the labels, the goods table's headings, the titles,
// the number sign and the dates as Russian documents print them, read by the same fixed rules as the English ones.

const line = (y: number, h: number, words: [string, number, number][]): TextLine =>
  ({ page: 1, y, text: words.map((w) => w[0]).join(" "), words: words.map(([s, x0, x1]) => ({ s, x: x0, y, w: x1 - x0, h })) });
const values = (r: object) => Object.fromEntries(Object.entries(r).filter(([k]) => k !== "lines").map(([k, v]) => [k, (v as { value: unknown }).value]));

describe("dates as Russian documents print them", () => {
  it("the month in words, in the genitive, with \"г.\" after the year; a dotted date day first, and sure", () => {
    expect(dateIn("12 мая 2026 г.")).toEqual({ s: "2026-05-12", conf: 1 });
    expect(dateIn("от 3 февраля 2026 года")?.s).toBe("2026-02-03");
    expect(dateIn("05.06.2026")).toEqual({ s: "2026-06-05", conf: 1 });
    // (a date with slashes still reads two ways where both could be a month: the sender checks it)
    expect(dateIn("05/06/2026")).toEqual({ s: "2026-06-05", conf: 0.6 });
    // (a contract's day in quotes; "г." read by a scan as "r." against the year)
    expect(dateIn("«22» августа 2026 г.")?.s).toBe("2026-08-22");
    expect(dateIn("22 августа 2026r.")?.s).toBe("2026-08-22");
    expect(dateIn("22.08.2026r.")?.s).toBe("2026-08-22");
  });
});

describe("a Russian invoice", () => {
  const INV: TextLine[] = [
    line(760, 12, [["Инвойс", 46, 100]]),
    line(710.1, 7.5, [["Счет №", 46, 80], ["Дата", 174, 194], ["Валюта", 303, 335], ["Условия поставки", 420, 500]]),
    line(699.0, 9.1, [["NTS-INV-26-0217", 46, 130], ["12 мая 2026 г.", 174, 234], ["USD", 303, 323], ["FCA Нинбо", 420, 470]]),
    line(604.5, 7.5, [["Наименование товара", 45, 140], ["Код ТН ВЭД", 250, 300], ["Кол-во", 320, 350], ["Цена, USD", 370, 410], ["Сумма, USD", 450, 495], ["Страна происхождения", 510, 580]]),
    line(581.7, 9.1, [["Светильники светодиодные потолочные", 45, 240], ["9405110019", 250, 300], ["1200", 320, 340], ["16,00", 380, 405], ["19 200,00", 450, 495], ["Китай", 510, 535]]),
    line(551.4, 9.1, [["Итого", 45, 70], ["19 200,00", 450, 495]]),
  ];

  it("its number under \"Счет №\", its date, currency, Incoterms rule and total, and its goods by their Russian headings", () => {
    const r = readRows("invoice", INV);
    expect(values(r)).toMatchObject({ number: "NTS-INV-26-0217", date: "2026-05-12", currency: "USD", incoterm: "FCA", total: 19200 });
    expect(r.lines?.map((l) => [l.desc?.value, l.hs?.value, l.qty?.value, l.unitPrice?.value, l.value?.value, l.origin?.value]))
      .toEqual([["Светильники светодиодные потолочные", "9405110019", 1200, 16, 19200, "CN"]]);
    expect(titleOf(INV)).toBe("INV");
  });
});

describe("a Russian consignment note and a declaration of conformity", () => {
  it("a CMR's parties, places, truck, packages and weight; neither its number nor its consignee is its carrier", () => {
    const CMR: TextLine[] = [
      line(760, 9, [["Международная товарно-транспортная накладная №", 46, 260], ["BRK-CMR-26-1407", 270, 350]]),
      line(740, 9, [["Дата:", 46, 70], ["10.11.2026", 80, 130]]),
      line(710, 7.5, [["Грузополучатель", 46, 120], ["Место погрузки", 300, 370]]),
      line(699, 9.1, [["ООО «Горизонт Трейд»", 46, 160], ["Стамбул, Турция", 300, 380]]),
      line(670, 7.5, [["Место разгрузки", 46, 120], ["Номер автомобиля", 300, 380]]),
      line(659, 9.1, [["Санкт-Петербург", 46, 130], ["34 ABC 117", 300, 350]]),
      line(630, 9.1, [["Количество мест:", 46, 120], ["48", 130, 140], ["Вес брутто, кг:", 200, 270], ["11 700", 280, 310]]),
    ];
    const r = values(readRows("transport", CMR, undefined, ["consigneeName", "plate"]));
    expect(r).toMatchObject({ number: "BRK-CMR-26-1407", date: "2026-11-10", consigneeName: "ООО «Горизонт Трейд»", pol: "Стамбул, Турция", pod: "Санкт-Петербург", plate: "34 ABC 117", packages: 48, grossKg: 11700 });
    expect(r.issuingBody).toBeUndefined();
    expect(titleOf(CMR)).toBe("CMR");
  });

  it("a declaration's registration number and its term; its title is not its issuer", () => {
    const DC: TextLine[] = [
      line(760, 12, [["ДЕКЛАРАЦИЯ О СООТВЕТСТВИИ", 46, 260]]),
      line(730, 9, [["Регистрационный номер:", 46, 150], ["ЕАЭС N RU Д-CN.РА01.В.12877/26", 160, 330]]),
      line(710, 9, [["Дата регистрации:", 46, 130], ["03.02.2026", 140, 190], ["Действительна до:", 260, 340], ["02.02.2031", 350, 400]]),
    ];
    const r = values(readRows("certificate", DC));
    expect(r).toMatchObject({ number: "ЕАЭС N RU Д-CN.РА01.В.12877/26", date: "2026-02-03", validUntil: "2031-02-02" });
    expect(r.issuingBody).toBeUndefined();
    expect(titleOf(DC)).toBe("DOCONF");
  });

  it("a label printed beside its English translation, either first", () => {
    const BI: TextLine[] = [
      line(710, 7.5, [["Номер коносамента / B/L No.", 46, 160], ["Дата / Date", 300, 350]]),
      line(699, 9.1, [["NSCM2609881", 46, 110], ["14.11.2026", 300, 350]]),
    ];
    expect(values(readRows("transport", BI))).toMatchObject({ number: "NSCM2609881", date: "2026-11-14" });
  });
});

describe("a Russian declaration of conformity as printed", () => {
  // (doconf-0 of the generated Russian set: the label broken over two lines, the applicant's name run on to the next)
  const DC: TextLine[] = [
    line(782.1, 15.0, [["ЕВРАЗИЙСКИЙ ЭКОНОМИЧЕСКИЙ СОЮЗ", 123, 473]]),
    line(764.1, 15.0, [["ДЕКЛАРАЦИЯ О СООТВЕТСТВИИ", 158, 438]]),
    line(740.1, 12.0, [["Регистрационный", 49, 162], ["ЕАЭС N RU Д-CN.РА01.В.12877/26", 189, 420]]),
    line(725.9, 12.0, [["номер:", 49, 92]]),
    line(708.6, 12.0, [["Заявитель:", 49, 119], ["ООО «Горизонт Трейд», ИНН 7802345673, Санкт-", 189, 501]]),
    line(694.4, 12.0, [["Петербург", 189, 256]]),
    line(677.1, 12.0, [["Изготовитель:", 49, 140], ["Ningbo Everbright Lighting Co., Ltd., No. 88 Jiangnan Road,", 189, 544]]),
    line(568.4, 12.0, [["Дата регистрации:", 49, 169], ["15.03.2026", 189, 258]]),
    line(551.1, 12.0, [["Действительна по:", 49, 169], ["01.10.2029 включительно", 189, 353]]),
  ];

  it("its number beside a label broken over two lines, its registration date and its term \"по\" a day", () => {
    expect(values(readRows("certificate", DC))).toMatchObject({ number: "ЕАЭС N RU Д-CN.РА01.В.12877/26", date: "2026-03-15", validUntil: "2029-10-01" });
  });

  it("its issuer is its applicant, by name, without its numbers and address", () => {
    expect(applicantIn(DC)?.s).toBe("ООО «Горизонт Трейд»");
  });

  it("a title over a row of headings is not a label broken over two lines", () => {
    const T: TextLine[] = [
      line(760, 12, [["Одобрение типа оборудования", 46, 220]]),
      line(740, 7.5, [["Номер", 46, 80], ["Выдано", 174, 210], ["Действительно до", 303, 380]]),
      line(729, 9.1, [["TA-26-08814", 46, 120], ["15.09.2026", 174, 224], ["14.09.2027", 303, 353]]),
    ];
    expect(values(readRows("certificate", T))).toMatchObject({ number: "TA-26-08814", validUntil: "2027-09-14" });
  });
});

describe("a bilingual packing list as printed", () => {
  // (pl-0 of the generated set: the number's label in both languages over two lines, its date beside it in one cell
  // with its label, a section title over the goods, two-line headings)
  const PL: TextLine[] = [
    line(785.1, 12.0, [["Guangzhou Huatai Machinery Co., Ltd.", 46, 306]]),
    line(763.4, 15.0, [["УПАКОВОЧНЫЙ ЛИСТ / PACKING LIST", 137, 458]]),
    line(739.4, 12.0, [["Упаковочный лист № / Packing list", 49, 261], ["PL-26-02040", 288, 373], ["Дата / Date:", 385, 460], ["02.10.2026", 471, 540]]),
    line(725.1, 12.0, [["No.:", 49, 73]]),
    line(707.9, 12.0, [["Грузополучатель / Consignee:", 49, 237], ["ООО «Горизонт Трейд», Санкт-", 288, 485]]),
    line(693.6, 12.0, [["Петербург", 288, 355]]),
    line(672.6, 11.0, [["Товары / Goods", 46, 143]]),
    line(654.6, 9.5, [["Наименование товара", 92, 214], ["Код ТН ВЭД", 269, 335], ["Кол-во", 356, 394], ["Вес нетто,", 412, 469], ["Вес брутто,", 480, 544]]),
    line(643.4, 9.5, [["мест", 363, 388], ["кг", 435, 446], ["кг", 506, 518]]),
    line(623.1, 12.0, [["Светильники светодиодные", 50, 229], ["9405110019", 264, 340], ["114", 379, 402], ["2 876", 436, 471], ["3 003", 511, 545]]),
    line(608.9, 12.0, [["потолочные", 50, 127]]),
    line(587.9, 12.0, [["Станки токарные с ЧПУ", 50, 200], ["8458110000", 264, 340], ["55", 387, 402], ["4 305", 436, 471], ["4 378", 511, 545]]),
    line(566.9, 12.0, [["Итого", 50, 90], ["169", 377, 402], ["7 181", 433, 471], ["7 381", 508, 545]]),
  ];

  it("its number, its date, and each line's code, packages and weights under their two-line headings", () => {
    const r = readRows("packing", PL);
    expect(values(r)).toMatchObject({ number: "PL-26-02040", date: "2026-10-02" });
    expect(r.lines?.map((l) => [l.desc?.value, l.hs?.value, l.packages?.value, l.netKg?.value, l.grossKg?.value])).toEqual([
      ["Светильники светодиодные потолочные", "9405110019", 114, 2876, 3003],
      ["Станки токарные с ЧПУ", "8458110000", 55, 4305, 4378],
    ]);
  });
});

describe("an EAEU certificate's or declaration's registration number", () => {
  it("in the register's own letters, whatever script a scan's letters were read in", () => {
    expect(eaeuNumber("EAЭC N RU Д-CN.PA01.B.12877/26")).toEqual({ s: "ЕАЭС N RU Д-CN.РА01.В.12877/26", guessed: false });
    expect(eaeuNumber("ЕАЭС № RU Д-TR.РА03.В.12899/26")).toEqual({ s: "ЕАЭС N RU Д-TR.РА03.В.12899/26", guessed: false });
    // (the mark read apart from it; "Б" read as "B" by the English model, which "В" also is: the sender checks it)
    expect(eaeuNumber("RU C-CN.AБ10.B.01100/26")).toEqual({ s: "ЕАЭС RU С-CN.АБ10.В.01100/26", guessed: false });
    expect(eaeuNumber("RU C-CN.AB10.B.01100/26")?.guessed).toBe(true);
    // (a figure read as a letter is put right, and marked)
    expect(eaeuNumber("EA3C N RU Д-CN.PA0I.B.1287O/26")).toEqual({ s: "ЕАЭС N RU Д-CN.РА01.В.12870/26", guessed: true });
    expect(eaeuNumber("NTS-INV-26-0217")).toBeUndefined();
    expect(eaeuNumber("RU C-CN.QQ10.B.01100/26")).toBeUndefined();
  });
});

describe("a Russian registration plate", () => {
  it("in Cyrillic, whatever script a scan's letters were read in; any other country's plate as printed", () => {
    expect(["A123BC 78", "a123bc78", "AB1234 78", "Е777КХ 199 RUS"].map(ruPlate)).toEqual(["А123ВС 78", "А123ВС 78", "АВ1234 78", "Е777КХ 199"]);
    expect(["34 ABC 117", "123 ABC 02", "A123BD 78"].map(ruPlate)).toEqual([undefined, undefined, undefined]);
  });
});

describe("a scan's figures as Russian prints them", () => {
  it("thousands set off by a space are one figure, a column's gap two", () => {
    // (Sila's own OCR gives "12" and "876" as two words, a space apart; the description a column further on)
    const word = (s: string, x0: number, x1: number) => ({ s, x: x0, y: 600, w: x1 - x0, h: 9, c: 0.95, word: true as const });
    const CMR: TextLine[] = [
      { page: 1, y: 610, text: "Вес брутто, кг Наименование груза", words: [word("Вес брутто, кг", 46, 120), word("Наименование груза", 200, 300)].map((w) => ({ ...w, y: 610 })) },
      { page: 1, y: 598, text: "12 876 Станки токарные", words: [word("12", 46, 58), word("876", 62, 80), word("Станки", 200, 236), word("токарные", 240, 290)].map((w) => ({ ...w, y: 598 })) },
    ];
    expect(values(readRows("transport", CMR))).toMatchObject({ grossKg: 12876 });
  });
});

describe("a photographed invoice's goods table", () => {
  it("its codes' column found by its codes where the heading is misread, a heading hyphenated over two lines, one ending on a comma", () => {
    // (inv-ru-5 of the generated set, photographed: "Код ТН ВЭД" read "Код TH Bon", "Кол-во" over two lines, "Сумма,"
    // with nothing under it)
    const INV: TextLine[] = [
      line(533, 7.5, [["№", 49, 54], ["Наименование товара", 94, 193], ["Код TH Bon", 231, 294], ["Кол-", 309, 326], ["ЕД.", 338, 352], ["Цена,", 375, 400], ["Сумма,", 425, 460]]),
      line(523, 7.5, [["во", 309, 320], ["изм.", 338, 357], ["USD", 380, 400]]),
      line(507, 9.1, [["1", 49, 54], ["Светильники светодиодные", 65, 213], ["9405110019", 231, 293], ["729", 309, 326], ["шт", 334, 348], ["16,00", 380, 407], ["11 664,00", 420, 469]]),
      line(494, 9.1, [["потолочные", 65, 128]]),
      line(477, 9.1, [["2", 49, 54], ["Ткань хлопчатобумажная", 65, 200], ["5208320000", 231, 294], ["855", 309, 326], ["м", 335, 341], ["2,35", 386, 407], ["2009,25", 427, 470]]),
      line(417, 9.1, [["Итого", 49, 80], ["13 673,25", 420, 469]]),
    ];
    expect(readRows("invoice", INV).lines?.map((l) => [l.desc?.value, l.hs?.value, l.qty?.value, l.unitPrice?.value, l.value?.value])).toEqual([
      ["Светильники светодиодные потолочные", "9405110019", 729, 16, 11664],
      ["Ткань хлопчатобумажная", "5208320000", 855, 2.35, 2009.25],
    ]);
  });
});

describe("a scan's Russian forms, as the OCR reads their words", () => {
  // (Sila's own OCR gives each word where it stands: a line's words are cells by their gaps, not a PDF's runs)
  const w = (s: string, x0: number, x1: number) => [s, x0, x1] as [string, number, number];

  it("a declaration's number under its own label, not a test report's \"№\" it cites; its date not the report's \"от\"", () => {
    const DC: TextLine[] = [
      line(780, 9, [w("ЕВРАЗИЙСКИЙ ЭКОНОМИЧЕСКИЙ СОЮЗ", 184, 412)]),
      line(760, 12, [w("ДЕКЛАРАЦИЯ О СООТВЕТСТВИИ", 195, 401)]),
      line(486, 9, [w("Протокола испытаний", 60, 150), w("№ 7807/31", 156, 200), w("от 17.08.2026", 206, 262), w("выданного Испытательной лабораторией", 268, 430)]),
      line(408, 9, [w("Декларация о соответствии действительна с даты регистрации по 05.10.2031 включительно.", 60, 470)]),
      line(327, 9, [w("Регистрационный номер декларации о соответствии:", 60, 290), w("ЕАЭС N RU Д-CN.РА09.В.47681/26", 296, 450)]),
      line(312, 9, [w("Дата регистрации декларации о соответствии:", 60, 270), w("06.10.2026", 276, 326)]),
    ];
    expect(values(readRows("certificate", DC))).toMatchObject({ number: "ЕАЭС N RU Д-CN.РА09.В.47681/26", date: "2026-10-06", validUntil: "2031-10-05" });
  });

  it("a certificate's term where both models' readings of its \"С\" stand side by side", () => {
    const C: TextLine[] = [line(414, 9, [w("СРОК ДЕЙСТВИЯСC 01.09.2026 ПО 31.08.2031 ВКЛЮЧИТЕЛЬНО", 60, 330)])];
    expect(values(readRows("certificate", C))).toMatchObject({ date: "2026-09-01", validUntil: "2031-08-31" });
  });

  it("a certificate's regulations as it prints them, and the line its term is read from is not the document's date", () => {
    const C: TextLine[] = [
      line(760, 12, [w("СЕРТИФИКАТ СООТВЕТСТВИЯ", 195, 401)]),
      line(700, 9, [w("Valid until 30.11.2031", 60, 200)]),
      line(680, 9, [w("Соответствует требованиям ТР ТС 004/2011 и 020/2011, ТР ЕАЭС 037/2016", 60, 400)]),
    ];
    const r = values(readRows("certificate", C, undefined, ["regs", "validUntil"]));
    expect(r).toMatchObject({ regs: "ТР ТС 004/2011, ТР ТС 020/2011, ТР ЕАЭС 037/2016", validUntil: "2031-11-30" });
    expect(r.date).toBeUndefined();
  });

  it("a CMR's date in box 21 whatever the scan made of its label, its plates under \"Registration №.\", its place's slash doubled", () => {
    const CMR: TextLine[] = [
      line(626, 9, [w("4 Место и дата погрузки груза / Place and date of taking over the goods", 46, 380)]),
      line(615, 9, [w("Стамбул, Турция / / Istanbul, Turkiye", 46, 220)]),
      line(343, 9, [w("21 Составлена в / Established in: Istanbul ata / on: 30.09.2026", 46, 330), w("25 Регистрационный номер / Registration №.", 400, 560)]),
      line(332, 9, [w("41 AUN 318 / 41 AUN 319", 400, 520)]),
      line(322, 9, [w("26 марка / Make: Volvo FH", 400, 520)]),
    ];
    expect(values(readRows("transport", CMR, undefined, ["plate"]))).toMatchObject({ date: "2026-09-30", plate: "41 AUN 318 / 41 AUN 319", pol: "Стамбул, Турция" });
  });

  it("\"от\" dates a document at its head, as its number's line prints it", () => {
    const CT: TextLine[] = [line(780, 12, [w("Счет № 12/26", 60, 140), w("от 05.10.2026", 146, 220)]), line(500, 9, [w("Оплата по договору № 7", 60, 180), w("от 01.02.2026", 186, 260)])];
    expect(values(readRows("invoice", CT))).toMatchObject({ number: "12/26", date: "2026-10-05" });
  });
});
