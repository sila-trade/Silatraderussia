import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { resetEnv, setEnv } from "@core/env";
import type { State } from "@core/types";
import { buildApp } from "../src/app";
import { createSession } from "../src/auth/sessions";
import { loadConfig } from "../src/config";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { execute } from "../src/core/execute";
import { loadScenario } from "../src/core/fixtures";
import { FILES_PAGE, moreFiles, projection, type Viewer } from "../src/core/projection";
import { freshDb } from "./db";
import { norm } from "./delta";

// A whole read kept for a company's desk and handed to its next person (http/kept.ts): each person reads what they
// would read alone, their own notices and briefs among it; a change, quiet or not, is read at once by the desk.

let app: FastifyInstance, pool: Pool, close: () => Promise<void>;
type Seat = { person: string; org: string; cookie: string; csrf: string };
const seats: Seat[] = [];

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  // (the agencies' desks too: set aside in the MVP, their seats open only with agencies on)
  setEnv({ agencies: true });
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
  app = await buildApp({ ...loadConfig(), LOG_LEVEL: "silent" }, pool);
  // everyone at a company with people, a session each
  const people = (await pool.query<{ id: string; org: string }>(`select p.id, p.org from people p join orgs o on o.id = p.org
    where not p."left" and o.kind not in ('bank', 'carrier') order by p.org, p.id`)).rows;
  for (const p of people) {
    const user = (await pool.query<{ id: string }>("insert into users (email, name, email_verified_at) values ($1, 'x', now()) returning id", [`${p.id}@kept.example`])).rows[0].id;
    await pool.query("update people set user_id = $1 where id = $2", [user, p.id]);
    const cookie = `sila_session=${(await createSession(pool, user, { mfaDone: true, person: p.id })).token}`;
    const csrf = (await app.inject({ method: "GET", url: "/api/auth/me", headers: { cookie } })).json().csrf as string;
    seats.push({ person: p.id, org: p.org, cookie, csrf });
  }
  // a notice to one person at a desk of several
  const [, second] = seats.filter((s) => s.org === "gorizont");
  const notice = { id: "NT-kept-1", ws: "trade", org: "gorizont", person: second.person, at: new Date().toISOString(), title: { en: "Yours" }, body: { en: "" }, href: "/trade/", read: false };
  await pool.query("insert into notices (id, data, org, ws, person, at, read) values ($1, $2, 'gorizont', 'trade', $3, $4, false)", [notice.id, notice, second.person, notice.at]);
});
afterAll(async () => { await app.close(); await close(); });

const read = async (s: Seat) => {
  const r = await app.inject({ method: "GET", url: "/api/state", headers: { cookie: s.cookie } });
  expect(r.statusCode, r.body).toBe(200);
  return r.json() as { state: State; viewer: Viewer };
};
const act = async (s: Seat, name: string, args: unknown[]) => {
  const r = await app.inject({ method: "POST", url: `/api/commands/${name}`, headers: { cookie: s.cookie, "x-sila-csrf": s.csrf }, payload: { args, key: `kept-${Math.random()}` } });
  expect(r.statusCode, r.body).toBe(200);
};

describe("a whole read kept for a company's desk", () => {
  it("gives each person what they would read alone: their own notices and briefs, their desk's files", async () => {
    // (each desk read once first, by its first person: the rest are handed what was kept)
    for (const s of seats) await read(s);
    for (const s of seats) {
      const got = await read(s);
      const alone = JSON.parse(JSON.stringify(await projection(pool, got.viewer)));
      expect(norm(got.state), `${s.person} at ${s.org}`).toEqual(norm(alone));
      expect(got.state.notices.some((n) => n.id === "NT-kept-1")).toBe(s === seats.filter((x) => x.org === "gorizont")[1]);
    }
  });

  it("is a page of the desk's files, the rest counted; more pages when asked, kept apart (AR-03)", async () => {
    const s = seats.find((x) => x.org === "gorizont")!;
    const one = (await app.inject({ method: "GET", url: "/api/state", headers: { cookie: s.cookie } })).json() as { state: State; viewer: Viewer; more: number };
    expect(one.more).toBe(await moreFiles(pool, one.viewer, { upTo: FILES_PAGE }));
    expect(one.state.shipments.length).toBeLessThanOrEqual(FILES_PAGE);
    const two = await app.inject({ method: "GET", url: "/api/state?pages=2", headers: { cookie: s.cookie } });
    expect(two.statusCode).toBe(200);
    expect(two.json().more).toBe(await moreFiles(pool, one.viewer, { upTo: 2 * FILES_PAGE }));
    expect((two.json() as { state: State }).state.shipments.map((x) => x.id)).toEqual(one.state.shipments.map((x) => x.id));
  });

  it("is read again at once after a change by another person at the desk, and after a quiet one", async () => {
    const desk = seats.filter((s) => s.org === "gorizont");
    expect(desk.length).toBeGreaterThan(1);
    const [a, b] = desk;
    const before = (await read(a)).state.shipments.length;
    await act(b, "createShipment", [{ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB Ningbo", codes: ["9403301100"], share: false, payment: "open" }]);
    expect((await read(a)).state.shipments.length).toBe(before + 1);
    // reading a company's messages is quiet: no screen is told, and the next read has them read
    const unread = (await pool.query<{ from_org: string }>("select from_org from messages where to_org = 'gorizont' and not coalesce((data->>'read')::boolean, false) limit 1")).rows[0];
    expect(unread).toBeDefined();
    expect((await read(a)).state.messages.some((m) => m.to === "gorizont" && m.from === unread.from_org && !m.read)).toBe(true);
    await act(b, "readMessages", [unread.from_org]);
    expect((await read(a)).state.messages.some((m) => m.to === "gorizont" && m.from === unread.from_org && !m.read)).toBe(false);
  });

  it("is read again after a command no change was published for (another process's: the command log says)", async () => {
    const [a] = seats.filter((s) => s.org === "gorizont");
    const before = (await read(a)).state.shipments.length;
    await execute(pool, { kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "t", ws: "trade", actor: { org: "gorizont", person: a.person } }, "createShipment",
      [{ mode: "air", country: "CN", post: "airport", exporter: "ningbo", currency: "USD", incoterm: "FCA Ningbo", codes: ["9403301100"], share: false, payment: "open" }], "kept-elsewhere");
    expect((await read(a)).state.shipments.length).toBe(before + 1);
  });

  it("is read again after a change to another company the desk sees (the directory: a name, a registration)", async () => {
    const [a] = seats.filter((s) => s.org === "gorizont"), admin = seats.find((s) => s.person === "p-grigorieva")!;
    expect((await read(a)).state.orgs.ningbo).toBeDefined();
    const o = (await read(admin)).state.orgs.ningbo;
    await act(admin, "editOrg", ["ningbo", { name: "Ningbo Renamed Co.", email: o.email ?? "" }]);
    expect((await read(a)).state.orgs.ningbo.name.en).toBe("Ningbo Renamed Co.");
    // and through the command log alone, as from another process
    await execute(pool, { kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "t", ws: "admin", actor: { org: "sila", person: "p-grigorieva" } }, "editOrg",
      ["ningbo", { name: "Ningbo Renamed Again Co.", email: o.email ?? "" }], "kept-directory");
    expect((await read(a)).state.orgs.ningbo.name.en).toBe("Ningbo Renamed Again Co.");
  });

  it("is read again at once by a company the change takes off a file: the brokerage that declined it (manual run E2)", async () => {
    const [imp] = seats.filter((s) => s.org === "gorizont"), brk = seats.find((s) => s.org === "tpartner")!;
    // the importer gives its appointed broker a new shipment, and the broker's desk lists it among its requests
    await act(imp, "createShipment", [{ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB Ningbo", codes: ["9403301100"], share: false, payment: "open", broker: "tpartner" }]);
    const id = (await pool.query<{ id: string }>("select id from shipments where awaiting_broker = 'tpartner' and importer = 'gorizont' order by created_at desc limit 1")).rows[0]?.id;
    expect(id).toBeDefined();
    expect((await read(brk)).state.asked?.some((x) => x.id === id)).toBe(true);
    // it declines: the next read of its desk no longer offers it, kept read or not
    await act(brk, "declineShipment", [id, "No capacity this month"]);
    expect((await read(brk)).state.asked?.some((x) => x.id === id)).toBe(false);
  });

  it("is kept when a person marks their own notices read, which they then read as read", async () => {
    const [a, b] = seats.filter((s) => s.org === "gorizont");
    await read(a);
    expect((await read(b)).state.notices.some((n) => n.id === "NT-kept-1" && !n.read)).toBe(true);
    await act(b, "markRead", ["trade"]);
    for (const s of [b, a]) {
      const got = await read(s);
      expect(norm(got.state), s.person).toEqual(norm(JSON.parse(JSON.stringify(await projection(pool, got.viewer)))));
    }
    expect((await read(b)).state.notices.find((n) => n.id === "NT-kept-1")?.read).toBe(true);
  });
});
