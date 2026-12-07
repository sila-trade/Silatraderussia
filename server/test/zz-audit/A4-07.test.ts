// A4-07 (audit, 7 Dec 2026): the public verification page promises «По номеру видно, кто отправил и подписал документ»
// («Its number shows who sent and signed it»), but by a document's number /api/verify names only the sender, never the
// signer (server/src/routes/verify.ts describe(): signer only when `full`, i.e. by the file's SHA-256). A customs officer or
// a bank checking a document by number is told it shows a signature check it doesn't make.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("A4-07 the verify page says what a check by number shows", () => {
  it("doesn't promise the signer by number, which the route never returns", () => {
    const route = readFileSync(resolve(__dirname, "../../src/routes/verify.ts"), "utf8");
    expect(route).toMatch(/\.\.\.\(full \? \{ signer:/); // by number (not full) there is no signer
    const page = readFileSync(resolve(__dirname, "../../../web/src/app/verify/page.tsx"), "utf8");
    expect(page).not.toContain("По номеру видно, кто отправил и подписал документ");
    expect(page).not.toContain("Its number shows who sent and signed it");
  });
});
