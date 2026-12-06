import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { deviceQuestions, rowsAsking } from "@core/engine";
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
// fire-safety certificate (29 November). The file asks the document each row asks, quoting the row, and the declarant
// (the importer or its customs representative, ТК ЕАЭС ст. 84) says where its goods aren't the row's products.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, sup = { org: "ningbo", person: "p-chen" }, broker = { org: "tpartner", person: "p-orlov" };
const SHOES = "6403999300";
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

  it("asks the certificate the rows ask, until the declarant says the shoes aren't those products; then the declaration of ТР ТС 017/2011", () => {
    const id = open();
    expect(asked(id)).toEqual(["COC"]);
    const certs = rowsAsking(st, file(id), "COC").asking;
    expect(certs.map((x) => x.row.reg).sort()).toEqual(["019/2011", "043/2017", "050/2021"]);
    for (const x of certs) COMMANDS.notListed(st, imp, id, x.hs, x.row.key);
    expect(asked(id)).toEqual(["DOCONF"]);
    // (the protective footwear's declaration row too, by the broker, as declarant)
    const ppe = rowsAsking(st, file(id), "DOCONF").asking.find((x) => x.row.reg === "019/2011")!;
    COMMANDS.notListed(st, broker, id, ppe.hs, ppe.row.key);
    expect(rowsAsking(st, file(id), "DOCONF").asking.map((x) => `${x.row.reg}#${x.row.item}`)).toEqual(["017/2011#7"]);
    // what was said stays on the file, with who said it, and in its history
    expect(file(id).unlisted!.map((u) => u.by)).toEqual(["gorizont", "gorizont", "gorizont", "tpartner"]);
    expect(file(id).events.some((e) => /^Указано, что товары по коду 6403 99 930 0 не относятся к продукции позиции: перечень ТР ЕАЭС 043\/2017, п\. 72/.test(e.action.ru ?? ""))).toBe(true);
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

  it("taken back, the row asks its document again", () => {
    const id = open();
    const fire = rowsAsking(st, file(id), "COC").asking.find((x) => x.row.reg === "043/2017")!;
    COMMANDS.notListed(st, imp, id, fire.hs, fire.row.key);
    expect(rowsAsking(st, file(id), "COC").said.map((x) => x.row.reg)).toEqual(["043/2017"]);
    COMMANDS.listedAgain(st, imp, id, fire.hs, fire.row.key);
    expect(rowsAsking(st, file(id), "COC").asking.map((x) => x.row.reg)).toContain("043/2017");
    expect(file(id).unlisted).toBeUndefined();
  });

  it("only the declarant says it, of a row that names the goods, once", () => {
    const id = open();
    const fire = rowsAsking(st, file(id), "COC").asking.find((x) => x.row.reg === "043/2017")!;
    expect(canAnswerListed(st, file(id), sup)).toBe(false);
    expect(refusal(() => COMMANDS.notListed(st, sup, id, fire.hs, fire.row.key))).toBe("not_yours");
    expect(refusal(() => COMMANDS.notListed(st, imp, id, fire.hs, "999/2099##certificate"))).toBe("no_row");
    COMMANDS.notListed(st, imp, id, fire.hs, fire.row.key);
    expect(refusal(() => COMMANDS.notListed(st, imp, id, fire.hs, fire.row.key))).toBe("already_said");
    expect(refusal(() => COMMANDS.listedAgain(st, imp, id, fire.hs, "017/2011#7#declaration"))).toBe("not_said");
  });

  // Решение Совета ЕЭК № 130, п. 6, 7: what the goods are imported for lifts the proof of conformity (DOP-04)
  it("samples for tests ask no certificate: the declarant's notification and the body's letter instead; taken back, the certificate again", () => {
    const id = open();
    const of = (...t: string[]) => file(id).checklist.filter((i) => t.includes(i.type)).map((i) => i.type).sort();
    expect(of("COC", "DECLNOTICE", "PURPBASIS")).toEqual(["COC"]);
    expect(refusal(() => COMMANDS.setPurpose(st, sup, id, "tests"))).toBe("not_yours");
    COMMANDS.setPurpose(st, broker, id, "tests");
    expect(file(id).purpose).toBe("tests");
    expect(of("COC", "DOCONF", "DECLNOTICE", "PURPBASIS")).toEqual(["DECLNOTICE", "PURPBASIS"]);
    expect(refusal(() => COMMANDS.setPurpose(st, imp, id, "tests"))).toBe("already_said");
    // a purpose with no paper of its own beside the notification
    COMMANDS.setPurpose(st, imp, id, "used");
    expect(of("COC", "DECLNOTICE", "PURPBASIS")).toEqual(["DECLNOTICE"]);
    COMMANDS.setPurpose(st, imp, id, "");
    expect(file(id).purpose).toBeUndefined();
    expect(of("COC", "DECLNOTICE", "PURPBASIS")).toEqual(["COC"]);
  });
});
