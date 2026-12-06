import fs from "node:fs";
import path from "node:path";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { sheetDuty, sheetVatOf } from "@core/filing";
import { itemBoxes } from "@core/item-boxes";
import { seed } from "@core/seed";
import { setRates } from "@core/tariff";
import type { State } from "@core/types";
import { customsValue } from "@core/value";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Each item's boxes Sila fills from the file (Решение КТС № 257, графы 36, 37, 45, 46, 47), each from the one reading of
// its fact: the items' values and charges add up to the file's, and a box whose code the library lacks is left out (DT-06).

let st: State;
const ID = "SF-26-0398";
const file = () => st.shipments.find((s) => s.id === ID)!;
const law = (n: string) => Object.fromEntries((JSON.parse(fs.readFileSync(path.join(__dirname, `../../web/public/law/${n}.json`), "utf8")).provisions as { id: string; text: { ru: string } }[]).map((x) => [x.id, x.text.ru]));
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed("2026-10-01T09:00:00.000Z"); setRates({ USD: 80 }, { date: "2026-10-01", source: "Bank of Russia" }); });

describe("the items' boxes 36, 37, 45, 46 and 47", () => {
  it("add up to the file's value, duty and VAT, by the codes the library holds", () => {
    const items = itemBoxes(st, file()), v = customsValue(st, file());
    expect(items.map((x) => x.hs)).toEqual(["0910300000", "0904211000"]);
    expect(items.reduce((a, x) => a + x.box45!, 0)).toBeCloseTo(v.rub, 1);
    for (const x of items) expect(x.box46).toBeCloseTo(x.box45! / 80, 1);
    expect(items.reduce((a, x) => a + x.box47.duty!, 0)).toBeCloseTo(sheetDuty(st, file()).rub, 1);
    expect(items.reduce((a, x) => a + x.box47.vat!, 0)).toBeCloseTo(sheetVatOf(st, file())!.rub, 1);
    expect(items.map((x) => x.box47.excise)).toEqual([undefined, undefined]);
    // (the procedure: «40», the release for home use, after «00», none before it: the classifier of procedures; no benefit
    // asked: the letter «О» of box 36)
    const a1 = law("cu-378-2010").A1, a15 = law("cu-257-2010")["A1-15"];
    expect(a1).toContain(" 40 Выпуск для внутреннего потребления");
    expect(a1).toContain(" 00 Отсутствие предшествующей таможенной процедуры");
    expect(a15).toContain("указываются буквы «О»");
    expect(items.map((x) => [x.box37, x.box36])).toEqual([["4000", "О/О/О/О"], ["4000", "О/О/О/О"]]);
  });

  it("claim the tariff preference by its code in the classifier of benefits, and leave to the broker what the library has no code for", () => {
    const origin = (o: string) => { for (const d of Object.values(st.docs)) if (d.shipment === ID) for (const l of d.lines ?? []) l.origin = o; };
    const a7 = law("cu-378-2010")["A7-1-1"];
    expect(a7).toContain("происходящих из ГГ развивающихся стран");
    expect(a7).toContain("из наименее НН развитых стран");
    // goods of a least developed country: the duty element of box 36 is its code, the duty none
    origin("BD");
    expect(itemBoxes(st, file()).map((x) => [x.box36, x.box47.duty])).toEqual([["О/НН/О/О", 0], ["О/НН/О/О", 0]]);
    // goods under a free trade agreement: its code isn't in the library's edition
    origin("VN");
    expect(itemBoxes(st, file()).map((x) => x.box36)).toEqual([undefined, undefined]);
    // an exemption the file claims is another code, and another procedure
    origin("IN");
    file().dutyExempt = { basis: "charity", ref: "X", on: "2026-09-01", codes: ["0910"] } as never;
    expect(itemBoxes(st, file()).map((x) => [x.box36, x.box37])).toEqual([[undefined, undefined], [undefined, undefined]]);
  });
});
