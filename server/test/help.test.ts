import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, GENERAL, messagesBetween } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { Refused } from "@core/refuse";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Help inside the product (help.tsx): a company or a brokerage asks Sila's team, about no file, and Sila's team answers
// in the same conversation, which both read in Messages; the answer reaches the company by e-mail too. Messages
// otherwise still go only between companies that work together. Off until the owner decides to deploy it (env.ts).

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
const as = (org: string, person: string) => ({ org, person });
const refusal = (f: () => unknown) => { try { f(); } catch (e) { if (e instanceof Refused) return e.code; throw e; } return null; };
const text = (en: string) => ({ en, ar: en });

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ help: true }); st = seed(AT); });

describe("asking Sila's team", () => {
  it("is off until the owner decides to deploy it", () => {
    setEnv({ help: false });
    expect(refusal(() => COMMANDS.sendMessage(st, as("gulf", "p-yousef"), "sila", text("A question")))).toBe("not_related");
  });

  it("goes from a company or a brokerage to Sila, and Sila's answer comes back in the same conversation, by e-mail too", () => {
    COMMANDS.sendMessage(st, as("gulf", "p-yousef"), "sila", text("How do I add a second invoice?"));
    COMMANDS.sendMessage(st, as("mirqab", "p-khalid"), "sila", text("Where is the declaration sheet?"));
    expect(st.mails.some((m) => m.to === "sila" && m.href === "/admin/help/?file=general&with=gulf")).toBe(true);
    COMMANDS.sendMessage(st, as("sila", "p-mariam"), "gulf", text("From the file's Documents, Add an invoice."));
    expect(messagesBetween(st, "gulf", "sila", GENERAL).map((m) => m.from)).toEqual(["gulf", "sila"]);
    expect(st.mails.some((m) => m.to === "gulf" && m.href === "/trade/messages/?file=general&with=sila")).toBe(true);
  });

  it("is about no file, and only between Sila and a company or a brokerage", () => {
    const file = st.shipments.find((s) => s.importer === "gulf" && !s.cancelled)!.id;
    expect(refusal(() => COMMANDS.sendMessage(st, as("gulf", "p-yousef"), "sila", text("About this file"), file))).toBe("not_related");
    expect(refusal(() => COMMANDS.sendMessage(st, as("kgac", "p-noura"), "sila", text("A question")))).toBe("not_related");
    expect(refusal(() => COMMANDS.sendMessage(st, as("sila", "p-mariam"), "kgac", text("An answer")))).toBe("not_related");
    // companies that don't work together still can't write to each other
    expect(refusal(() => COMMANDS.sendMessage(st, as("wafra", "p-bader"), "levante", text("Hello")))).toBe("not_related");
  });
});
