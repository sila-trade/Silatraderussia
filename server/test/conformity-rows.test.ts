import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { choicesPicked, codeChoices, deviceQuestions, listQuestions, NONE_CHOSEN, regsOnFile, rowsAsking, ruleNote } from "@core/engine";
import { RULES } from "@core/catalog";
import { resetEnv, setEnv } from "@core/env";
import { canAnswerListed } from "@core/policy";
import { seed } from "@core/seed";
import { DEVICE_ROW, lineOf } from "@core/tariff";
import { FOR_RAIL } from "@core/regulation/rows";
import { readFileSync } from "node:fs";
import { CHOICE_WORDS, choiceName, listedRowRef, neededByWords, picksName } from "@core/conformity-words";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// A technical regulation's list names its products by name and code together (Решения Коллегии ЕЭК: the lists of
// products whose customs declaration is filed with a document of conformity). A code under a row is not yet the row's
// products: ТР ЕАЭС 043/2017 names heading 6403 for firefighters' boots, not every shoe. Ordinary shoes were asked a
// fire-safety certificate (29 November). A row the code settles asks its document, quoting the row, and the declarant
// (the importer or its customs representative, ТК ЕАЭС ст. 84) says where its goods aren't the row's products; a row the
// code doesn't settle (named «из», or of a regulation whose products are what they are for) is the declarant's question,
// and asks its document once it says the goods are its products. Each regulation's document in the form its own list
// asks: a washing machine's certificate left its declarations unasked (QA RG-07).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, sup = { org: "ningbo", person: "p-chen" }, broker = { org: "tpartner", person: "p-orlov" };
const SHOES = "6403999300", WASHER = "8450111100";
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const asked = (id: string) => file(id).checklist.filter((i) => i.type === "COC" || i.type === "DOCONF").map((i) => i.type);
const refusal = (f: () => unknown) => { try { f(); return "none"; } catch (e) { return (e as { code?: string }).code; } };
// (what the goods are, said with the code at opening: none of the lists' products unless `picks` says)
const open = (code = SHOES, picks: string[] | null = [NONE_CHOSEN]) => {
  const id = COMMANDS.createShipment(st, imp, { mode: "land", country: "TR", post: "verkhny_lars", exporter: "ningbo", currency: "USD", incoterm: "DAP Moscow",
    codes: [code], share: true, broker: "tpartner", payment: "advance", ...(picks ? { products: [{ hs: code, picks }] } : {}) } as never) as string;
  if (file(id).awaitingBroker) COMMANDS.acceptShipment(st, broker, id);
  return id;
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

describe("conformity by the lists' rows, each naming its products", () => {
  it("each line carries the rows that name its code, with the products as the list names them", () => {
    const rows = lineOf(SHOES)!.listed!;
    expect(rows.map((r) => `${r.reg}#${r.item}`)).toEqual(expect.arrayContaining(["017/2011#7", "043/2017#72"]));
    expect(rows.find((r) => r.reg === "043/2017")!.name).toBe("Средства индивидуальной защиты ног пожарного");
    expect(listedRowRef(rows.find((r) => r.reg === "017/2011")!).ru).toMatch(/^перечень ТР ТС 017\/2011, п\. 7: «Обувь/);
    // a row without an item is named by its regulation's list alone; what asks the document names each regulation once (c53)
    expect(listedRowRef({ reg: "017/2011", name: "Обувь" }).ru).not.toMatch(/п\. /);
    expect(neededByWords([...rows, ...rows]).ru).toBe("Нужен по ТР ТС 017/2011, ТР ТС 019/2011, ТР ЕАЭС 043/2017 и ТР ЕАЭС 050/2021");
  });

  // a certificate to one regulation never stands for another's declaration (QA RG-07)
  it("a washing machine: the certificate to ТР ТС 004/2011 and 020/2011, the declaration to ТР ЕАЭС 037/2016 and 048/2019, each named on its item", () => {
    const id = open(WASHER);
    expect(asked(id).sort()).toEqual(["COC", "DOCONF"]);
    expect(regsOnFile(st, file(id), "COC")).toEqual(["004/2011", "020/2011"]);
    expect(regsOnFile(st, file(id), "DOCONF")).toEqual(["037/2016", "048/2019"]);
    const coc = RULES.find((r) => r.id === "G-COC")!;
    expect(ruleNote(coc, file(id), st).ru).toMatch(/Технические регламенты: ТР ТС 004\/2011 и ТР ТС 020\/2011\.$/);
    // the industrial laundry row of ТР ТС 010/2011 names the code «из»: said with the code, here not the goods
    expect(listQuestions(st, file(id)).map((x) => `${x.row.reg}#${x.row.item}:${x.said?.yes}`)).toEqual(["010/2011#49:false"]);
    expect(file(id).checks.some((c) => c.key === "conformity-lists")).toBe(false);
  });

  // one certificate to regulations of both forms, where the regulation of declaration lets certification replace it
  // (Решение Совета ЕЭК № 44, п. 76 «б»; ТР ЕАЭС 037/2016, п. 25): the certificate stands for that declaration
  it("a certificate issued to a regulation whose rows ask a declaration stands for it; the declaration comes off once it covers every one", () => {
    const id = open(WASHER), coc = () => file(id).checklist.find((i) => i.type === "COC")!;
    const cert = (regs: string) => COMMANDS.submitDocument(st, imp, id, coc().key, { name: "coc.pdf", size: 1, sha256: "c".repeat(64) }, "member", undefined, { number: "ЕАЭС RU С-TR.АБ12.В.00001/26", regs } as never);
    cert("ТР ТС 004/2011, ТР ТС 020/2011, ТР ЕАЭС 037/2016");
    expect(regsOnFile(st, file(id), "DOCONF")).toEqual(["048/2019"]);
    expect(asked(id).sort()).toEqual(["COC", "DOCONF"]);
    cert("ТР ТС 004/2011, ТР ТС 020/2011, ТР ЕАЭС 037/2016, ТР ЕАЭС 048/2019");
    expect(asked(id)).toEqual(["COC"]);
    expect(file(id).events.some((e) => /Больше не требуется: .*сертификат соответствия выдан также на соответствие требованиям ТР ТС 004\/2011/.test(e.action.ru ?? ""))).toBe(true);
    // a corrected certificate naming fewer: the declaration asked again
    cert("ТР ТС 004/2011, ТР ТС 020/2011");
    expect(regsOnFile(st, file(id), "DOCONF")).toEqual(["037/2016", "048/2019"]);
    expect(asked(id).sort()).toEqual(["COC", "DOCONF"]);
  });

  // the ТН ВЭД sorts goods by what they are made of, the regulations and the device law by what they are for: where the code
  // doesn't settle the documents, the declarant says what the goods are with the code, among what each would bring
  it("a code whose documents it doesn't settle offers one choice per regulation's document (a device's registration too), each picked with the code; none where the answer changes nothing", () => {
    expect(codeChoices(SHOES).map((c) => c.key)).toEqual(["017/2011#declaration", "019/2011#declaration", "019/2011#certificate", "043/2017#certificate", "050/2021#certificate"]);
    expect(codeChoices("3005100000").map((c) => [c.key, c.doc])).toEqual([[DEVICE_ROW, "registration"]]);
    // (the washer's 004/2011 certificate the code settles: no choice of its own)
    expect(codeChoices(WASHER).map((c) => c.key)).toEqual(["010/2011#declaration"]);
    expect(codeChoices("9405420039")).toEqual([]);
    // (a row written with a heading whose goods its product doesn't name: ТР ТС 032/2013's barochambers under heading 9018,
    // not every medical instrument; an ultrasound scanner is asked it only where the product is picked; audit R2-110, the
    // owner's answer 22)
    expect(codeChoices("9018120000").map((c) => c.key)).toContain("032/2013#declaration");
    // the file opens only once each such code has its pick
    expect(refusal(() => open(SHOES, null))).toBe("products_needed");
    expect(refusal(() => open(SHOES, ["999/2099#certificate"]))).toBe("products_needed");
    expect(refusal(() => open("9405420039", null))).toBe("none");
  });

  // (household sockets were asked a vehicle's switchgear declaration, and a bakery's water doser certificates for brakes,
  // steering and tractor gauges, the declarant's «none of these» taking none off: the real shipments' run)
  it("a vehicle component's row is the code's own only where the line's tariff name is for vehicles; elsewhere the declarant says whether the goods are for one", () => {
    const standing = (hs: string) => [...new Set(lineOf(hs)!.listed!.filter((r) => !r.part).map((r) => r.reg))];
    expect(standing("8536699008")).toEqual([]);
    expect(codeChoices("8536699008").map((c) => c.key)).toEqual(expect.arrayContaining(["018/2011#declaration"]));
    expect(standing("9032890000")).not.toContain("018/2011");
    expect(codeChoices("9032890000").map((c) => c.key)).toEqual(expect.arrayContaining(["018/2011#certificate", "031/2012#certificate"]));
    // (parts of motor vehicles are a vehicle's by their code; a tractor is a tractor)
    expect(standing("8708109009")).toContain("018/2011");
    expect(standing("8701921000")).toContain("031/2012");
  });

  it("a household appliances' row is the code's own except on a mixed-use heading whose line doesn't say it is for the home, a railway row only where the line is for the railway: elsewhere the declarant says", () => {
    const standing = (hs: string) => [...new Set(lineOf(hs)!.listed!.filter((r) => !r.part).map((r) => r.reg))];
    const RAIL = ["001/2011", "002/2011", "003/2011", "052/2021"], HOUSE = ["004/2011", "020/2011", "037/2016", "048/2019"];
    // (a programmable controller and a centrifugal pump: questions; a washing machine and lamps keep their rows asked)
    expect(["8537109100", "8413702100"].flatMap((hs) => lineOf(hs)!.listed!.filter((r) => !r.part && (/бытового назначения/.test(r.name) || RAIL.includes(r.reg))))).toEqual([]);
    expect(codeChoices("8537109100").map((c) => c.key)).toEqual(expect.arrayContaining(["004/2011#certificate", "001/2011#declaration"]));
    expect(standing(WASHER)).toEqual(expect.arrayContaining(HOUSE));
    expect(standing("8539520009").length).toBeGreaterThan(0);
    // (sawn wood asks no railway certificate; a railway's own line keeps its row)
    const d = JSON.parse(readFileSync(tariffPath(), "utf8")) as { conformityOf: Record<string, string>; headings: Record<string, string[]>; subheadings: Record<string, string>; lines: [string, string][] };
    const own = new Map(d.lines.map(([hs, name]) => [hs, name])), named = (hs: string) => [d.headings[hs.slice(0, 4)]?.[0], d.subheadings[hs.slice(0, 6)], own.get(hs)].join(" ");
    const rail = Object.keys(d.conformityOf).filter((hs) => standing(hs).some((r) => RAIL.includes(r)));
    expect([rail.length > 0, rail.filter((hs) => !FOR_RAIL.test(named(hs)))]).toEqual([true, []]);
    expect(standing("4407111601")).not.toEqual(expect.arrayContaining(["003/2011"]));
  });
  it("shoes: ordinary shoes ask the declaration to ТР ТС 017/2011, none of these asks nothing; what was said stays, with who said it", () => {
    expect(asked(open())).toEqual([]);
    const id = open(SHOES, ["017/2011#declaration"]);
    expect(asked(id)).toEqual(["DOCONF"]);
    expect(regsOnFile(st, file(id), "DOCONF")).toEqual(["017/2011"]);
    expect(choicesPicked(file(id), SHOES)).toEqual(["017/2011#declaration"]);
    expect(file(id).checks.some((c) => c.key === "conformity-lists")).toBe(false);
    expect(file(id).unlisted!.map((u) => [u.by, !!u.yes])).toEqual([["gorizont", true], ["gorizont", false], ["gorizont", false], ["gorizont", false], ["gorizont", false]]);
    // changed on the file by the broker, as declarant: firefighters' boots, the fire-safety certificate in place of the declaration
    COMMANDS.chooseProducts(st, broker, id, SHOES, ["043/2017#certificate"]);
    expect(asked(id)).toEqual(["COC"]);
    expect(file(id).unlisted!.filter((u) => u.yes).map((u) => u.by)).toEqual(["tpartner"]);
    expect(file(id).events.some((e) => /^Указано, что представляют собой товары по коду 6403 99 930 0: .*043\/2017/.test(e.action.ru ?? ""))).toBe(true);
  });

  // 323-ФЗ ст. 38: a medical device is what the goods are for, not their code (RG-08)
  it("asks a medical device's registration certificate only where the declarant says the goods under the code are one", () => {
    const BANDAGE = "3005100000", regcert = (id: string) => file(id).checklist.some((i) => i.type === "REGCERT");
    const id = open(BANDAGE, [DEVICE_ROW]);
    expect(regcert(id)).toBe(true);
    expect(deviceQuestions(st, file(id))).toEqual([{ hs: BANDAGE, device: true, said: true }]);
    COMMANDS.chooseProducts(st, broker, id, BANDAGE, [NONE_CHOSEN]);
    expect(regcert(id)).toBe(false);
    expect(deviceQuestions(st, file(id))).toEqual([{ hs: BANDAGE, device: false, said: true }]);
    expect(regcert(open(BANDAGE))).toBe(false);
  });

  it("only the declarant says what the goods are, among the code's own choices", () => {
    const id = open();
    expect(canAnswerListed(st, file(id), sup)).toBe(false);
    expect(refusal(() => COMMANDS.chooseProducts(st, sup, id, SHOES, ["043/2017#certificate"]))).toBe("not_yours");
    expect(refusal(() => COMMANDS.chooseProducts(st, imp, id, SHOES, ["999/2099#certificate"]))).toBe("bad_request");
    expect(refusal(() => COMMANDS.chooseProducts(st, imp, id, SHOES, [NONE_CHOSEN, "043/2017#certificate"]))).toBe("bad_request");
    expect(refusal(() => COMMANDS.chooseProducts(st, imp, id, "9405420039", [NONE_CHOSEN]))).toBe("no_row");
  });

  it("a row the code settles: the declarant says the goods aren't its products, and takes it back; it is no question to answer yes to", () => {
    const id = open(WASHER);
    const lv = rowsAsking(st, file(id), "COC").asking.find((x) => x.row.reg === "004/2011")!;
    expect(refusal(() => COMMANDS.isListed(st, imp, id, lv.hs, lv.row.key))).toBe("no_row");
    COMMANDS.notListed(st, imp, id, lv.hs, lv.row.key);
    expect(regsOnFile(st, file(id), "COC")).toEqual(["020/2011"]);
    expect(rowsAsking(st, file(id), "COC").said.map((x) => x.row.reg)).toEqual(["004/2011"]);
    expect(refusal(() => COMMANDS.notListed(st, imp, id, lv.hs, lv.row.key))).toBe("already_said");
    COMMANDS.listedAgain(st, imp, id, lv.hs, lv.row.key);
    expect(regsOnFile(st, file(id), "COC")).toEqual(["004/2011", "020/2011"]);
  });

  // Решение Совета ЕЭК № 130, п. 6, 7: what the goods are imported for lifts the proof of conformity (DOP-04)
  it("samples for tests ask no certificate: the declarant's notification and the body's letter instead; taken back, the certificate again", () => {
    const id = open(WASHER);
    const of = (...t: string[]) => file(id).checklist.filter((i) => t.includes(i.type)).map((i) => i.type).sort();
    expect(of("COC", "DECLNOTICE", "PURPBASIS")).toEqual(["COC"]);
    expect(listQuestions(st, file(id))).toHaveLength(1);
    expect(refusal(() => COMMANDS.setPurpose(st, sup, id, "tests"))).toBe("not_yours");
    COMMANDS.setPurpose(st, broker, id, "tests");
    expect(file(id).purpose).toBe("tests");
    expect(of("COC", "DOCONF", "DECLNOTICE", "PURPBASIS")).toEqual(["DECLNOTICE", "PURPBASIS"]);
    // (the row the code doesn't settle is still the declarant's to answer: the purpose's conditions are the list's products')
    expect(listQuestions(st, file(id))).toHaveLength(1);
    expect(refusal(() => COMMANDS.setPurpose(st, imp, id, "tests"))).toBe("already_said");
    // a purpose with no paper of its own beside the notification
    COMMANDS.setPurpose(st, imp, id, "used");
    expect(of("COC", "DECLNOTICE", "PURPBASIS")).toEqual(["DECLNOTICE"]);
    COMMANDS.setPurpose(st, imp, id, "");
    expect(file(id).purpose).toBeUndefined();
    expect(of("COC", "DECLNOTICE", "PURPBASIS")).toEqual(["COC"]);
  });
});

describe("what the goods under a code are, asked at setup, in the words of the lists and the regulations", () => {
  it("names each choice by its regulation's title and document, a medical device by its registration certificate", () => {
    expect(choiceName({ reg: "004/2011", doc: "declaration" } as never)).toEqual({ en: "TR CU 004/2011 on the safety of low-voltage equipment: declaration of conformity", ru: "ТР ТС 004/2011 «О безопасности низковольтного оборудования»: декларация о соответствии" });
    // (one act holding three regulations: each choice its own)
    expect(choiceName({ reg: "002/2011", doc: "certificate" } as never)).toEqual({ en: "TR CU 002/2011: certificate of conformity", ru: "ТР ТС 002/2011 «О безопасности высокоскоростного железнодорожного транспорта»: сертификат соответствия" });
    // (a regulation the library doesn't hold yet: by its number, the EAEU's from 036)
    expect(choiceName({ reg: "999/2099", doc: "certificate" } as never).en).toBe("TR EAEU 999/2099: certificate of conformity");
    expect(choiceName({ doc: "registration" } as never).ru).toBe("Медицинское изделие: регистрационное удостоверение Росздравнадзора");
    expect([CHOICE_WORDS.title(), CHOICE_WORDS.titleOf("8516500000"), CHOICE_WORDS.none(), CHOICE_WORDS.rows()].map((x) => x.ru))
      .toEqual(["Что это за товары?", "Что это за товары по коду 8516500000?", "Ничего из перечисленного: эти документы не нужны", "Позиции перечня"]);
    expect(picksName("8516500000", ["none"], [])).toEqual([CHOICE_WORDS.none()]);
  });
});
