import { beforeAll, describe, expect, it } from "vitest";
import { addPaper, registerCompany, registeredAgain, screened } from "@core/actions";
import { resetEnv } from "@core/env";
import { reviewOf, reviewSummary } from "@core/review";
import type { State } from "@core/types";
import { installServerEnv } from "../src/core/env";
import { scenarioState } from "../src/core/fixtures";
import { innOf, ogrnOf } from "./numbers";

// Sila checks a Russian company's registration itself, by fixed rules: the papers against what it registered, the same
// numbers under another company, the screening and the due diligence, each finding with its weight (high: it can't be
// right as given; medium: it needs a look). The reviewer reads the results and decides every application.

const pdf = (n: string) => ({ name: `${n}.pdf`, size: 40_000, sha256: n.padEnd(64, "0").replace(/[^0-9a-f]/g, "a").slice(0, 64) });
let st: State;
const brokerage = { kind: "broker" as const, name: "Kolpino Clearing", cr: "ОГРН 1127847771028", city: "Kolpino", email: "office@kolpino.example", licence: "CB-2026-771", person: { name: "Yuri Alekseev", role: "Authorised signatory", email: "volkov@kolpino.example" } };
const lines = (s: State, org: string) => reviewOf(s, s.verifications.find((v) => v.org === org && !v.person)!, "2026-10-06T08:00:00.000Z");
const states = (s: State, org: string) => Object.fromEntries(lines(s, org).map((c) => [c.key, c.state === "issue" ? c.severity : c.state]));

beforeAll(() => { resetEnv(); installServerEnv(); st = scenarioState("base"); });

describe("Sila's review of a brokerage's registration", () => {
  it("checks its papers against what it registered, as they come in", () => {
    const { org, person } = registerCompany(st, null, brokerage);
    const a = { org, person };
    // (the registration waits for its screening on Russia's lists, RC-10, which puts its own line on the evidence)
    expect(states(st, org)).toMatchObject({ cr: "waiting", sig: "waiting", licence: "pass", unique: "pass", sanctions: "waiting", dd: "waiting" });
    expect(lines(st, org).find((c) => c.key === "sanctions")?.note.en).toBe("Screening runs within minutes");
    // the registration paper with another number, then expired, then right
    addPaper(st, a, "CR", pdf("cr1"), { number: "1127847771017", validUntil: "2027-01-01T00:00:00.000Z" });
    expect(states(st, org).cr).toBe("high");
    expect(lines(st, org).find((c) => c.key === "cr")?.note.en).toBe("The paper says 1127847771017; the company registered ОГРН 1127847771028");
    addPaper(st, a, "CR", pdf("cr2"), { number: "ОГРН-1127847771028", validUntil: "2026-09-30T00:00:00.000Z" });
    expect(states(st, org).cr).toBe("high");
    // the number as the extract prints it, without the register's label the company typed before it (M32)
    addPaper(st, a, "CR", pdf("cr3"), { number: "1127847771028", validUntil: "2027-09-30T00:00:00.000Z" });
    expect(states(st, org).cr).toBe("manual");
    addPaper(st, a, "CR", pdf("cr3"), { number: "огрн1127847771028", validUntil: "2027-09-30T00:00:00.000Z" });
    // right as registered and in date, which is all Sila can see: never a pass, as the ministry can't be asked; the
    // reviewer checks it by hand, told with whom
    expect(states(st, org).cr).toBe("manual");
    expect(lines(st, org).find((c) => c.key === "cr")?.note.en).toMatch(/Sila can't check it with the Federal Tax Service \(USRLE\): confirm the paper with the issuer$/);
  });

  it("one company per ОГРН, ИНН or register entry: a second registration under them is refused, the company's administrators hear who; the reviewer sees a twin made otherwise", () => {
    const first = Object.values(st.orgs).find((o) => o.name.en === "Kolpino Clearing")!;
    const again = { ...brokerage, name: "Kolpino Clearing Again", email: "x@kolpino2.example", person: { ...brokerage.person, name: "Pyotr Again", email: "y@kolpino2.example" } };
    expect(() => registerCompany(st, null, again)).toThrow(/already works on Sila/);
    registeredAgain(st, null, again);
    expect(st.notices.filter((n) => n.org === first.id && /y@kolpino2\.example/.test(n.body.en)).map((n) => n.title.en)).toEqual(["Someone registered your company again"]);
    // (numbers changed after registration: the reviewer sees the twin)
    const { org } = registerCompany(st, null, { ...again, cr: ogrnOf(4199), licence: "CB-2026-999" });
    st.orgs[org].ids = { ...st.orgs[org].ids, cr: first.ids.cr, brokerLicence: first.ids.brokerLicence };
    expect(states(st, org).unique).toBe("high");
    // two importers, each its own ОГРН, the second giving the first's ИНН (RA2): refused; given later, the reviewer sees it
    const importer = (n: number, inn: string) => registerCompany(st, null, { kind: "trading", name: `Neva Import ${n === 1 ? "North" : "South"}`, cr: ogrnOf(4100 + n), customsCode: inn, city: "Moscow", email: `office@neva${n}.example`, person: { name: "Olga Petrova", role: "General director", email: `olga@neva${n}.example` } }).org;
    expect(states(st, importer(1, innOf(4101))).unique).toBe("pass");
    expect(() => importer(2, innOf(4101))).toThrow(/already works on Sila/);
    const second = importer(2, innOf(4102));
    st.orgs[second].ids.customsCode = innOf(4101);
    expect(states(st, second).unique).toBe("high");
    expect(lines(st, second).find((c) => c.key === "unique")?.note.en).toMatch(/^Taxpayer number \(INN\) \d{10} is Neva Import North.s on Sila$/);
  });

  it("checks the ОГРН and ИНН it registered by their check digits", () => {
    const inn = innOf(4103), typo = inn.slice(0, 9) + String((Number(inn[9]) + 1) % 10);
    const { org } = registerCompany(st, null, { kind: "trading", name: "Neva Import East", cr: ogrnOf(4103), customsCode: inn, city: "Moscow", email: "office@neva3.example", person: { ...brokerage.person, email: "p@neva3.example" } });
    expect(states(st, org).ids).toBe("pass");
    // (a number typed wrong after registration: the company's details as they stand)
    st.orgs[org].ids.customsCode = typo;
    expect(states(st, org).ids).toBe("high");
    expect(lines(st, org).find((c) => c.key === "ids")?.note.en).toBe(`The check digit doesn't agree for ИНН ${typo}: mistyped, or no Russian company's`);
  });

  it("passes the screening once it found nothing, and asks for a look at a possible match", () => {
    const org = Object.values(st.orgs).find((o) => o.name.en === "Kolpino Clearing")!.id;
    screened(st, null, org, { name: "Kolpino Clearing", matches: [] });
    expect(states(st, org).sanctions).toBe("pass");
    // the only failure left is the second registration with its numbers
    const v = st.verifications.find((x) => x.org === org && !x.person)!;
    expect(reviewOf(st, v, "2026-10-06T08:00:00.000Z").filter((c) => c.state === "issue").map((c) => c.key)).toEqual(["unique"]);
    expect(reviewSummary(reviewOf(st, v, "2026-10-06T08:00:00.000Z"))).toMatchObject({ high: 1, medium: 0 });
    const twin = Object.values(st.orgs).find((o) => o.name.en === "Kolpino Clearing Again")!.id;
    screened(st, null, twin, { name: "Kolpino Clearing Again", matches: [{ list: "un", ref: "QDe.901", listed: "PODOLSK CLEARING AGAIN", words: [{ ours: "kolpino", listed: "kolpino", how: "same" }, { ours: "clearing", listed: "clearing", how: "same" }, { ours: "again", listed: "again", how: "same" }], unmatched: { ours: [], listed: [] } }] as never });
    expect(states(st, twin).sanctions).toBe("high");
  });

  it("reaches Sila's reviewers once every paper is given, and nothing decides it but the reviewer", () => {
    const { org, person } = registerCompany(st, null, { ...brokerage, name: "Podolsk Clearing", cr: "1127746100151", licence: "CB-2026-880", email: "office@podolsk.example", person: { ...brokerage.person, name: "Alexey Vasiliev", email: "ali@podolsk.example" } });
    const v = () => st.verifications.find((x) => x.org === org && !x.person)!;
    const told = () => st.notices.filter((n) => n.ws === "admin" && /Podolsk Clearing/.test(n.title.en));
    expect(v().ready).toBeUndefined();
    expect(told()).toEqual([]);
    const a = { org, person };
    addPaper(st, a, "CR", pdf("jcr"), { number: "1127746100151", validUntil: "2027-09-30T00:00:00.000Z" });
    addPaper(st, a, "CBL", pdf("jcbl"), { number: "CB-2026-881", validUntil: "2027-09-30T00:00:00.000Z" });
    expect(v().ready).toBeUndefined();
    addPaper(st, a, "SIG", pdf("jsig"), { number: "SIG-1" });
    // complete: Sila's checks run on it now; the reviewers hear once they are in (the server's due diligence)
    expect(v()).toMatchObject({ state: "pending_review", ready: expect.any(String) });
    expect(v().checked).toBeUndefined();
    // a licence paper with another number weighs high; the application stays the reviewer's to decide
    expect(states(st, org).cbl).toBe("high");
    expect(st.orgs[org].verified).toBe("pending");
  });
});
