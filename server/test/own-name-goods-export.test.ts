import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { fileName } from "@core/titles";
import { viewFor } from "@core/view";
import { csvOf, goodsExport, GOODS_HEAD } from "@core/goods-export";
import type { Line, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// Audit 3 (the owner, 31 December): a file's own name on its runner's screens (US-14), and the sheet's goods as a file for
// the declarant's program (BC-02). One test per fact.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, broker = { org: "tpartner", person: "p-orlov" };
let st: State;
const open = () => COMMANDS.createShipment(st, imp, withProducts({ mode: "land", country: "TR", post: "lvovsky", exporter: "ningbo", currency: "USD",
  incoterm: "DAP", codes: ["8414510000"], share: true, broker: "tpartner", payment: "open" }) as NewShipment) as string;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("the file's own name (US-14)", () => {
  it("is the goods' short name until whoever runs the file names it, only for that company, and empty gives the goods back", () => {
    const id = open(), s = () => st.shipments.find((x) => x.id === id)!;
    expect(fileName(s(), "gorizont")).toEqual(s().goods);
    expect(fileName(s())).toEqual(s().goods);
    expect(() => COMMANDS.nameFile(st, broker, id, "Вентиляторы")).toThrow();
    COMMANDS.nameFile(st, imp, id, "  Вентиляторы   для склада ");
    expect(fileName(s(), "gorizont")).toEqual({ en: "Вентиляторы для склада", ru: "Вентиляторы для склада" });
    expect(fileName(s(), "tpartner")).toEqual(s().goods);
    expect(viewFor(st, "tpartner").shipments.find((x) => x.id === id)!.names).toBeUndefined();
    COMMANDS.nameFile(st, imp, id, "");
    expect(s().names).toBeUndefined();
  });
});

describe("the goods for the declarant's program (BC-02)", () => {
  it("are rows under the boxes' heading, codes as text and numbers as numbers; the CSV is «;», decimal comma, BOM", () => {
    const id = open(), s = st.shipments.find((x) => x.id === id)!;
    const line = { desc: { en: "Fan", ru: "Вентилятор; осевой" }, hs: "8414510000", qty: 12, unit: "pcs", unitPrice: 10.5, value: 126.5, origin: "TR", grossKg: 30.25, netKg: 24, packages: 2 } as unknown as Line;
    const rows = goodsExport(st, s, [line], "USD");
    expect(rows[0]).toEqual(GOODS_HEAD);
    expect(rows[1].length).toBe(GOODS_HEAD.length);
    expect(rows[1].slice(0, 2)).toEqual([1, "8414510000"]);
    expect(rows[1][8]).toBe(126.5);
    expect(rows[1][9]).toBe("USD");
    const csv = csvOf(rows);
    expect(csv.startsWith("\uFEFF№ товара (32);")).toBe(true);
    expect(csv).toContain(";126,5;USD;");
    expect(csv).toContain('"Вентилятор; осевой');
  });
});
