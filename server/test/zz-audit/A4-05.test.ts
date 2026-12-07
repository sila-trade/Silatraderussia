// A4-05 (audit, 7 Dec 2026): the importer's lead names a document customs (or an agency) asked for by its English
// label only: «Балтийский таможенный пост … запрашивает документ «remittance advice»» (workflow/act-words.ts askedName
// returns { en } alone, so the Russian falls back to the English).
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { leadWords } from "@core/workflow/act-words";
import { renderBi } from "@core/msg";
import { installServerEnv } from "../../src/core/env";

const AT = "2026-11-01T09:00:00.000Z", FILE = "SF-26-0398";
const officer = { org: "fts", person: "p-vasiliev" };
let st: State;
beforeAll(() => { installServerEnv(); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });
const f = () => st.shipments.find((s) => s.id === FILE)!;

describe("A4-05 the importer reads customs' ask in Russian", () => {
  it("names the asked document by its Russian name in the importer's lead", () => {
    COMMANDS.askDocuments(st, officer, FILE, [{ type: "REMIT", text: { en: "Send the payment order", ru: "Пришлите платежное поручение" } }]);
    const w = leadWords(st, f(), Date.parse(AT), f().importer);
    const title = renderBi(w.title, { st, s: f() } as never).ru;
    expect(title).toMatch(/запрашивает документ/);
    expect(title).not.toContain("remittance advice");
    expect(title).toContain("«Платежное извещение»");
  });
});
