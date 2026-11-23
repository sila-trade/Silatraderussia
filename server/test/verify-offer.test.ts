import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { verifyAsk } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { UNCHECKED } from "@core/kyb";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// A foreign supplier may verify its company of its own accord: nothing requires it (only an eBL passing through it does),
// but its buyers then see its documents as from a verified company. Sila offers it and never asks.

const AT = "2026-11-01T09:00:00.000Z";
let st: State;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.padEnd(64, "0").slice(0, 64) });

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); setEnv({ fabricate: false }); st = seed(AT);
  st.orgs.ningbo = { ...st.orgs.ningbo, verified: "pending", kyb: { checks: UNCHECKED(), alerts: [] } };
});

describe("a foreign supplier verifying of its own accord", () => {
  it("is offered verification where nothing requires it, asked where a file does, and nothing once verified", () => {
    expect(verifyAsk(st, st.orgs.ningbo)).toBe("offered");
    // a company not verified this way (a Russian importer) is offered nothing
    expect(verifyAsk(st, st.orgs.gorizont)).toBeUndefined();
    st.shipments.push({ ...st.shipments.find((s) => s.exporter === "ningbo")!, id: "SF-26-EBL1", billKind: "ebl", cancelled: undefined });
    expect(verifyAsk(st, st.orgs.ningbo)).toBe("needed");
    st.orgs.ningbo.kyb!.since = AT;
    expect(verifyAsk(st, st.orgs.ningbo)).toBeUndefined();
  });

  it("gives its details without being asked, and Sila's reviewer gets the application", () => {
    const person = Object.values(st.people).find((p) => p.org === "ningbo" && !p.left)!.id;
    COMMANDS.giveKyb(st, { org: "ningbo", person }, { registryNo: "91330200MA2CL", authority: "Ningbo Administration for Market Regulation", signatory: "Chen Wei", iban: "CN12345678901234567890" }, pdf("extract"), pdf("letter"));
    expect(st.orgs.ningbo.kyb?.given?.registryNo).toBe("91330200MA2CL");
    expect(st.verifications.some((v) => v.org === "ningbo" && v.state === "pending_review")).toBe(true);
    // once given, it is under review: the card stays, as needed
    expect(verifyAsk(st, st.orgs.ningbo)).toBe("needed");
  });
});
