import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { deviceQuestions, listQuestions, regsOnFile, rowsAsking, ruleNote } from "@core/engine";
import { RULES } from "@core/catalog";
import { resetEnv, setEnv } from "@core/env";
import { canAnswerListed } from "@core/policy";
import { seed } from "@core/seed";
import { lineOf } from "@core/tariff";
import { listedRowRef } from "@core/conformity-words";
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
const open = (code = SHOES) => {
  const id = COMMANDS.createShipment(st, imp, { mode: "land", country: "TR", post: "verkhny_lars", exporter: "ningbo", currency: "USD", incoterm: "DAP Moscow",
    codes: [code], share: true, broker: "tpartner", payment: "advance" } as never) as string;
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
  });

  // a certificate to one regulation never stands for another's declaration (QA RG-07)
  it("a washing machine: the certificate to ТР ТС 004/2011 and 020/2011, the declaration to ТР ЕАЭС 037/2016 and 048/2019, each named on its item", () => {
    const id = open(WASHER);
    expect(asked(id).sort()).toEqual(["COC", "DOCONF"]);
    expect(regsOnFile(st, file(id), "COC")).toEqual(["004/2011", "020/2011"]);
    expect(regsOnFile(st, file(id), "DOCONF")).toEqual(["037/2016", "048/2019"]);
    const coc = RULES.find((r) => r.id === "G-COC")!;
    expect(ruleNote(coc, file(id), st).ru).toMatch(/Технические регламенты: ТР ТС 004\/2011 и ТР ТС 020\/2011\.$/);
    // the industrial laundry row of ТР ТС 010/2011 names the code «из»: the declarant's question, flagged until answered
    expect(listQuestions(st, file(id)).map((x) => `${x.row.reg}#${x.row.item}`)).toEqual(["010/2011#49"]);
    expect(file(id).checks.find((c) => c.key === "conformity-lists")).toMatchObject({ state: "warn" });
    const laundry = listQuestions(st, file(id))[0];
    COMMANDS.notListed(st, imp, id, laundry.hs, laundry.row.key);
    expect(file(id).checks.some((c) => c.key === "conformity-lists")).toBe(false);
    expect(regsOnFile(st, file(id), "DOCONF")).toEqual(["037/2016", "048/2019"]);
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

  // children's goods, protective and fire-fighting equipment are what they are for, not their code; «из» names a code in part
  it("shoes: every row the declarant's question, nothing asked until it answers; ordinary shoes: the declaration to ТР ТС 017/2011", () => {
    const id = open();
    expect(asked(id)).toEqual([]);
    const q = listQuestions(st, file(id));
    expect(q.map((x) => x.row.reg).sort()).toEqual(["017/2011", "019/2011", "019/2011", "043/2017", "050/2021"]);
    expect(file(id).checks.find((c) => c.key === "conformity-lists")!.detail.ru).toMatch(/по коду 6403 99 930 0 продукцию, которую код сам по себе не определяет/);
    const ordinary = q.find((x) => x.row.reg === "017/2011")!;
    COMMANDS.isListed(st, imp, id, ordinary.hs, ordinary.row.key);
    expect(asked(id)).toEqual(["DOCONF"]);
    expect(regsOnFile(st, file(id), "DOCONF")).toEqual(["017/2011"]);
    // the rest, by the importer and its broker, as declarant
    const rest = q.filter((x) => x !== ordinary);
    rest.forEach((x, i) => COMMANDS.notListed(st, i ? imp : broker, id, x.hs, x.row.key));
    expect(asked(id)).toEqual(["DOCONF"]);
    expect(file(id).checks.some((c) => c.key === "conformity-lists")).toBe(false);
    // what was said stays on the file, with who said it, and in its history
    expect(file(id).unlisted!.map((u) => [u.by, !!u.yes])).toEqual([["gorizont", true], ["tpartner", false], ["gorizont", false], ["gorizont", false], ["gorizont", false]]);
    expect(file(id).events.some((e) => /^Указано, что товары по коду 6403 99 930 0 относятся к продукции позиции: перечень ТР ТС 017\/2011, п\. 7/.test(e.action.ru ?? ""))).toBe(true);
  });

  // 323-ФЗ ст. 38: a medical device is what the goods are for, not their code (RG-08)
  it("asks a medical device's registration certificate only once the declarant says the goods under the code are one", () => {
    const BANDAGE = "3005100000", regcert = (id: string) => file(id).checklist.some((i) => i.type === "REGCERT");
    const id = open(BANDAGE);
    expect(regcert(id)).toBe(false);
    expect(deviceQuestions(st, file(id))).toEqual([{ hs: BANDAGE, device: false }]);
    expect(refusal(() => COMMANDS.setDevice(st, sup, id, BANDAGE, true))).toBe("not_yours");
    COMMANDS.setDevice(st, imp, id, BANDAGE, true);
    expect(regcert(id)).toBe(true);
    expect(refusal(() => COMMANDS.setDevice(st, imp, id, BANDAGE, true))).toBe("already_said");
    COMMANDS.setDevice(st, broker, id, BANDAGE, false);
    expect(regcert(id)).toBe(false);
    expect(file(id).unlisted).toBeUndefined();
    expect(refusal(() => COMMANDS.setDevice(st, imp, open(SHOES), SHOES, true))).toBe("no_row");
  });

  it("taken back, a row the code settles asks its document again, and a question is the declarant's again", () => {
    const id = open(WASHER);
    const lv = rowsAsking(st, file(id), "COC").asking.find((x) => x.row.reg === "004/2011")!;
    COMMANDS.notListed(st, imp, id, lv.hs, lv.row.key);
    expect(regsOnFile(st, file(id), "COC")).toEqual(["020/2011"]);
    expect(rowsAsking(st, file(id), "COC").said.map((x) => x.row.reg)).toEqual(["004/2011"]);
    COMMANDS.listedAgain(st, imp, id, lv.hs, lv.row.key);
    expect(regsOnFile(st, file(id), "COC")).toEqual(["004/2011", "020/2011"]);
    expect(file(id).unlisted).toBeUndefined();
    const shoes = open(), ordinary = listQuestions(st, file(shoes)).find((x) => x.row.reg === "017/2011")!;
    COMMANDS.isListed(st, imp, shoes, ordinary.hs, ordinary.row.key);
    COMMANDS.listedAgain(st, broker, shoes, ordinary.hs, ordinary.row.key);
    expect(asked(shoes)).toEqual([]);
    expect(listQuestions(st, file(shoes)).find((x) => x.row.key === ordinary.row.key)!.said).toBeUndefined();
  });

  it("only the declarant says it, of a row that names the goods, once; a question it said yes to it may still say no to", () => {
    const id = open();
    const fire = listQuestions(st, file(id)).find((x) => x.row.reg === "043/2017")!;
    expect(canAnswerListed(st, file(id), sup)).toBe(false);
    expect(refusal(() => COMMANDS.notListed(st, sup, id, fire.hs, fire.row.key))).toBe("not_yours");
    expect(refusal(() => COMMANDS.isListed(st, sup, id, fire.hs, fire.row.key))).toBe("not_yours");
    expect(refusal(() => COMMANDS.notListed(st, imp, id, fire.hs, "999/2099##certificate"))).toBe("no_row");
    COMMANDS.isListed(st, imp, id, fire.hs, fire.row.key);
    expect(asked(id)).toEqual(["COC"]);
    expect(refusal(() => COMMANDS.isListed(st, imp, id, fire.hs, fire.row.key))).toBe("already_said");
    COMMANDS.notListed(st, imp, id, fire.hs, fire.row.key);
    expect(asked(id)).toEqual([]);
    expect(refusal(() => COMMANDS.notListed(st, imp, id, fire.hs, fire.row.key))).toBe("already_said");
    expect(refusal(() => COMMANDS.listedAgain(st, imp, id, fire.hs, "017/2011#7#declaration"))).toBe("not_said");
    // a row the code settles isn't the declarant's question: it says only that the goods aren't its products
    const washer = open(WASHER), lv = rowsAsking(st, file(washer), "COC").asking[0];
    expect(refusal(() => COMMANDS.isListed(st, imp, washer, lv.hs, lv.row.key))).toBe("no_row");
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
