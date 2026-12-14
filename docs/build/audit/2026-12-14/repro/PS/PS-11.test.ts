// PS-11 repro (red while the defect stands): the notices' spec (server/test/spec/messages.json) holds each notice in both
// languages the product speaks, so the check that compares what is sent with the spec (server/test/spec/catalogue.ts)
// can compare the Russian too. At 7b759c04, 34 of 649 rows carry `ru`. Run: cd server && npx vitest run --dir <this
// folder> PS-11
import fs from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";

it("every row of messages.json has its Russian", () => {
  const spec = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../../../../../server/test/spec/messages.json"), "utf8")) as { rows: { en: string; ru?: string }[] };
  const without = spec.rows.filter((r) => !r.ru);
  console.log({ rows: spec.rows.length, withoutRussian: without.length });
  expect(without.length).toBe(0);
});
