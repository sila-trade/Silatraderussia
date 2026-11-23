import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, Missing } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import type { Actor } from "@core/policy";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { Refused } from "../../web/src/lib/sila/refuse";
import { wsOfKind } from "../src/http/caller";
import { REGISTRY } from "../src/core/registry";
import { parseArgs } from "../src/core/execute";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { outsiders } from "./outsiders";

// The commands on a file the walks don't give (journeys-outsiders.test.ts tries those they do): each given first by the
// party it is for, which must go through, then by every company with no part in the file, which must be refused and
// change nothing. Then what is set aside in the MVP (docs/build/MVP-PLAN.md §1), which answers no one.

const AT = "2026-10-01T09:00:00.000Z";
const DAY = 86_400_000;
let st: State;
type Run = (st: State, a: Actor, ...args: unknown[]) => unknown;
const run = (name: string) => COMMANDS[name as keyof typeof COMMANDS] as unknown as Run;
const actor = (org: string, base = st): Actor => ({ org, person: Object.values(base.people).find((p) => p.org === org && !p.left)!.id });
const file = (id: string) => st.shipments.find((s) => s.id === id)!;

/** Given by `a` on a copy: refused (or no such thing), the copy unchanged. */
function refused(name: string, a: Actor, args: unknown[], base = st) {
  const copy = structuredClone(base);
  let no = false;
  try { run(name)(copy, a, ...args); } catch (e) { no = e instanceof Refused || e instanceof Missing; if (!no) throw e; }
  expect(no, `${name} by ${a.org} (${base.orgs[a.org].kind}, ${a.person})`).toBe(true);
  expect(copy, `${name} by ${a.org} changed nothing`).toEqual(base);
}

/** Every company with no part in `file` that may send the command at all (core/execute.ts parseArgs). */
function outsidersFor(name: string, file: string, base = st) {
  const spec = REGISTRY[name as keyof typeof REGISTRY]!;
  const them = outsiders(base, file).filter((o) => !spec.ws || spec.ws.includes(wsOfKind(base.orgs[o.org].kind)));
  expect(them.length, `${name}: outsiders to try`).toBeGreaterThan(0);
  return them;
}

/** The command goes through for `by` on a copy; then every outsider to `file` is refused. */
function onlyItsParty(name: string, by: Actor, args: unknown[], file = args[0] as string, base = st) {
  expect(() => run(name)(structuredClone(base), by, ...args), `${name} by its party`).not.toThrow();
  for (const o of outsidersFor(name, file, base)) refused(name, o, args, base);
}

/** Every seeded file with each of its parties (customs by each officer): the first where the command goes through. */
function found(name: string, argsOf: (s: State["shipments"][number]) => unknown[][], base = st): { by: Actor; args: unknown[] } {
  const person = (org: string) => Object.values(base.people).find((p) => p.org === org && !p.left)?.id;
  for (const s of base.shipments) {
    const orgs = [s.importer, s.broker, s.exporter, s.forwarder, s.agent, s.line, s.bank, s.sellerBank, s.awaitingBroker].filter((x): x is string => !!x);
    const actors = [...orgs.map((o) => ({ org: o, person: person(o) ?? "" })),
      ...Object.values(base.people).filter((p) => base.orgs[p.org]?.kind === "customs").map((p) => ({ org: p.org, person: p.id }))];
    for (const args of argsOf(s)) for (const by of actors) {
      try { run(name)(structuredClone(base), by, ...args); return { by, args }; } catch { /* not this one */ }
    }
  }
  throw new Error(`no seeded file where ${name} goes through for its party`);
}
const check = (name: string, argsOf: (s: State["shipments"][number]) => unknown[][], fileAt = 0) => {
  const c = found(name, argsOf);
  onlyItsParty(name, c.by, c.args, c.args[fileAt] as string);
};

const imp = { org: "gorizont", person: "p-sokolova" };
const LAMPS = { mode: "sea" as const, country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF", codes: ["6907211000"], share: true, broker: "tpartner", payment: "open" as const, billKind: "paper" as const };

/** A new file of the importer's, its broker's answer given unless `waiting`. */
function open(d: Record<string, unknown> = {}, waiting = false) {
  const id = COMMANDS.createShipment(st, imp, { ...LAMPS, ...d } as never) as string;
  const s = file(id);
  if (!waiting && s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, actor(s.awaitingBroker), id);
  return id;
}

/** An eBL, issued in Sila: the supplier names the line, the line drafts it, the supplier approves it, the line issues it. */
function issueBill(id: string, kind: "ebl") {
  const s = file(id), it = () => file(id).checklist.find((i) => i.type === "BL" || i.type === "EBL")!;
  if (it().owner === s.exporter) COMMANDS.askLine(st, actor(s.exporter), id, "pearl");
  const by = actor(it().owner);
  COMMANDS.startBl(st, by, id, "form");
  const t = Date.parse(AT);
  COMMANDS.saveBl(st, by, id, { number: "BL-1", booking: "BK-1", vessel: "MSC Aurora", voyage: "V1", pol: "Ningbo", onBoard: new Date(t).toISOString(), eta: new Date(t + 20 * DAY).toISOString(),
    goods: [{ desc: "Lamps", packages: 10, kind: "cartons", grossKg: 110, cbm: 2, hs: "940542" }], containers: [{ no: "TCLU1234568", seal: "S1" }] });
  COMMANDS.sendBlForCheck(st, by, id);
  COMMANDS.answerBl(st, actor(s.exporter), id, true);
  COMMANDS.issueBl(st, by, id, kind, true);
  return file(id).bl!.doc!;
}

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ now: () => Date.parse(AT) }); st = seed(AT); });

describe("a command on a file, from a company with no part in it", () => {
  it("taking a further invoice off", () => {
    COMMANDS.addInvoice(st, imp, "SF-26-0412");
    const part = Math.max(...file("SF-26-0412").checklist.map((i) => i.part ?? 1));
    onlyItsParty("dropInvoice", imp, ["SF-26-0412", part]);
  });

  it("asking for a document the rules leave optional", () => {
    onlyItsParty("askOptional", imp, [open({ incoterm: "FOB" }), "T-INSBUYER"]);
  });

  it("recording the bank's release of the documents, outside Sila", () => {
    check("recordBankRelease", (s) => [[s.id, "BNK-REL-26-001", AT]]);
  });

  it("the eBL's holder asking for an amendment, passing it on, or asking for paper", () => {
    const ebl = open({ billKind: "ebl" });
    const doc = issueBill(ebl, "ebl");
    const holder = actor(st.docs[doc].ebl!.holder);
    onlyItsParty("askAmendment", holder, [ebl, "Show the credit number"]);
    onlyItsParty("endorseEbl", holder, [ebl, doc, true]);
    onlyItsParty("eblToPaper", holder, [ebl, doc]);
  });

  it("customs opening and reviewing a file: only once it is sent, by any officer", () => {
    const officer = { org: "fts", person: "p-vasiliev" };
    for (const name of ["viewPack", "markReviewed"]) {
      expect(() => run(name)(structuredClone(st), officer, "SF-26-0398")).not.toThrow();
      // (every officer sees a file sent to customs, at whichever post it arrives: one not sent yet is no officer's)
      expect(file("SF-26-0409").customs.shared).toBe(false);
      for (const o of outsidersFor(name, "SF-26-0409")) refused(name, o, ["SF-26-0409"]);
      for (const p of Object.values(st.people).filter((x) => x.org === "fts")) refused(name, { org: "fts", person: p.id }, ["SF-26-0409"]);
    }
  });

  it("the supplier answering the importer's order", () => {
    check("answerOrder", (s) => [[s.id, true], [s.id, false, "No vessel call"]]);
  });

  it("the broker declining a shipment it is asked to take", () => {
    const id = open({}, true);
    expect(file(id).awaitingBroker).toBe("tpartner");
    onlyItsParty("declineShipment", actor("tpartner"), [id, "No capacity this month"]);
  });

  it("the bank the goods are consigned to releasing them", () => {
    // the air waybill names the bank as consignee: the goods are its to release (URC 522 Art. 10)
    const awb = file("SF-26-0409").checklist.find((i) => i.type === "AWB")!;
    FORM.submitDocument(st, actor("severput"), "SF-26-0409", awb.key, { name: "awb.pdf", size: 1000, sha256: "a".repeat(64) }, "link", undefined, { number: "176-12345675", consignee: "severny" });
    expect(file("SF-26-0409").bankHold?.bank).toBe("severny");
    onlyItsParty("releaseGoods", actor("severny"), ["SF-26-0409", "REL-26-001"]);
    // nor the file's own parties: the goods are the bank's until it releases them
    for (const org of ["yugstroy", "tpartner", "hansa", "severput"]) refused("releaseGoods", actor(org), ["SF-26-0409", "REL-26-001"]);
  });

  it("confirming what Sila read on a document: its sender only", () => {
    const r = st.reviews.find((x) => x.state === "open")!;
    const sender = actor(st.docs[r.doc].submittedBy!);
    onlyItsParty("resolveReview", sender, [r.id], r.shipment);
    // nor anyone else on the file
    const s = file(r.shipment);
    for (const org of [s.importer, s.broker, s.exporter, s.forwarder, s.agent, s.line].filter((x): x is string => !!x && x !== sender.org)) refused("resolveReview", actor(org), [r.id]);
  });

  it("writing to a party about the file", () => {
    check("sendMessage", (s) => [s.importer, s.broker, s.exporter].filter(Boolean).map((to) => [to, { en: "Please confirm", ar: "يرجى التأكيد" }, s.id]), 2);
  });
});

describe("what is set aside in the MVP answers no one (docs/build/MVP-PLAN.md §1)", () => {
  const files = () => st.shipments.map((s) => s.id);
  const everyone = () => Object.values(st.people).filter((p) => !p.left && st.orgs[p.org]).map((p) => ({ org: p.org, person: p.id }));

  it("an agency's desk: nobody opens, checks, plans, records, asks or sets anything on one", () => {
    const desks = everyone().filter((a) => st.orgs[a.org].kind === "agency");
    expect(desks.length).toBeGreaterThan(0);
    for (const a of desks) {
      refused("setBackstop", a, [5]);
      for (const id of files()) {
        for (const [name, args] of [["viewAgencyFile", [id]], ["markAgencyChecked", [id]], ["planAgency", [id, "inspection", { on: AT, place: { en: "Saint Petersburg", ar: "سانت بطرسبرغ" } }]],
          ["recordOutcome", [id, "released", "REL-1"]], ["askQuestion", [id, { en: "Which lab?", ar: "أي مختبر؟" }]], ["askDocuments", [id, [{ type: "COO", text: { en: "Unsigned", ar: "غير موقّعة" } }]]]] as const)
          refused(name, a, [...args]);
      }
    }
  });

  it("the steps after the filing: nobody records them, on any file", () => {
    for (const a of everyone()) for (const id of files()) {
      refused("recordStep", a, [id, "free", { ref: "REF-1", on: AT }]);
      refused("recordAfterFiling", a, [id, "release", { ref: "REL-1", on: AT }]);
    }
  });

  it("Sila's staff put no agency on Sila", () => {
    refused("addOrg", { org: "sila", person: "p-grigorieva" }, [{ kind: "agency", body: "rsn", email: "desk@rsn.example" }]);
  });
});

describe("a company's own records, from another company", () => {
  const others = (kind: string, but: string[]) => Object.values(st.orgs).filter((o) => o.kind === kind && !but.includes(o.id) && !o.removed && Object.values(st.people).some((p) => p.org === o.id && !p.left)).map((o) => actor(o.id));

  it("an appointment: its importer sets its consent; its importer or broker ends it; no one else", () => {
    const m = st.mandates.find((x) => x.state === "active")!;
    expect(() => COMMANDS.setMandateSharing(structuredClone(st), actor(m.importer), m.id, false)).not.toThrow();
    for (const a of [...others("trading", [m.importer]), actor(m.broker)]) refused("setMandateSharing", a, [m.id, false]);
    for (const by of [m.importer, m.broker]) expect(() => COMMANDS.endMandate(structuredClone(st), actor(by), m.id)).not.toThrow();
    for (const a of [...others("trading", [m.importer]), ...others("broker", [m.broker])]) refused("endMandate", a, [m.id]);
  });

  it("an appointment asked of a brokerage: only that brokerage answers it", () => {
    const pair = Object.values(st.orgs).filter((o) => o.kind === "trading" && o.member).flatMap((i) => others("broker", []).map((b) => [i.id, b.org]))
      .find(([i, b]) => !st.mandates.some((m) => m.importer === i && m.broker === b && m.state !== "ended"))!;
    const [importer, broker] = pair;
    expect(COMMANDS.appointBroker(st, actor(importer), broker, true)).toBe("requested");
    for (const name of ["acceptAppointment", "declineAppointment"]) {
      expect(() => run(name)(structuredClone(st), actor(broker), importer)).not.toThrow();
      for (const a of others("broker", [broker])) refused(name, a, [importer]);
    }
  });

  it("a team: only its own admin changes or removes its people", () => {
    const admin = Object.values(st.people).find((p) => p.admin && !p.left && st.orgs[p.org]?.kind === "trading" && Object.values(st.people).some((q) => q.org === p.org && q.id !== p.id && !q.left))!;
    const colleague = Object.values(st.people).find((q) => q.org === admin.org && q.id !== admin.id && !q.left)!;
    expect(() => COMMANDS.setAccess(structuredClone(st), { org: admin.org, person: admin.id }, colleague.id, { admin: true })).not.toThrow();
    expect(() => COMMANDS.removeMember(structuredClone(st), { org: admin.org, person: admin.id }, colleague.id)).not.toThrow();
    // another company's admin, giving the person's id
    for (const p of Object.values(st.people).filter((x) => x.admin && !x.left && x.org !== admin.org && st.orgs[x.org]?.kind !== "operator")) {
      refused("setAccess", { org: p.org, person: p.id }, [colleague.id, { admin: true }]);
      refused("removeMember", { org: p.org, person: p.id }, [colleague.id]);
    }
    // a colleague who isn't the admin
    refused("setAccess", { org: colleague.org, person: colleague.id }, [admin.id, { admin: false }]);
    refused("removeMember", { org: colleague.org, person: colleague.id }, [admin.id]);
  });
});

describe("the outer wall: who may send a command at all (core/execute.ts parseArgs)", () => {
  const WS = ["trade", "broker", "customs", "agency", "admin"] as const;
  const seat = (ws: (typeof WS)[number]) => ({ kind: "seat" as const, userId: "u", sessionId: "s", ws, actor: { org: "x", person: "p" } });
  const link = { kind: "link" as const, requestId: "r", shipment: "SF-26-0412", actor: { org: "ningbo", person: "p-chen" } };

  it("a command for other workspaces, from a link, or of the server's own, is refused before it runs", () => {
    let tried = 0;
    for (const [name, spec] of Object.entries(REGISTRY)) {
      for (const ws of WS) {
        if (!spec.system && (!spec.ws || spec.ws.includes(ws))) continue;
        tried++;
        expect(() => parseArgs(name as never, [], seat(ws)), `${name} from ${ws}`).toThrow(spec.system ? /unknown_command/ : /not_for_this_workspace/);
      }
      if (spec.link) continue;
      tried++;
      expect(() => parseArgs(name as never, [], link), `${name} from a link`).toThrow(spec.system ? /unknown_command/ : /not_from_a_link/);
    }
    expect(tried).toBeGreaterThan(300);
  });
});
