import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { isArrivedForCustoms, isOpenForCustoms } from "@core/brief";
import { resetEnv, setEnv } from "@core/env";
import { isDone, isReleased } from "@core/engine";
import { canDate, movesArrival } from "@core/policy";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// Done is done for every party (the owner, 1 November): a file is done once cancelled or its goods released, however
// the release was recorded; it is off every desk then. Customs' pre-arrival desk also lets a file go once its goods are
// in, declared or not: it is no longer before arrival (brief.ts isOpenForCustoms).

const AT = "2026-11-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const open = () => COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
  codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "paper", etd: "2026-11-05", eta: "2026-11-20" }) as NewShipment) as string;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("a file is done once cancelled or released", () => {
  it("released by the button or by the customs system's reference, or by the older state: the same done", () => {
    const id = open();
    const s = file(id);
    expect(isDone(s)).toBe(false);
    expect(isDone({ ...s, declaration: { ...s.declaration, state: "filed", release: { on: AT, by: "p-sokolova", org: "gorizont", at: AT } } })).toBe(true);
    expect(isDone({ ...s, declaration: { ...s.declaration, state: "filed", release: { ref: "REL-1", on: AT, by: "p-sokolova", org: "gorizont" } as never } })).toBe(true);
    expect(isReleased({ declaration: { ...s.declaration, state: "released" } })).toBe(true);
    expect(isDone({ ...s, cancelled: { at: AT, by: "p-sokolova", reason: { en: "x" } } as never })).toBe(true);
    // filed and not released: not done, on the importer's and the broker's desks until it is
    expect(isDone({ ...s, declaration: { ...s.declaration, state: "filed" } })).toBe(false);
  });

  it("customs' pre-arrival desk: open until done or the goods are in, the window of days ahead only", () => {
    const id = open();
    const s = file(id);
    expect(isOpenForCustoms(s)).toBe(true);
    expect(isOpenForCustoms({ ...s, eta: "2026-10-17T09:00:00.000Z" })).toBe(false);
    expect(isOpenForCustoms({ ...s, eta: AT })).toBe(true);
    expect(isOpenForCustoms({ ...s, eta: undefined })).toBe(true);
    expect(isOpenForCustoms({ ...s, declaration: { ...s.declaration, state: "filed", release: { on: AT, by: "p-sokolova", org: "gorizont", at: AT } } })).toBe(false);
    // its goods in and not released: under «Прибывшие / ждут выпуска», until released (LB-13)
    expect(isArrivedForCustoms(s)).toBe(false);
    expect(isArrivedForCustoms({ ...s, eta: "2026-10-17T09:00:00.000Z" })).toBe(true);
    expect(isArrivedForCustoms({ ...s, eta: undefined })).toBe(false);
    expect(isArrivedForCustoms({ ...s, eta: "2026-10-17T09:00:00.000Z", declaration: { ...s.declaration, state: "filed", release: { on: AT, by: "p-sokolova", org: "gorizont", at: AT } } })).toBe(false);
    // filed before the goods arrive, the arrival still moves (they come early or late), until they are released
    file(id).declaration.state = "filed";
    expect(canDate(file(id), imp)).toBe(true);
    COMMANDS.updateDates(st, imp, id, undefined, "2026-11-18T00:00:00.000Z");
    expect(file(id).eta).toBe("2026-11-18T00:00:00.000Z");
    // ... the arrival by the importer, its broker or the carrier's side, from what the carrier or customs says; the supplier
    // abroad no longer moves the arrival (ТК ЕАЭС ст. 88; QA WL-04, LB-15), the other dates it does, as before
    const sup = { org: "ningbo", person: Object.values(st.people).find((p) => p.org === "ningbo")!.id };
    expect(canDate(file(id), sup)).toBe(true);
    COMMANDS.updateDates(st, sup, id, "2026-11-04T00:00:00.000Z", undefined);
    expect(file(id).etd).toBe("2026-11-04T00:00:00.000Z");
    expect(() => COMMANDS.updateDates(st, sup, id, undefined, "2026-10-25T00:00:00.000Z")).toThrow(expect.objectContaining({ code: "arrival_after_filing" }));
    // (the same rule the dates card reads, so the supplier is never offered the arrival it can't move)
    expect(movesArrival(file(id), sup.org)).toBe(false);
    expect(movesArrival(file(id), imp.org)).toBe(true);
    expect(canDate(file(id), imp)).toBe(true);
    // ... nor through its bill of lading: the document's departure applies, the arrival doesn't move
    const bl = file(id).checklist.find((x) => x.type === "BL")!.key;
    COMMANDS.submitDocument(st, sup, id, bl, { name: "bl.pdf", size: 1000 }, "member", { dates: { etd: "2026-11-05T00:00:00.000Z", eta: "2026-10-25T00:00:00.000Z" } }, { number: "BL-1", consignee: "gorizont" });
    expect(file(id).eta).toBe("2026-11-18T00:00:00.000Z");
    expect(file(id).etd).toBe("2026-11-05T00:00:00.000Z");
    // before filing, a supplier or a bank doesn't say the goods have come: the arrival they give is still to come
    file(id).declaration.state = "not_ready";
    expect(() => COMMANDS.updateDates(st, sup, id, undefined, "2026-10-25T00:00:00.000Z")).toThrow(expect.objectContaining({ code: "arrival_not_yours" }));
    COMMANDS.updateDates(st, sup, id, undefined, "2026-11-25T00:00:00.000Z");
    file(id).declaration.state = "filed";
    // a file whose released dates stand
    file(id).declaration.release = { on: AT, by: "p-sokolova", org: "gorizont", at: AT };
    expect(canDate(file(id), imp)).toBe(false);
    expect(() => COMMANDS.updateDates(st, imp, id, "2026-11-06T00:00:00.000Z", "2026-11-21T00:00:00.000Z")).toThrow(/released/);
  });
});
