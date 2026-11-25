import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { isDeclared } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Finding 67 (fix Y): a brokerage's last authorised signatory stays while files it took on wait for a declaration it
// approves (the authorised signatory files the declaration: ТК ЕАЭС ст. 401, 405). Leaving and being removed are
// refused with the files named, until another authorised signatory is added; with nothing waiting, each goes through as
// before. A licence taken off is recorded as before: one that lapsed or customs withdrew is a fact, not a choice.

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
const orlov = { org: "tpartner", person: "p-orlov" }, kozlova = { org: "tpartner", person: "p-kozlova" };
const code = (f: () => unknown) => { try { f(); return "none"; } catch (e) { return (e as { code?: string; message?: string }).code ?? String(e); } };
const reason = (f: () => unknown) => { try { f(); return ""; } catch (e) { return (e as Error).message; } };
const waiting = () => st.shipments.filter((s) => s.broker === "tpartner" && !s.cancelled && !isDeclared(s));

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT);
  // (Marina can manage the team, so she can remove Alexey or take his licence off)
  COMMANDS.setAccess(st, orlov, "p-kozlova", { admin: true });
});

describe("the last authorised signatory, with files waiting for its approval", () => {
  it("the seed has files waiting on Tamozhenny Partner's one authorised signatory", () => {
    expect(waiting().length).toBeGreaterThan(0);
  });
  it("can't delete their own account: the files are named", () => {
    expect(code(() => COMMANDS.closeAccount(st, orlov))).toBe("licensed_first");
    expect(reason(() => COMMANDS.closeAccount(st, orlov))).toMatch(new RegExp(`^You are the only authorised signatory at Tamozhenny Partner, and ${waiting()[0].id}`));
  });
  it("can't be removed by an admin", () => {
    expect(code(() => COMMANDS.removeMember(st, kozlova, "p-orlov"))).toBe("licensed_first");
    expect(st.people["p-orlov"].left).toBeFalsy();
  });
  it("a licence taken off is recorded as before (a licence that lapsed or customs withdrew is a fact): its files wait for an authorised signatory", () => {
    expect(code(() => COMMANDS.setAccess(st, kozlova, "p-orlov", { licence: null }))).toBe("none");
    expect(st.people["p-orlov"].licence).toBeUndefined();
  });
  it("with another authorised signatory added, each goes through", () => {
    COMMANDS.setAccess(st, orlov, "p-kozlova", { licence: "0384/00-02" });
    // (a licence counts once Sila has checked it with customs: until then Alexey is still the only one)
    expect(code(() => COMMANDS.removeMember(st, kozlova, "p-orlov"))).toBe("licensed_first");
    const v = st.verifications.find((x) => x.person === "p-kozlova" && x.state === "pending_review")!;
    COMMANDS.decideVerification(st, { org: "sila", person: "p-grigorieva" }, v.id, true, "Checked with customs");
    expect(code(() => COMMANDS.removeMember(st, kozlova, "p-orlov"))).toBe("none");
  });
  it("with nothing waiting (each file declared or cancelled), each goes through", () => {
    for (const s of waiting()) s.cancelled = { at: AT, by: "p-sokolova", reason: "test" } as never;
    expect(code(() => COMMANDS.removeMember(st, kozlova, "p-orlov"))).toBe("none");
  });
  it("a broker who isn't licensed leaves as before", () => {
    COMMANDS.setAccess(st, orlov, "p-kozlova", { admin: false });
    expect(code(() => COMMANDS.removeMember(st, orlov, "p-kozlova"))).toBe("none");
  });
});
