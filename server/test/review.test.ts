import { beforeAll, describe, expect, it } from "vitest";
import { addPaper, registerCompany, screened } from "@core/actions";
import { resetEnv } from "@core/env";
import { reviewOf, reviewSummary } from "@core/review";
import type { State } from "@core/types";
import { installServerEnv } from "../src/core/env";
import { scenarioState } from "../src/core/fixtures";

// Sila checks a Kuwaiti company's registration itself, by fixed rules: the papers against what it registered, the same
// numbers under another company, the screening and the due diligence, each finding with its weight (high: it can't be
// right as given; medium: it needs a look). The reviewer reads the results and decides every application.

const pdf = (n: string) => ({ name: `${n}.pdf`, size: 40_000, sha256: n.padEnd(64, "0").replace(/[^0-9a-f]/g, "a").slice(0, 64) });
let st: State;
const brokerage = { kind: "broker" as const, name: "Fahaheel Clearing", cr: "CR 771020", city: "Fahaheel", email: "office@fahaheel.example", licence: "CB-2026-771", person: { name: "Yousef Al-Ali", role: "Licensed broker", email: "yousef@fahaheel.example" } };
const lines = (s: State, org: string) => reviewOf(s, s.verifications.find((v) => v.org === org && !v.person)!, "2026-10-06T08:00:00.000Z");
const states = (s: State, org: string) => Object.fromEntries(lines(s, org).map((c) => [c.key, c.state === "issue" ? c.severity : c.state]));

beforeAll(() => { resetEnv(); installServerEnv(); st = scenarioState("base"); });

describe("Sila's review of a brokerage's registration", () => {
  it("checks its papers against what it registered, as they come in", () => {
    const { org, person } = registerCompany(st, null, brokerage);
    const a = { org, person };
    expect(states(st, org)).toMatchObject({ cr: "waiting", sig: "waiting", licence: "pass", unique: "pass", sanctions: "waiting", dd: "waiting" });
    // the registration paper with another number, then expired, then right
    addPaper(st, a, "CR", pdf("cr1"), { number: "CR 771021", validUntil: "2027-01-01T00:00:00.000Z" });
    expect(states(st, org).cr).toBe("high");
    expect(lines(st, org).find((c) => c.key === "cr")?.note.en).toBe("The paper says CR 771021; the company registered CR 771020");
    addPaper(st, a, "CR", pdf("cr2"), { number: "CR-771020", validUntil: "2026-09-30T00:00:00.000Z" });
    expect(states(st, org).cr).toBe("high");
    // the number as the ministry prints it, without the register's label the company typed before it (M32)
    addPaper(st, a, "CR", pdf("cr3"), { number: "771020", validUntil: "2027-09-30T00:00:00.000Z" });
    expect(states(st, org).cr).toBe("manual");
    addPaper(st, a, "CR", pdf("cr3"), { number: "cr771020", validUntil: "2027-09-30T00:00:00.000Z" });
    // right as registered and in date, which is all Sila can see: never a pass, as the ministry can't be asked; the
    // reviewer checks it by hand, told with whom
    expect(states(st, org).cr).toBe("manual");
    expect(lines(st, org).find((c) => c.key === "cr")?.note.en).toMatch(/Sila can't check it with the Ministry of Commerce and Industry: confirm the paper with the issuer$/);
  });

  it("says when another company on Sila holds the same registration or licence", () => {
    const { org } = registerCompany(st, null, { ...brokerage, name: "Fahaheel Clearing Again", email: "x@fahaheel2.example", person: { ...brokerage.person, email: "y@fahaheel2.example" } });
    expect(states(st, org).unique).toBe("high");
  });

  it("passes the screening once it found nothing, and asks for a look at a possible match", () => {
    const org = Object.values(st.orgs).find((o) => o.name.en === "Fahaheel Clearing")!.id;
    screened(st, null, org, { name: "Fahaheel Clearing", matches: [] });
    expect(states(st, org).sanctions).toBe("pass");
    // the only failure left is the second registration with its numbers
    const v = st.verifications.find((x) => x.org === org && !x.person)!;
    expect(reviewOf(st, v, "2026-10-06T08:00:00.000Z").filter((c) => c.state === "issue").map((c) => c.key)).toEqual(["unique"]);
    expect(reviewSummary(reviewOf(st, v, "2026-10-06T08:00:00.000Z"))).toMatchObject({ high: 1, medium: 0 });
    const twin = Object.values(st.orgs).find((o) => o.name.en === "Fahaheel Clearing Again")!.id;
    screened(st, null, twin, { name: "Fahaheel Clearing Again", matches: [{ list: "ofac", ref: "SDN-1", listed: "FAHAHEEL CLEARING AGAIN", words: [{ ours: "fahaheel", listed: "fahaheel", how: "same" }, { ours: "clearing", listed: "clearing", how: "same" }, { ours: "again", listed: "again", how: "same" }], unmatched: { ours: [], listed: [] } }] as never });
    expect(states(st, twin).sanctions).toBe("high");
  });

  it("reaches Sila's reviewers once every paper is given, and nothing decides it but the reviewer", () => {
    const { org, person } = registerCompany(st, null, { ...brokerage, name: "Jahra Clearing", cr: "CR 880011", licence: "CB-2026-880", email: "office@jahra.example", person: { ...brokerage.person, name: "Ali Al-Enezi", email: "ali@jahra.example" } });
    const v = () => st.verifications.find((x) => x.org === org && !x.person)!;
    const told = () => st.notices.filter((n) => n.ws === "admin" && /Jahra Clearing/.test(n.title.en));
    expect(v().ready).toBeUndefined();
    expect(told()).toEqual([]);
    const a = { org, person };
    addPaper(st, a, "CR", pdf("jcr"), { number: "CR 880011", validUntil: "2027-09-30T00:00:00.000Z" });
    addPaper(st, a, "CBL", pdf("jcbl"), { number: "CB-2026-881", validUntil: "2027-09-30T00:00:00.000Z" });
    addPaper(st, a, "SIG", pdf("jsig"), { number: "SIG-1" });
    expect(v().ready).toBeUndefined();
    addPaper(st, a, "KCCI", pdf("jkcci"), { number: "KCCI-1" });
    // complete: Sila's checks run on it now; the reviewers hear once they are in (the server's due diligence)
    expect(v()).toMatchObject({ state: "pending_review", ready: expect.any(String) });
    expect(v().checked).toBeUndefined();
    // a licence paper with another number weighs high; the application stays the reviewer's to decide
    expect(states(st, org).cbl).toBe("high");
    expect(st.orgs[org].verified).toBe("pending");
  });
});
