// PS-10 repro (red while the defect stands): the route on the supplier's order answer names the country once. The demo's
// places carry their country ("Aliağa, Izmir, Türkiye") and link-words.ts orderAnswerWords adds the country again:
// "Sea from Aliağa, Izmir, Türkiye, Türkiye to Port of Novorossiysk". Run: cd server && npx vitest run --dir <this
// folder> PS-10
import { expect, it } from "vitest";
import { orderAnswerWords } from "@core/link-words";
import { seed } from "@core/seed";

it("no route repeats its country", () => {
  const st = seed("2026-10-01T09:00:00.000Z");
  const twice = st.shipments.map((s) => ({ id: s.id, r: orderAnswerWords(st, s).route }))
    .filter(({ r }) => /([^,]+), \1(\s|$| to| →)/.test(r.en) || /([^,:]+), \1(\s|$| →)/.test(r.ru ?? ""));
  console.log(twice.map((x) => `${x.id}: ${x.r.en} | ${x.r.ru}`).join("\n"));
  expect(twice).toEqual([]);
});
