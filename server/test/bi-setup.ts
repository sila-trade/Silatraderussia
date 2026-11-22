import { expect } from "vitest";

// A text in the platform's languages (i18n.ts Bi): the Russian deployment writes Russian beside the English and Arabic
// the rules core was first written in. A test that states a text's English and Arabic only compares those two, exactly
// as before; a test that states its Russian compares that too.
expect.addEqualityTesters([
  function textWithoutRussian(a: unknown, b: unknown) {
    const isText = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x) && "en" in x && "ar" in x;
    if (!isText(a) || !isText(b) || "ru" in a === "ru" in b) return undefined;
    const { ru: _a, ...a2 } = a, { ru: _b, ...b2 } = b;
    return this.equals(a2, b2, this.customTesters);
  },
]);
