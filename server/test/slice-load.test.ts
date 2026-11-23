import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { parseArgs } from "../src/core/execute";
import { REGISTRY } from "../src/core/registry";
import { Slice } from "../src/core/slice";
import { tx } from "../src/db/q";
import { freshDb } from "./db";

// A command reads what it needs, not every company in Sila: the public bodies a file reaches (customs, the agencies,
// Sila itself) and the companies on its files or named in its arguments. Brokerages, banks and shipping companies
// elsewhere stay unread, however many there are.

let pool: Pool, close: () => Promise<void>;
beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
  // a thousand brokerages, banks and shipping companies on no file of this command's
  await pool.query(`insert into orgs (id, kind, email, verified, data, version)
    select 'far-' || g, k, 'desk' || g || '@far.example', 'unverified', jsonb_build_object('id', 'far-' || g, 'kind', k, 'name', jsonb_build_object('en', 'Far ' || g, 'ar', 'Far ' || g),
      'short', jsonb_build_object('en', 'Far ' || g, 'ar', 'Far ' || g), 'country', 'KW', 'verified', 'unverified', 'member', false, 'email', 'desk' || g || '@far.example', 'ids', '{}'::jsonb), 1
    from generate_series(1, 1000) g, lateral (select (array['broker', 'bank', 'carrier'])[1 + g % 3] as k) x`);
});
afterAll(async () => { await close(); });

const slice = (name: string, args: unknown[], actor: { org: string; person: string }, ws: "trade" | "admin" = "trade") => tx(pool, async (q) => {
  const s = new Slice(q);
  const { args: parsed } = parseArgs(name, args, { kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "t", ws, actor });
  await s.load(REGISTRY[name as keyof typeof REGISTRY]!.need(parsed as never[], actor, undefined), actor);
  return s.st;
});

describe("what a command reads", () => {
  it("is its file's companies and the public bodies, not every brokerage, bank and shipping company", async () => {
    const st = await slice("setShared", ["SF-26-0412", true], { org: "gorizont", person: "p-sokolova" });
    const ids = Object.keys(st.orgs);
    expect(ids.some((id) => id.startsWith("far-"))).toBe(false);
    expect(Object.values(st.orgs).filter((o) => o.kind === "customs").length).toBeGreaterThan(0);
    const file = st.shipments.find((s) => s.id === "SF-26-0412")!;
    for (const party of [file.importer, file.exporter, file.broker].filter(Boolean) as string[]) expect(ids).toContain(party);
    expect(Object.values(st.people).every((p) => ids.includes(p.org))).toBe(true);
  });

  it("finds a company named by e-mail, and only that one", async () => {
    const st = await slice("inviteBroker", ["Far brokerage", "desk3@far.example"], { org: "gorizont", person: "p-sokolova" });
    expect(Object.keys(st.orgs).filter((id) => id.startsWith("far-"))).toEqual(["far-3"]);
  });

  it("verifying a brokerage reads the appointments its clients signed meanwhile, the clients and the files waiting (M33)", async () => {
    // a brokerage still being verified, one client's appointment waiting for it with one of the client's files
    const v = { id: "KYB-M33", org: "far-1", at: "2026-11-15T00:00:00.000Z", state: "pending_review", evidence: [] };
    const m = { id: "MD-M33", importer: "gorizont", broker: "far-1", state: "requested", signedAt: "2026-11-15T00:00:00.000Z" };
    await pool.query("insert into verifications (id, org, state, data, version) values ($1, $2, $3, $4, 1)", [v.id, v.org, v.state, v]);
    await pool.query("insert into mandates (id, importer, broker, state, data, version) values ($1, $2, $3, $4, $5, 1)", [m.id, m.importer, m.broker, m.state, m]);
    const file = (await pool.query<{ id: string }>("select id from shipments where importer = 'gorizont' and broker is null limit 1")).rows[0]?.id
      ?? (await pool.query<{ id: string }>("select id from shipments where importer = 'gorizont' limit 1")).rows[0].id;
    await pool.query("update shipments set awaiting_broker = 'far-1' where id = $1", [file]);
    const st = await slice("decideVerification", [v.id, true, "Papers match their issuers"], { org: "sila", person: "p-grigorieva" }, "admin");
    expect(st.mandates.map((x) => x.id)).toContain(m.id);
    expect(st.orgs.gorizont).toBeTruthy();
    expect(Object.values(st.people).some((p) => p.org === "gorizont")).toBe(true);
    expect(st.shipments.map((x) => x.id)).toContain(file);
  });

  it("finds the supplier a colleague's own e-mail belongs to, to name that company (R16)", async () => {
    const st = await slice("inviteOrg", ["Ningbo Everbright", "CN", "Li.Na@everbright-light.cn", "exporter"], { org: "gorizont", person: "p-sokolova" });
    expect(st.orgs.ningbo).toBeTruthy();
    expect(Object.values(st.people).some((p) => p.org === "ningbo" && p.email === "li.na@everbright-light.cn")).toBe(true);
  });
});
