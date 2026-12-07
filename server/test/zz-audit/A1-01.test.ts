import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { planFor } from "@core/plan";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";

// A1-01. A declaration filed before the goods arrive is a preliminary one (ТК ЕАЭС ст. 114): customs refuses the release
// where, within 30 calendar days from the day after its registration, the goods aren't placed in the customs control zone
// it names, customs isn't notified of the placement, or the missing details aren't supplied (п. 3, п. 6). Sila flags the
// 30 days only when the declaration is approved and filed (procedure.ts beforeGoods, QA WL-06); an arrival moved later
// after the filing, and the goods' arrival itself, tell the broker nothing, and its step reads done.

let now = "2026-12-01T09:00:00.000Z";
let st: State;
const ID = "SF-26-0377"; // sea, advance, Saint Petersburg; Gorizont Trade imports, VED Partner its broker, declaration approved
const BROKER = { org: "tpartner", person: "p-orlov" }, IMPORTER = { org: "gorizont", person: "p-sokolova" };
const RU = { L: (b: { en: string; ru?: string }) => b.ru ?? b.en, lang: "ru" as const, tx: (en: string, ru?: string) => ru ?? en };
const file = () => st.shipments.find((s) => s.id === ID)!;
const brokerPlan = () => {
  const v = viewFor(st, BROKER.org), s = v.shipments.find((x) => x.id === ID)!;
  const me = { ws: "broker", org: v.orgs[BROKER.org], person: v.people[BROKER.person], actor: BROKER, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
  return planFor(s, me, Date.parse(now), RU as never);
};
const toldBroker = () => st.notices.filter((n) => n.org === BROKER.org && JSON.stringify(n).includes(ID)).map((n) => JSON.stringify(n));

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { now = "2026-12-01T09:00:00.000Z"; resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(now) }); st = seed(now); });

describe("A1-01: a preliminary declaration's 30 days after its filing", () => {
  it("an arrival moved past the 30 days after registration is told to the broker as the release refusal it brings", () => {
    file().eta = "2026-12-20T09:00:00.000Z";
    COMMANDS.recordFiled(st, BROKER, ID, "10228020/011226/0000417"); // registered 1 December 2026: placed by 31 December
    const before = toldBroker().length;
    COMMANDS.updateDates(st, IMPORTER, ID, undefined, "2027-01-20T09:00:00.000Z");
    const told = toldBroker().slice(0, toldBroker().length - before);
    expect(told.length).toBeGreaterThan(0); // the broker hears the date moved…
    expect(told.join(" ")).toMatch(/114/); // …and that customs refuses the release on this declaration (ст. 114 п. 6)
  });

  it("once the goods are in, the broker's step is the notice of placement, not done", () => {
    file().eta = "2026-12-20T09:00:00.000Z";
    COMMANDS.recordFiled(st, BROKER, ID, "10228020/011226/0000417");
    now = "2026-12-21T09:00:00.000Z";
    const p = brokerPlan();
    expect(p.tone).not.toBe("done");
    expect(`${p.title} ${p.body ?? ""}`).toMatch(/размещени/i);
  });
});
