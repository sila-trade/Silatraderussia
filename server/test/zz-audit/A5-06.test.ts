// Аудит 7 декабря 2026, карточка A5-06: отправитель не узнаёт, что его письмо не ушло (просроченное, отказанное,
// задержанное лимитом видно только оператору). Падает на 971700ce.
// Запуск: cd server && npx vitest run test/zz-audit/A5-06.test.ts
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const types = readFileSync(path.resolve(__dirname, "../../../web/src/lib/sila/types.ts"), "utf8");
// the type's own block, from its line to the next top-level export
const block = (name: string) => { const i = types.indexOf(`export type ${name} = `); return i < 0 ? "" : types.slice(i, types.indexOf("\nexport ", i + 1)); };

describe("an e-mail Sila could not deliver", () => {
  it("is marked on the request or notice its sender sees, so they can send it again", () => {
    const marked = /undeliver|notDelivered|deliveryFailed|mailFailed|mailHeld|bounce|mailStatus|mailed\??:\s*["{]/i;
    expect(marked.test(block("Request")) || marked.test(block("Notice"))).toBe(true);
  });
});
