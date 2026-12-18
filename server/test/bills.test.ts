import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { guaranteeLine, guaranteeStage, originalsAt, originalsLine, originalsTracking, originalsWhere } from "@core/bills";
import { overviewWords } from "@core/file-words";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { planFor } from "@core/plan";

// Where the original bills of lading are, and where the bank's shipping guarantee in their place stands: one reading
// each that every screen, form, notice and check takes (bills.ts). The run of 5 November on Test found the two told
// seven ways, four of them wrong at some point (RUN-PLAN D185–D188): the guarantee form saying the originals were with
// the bank before they were sent, the bank's card speaking of the goods arriving first after they had, the agent told
// nothing was needed with the guarantee to return, rows calling it returned before it was.

const AT = "2026-10-01T09:00:00.000Z", ARRIVED = Date.parse("2026-10-08T09:00:00.000Z");
const FILE = "SF-26-0415";
const imp = { org: "kap", person: "p-kap" };
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;
const en = (org: string) => guaranteeLine(st, file(), org)?.en;

beforeEach(() => { resetEnv(); st = seed(AT); setEnv({ fabricate: false }); setEnv({ now: () => ARRIVED }); });
const words = { L: (x: { en: string }) => x.en, lang: "en" as const, tx: (e: string) => e };
function planOf(org: string) {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === FILE)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
  const me = { ws: o.kind === "bank" ? "bank" : o.kind === "broker" ? "broker" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
  return planFor(s, me, ARRIVED, words as never);
}

describe("where the original bills are", () => {
  it("follows them from the seller to the bank, and the bank's release, as each party reads it", () => {
    // (Severny Kapital Bank, the issuing bank, works outside Sila: where they are is its to know)
    expect(originalsAt(st, file())).toBe("viaBank");
    const set = { id: "BDS-T", shipment: FILE, to: "severny", docs: [], presentedAt: AT, by: "p-somchai" } as never as NonNullable<State["bankSets"]>[number];
    st.bankSets = [set];
    expect(originalsAt(st, file())).toBe("seller");
    expect(originalsLine(st, file(), "kap")?.en).toBe("the original bills of lading haven't been sent to your bank yet");
    expect(originalsLine(st, file(), "severny")?.en).toBe("the original bills of lading haven't been sent to you yet");
    set.originalsSent = { at: AT, by: "p-somchai", courier: "DHL", tracking: "1" } as never;
    expect(originalsAt(st, file())).toBe("toBank");
    expect(originalsLine(st, file(), "deklarant")?.en).toMatch(/^the original bills of lading are on their way to Severny Kapital Bank$/);
    set.received = { at: AT, by: "p-x" } as never;
    expect(originalsAt(st, file())).toBe("bank");
    // (the bank's release, as its own act records it: while the set lies with a bank on Sila the importer's record is refused, В-25)
    expect(() => COMMANDS.recordBankRelease(st, imp, FILE, "QB-REL-1")).toThrow(expect.objectContaining({ code: "not_now" }));
    file().bankRelease = { bank: "severny", ref: "QB-REL-1", on: AT, at: AT, by: "p-x" } as never;
    expect(originalsAt(st, file())).toBe("importer");
    expect(originalsLine(st, file(), "kap")?.en).toBe("you have the original bills of lading");
    // (and the key facts' few words: the broker reads them with the importer, not "at a bank" named after it, RA-133)
    expect(originalsWhere(st, file(), "deklarant")?.ru).toMatch(/^У компании /);
  });

  it("gives the courier and tracking number while they are on their way, and none once they are in (manual run 1, M10, M11)", () => {
    // (on open account the supplier couriers them: on their way once it records sending them, with the importer once it
    // records them received; the key facts' row and the importer's lead read it from here)
    const s = file();
    Object.assign(s, { payment: "open", bank: undefined, billKind: "paper", originals: { how: "courier", issued: 3 } });
    const bl = s.checklist.find((i) => i.type === "BL")!; bl.doc ??= "doc-bl-test";
    expect(originalsAt(st, s)).toBe("toImporter");
    expect(originalsTracking(st, s)).toBeUndefined();
    s.originalsSent = { at: AT, by: "p-x", courier: "DHL", ref: "4729105836" };
    expect(originalsTracking(st, s)).toBe("DHL 4729105836");
    expect(overviewWords(st, s, "kap").originals?.en).toMatch(/ · DHL 4729105836$/);
    expect(originalsWhere(st, s, "deklarant")?.ru).toMatch(/^В пути к компании /);
    s.originals!.receivedAt = AT;
    expect(originalsAt(st, s)).toBe("importer");
    expect(originalsTracking(st, s)).toBeUndefined();
    expect(overviewWords(st, s, "kap").originals?.en).not.toMatch(/4729105836/);
  });

  it("says nothing of originals a bill doesn't have", () => {
    file().billKind = "swb";
    expect(originalsAt(st, file())).toBeUndefined();
    expect(originalsLine(st, file(), "kap")).toBeUndefined();
  });
});

describe("where the bank's shipping guarantee stands", () => {
  it("recorded, the delivery order issued against it, an original handed in: each party reads the one stage", () => {
    file().agent = "gma";
    COMMANDS.recordGuarantee(st, imp, FILE, "QB-SG-77", "2026-10-07T12:00:00.000Z");
    expect(guaranteeStage(file())).toBe("recorded");
    expect(en("kap")).toMatch(/issues the delivery order against Severny Kapital Bank's shipping guarantee QB-SG-77 of 7 Oct 2026, until an original bill of lading is handed in\.$/);
    expect(en("severny")).toMatch(/^Your shipping guarantee QB-SG-77 of 7 Oct 2026 stands in for an original bill of lading/);
    // the delivery order in against it
    const dlv = file().checklist.find((i) => i.type === "DO")!;
    dlv.doc = "doc-do-test"; dlv.state = "checked"; file().guarantee!.delivered = AT;
    expect(guaranteeStage(file())).toBe("delivered");
    expect(en("kap")).toMatch(/issued the delivery order against Severny Kapital Bank's shipping guarantee QB-SG-77/);
    expect(en("severny")).toMatch(/issued the delivery order against your shipping guarantee QB-SG-77 of 7 Oct 2026\. It stands until an original bill of lading is handed in in its place\.$/);
    expect(en("gma")).toMatch(/^You issued the delivery order against Severny Kapital Bank's shipping guarantee QB-SG-77/);
    // (the broker's view doesn't carry the bank: the importer's bank, unnamed)
    const v = viewFor(st, "deklarant"), seen = v.shipments.find((x) => x.id === FILE)!;
    expect(guaranteeLine(v, seen, "deklarant")?.en).not.toMatch(/Severny/);
    // an original handed in once the bank released them
    COMMANDS.recordBankRelease(st, imp, FILE, "QB-REL-1");
    COMMANDS.returnGuarantee(st, imp, FILE);
    expect(guaranteeStage(file())).toBe("handedIn");
    // (as practice runs it: the agent gives the guarantee back to the importer, which returns it to its bank)
    expect(en("severny")).toMatch(/An original bill of lading was handed to .* on .*, which gave your shipping guarantee QB-SG-77 back to .* to return to you\.$/);
    expect(en("gma")).toMatch(/An original bill of lading was handed in to you on .*, and you gave Severny Kapital Bank's shipping guarantee QB-SG-77 back to .*\.$/);
    expect(en("kap")).toMatch(/^You handed an original bill of lading to .* on .*, and it gave shipping guarantee QB-SG-77 back to you\.$/);
    expect(en("deklarant")).toMatch(/and shipping guarantee QB-SG-77 went back to .*\.$/);
    expect(originalsAt(st, file())).toBe("agent");
    // (no stage says what another stage holds)
    for (const org of ["kap", "severny", "gma", "deklarant"]) expect(en(org)).not.toMatch(/stands (in for|until)|issues the delivery order|returns? (the|your) (shipping )?guarantee to the bank|cancelled/);
    // the importer returns it to its bank
    COMMANDS.returnGuaranteeToBank(st, imp, FILE);
    expect(guaranteeStage(file())).toBe("returned");
    expect(en("severny")).toMatch(/^.* returned your shipping guarantee QB-SG-77 to you on .*: an original bill of lading was handed to .* in its place\.$/);
    expect(en("kap")).toMatch(/^You returned shipping guarantee QB-SG-77 to Severny Kapital Bank on /);
    expect(en("gma")).toMatch(/you gave Severny Kapital Bank's shipping guarantee QB-SG-77 back to/);
    expect(() => COMMANDS.returnGuaranteeToBank(st, imp, FILE)).toThrow();
    // and the bank, on Sila, records it cancelled: its liability ends there
    st.orgs.severny.member = true;
    const bank = { org: "severny", person: "p-romanova" };
    expect(() => COMMANDS.cancelGuarantee(st, imp, FILE)).toThrow();
    COMMANDS.cancelGuarantee(st, bank, FILE);
    expect(guaranteeStage(file())).toBe("cancelled");
    expect(en("severny")).toMatch(/^You cancelled your shipping guarantee QB-SG-77 on /);
    expect(en("kap")).toMatch(/^Severny Kapital Bank cancelled shipping guarantee QB-SG-77 on /);
    expect(() => COMMANDS.cancelGuarantee(st, bank, FILE)).toThrow();
  });

  // (the owner, 6 November: the importer hands an original to the carrier's agent and gets the guarantee back; it
  // returns it to its bank; the bank records it cancelled)
  it("each party's next step follows it as practice runs it", () => {
    file().agent = "gma";
    COMMANDS.recordGuarantee(st, imp, FILE, "QB-SG-77", "2026-10-07T09:00:00.000Z");
    const dlv = file().checklist.find((i) => i.type === "DO")!;
    dlv.doc = "doc-do-test"; dlv.state = "checked"; file().guarantee!.delivered = AT;
    COMMANDS.recordBankRelease(st, imp, FILE, "QB-REL-1");
    expect(planOf("kap").primary?.kind).toBe("guaranteeBack");
    expect(planOf("kap").title).toMatch(/^Hand an original bill of lading to /);
    // (the agent named by the title alone, D498)
    expect(planOf("kap").body).toMatch(/hand one in, endorsed by you, and take the guarantee back\.$/);
    expect(planOf("gma").body).toMatch(/give the guarantee back to it/);
    COMMANDS.returnGuarantee(st, { org: "gma", person: "p-gma" }, FILE);
    // (the bank on Sila from here: it records its own cancellation)
    st.orgs.severny.member = true;
    // the agent's part ends with the original in its hands
    expect(planOf("gma")).toMatchObject({ tone: "done" });
    expect(planOf("gma").body).toMatch(/you gave Severny Kapital Bank's shipping guarantee QB-SG-77 back to/);
    // the importer returns it to its bank (the goods often cleared and released by then)
    file().declaration = { ...file().declaration, state: "filed", release: { on: AT, at: AT, by: "p-kap", org: "kap" } };
    const k = planOf("kap");
    expect(k).toMatchObject({ tone: "do", offline: true, title: "Return shipping guarantee QB-SG-77 to Severny Kapital Bank", primary: { kind: "guaranteeToBank" } });
    // the bank waits for it, and may record it cancelled once it is back
    expect(planOf("severny")).toMatchObject({ tone: "wait", primary: { kind: "guaranteeCancel" } });
    COMMANDS.returnGuaranteeToBank(st, imp, FILE);
    expect(planOf("kap").primary?.kind).not.toBe("guaranteeToBank");
    expect(planOf("severny")).toMatchObject({ tone: "do", title: "Record shipping guarantee QB-SG-77 cancelled", primary: { kind: "guaranteeCancel" } });
    COMMANDS.cancelGuarantee(st, { org: "severny", person: "p-romanova" }, FILE);
    expect(planOf("severny").primary?.kind).not.toBe("guaranteeCancel");
    expect(st.notices.some((n) => n.org === "kap" && /cancelled its shipping guarantee · /.test(n.title.en))).toBe(true);
  });

  it("none without a guarantee", () => {
    expect(guaranteeStage(file())).toBeUndefined();
    expect(guaranteeLine(st, file(), "kap")).toBeUndefined();
  });
});
