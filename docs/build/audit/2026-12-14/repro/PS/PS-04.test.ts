// PS-04 repro (A5-08 reopened; red while the defect stands): no tariff line's English name is Russian. tariff.ts lineName
// returns ruBi(ruLineName(l)) = { en: <Russian>, ru: <Russian> } whenever the line has a Russian description, so every
// English screen, e-mail and PDF that names goods by their line (the supplier's link, the customs and broker libraries)
// shows Russian. At 7b759c04: 13294 lines, 13294 with a Russian "English" name.
// Run: cd server && npx vitest run --dir <this folder> PS-04
import fs from "node:fs";
import { beforeAll, expect, it } from "vitest";
import { lineOf, lineName } from "@core/tariff";
import { installServerEnv, loadTariffFile, tariffPath } from "../../../../../../server/src/core/env";

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });

it("every line's English name is English", () => {
  const codes = [...new Set(fs.readFileSync(tariffPath(), "utf8").match(/\b\d{10}\b/g) ?? [])];
  const lines = codes.map((hs) => lineOf(hs)).filter((l) => !!l);
  const russian = lines.filter((l) => /[А-Яа-яЁё]/.test(lineName(l!).en));
  console.log({ lines: lines.length, englishNameInRussian: russian.length, e: russian.slice(0, 3).map((l) => lineName(l!).en) });
  expect(russian.length).toBe(0);
});
