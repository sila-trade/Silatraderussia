import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { applicationComplete, claimsAccount, givesPapers, leftFile, reviewQueue } from "@core/policy";
import { papersFor } from "@core/catalog";
import { handChecks, highOn } from "@core/review";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// What the compliance check of 16 Oct found, as rules: Sila's reviewer verifies only a complete application, each paper
// checked with its issuer first (who and when, on the record); another company by the same name weighs high; and a file
// whose documents went to other parties is cancelled, never deleted.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, grigorieva = { org: "sila", person: "p-grigorieva" };
let st: State;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const open = () => COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
  codes: ["1006302100"], share: false, broker: "tpartner", payment: "cad", collection: "dp", billKind: "swb" })) as string;
/** a forwarder at home the importer adds, which then claims its account on its link: its application, to decide */
const forwarderApplying = (email: string) => {
  const org = COMMANDS.inviteOrg(st, imp, "Saint Petersburg Freight Services", "RU", email, "forwarder") as string;
  const person = Object.values(st.people).find((p) => p.org === org)!.id;
  COMMANDS.claimAccount(st, { org, person }, org, "Marina Fadeeva");
  return { org, person, v: () => st.verifications.find((x) => x.org === org && !x.person && x.state === "pending_review")! };
};
/** its company's papers: its record in the state register and its signatory's authority */
const givePapers = (org: string, person: string, n: number) => {
  COMMANDS.addPaper(st, { org, person }, "CR", pdf(`cr${n}`), { number: ["1027700418822", "1027700428821"][n - 1], validUntil: "2027-06-30T00:00:00.000Z" });
  COMMANDS.addPaper(st, { org, person }, "SIG", pdf(`sig${n}`), { number: `SIG-2026-0${n}` }, { signatories: ["Marina Fadeeva"] });
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

describe("verifying a company", () => {
  it("only once its application is complete, and each paper is checked with its issuer, with who and when", () => {
    const { org, person, v } = forwarderApplying("tester@example.com");
    // nothing uploaded: a Russian forwarder's registration and its signatories' authority are still to come, and the
    // application isn't the reviewer's yet (it couldn't be verified)
    expect(applicationComplete(st, v())).toBe(false);
    expect(reviewQueue(st).map((x) => x.id)).not.toContain(v().id);
    expect(() => COMMANDS.decideVerification(st, grigorieva, v().id, true, "")).toThrow(expect.objectContaining({ code: "incomplete" }));
    givePapers(org, person, 1);
    expect(applicationComplete(st, v())).toBe(true);
    expect(reviewQueue(st).map((x) => x.id)).toContain(v().id);
    // complete, but its papers aren't checked with their issuers yet
    const papers = handChecks(st, v());
    expect(papers.map((c) => c.key).sort()).toEqual(papersFor(st.orgs[org]).map((t) => t.toLowerCase()).sort());
    expect(papers.every((c) => !c.done)).toBe(true);
    expect(() => COMMANDS.decideVerification(st, grigorieva, v().id, true, "")).toThrow(expect.objectContaining({ code: "not_checked" }));
    // only Sila's staff check them
    expect(() => COMMANDS.checkByHand(st, imp, v().id, handChecks(st, v())[0].key)).toThrow(expect.objectContaining({ code: "not_for_this_workspace" }));
    for (const c of handChecks(st, v())) COMMANDS.checkByHand(st, grigorieva, v().id, c.key);
    expect(handChecks(st, v()).every((c) => c.done?.by === "p-grigorieva" && c.done.at === new Date(AT).toISOString())).toBe(true);
    expect(st.audit.filter((x) => /with its issuer$/.test(x.what.en))).toHaveLength(papers.length);
    const id = v().id;
    COMMANDS.decideVerification(st, grigorieva, id, true, "");
    expect(st.orgs[org].verified).toBe("verified");
    expect(() => COMMANDS.checkByHand(st, grigorieva, id, "cr")).toThrow(expect.objectContaining({ code: "not_sila" }));
  });

  it("a Russian shipping agent's application is the reviewer's once its papers are in, as any company's", () => {
    // (it comes in by the file that names it, never added by Sila's team: the owner, c16)
    const file = open();
    COMMANDS.askForOrder(st, imp, file, { name: "Neva Bridge Shipping Agencies", email: "do@nevabridge-agency.ru", country: "RU" });
    const org = st.shipments.find((x) => x.id === file)!.agent!;
    const person = Object.values(st.people).find((p) => p.org === org)!.id;
    COMMANDS.claimAccount(st, { org, person }, org, "Grigory Morozov");
    const v = st.verifications.find((x) => x.org === org && !x.person && x.state === "pending_review")!;
    expect(papersFor(st.orgs[org]).length).toBeGreaterThan(0);
    expect(applicationComplete(st, v)).toBe(false);
    expect(reviewQueue(st).map((x) => x.id)).not.toContain(v.id);
  });

  it("another company by the same name weighs high: verified only with the reviewer's reason", () => {
    const first = forwarderApplying("tester@example.com");
    const second = forwarderApplying("tester2@example.com");
    expect(first.org).not.toBe(second.org);
    expect(highOn(st, second.v())).toBeGreaterThan(0);
    givePapers(second.org, second.person, 2);
    for (const c of handChecks(st, second.v())) COMMANDS.checkByHand(st, grigorieva, second.v().id, c.key);
    expect(() => COMMANDS.decideVerification(st, grigorieva, second.v().id, true, "")).toThrow(expect.objectContaining({ code: "no_reason" }));
    COMMANDS.decideVerification(st, grigorieva, second.v().id, true, "Two offices of the same forwarder, each registered");
    expect(st.orgs[second.org].verified).toBe("verified");
  });
});

describe("a bank", () => {
  it("doesn't ask for its account from its link: Sila's team opens it once the bank gets in touch, verified", () => {
    const id = open();
    COMMANDS.nameBank(st, imp, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" });
    const bank = st.shipments.find((s) => s.id === id)!.bank!;
    const desk = Object.values(st.people).find((p) => p.org === bank)!.id;
    expect(claimsAccount(st.orgs[bank])).toBe(false);
    expect(() => COMMANDS.claimAccount(st, { org: bank, person: desk }, bank, "Marina Fadeeva")).toThrow(expect.objectContaining({ code: "bank_by_contact" }));
    expect(st.orgs[bank]).toMatchObject({ member: false, verified: "unverified" });
    expect(st.verifications.some((x) => x.org === bank)).toBe(false);
    // only Sila's staff open it, by adding its first person
    expect(() => COMMANDS.addPersonAt(st, imp, bank, { name: "Marina Fadeeva", email: "kozlova@example.com" })).toThrow(expect.objectContaining({ code: "not_for_this_workspace" }));
    COMMANDS.addPersonAt(st, grigorieva, bank, { name: "Marina Fadeeva", email: "kozlova@example.com", title: "Trade finance" });
    expect(st.orgs[bank]).toMatchObject({ member: true, verified: "verified" });
    expect(st.audit.some((x) => x.what.en === "Opened Sila Test Bank's account on Sila")).toBe(true);
    // a bank gives no papers to be verified: Sila's team verified it
    expect(givesPapers(st.orgs[bank])).toBe(false);
  });

  it("Sila adds one that got in touch: a bank the Bank of Russia licenses, by its name on the list", () => {
    expect(() => COMMANDS.addOrg(st, imp, { kind: "bank", name: { en: "Sberbank" }, email: "tf@sberbank.example", country: "RU" })).toThrow(expect.objectContaining({ code: "not_for_this_workspace" }));
    const id = COMMANDS.addOrg(st, grigorieva, { kind: "bank", name: { en: "sberbank" }, email: "tf@sberbank.example", country: "RU" }) as string;
    expect(st.orgs[id]).toMatchObject({ kind: "bank", name: { en: "Sberbank", ru: "ПАО Сбербанк" }, verified: "verified", member: false });
    // the same e-mail is the same bank
    expect(COMMANDS.addOrg(st, grigorieva, { kind: "bank", name: { en: "Sberbank" }, email: "TF@sberbank.example", country: "RU" })).toBe(id);
  });
});

describe("a shipping line or ship agent", () => {
  it("named on a file, never added by Sila's team (c16); Sila opens its account as a bank's, verified; its desk's own mailbox becomes the seat (owner, 3 Nov)", () => {
    expect(() => COMMANDS.addOrg(st, grigorieva, { kind: "carrier", name: { en: "Test Line" }, email: "docs@testline.example", country: "RU" } as never)).toThrow();
    const file = open();
    COMMANDS.askForOrder(st, imp, file, { name: "Test Line", email: "docs@testline.example", country: "RU" });
    const line = st.shipments.find((x) => x.id === file)!.agent!;
    expect(st.orgs[line]).toMatchObject({ member: false });
    const desk = Object.values(st.people).find((p) => p.org === line && p.unnamed)!;
    // the mailbox Sila wrote to is named and invited, not doubled
    const seat = COMMANDS.addPersonAt(st, grigorieva, line, { name: "Grigory Kondratiev", email: "Docs@testline.example", title: "Documentation" }) as string;
    expect(seat).toBe(desk.id);
    expect(st.people[seat]).toMatchObject({ name: { en: "Grigory Kondratiev" }, invited: expect.any(String), admin: true, role: { en: "Documentation" } });
    expect(st.people[seat].unnamed).toBeUndefined();
    expect(Object.values(st.people).filter((p) => p.org === line && !p.left)).toHaveLength(1);
    expect(st.orgs[line]).toMatchObject({ member: true, verified: "verified" });
    expect(st.audit.some((x) => x.what.en === "Opened Test Line's account on Sila")).toBe(true);
    // a second person by the same address is still refused
    expect(() => COMMANDS.addPersonAt(st, grigorieva, line, { name: "H", email: "docs@testline.example" })).toThrow(expect.objectContaining({ code: "already_on_team" }));
  });
});

describe("another seat at a company's own team", () => {
  it("Sila adds one at a trading company or a brokerage with an account, and the company hears of it", () => {
    expect(() => COMMANDS.addPersonAt(st, imp, "tpartner", { name: "Hd", email: "hd@example.com" })).toThrow(expect.objectContaining({ code: "not_for_this_workspace" }));
    for (const org of ["gorizont", "tpartner"]) {
      const id = COMMANDS.addPersonAt(st, grigorieva, org, { name: "Hd", email: "hd@example.com" }) as string;
      expect(st.people[id]).toMatchObject({ org, admin: true, role: { en: "" } });
      expect(st.notices.some((n) => n.org === org && n.title.en === "Sila's team added Hd to your team")).toBe(true);
      // the same address twice on one team is refused
      expect(() => COMMANDS.addPersonAt(st, grigorieva, org, { name: "Hd", email: "HD@example.com" })).toThrow(expect.objectContaining({ code: "already_on_team" }));
    }
    // the company's own admins run its team from then on: Sila doesn't remove or rename people there
    const at = Object.values(st.people).find((p) => p.org === "gorizont" && p.email === "hd@example.com")!.id;
    expect(() => COMMANDS.removePersonAt(st, grigorieva, "gorizont", at)).toThrow(expect.objectContaining({ code: "not_removable" }));
  });
  it("not at a company without an account (one that works from links)", () => {
    const org = COMMANDS.inviteOrg(st, imp, "Saint Petersburg Freight Services", "RU", "tester@example.com", "forwarder") as string;
    expect(() => COMMANDS.addPersonAt(st, grigorieva, org, { name: "Hd", email: "hd@example.com" })).toThrow(expect.objectContaining({ code: "not_sila" }));
  });
});

describe("deleting a file", () => {
  it("while nothing on it went to anyone; once a document did, the file is cancelled instead", () => {
    const quiet = open();
    expect(leftFile(st, st.shipments.find((s) => s.id === quiet)!)).toBe(false);
    COMMANDS.deleteShipment(st, imp, quiet);
    expect(st.shipments.some((s) => s.id === quiet)).toBe(false);
    // a file shared with customs, and one whose documents went to the broker: both stay
    for (const id of ["SF-26-0398", "SF-26-0409"]) {
      const s = st.shipments.find((x) => x.id === id)!;
      expect(leftFile(st, s)).toBe(true);
      expect(() => COMMANDS.deleteShipment(st, { org: s.importer, person: Object.values(st.people).find((p) => p.org === s.importer)!.id }, id))
        .toThrow(expect.objectContaining({ code: "documents_out" }));
    }
  });
});
