import fs from "node:fs";
import path from "node:path";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { filingPackageWords } from "@core/broker-words";
import { checklistRowWords } from "@core/checklist-words";
import { entryMissing, entryProblem, voyagePlaces } from "@core/entry-rules";
import { dutyCard } from "@core/goods-card";
import { goodsWaitingWords } from "@core/goods-words";
import { resetEnv, setEnv } from "@core/env";
import { askedItemLine, declineAskedWords, declinedWords, emailCorrectedWords, handOverAskWords, leftWords } from "@core/link-words";
import { asksCorrected, byArrival, dueOf, fileCodeAt, handOf, isDueSoon, isOverdue, proformaCheck, reasonNow, weightMismatch } from "@core/engine";
import { askedBriefWords, askedDeskLine, askedLine, brokerDeclineLine, brokerDeclineTitle, countLabel, oweLabel, unreadLabel } from "@core/requests-words";
import { shipmentsAskedOf } from "@core/requests-card";
import { dueAcross } from "@core/desk-card";
import { stepsOf } from "@core/process";
import { canAskDocument, partDone } from "@core/policy";
import { deskPage } from "@core/desk-page";
import { declarationCard } from "@core/declaration-card";
import { ownWarnings, packingAskedWords, versionChanges, wrongTitleWords } from "@core/doc-words";
import { askedDueWords } from "@core/link-words";
import { askedRowCard } from "@core/file-page";
import { askVsInvoice, chargesOnImporter, heldForProforma, heldOn, instructionChoices, nextActs, presetAct, setGoods } from "@core/bank";
import { askVsInvoiceWords, answerLine } from "@core/bank-words";
import { customsValue } from "@core/value";
import { declarationCardWords, supplierClearsWords } from "@core/file-words";
import { govChecks, packagesIn } from "@core/filing";
import { billCarrier } from "@core/carrier";
import { decisionWords, recordActWords } from "@core/bank-words";
import { linesFor } from "@core/parties";
import { planFor } from "@core/plan";
import { seed } from "@core/seed";
import type { ChecklistItem, Line, Org, State } from "@core/types";
import { viewFor } from "@core/view";
import { checklistCard } from "@core/checklist-card";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { placeOn } from "@core/places";
import { withProducts } from "./products";

// Fixes from the by-hand runs of 5 November whose rule is in the core, each held here (docs/build/RUN-PLAN.md, D206,
// D207, D217, D232 to D236): what a party that declined reads, who another company sends documents for, what a weight
// certificate asks, the lines a supplier may name, a colleague who left, and a brokerage with nobody licensed.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, supplier = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const actor = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
/** a company's reader at its seat, as its desk reads the file (desk-page.ts) */
const meOf = (org: string) => { const v = viewFor(st, org), p = Object.values(v.people).find((x) => x.org === org && !x.left)!;
  return { ws: v.orgs[org].kind === "broker" ? "broker" : "trade", org: v.orgs[org], person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof deskPage>[0]; };
const b = (en: string) => ({ en });
/** The supplier's proforma for the lamps, as its form takes it: each line's quantity, price and value (form.ts). */
const PI_LAMPS = (qty = 10, price = 10) => ({ number: "PI-1", currency: "USD", total: qty * price,
  lines: [{ desc: b("LED lamps"), hs: "", qty, unit: "pcs", unitPrice: price, value: qty * price, netKg: 0, grossKg: 0, packages: 0, origin: "" }] });
const words = { L: (x: { en: string }) => x.en, lang: "en" as const, tx: (en: string) => en };
const open = (more: Record<string, unknown> = {}) => {
  const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
    codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "swb", ...more })) as string;
  const s = file(id);
  if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, actor(s.awaitingBroker), id);
  COMMANDS.appointBroker(st, imp, file(id).broker!, true, id);
  return id;
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

describe("what a forwarder, line or agent reads once it declined (D206, D233, D234)", () => {
  it("the forwarder: it declined the booking, and the importer names another", () => {
    const id = open({ incoterm: "FOB Ningbo", forwarder: "severput", codes: ["1006302100"] });
    const w = declinedWords(st, file(id), "forwarder");
    expect(w.title.en).toBe("You declined the booking");
    expect(w.sub.en).toMatch(new RegExp(`names another forwarder\\. Nothing more is needed from you on ${id}\\.$`));
    // the words its page shows once it declines are the same
    expect(declineAskedWords(st, file(id), "severput")?.done).toEqual(w);
  });
  it("the line: it declined the file's bill by its name, and the supplier names the line that carries the goods", () => {
    const id = open();
    COMMANDS.askLine(st, supplier, id, "pearl");
    const w = declinedWords(st, file(id), "line");
    expect(w.title.en).toBe("You declined the sea waybill");
    expect(w.sub.en).toMatch(/^Ningbo.* has your reason and names the line that carries the goods\./);
  });
  it("the agent: it declined the delivery order, and the importer asks the agent that acts for the carrier", () => {
    const id = open();
    const w = declinedWords(st, file(id), "agent");
    expect(w.title.en).toBe("You declined the delivery order");
    expect(w.sub.en).toMatch(/^Gorizont.* has your reason and asks the agent that acts for the carrier\./);
  });
});

describe("who sends another company's documents (D207)", () => {
  it("the supplier is asked about its forwarder; a forwarder or carrier about its agent", () => {
    const id = open({ incoterm: "FOB Ningbo", forwarder: "severput", codes: ["1006302100"] });
    expect(handOverAskWords(file(id), "ningbo").en).toMatch(/such as your forwarder\?$/);
    expect(handOverAskWords(file(id), "severput").en).toMatch(/such as your agent\?$/);
    expect(handOverAskWords({ ...file(id), suppliers: ["riyadh"] }, "riyadh").en, "a further supplier too (D250)").toMatch(/such as your forwarder\?$/);
  });
});

describe("a weight certificate weighs goods in bulk (D217)", () => {
  const line = (l: Partial<Line>) => ({ desc: b("Portland cement in bulk"), hs: "", qty: 0, unit: "t", unitPrice: 0, value: 0, netKg: 0, grossKg: 0, packages: 0, origin: "OM", ...l }) as Line;
  const linesMissing = (type: "WEIGHT" | "PL", l: Partial<Line>) => entryMissing(type, { number: "W-1", lines: [line(l)] }).filter((k) => k.startsWith("lines.0."));
  it("asks each line's weight, net or gross, and no packages", () => {
    expect(linesMissing("WEIGHT", { netKg: 5_000_000 })).toEqual([]);
    expect(linesMissing("WEIGHT", { grossKg: 5_010_000 })).toEqual([]);
    expect(linesMissing("WEIGHT", {})).toEqual(["lines.0.netKg"]);
    expect(entryProblem("WEIGHT", { number: "W-1", lines: [line({ netKg: 5_000_000 })] }, (en) => en) ?? "").not.toMatch(/packages/);
  });
  it("a packing list still asks each line's packages and gross weight", () => {
    expect(linesMissing("PL", { netKg: 900 })).toEqual(expect.arrayContaining(["lines.0.packages", "lines.0.grossKg"]));
    // (unless it states them only in total, as many do: its totals stand, the broker splits them for the declaration; RD-09)
    const totals = { number: "P-1", packages: 96, grossKg: 6439, netKg: 5795.1, lines: [line({ qty: 10 }), line({ qty: 20 })] };
    expect(entryMissing("PL", totals).filter((k) => k.startsWith("lines."))).toEqual([]);
    expect(entryProblem("PL", totals, (en) => en)).toBeNull();
    expect(entryProblem("PL", { ...totals, grossKg: undefined }, (en) => en)).toMatch(/packages and gross weight/);
  });
});

describe("the lines a supplier may name for its transport document (D232)", () => {
  it("carriers abroad that carry the file's way; a line named for one mode is offered on that mode only", () => {
    const org = (id: string, extra: Partial<Org>) => ({ ...Object.values(st.orgs).find((o) => o.kind === "carrier")!, id, name: b(id), short: b(id), ...extra }) as Org;
    st.orgs["sea-only"] = org("sea-only", { country: "DE", modes: ["sea"] });
    st.orgs["any-mode"] = org("any-mode", { country: "DE", modes: undefined });
    st.orgs["at-home"] = org("at-home", { country: "RU", modes: undefined });
    const air = linesFor(st, { mode: "air" }).map((o) => o.id), sea = linesFor(st, { mode: "sea" }).map((o) => o.id);
    expect(air).not.toContain("sea-only");
    expect(sea).toContain("sea-only");
    expect(air).toContain("any-mode");
    expect([...air, ...sea]).not.toContain("at-home");
  });
});

describe("a colleague who left (D235)", () => {
  it("what was written stays, and one writes to someone else at the company", () => {
    expect(leftWords(b("Alexey Vasiliev"), b("Port of Vladivostok Clearance")).note.en)
      .toBe("Alexey Vasiliev no longer works at Port of Vladivostok Clearance. What you wrote to each other stays here; to write, choose someone at Port of Vladivostok Clearance above.");
  });
});

describe("a brokerage with nobody licensed (D236)", () => {
  // SF-26-0398: the declaration drafted, for the broker to approve (its documents as the seed fabricates them, all checked)
  beforeEach(() => { resetEnv(); setEnv({ sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });
  const plan = () => {
    const v = viewFor(st, "tpartner"), s = v.shipments.find((x) => x.id === "SF-26-0398")!;
    const p = Object.values(v.people).find((x) => x.org === "tpartner" && !x.left)!;
    const me = { ws: "broker", org: v.orgs.tpartner, person: p, actor: { org: "tpartner", person: p.id }, admin: true, licensed: false, st: v } as unknown as Parameters<typeof planFor>[1];
    return planFor(s, me, Date.parse(AT), words as never);
  };
  it("the step is to record a licence, not to send the declaration to an authorised signatory", () => {
    for (const p of Object.values(st.people)) if (p.org === "tpartner") { delete p.licence; delete p.checking; }
    expect(plan().title).toBe("Record a signatory's power of attorney on your team");
    expect(plan().primary).toMatchObject({ kind: "link", href: "/broker/team/" });
  });
  it("so too on a file ready to prepare, before the declaration is drafted (the case R18 found)", () => {
    for (const p of Object.values(st.people)) if (p.org === "tpartner") { delete p.licence; delete p.checking; }
    const s = st.shipments.find((x) => x.id === "SF-26-0398")!;
    s.declaration = { ...s.declaration, state: "not_ready" };
    expect(plan().title).toBe("Record a signatory's power of attorney on your team");
  });
  it("one recorded and with Sila to check: waiting for that check", () => {
    const people = Object.values(st.people).filter((p) => p.org === "tpartner");
    for (const p of people) { delete p.licence; delete p.checking; }
    people[0].licence = "CB-2026-000001"; people[0].checking = AT;
    expect(plan().title).toMatch(/^Waiting for Sila to check .* power of attorney$/);
  });
});

describe("a finished file's documents and goods (D201 to D203)", () => {
  // the seed's SF-26-0377 (Gorizont, its declaration approved) and SF-26-0412 (open, its supplier's invoice to come)
  beforeEach(() => { resetEnv(); setEnv({ sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });
  const gorizont = () => actor("gorizont");
  it("a declared file's documents say nothing of being sent on; a live file's still do (D201)", () => {
    const done = file("SF-26-0377"), live = file("SF-26-0412");
    done.declaration.state = "filed"; // (closed once filed: a signed one is still open, A1-02)
    expect(done.checklist.filter((i) => i.doc).map((i) => checklistRowWords(st, done, i, gorizont()).seenBy)).toEqual(done.checklist.filter((i) => i.doc).map(() => undefined));
    expect(live.checklist.filter((i) => i.doc && i.state !== "to_submit").some((i) => !!checklistRowWords(st, live, i, gorizont()).seenBy)).toBe(true);
  });
  it("once the declaration is approved, nothing is left to confirm of the codes (D202)", () => {
    const done = file("SF-26-0377");
    delete done.codes;
    expect(dutyCard(st, done, "gorizont", "trade").codes).toBeUndefined();
    expect(dutyCard(st, done, "tpartner", "broker").codes).toBeUndefined();
    done.declaration.state = "draft";
    expect(dutyCard(st, done, "gorizont", "trade").codes).toEqual({ byBroker: true });
  });
  it("the invoice's due day is said only once the dates set it (D203)", () => {
    setEnv({ fabricate: false });
    const id = open();
    const inv = file(id).checklist.find((i) => i.type === "INV")!;
    delete inv.dueAt;
    expect(goodsWaitingWords(st, file(id)).sub.en).not.toMatch(/due/);
    inv.dueAt = "2026-10-20T09:00:00.000Z";
    expect(goodsWaitingWords(st, file(id)).sub.en).toMatch(/, due 20 Oct 2026\.$/);
  });
});

describe("a list of owed documents with one customs asked for (D256, R19 on Test)", () => {
  it("brackets the asker, never running it into the next document", () => {
    const id = open({ codes: ["6907211000"] });
    // the supplier's order accepted and its proforma in: its shipping documents are asked, none sent yet
    const pi = file(id).checklist.find((i) => i.type === "PROFORMA");
    if (pi && !pi.doc) FORM.submitDocument(st, supplier, id, pi.key, { name: "pi.pdf", size: 1000, sha256: "c".repeat(64) }, "link", undefined, PI_LAMPS());
    // its invoice in and sent to customs, as R19's were: the file reaches the post
    const inv = file(id).checklist.find((i) => i.type === "INV")!;
    FORM.submitDocument(st, supplier, id, inv.key, { name: "inv.pdf", size: 1000, sha256: "d".repeat(64) }, "link", undefined,
      { number: "INV-1", currency: "USD", total: 100, incoterm: "CIF Saint Petersburg", marks: "GULF / RUSSIA", lines: [{ desc: b("Ceramic tiles"), hs: "6907211000", qty: 10, unit: "pcs", unitPrice: 10, value: 100, netKg: 5, grossKg: 6, packages: 1, origin: "CN" }] });
    // (and the importer's foreign trade contract)
    const contract = file(id).checklist.find((i) => i.type === "CONTRACT");
    if (contract) FORM.submitDocument(st, imp, id, contract.key, { name: "contract.pdf", size: 1000, sha256: "9".repeat(64) }, "link", undefined, { number: "RU-77/2026" } as never);
    COMMANDS.releaseDocuments(st, imp, id, ["fts", "tpartner"], file(id).checklist.filter((i) => i.doc).map((i) => i.doc!));
    COMMANDS.askQuestion(st, actor("fts"), id, { en: "The export declaration" }, "EXPORTDECL");
    const asked = file(id).checklist.find((i) => i.type === "EXPORTDECL" && !!i.question)!;
    if (asked.owner !== "ningbo") COMMANDS.passOn(st, imp, id, [asked.key]);
    const body = (_lang: "en") => {
      const v = viewFor(st, "gorizont"), s = v.shipments.find((x) => x.id === id)!;
      const me = { ws: "trade", org: v.orgs.gorizont, person: v.people["p-sokolova"], actor: imp, admin: true, licensed: false, st: v } as unknown as Parameters<typeof planFor>[1];
      return planFor(s, me, Date.parse(AT), words as never).body ?? "";
    };
    const en = body("en");
    // (customs sets no due day of its own: the row reads "asked by customs, with no due date yet", A4-02)
    expect(en).toMatch(/export declaration(,| \()\s?asked by [^),.]+/);
    expect(en).not.toMatch(/asked by [^.,()]* and /);
    // the supplier sends it: the importer's step is to send it to customs, which answers the request (D258), not a
    // question to answer in words
    FORM.submitDocument(st, supplier, id, asked.key, { name: "ed.pdf", size: 1000, sha256: "e".repeat(64) }, "link", undefined, { number: "ED-1", date: AT });
    const step = () => {
      const v = viewFor(st, "gorizont"), s = v.shipments.find((x) => x.id === id)!;
      const me = { ws: "trade", org: v.orgs.gorizont, person: v.people["p-sokolova"], actor: imp, admin: true, licensed: false, st: v } as unknown as Parameters<typeof planFor>[1];
      return planFor(s, me, Date.parse(AT), words as never);
    };
    expect(step().title).not.toMatch(/asks a question/);
    expect(step().primary?.kind).toBe("send");
    expect(step().title).toMatch(/export declaration/i);
    // sent, it answers customs' request
    COMMANDS.releaseDocuments(st, imp, id, ["fts"], [file(id).checklist.find((i) => i.key === asked.key)!.doc!]);
    expect(file(id).customs.questions.find((q) => q.id === asked.question)!.state).not.toBe("open");
  });

  it("the filing package of one signed document says it in the singular (R20 on Test, the broker's sheet)", () => {
    const s = st.shipments[0];
    expect(filingPackageWords(st, s, { attached: 1, passed: 1, toNote: 0 }).sub.en).toBe("One PDF to attach in the customs system: the check report, the values and the signed document.");
    expect(filingPackageWords(st, s, { attached: 3, passed: 3, toNote: 0 }).sub.en).toBe("One PDF to attach in the customs system: the check report, the values and the 3 signed documents.");
  });

  it("the history of a file sent to customs before arrival says it goes starting with the supplier's invoice, not as if it were in (R20 on Test)", () => {
    const id = open();
    const ev = file(id).events.find((e) => /^To customs before arrival/.test(e.action.en))!;
    expect(ev.action.en).toBe("To customs before arrival (Baltic customs post (electronic declaration centre)), starting with the supplier's invoice");
  });

  it("a new version of a document customs had: the importer reads that it has the earlier version, which this replaces (R21 on Test, D269)", () => {
    const id = open();
    const pi = file(id).checklist.find((i) => i.type === "PROFORMA");
    if (pi && !pi.doc) FORM.submitDocument(st, supplier, id, pi.key, { name: "pi.pdf", size: 1000, sha256: "c".repeat(64) }, "link", undefined, PI_LAMPS());
    const inv = file(id).checklist.find((i) => i.type === "INV")!;
    const lines = [{ desc: b("LED lamps"), hs: "9405420039", qty: 10, unit: "pcs", unitPrice: 10, value: 100, netKg: 5, grossKg: 6, packages: 1, origin: "CN" }];
    FORM.submitDocument(st, supplier, id, inv.key, { name: "inv.pdf", size: 1000, sha256: "d".repeat(64) }, "link", undefined, { number: "INV-1", currency: "USD", total: 100, incoterm: "CIF Saint Petersburg", marks: "GULF / RUSSIA", lines });
    // (customs had the first: sent on to it as the file reached it; the broker has each version as it comes in, the
    // owner, 21 December 2026, R2-43)
    file(id).releases = [...(file(id).releases ?? []), { id: "RL-1", at: AT, org: "gorizont", by: "p-sokolova", to: ["fts"], docs: file(id).checklist.filter((i) => i.doc).map((i) => i.doc!) }];
    FORM.submitDocument(st, supplier, id, inv.key, { name: "inv2.pdf", size: 1000, sha256: "f".repeat(64) }, "link", undefined, { number: "INV-1", currency: "USD", total: 100, incoterm: "CIF Saint Petersburg", marks: "GULF / RUSSIA / 2", lines });
    // (the importer's own contract in, which would lead sending on while owed: R2-67)
    const contract = file(id).checklist.find((i) => i.type === "CONTRACT" && !i.doc);
    if (contract) FORM.submitDocument(st, imp, id, contract.key, { name: "contract.pdf", size: 1000, sha256: "9".repeat(64) }, "link", undefined, { number: "RU-77/2026" } as never);
    const v = viewFor(st, "gorizont"), s = v.shipments.find((x) => x.id === id)!;
    const me = { ws: "trade", org: v.orgs.gorizont, person: v.people["p-sokolova"], actor: imp, admin: true, licensed: false, st: v } as unknown as Parameters<typeof planFor>[1];
    const step = planFor(s, me, Date.parse(AT), words as never);
    expect(step.primary?.kind).toBe("send");
    expect(step.body).toMatch(/(It replaces|They replace) the version sent before\./);
    expect(step.body).not.toMatch(/needs? it for this shipment/);
  });

  it("a corrected document sent again of the sender's own accord: the old reason it was returned for no longer shows (R21 on Test, D268)", () => {
    const why = { en: "The commercial invoice states 4,860 kg and the CMR states 4,980 kg." };
    expect(reasonNow({ key: "k", type: "CMR", state: "needs_correction", reason: why } as never)).toEqual(why);
    expect(reasonNow({ key: "k", type: "CMR", state: "checked", reason: why } as never)).toBeUndefined();
    expect(reasonNow({ key: "k", type: "EXPORTDECL", state: "to_submit", addedBy: "customs", reason: why } as never)).toEqual(why);
  });
});

describe("the voyage an insurance certificate covers, matched to Sila's places as Autofill reads it (W3)", () => {
  // (on Test, SF-26-01160: the certificate read "Shenzhen (Yantian), China (CNYTN)" to "Big Port of Saint Petersburg, Russia (RULED)",
  // but only a transport document's places were matched, and its signature waited on both picked from the list by hand)
  const sea = { origin: { country: "CN" }, mode: "sea" } as never, air = { origin: { country: "CN", from: "HK" }, mode: "air" } as never;
  it("an insurance certificate or policy has its voyage matched, as a transport document has its places", () => {
    for (const t of ["INSCERT", "INSPOL", "SWB", "BL"] as const) expect(voyagePlaces(t, sea), t).toEqual({ from: "CN", air: false });
    // (by air, its places are airports, and where the goods leave from is the file's own)
    expect(voyagePlaces("INSCERT", air)).toEqual({ from: "HK", air: true });
    expect(voyagePlaces("AWB", air)?.air).toBe(true);
  });
  it("a document that names no voyage is left as read", () => {
    for (const t of ["INV", "PL", "COO", "SETTLE"] as const) expect(voyagePlaces(t, sea), t).toBeUndefined();
    expect(voyagePlaces("INSCERT", undefined)).toBeUndefined();
  });
});

describe("a shipment asked of a broker after it sailed or arrived (W4)", () => {
  // the request read "arrives 7 Nov 2026" on the day the goods arrived, where the file's header said "Arrived"
  const x = { id: "SF-1", importer: "gorizont", exporter: "ningbo", goods: b("Tiles"), mode: "sea" as const, post: "spb", etd: "2026-09-20T00:00:00.000Z", eta: "2026-10-01T00:00:00.000Z" };
  it("reads the arrival as done from its day, in both languages", () => {
    expect(askedLine(st, x, true).en).toContain("arrived 1 Oct 2026");
    expect(askedBriefWords(st, x).dates.en).toBe("Left 20 Sept 2026 · arrived 1 Oct 2026");
  });
  it("and as to come before it", () => {
    const later = { ...x, etd: "2026-10-05T00:00:00.000Z", eta: "2026-10-20T00:00:00.000Z" };
    expect(askedLine(st, later, true).en).toContain("arrives 20 Oct 2026");
    expect(askedBriefWords(st, later).dates.en).toBe("Leaves 5 Oct 2026 · arrives 20 Oct 2026");
  });
});

describe("a busy broker's requests, the first to arrive first (W6)", () => {
  // thirty shipments asked at once read the latest asked first, with no date: one whose goods had arrived came eighth
  it("orders them by arrival, those with none last, and says the arrival under each", () => {
    const ask = (eta?: string) => COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "swb", ...(eta ? { etd: "2026-09-01T00:00:00.000Z", eta } : {}) })) as string;
    const far = ask("2026-10-20T00:00:00.000Z"), none = ask(), came = ask("2026-09-28T00:00:00.000Z"), near = ask("2026-10-03T00:00:00.000Z");
    const asked = shipmentsAskedOf(st, "tpartner").filter((x) => [far, none, came, near].includes(x.id));
    expect(asked.map((x) => x.id)).toEqual([came, near, far, none]);
    expect(askedDeskLine(asked[0], "2026-10-01").en).toBe("Desk lamps · arrived 28 Sept 2026".replace("Desk lamps", asked[0].goods.en));
    expect(askedDeskLine(asked[1], "2026-10-01").en).toMatch(/ · arrives 3 Oct 2026$/);
    expect(askedDeskLine(asked[3], "2026-10-01").en).toMatch(/ · arrival not known yet$/);
    // the desk says it under each request, in that order (desk-page.ts deskPage, what the broker's desk draws)
    const rows = deskPage(meOf("tpartner"), Date.parse(AT)).find((b) => b.id === "needs you")!.rows!.filter((r) => [far, none, came, near].includes(r.key!));
    expect(rows.map((r) => r.key)).toEqual([came, near, far, none]);
    for (const r of rows) expect(r.line).toEqual(askedDeskLine(asked.find((x) => x.id === r.key)!));
  });
  it("lists the open files by arrival, in the importer's and the broker's files alike", () => {
    // a list of thirty, newest file first, put one whose goods arrived that day on its second page
    const f = (id: string, eta?: string) => ({ id, eta });
    expect(byArrival([f("a", "2026-11-20T00:00:00.000Z"), f("b"), f("c", "2026-11-06T00:00:00.000Z"), f("d", ""), f("e", "2026-11-08T21:30:00.000Z"), f("g", "2026-11-09T05:00:00.000Z")]).map((x) => x.id))
      .toEqual(["c", "e", "g", "a", "b", "d"]);
    // (the list's model orders it, list-page.ts fileList; the table draws it)
    const list = fs.readFileSync(path.join(import.meta.dirname, "../../web/src/lib/sila/list-page.ts"), "utf8");
    expect(list).toContain('return tab === "archive" ? xs : byArrival(xs);');
  });
  it("lists the documents due by day, then by arrival, each line naming its file", () => {
    // fifteen files all due today, in no order, and two of one supplier's files of the same goods read alike
    const later = open({ etd: "2026-09-20T00:00:00.000Z", eta: "2026-10-20T00:00:00.000Z" }), sooner = open({ etd: "2026-09-20T00:00:00.000Z", eta: "2026-10-03T00:00:00.000Z" });
    const due = dueAcross(st, [file(later), file(sooner)], "tpartner", actor("tpartner"), Date.parse(AT));
    const firstOf = (id: string) => due.findIndex((g) => g.s.id === id);
    expect(firstOf(sooner)).toBeGreaterThanOrEqual(0);
    expect(firstOf(sooner)).toBeLessThan(firstOf(later));
    // each line on the desk names its file, the sooner to arrive first (desk-page.ts deskPage, what the desk draws)
    const rows = deskPage(meOf("tpartner"), Date.parse(AT)).find((b) => b.id === "documents due")!.rows!.filter((r) => [later, sooner].includes(r.meta?.ref ?? ""));
    expect(rows.length).toBeGreaterThan(1);
    expect(rows.findIndex((r) => r.meta?.ref === sooner)).toBeLessThan(rows.findIndex((r) => r.meta?.ref === later));
    for (const r of rows) expect(r.key).toContain(r.meta!.ref!);
  });
  it("keeps each client card to its column, a long name cut short", () => {
    // two clients side by side: each card took its name's whole width (387 px in a 314 px column) and they overlapped
    const src = fs.readFileSync(path.join(import.meta.dirname, "../../web/src/app/broker/page.tsx"), "utf8");
    expect(src.match(/href=\{`\/broker\/clients\/\?id=\$\{c\.id\}`\}\s*className="([^"]*)"/)?.[1]).toMatch(/\bmin-w-0\b.*\boverflow-hidden\b/);
  });
});

describe("a check the broker's sheet notes says what it found (W4)", () => {
  // the sheet listed "Transport references are well formed" with a warning mark and nothing else: the name of the check
  // read as passed, and what it found (a container's check digit) was nowhere on the sheet
  it("carries the finding under the check's name", () => {
    const id = open();
    const s = file(id);
    s.checks = [...s.checks.filter((c) => c.key !== "references"), { key: "references", state: "warn", label: b("Transport references are well formed"),
      detail: b("Container ASLU2611612 on the bill of lading: its check digit should be 4"), docs: [] }];
    // (said once on the sheet: under the signing step, where the authorised signatory decides whether to sign past it, and
    // not again among the filing package's notes; to a colleague without the licence, in the notes. D807)
    const c = declarationCard(st, s, actor(s.broker!));
    const said = [...c.notes.filter((x) => x.key === "references").map((x) => x.found.en), ...(c.sign?.flagged ?? []).map((x) => x.en)];
    expect(said.filter((x) => x.includes("ASLU2611612"))).toEqual(["Container ASLU2611612 on the bill of lading: its check digit should be 4"]);
    expect(c.notes.every((x) => x.state !== "pass")).toBe(true);
  });
});

describe("an option card says whether it is the one chosen (W4)", () => {
  // the wizard's and the forms' option cards were buttons styled as picked, with nothing to tell a screen reader which
  it("every button styled as a choice carries aria-pressed", () => {
    const dir = path.resolve(import.meta.dirname, "../../web/src/components/sila");
    const bare = fs.readdirSync(dir).filter((f) => f.endsWith(".tsx")).flatMap((f) => {
      const src = fs.readFileSync(path.join(dir, f), "utf8");
      return [...src.matchAll(/<button\b(?:[^<]|=>)*?className=\{choice\(/g)].filter((m) => !m[0].includes("aria-pressed")).map((m) => `${f}:${src.slice(0, m.index).split("\n").length}`);
    });
    expect(bare).toEqual([]);
  });
});

describe("a supplier's e-mail corrected while its order waits (W5)", () => {
  // the order went again to the new address by itself, yet the card offered "Send the request again", which would have
  // asked a supplier that hadn't accepted the order yet for its proforma
  it("says the order went again, and offers nothing more to send", () => {
    const id = open({ exporter: "ningbo", payment: "open" });
    const s = file(id);
    expect(emailCorrectedWords(s, s.exporter!)?.en).toBe("The order went to the new address.");
    expect(emailCorrectedWords(s, "someone-else")).toBeUndefined();
  });
});

describe("the same invoice sent twice (W5)", () => {
  // the supplier sent its corrected invoice a second time, the very file with the same details: Sila took it as a third
  // version and told everyone of it
  it("refuses the very version already in, and takes a corrected file or corrected details", () => {
    const id = open();
    const pi = file(id).checklist.find((i) => i.type === "PROFORMA");
    if (pi && !pi.doc) FORM.submitDocument(st, supplier, id, pi.key, { name: "pi.pdf", size: 1000, sha256: "c".repeat(64) }, "link", undefined, PI_LAMPS());
    const inv = file(id).checklist.find((i) => i.type === "INV")!;
    const said = (total: number) => ({ number: "INV-1", currency: "USD", total, incoterm: "CIF Saint Petersburg", marks: "GULF / RUSSIA", date: AT,
      lines: [{ desc: b("LED lamps"), hs: "9405420039", qty: 10, unit: "pcs", unitPrice: total / 10, value: total, netKg: 5, grossKg: 6, packages: 1, origin: "CN" }] });
    const send = (sha: string, total: number) => FORM.submitDocument(st, supplier, id, inv.key, { name: "inv.pdf", size: 1000, sha256: sha.repeat(64) }, "link", undefined, said(total) as never);
    send("d", 100);
    const first = file(id).checklist.find((i) => i.key === inv.key)!.doc!;
    expect(() => send("d", 100)).toThrow(/the version already in/);
    expect(file(id).checklist.find((i) => i.key === inv.key)!.doc).toBe(first);
    // the same file with its details corrected, and a corrected file, are new versions
    send("d", 120);
    send("f", 120);
    expect(st.docs[file(id).checklist.find((i) => i.key === inv.key)!.doc!].version).toBe(3);
  });
});

describe("a collecting bank's decision starts with nothing chosen (manual run E6, F6 and F7)", () => {
  // file B (D/P): the importer refused the documents, and the bank's set page opened on "Paid, documents released to the
  // importer"; on file A its file page opened on "Not paid by the importer" with the importer's reason as the bank's own
  // note. Each is the bank's decision, recorded from its own system: every list of more than one act it can record, as
  // nextActs gives it at each point of a collection, starts on none
  it("paid or not, accepted or not, paid or dishonoured, released or returned: none chosen; one act: that one", () => {
    const at = (kind: string) => ({ kind, at: AT, by: "x" });
    const lists: string[][] = [];
    for (const collection of ["dp", "da"] as const) {
      const s = { payment: "cad", collection } as never;
      const base = { id: "S1", shipment: "F1", to: "B1", received: { at: AT, by: "x" }, presentedAt: AT } as never as Record<string, unknown>;
      for (const acts of [[at("presented")], [at("presented"), at("unpaid")], [at("presented"), at("accepted")], [at("presented"), at("accepted"), at("dishonoured")], [at("presented"), at("released")]]) {
        const set = { ...base, acts } as never;
        lists.push(nextActs(s, set, [], "2027-06-01T09:00:00.000Z") as string[]);
        lists.push(nextActs(s, { ...(set as object), instruction: { kind: "return", at: AT } } as never, [], "2027-06-01T09:00:00.000Z") as string[]);
      }
    }
    const several = lists.filter((l) => l.length > 1);
    expect(several.some((l) => l.includes("released") && l.includes("unpaid"))).toBe(true);
    expect(several.some((l) => l.includes("paid") && l.includes("dishonoured"))).toBe(true);
    for (const l of several) expect(presetAct(l as never), l.join(", ")).toBeUndefined();
    for (const l of lists.filter((x) => x.length === 1)) expect(presetAct(l as never)).toBe(l[0]);
  });
});

describe("the seller's instruction once its collection went unpaid starts with nothing chosen (manual run E6, F17)", () => {
  // (file B: the form opened on "Hold the documents", which sent changes nothing, the bank already holding them)
  it("unpaid, or the accepted draft dishonoured: every instruction offered, none chosen", () => {
    const docs = { inv: { id: "inv", type: "INV" }, boe: { id: "boe", type: "BOE" } } as never;
    const unpaid = instructionChoices({ docs }, { docs: ["inv", "boe"], acts: [{ kind: "presented", at: AT, by: "x" }, { kind: "unpaid", at: AT, by: "x" }] } as never);
    expect(unpaid.kinds).toEqual(["hold", "amend", "deliver", "return", "protest"]);
    expect(unpaid.start).toBeUndefined();
    const dishonoured = instructionChoices({ docs }, { docs: ["inv"], acts: [{ kind: "accepted", at: AT, by: "x" }, { kind: "dishonoured", at: AT, by: "x" }] } as never);
    expect(dishonoured.kinds).toEqual(["hold", "protest", "return"]);
    expect(dishonoured.start).toBeUndefined();
  });
});

describe("refusing its bank's request, the importer reads only the reason box (manual run E6, F16)", () => {
  it("what it is asked over its answer, the question when it marks it done, nothing when it refuses", () => {
    const w = { what: { en: "Pay USD 45,585 by 25 Nov 2026 ... Then mark it paid" }, confirm: { en: "Have you paid?" } };
    expect(answerLine(w, "")).toBe(w.what);
    expect(answerLine(w, "done")).toBe(w.confirm);
    expect(answerLine(w, "refuse")).toBeUndefined();
  });
});

describe("the issuing bank's decision on a presentation (owner, 7 Nov)", () => {
  // the form opened on "Complying presentation, honoured", under "Record what you did": one click from paying, and the
  // decision read as a record of something done elsewhere
  it("starts with nothing chosen, in the trade's words", () => {
    expect(presetAct(["complying", "discrepant"])).toBeUndefined();
    // after a refusal, and an act the bank only records, as before
    expect(presetAct(["complying", "returned"])).toBeUndefined();
    expect(presetAct(["released"])).toBe("released");
    const id = open({ payment: "lc" });
    const w = decisionWords(st, file(id), ["complying", "discrepant"])!;
    expect(w.title.en).toBe("Your decision on the documents");
    expect(w.options.complying!.name.en).toBe("They comply: honour");
    expect(w.options.discrepant!.name.en).toBe("They don't comply: refuse");
    expect(decisionWords(st, file(id), ["released"])).toBeUndefined();
  });
});

describe("the carrier on the bill offered to issue the delivery order (owner, 7 Nov)", () => {
  // W4: the line that carried the goods, on Sila but registered abroad, wasn't offered; the importer typed its name and
  // e-mail
  it("finds the company on Sila the transport document names, or the line that issued it", () => {
    const id = open({ billKind: "paper" });
    const s = file(id);
    st.orgs["line-de"] = { ...Object.values(st.orgs).find((o) => o.kind === "carrier")!, id: "line-de", kind: "carrier", country: "DE", removed: undefined,
      name: b("Arabian Sea Container Line GmbH"), short: b("Arabian Sea Container Line") } as Org;
    expect(billCarrier(st, s)).toBeUndefined();
    const it = s.checklist.find((i) => i.type === "BL" || i.type === "SWB")!;
    st.docs["DOC-BL-1"] = { id: "DOC-BL-1", type: it.type, shipment: id, at: AT, date: AT, version: 1, submittedBy: "ningbo", issuingBody: b("ARABIAN SEA CONTAINER LINE"), fingerprint: "x" } as never;
    it.doc = "DOC-BL-1";
    expect(billCarrier(st, s)?.id).toBe("line-de");
    // the line that issued it on Sila, whatever the document says
    s.line = Object.values(st.orgs).find((o) => o.kind === "carrier" && o.id !== "line-de" && !o.removed)!.id;
    expect(billCarrier(st, s)?.id).toBe(s.line);
  });
});

describe("the invoice against the proforma (owner, 7 Nov)", () => {
  // W5: an invoice at USD 0.58 a cup for the proforma's 0.85 passed every check, and the broker would have declared it
  const line = (price: number) => ({ desc: b("Coffee cups"), hs: "6907211000", qty: 24000, unit: "pcs", unitPrice: price, value: 24000 * price, netKg: 5, grossKg: 6, packages: 1, origin: "CN" });
  const setUp = () => {
    // (tiles: nothing of the importer's own for the goods, so the price difference is what its file leads with)
    const id = open({ codes: ["6907211000"] });
    const pi = file(id).checklist.find((i) => i.type === "PROFORMA");
    if (pi && !pi.doc) FORM.submitDocument(st, supplier, id, pi.key, { name: "pi.pdf", size: 1000, sha256: "c".repeat(64) }, "link", undefined, { number: "PI-1", currency: "USD", total: 20400, lines: [line(0.85)] } as never);
    const inv = file(id).checklist.find((i) => i.type === "INV")!;
    const send = (price: number, sha: string, currency = "USD") => FORM.submitDocument(st, supplier, id, inv.key, { name: "inv.pdf", size: 1000, sha256: sha.repeat(64) }, "link", undefined,
      { number: "INV-1", currency, total: 24000 * price, incoterm: "CIF Saint Petersburg", marks: "GULF / RUSSIA", date: AT, lines: [line(price)] } as never);
    // (and its foreign trade contract in)
    const contract = file(id).checklist.find((i) => i.type === "CONTRACT");
    if (contract) FORM.submitDocument(st, imp, id, contract.key, { name: "contract.pdf", size: 1000, sha256: "9".repeat(64) }, "link", undefined, { number: "RU-77/2026" } as never);
    return { id, send };
  };
  const check = (id: string) => file(id).checks.find((c) => c.key === "proforma");
  // Y1-h (8 Nov): "unit price USD 1.25 on the invoice, 1.1 on the proforma", the two written differently
  it("writes both prices alike, each with its currency and its cents", () => {
    const { id, send } = setUp();
    send(0.8, "f");
    expect(check(id)?.detail.en).toBe("Unit price USD 0.80 on the invoice, USD 0.85 on the proforma");
  });
  it("flags a unit price that differs, with both figures, and never sends the invoice back", () => {
    const { id, send } = setUp();
    send(0.58, "d");
    expect(check(id)?.state).toBe("warn");
    expect(check(id)?.detail.en).toBe("Unit price USD 0.58 on the invoice, USD 0.85 on the proforma");
    expect(file(id).checklist.find((i) => i.type === "INV")!.state).not.toBe("needs_correction");
    // the broker sees it before signing; customs never does
    expect(govChecks(file(id)).some((c) => c.key === "proforma")).toBe(false);
    expect(viewFor(st, "gorizont").shipments.find((x) => x.id === id)!.checks.some((c) => c.key === "proforma")).toBe(true);
  });
  it("passes at the same prices, and on the importer's word that a change was agreed, until the invoice changes again", () => {
    const { id, send } = setUp();
    send(0.85, "d");
    expect(check(id)?.state).toBe("pass");
    send(0.80, "e");
    expect(check(id)?.state).toBe("warn");
    // the importer's to settle: its file leads with it where it would only wait, and Documents doesn't say there is
    // nothing for it to do (C1 by hand on Test, 8 November)
    const lead = () => {
      const v = viewFor(st, "gorizont"), s = v.shipments.find((x) => x.id === id)!, p = Object.values(v.people).find((x) => x.org === "gorizont" && !x.left)!;
      return planFor(s, { ws: "trade", org: v.orgs.gorizont, person: p, actor: { org: "gorizont", person: p.id }, admin: true, licensed: true, st: v } as never, Date.parse(AT), words as never);
    };
    const priced = lead();
    expect([priced.title, ...(priced.also ?? [])].some((x) => /^The invoice's prices differ from the proforma/.test(x))).toBe(true);
    // (with a step of its own, a line under it)
    expect(priced.also).toContain("The invoice's prices differ from the proforma: Unit price USD 0.80 on the invoice, USD 0.85 on the proforma. If the change was agreed with Ningbo Everbright Lighting, confirm it; if not, ask for a corrected commercial invoice.");
    // (with nothing else of its own, it leads, what it waits on under it)
    const sendable = file(id).checklist.filter((i) => i.doc).map((i) => i.doc!);
    COMMANDS.releaseDocuments(st, imp, id, ["tpartner", "fts"], sendable);
    const leads = lead();
    expect(leads).toMatchObject({ tone: "do", title: "The invoice's prices differ from the proforma", primary: { kind: "link", href: "#documents" } });
    expect(leads.body).toBe("Unit price USD 0.80 on the invoice, USD 0.85 on the proforma. If the change was agreed with Ningbo Everbright Lighting, confirm it; if not, ask for a corrected commercial invoice.");
    expect(leads.also?.length).toBeGreaterThan(0);
    expect(checklistCard(st, file(id), "gorizont", Date.parse(AT)).nothingForYou).toBe(false);
    COMMANDS.confirmPriceChange(st, imp, id);
    expect([lead().title, ...(lead().also ?? [])].some((x) => /prices differ from the proforma/.test(x))).toBe(false);
    expect(check(id)?.state).toBe("pass");
    expect(check(id)?.detail.en).toMatch(/the importer confirmed the change was agreed/);
    expect(() => COMMANDS.confirmPriceChange(st, imp, id)).toThrow();
    // a corrected invoice at the prices agreed keeps the agreement: it is to the prices, not to a version (manual run E1
    // again: an invoice corrected for its origin alone asked the importer to agree its prices again)
    send(0.80, "g");
    expect(check(id)?.state).toBe("pass");
    send(0.70, "f");
    expect(check(id)?.state).toBe("warn");
  });
  it("keeps two lines under one code to their own prices", () => {
    // pack 15: two air conditioner models under one tariff line, at 245 and 310; the second was set against the first
    const id = open();
    const two = (a: number, c: number) => [{ ...line(a), qty: 10, value: 10 * a }, { ...line(c), qty: 10, value: 10 * c, desc: b("Coffee mugs") }];
    const pi = file(id).checklist.find((i) => i.type === "PROFORMA");
    if (pi && !pi.doc) FORM.submitDocument(st, supplier, id, pi.key, { name: "pi.pdf", size: 1000, sha256: "c".repeat(64) }, "link", undefined, { number: "PI-1", currency: "USD", total: 5550, lines: two(245, 310) } as never);
    const inv = file(id).checklist.find((i) => i.type === "INV")!;
    const send = (a: number, c: number, sha: string) => FORM.submitDocument(st, supplier, id, inv.key, { name: "inv.pdf", size: 1000, sha256: sha.repeat(64) }, "link", undefined,
      { number: "INV-1", currency: "USD", total: 10 * (a + c), incoterm: "CIF Saint Petersburg", marks: "GULF / RUSSIA", date: AT, lines: two(a, c) } as never);
    send(245, 310, "d");
    expect(check(id)?.state).toBe("pass");
    send(245, 290, "e");
    expect(check(id)?.detail.en).toBe("Line 2: unit price USD 290 on the invoice, USD 310 on the proforma");
  });
  it("matches each proforma line once across the file's invoices", () => {
    // the road shipment (by hand, 30 Nov): the proforma prices the large desks; the first invoice carries them at its price,
    // a second the small desks under the same code, which the proforma doesn't price: never set against the large ones
    const id = open();
    const pi = file(id).checklist.find((i) => i.type === "PROFORMA");
    if (pi && !pi.doc) FORM.submitDocument(st, supplier, id, pi.key, { name: "pi.pdf", size: 1000, sha256: "c".repeat(64) }, "link", undefined, { number: "PI-1", currency: "USD", total: 6400, lines: [{ ...line(640), qty: 10, value: 6400 }] } as never);
    const first = file(id).checklist.find((i) => i.type === "INV")!;
    FORM.submitDocument(st, supplier, id, first.key, { name: "inv.pdf", size: 1000, sha256: "d".repeat(64) }, "link", undefined,
      { number: "INV-1", currency: "USD", total: 6400, incoterm: "CIF Saint Petersburg", marks: "GULF / RUSSIA", date: AT, lines: [{ ...line(640), qty: 10, value: 6400 }] } as never);
    COMMANDS.addInvoice(st, imp, id);
    const second = file(id).checklist.find((i) => i.type === "INV" && i.key !== first.key)!;
    FORM.submitDocument(st, supplier, id, second.key, { name: "inv2.pdf", size: 1000, sha256: "e".repeat(64) }, "link", undefined,
      { number: "INV-2", currency: "USD", total: 4800, incoterm: "CIF Saint Petersburg", marks: "GULF / RUSSIA", date: AT, lines: [{ ...line(480), qty: 10, value: 4800, desc: b("Coffee saucers") }] } as never);
    expect(check(id)?.state).toBe("pass");
  });
  it("tells the supplier the warnings on its own documents, and only those it can correct (owner, 7 Nov)", () => {
    const { id, send } = setUp();
    send(0.58, "d");
    // as the supplier's own screen has the file
    const s = viewFor(st, "ningbo").shipments.find((x) => x.id === id)!;
    const inv = s.checklist.find((i) => i.type === "INV")!;
    expect(ownWarnings(s, inv, "ningbo").map((w) => w.en)).toEqual(["Differs from your proforma: unit price USD 0.58 on the invoice, USD 0.85 on the proforma. If it's a mistake, send a corrected version"]);
    // one it can't correct now (presented to the bank, which alone sends it back): the warning, never "send a corrected
    // version" with no way to send one (manual run 16, M163)
    expect(ownWarnings(s, inv, "ningbo", false).map((w) => w.en)).toEqual(["Differs from your proforma: unit price USD 0.58 on the invoice, USD 0.85 on the proforma"]);
    // any other warning on its own document, said the same way; none on another's, none on who signed
    const terms = { key: "terms", label: { en: "x" }, state: "warn" as const, docs: [inv.doc!], detail: { en: "The invoice doesn't state its delivery terms, so the file's CIF Saint Petersburg applies" } };
    const signed = { ...terms, key: "issuer", detail: { en: "Verification still pending" } };
    const other = s.checklist.find((i) => i.doc && i.owner !== "ningbo");
    const mixed = { ...terms, key: "account", docs: [inv.doc!, ...(other ? [other.doc!] : ["DOC-X"])] };
    const words = ownWarnings({ ...s, checks: [...s.checks, terms, signed, mixed] }, inv, "ningbo").map((w) => w.en);
    expect(words).toContain("The invoice doesn't state its delivery terms, so the file's CIF Saint Petersburg applies. If it's a mistake, send a corrected version");
    expect(words).toHaveLength(2);
    // what to do is said once, after the last of them (manual run E1: under each, it read twice on the invoice's row)
    expect(words[0]).toBe("Differs from your proforma: unit price USD 0.58 on the invoice, USD 0.85 on the proforma");
    // nothing for another company reading the same row
    expect(ownWarnings(s, inv, "gorizont")).toEqual([]);
    // the supplier's page (by link and in its account) says them on the row: its asked row's card carries them
    expect(askedRowCard(st, s, "ningbo", supplier, inv, Date.parse(AT), () => undefined).warnings.map((w) => w.en)).toEqual(ownWarnings(s, inv, "ningbo").map((w) => w.en));
  });
  it("flags another currency, and checks nothing without a proforma", () => {
    const { id, send } = setUp();
    send(0.85, "d", "EUR");
    expect(check(id)?.detail.en).toBe("The invoice is in EUR, the proforma in USD");
    const s = file(id);
    expect(proformaCheck({ docs: {} }, { ...s, checklist: s.checklist.filter((i) => i.type !== "PROFORMA") }, [st.docs[s.checklist.find((i) => i.type === "INV")!.doc!]])).toBeUndefined();
  });
});

describe("a corrected version, said as one (owner, 7 Nov: small)", () => {
  // W5: the importer read "Commercial invoice submitted" for the correction as for the first, with nothing of what changed
  it("tells the importer what changed, and the document reads corrected", () => {
    const id = open();
    const pi = file(id).checklist.find((i) => i.type === "PROFORMA");
    if (pi && !pi.doc) FORM.submitDocument(st, supplier, id, pi.key, { name: "pi.pdf", size: 1000, sha256: "c".repeat(64) }, "link", undefined, PI_LAMPS());
    const inv = file(id).checklist.find((i) => i.type === "INV")!;
    const line = (p: number) => ({ desc: b("LED lamps"), hs: "9405420039", qty: 10, unit: "pcs", unitPrice: p, value: 10 * p, netKg: 5, grossKg: 6, packages: 1, origin: "CN" });
    const send = (p: number, sha: string) => FORM.submitDocument(st, supplier, id, inv.key, { name: "inv.pdf", size: 1000, sha256: sha.repeat(64) }, "link", undefined,
      { number: "INV-1", currency: "USD", total: 10 * p, incoterm: "CIF Saint Petersburg", marks: "GULF / RUSSIA", date: AT, lines: [line(p)] } as never);
    send(5.8, "d");
    const first = st.docs[file(id).checklist.find((i) => i.key === inv.key)!.doc!];
    send(8.5, "e");
    const now = st.docs[file(id).checklist.find((i) => i.key === inv.key)!.doc!];
    expect(versionChanges(first, now)?.en).toBe("unit price 5.80 → 8.50, total 58 → 85");
    // (run K, 10 November: a line's amount corrected on its own, 2,000 × 6.80 printed 16,300, is named as such, never as
    // the sum of the lines, "total 33,700 → 31,000", which the paper never printed)
    const two = (v: number) => ({ ...first, total: 17400 + v, lines: [{ ...line(14.5), qty: 1200, value: 17400 }, { ...line(6.8), qty: 2000, unitPrice: 6.8, value: v }] }) as typeof first;
    expect(versionChanges(two(16300), two(13600))).toEqual({ en: "line 2 amount 16,300 → 13,600" });
    const told = st.notices.filter((x) => x.org === "gorizont" && /corrected/.test(x.title.en));
    expect(told.at(-1)?.title.en).toMatch(/^Commercial invoice corrected · /);
    expect(told.at(-1)?.body.en).toMatch(/: unit price 5\.80 → 8\.50, total 58 → 85$/);
  });

  // Y5 (8 Nov): a truck changed on the way, the CMR's new version naming the new one, read "a new copy, the same details",
  // and the e-mail to the importer was held as a copy
  it("tells what changed when the truck, the flight or the place of loading does", () => {
    const base = { id: "D1", type: "CMR", shipment: "SF-1", number: "NRF-1", packages: 42, grossKg: 4860 } as unknown as Parameters<typeof versionChanges>[0];
    expect(versionChanges({ ...base, plate: "Truck ABC 4417" }, { ...base, plate: "Truck XYZ 9020" })?.en).toBe("truck Truck ABC 4417 → Truck XYZ 9020");
    expect(versionChanges({ ...base, flight: "CL 741" }, { ...base, flight: "CL 743" })?.en).toBe("flight CL 741 → CL 743");
    expect(versionChanges({ ...base, pol: b("Riyadh") }, { ...base, pol: b("Dammam") })?.en).toBe("loaded at Riyadh → Dammam");
    expect(versionChanges({ ...base, plate: "Truck ABC 4417" }, { ...base, plate: "Truck ABC 4417" })).toBeUndefined();
  });
});

// Y1 (8 Nov): an invoice coding its towels 6302.60 against the file's 6302.91 went straight back to the supplier; the
// classification is the importer's and its broker's, so a code that differs is flagged and nothing goes back for it
// (the owner, 8 November). A quantity that differs still goes back, told only its own error.
describe("a code on the invoice that differs from the file's (owner, 8 Nov)", () => {
  const send = (id: string, hs: string, qty: number, sha: string) => {
    const pi = file(id).checklist.find((i) => i.type === "PROFORMA");
    if (pi && !pi.doc) FORM.submitDocument(st, supplier, id, pi.key, { name: "pi.pdf", size: 1000, sha256: "c".repeat(64) }, "link", undefined, PI_LAMPS(qty, 2));
    const inv = file(id).checklist.find((i) => i.type === "INV")!;
    FORM.submitDocument(st, supplier, id, inv.key, { name: "inv.pdf", size: 1000, sha256: sha.repeat(64) }, "link", undefined,
      { number: "INV-1", currency: "USD", total: qty * 2, incoterm: "CIF Saint Petersburg", marks: "GULF / RUSSIA", date: AT,
        lines: [{ desc: b("LED lamps"), hs, qty, unit: "pcs", unitPrice: 2, value: qty * 2, netKg: 5, grossKg: 6, packages: 1, origin: "CN" }] } as never);
    return file(id).checklist.find((i) => i.key === inv.key)!;
  };
  const declared = (id: string) => file(id).checks.find((c) => c.key === "declared")!;

  it("is flagged for the importer and its broker, and the invoice isn't sent back", () => {
    const id = open();
    // (opened with codes only, the file has no quantity: the invoice states its own)
    const qty = file(id).lines[0].qty || 10;
    const inv = send(id, "9405490039", qty, "f");
    expect(inv.state).toBe("checked");
    expect(declared(id)).toMatchObject({ state: "warn", detail: { en: expect.stringMatching(/HS 940542 on the file, 940549 on the commercial invoice/) } });
    // the supplier is shown it on its own invoice, to send a corrected one if the code is its mistake
    expect(ownWarnings(file(id), inv, "ningbo").map((w) => w.en)).toEqual([expect.stringMatching(/HS 940542 on the file, 940549 on the commercial invoice\. If it's a mistake, send a corrected version$/)]);
    // and the importer, or its broker, can ask for a corrected invoice from the flag: it goes back with the difference
    COMMANDS.returnItem(st, imp, id, inv.key, declared(id).detail);
    expect(file(id).checklist.find((i) => i.key === inv.key)).toMatchObject({ state: "needs_correction", reason: { en: expect.stringMatching(/HS 940542 on the file, 940549/) } });
    const screen = fs.readFileSync(path.join(import.meta.dirname, "../../web/src/components/sila/checks.tsx"), "utf8");
    // (one rule for the flags that ask for a corrected copy, engine.ts asksCorrected: a code's, and since manual run E1
    // an invoice's origin)
    expect(asksCorrected(st, declared(id))).toBe(true);
    expect(screen).toMatch(/asksCorrected\(st, c\) && me && me\.ws !== "customs"[^\n]*canReturn/);
  });

  it("a quantity that differs still goes back, told its own error and not the code", () => {
    // (the importer stated the quantity on opening: estimates are compared with nothing)
    const id = open({ codes: undefined, lines: [{ desc: b("LED lamps"), hs: "9405420039", qty: 100, unit: "pcs", unitPrice: 2, value: 200 }] });
    expect(file(id).lines[0]).toMatchObject({ qty: 100 });
    const inv = send(id, "9405490039", 105, "b");
    expect(inv.state).toBe("needs_correction");
    expect(inv.reason?.en).toMatch(/on the file, .* on the commercial invoice/);
    expect(inv.reason?.en).not.toMatch(/HS /);
    expect(declared(id).state).toBe("fail");
    expect(declared(id).detail.en).toMatch(/HS 940542 on the file, 940549/);
  });
});

describe("a file whose title names another document (owner, 7 Nov)", () => {
  it("is said on the form before signing; the same kind of document isn't", () => {
    const sea = { mode: "sea" as const, billKind: "paper" as const };
    expect(wrongTitleWords(sea, "BL", "PROFORMA")?.en).toBe(`This file is titled "Bill of lading", but this is for the proforma invoice. Check you chose the right file.`);
    expect(wrongTitleWords(sea, "SWB", "BL")).toBeUndefined();
    expect(wrongTitleWords(sea, "INV", "INV")).toBeUndefined();
    expect(wrongTitleWords(sea, undefined, "INV")).toBeUndefined();
  });
});

describe("a collection set's cover names where the goods leave from, not where they were made (Y7, 8 Nov)", () => {
  const goods = { en: "Luminaires and lighting fittings" };
  it("Chinese goods from a Dubai stock, by road: from Dubai, made in China", () => {
    const w = setGoods({ goods, post: "pogranichny", origin: { country: "CN", from: "AE", place: { en: "Dubai" } } } as never);
    expect(w.en).toBe("Luminaires and lighting fittings, made in China · Dubai to Pogranichny road crossing");
    expect(w.en).not.toMatch(/China to/);
  });
  it("goods leaving from the country they were made in: that country, nothing more", () => {
    const w = setGoods({ goods, post: "spb", origin: { country: "CN" } } as never);
    expect(w.en).toBe("Luminaires and lighting fittings · China to Big Port of Saint Petersburg");
  });
});

describe("the declaration card once every document is checked (Y7, 8 Nov)", () => {
  it("says it is ready to prepare, not that it starts when every item is checked", () => {
    const id = open();
    expect(declarationCardWords(file(id)).note?.en).toBe("Starts when every checklist item is checked.");
    expect(declarationCardWords(file(id)).label.en).toBe("Not ready");
    for (const i of file(id).checklist) i.state = "checked";
    const w = declarationCardWords(file(id));
    expect(w.label.en).toBe("Ready to prepare");
    expect(w.note?.en).not.toMatch(/Starts when/);
  });
});

describe("the sent line agrees with a document's Arabic name (owner, 8 Nov: «أُرسلت» for a feminine one)", () => {
  it("the invoice (feminine) was «أُرسلت», the proforma's line stays as its name asks", () => {
    const id = open();
    const pi = file(id).checklist.find((i) => i.type === "PROFORMA");
    if (pi && !pi.doc) FORM.submitDocument(st, supplier, id, pi.key, { name: "pi.pdf", size: 1000, sha256: "c".repeat(64) }, "link", undefined, PI_LAMPS());
    const inv = file(id).checklist.find((i) => i.type === "INV")!;
    FORM.submitDocument(st, supplier, id, inv.key, { name: "inv.pdf", size: 1000, sha256: "d".repeat(64) }, "link", undefined,
      { number: "INV-1", currency: "USD", total: 100, incoterm: "CIF Saint Petersburg", marks: "GULF / RUSSIA", lines: [{ desc: b("LED lamps"), hs: "9405420039", qty: 10, unit: "pcs", unitPrice: 10, value: 100, netKg: 5, grossKg: 6, packages: 1, origin: "CN" }] });
    const line = (t: string) => { const i = file(id).checklist.find((x) => x.type === t)!; return askedItemLine(st, file(id), i, st.orgs.ningbo, { open: false, now: Date.parse(AT) }); };
    expect(line("INV")?.en).toMatch(/^Sent /);
  });
});



describe("samples of no commercial value: the supplier's proforma in the invoice's place is the right file (Y8, 8 Nov)", () => {
  it("no wrong-file warning for a proforma there; one for a bill of lading still", () => {
    const ncv = { mode: "air", payment: "ncv" } as never;
    expect(wrongTitleWords(ncv, "PROFORMA", "INV")).toBeUndefined();
    expect(wrongTitleWords(ncv, "AWB", "INV")?.en).toMatch(/^This file is titled "Air waybill", but this is for the proforma invoice \(no commercial value\)/);
    // on a sale, a proforma in the commercial invoice's place is still the wrong file
    expect(wrongTitleWords({ mode: "air", payment: "open" } as never, "PROFORMA", "INV")?.en).toMatch(/but this is for the commercial invoice/);
  });
  it("the packing list's note names the proforma invoice, the file having no commercial invoice", () => {
    expect(packingAskedWords({ payment: "ncv" }).en).toBe("Asked only if the proforma invoice doesn't give each line's packages and weights, and the shipping marks");
    expect(packingAskedWords({ payment: "open" }).en).toMatch(/^Asked only if the commercial invoice/);
  });
});

describe("the supplier arranging the clearance, by the D rule (owner, 8 Nov)", () => {
  it("under DAP and DPU its forwarder clears the goods as a service, the importer staying the importer; under DDP it clears them", () => {
    for (const rule of ["DAP", "DPU"]) {
      expect(supplierClearsWords(rule).en).toBe("Your supplier's forwarder clears the goods for you, and names the broker. You remain the importer and pay the duty");
      expect(supplierClearsWords(rule).en).not.toMatch(/^Delivering under/);
    }
    expect(supplierClearsWords("DDP").en).toBe("Delivering under DDP, it has the goods cleared here through its forwarder, and names the broker");
  });
});

describe("a D-term price's duty and delivery after import come off the customs value when the invoice shows them (owner, 8 Nov)", () => {
  it("DDP: the invoice's EUR 1,200 after import is taken off; stated nothing, the price stands whole", () => {
    const id = open({ incoterm: "DDP Khimki", currency: "EUR" });
    const inv = file(id).checklist.find((i) => i.type === "INV")!;
    FORM.submitDocument(st, supplier, id, inv.key, { name: "inv.pdf", size: 1000, sha256: "d".repeat(64) }, "link", undefined,
      { number: "INV-DDP", currency: "EUR", total: 19680, incoterm: "DDP Khimki", afterImport: 1200, marks: "M", lines: [{ desc: b("LED lamps"), hs: "9405420039", qty: 10, unit: "pcs", unitPrice: 1968, value: 19680, netKg: 5, grossKg: 6, packages: 1, origin: "CN" }] });
    const v = customsValue(st, file(id));
    expect(v.afterImport?.amount).toBe(1200);
    expect(v.rub).toBeCloseTo(v.invoice!.rub - v.afterImport!.rub, 3);
    // the same invoice stating nothing after import: the whole price
    const d = st.docs[file(id).checklist.find((i) => i.type === "INV")!.doc!];
    delete d.afterImport;
    const whole = customsValue(st, file(id));
    expect(whole.afterImport).toBeUndefined();
    expect(whole.rub).toBeCloseTo(whole.invoice!.rub, 3);
  });
  it("on CPT and CIP to a place in the Union, the carriage on from the place of arrival the invoice shows apart; of a freight invoice to there, only the carriage to that place (ТК ЕАЭС ст. 40 п. 1 пп. 4, п. 2 пп. 2; rail through Kazakhstan, 7 December)", () => {
    const lines = [{ desc: b("LED lamps"), hs: "9405420039", qty: 10, unit: "pcs", unitPrice: 100, value: 1000, netKg: 5, grossKg: 6, packages: 1, origin: "CN" }];
    const rail = (incoterm: string, n: string) => {
      const id = open({ mode: "rail", post: "zabaikalsk", incoterm, billKind: undefined });
      FORM.submitDocument(st, supplier, id, file(id).checklist.find((i) => i.type === "INV")!.key, { name: "inv.pdf", size: 1000, sha256: n.repeat(64) }, "link", undefined,
        { number: `INV-${n}`, currency: "USD", total: 1000, incoterm, ...(incoterm.startsWith("CPT") ? { afterImport: 150 } : {}), marks: "M", lines });
      return id;
    };
    // the supplier carries the goods to Moscow: its price, less the carriage on from the border it shows apart
    const cpt = rail("CPT Moscow", "a");
    expect(customsValue(st, file(cpt)).afterImport?.amount).toBe(150);
    // the importer's forwarder carries them to Moscow: of its USD 300, the USD 120 from the border on stays out
    const fca = rail("FCA Chengdu", "c");
    st.docs["DOC-FR-FCA"] = { id: "DOC-FR-FCA", type: "FREIGHT", number: "SP-FR-1", date: "2026-10-01", at: "2026-10-01T09:00:00.000Z", version: 1, fingerprint: "x", source: "link", currency: "USD", total: 300, afterImport: 120 } as never;
    file(fca).docs.push("DOC-FR-FCA");
    expect(customsValue(st, file(fca)).freight).toMatchObject({ state: "in", amount: 180 });
    // shown not apart, the whole freight
    delete st.docs["DOC-FR-FCA"].afterImport;
    expect(customsValue(st, file(fca)).freight.amount).toBe(300);
  });
  it("not on an E or F term, nor CFR or CIF, whose place is the port of arrival, whatever the invoice states", () => {
    const id = open({ incoterm: "CIF Saint Petersburg" });
    const inv = file(id).checklist.find((i) => i.type === "INV")!;
    FORM.submitDocument(st, supplier, id, inv.key, { name: "inv.pdf", size: 1000, sha256: "e".repeat(64) }, "link", undefined,
      { number: "INV-CIF", currency: "USD", total: 1000, incoterm: "CIF Saint Petersburg", afterImport: 100, marks: "M", lines: [{ desc: b("LED lamps"), hs: "9405420039", qty: 10, unit: "pcs", unitPrice: 100, value: 1000, netKg: 5, grossKg: 6, packages: 1, origin: "CN" }] });
    expect(customsValue(st, file(id)).afterImport).toBeUndefined();
  });
});

describe("a collection asking another amount than the invoice is noted for the importer and the seller (owner, 8 Nov, Y7)", () => {
  // (Y7: the draft and the bank's request for acceptance were for USD 29,600 on an invoice of USD 29,800; all ten checks
  // passed and nothing said so)
  const docs = {
    inv: { id: "inv", type: "INV", total: 29800, currency: "USD" },
    boe: { id: "boe", type: "BOE", total: 29600, currency: "USD" },
    boeSame: { id: "boeSame", type: "BOE", total: 29800, currency: "USD" },
    invEur: { id: "invEur", type: "INV", total: 29800, currency: "EUR" },
  } as never;
  const advice = (amount: number, currency = "USD") => ({ amount, currency, at: "2026-11-08T08:00:00.000Z", by: "p" });
  it("the bank's request, else the draft, against the set's invoices: noted when it differs, silent when it agrees", () => {
    expect(askVsInvoice({ docs }, {}, { docs: ["inv", "boe"], advice: advice(29600) })).toEqual({ asked: { en: "USD 29,600", ru: "29\u00a0600\u00a0USD" }, invoiced: { en: "USD 29,800", ru: "29\u00a0800\u00a0USD" } });
    expect(askVsInvoice({ docs }, {}, { docs: ["inv", "boe"] })).toEqual({ asked: { en: "USD 29,600", ru: "29\u00a0600\u00a0USD" }, invoiced: { en: "USD 29,800", ru: "29\u00a0800\u00a0USD" } });
    expect(askVsInvoice({ docs }, {}, { docs: ["inv", "boeSame"], advice: advice(29800) })).toBeUndefined();
    // (another currency, or the seller's new terms, is not a difference this note can state)
    expect(askVsInvoice({ docs }, {}, { docs: ["invEur", "boe"], advice: advice(29600) })).toBeUndefined();
    expect(askVsInvoice({ docs }, {}, { docs: ["inv", "boe"], advice: advice(29600), amended: { amount: 29600 } as never })).toBeUndefined();
  });
  it("a request above the invoice where the charges are the importer's is the bank's charges, not a difference with the seller (manual run E6, F5)", () => {
    // (file A: invoice USD 45,500, the bank's request USD 45,585 with its charges, which the seller's instruction put on
    // the importer; the importer was told to check the difference with the seller)
    const dp = { inv: { id: "inv", type: "INV", total: 45500, currency: "USD" } } as never;
    const drawee = { collectionTerms: { charges: "drawee" } } as never, drawer = { collectionTerms: { charges: "drawer" } } as never;
    expect(askVsInvoice({ docs: dp }, drawee, { docs: ["inv"], advice: advice(45585) })).toBeUndefined();
    // the seller's charges, or less than the invoice: a difference to settle with the seller, as before
    expect(askVsInvoice({ docs: dp }, drawer, { docs: ["inv"], advice: advice(45585) })).toEqual({ asked: { en: "USD 45,585", ru: "45\u00a0585\u00a0USD" }, invoiced: { en: "USD 45,500", ru: "45\u00a0500\u00a0USD" } });
    expect(askVsInvoice({ docs: dp }, drawee, { docs: ["inv"], advice: advice(45000) })).toEqual({ asked: { en: "USD 45,000", ru: "45\u00a0000\u00a0USD" }, invoiced: { en: "USD 45,500", ru: "45\u00a0500\u00a0USD" } });
  });
  it("whose the charges are on a presentation: the seller's instruction, less a waiver on its new terms (manual run E6, F18)", () => {
    const drawee = { collectionTerms: { charges: "drawee" } } as never;
    expect(chargesOnImporter(drawee)).toBe(true);
    expect(chargesOnImporter(drawee, { amended: { waiveCharges: true, at: "2026-11-18T06:00:00.000Z", by: "p" } })).toBe(false);
    expect(chargesOnImporter({ collectionTerms: { charges: "drawer" } } as never)).toBe(false);
  });
  it("the importer is told to settle the difference with its seller before accepting; the seller, what its buyer is asked", () => {
    const d = { asked: { en: "USD 29,600", ru: "29\u00a0600\u00a0USD" }, invoiced: { en: "USD 29,800", ru: "29\u00a0800\u00a0USD" } }, req = { en: "request for acceptance" };
    expect(askVsInvoiceWords(d, req, "Delta Lighting", "importer", true).en).toBe(
      "The invoice is for USD 29,800, the request for acceptance for USD 29,600: check the difference with Delta Lighting before you accept.");
    expect(askVsInvoiceWords(d, req, "Sila Test Bank", "seller", true).en).toBe("Sila Test Bank's request for acceptance is for USD 29,600, your invoice for USD 29,800.");
  });
});

describe("China's big ports by the codes carriers print, by sea; the airports by air (owner, 8 Nov)", () => {
  it("CNTAO, CNXMN, CNDLC and CNSZX on a sea or road document are the ports; on an air waybill, UN/LOCODE's airports", () => {
    for (const [code, port] of [["CNSHA", "Shanghai"], ["CNNGB", "Ningbo"], ["CNTAO", "Qingdao"], ["CNXMN", "Xiamen"], ["CNDLC", "Dalian"], ["CNSZX", "Shenzhen"]]) {
      expect(placeOn(code, false)).toMatchObject({ code, name: port, fn: "s" });
      expect(placeOn(code, true)?.name).toMatch(/Airport|Apt/);
    }
  });
});

describe("A button named after a company wraps on a phone (phone pass, 9 Nov)", () => {
  it("the Good to add ask and the decline-it button may not be wider than their row", () => {
    const src = (f: string) => fs.readFileSync(path.join(import.meta.dirname, "../../web/src/components/sila", f), "utf8");
    // "Ask Foshan Hengli Sanitary Ware Co., Ltd. (Test) for it" was 375 px wide in a 356 px row: shrink-0 kept it whole
    expect(src("checklist.tsx")).toMatch(/askOptional\(me\.actor, s\.id, r\.id\)\} className=\{cx\(btn\.secondary, "max-w-full [^"]*"\)\}/);
    expect(src("party-screen.tsx")).toMatch(/setOpen\(true\)\} className=\{cx\(btn\.secondary, "max-w-full [^"]*"\)\}>\{title\}/);
    expect(src("checklist.tsx")).not.toMatch(/askOptional\(me\.actor, s\.id, r\.id\)\} className=\{cx\(btn\.secondary, "shrink-0/);
    expect(src("party-screen.tsx")).not.toMatch(/className=\{cx\(btn\.secondary, "shrink-0[^"]*"\)\}>\{title\}/);
  });
});

describe("a bank releasing the documents signs to the goods consigned to it too (manual run 16, M164)", () => {
  it("says the goods go with the documents while they are held for it, and only then", () => {
    const s = structuredClone(file(open({ payment: "lc", bank: "severny" })));
    const set = { id: "BDS-T", shipment: s.id, to: "severny", docs: [], acts: [] } as unknown as Parameters<typeof recordActWords>[2];
    const title = (x: typeof s, pick: Parameters<typeof recordActWords>[3]) => recordActWords(st, x, set, pick).signTitle;
    const held = { ...s, bankHold: { bank: "severny" } };
    expect(title(held, "released").en).toMatch(/^.+, with the goods consigned to you: set BDS-T$/);
    // (released already, held for another bank, nothing held, or another act: the act alone)
    expect(title({ ...held, bankHold: { bank: "severny", released: { at: AT, ref: "R1", by: "p-x" } } }, "released").en).not.toMatch(/goods/);
    expect(title({ ...s, bankHold: { bank: "other" } }, "released").en).not.toMatch(/goods/);
    expect(title(s, "released").en).not.toMatch(/goods/);
    expect(title(held, "complying").en).not.toMatch(/goods/);
  });
});

describe("a package count in a weight mismatch, as a count (manual run 29)", () => {
  it("names one package in the singular, in English and in Arabic", () => {
    const doc = (type: "PROFORMA" | "PL", packages: number) => ({ id: type, type, number: "X", packages, grossKg: 0 }) as unknown as Parameters<typeof weightMismatch>[1][number];
    const said = weightMismatch({ mode: "air", billKind: undefined } as never, [doc("PROFORMA", 2), doc("PL", 1)]);
    expect(said.en).toMatch(/states 1 package\./);
    expect(said.en).not.toMatch(/\b1 packages/);
  });

  it("writes the difference in kilograms as Russian writes a number (the desk read «Разница: 1,240 кг больше»)", () => {
    const doc = (type: "CMR" | "INV" | "PL", grossKg: number) => ({ id: type, type, number: "X", grossKg }) as unknown as Parameters<typeof weightMismatch>[1][number];
    const said = weightMismatch({ mode: "road", billKind: undefined } as never, [doc("CMR", 23_140), doc("INV", 21_900), doc("PL", 21_900)]);
    expect(said.ru).toMatch(/Разница: 1\s240 кг больше/);
  });
});

describe("packages and their kind, as a count (manual run 29)", () => {
  it("says one carton as one package, the kind named after the count", () => {
    expect(packagesIn(1, "CT", "en")).toBe("1 package (cartons)");
    expect(packagesIn(2, "CT", "en")).toBe("2 packages (cartons)");
    // (no kind on the packing list: the number alone, under its column's heading)
    expect(packagesIn(2, undefined, "en")).toBe("2");
  });
});


describe("the file's code a document's line takes, one rule for the form and the server (manual run E1)", () => {
  it("a further line printed under the heading the file codes one way only takes that code; a line of Russia's own, or another heading, none", () => {
    // (manual run E1: the file had one line of tiles, 6907211000; the invoice two, both printed 690721. The form named
    // the file's code under line 1 and asked line 2 for Russia's twelve digits, though the server gave it the file's)
    expect(fileCodeAt(["6907211000"], ["6907211000"], 1, "690721")).toBe("6907211000");
    expect(fileCodeAt(["6907211000"], ["6907211000"], 0, "690721")).toBe("6907211000");
    expect(fileCodeAt(["6907211000"], ["6907211000"], 1, "690722")).toBeUndefined();
    // (two codes under the heading: the file doesn't code it one way, so none)
    expect(fileCodeAt(["6907211000", "6907219999"], ["6907211000"], 1, "690721")).toBeUndefined();
    // the form and the server read it from the one function
    const form = fs.readFileSync(path.join(import.meta.dirname, "../../web/src/components/sila/entry.tsx"), "utf8");
    const server = fs.readFileSync(path.join(import.meta.dirname, "../../web/src/lib/sila/actions.ts"), "utf8");
    expect(form).toMatch(/fileCodeAt\(fileCodes, codes, i, l\.hs\)/);
    expect(server).toMatch(/fileCodeAt\(fileCodes, codes, i, l\.hs\)/);
  });
});

describe("a document sent back for correction after its deadline isn't late on that deadline (manual run E1)", () => {
  it("returned after it fell due: no deadline left, neither overdue nor due soon; returned before: its deadline stands", () => {
    const now = Date.parse("2026-11-17T09:00:00.000Z");
    const it = { key: "INV", type: "INV", state: "needs_correction", dueAt: "2026-10-28T20:59:00.000Z", returnedAt: "2026-11-17T08:00:00.000Z" } as never as ChecklistItem;
    // (manual run E1: "Due 28 Oct 2026 · 20 days ago" under the invoice the broker returned that morning)
    expect([dueOf(it), isOverdue(it, now), isDueSoon(it, now)]).toEqual([undefined, false, false]);
    const early = { ...it, returnedAt: "2026-10-20T08:00:00.000Z" } as ChecklistItem;
    expect([dueOf(early), isOverdue(early, now)]).toEqual(["2026-10-28T20:59:00.000Z", true]);
    // (one still to send keeps it, as ever)
    expect(isOverdue({ ...it, state: "to_submit", returnedAt: undefined } as ChecklistItem, now)).toBe(true);
    // the row on the file reads it from there, and the sender's own row says no deadline for it
    const row = fs.readFileSync(path.join(import.meta.dirname, "../../web/src/components/sila/checklist.tsx"), "utf8");
    expect(row).toMatch(/: dueOf\(it\) \? <span/);
    expect(askedDueWords(st, st.shipments[0], it, now)).toBeUndefined();
  });
  it("a warning its document was sent back for is said once, as the reason (manual run E1)", () => {
    // (the supplier's row read "Italy on the invoice, Spain when the file was opened" and, under it, "Oazis Customs
    // Clearance asked for the correction: Italy on the invoice, Spain when the file was opened")
    const detail = { en: "Italy on the invoice, Spain when the file was opened" };
    const checks = [{ key: "origin", label: { en: "Origin agrees" }, state: "warn" as const, docs: ["D1"], detail }];
    const checklist = [{ key: "INV", type: "INV", owner: "ningbo", doc: "D1" }] as never as ChecklistItem[];
    const sent = { doc: "D1", owner: "ningbo", state: "checked" as const, reason: undefined };
    expect(ownWarnings({ checks, checklist }, sent, "ningbo").map((w) => w.en)).toEqual(["Italy on the invoice, Spain when the file was opened. If it's a mistake, send a corrected version"]);
    const back = { ...sent, state: "needs_correction" as const, reason: detail };
    expect(ownWarnings({ checks, checklist }, back, "ningbo")).toEqual([]);
  });
});

describe("declining a shipment says whom it tells (manual run E2)", () => {
  beforeEach(() => { resetEnv(); setEnv({ sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });
  it("under a title that names only the file, the line names the importer; under an appointment's, which names it, \"it\"", () => {
    const shipment = { importer: "gorizont", file: "SF-26-01025" }, appointment = { importer: "gorizont" };
    const gorizont = st.orgs.gorizont.short;
    for (const lang of ["en"] as const) {
      expect(brokerDeclineTitle(st, shipment)[lang]).not.toContain(gorizont[lang]);
      expect(brokerDeclineLine(st, shipment)[lang]).toContain(gorizont[lang]);
      expect(brokerDeclineTitle(st, appointment)[lang]).toContain(gorizont[lang]);
    }
    expect(brokerDeclineLine(st, shipment).en).toBe(`${gorizont.en} is told, and chooses another broker for it.`);
  });
});

describe("an order the supplier declined (manual run E2)", () => {
  beforeEach(() => { resetEnv(); setEnv({ sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });
  it("its step stays open with no day of its own: the day is the acceptance's, never the decline's", async () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: ["8414510000"], share: false, payment: "open", billKind: "swb" })) as string;
    const order = () => stepsOf(st.shipments.find((x) => x.id === id)!, Date.parse(AT)).find((x) => x.key === "order")!;
    COMMANDS.answerOrder(st, supplier, id, false, "Our line is booked until February");
    expect(order().state).toBe("now");
    expect(order().when).toBeUndefined();
    // and the supplier, out of the deal, asks no one for a document on the file (its link offered "Request a document")
    const s = st.shipments.find((x) => x.id === id)!;
    expect(canAskDocument(st, s, supplier)).toBe(false);
    expect(canAskDocument(st, s, imp)).toBe(true);
    expect(() => COMMANDS.askDocument(st, supplier, id, "PL", "gorizont")).toThrow(/Only a company on the file/);
  });
});

describe("a forwarder the supplier handed its documents to, while they wait for its proforma invoice (manual run E2)", () => {
  beforeEach(() => { resetEnv(); setEnv({ sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });
  it("its part isn't done: it reads that its documents are asked once the proforma is in, never that everything asked of it is in", () => {
    const id = open();
    COMMANDS.answerOrder(st, supplier, id, true);
    COMMANDS.handOver(st, supplier, id, { name: "Ningbo Harbour Forwarding", email: "ops@ningbo-harbour.example", country: "CN" });
    const s = file(id), fwd = s.handedTo![0].to;
    // (open account: the supplier's documents but the proforma wait for it, bank.ts proformaPending)
    expect(s.checklist.some((i) => handOf(s, i)?.to === fwd && heldForProforma(s, i))).toBe(true);
    expect(partDone(s, fwd)).toBe(false);
    const me = meOf(fwd) as unknown as Parameters<typeof planFor>[1];
    const p = planFor(me.st.shipments.find((x) => x.id === id)!, me, Date.parse(AT), words as never);
    expect([p.tone, p.title]).toEqual(["wait", "Waiting for Ningbo Everbright Lighting's proforma invoice"]);
    expect(p.body).toBe("The deal comes first. You are then asked for the documents it handed you to send for it.");
    expect(heldOn(st, s, fwd)).toBe("proforma");
  });
  it("its e-mails: told what they wait for, then asked for them once the proforma is in; the supplier told it sends them", () => {
    const id = open();
    COMMANDS.answerOrder(st, supplier, id, true);
    st.mails.length = 0;
    COMMANDS.handOver(st, supplier, id, { name: "Ningbo Harbour Forwarding", email: "ops@ningbo-harbour.example", country: "CN" });
    const fwd = file(id).handedTo![0].to;
    const to = (org: string) => st.mails.filter((m) => m.shipment === id && m.to === org).map((m) => [m.kind, m.subject.en, m.body?.en, (m.lines ?? []).map((l) => l.en)]);
    // (it read "0 documents to send for it", with the goods it names below said again)
    expect(to(fwd)).toEqual([["update", `Ningbo Everbright Lighting asks you to send its documents · ${id}`, "You are asked for them once its proforma invoice is in.", []]]);
    st.mails.length = 0;
    const pi = file(id).checklist.find((i) => i.type === "PROFORMA")!;
    FORM.submitDocument(st, supplier, id, pi.key, { name: "pi.pdf", size: 1000, sha256: "c".repeat(64) }, "link", undefined, PI_LAMPS());
    // (it heard nothing, and the supplier was asked for the four it handed over: the packing list with the invoice)
    const docs = ["Commercial invoice", "Packing list", "Sea waybill", "Insurance certificate"];
    expect(to(fwd)).toEqual([["documents_asked", `Ningbo Everbright Lighting asks you to send its documents · ${id}`, "4 documents to send for it, as it gives them to you.", docs]]);
    // (the supplier works in Sila: told on its desk)
    expect(st.notices.filter((n) => n.org === "ningbo" && n.shipment === id && n.title.en.startsWith("Gorizont Trade has your proforma")).map((n) => n.body.en))
      .toEqual([expect.stringMatching(/^Ningbo Harbour Forwarding sends 4 documents for you, as you give them to it\. Commercial invoice/)]);
  });
});

describe("a count on the broker's desk agrees with its label (audit R2-102)", () => {
  it("in Russian the label takes the count's case and number, in lower case after it", () => {
    expect([1, 3, 5].map((n) => countLabel("label.declarationsSigned", n).ru)).toEqual(["декларация подписана", "декларации подписаны", "деклараций подписано"]);
    expect([1, 2].map((n) => countLabel("label.filesToFix", n).en)).toEqual(["file to fix", "files to fix"]);
    expect([oweLabel(3).ru, unreadLabel(5).ru].map((x) => x?.[0])).toEqual(["д", "н"]);
  });
});
