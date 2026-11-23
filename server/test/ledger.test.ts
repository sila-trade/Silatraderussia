import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { canonical, eventHash, GENESIS, inclusionPath, merkleRoot, rowDigest, verifyBundle, verifyChain, verifyInclusion, type EventBody, type ProofBundle } from "@ledger/index";
import { execute, parseArgs, type Caller } from "../src/core/execute";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { buildBatch, proofsForFile } from "../src/ledger/batch";
import { checkLedger } from "../src/ledger/check";
import { freshDb } from "./db";

installServerEnv();

describe("canonical JSON (RFC 8785)", () => {
  it("sorts keys by UTF-16 code units, drops undefined, prints numbers as ECMAScript does", () => {
    expect(canonical({ b: 1, a: [true, null, "x"], c: undefined })).toBe('{"a":[true,null,"x"],"b":1}');
    // RFC 8785 §3.2.3's own example of property sorting
    const rfc = { "\u20ac": "Euro Sign", "\r": "Carriage Return", "\ufb33": "Hebrew Letter Dalet With Dagesh", "1": "One", "\ud83d\ude00": "Emoji: Grinning Face", "\u0080": "Control", "\u00f6": "Latin Small Letter O With Diaeresis" };
    const text = canonical(rfc);
    const at = ["\r", "1", "\u0080", "\u00f6", "\u20ac", "\ud83d\ude00", "\ufb33"].map((k) => text.indexOf(`${JSON.stringify(k)}:`));
    expect(at.every((x) => x >= 0) && at.every((x, i) => i === 0 || x > at[i - 1])).toBe(true);
    expect(canonical([1e21, 1e-7, -0, 0.1 + 0.2, 333333333.3333333])).toBe("[1e+21,1e-7,0,0.30000000000000004,333333333.3333333]");
    expect(canonical({ x: [undefined] })).toBe('{"x":[null]}');
  });
  it("refuses what JSON can't hold", () => {
    expect(() => canonical(Number.NaN)).toThrow();
    expect(() => canonical({ a: Infinity })).toThrow();
    expect(() => canonical("\ud800")).toThrow();
    expect(() => canonical({ f: () => 1 })).toThrow();
  });
  it("hashes the same value the same however its keys were ordered, and tags keep kinds apart", () => {
    expect(eventHash({ a: 1, b: { c: 2, d: 3 } })).toBe(eventHash({ b: { d: 3, c: 2 }, a: 1 }));
    expect(eventHash({ a: 1 })).not.toBe(rowDigest({ a: 1 }));
  });
});

describe("Merkle trees (RFC 6962 / 9162)", () => {
  // Certificate Transparency's reference vectors: the leaves' data and the root of the first n of them
  const DATA = ["", "00", "10", "2021", "3031", "40414243", "5051525354555657", "606162636465666768696a6b6c6d6e6f"];
  const ROOTS = [
    "6e340b9cffb37a989ca544e6bb780a2c78901d3fb33738768511a30617afa01d",
    "fac54203e7cc696cf0dfcb42c92a1d9dbaf70ad9e621f4bd8d98662f00e3c125",
    "aeb6bcfe274b70a14fb067a5e5578264db0fa9b51af5e0ba159158f329e06e77",
    "d37ee418976dd95753c1c73862b9398fa2a2cf9b4ff0fdfe8b30cd95209614b7",
    "4e3bbb1f7b478dcfe71fb631631519a3bca12c9aefca1612bfce4c13a86264d4",
    "76e67dadbcdf1e10e1b74ddc608abd2f98dfb16fbce75277b5232a127f2087ef",
    "ddb89be403809e325750d3d263cd78929c2942b7942a34b77e122c9594a74c8c",
    "5dc9da79a70659a9ad559cb701ded9a2ab9d823aad2f4960cfe370eff4604328",
  ];
  it("gives Certificate Transparency's roots", () => {
    for (let n = 1; n <= 8; n++) expect([n, merkleRoot(DATA.slice(0, n))]).toEqual([n, ROOTS[n - 1]]);
    expect(merkleRoot([])).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  });
  it("proves every leaf of every tree up to 70 leaves, and nothing else", () => {
    const leaves = Array.from({ length: 70 }, (_, i) => eventHash({ i }));
    for (let n = 1; n <= 70; n++) {
      const t = leaves.slice(0, n), root = merkleRoot(t);
      for (let i = 0; i < n; i++) {
        const path = inclusionPath(t, i);
        expect(verifyInclusion(t[i], i, n, path, root)).toBe(true);
        if (n > 1) {
          expect(verifyInclusion(t[i], (i + 1) % n, n, path, root)).toBe(false);
          expect(verifyInclusion(t[(i + 1) % n], i, n, path, root)).toBe(false);
          if (path.length) expect(verifyInclusion(t[i], i, n, [...path.slice(0, -1), GENESIS], root)).toBe(false);
        }
      }
    }
  });
});

describe("the ledger in the database", () => {
  let pool: Pool, close: () => Promise<void>;
  const pdf = Buffer.from("%PDF-1.7\n% ledger test\n%%EOF\n");
  const sha = "c".repeat(64);
  const link: Caller = { kind: "link", requestId: "REQ-t", shipment: "SF-26-0412", actor: { org: "ningbo", person: "p-chen" } };
  beforeAll(async () => {
    ({ pool, close } = await freshDb());
    installServerEnv();
    loadTariffFile(tariffPath());
    await loadScenario(pool, "demo");
  });
  afterAll(async () => { await close(); });

  it("starts every history with what the scenario loaded", async () => {
    const r = await checkLedger(pool);
    expect(r.problems).toEqual([]);
    expect(r.chains).toBeGreaterThan(10);
    const first = (await pool.query<{ n: number; prev: string; cmd: string }>("select n, prev, cmd from ledger_events where chain = 'file:SF-26-0412'")).rows;
    expect(first).toEqual([{ n: 1, prev: GENESIS, cmd: "import" }]);
  });

  it("records a change as the next event in the file's history, with the document's file", async () => {
    const args = parseArgs("submitDocument", ["SF-26-0412", "INV", { name: "inv.pdf", size: pdf.length, sha256: sha }, "link", null, { number: "NB-INV-LEDGER-1", currency: "USD", lines: [{ desc: { en: "LED lamps", ar: "مصابيح LED" }, hs: "9405420039", qty: 100, unit: "pcs", unitPrice: 2, value: 200, netKg: 0, grossKg: 0, packages: 0, origin: "CN" }] }], link).args;
    await execute(pool, link, "submitDocument", args, "ledger-k1");
    const evs = (await pool.query<{ hash: string; body: EventBody }>("select hash, body from ledger_events where chain = 'file:SF-26-0412' order by n")).rows;
    expect(evs.length).toBe(2);
    expect(evs[1].body).toMatchObject({ n: 2, prev: evs[0].hash, cmd: "submitDocument", by: { org: "ningbo", person: "p-chen", via: "link" } });
    expect(evs[1].body.docs).toEqual([expect.objectContaining({ type: "INV", fp: sha })]);
    expect(verifyChain(evs).ok).toBe(true);
    // the row it left behind is what the event says
    const doc = (await pool.query<{ data: unknown }>("select data from docs where blob = $1", [sha])).rows[0].data;
    expect(evs[1].body.rows.find((r) => r.t === "docs")?.d).toBe(rowDigest(doc));
  });

  it("batches the waiting events and proves the file's event to anyone, offline", async () => {
    const b = await buildBatch(pool);
    expect(b).toMatchObject({ n: 1, prev: GENESIS });
    expect(await buildBatch(pool)).toBeNull();
    const [p] = await proofsForFile(pool, sha);
    const bundle = p as ProofBundle;
    expect(bundle.batch.root).toBe(b!.root);
    expect(verifyBundle(bundle, sha).map((c) => [c.key, c.ok])).toEqual([["file", true], ["event", true], ["batch", true], ["anchor", null]]);
    // a changed event, a wrong file or a forged path fails
    const forged = structuredClone(bundle); forged.event.body.docs[0].type = "PL";
    expect(verifyBundle(forged, sha).find((c) => c.key === "event")!.ok).toBe(false);
    expect(verifyBundle(bundle, "d".repeat(64)).find((c) => c.key === "file")!.ok).toBe(false);
    const bad = structuredClone(bundle); bad.inclusion.index = (bad.inclusion.index + 1) % bad.inclusion.size;
    expect(verifyBundle(bad).find((c) => c.key === "batch")!.ok).toBe(false);
  });

  it("chains batches, each new one linking to the root before", async () => {
    const args = parseArgs("addDocument", ["SF-26-0412", "NOTE", null, { number: "NB-NOTE-LEDGER" }], link).args;
    await execute(pool, link, "addDocument", args, "ledger-k2");
    const b2 = await buildBatch(pool);
    const b1 = (await pool.query<{ root: string }>("select root from ledger_batches where n = 1")).rows[0];
    expect(b2).toMatchObject({ n: 2, prev: b1.root });
    expect(b2!.size).toBe(Number((await pool.query<{ c: string }>("select count(*) as c from ledger_events where batch = 2")).rows[0].c));
    expect((await checkLedger(pool)).problems).toEqual([]);
  });

  it("checks a row against its latest event across histories, whichever history sorts first", async () => {
    // the appointment came in with Sila's import (org:sila); Gorizont changes it later, in its own history (org:gorizont)
    const gorizont: Caller = { kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "t", ws: "trade", actor: { org: "gorizont", person: "p-sokolova" } };
    const shared = (await pool.query<{ on: boolean }>("select (data->>'shareWithCustoms')::boolean as on from mandates where id = 'MDT-GORIZONT-TPARTNER'")).rows[0].on;
    await execute(pool, gorizont, "setMandateSharing", ["MDT-GORIZONT-TPARTNER", !shared], "ledger-k3");
    const chains = (await pool.query<{ chain: string }>("select distinct chain from ledger_events e, jsonb_array_elements(e.body->'rows') r where r->>'id' = 'MDT-GORIZONT-TPARTNER'")).rows.map((r) => r.chain).sort();
    expect(chains).toEqual(["org:gorizont", "org:sila"]);
    expect((await checkLedger(pool)).problems).toEqual([]);
  });

  it("refuses to change or remove an event or a batch, and finds a row changed behind the rules' back", async () => {
    await expect(pool.query("update ledger_events set body = jsonb_set(body, '{cmd}', '\"x\"') where seq = 1")).rejects.toThrow(/append-only/);
    await expect(pool.query("delete from ledger_events where seq = 1")).rejects.toThrow(/append-only/);
    await expect(pool.query("update ledger_events set batch = 9 where seq = 1")).rejects.toThrow(/append-only/);
    await expect(pool.query("update ledger_batches set root = $1 where n = 1", [GENESIS])).rejects.toThrow(/append-only/);
    await pool.query("update docs set data = jsonb_set(data, '{number}', '\"NB-INV-EDITED\"') where blob = $1", [sha]);
    const r = await checkLedger(pool);
    expect(r.problems).toEqual([expect.objectContaining({ kind: "row", why: "changed since its last recorded event" })]);
  });
});
