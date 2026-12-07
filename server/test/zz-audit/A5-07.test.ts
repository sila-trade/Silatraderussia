// Аудит 7 декабря 2026, карточка A5-07: на телефоне (390 px) строка проверенного досье у таможни и статус документа на
// ссылке поставщика не сжимаются и уводят страницу вбок. Падает на 971700ce.
// Запуск: cd server && npx vitest run test/zz-audit/A5-07.test.ts
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const src = (f: string) => readFileSync(path.resolve(__dirname, "../../../web/src/components/sila", f), "utf8").split("\n");
// a span that may not shrink holds text of any length: it overflows a narrow screen
const unshrinkable = (line: string) => /<span className="[^"]*\bshrink-0\b[^"]*"/.test(line) && !/\b(truncate|min-w-0)\b/.test(line.match(/<span className="([^"]*)"/)?.[1] ?? "");

describe("a row on a 390 px screen", () => {
  it("the customs list's reviewed line (record number, reviewer, when) shrinks or wraps", () => {
    const row = src("customs.tsx").find((l) => l.includes("reviewRecordOf(s)") && l.includes("<span"))!;
    expect(row).toBeTruthy();
    expect(unshrinkable(row)).toBe(false);
  });
  it("the supplier's link's document status (\"Being corrected by <company>\") shrinks or wraps", () => {
    const row = src("bank-present.tsx").find((l) => l.includes("say(status)") && l.includes("<span"))!;
    expect(row).toBeTruthy();
    expect(unshrinkable(row)).toBe(false);
  });
});
