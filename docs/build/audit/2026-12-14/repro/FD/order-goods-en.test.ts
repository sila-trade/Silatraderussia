// FD repro (not part of any suite): the order the supplier abroad is asked to accept names its goods in English on the
// English screen (S-03, SF-26-0412: the file's goods are "LED lamps and lighting fittings").
// Run: cd server && npx vitest run --dir ../docs/build/audit/2026-12-14/repro/FD order-goods-en
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { orderAnswerCard } from "@core/party-cards";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../../../../../server/src/core/env";

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("the order card's goods, in the supplier's language", () => {
  it("FD: no Cyrillic in the English goods lines", () => {
    const s = st.shipments.find((x) => x.id === "SF-26-0412")!;
    const card = orderAnswerCard(st, s) as { goods: { lines: { name: { en: string } }[] } } | undefined;
    const en = (card?.goods.lines ?? []).map((l) => l.name.en);
    // before the fix: the ЕТТ line's Russian name, in both languages
    expect(en.length).toBeGreaterThan(0);
    expect(en.filter((x) => /[а-яё]/i.test(x))).toEqual([]);
  });
});
