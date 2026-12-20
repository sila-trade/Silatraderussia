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
    expect(items.map((x) => [x.box37, x.box36])).toEqual([["4000000", "ОООО-ОО"], ["4000000", "ОООО-ОО"]]);
    // (box 47 as the rows of its kinds: the duty 2010 and the VAT 5010, each with its base and rate; the fee on the first)
    expect(items[0].box47.map((r) => r.kind)).toEqual(["1010", "2010", "5010"]);
    expect(items[1].box47.map((r) => r.kind)).toEqual(["2010", "5010"]);
    expect(items[1].box47.find((r) => r.kind === "5010")).toMatchObject({ rate: "22 %", base: items[1].box47.find((r) => r.kind === "2010")!.base + items[1].box47.find((r) => r.kind === "2010")!.rub });
  });

  it("claim the tariff preference by its code in the classifier of benefits once the document of origin bears it out, and leave to the broker what the library has no code for", () => {
    const origin = (o: string) => { for (const d of Object.values(st.docs)) if (d.shipment === ID) for (const l of d.lines ?? []) l.origin = o; };
    // (the certificate of origin on the form the claim asks, issued in the goods' country)
    const certificate = (form: "a" | "agreement", issuedIn: string) => { st.docs["coo-t"] = { id: "coo-t", type: "COO", number: "C-1", shipment: ID, issuer: file().exporter, submittedBy: file().exporter, person: "p-chen", at: "2026-09-20T00:00:00.000Z", version: 1, fingerprint: "x", source: "link", date: "2026-09-20", form, issuedIn } as never;
      file().checklist = file().checklist.filter((i) => i.key !== "coo-t").concat({ key: "coo-t", type: "COO", label: { en: "Certificate of origin" }, owner: file().exporter, due: "before_shipping", state: "checked", doc: "coo-t", addedBy: "rules" } as never); };
    const a7 = law("cu-378-2010")["A7-1-1"];
    expect(a7).toContain("происходящих из ГГ развивающихся стран");
    expect(a7).toContain("из наименее НН развитых стран");
    // goods of a least developed country: the duty element of box 36 is its code, the duty none
    origin("BD");
    // (the certificate not in yet: the ЕТТ's rate is claimed, no benefit asked)
    expect(itemBoxes(st, file()).map((x) => [x.box36, x.box47.duty! > 0])).toEqual([["ОООО-ОО", true], ["ОООО-ОО", true]]);
    certificate("a", "BD");
    expect(itemBoxes(st, file()).map((x) => [x.box36, x.box47.duty])).toEqual([["ООНН-ОО", undefined], ["ООНН-ОО", undefined]]);
    // goods under Vietnam's agreement, its certificate in: the agreement's code «ВТ» (Решение Коллегии ЕЭК № 54/2016)
    origin("VN"); certificate("agreement", "VN");
    expect(itemBoxes(st, file()).map((x) => x.box36)).toEqual(["ООВТ-ОО", "ООВТ-ОО"]);
    // Iran's agreement of 2023: «ИЕ» (Решение КТС № 378, прил. 7; RA-125)
    origin("IR"); certificate("agreement", "IR");
    expect(itemBoxes(st, file()).map((x) => x.box36)).toEqual(["ООИЕ-ОО", "ООИЕ-ОО"]);
    // an exemption the file claims is another code, and another procedure
    origin("IN");
    file().dutyExempt = { basis: "charity", ref: "X", on: "2026-09-01", codes: ["0910"] } as never;
    // (the exemption's code is the broker's where the classifier names two for the basis; the item it doesn't cover asks none)
    expect(itemBoxes(st, file()).map((x) => [x.box36, x.box37])).toEqual([[undefined, undefined], ["ОООО-ОО", undefined]]);
  });
});
