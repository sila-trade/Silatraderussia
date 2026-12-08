import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { dtNo, FORM } from "./form";
import { closedAt, isClosed, stage } from "@core/engine";
import { resetEnv } from "@core/env";
import { canAddDocument, isLive, releaseTargets } from "@core/policy";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// A file is finished on Sila once the authorised signatory approves its declaration: it is declared and goes to the archive,
// kept as it is. The broker files it in the customs system from the declaration sheet; what follows (customs' check, the duty,
// the release, the port) is in the systems that own it. Nothing more is added to the file; the documents stay to read,
// and its parties can still message about it.

const AT = "2026-10-01T09:00:00.000Z";
const DONE = "SF-26-0361"; // declared and released before Sila stopped at the declaration
const OPEN = "SF-26-0398"; // prepared, waiting for the authorised signatory's approval
const imp = { org: "gorizont", person: "p-sokolova" }, broker = { org: "tpartner", person: "p-orlov" };
let st: State;
const file = (id = DONE) => st.shipments.find((s) => s.id === id)!;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); file(DONE).declaration.state = "released"; }); // (the seed's only approved: not filed, so still open)

describe("a declared file is closed and archived", () => {
  it("is declared when the authorised signatory approves the declaration, and closes when it is filed (A1-02)", () => {
    const s = file(OPEN);
    expect(s.declaration.state).toBe("draft");
    expect(stage(s)).not.toBe("declared");
    expect(isLive(s)).toBe(true);
    COMMANDS.approveDeclaration(st, broker, OPEN);
    expect(stage(file(OPEN))).toBe("declared");
    expect(closedAt(file(OPEN))).toBe(file(OPEN).declaration.approvedAt);
    // (signed, not filed: still open, the signature may be taken back and a corrected document comes in)
    expect(isClosed(file(OPEN))).toBe(false);
    expect(isLive(file(OPEN))).toBe(true);
    COMMANDS.recordFiled(st, broker, OPEN, dtNo(file(OPEN), "0000417"));
    expect(isClosed(file(OPEN))).toBe(true);
    expect(isLive(file(OPEN))).toBe(false);
    // released, or cancelled: closed
    expect(isClosed({ declaration: { state: "released" } } as never)).toBe(true);
    expect(isClosed({ declaration: { state: "draft" }, cancelled: true } as never)).toBe(true);
  });

  it("a file recorded further along before counts as declared", () => {
    expect(stage(file())).toBe("declared");
    expect(isLive(file())).toBe(false);
    expect(closedAt(file())).toBeDefined();
  });

  it("takes nothing more: no document, no release; a message about it still goes", () => {
    const s = file();
    expect(canAddDocument(s, imp)).toBe(false);
    expect(releaseTargets(st, imp, s)).toEqual([]);
    expect(() => FORM.addDocument(st, imp, DONE, "OTHER", { name: "x.pdf", size: 10 }, { number: "X-1" })).toThrow(/closed and archived/);
    COMMANDS.sendMessage(st, imp, broker.org, { en: "The duty on this one" }, DONE);
    expect(st.messages.at(-1)?.shipment).toBe(DONE);
  });
});
