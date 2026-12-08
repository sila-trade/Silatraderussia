import { beforeAll, describe, expect, it } from "vitest";
import { goodsName, lineOf } from "@core/tariff";
import fs from "node:fs";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Every line of ТН ВЭД ЕАЭС, named (MVP-PLAN Step 3.3): a file's goods read as the tariff names them, in the Commission's
// own Russian words, so no line may come out as a word that names nothing ("прочие", "из фарфора"), empty, or cut
// mid-bracket.

// (a name that is only such a word, or opens on a qualifier: "Прочие керамические изделия" names its goods)
const VAGUE = /^((прочи[еийх]|прочая|прочее|части)\.?$|(с|из|в|для|без|массой|стоимостью)(?=[\s,:;.()]|$))/i;

let codes: string[] = [];
beforeAll(() => {
  installServerEnv(); loadTariffFile(tariffPath());
  codes = (JSON.parse(fs.readFileSync(tariffPath(), "utf8")).lines as [string][]).map((l) => l[0]);
});

describe("every line of the tariff", () => {
  it("has a Russian name that names the goods", () => {
    const bad: string[] = [];
    for (const code of codes) {
      const l = lineOf(code);
      if (!l) { bad.push(`${code}: not found`); continue; }
      const ru = (goodsName([l]).ru ?? "").trim();
      if (!/[А-ЯЁа-яё]/.test(ru) || VAGUE.test(ru)) bad.push(`${code}: "${ru}"`);
      if ((ru.match(/\(/g)?.length ?? 0) !== (ru.match(/\)/g)?.length ?? 0)) bad.push(`${code}: unbalanced "${ru}"`);
    }
    if (bad.length) console.error(bad.join("\n"));
    expect(bad.slice(0, 60), `${bad.length} lines`).toEqual([]);
  });

  // (A5-08: a heading the chapter prints in one row with its code had no name, and the file's goods were named in Russian in
  // English, with the season of a rate: «Томаты свежие или охлажденные: с 1 ноября по 20 декабря»)
  it("has a heading with its English, and a name that is no rate's season", () => {
    const bad: string[] = [];
    for (const code of codes) {
      const l = lineOf(code)!, n = goodsName([l]);
      if (!l.heading.en || !l.heading.ru || l.heading.en === l.heading.ru) bad.push(`${code}: heading ${JSON.stringify(l.heading)}`);
      if (/[А-Яа-яЁё]/.test(n.en) || /\sс \d+ [а-яё]+ по /i.test(n.ru ?? "")) bad.push(`${code}: ${JSON.stringify(n)}`);
    }
    expect(bad.slice(0, 40), `${bad.length} lines`).toEqual([]);
  });

  it("is a ten-digit code with its own words from the Commission's text", () => {
    expect(codes.filter((c) => !/^\d{10}$/.test(c))).toEqual([]);
    expect(codes.filter((c) => !lineOf(c)?.desc.ru?.trim())).toEqual([]);
    expect(lineOf("3801100000")?.desc.ru).toBe("графит искусственный");
  });
});
