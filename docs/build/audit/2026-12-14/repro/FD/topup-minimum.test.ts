// FD repro (not part of any suite): the smallest top-up invoice an importer can ask for (decision В-41, SCREENS.html 2.2 and
// its decision 4, accepted in phase D: "от 1 000 ₽ (наименьшая плата) до 10 000 000 ₽, целыми рублями").
// Run: cd server && npx vitest run --dir ../docs/build/audit/2026-12-14/repro/FD topup-minimum
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { OPERATOR } from "@core/gov";
import type { State } from "@core/types";
import type { Seller } from "@core/finance";
import { installServerEnv, loadTariffFile, tariffPath } from "../../../../../../server/src/core/env";

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const admin = () => ({ org: OPERATOR, person: Object.values(st.people).find((p) => p.org === OPERATOR && p.admin && !p.left)!.id });
const SELLER: Seller = {
  name: "ООО «Сила»", inn: "7701234507", kpp: "770101001", ogrn: "1027700123406", address: "г. Москва, ул. Тверская, д. 1",
  bik: "044525225", bank: "ПАО Сбербанк", account: "40702810938000012345", corrAccount: "30101810400000000225", head: "Генеральный директор Иванов И. И.", vat: "osn22",
};
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT);
  COMMANDS.saveSeller(st, admin(), SELLER); COMMANDS.setBilling(st, admin(), true);
});

describe("a top-up invoice is at least the smallest fee", () => {
  for (const rub of [1, 999]) it(`FD: ${rub} ₽ is refused`, () => {
    // before the fix: an invoice for 1 ₽ (or 999 ₽) is issued
    expect(() => COMMANDS.requestInvoice(st, imp, rub)).toThrow();
  });
  it("FD: 1 000 ₽ is issued", () => { expect(COMMANDS.requestInvoice(st, imp, 1_000)).toBeTruthy(); });
});
