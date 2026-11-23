import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { closedAt, stage } from "@core/engine";
import { resetEnv } from "@core/env";
import { canAddDocument, isLive, releaseTargets } from "@core/policy";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// A file is finished on Sila once the licensed broker approves its declaration: it is declared and goes to the archive,
// kept as it is. The broker files it in the customs system from the declaration sheet; what follows (customs' check, the duty,
// the release, the port) is in the systems that own it. Nothing more is added to the file; the documents stay to read,
// and its parties can still message about it.

const AT = "2026-10-01T09:00:00.000Z";
const DONE = "SF-26-0361"; // declared and released before Sila stopped at the declaration
const OPEN = "SF-26-0398"; // prepared, waiting for the licensed broker's approval
const imp = { org: "gorizont", person: "p-sokolova" }, broker = { org: "tpartner", person: "p-orlov" };
let st: State;
const file = (id = DONE) => st.shipments.find((s) => s.id === id)!;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("a declared file is closed and archived", () => {
  it("closes when the licensed broker approves the declaration, dated by the approval", () => {
    const s = file(OPEN);
    expect(s.declaration.state).toBe("draft");
    expect(stage(s)).not.toBe("declared");
    expect(isLive(s)).toBe(true);
    COMMANDS.approveDeclaration(st, broker, OPEN);
    expect(stage(file(OPEN))).toBe("declared");
    expect(isLive(file(OPEN))).toBe(false);
    expect(closedAt(file(OPEN))).toBe(file(OPEN).declaration.approvedAt);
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
    COMMANDS.sendMessage(st, imp, broker.org, { en: "The duty on this one", ar: "الرسوم على هذه الشحنة" }, DONE);
    expect(st.messages.at(-1)?.shipment).toBe(DONE);
  });
});
