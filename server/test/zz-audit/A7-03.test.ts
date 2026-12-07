import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// A7-03: a working screen's text written by hand as `lang === "ru" ? "…" : "…"` slips past the wording guard
// (server/scripts/check-wording.mjs reads only `tx(` and `b(`): the bell's "Уведомления"/"Notifications", the shell's
// menu and suspension notice, the workspaces and sign-in pages. They are outside the message catalogue, so nothing that
// reads the catalogue (the live suites' T(), the text audit, a third language) knows them.
const root = path.resolve(__dirname, "../../..");
const SITE = /^web\/src\/(components\/site\/|app\/(page\.tsx|not-found\.tsx|about\/|contact\/|faq\/|platform\/|solutions\/|verify\/))/;
const files = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? files(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []);
const HAND = /lang === "ru" \? *["`]/g;

describe("A7-03 working screens hold no text of their own, the language switch included", () => {
  it("no `lang === \"ru\" ? \"…\"` text on a working screen", () => {
    const found = ["web/src/components", "web/src/app"].flatMap((d) => files(path.join(root, d))).map((f) => path.relative(root, f)).filter((f) => !SITE.test(f))
      .flatMap((f) => fs.readFileSync(path.join(root, f), "utf8").split("\n").flatMap((l, i) => (l.match(HAND) ?? []).map(() => `${f}:${i + 1}`)));
    expect(found).toEqual([]);
  });
});
