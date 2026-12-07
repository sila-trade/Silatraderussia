// Аудит 7 декабря 2026, карточка A5-11: поле поиска досье (и поиска организаций у администратора) без доступного
// имени для экранного диктора: только placeholder. Падает на 971700ce.
// Запуск: cd server && npx vitest run test/zz-audit/A5-11.test.ts
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const inputs = (f: string) => readFileSync(path.resolve(__dirname, "../../../web/src", f), "utf8").match(/<input\b[\s\S]*?\/>/g) ?? [];

describe("a search box", () => {
  for (const f of ["components/sila/table.tsx", "app/admin/organisations/page.tsx"]) {
    it(`in ${f} has an accessible name (aria-label or a label), not only a placeholder`, () => {
      const search = inputs(f).filter((i) => /placeholder=/.test(i));
      expect(search.length).toBeGreaterThan(0);
      for (const i of search) expect(i).toMatch(/aria-label(ledby)?=|\bid=/);
    });
  }
});
