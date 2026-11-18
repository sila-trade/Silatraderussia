import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv } from "@core/env";
import { Refused } from "@core/refuse";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Any account can be deleted (the privacy policy: personal data deleted once the account closes). A person deletes
// their own, Sila's staff delete one at the person's request, and a company's admin closes the company's. A seat that
// ends keeps the person's name on the history and loses the address. A company is never left without an admin while
// others work there, nor without anyone; and it closes only once no file it is on is still in progress.

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
const as = (org: string, person: string) => ({ org, person });
const refusal = (f: () => unknown) => { try { f(); } catch (e) { if (e instanceof Refused) return e.code; throw e; } return null; };

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("deleting one's own account", () => {
  it("ends the seat: the name stays on the history, the address goes", () => {
    COMMANDS.closeAccount(st, as("gulf", "p-yousef"));
    const p = st.people["p-yousef"];
    expect(p.left).toBeTruthy();
    expect(p.email).toBe("");
    expect(p.name.en).not.toBe("");
    expect(st.audit.some((x) => x.what.en === "Deleted their account")).toBe(true);
  });

  it("leaves no company without an admin while others work there, nor without anyone", () => {
    expect(refusal(() => COMMANDS.closeAccount(st, as("gulf", "p-fatima")))).toBe("admin_first");
    expect(refusal(() => COMMANDS.closeAccount(st, as("dhow", "p-saud")))).toBe("close_company_first");
    expect(refusal(() => COMMANDS.closeAccount(st, as("pearl", "p-pearl")))).toBe("close_company_first");
    // once a colleague is an admin too, the admin may go
    COMMANDS.setAccess(st, as("gulf", "p-fatima"), "p-yousef", { admin: true });
    COMMANDS.closeAccount(st, as("gulf", "p-fatima"));
    expect(st.people["p-fatima"].left).toBeTruthy();
  });

  it("takes a customs officer off the post like any colleague", () => {
    COMMANDS.closeAccount(st, as("kgac", "p-noura"));
    expect(st.people["p-noura"]).toMatchObject({ email: "" });
  });
});

describe("Sila deleting someone's account at their request", () => {
  it("ends the seat on the same terms, with the reason on Sila's log", () => {
    COMMANDS.deleteAccountOf(st, as("sila", "p-mariam"), "p-yousef", "Asked by e-mail");
    expect(st.people["p-yousef"]).toMatchObject({ email: "" });
    expect(st.audit.some((x) => /^Deleted Yousef.* account at .*: Asked by e-mail$/.test(x.what.en))).toBe(true);
    expect(refusal(() => COMMANDS.deleteAccountOf(st, as("sila", "p-mariam"), "p-fatima", "Asked by e-mail"))).toBe("close_company_first");
  });

  it("is Sila's alone, and takes a reason", () => {
    expect(refusal(() => COMMANDS.deleteAccountOf(st, as("gulf", "p-fatima"), "p-yousef", "Asked"))).toBe("not_sila");
    expect(refusal(() => COMMANDS.deleteAccountOf(st, as("sila", "p-mariam"), "p-yousef", " "))).toBe("no_reason");
    expect(refusal(() => COMMANDS.deleteAccountOf(st, as("sila", "p-mariam"), "p-khalid", "Asked"))).toBe("admin_first");
  });
});

describe("a company's admin closing its account", () => {
  it("takes everyone's access and the company off Sila, its appointments ended", () => {
    COMMANDS.closeCompany(st, as("pearl", "p-pearl"));
    expect(st.orgs.pearl.removed?.reason).toBe("Closed by the company");
    expect(st.people["p-pearl"]).toMatchObject({ email: "" });
    expect(st.people["p-pearl"].left).toBeTruthy();
  });

  it("waits until no file it is on is in progress, and says which", () => {
    const code = refusal(() => COMMANDS.closeCompany(st, as("gulf", "p-fatima")));
    expect(code).toBe("files_in_progress");
    expect(() => COMMANDS.closeCompany(st, as("gulf", "p-fatima"))).toThrow(/Finish or cancel these files first: SF-/);
  });

  it("is its admin's, and a company's: not customs, an agency or Sila", () => {
    expect(refusal(() => COMMANDS.closeCompany(st, as("gulf", "p-yousef")))).toBe("not_admin");
    expect(refusal(() => COMMANDS.closeCompany(st, as("kgac", "p-fahad")))).toBe("not_closable");
    expect(refusal(() => COMMANDS.closeCompany(st, as("sila", "p-mariam")))).toBe("not_closable");
  });
});

describe("every seat that ends", () => {
  it("loses its address, whoever ends it, and the address may be invited again", () => {
    const email = st.people["p-yousef"].email;
    COMMANDS.removeMember(st, as("gulf", "p-fatima"), "p-yousef");
    expect(st.people["p-yousef"]).toMatchObject({ email: "" });
    COMMANDS.addMember(st, as("gulf", "p-fatima"), { name: "Yousef Al-Rashid", email });
    expect(Object.values(st.people).filter((p) => p.org === "gulf" && !p.left && p.email === email)).toHaveLength(1);
    COMMANDS.removePersonAt(st, as("sila", "p-mariam"), "kgac", "p-enezi");
    expect(st.people["p-enezi"]).toMatchObject({ email: "" });
    COMMANDS.removeOrg(st, as("sila", "p-mariam"), "mirqab", "Registered by mistake");
    expect(["p-khalid", "p-mona", "p-ravi"].map((id) => st.people[id].email)).toEqual(["", "", ""]);
  });
});
