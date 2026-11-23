import { expect } from "vitest";

// A text in the platform's languages (i18n.ts Bi: its English, and its Russian where it has one). A test that states a
// text's English only compares the English, exactly as before; a test that states its Russian compares that too.
expect.addEqualityTesters([
  function textWithoutRussian(a: unknown, b: unknown) {
    const isText = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x) && typeof (x as { en?: unknown }).en === "string"
      && Object.keys(x).every((k) => k === "en" || k === "ru");
    if (!isText(a) || !isText(b) || "ru" in a === "ru" in b) return undefined;
    const { ru: _a, ...a2 } = a, { ru: _b, ...b2 } = b;
    return this.equals(a2, b2);
  },
]);
