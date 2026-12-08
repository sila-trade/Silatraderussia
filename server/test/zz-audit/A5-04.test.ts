import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { originalsCard } from "@core/file-page";
import { actsNow } from "@core/workflow/acts";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";

// A5-04: two answers to "does the supplier still owe the originals": the act table closes originals.send once customs
// released the goods (workflow/acts.ts, exit goods:released), so the supplier's lead says «Сейчас от вас ничего не
// требуется» / «Все, что у вас запрашивалось, получено» (plan.ts planWith); the file page still shows the card
// «Оригиналы для ООО «Колос Фудс»» with courier, tracking number and «Отметить отправку» (file-page.ts originalsCard reads
// originalsFor and canSendOriginals only). Stack A copy, SF-26-01001, Shree Annapurna (the supplier's own view, /api/state).

// The supplier's /api/state, saved on Stack A (link tokens removed).
const VIEW = new URL("./fixtures/A5-04-supplier-view.json", import.meta.url);
let st: State;
beforeAll(() => { resetEnv(); installServerEnv(); loadTariffFile(tariffPath()); st = JSON.parse(readFileSync(VIEW, "utf8")).state; });

describe("A5-04: the originals card and the lead say the same", () => {
  it("no 'record sending the originals' card once the act table no longer awaits them", () => {
    const s = st.shipments.find((x) => x.id === "SF-26-01001")!;
    const org = s.exporter, person = Object.values(st.people).find((p) => p.org === org && !p.left)!.id;
    const acts = actsNow(st, s, Date.now());
    const awaited = acts.some((a) => a.act.id === "originals.send" && a.state !== "done");
    expect(acts.events?.has("goods:released")).toBe(true);
    expect(awaited).toBe(false);
    const card = originalsCard(st, s, org, { org, person });
    // the card asks for the courier and a tracking number while nothing is awaited
    expect(card && !card.sent ? "card asks to send" : "no card").toBe("no card");
  });
});
