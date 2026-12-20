import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { partnersOf, runChecks } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { closeDeletes } from "@core/policy";
import { viewFor } from "@core/view";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { execute, type Caller } from "../src/core/execute";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { projection } from "../src/core/projection";
import { checkLedger } from "../src/ledger/check";
import { restorePartners } from "../src/ops/restore-partners";
import { freshDb } from "./db";
import { withProducts } from "./products";

// Deleting a file: by the importer (or the broker who opened it), before the declaration, never with an eBL's title on
// it. Everything on the file goes, for everyone, and nothing it alone used is left on the server; the company's papers,
// the signatures and the ledger stay.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, supplier = { org: "ningbo", person: "p-chen" };
const file = (st: State, id: string) => st.shipments.find((s) => s.id === id)!;
const item = (st: State, id: string, t: string) => file(st, id).checklist.find((i) => i.type === t)!;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.repeat(64).slice(0, 64) });
// a file the importer opened, its broker asked and not yet answering: what the importer puts on it has gone to nobody
const MINE = { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB Ningbo", codes: ["9403301100"], share: false, payment: "open", broker: "tpartner" };
const mine = (st: State) => COMMANDS.createShipment(st, imp, withProducts(MINE) as never) as string;

describe("deleting a file, in the rules", () => {
  let st: State;
  beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
  beforeEach(() => { resetEnv(); setEnv({ fabricate: false }); st = seed(AT); });

  it("takes the file with its documents, links, messages, e-mails and notices; the company's papers stay", () => {
    const id = mine(st);
    FORM.submitDocument(st, imp, id, item(st, id, "INV").key, pdf("a"), "member", undefined, { number: "NB-INV-26-0091", currency: "USD" });
    COMMANDS.sendMessage(st, imp, "tpartner", { en: "The invoice is in" }, id);
    const papers = st.papers.filter((p) => p.org === "gorizont").map((p) => p.doc).filter(Boolean);
    const docs = file(st, id).docs.filter((d) => st.docs[d]?.source !== "papers");
    expect(docs.length).toBeGreaterThan(0);
    expect(st.mails.some((m) => m.shipment === id) || st.requests.some((r) => r.shipment === id)).toBe(true);
    const out = COMMANDS.deleteShipment(st, imp, id) as { docs: string[]; files: string[]; mails: string[] };
    expect(st.shipments.some((s) => s.id === id)).toBe(false);
    for (const d of docs) expect(st.docs[d]).toBeUndefined();
    for (const d of papers) expect(st.docs[d!]).toBeDefined();
    expect(st.requests.some((r) => r.shipment === id)).toBe(false);
    expect(st.messages.some((m) => m.shipment === id)).toBe(false);
    expect(st.mails.some((m) => m.shipment === id)).toBe(false);
    expect(st.notices.some((n) => n.href.includes(`id=${id}`))).toBe(false);
    expect(out.files).toContain(pdf("a").sha256);
    // the broker, working in Sila, is told it is gone, without a link to it
    expect(st.notices.find((n) => n.org === "tpartner" && n.title.en === `${id} was deleted`)?.href).toBe("/broker/");
    expect(st.audit.some((x) => x.what.en === `Deleted ${id}` && x.org === "gorizont")).toBe(true);
  });

  it("a later file whose check named it is checked again without it: an invoice number no longer used twice", () => {
    const id = mine(st);
    const later = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB Ningbo", codes: ["9403301100"], share: false, payment: "open" }) as never) as string;
    const inv = { number: "NB-INV-26-0091", currency: "USD" };
    FORM.submitDocument(st, imp, id, item(st, id, "INV").key, pdf("a"), "member", undefined, inv);
    FORM.submitDocument(st, supplier, later, item(st, later, "INV").key, pdf("b"), "link", undefined, inv);
    const dup = () => file(st, later).checks.find((c) => c.key === "duplicate");
    expect(dup()).toMatchObject({ state: "fail" });
    expect(dup()!.detail.en).toContain(id);
    COMMANDS.deleteShipment(st, imp, id);
    expect(dup()?.state ?? "pass").toBe("pass");
  });

  it("so is one whose check named a file since cancelled: a cancelled file's numbers count no more", () => {
    const id = "SF-26-0412";
    const later = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB Ningbo", codes: ["9403301100"], share: false, payment: "open" }) as never) as string;
    const inv = { number: "NB-INV-26-0091", currency: "USD" };
    FORM.submitDocument(st, supplier, id, item(st, id, "INV").key, pdf("a"), "link", undefined, inv);
    FORM.submitDocument(st, supplier, later, item(st, later, "INV").key, pdf("b"), "link", undefined, inv);
    const dup = () => file(st, later).checks.find((c) => c.key === "duplicate");
    expect(dup()).toMatchObject({ state: "fail" });
    COMMANDS.cancelShipment(st, imp, id, "The order was cancelled");
    expect(dup()?.state ?? "pass").toBe("pass");
  });

  it("leaves its companies on each other's accounts: the importer's supplier and broker stay in its lists", () => {
    const id = "SF-26-0412", s = file(st, id);
    const on = [s.importer, s.exporter, s.broker].filter((x): x is string => !!x);
    COMMANDS.deleteShipment(st, imp, id);
    expect(st.shipments.some((x) => x.id === id)).toBe(false);
    for (const o of on) for (const x of on.filter((y) => y !== o)) expect(partnersOf(st, o).has(x)).toBe(true);
    // (customs and the agencies aren't trading partners)
    expect(st.orgs.gorizont.partners).not.toContain("fts");
  });

  it("closing the file (one action, the owner, 1 November): deleted while nobody else has worked on it, else cancelled", () => {
    const id = "SF-26-0412";
    expect(closeDeletes(st, file(st, id), imp)).toBe(true);
    // the supplier sending a document into it is someone else working on it
    const sent = structuredClone(st);
    FORM.submitDocument(sent, supplier, id, item(sent, id, "INV").key, pdf("c"), "link", undefined, { number: "NB-INV-26-0092", currency: "USD" });
    expect(closeDeletes(sent, file(sent, id), imp)).toBe(false);
    // and the server keeps it so: the file is the supplier's record too (RA-147)
    expect(() => COMMANDS.deleteShipment(sent, imp, id)).toThrow(expect.objectContaining({ code: "documents_in" }));
    // as in the view of a broker that opened its client's file and doesn't see what the client signed into it (RA-147)
    const own = structuredClone(st);
    const broker = { org: "tpartner", person: "p-kozlova" };
    const b = COMMANDS.createShipment(own, broker, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB Ningbo", codes: ["9403301100"], share: false, payment: "open", billKind: "swb", importer: "gorizont" }) as never) as string;
    expect(closeDeletes(viewFor(own, "tpartner"), file(viewFor(own, "tpartner"), b), broker)).toBe(true);
    FORM.submitDocument(own, imp, b, file(own, b).checklist.find((i) => i.type === "PROFORMA")!.key, pdf("e"), "member", undefined, { number: "PI-1", date: "2026-08-21" });
    expect(closeDeletes(viewFor(own, "tpartner"), file(viewFor(own, "tpartner"), b), broker)).toBe(false);
    // so is the supplier answering the order
    const answered = structuredClone(st);
    file(answered, id).order = { org: "ningbo", answer: "accepted", at: AT, by: "p-chen" };
    expect(closeDeletes(answered, file(answered, id), imp)).toBe(false);
    // the advance it paid abroad is the importer's and its bank's under currency control: cancelling never asks what
    // became of it, and keeps it on record where the importer says it (173-ФЗ ст. 19 ч. 1 п. 2; the owner, CF-09)
    file(answered, id).advanceSent = { on: AT, at: AT, by: imp.person };
    const unsaid = structuredClone(answered);
    COMMANDS.cancelShipment(unsaid, imp, id, "Order fell through");
    expect(file(unsaid, id).paidOutcome).toBeUndefined();
    COMMANDS.cancelShipment(answered, imp, id, "Order fell through", { kind: "refunded", on: "2026-10-05", amount: 12000 });
    expect(file(answered, id).paidOutcome).toMatchObject({ kind: "refunded", on: "2026-10-05", amount: 12000 });
    expect(file(answered, id).events.some((e) => /^Оплата за товары ушла за рубеж: платеж возвращен .+ \(173-ФЗ ст\. 19 ч\. 1 п\. 2\)$/.test(e.action.ru ?? ""))).toBe(true);
    // a file the supplier has sent into: the seeded SF-26-0418 (Jebel Ali's documents in it) closes by being cancelled
    expect(closeDeletes(st, file(st, "SF-26-0418"), imp)).toBe(false);
    // never one already cancelled, nor anyone but who changes the file
    expect(closeDeletes(st, file(st, id), supplier)).toBe(false);
    COMMANDS.cancelShipment(st, imp, id, "Opened twice");
    expect(closeDeletes(st, file(st, id), imp)).toBe(false);
  });

  it("is the importer's, or the opening broker's, and only before the declaration", () => {
    expect(() => COMMANDS.deleteShipment(st, supplier, "SF-26-0412")).toThrow(expect.objectContaining({ code: "not_importer" }));
    expect(() => COMMANDS.deleteShipment(st, { org: "fts", person: "p-petrov" }, "SF-26-0412")).toThrow(expect.objectContaining({ code: "not_for_this_workspace" }));
    const s = file(st, "SF-26-0412");
    s.declaration.state = "approved";
    expect(() => COMMANDS.deleteShipment(st, imp, s.id)).toThrow(expect.objectContaining({ code: "declared" }));
    expect(st.shipments.some((x) => x.id === s.id)).toBe(true);
  });

  it("clears the reuse it caused: a later file's papers no longer count as used", () => {
    const id = mine(st);
    FORM.submitDocument(st, imp, id, item(st, id, "INV").key, pdf("b"), "member", undefined, { number: "NB-INV-26-0091", currency: "USD" });
    const later = structuredClone(file(st, id));
    Object.assign(later, { id: "SF-26-9996", createdAt: new Date(Date.parse(file(st, id).createdAt) + 864e5).toISOString() });
    later.checks = runChecks(st, later);
    st.shipments.push(later);
    expect(later.checks.find((c) => c.key === "duplicate")?.state).toBe("fail");
    // the later file holds its own copy of the paper (its own document, the same number)
    const inv = later.checklist.find((i) => i.type === "INV")!;
    st.docs["DOC-LATER-INV"] = { ...st.docs[inv.doc!], id: "DOC-LATER-INV", shipment: later.id };
    inv.doc = "DOC-LATER-INV";
    COMMANDS.deleteShipment(st, imp, id);
    expect(file(st, later.id).checks.find((c) => c.key === "duplicate")?.state).toBe("pass");
  });

  it("cancelling the earlier file clears the reuse too: a cancelled file's papers don't count as used", () => {
    const id = "SF-26-0412";
    FORM.submitDocument(st, supplier, id, item(st, id, "INV").key, pdf("b"), "link", undefined, { number: "NB-INV-26-0091", currency: "USD" });
    const later = structuredClone(file(st, id));
    Object.assign(later, { id: "SF-26-9995", createdAt: new Date(Date.parse(file(st, id).createdAt) + 864e5).toISOString() });
    const inv = later.checklist.find((i) => i.type === "INV")!;
    st.docs["DOC-LATER-INV2"] = { ...st.docs[inv.doc!], id: "DOC-LATER-INV2", shipment: later.id };
    inv.doc = "DOC-LATER-INV2";
    later.checks = runChecks(st, later);
    st.shipments.push(later);
    expect(later.checks.find((c) => c.key === "duplicate")?.state).toBe("fail");
    COMMANDS.cancelShipment(st, imp, id, "Opened in error");
    expect(file(st, later.id).checks.find((c) => c.key === "duplicate")?.state).toBe("pass");
  });
});

describe("clearing every file, in a sandbox", () => {
  let st: State;
  const sila = { org: "sila", person: "p-grigorieva" };
  beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
  beforeEach(() => { resetEnv(); setEnv({ fabricate: false }); st = seed(AT); });

  it("is Sila's staff's, only in a sandbox, with a reason", () => {
    expect(() => COMMANDS.clearFiles(st, sila, "Starting over")).toThrow(expect.objectContaining({ code: "not_sandbox" }));
    setEnv({ sandbox: true });
    expect(() => COMMANDS.clearFiles(st, imp, "Starting over")).toThrow(expect.objectContaining({ code: "not_for_this_workspace" }));
    expect(() => COMMANDS.clearFiles(st, sila, "  ")).toThrow(expect.objectContaining({ code: "no_reason" }));
    expect(st.shipments.length).toBeGreaterThan(0);
  });

  it("takes every file, those whose documents went out too; companies, people and papers stay, each company told once", () => {
    setEnv({ sandbox: true });
    const n = st.shipments.length, orgs = Object.keys(st.orgs).length, people = Object.keys(st.people).length;
    const papers = st.papers.map((p) => p.doc).filter((d): d is string => !!d);
    // one a deletion refuses: its documents reached customs
    expect(() => COMMANDS.deleteShipment(structuredClone(st), imp, "SF-26-0418")).toThrow(expect.objectContaining({ code: "documents_out" }));
    const out = COMMANDS.clearFiles(st, sila, "Starting over under the fixed workflow") as { docs: string[]; files: string[]; mails: string[] };
    expect(st.shipments).toEqual([]);
    expect(st.requests).toEqual([]);
    expect(st.reviews).toEqual([]);
    expect(st.bankSets ?? []).toEqual([]);
    expect(st.messages.filter((m) => m.shipment)).toEqual([]);
    expect(st.mails.filter((m) => m.shipment)).toEqual([]);
    expect(Object.values(st.docs).filter((d) => d.shipment)).toEqual([]);
    expect(out.docs.length).toBeGreaterThan(0);
    for (const d of papers) expect(st.docs[d]).toBeDefined();
    expect(Object.keys(st.orgs).length).toBe(orgs);
    expect(Object.keys(st.people).length).toBe(people);
    const told = st.notices.filter((x) => x.title.en === "Every shipment file was cleared" && x.org === "gorizont");
    expect(told.length).toBe(1);
    expect(told[0].body.en).toBe("Sila cleared every shipment file: Starting over under the fixed workflow");
    expect(st.audit.some((x) => x.what.en === `Cleared every shipment file (${n}): Starting over under the fixed workflow`)).toBe(true);
  });
});

describe("deleting a file, on the server", () => {
  let pool: Pool, close: () => Promise<void>;
  const seat = (org: string, person: string): Caller => ({ kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "test", ws: "trade", actor: { org, person } });
  const link = (shipment: string, org: string, person: string): Caller => ({ kind: "link", requestId: `REQ-${org}`, shipment, actor: { org, person } });
  beforeAll(async () => {
    resetEnv();
    ({ pool, close } = await freshDb());
    installServerEnv();
    loadTariffFile(tariffPath());
    await loadScenario(pool, "demo", { at: AT });
  });
  afterAll(async () => { await close(); });

  it("leaves nothing of it behind but its history in the ledger and its signatures", async () => {
    const sha = "c".repeat(64);
    // a stored file, read once, only this file's
    await pool.query("insert into blobs (sha256, size, mime, created_by) values ($1, 3, 'application/pdf', 'gorizont')", [sha]);
    await pool.query("insert into blob_chunks (sha256, seq, bytes) values ($1, 0, $2)", [sha, Buffer.from("pdf")]);
    await pool.query("insert into blob_uploads (sha256, by) values ($1, 'gorizont')", [sha]);
    // a file the supplier has sent a document into: the supplier can't delete it, nor the importer, who closes it instead
    // and it is cancelled (RA-147, the owner's rule of 1 November)
    const other = "d".repeat(64);
    await pool.query("insert into blobs (sha256, size, mime, created_by) values ($1, 3, 'application/pdf', 'ningbo')", [other]);
    await pool.query("insert into blob_chunks (sha256, seq, bytes) values ($1, 0, $2)", [other, Buffer.from("pdf")]);
    await pool.query("insert into blob_uploads (sha256, by) values ($1, 'ningbo')", [other]);
    const sent = "SF-26-0412", sentKey = (await pool.query<{ data: { checklist: { type: string; key: string }[] } }>("select data from shipments where id = $1", [sent])).rows[0].data.checklist.find((i) => i.type === "INV")!.key;
    await execute(pool, link(sent, "ningbo", "p-chen"), "submitDocument", [sent, sentKey, { name: "inv.pdf", size: 3, sha256: other }, "link", undefined, { number: "NB-INV-26-0091", currency: "USD", lines: [{ desc: { en: "LED lamps" }, hs: "9405420039", qty: 100, unit: "pcs", unitPrice: 2, value: 200, netKg: 0, grossKg: 0, packages: 0, origin: "CN" }] }], "d0");
    await expect(execute(pool, link(sent, "ningbo", "p-chen"), "deleteShipment", [sent], "d3")).rejects.toMatchObject({ status: 409, refused: "not_importer" });
    await expect(execute(pool, seat("gorizont", "p-sokolova"), "deleteShipment", [sent], "d3b")).rejects.toMatchObject({ status: 409, refused: "documents_in" });
    // a file only the importer has worked on: deleted, with everything on it
    const id = (await execute(pool, seat("gorizont", "p-sokolova"), "createShipment", [withProducts(MINE)], "d0b")).result as string;
    const key = (await pool.query<{ data: { checklist: { type: string; key: string }[] } }>("select data from shipments where id = $1", [id])).rows[0].data.checklist.find((i) => i.type === "INV")!.key;
    await execute(pool, seat("gorizont", "p-sokolova"), "submitDocument", [id, key, { name: "inv.pdf", size: 3, sha256: sha }, "member", undefined, { number: "NB-INV-26-0091", currency: "USD", payBank: "Bank of Ningbo", payBic: "BKNBCN2N", payAccount: "6222021001234567890", lines: [{ desc: { en: "LED lamps" }, hs: "9405420039", qty: 100, unit: "pcs", unitPrice: 2, value: 200, netKg: 0, grossKg: 0, packages: 0, origin: "CN" }] }], "d1");
    const doc = (await pool.query<{ id: string }>("select id from docs where shipment = $1 and type = 'INV'", [id])).rows[0].id;
    await pool.query("insert into readings (id, sha256, type, reader, doc) values (gen_random_uuid(), $1, 'INV', 'rules', $2)", [sha, doc]);
    await execute(pool, seat("gorizont", "p-sokolova"), "sendMessage", ["tpartner", { en: "The invoice is in" }, id], "d2");
    const ledgerBefore = Number((await pool.query("select count(*) from ledger_events")).rows[0].count);
    await execute(pool, seat("gorizont", "p-sokolova"), "deleteShipment", [id], "d4");

    const count = async (sql: string, ...p: unknown[]) => Number((await pool.query(sql, p)).rows[0].count);
    expect(await count("select count(*) from shipments where id = $1", id)).toBe(0);
    expect(await count("select count(*) from docs where shipment = $1", id)).toBe(0);
    expect(await count("select count(*) from requests where shipment = $1", id)).toBe(0);
    expect(await count("select count(*) from reviews where shipment = $1", id)).toBe(0);
    expect(await count("select count(*) from bank_sets where shipment = $1", id)).toBe(0);
    expect(await count("select count(*) from messages where shipment = $1", id)).toBe(0);
    expect(await count("select count(*) from mails where shipment = $1", id)).toBe(0);
    expect(await count("select count(*) from notices where data->>'href' like '%id=' || $1 || '%'", id)).toBe(0);
    expect(await count("select count(*) from blobs where sha256 = $1", sha)).toBe(0);
    expect(await count("select count(*) from blob_chunks where sha256 = $1", sha)).toBe(0);
    expect(await count("select count(*) from readings where sha256 = $1", sha)).toBe(0);
    // the company's papers stay, and the ledger keeps the history, the deletion included
    expect(await count("select count(*) from papers where org = 'gorizont'")).toBeGreaterThan(0);
    expect(await count("select count(*) from ledger_events")).toBeGreaterThan(ledgerBefore);
  });

  it("clears every file in a sandbox, leaving the companies, their papers and the ledger", async () => {
    const count = async (sql: string, ...p: unknown[]) => Number((await pool.query(sql, p)).rows[0].count);
    const admin: Caller = { kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "test", ws: "admin", actor: { org: "sila", person: "p-grigorieva" } };
    expect(await count("select count(*) from shipments")).toBeGreaterThan(0);
    await expect(execute(pool, admin, "clearFiles", ["Starting over"], "c1")).rejects.toMatchObject({ status: 409, refused: "not_sandbox" });
    setEnv({ sandbox: true });
    try {
      const orgs = await count("select count(*) from orgs"), ledger = await count("select count(*) from ledger_events");
      await execute(pool, admin, "clearFiles", ["Starting over"], "c2");
      for (const t of ["shipments", "requests", "reviews", "bank_sets"]) expect(await count(`select count(*) from ${t}`)).toBe(0);
      expect(await count("select count(*) from docs where shipment is not null")).toBe(0);
      expect(await count("select count(*) from mails where shipment is not null")).toBe(0);
      expect(await count("select count(*) from messages where shipment is not null")).toBe(0);
      expect(await count("select count(*) from notices where data->>'href' like '%id=SF-%'")).toBe(0);
      expect(await count("select count(*) from orgs")).toBe(orgs);
      expect(await count("select count(*) from papers where org = 'gorizont'")).toBeGreaterThan(0);
      expect(await count("select count(*) from ledger_events")).toBeGreaterThan(ledger);
      // each company still has the ones it worked with: the importer its supplier and broker, in its own state only
      const gorizont = await projection(pool, { kind: "seat", ws: "trade", org: "gorizont", person: "p-sokolova" });
      expect(gorizont.shipments).toEqual([]);
      expect(gorizont.orgs.gorizont.partners).toEqual(expect.arrayContaining(["ningbo", "tpartner"]));
      expect(gorizont.orgs.ningbo).toBeDefined();
      expect(gorizont.orgs.ningbo.partners).toBeUndefined();
      const broker = await projection(pool, { kind: "seat", ws: "broker", org: "tpartner", person: "p-orlov" });
      expect(broker.orgs.gorizont?.partners).toBeUndefined();
      // the companies keep each other through the rules: every company row still matches its ledger
      expect((await checkLedger(pool)).problems.filter((x) => x.where.startsWith("orgs:"))).toEqual([]);
      // files cleared before Sila kept partners: Sila's admin finds them again in the commands that changed each file,
      // each company changed recorded in the ledger, so the ledger still matches the data
      await pool.query("update orgs set data = data - 'partners'");
      const partners = async () => (await pool.query<{ p: string[] }>("select array(select jsonb_array_elements_text(data->'partners')) as p from orgs where id = 'gorizont'")).rows[0].p;
      const preview = await restorePartners(pool, { by: { org: "sila", person: "p-grigorieva" }, preview: true });
      expect(preview.orgs.find((o) => o.id === "gorizont")?.added).toEqual(expect.arrayContaining(["ningbo", "tpartner"]));
      expect(await partners()).toEqual([]);
      const done = await restorePartners(pool, { by: { org: "sila", person: "p-grigorieva" } });
      expect(done.events).toBeGreaterThan(0);
      expect(await partners()).toEqual(expect.arrayContaining(["ningbo", "tpartner"]));
      expect(await partners()).not.toContain("fts");
      // (the wipe above is outside the rules on purpose; every company the restore changed matches its ledger again)
      const changed = new Set(done.orgs.map((o) => `orgs:${o.id}`));
      expect((await checkLedger(pool)).problems.filter((x) => changed.has(x.where))).toEqual([]);
      // run again, it adds nothing
      expect((await restorePartners(pool, { by: { org: "sila", person: "p-grigorieva" } })).orgs).toEqual([]);
    } finally { setEnv({ sandbox: false }); }
  });
});
