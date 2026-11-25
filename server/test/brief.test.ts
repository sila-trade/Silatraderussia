import { createHash } from "node:crypto";
import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { PDFDocument } from "pdf-lib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import type { Brief } from "@core/types";
import { buildApp } from "../src/app";
import { createSession } from "../src/auth/sessions";
import { readBlob } from "../src/core/blobs";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { projection } from "../src/core/projection";
import { loadConfig } from "../src/config";
import { makeBriefs } from "../src/ops/briefs";
import { freshDb } from "./db";

// Each post's integrity brief for the month just ended, made by Sila in the daily round without anyone asking: counted
// from the files shared with the post during the month, kept once as a PDF with its fingerprint (in the ledger), the
// post's head told; only the head (and Sila) can open it, and anyone holding the PDF can check it.

let pool: Pool, close: () => Promise<void>, app: FastifyInstance;
const config = loadConfig();
const publish: { orgs: string[]; shipments: string[] }[] = [];

async function sessionOf(person: string) {
  const user = (await pool.query<{ id: string }>("insert into users (email, name, email_verified_at) values ($1, $1, now()) returning id", [`${person}@brief.example`])).rows[0].id;
  await pool.query("update people set user_id = $1 where id = $2", [user, person]);
  return (await createSession(pool, user, { mfaDone: true, person })).token;
}
const get = (url: string, token?: string) => app.inject({ method: "GET", url, ...(token ? { cookies: { sila_session: token } } : {}) });

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
  app = await buildApp(config, pool);
});
afterAll(async () => { await app.close(); await close(); });

describe("the monthly integrity brief", () => {
  let month = "", brief: Brief, now = 0;

  it("is made for each post with a head at the start of the next month, from the files shared with it during the month", async () => {
    // the month most of Saint Petersburg's shared files were shared in, in Moscow time, and a morning early in the next
    const r = await pool.query<{ m: string; n: string }>(`select to_char((data->'customs'->>'sharedAt')::timestamptz at time zone 'Europe/Moscow', 'YYYY-MM') as m, count(*) as n
      from shipments where shared and post = 'spb' and not cancelled group by 1 order by 2 desc, 1 desc limit 1`);
    month = r.rows[0].m;
    const [y, m] = month.split("-").map(Number);
    now = Date.parse(`${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, "0")}-01T07:30:00+03:00`);
    const made = await makeBriefs(pool, { publicUrl: "https://sila.example", seal: null, now }, (c) => publish.push(c));
    const id = `BRF-SPB-${month}`;
    expect(made).toContain(id);
    brief = (await pool.query<{ data: Brief }>("select data from briefs where id = $1", [id])).rows[0].data;
    expect(brief).toMatchObject({ post: "spb", month });
    expect(brief.figures.files).toBe(Number(r.rows[0].n));
    // the PDF is kept with the fingerprint the record names, and carries the brief
    const file = await readBlob(pool, brief.pdf.sha256);
    expect(createHash("sha256").update(file!.bytes).digest("hex")).toBe(brief.pdf.sha256);
    const pdf = await PDFDocument.load(file!.bytes);
    expect(pdf.getPageCount()).toBe(brief.pdf.pages);
    expect(pdf.getTitle()).toContain(id);
    if (process.env.PDF_OUT) (await import("node:fs")).writeFileSync(`${process.env.PDF_OUT}.brief.pdf`, file!.bytes);
    // in the ledger, the head told (the day's e-mail carries it), and the screens told
    expect((await pool.query("select 1 from ledger_events where cmd = 'recordBrief'")).rowCount).toBeGreaterThan(0);
    const told = await pool.query<{ person: string }>("select person from notices where data->'title'->>'en' like 'Integrity brief%' and post = 'spb'");
    expect(told.rows.map((x) => x.person)).toEqual(["p-petrov"]);
    expect(publish.some((c) => c.orgs.includes("fts"))).toBe(true);
  });

  it("is made only for a post that had files shared with it that month, and has a head to send it to", async () => {
    const posts = (await pool.query<{ post: string }>("select post from briefs")).rows.map((r) => r.post);
    const shared = (await pool.query<{ post: string }>(`select distinct post from shipments where shared and not cancelled
      and to_char((data->'customs'->>'sharedAt')::timestamptz at time zone 'Europe/Moscow', 'YYYY-MM') = $1
      and post in (select p.data->>'post' from people p join orgs o on o.id = p.org
        where o.kind = 'customs' and (p.data->>'admin')::boolean and p.data->>'left' is null)`, [month])).rows.map((r) => r.post);
    expect(posts.sort()).toEqual(shared.sort());
    // a year on, a month nothing was shared in: no brief anywhere
    expect(await makeBriefs(pool, { publicUrl: "https://sila.example", seal: null, now: now + 366 * 86_400_000 }, () => {})).toEqual([]);
  });

  it("is made once: the next rounds that month leave it as it is", async () => {
    const before = (await pool.query("select id, version from briefs order by id")).rows;
    expect(await makeBriefs(pool, { publicUrl: "https://sila.example", seal: null, now: now + 3 * 3_600_000 }, () => {})).toEqual([]);
    expect((await pool.query("select id, version from briefs order by id")).rows).toEqual(before);
  });

  it("is the post's head's and Sila's alone", async () => {
    const head = await sessionOf("p-petrov");
    const r = await get(`/api/briefs/${brief.id}/pdf`, head);
    expect(r.statusCode).toBe(200);
    expect(r.headers["x-sila-sha256"]).toBe(brief.pdf.sha256);
    expect(createHash("sha256").update(r.rawPayload).digest("hex")).toBe(brief.pdf.sha256);
    // an officer at the post, the desk's officer, another post's head, a trader: not theirs
    for (const p of ["p-vasiliev", "p-ivanova", "p-novorossiysk", "p-somchai"]) expect((await get(`/api/briefs/${brief.id}/pdf`, await sessionOf(p))).statusCode).toBe(404);
    expect((await get(`/api/briefs/${brief.id}/pdf`)).statusCode).toBe(401);
    // and the state each of them loads carries it or not the same way
    expect((await projection(pool, { kind: "seat", ws: "customs", org: "fts", person: "p-petrov", post: "spb" })).briefs?.map((x) => x.id)).toContain(brief.id);
    expect((await projection(pool, { kind: "seat", ws: "customs", org: "fts", person: "p-vasiliev", post: "spb" })).briefs ?? []).toEqual([]);
    expect((await projection(pool, { kind: "seat", ws: "customs", org: "fts", person: "p-novorossiysk", post: "novorossiysk" })).briefs?.map((x) => x.post).every((p) => p === "novorossiysk")).toBe(true);
  });

  it("is verifiable by its fingerprint: which post and month it is, not its figures", async () => {
    const v = (await get(`/api/verify?q=${brief.pdf.sha256}`)).json();
    expect(v).toEqual({ by: "brief", brief: { id: brief.id, post: "spb", month, pages: brief.pdf.pages, at: brief.at } });
  });
});
