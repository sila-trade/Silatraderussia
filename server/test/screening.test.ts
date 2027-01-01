import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { resetEnv } from "@core/env";
import { kybStatus } from "@core/kyb";
import type { Org, State } from "@core/types";
import { Bus, type Change } from "../src/http/bus";
import { buildApp } from "../src/app";
import { loadConfig } from "../src/config";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { importTariff } from "../src/reference/tariff";
import { parseUN } from "../src/screening/lists";
import { Index, nameMatch, skeleton, words } from "../src/screening/match";
import { refreshLists, screenAgainst, screenDue, screeningFrom, type ScreeningCtx } from "../src/screening/screening";
import type { Getter } from "../src/lib/get";
import { wipeKcUsers } from "../src/auth/kc-admin";
import { browsers } from "./browser";
import { freshDb, lastSignCode } from "./db";
import { innOf, ogrnOf } from "./numbers";

// Sanctions screening (research/18 §6): the UN Security Council's list as the Council publishes it (entries cut from the
// real file; Russia's own lists are read in screening-russia.test.ts), every company that trades on Sila and the people who sign for them screened against them, and a possible
// match raised once for Sila's reviewer to decide.

const PW = "fixture-password-2026";
const FX = path.join(__dirname, "fixtures", "sanctions");
const xml = (id: string) => fs.readFileSync(path.join(FX, `${id}.xml`), "utf8");
let app: FastifyInstance, pool: Pool, close: () => Promise<void>;
const quiet = { info: () => {}, warn: () => {} };
// the jobs tell the app what they changed, as main.ts wires them
const bus = new Bus(), heard = (c: Change) => bus.publish(c);
/** the mirror, as a stand-in: each list's file, or what a test puts in its place */
const served: Record<string, string> = {};
const mirror: Getter = async (url) => {
  const file = path.basename(new URL(url).pathname), id = file.replace(/\.xml$/, "");
  return { status: 200, body: Buffer.from(served[id] ?? xml(id)), type: "application/xml", url };
};
const config = loadConfig({ ...process.env, SCREENING: "on", SANCTIONS_MIRROR: "http://mirror.test/lists" });
let ctx: ScreeningCtx;

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  // as the server does when it starts: the tariff the rules read is the active version in the reference tables
  await importTariff(pool, tariffPath());
  await wipeKcUsers(config);
  await loadScenario(pool, "demo", { password: PW, config });
  // (the mechanism, on the Council's list; Russia's own are read in screening-russia.test.ts)
  screenAgainst(["un"]);
  ctx = screeningFrom(config, mirror)!;
  app = await buildApp(config, pool, bus, null, null, ctx);
});
afterAll(async () => { await app.close(); await close(); });

class Browser extends browsers(() => app, { password: PW, code: () => lastSignCode(pool) }) {
  async state() { return (await this.call("GET", "/api/state")).json().state as State; }
}

describe("the list, as its body publishes it", () => {
  it("reads the UN list: who, every strong name, the original script, the kind", () => {
    const un = parseUN(xml("un"));
    expect(un.published).toMatch(/^2026-10-03T/);
    expect(un.entries.find((e) => e.ref === "IQi.001")).toMatchObject({ kind: "person", names: expect.arrayContaining(["SADDAM HUSSEIN AL-TIKRITI", "صدام حسين التكريتي"]) });
    expect(un.entries.find((e) => e.ref === "QDe.005")).toMatchObject({ kind: "entity", programs: ["Al-Qaida"] });
    // the UN marks some aliases low quality: too broad to screen on
    const low = [...xml("un").matchAll(/<QUALITY>Low<\/QUALITY>\s*<ALIAS_NAME>([^<]+)</g)].map((m) => m[1]);
    expect(low.length).toBeGreaterThan(0);
    for (const n of low) expect(un.entries.flatMap((e) => e.names)).not.toContain(n);
  });
});

describe("matching a name", () => {
  const index = new Index([{ list: "un", entries: parseUN(xml("un")).entries }]);
  it("finds a listed name under another transliteration, word order or legal form", () => {
    expect(skeleton("muhammad")).toBe(skeleton("mohammed"));
    expect(skeleton("usama")).toBe(skeleton("osama"));
    // different names, not spellings of one
    expect(skeleton("hassan")).not.toBe(skeleton("hussein"));
    // each match says which words matched, and how: no score
    expect(index.screen({ kind: "person", name: "Ayman Al Zawahari" })[0]).toMatchObject({ list: "un", ref: "QDi.006", unmatched: { ours: [], listed: [] } });
    expect(nameMatch("person", words("Mohammed Al-Zawahiri"), words("Muhammad Zawahiri"))?.words).toEqual([{ ours: "zawahiri", listed: "zawahiri", how: "same" }, { ours: "mohammed", listed: "muhammad", how: "spelling" }]);
    expect(index.screen({ kind: "person", name: "Al-Zawahiri Ayman" }).map((h) => h.ref)).toContain("QDi.006");
    expect(index.screen({ kind: "person", name: "صدام حسين التكريتي" })[0]).toMatchObject({ ref: "IQi.001", unmatched: { ours: [], listed: [] } });
    expect(index.screen({ kind: "company", name: "Al-Rasheed Trust" })[0]).toMatchObject({ ref: "QDe.005" });
  });
  it("doesn't match on legal forms, common company words, or a person's single name", () => {
    expect(words("Gorizont Trade LLC")).toEqual(["gorizont", "trade"]);
    expect(nameMatch("company", words("General Trading Company"), words("General Trading Est."))).toBeNull();
    expect(index.screen({ kind: "company", name: "Gorizont Trade LLC" })).toEqual([]);
    expect(index.screen({ kind: "person", name: "Usama" })).toEqual([]);
    // one letter apart is another name, never a near spelling: Khalid isn't Khalil, Hassan isn't Hassen
    expect(nameMatch("person", words("Khalid Al-Qahtani"), words("Qahtan KHALIL"))).toBeNull();
    // a person: the longer name at most half as long again (two words don't make a four-word name)
    expect(nameMatch("person", words("Ali Hassan"), words("Ali Hassan Mahmoud Saleh"))).toBeNull();
    expect(nameMatch("person", words("Ali Hassan"), words("Ali Hassan Mahmoud"))).not.toBeNull();
    // a listed person's name isn't a company's
    expect(index.screen({ kind: "company", name: "Usama bin Ladin" })).toEqual([]);
  });
});

describe("screening on Sila", () => {
  const admin = new Browser();
  const imp = new Browser();
  beforeAll(async () => { await admin.login("a.grigorieva@sila.ru"); await imp.login("e.sokolova@gorizont-trade.ru"); });

  it("fetches the lists, and screens every company and signatory against them", async () => {
    expect(await refreshLists(pool, ctx, quiet, false, heard)).toEqual({ changed: ["un"], failed: [] });
    const lists = (await pool.query("select id, entries, published from sanction_lists order by id")).rows;
    expect(lists).toEqual([{ id: "un", entries: 3, published: expect.stringMatching(/^2026-10-03/) }]);
    // not due again until a day has passed
    expect(await refreshLists(pool, ctx, quiet, false, heard)).toEqual({ changed: [], failed: [] });
    const run = await screenDue(pool, quiet, heard);
    const companies = Number((await pool.query("select count(*) from orgs where kind in ('trading', 'broker', 'carrier', 'bank')")).rows[0].count);
    expect(run.screened).toBeGreaterThan(companies);
    expect(run.raised).toBe(0);
    // and nobody again until something changes
    expect(await screenDue(pool, quiet, heard)).toEqual({ screened: 0, raised: 0 });
    // every viewer sees which lists, and when the companies in view were screened
    const st = await imp.state();
    expect(st.screening?.lists.map((l) => l.id)).toEqual(["un"]);
    expect(st.screening?.orgs.gorizont).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("a company registering is screened onto the evidence Sila's reviewer decides on", async () => {
    const reg = (name: string, email: string) => new Browser().call("POST", "/api/auth/register", { consent: true, kind: "trading", company: { name, cr: ogrnOf(email.length * 100 + 77), city: "Moscow", email: `info@${email}`, customsCode: innOf(100000 + email.length) }, person: { name: "Galina Sokolova", role: "Owner", email: `owner@${email}` }, password: "a-long-new-password-1" });
    expect((await reg("Al Rasheed Trust Co.", "rasheed.example")).statusCode).toBe(201);
    expect((await reg("Blue Pearl Foodstuff", "bluepearl.example")).statusCode).toBe(201);
    // until the screening has run, the reviewer sees that it hasn't
    const before = await admin.state();
    expect(before.verifications.find((v) => before.orgs[v.org]?.name.en === "Blue Pearl Foodstuff")!.evidence.find((e) => e.label.en === "Sanctions lists")).toMatchObject({ ok: null, note: { en: "Not screened yet" } });
    expect((await screenDue(pool, quiet, heard)).raised).toBe(1);
    const st = await admin.state();
    const line = (name: string) => st.verifications.find((v) => st.orgs[v.org]?.name.en === name)!.evidence.find((e) => e.label.en === "Sanctions lists");
    expect(line("Al Rasheed Trust Co.")).toMatchObject({ ok: false, note: { en: expect.stringMatching(/^Possible match with (AL RASHID TRUST|Al-Rasheed Trust|Al Rasheed Trust) on the UN Security Council list \(QDe\.005\)/) } });
    expect(line("Blue Pearl Foodstuff")).toMatchObject({ ok: true, note: { en: "No match on the lists" } });
  });

  it("a supplier the importer adds is monitored: a possible match goes to the reviewer alone, holds nothing, and is raised once", async () => {
    const org = (await imp.cmd("inviteOrg", ["Al Amin Welfare Trust", "PK", "office@alamin.example", "exporter"])).json().result as string;
    let o = (await admin.state()).orgs[org];
    // its three checks wait for what it gives
    expect(Object.values(o.kyb!.checks).map((c) => c.state)).toEqual(["missing", "missing", "missing"]);
    expect((await screenDue(pool, quiet, heard)).raised).toBe(1);
    o = (await admin.state()).orgs[org];
    const alert = o.kyb!.alerts[0];
    expect(alert).toMatchObject({ kind: "sanctions", state: "open", text: { en: expect.stringMatching(/^Possible match with (Al Amin Welfare Trust|AL RASHID TRUST) on the /) } });
    expect(alert.matches!.map((m) => `${m.list}:${m.ref}`)).toEqual(["un:QDe.005"]);
    expect(kybStatus(o)).not.toBe("hold");
    // the importer that added it sees no match at all: it is the reviewer's (owner, 3 Nov). (A company it added with no
    // file between them isn't in its view yet; whatever it is shown carries none of the match)
    const mine = await imp.state();
    expect(mine.orgs[org]?.kyb?.alerts ?? []).toEqual([]);
    expect(JSON.stringify(mine)).not.toMatch(/QDe\.005/);
    // the reviewer decides: a different company
    expect((await admin.cmd("decideAlert", [org, alert.id, true, "A different company: registration and address don't match."])).json().changed).toBe(true);
    // the lists change: everyone is screened again, and what was decided isn't raised again
    served.un = `${xml("un")}\n<!-- republished -->\n`;
    expect((await refreshLists(pool, ctx, quiet, true, heard)).changed).toEqual(["un"]);
    const again = await screenDue(pool, quiet, heard);
    expect(again.screened).toBeGreaterThan(10);
    expect(again.raised).toBe(0);
    expect((await admin.state()).orgs[org].kyb!.alerts.filter((a) => a.kind === "sanctions")).toHaveLength(1);
  });

  it("the person who signs for a company is screened too; a company Sila doesn't verify as foreign carries the alert itself", async () => {
    expect((await imp.cmd("addMember", [{ name: "Ayman Al Zawahari", email: "a.zw@gorizont-trade.ru", title: "Director", admin: true }])).json().changed).toBe(true);
    expect((await screenDue(pool, quiet, heard)).raised).toBe(1);
    const st = await admin.state();
    const gorizont = st.orgs.gorizont as Org;
    expect(gorizont.kyb).toBeUndefined();
    expect(gorizont.alerts?.[0]).toMatchObject({ kind: "sanctions", state: "open", text: { en: expect.stringMatching(/^Ayman Al Zawahari, who signs for the company, may be .* on the UN Security Council list \(QDi\.006\)/) } });
    expect(kybStatus(gorizont)).toBe("verified");
    expect(st.notices.some((n) => n.title.en === "Possible sanctions match: Gorizont Trade")).toBe(true);
    // that there is a possible match, who it might be and on which list are for Sila's reviewers alone: the company
    // itself (and anyone it deals with) sees none of it (owner, 3 Nov)
    const own = (await imp.state()).orgs.gorizont;
    expect(own.alerts ?? []).toEqual([]);
    const reg = new Browser(); await reg.login("e.sokolova@gorizont-trade.ru");
    expect(JSON.stringify(await reg.state())).not.toMatch(/QDi\.006|AIMAN MUHAMMED/);
  });

  it("keeps the last good list when a download is cut off, and shows Sila's admin why", async () => {
    served.un = xml("un").replace(/<ENTITY>[\s\S]*?<\/ENTITY>/g, "").replace(/(<\/INDIVIDUAL>)[\s\S]*?(<\/INDIVIDUALS>)/, "$1$2");
    expect(await refreshLists(pool, ctx, quiet, true, heard)).toEqual({ changed: [], failed: ["un"] });
    const s = (await admin.call("GET", "/api/screening")).json();
    expect(s.lists.find((l: { id: string }) => l.id === "un")).toMatchObject({ entries: 3, error: "only 1 listed (was 3)" });
    // Al Rasheed Trust registering, Al Amin Welfare Trust named, Ayman Al Zawahari signing
    expect(s).toMatchObject({ on: true, hits: 3 });
    expect((await imp.call("GET", "/api/screening")).statusCode).toBe(403);
  });

  it("an uptime monitor sees a job that isn't keeping up; Sila's admin sees each check", async () => {
    // the UN list's last fetch failed (above): the monitor hears it, without the details
    // (a check on reference data kept in the code, such as the FATF lists, may be behind on the day the test runs)
    const stuck = (j: { stuck: string[] }) => ({ ...j, stuck: j.stuck.filter((n) => n !== "reference:country-risk") });
    const h = await new Browser().call("GET", "/api/health/jobs");
    expect(h.statusCode).toBe(503);
    expect(stuck(h.json())).toEqual({ ok: false, stuck: ["sanctions:un"] });
    const ops = (await admin.call("GET", "/api/ops")).json();
    expect(ops.checks.find((c: { name: string }) => c.name === "sanctions:un")).toMatchObject({ ok: false, detail: { en: expect.stringMatching(/last fetch failed: only 1 listed/) } });
    // e-mail waiting in the outbox (the registrations' confirmations), due just now
    const box = ops.checks.filter((c: { name: string }) => c.name.startsWith("outbox:"));
    expect(box.length).toBeGreaterThan(0);
    expect(box.every((c: { ok: boolean }) => c.ok)).toBe(true);
    // and the tariff the rules read, by version; read more than four months ago, it's due a refresh
    const asOf = (days: number) => pool.query("update ref_tariff_versions set source = jsonb_set(source, '{asOf}', to_jsonb($1::text)) where active", [new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10)]);
    await asOf(10);
    // (as many lines as the tariff file holds)
    const lines = (JSON.parse(fs.readFileSync(path.join(__dirname, "../../web/public/data/ru-tariff.json"), "utf8")) as { lines: unknown[] }).lines.length;
    const fresh = (await admin.call("GET", "/api/ops")).json();
    expect(fresh.checks.find((c: { name: string }) => c.name === "reference:tariff")).toMatchObject({ ok: true, detail: { en: expect.stringMatching(new RegExp(`^Version \\d+, ${lines.toLocaleString("en-US")} lines, imported [^:]*: Единая Товарная номенклатура внешнеэкономической деятельности ЕАЭС`)) } });
    await asOf(200);
    const old = (await admin.call("GET", "/api/ops")).json();
    expect(old.checks.find((c: { name: string }) => c.name === "reference:tariff")).toMatchObject({ ok: false, detail: { en: expect.stringMatching(/Read 200 days ago: refresh it \(npm run ref:tariff\)$/) } });
    await asOf(10);
    expect((await admin.call("GET", "/api/ref/tariff-version")).json()).toMatchObject({ lines, imported_at: expect.any(String) });
    expect((await imp.call("GET", "/api/ops")).statusCode).toBe(403);
    // the list comes back: all well again
    delete served.un;
    await refreshLists(pool, ctx, quiet, true, heard);
    // the monitor's answer is a look at most 30 seconds old, however often it asks
    expect(stuck((await new Browser().call("GET", "/api/health/jobs")).json())).toEqual({ ok: false, stuck: ["sanctions:un"] });
    vi.setSystemTime(Date.now() + 31_000);
    try {
      const all = (await new Browser().call("GET", "/api/health/jobs")).json();
      expect(stuck(all).stuck).toEqual([]);
    } finally { vi.useRealTimers(); }
  });
  it("the reviewer is behind only on complete applications: one a company is still completing waits on the company", async () => {
    const check = async () => ((await admin.call("GET", "/api/ops")).json().checks as { name: string; ok: boolean; detail: string }[]).find((c) => c.name === "verification")!;
    // a company that registered three days ago and hasn't given its papers
    const r = await new Browser().call("POST", "/api/auth/register", { consent: true, kind: "trading", company: { name: "Unfinished Trading Co.", cr: "1127746100162", city: "Moscow", email: "info@unfinished.example", licence: "IL-UNF-1", customsCode: "7710000174" },
      person: { name: "Ksenia Badaeva", role: "Owner", email: "hessa@unfinished.example" }, password: "unfinished-pass-2026-x" });
    expect(r.statusCode).toBe(201);
    const id = (await pool.query<{ id: string }>("select v.id from verifications v join orgs o on o.id = v.org where o.data->'name'->>'en' = 'Unfinished Trading Co.'")).rows[0].id;
    await pool.query("update verifications set created_at = now() where state = 'pending_review'");
    await pool.query("update verifications set created_at = now() - interval '3 days' where id = $1", [id]);
    expect(await check()).toMatchObject({ ok: true, detail: { en: expect.stringMatching(/still completing their application$/) } });
    // complete, three days with nobody deciding it is behind
    await pool.query("update verifications set data = jsonb_set(data, '{ready}', 'true') where id = $1", [id]);
    expect(await check()).toMatchObject({ ok: false, detail: { en: expect.stringMatching(/waiting for a reviewer, the oldest 3 days ago/) } });
    await pool.query("update verifications set data = data - 'ready', created_at = now() where id = $1", [id]);
  });
});
