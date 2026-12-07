// A4-08 (audit, 7 Dec 2026): the customs officers' invitation reads «Пригласите коллег в компанию ФТС России по ссылке»:
// join links are customs' only (policy.ts canOpenJoinLink), and the Federal Customs Service is a federal executive body,
// never a «компания» (Положение о ФТС, утв. ПП РФ от 23.04.2021 № 636, п. 1).
import { beforeAll, describe, expect, it } from "vitest";
import { joinLinkWords } from "@core/org-words";
import { installServerEnv } from "../../src/core/env";

beforeAll(() => { installServerEnv(); });

describe("A4-08 customs is named as a body, not a company", () => {
  it("invites colleagues to the Federal Customs Service without calling it a company", () => {
    const w = joinLinkWords("ФТС России");
    expect(w.ru).toContain("ФТС России");
    expect(w.ru).not.toMatch(/компани[юи] ФТС/);
  });
});
