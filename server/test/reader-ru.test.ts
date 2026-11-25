import { describe, expect, it } from "vitest";
import { dateIn, readRows, titleOf } from "../src/reader/rules";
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
