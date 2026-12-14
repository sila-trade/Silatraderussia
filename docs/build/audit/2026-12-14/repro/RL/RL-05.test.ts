// RL-05 repro (red while the defect stands): the summary specification's rows can be tied to the declaration's goods,
// which group by code and origin (Порядок 257, п. 6 Инструкции; box 31/32): each row carries its origin, net weight and
// the declaration's item number. Run: cd server && npx vitest run --dir <this folder> RL-05
import { expect, it } from "vitest";
import { summarySpecCsv } from "@core/summary-spec";

it("the specification's head names origin, net weight and the declaration's item", () => {
  const head = summarySpecCsv({ rows: [], invoices: 2, packages: 0, grossKg: 0, values: [] }).split("\n")[0];
  expect(head).toMatch(/Страна происхождения/);
  expect(head).toMatch(/Вес нетто/);
  expect(head).toMatch(/товара в ДТ|№ товара/);
});
