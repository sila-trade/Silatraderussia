import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { POSTS } from "@core/catalog";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { withProducts } from "../products";

// A1-04. A file opens only at a post in POSTS (catalog.ts), and POSTS holds 21 posts. Crossings and ports through which
// most of Russia's imports from China and the Far East come, and Moscow's cargo airports, aren't there, though the
// classifier of customs bodies (КТО, nsi.eaeunion.org dictionary 2054, read 7 December 2026) has them in force:
// МАПП Забайкальск 10719110, Морской порт Восточный 10714040, Морской порт Находка 10714060, Аэропорт Внуково (грузовой)
// 10001020, Аэропорт Домодедово (грузовой) 10002010, МАПП Кяхта 10718030, МАПП Краскино 10716100, ДАПП Полтавка
// 10716030, Аэропорт Толмачево 10609060, Аэропорт Пулково 10221020. A truck from China at Zabaikalsk can't be opened.

const AT = "2026-12-01T09:00:00.000Z";
let st: State;
const IMP = { org: "gorizont", person: "p-sokolova" };
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("A1-04: the posts a file opens at", () => {
  it("POSTS holds the classifier's major crossings, ports and cargo airports", () => {
    const codes = new Set(Object.values(POSTS).map((p) => p.code));
    const missing = ["10719110", "10714040", "10714060", "10001020", "10002010", "10718030", "10716100", "10716030", "10609060", "10221020"].filter((c) => !codes.has(c));
    expect(missing).toEqual([]);
  });

  it("a truck from China opens at the Zabaikalsk road crossing", () => {
    const road = Object.entries(POSTS).find(([, p]) => p.code === "10719110")?.[0] ?? "zabaikalsk";
    expect(() => COMMANDS.createShipment(st, IMP, withProducts({ mode: "land", country: "CN", post: road, exporter: "ningbo", currency: "USD", incoterm: "CPT Zabaikalsk",
      codes: ["9405420039"], share: true, broker: "tpartner", payment: "open" }) as never)).not.toThrow();
  });
});
