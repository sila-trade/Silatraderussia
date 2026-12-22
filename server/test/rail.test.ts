import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type Entered } from "@core/actions";
import { FORM } from "./form";
import { MODE, overland, POSTS, transportDocType } from "@core/catalog";
import { containersOnly, deliveredAgainst, runChecks } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { sheetRows } from "@core/filing";
import { incotermChoices } from "@core/incoterm-words";
import { OTHER_MODES_WORDS } from "@core/mode-words";
import { withGoods } from "@core/originals";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { readRows, wagonOk } from "../src/reader/rules";
import type { TextLine } from "../src/reader/text";
import { withProducts } from "./products";

// An import by rail, as docs/build/RAIL.md sets it from the law: the СМГС consignment note (ст. 15, 22), the goods handed
// out at the station of destination on it (ст. 26), no delivery order; a crossing facing the neighbour the train comes
// from (Zabaikalsk, Pogranichny, Naushki) or a station inland after customs transit (ТК ЕАЭС ст. 105, 143–146); the
// Incoterms rules for any mode.

const AT = "2026-11-29T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" }, broker = { org: "tpartner", person: "p-orlov" };
const words = { L: (x: { en: string }) => x.en, tx: (en: string) => en, lang: "en" as const };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, type: string) => file(id).checklist.find((i) => i.type === type && !i.part && !i.question);
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const open = (post = "zabaikalsk", more: Record<string, unknown> = {}) => {
  const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "rail", country: "CN", post, exporter: "ningbo", currency: "USD", incoterm: "CPT Zabaikalsk",
    codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", ...more }) as never) as string;
  COMMANDS.appointBroker(st, imp, "tpartner", true, id);
  COMMANDS.acceptShipment(st, broker, id);
  return id;
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("a file by rail", () => {
  it("asks the СМГС consignment note from whoever books the carriage, and no delivery order or bill of lading", () => {
    const id = open();
    expect(MODE.rail.ru).toBe("Железная дорога");
    expect(transportDocType(file(id))).toBe("CIM");
    expect(item(id, "CIM")).toMatchObject({ rule: "M-CIM", owner: "ningbo" });
    expect(["DO", "BL", "SWB", "AWB", "CMR"].map((t) => item(id, t))).toEqual([undefined, undefined, undefined, undefined, undefined]);
    // the station hands the goods out on the note: no agent at arrival (СМГС ст. 26)
    expect(overland("rail")).toBe(true);
    expect(deliveredAgainst(file(id), st).en).toContain("rail consignment note");
  });

  it("comes in at the crossing facing the neighbour the train comes from, or at a station inland", () => {
    expect(Object.entries(POSTS).filter(([, p]) => p.mode === "rail").map(([k, p]) => [k, p.code, p.faces ?? (p.inland ? "inland" : "")])).toEqual([
      ["zabaikalsk", "10719100", "CN"], ["grodekovo", "10716070", "CN"], ["naushki", "10718020", "MN"], ["moscow_rail", "10132150", "inland"], ["derbent", "10801040", "AZ"]]);
    // (China's trains through Mongolia come in at Naushki; Iran's, through Azerbaijan, at Derbent: the North–South corridor)
    expect(file(open("naushki")).post).toBe("naushki");
    expect(() => open("naushki", { country: "IR" })).toThrow(/another rail crossing/);
    expect(file(open("derbent", { country: "IR" })).post).toBe("derbent");
    expect(() => open("pogranichny")).toThrow(/doesn't take goods arriving that way/);
    expect(file(open("grodekovo")).post).toBe("grodekovo");
  });

  it("to a station inland, came on in customs transit: the consignment note stands as the transit declaration on the sheet", () => {
    const id = open("moscow_rail", { incoterm: "CPT Moscow" });
    expect(file(id).transit).toBe(true);
    FORM.submitDocument(st, seller, id, item(id, "CIM")!.key, pdf(`CIM-${id}`), "link", { dates: { etd: "2026-11-20T09:00:00.000Z", eta: "2026-12-10T09:00:00.000Z" } } as never,
      { number: "SMGS-2026-771", consignee: "gorizont", grossKg: 1200, packages: 40, pol: "Chongqing", pod: POSTS.moscow_rail.name.en, container: "TGHU1234567" } as unknown as Entered);
    const rows = sheetRows(st, file(id), st.orgs.tpartner, words as never);
    // (by the number customs registered it under, its own field: never the note's number, DT-12)
    expect(rows.find((r) => r.k === "Transit declaration (previous document)")?.v).toBe("—");
    // (the goods came on inland by rail in transit: box 26 is the rail's code, DT-06)
    expect(rows.find((r) => r.k === "Mode of transport inland")?.v).toBe("Rail transport · 20");
    const cim = st.docs[item(id, "CIM")!.doc!];
    cim.transitNo = "10719100/201126/0004471";
    expect(sheetRows(st, file(id), st.orgs.tpartner, words as never).find((r) => r.k === "Transit declaration (previous document)")?.v).toBe("10719100/201126/0004471");
    // (the note's container: boxes 19 and 31; wagons would be box 18's, Решение КТС № 257)
    expect(rows.find((r) => r.k === "Containers")?.v).toBe("TGHU1234567");
    expect(rows.some((r) => r.k === "Wagons")).toBe(false);
    expect(rows.find((r) => r.k === "Mode of transport")?.v).toBe("Rail transport · 20");
    expect(rows.some((r) => r.k === "Delivery order")).toBe(false);
    expect(file(id).refs.smgs).toBe("SMGS-2026-771");
    expect(runChecks(st, file(id)).find((c) => c.key === "consignee")?.state).not.toBe("fail");
  });

  it("puts the wagons' numbers in box 18 and a container in boxes 19 and 31", () => {
    expect([containersOnly("95012340"), containersOnly("TGHU 812044-6"), containersOnly("TGHU1234567, TGHU7654321"), containersOnly("95012340, TGHU1234567"), containersOnly("")]).toEqual([false, true, true, false, false]);
  });

  it("sends the certificates attached to the consignment note, with the train (СМГС ст. 22), as a truck carries the road's", () => {
    expect([withGoods({ mode: "rail" }), withGoods({ mode: "land" }), withGoods({ mode: "sea" }), withGoods({ mode: "air" })]).toEqual(["train", "truck", undefined, undefined]);
  });

  it("offers no sea rule on a rail file, and words the others for the railway", () => {
    const hint = (k: string) => incotermChoices("rail").find((x) => x.k === k)!.hint.en;
    expect(incotermChoices("rail").some((x) => x.k === "CIF")).toBe(false);
    expect(hint("FCA")).toMatch(/railway at the station of departure/);
  });

  it("never says another mode's words, and the other modes never say a train's", () => {
    expect(OTHER_MODES_WORDS.rail.test("the arrival port")).toBe(true);
    expect(OTHER_MODES_WORDS.rail.test("the station of destination")).toBe(false);
    expect(OTHER_MODES_WORDS.sea.test("the station of destination")).toBe(true);
    expect(OTHER_MODES_WORDS.land.test("the wagon")).toBe(true);
  });
});

describe("the rail consignment note, as the reader takes it", () => {
  const line = (y: number, words: [string, number, number][]): TextLine =>
    ({ page: 1, y, text: words.map((w) => w[0]).join(" "), words: words.map(([s, x0, x1]) => ({ s, x: x0, y, w: x1 - x0, h: 9 })) });
  const note = (wagon: string) => readRows("transport", [line(720, [["Отправка №", 46, 120]]), line(708, [["47713", 46, 120]]),
    line(650, [["Станция отправления", 46, 160]]), line(638, [["Чунцин", 46, 120]]), line(600, [["Станция назначения", 46, 160]]), line(588, [["Забайкальск", 46, 140]]),
    line(550, [["Вагон", 46, 90]]), line(538, [[wagon, 46, 120]])], undefined, ["container"]);

  it("never takes a box's numbered heading for the value beside it (simulated runs, 29 November)", () => {
    // the note's goods table: "17 Количество мест / 件数" with "18 Масса (в кг) / 重量（公斤）" beside it, their values under
    // them; and box 2's station of departure with box 3's heading beside it
    const r = readRows("transport", [
      line(720, [["2 Станция отправления / 发站", 46, 220], ["3 Заявления отправителя / 发货人声明", 300, 520]]), line(708, [["Чунцин", 46, 120]]),
      line(650, [["17 Количество мест / 件数", 46, 200], ["18 Масса (в кг) / 重量（公斤）", 300, 470]]), line(638, [["10", 60, 80], ["1100", 320, 360]]),
    ], undefined, ["container"]);
    expect(r.pol?.value).toBe("Чунцин");
    expect(r.packages?.value).not.toBe(18);
    expect(String(r.pol?.value)).not.toMatch(/Заявления/);
  });

  it("reads a goods line's code as sure only where a line of the tariff starts with it (simulated runs, 29 November)", () => {
    // ("100000" an OCR read off a scanned invoice for 9405420039: no line of the ЕТТ starts with it)
    const r = readRows("invoice", [line(700, [["Description", 46, 150], ["HS code", 250, 310], ["Quantity", 330, 390], ["Unit price", 400, 460], ["Amount", 480, 530]]),
      line(686, [["LED panel lights 600 x 600 mm", 46, 200], ["9405420039", 250, 310], ["4800", 330, 360], ["9.40", 400, 430], ["45120.00", 480, 530]]),
      line(672, [["LED bulbs E27", 46, 200], ["100000", 250, 290], ["100", 330, 360], ["1.00", 400, 430], ["100.00", 480, 530]])]);
    expect(r.lines?.[0].hs).toMatchObject({ value: "9405420039", confidence: 0.95 });
    expect(r.lines?.[1].hs?.value).toBe("100000");
    expect(r.lines![1].hs!.confidence).toBeLessThan(0.9);
  });

  it("reads its stations and its wagon, the wagon's number checked by its last digit", () => {
    expect([wagonOk("95012340"), wagonOk("52123452"), wagonOk("95012341"), wagonOk("9501234")]).toEqual([true, true, false, false]);
    const r = note("95012340");
    expect(r.pol?.value).toBe("Чунцин");
    expect(r.pod?.value).toBe("Забайкальск");
    expect(r.container).toMatchObject({ value: "95012340", confidence: 1 });
    // a wagon whose last digit doesn't check: read as printed, for the sender to confirm
    expect(note("95012341").container).toMatchObject({ value: "95012341", confidence: 0.6 });
  });
});
