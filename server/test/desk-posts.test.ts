import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { resetEnv, setEnv } from "@core/env";
import { agencyFiles, agencyLive } from "@core/agency";
import { isOpenForCustoms, sharedAt } from "@core/brief";
import { POSTS } from "@core/catalog";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { execute, type Caller } from "../src/core/execute";
import { loadScenario } from "../src/core/fixtures";
import { lookupFiles, moreFiles, postCounts, projection, type Viewer } from "../src/core/projection";
import { fillAgenciesLive } from "../src/ops/columns";
import { freshDb } from "./db";
import { deltaHolds } from "./delta";

// A customs or agency desk reads the files at the posts it shows and its person's own, not every file sent in
// (core/projection.ts, deskPosts); it is told how many open files each post has, as its desk counts them; a number is
// found at any post, on what the desk sees of a file; a change at another post comes to it as nothing.

let pool: Pool, close: () => Promise<void>;
const officer = (person: string, post?: string): Viewer => ({ kind: "seat", ws: "customs", org: "fts", person, ...(post ? { post } : {}) });
const ids = (st: State) => st.shipments.map((s) => s.id).sort();
const at = (st: State, ...posts: string[]) => st.shipments.filter((s) => posts.includes(s.post)).map((s) => s.id).sort();
let every: State;

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  // (the agencies' desks: built for later, off in the MVP: env.ts)
  setEnv({ agencies: true });
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
  // the pre-arrival desk (no post): every post's files
  every = await projection(pool, officer("p-ivanova"));
  expect(new Set(every.shipments.map((s) => s.post)).size).toBeGreaterThan(2);
});
afterAll(async () => { await close(); });

describe("a file off the desk once it is done or its goods are in (the owner, 1 November)", () => {
  it("leaves the count when marked released, or when its arrival date has passed, as the desk's own rule does", async () => {
    const v = officer("p-petrov", "spb");
    const count = async (post: string) => (await postCounts(pool, v))![post] ?? 0;
    const f = every.shipments.find((s) => isOpenForCustoms(s) && !!s.eta)!;
    const n = await count(f.post);
    // marked released with the button (declaration.release, its state left at filed)
    await pool.query(`update shipments set data = jsonb_set(data, '{declaration,release}', $2::jsonb) where id = $1`, [f.id, JSON.stringify({ on: "2026-10-01T00:00:00.000Z", by: "p-x", org: "x", at: "2026-10-01T00:00:00.000Z" })]);
    expect(await count(f.post)).toBe(n - 1);
    expect(isOpenForCustoms({ ...f, declaration: { ...f.declaration, release: { on: "2026-10-01T00:00:00.000Z", by: "p-x", org: "x", at: "2026-10-01T00:00:00.000Z" } } })).toBe(false);
    await pool.query(`update shipments set data = data #- '{declaration,release}' where id = $1`, [f.id]);
    expect(await count(f.post)).toBe(n);
    // its goods in: off the pre-arrival desk, declared or not
    const eta = (await pool.query<{ eta: Date }>("select eta from shipments where id = $1", [f.id])).rows[0].eta;
    await pool.query("update shipments set eta = now() - interval '3 days' where id = $1", [f.id]);
    expect(await count(f.post)).toBe(n - 1);
    expect(isOpenForCustoms({ ...f, eta: new Date(Date.now() - 3 * 86_400_000).toISOString() })).toBe(false);
    await pool.query("update shipments set eta = $2 where id = $1", [f.id, eta]);
  });
});

describe("a desk read by its posts", () => {
  it("reads its own post's files; another post's when its desk shows it, or one asked for by name", async () => {
    const petrov = officer("p-petrov", "spb");
    expect(ids(await projection(pool, petrov))).toEqual(at(every, "spb"));
    expect(ids(await projection(pool, petrov, { posts: ["airport"] }))).toEqual(at(every, "spb", "airport"));
    expect(ids(await projection(pool, petrov, { posts: ["all"] }))).toEqual(ids(every));
    const away = every.shipments.find((s) => s.post === "airport")!;
    expect(ids(await projection(pool, petrov, { files: [away.id] }))).toEqual([...at(every, "spb"), away.id].sort());
    // (the files themselves read as the pre-arrival desk reads them)
    const own = (await projection(pool, petrov)).shipments;
    expect(own).toEqual(every.shipments.filter((s) => s.post === "spb"));
  });

  it("the pre-arrival desk reads the post it picks; any read a page of files, those changed last, asked ones besides (AR-03, PP-08)", async () => {
    const ivanova = officer("p-ivanova");
    expect(ids(await projection(pool, ivanova, { posts: ["airport"] }))).toEqual(at(every, "airport"));
    expect(ids(await projection(pool, ivanova, { posts: ["all"] }))).toEqual(ids(every));
    // (a page of 3 here: the demo has fewer files than a page)
    const last = (await pool.query<{ id: string }>("select id from shipments where id = any($1) order by updated_at desc, id limit 3", [ids(every)])).rows.map((r) => r.id);
    const first = every.shipments.find((s) => !last.includes(s.id))!.id;
    expect(ids(await projection(pool, ivanova, { upTo: 3 }))).toEqual([...last].sort());
    expect(ids(await projection(pool, ivanova, { upTo: 3, files: [first] }))).toEqual([...last, first].sort());
    expect(await moreFiles(pool, ivanova, { upTo: 3 })).toBe(every.shipments.length - 3);
    expect(await moreFiles(pool, ivanova, { upTo: every.shipments.length })).toBe(0);
  });

  it("counts each post's open files as customs' desk and each agency's desk count them", async () => {
    const counts = (await postCounts(pool, officer("p-petrov", "spb")))!;
    for (const p of Object.keys(POSTS)) expect(counts[p] ?? 0, `customs at ${p}`).toBe(sharedAt(every, p).filter(isOpenForCustoms).length);
    for (const [org, person] of [["rsn", "p-belova"], ["rpn", "p-smirnova"]]) {
      const v: Viewer = { kind: "seat", ws: "agency", org, person };
      const st = await projection(pool, v), o = st.orgs[org];
      const n = (await postCounts(pool, v))!;
      // (Rosselkhoznadzor has the demo's plant and animal goods; none of its files carries goods Rospotrebnadzor registers)
      if (org === "rsn") expect(agencyFiles(st, o).length, org).toBeGreaterThan(0);
      for (const p of Object.keys(POSTS)) expect(n[p] ?? 0, `${org} at ${p}`).toBe(agencyFiles(st, o).filter((s) => s.post === p && agencyLive(s, o)).length);
    }
  });

  it("writes on start the agencies still acting on files saved before the column", async () => {
    const before = (await pool.query<{ id: string; a: string[] }>("select id, agencies_live as a from shipments order by id")).rows;
    expect(before.some((r) => r.a.length)).toBe(true);
    await pool.query("update shipments set agencies_live = null where cardinality(agency_orgs) > 0");
    expect(await fillAgenciesLive(pool)).toBeGreaterThan(0);
    expect((await pool.query("select id, agencies_live as a from shipments order by id")).rows).toEqual(before);
  });

  it("finds a number at any post, on what the desk sees of a file only", async () => {
    const petrov = officer("p-petrov", "spb");
    const away = every.shipments.find((s) => s.post !== "spb" && (s.refs.bl || s.refs.awb || s.refs.cmr))!;
    const ref = (away.refs.bl ?? away.refs.awb ?? away.refs.cmr)!;
    expect(await lookupFiles(pool, petrov, ref.toLowerCase().replace(/\s/g, ""))).toContain(away.id);
    expect(await lookupFiles(pool, petrov, ` ${ref} `)).toContain(away.id);
    // a document on a file sent in that customs doesn't see: its number finds nothing
    const importer = await projection(pool, { kind: "seat", ws: "trade", org: every.shipments.find((s) => s.post === "spb")!.importer, person: "p-sokolova" });
    const kept = importer.shipments.filter((s) => every.shipments.some((x) => x.id === s.id)).flatMap((s) => s.docs.map((d) => ({ s, d: importer.docs[d] })))
      .find(({ s, d }) => d?.number && d.number.length > 4 && !every.docs[d.id] && !every.shipments.find((x) => x.id === s.id)!.docs.some((y) => every.docs[y]?.number?.toLowerCase().includes(d.number.toLowerCase()))
        && ![s.id, ...Object.values(s.refs)].some((r) => typeof r === "string" && r.toLowerCase().includes(d.number.toLowerCase())));
    expect(kept, "a document customs doesn't see").toBeDefined();
    expect(await lookupFiles(pool, officer("p-ivanova"), kept!.d.number)).not.toContain(kept!.s.id);
  });

  it("brings a change to a file at another post to the desk as nothing, and to the post's own desk as the file", async () => {
    const away = every.shipments.find((s) => s.post === "airport" && !s.customs.reviewed && isOpenForCustoms(s))!;
    const by: Caller = { kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "t", ws: "customs", actor: { org: "fts", person: "p-airport" } };
    await deltaHolds(pool, [officer("p-petrov", "spb"), officer("p-airport", "airport"), officer("p-ivanova")], () => execute(pool, by, "markReviewed", [away.id], "desk-posts-1"));
  });
});
