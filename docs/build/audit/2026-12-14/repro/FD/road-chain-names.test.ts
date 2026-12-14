// FD repro (not part of any suite): the chain-of-carriers check (road.ts chainCheck) on names as real contracts write
// them. Each case is one chain from the importer to the carrier that delivers; none is a gap.
// Run: cd server && npx vitest run --dir ../docs/build/audit/2026-12-14/repro/FD road-chain-names
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type Entered, type NewShipment } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { chainCheck } from "@core/road";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../../../../../server/src/core/env";

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const pdf = () => ({ name: "doc.pdf", size: 900 });

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

const CASES: [string, [string, string][]][] = [
  ["a full legal form on one contract, its abbreviation on the next", [["ООО «Горизонт Трейд»", "Общество с ограниченной ответственностью «ТрансВосток»"], ["ООО «ТрансВосток»", "ИП Петров"]]],
  ["a sole trader as «ИП Петров П.П.» and in full", [["ООО «Горизонт Трейд»", "ИП Петров П.П."], ["Индивидуальный предприниматель Петров Петр Петрович", "ООО «Финиш»"]]],
  ["the Russian contract in Cyrillic, the foreign one in Latin", [["ООО «Горизонт Трейд»", "ООО «ТрансВосток»"], ["TransVostok LLC", "ИП Петров"]]],
  ["the forwarder contracts each leg of the change of truck", [["ООО «Горизонт Трейд»", "ООО «Экспедитор»"], ["ООО «Экспедитор»", "Anadolu Lojistik A.S."], ["ООО «Экспедитор»", "ООО «ТрансВосток»"]]],
  ["the same contract uploaded twice", [["ООО «Горизонт Трейд»", "ООО «ТрансВосток»"], ["ООО «Горизонт Трейд»", "ООО «ТрансВосток»"]]],
];

describe("the chain of carriers on real names", () => {
  for (const [name, links] of CASES) it(`FD: ${name}: no gap`, () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "land", country: "TR", post: "lvovsky", exporter: "ningbo", currency: "USD", incoterm: "DAP",
      codes: ["8414510000"], share: true, broker: "tpartner", payment: "open" } as NewShipment) as string;
    COMMANDS.setCarriage(st, imp, id, { handover: true });
    links.forEach(([o, c], n) => COMMANDS.addDocument(st, imp, id, "CARRCONTRACT", pdf(), { number: `C-${n}`, orderedBy: o, carriedBy: c } as Entered));
    // before the fix: "fail", «Договоры не складываются в одну цепочку…»
    expect(chainCheck(st, file(id))?.state).not.toBe("fail");
  });
});
