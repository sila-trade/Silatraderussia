import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { resetEnv } from "@core/env";
import { onImporterSide } from "@core/policy";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { projection } from "../src/core/projection";
import { wsOfKind } from "../src/http/caller";
import { freshDb } from "./db";
import { dbState } from "./state";

// Isolation, swept over everyone: each person at every company, body and post reads their own state, and nothing in it
// is another company's to keep: files they aren't party to, documents on them, notices, messages, audit entries, other
// people's e-mail addresses, request links they didn't send. Checked against the database independently of the
// projection's own queries.

let pool: Pool, close: () => Promise<void>;
beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
});
afterAll(async () => { await close(); });

describe("what each person reads", () => {
  it("holds nothing another company keeps to itself, for every person in the scenario", async () => {
    const all = await dbState(pool);
    const rows = (await pool.query<{ id: string; parties: string[]; agency_orgs: string[]; shared: boolean; cancelled: boolean; post: string }>("select id, parties, agency_orgs, shared, cancelled, post from shipments")).rows;
    const file = new Map(rows.map((r) => [r.id, r]));
    let checked = 0;
    for (const p of Object.values(all.people)) {
      const o = all.orgs[p.org];
      if (p.left || !o) continue;
      const ws = wsOfKind(o.kind);
      if (ws === "admin") continue; // Sila's own staff see everything, by design
      if (ws === "trade" && o.profile !== "importer") continue; // suppliers, forwarders, agents and banks work through links
      const st = await projection(pool, { kind: "seat", ws, org: p.org, person: p.id, post: p.post });
      const mine = (id: string) => {
        const r = file.get(id)!;
        // every officer sees every file sent in, whatever their post
        if (ws === "customs") return r.shared;
        if (ws === "agency") return r.shared && !r.cancelled && r.agency_orgs.includes(p.org);
        return r.parties.includes(p.org);
      };
      const who = `${p.id} at ${p.org} (${ws}${p.post ? `, ${p.post}` : ""})`;
      for (const s of st.shipments) expect(mine(s.id), `${who} reads ${s.id}`).toBe(true);
      const seen = new Set(st.shipments.map((s) => s.id));
      // a document on a file is only there when the file is; papers and appointments sit on no file
      for (const d of Object.values(st.docs)) if (d.shipment) expect(seen.has(d.shipment), `${who} reads ${d.id} on ${d.shipment}`).toBe(true);
      for (const n of st.notices) expect(n.org, `${who}: a notice`).toBe(p.org);
      for (const m of st.messages) expect([m.from, m.to], `${who}: a message`).toContain(p.org);
      if (ws !== "customs") for (const a of st.audit) expect(a.org, `${who}: an audit entry`).toBe(p.org);
      // another company's people's addresses only where it works with the viewer: on its shipments, or under an
      // appointment; never a government body's officers
      const partners = new Set([...st.shipments.flatMap((s) => [s.importer, s.exporter, s.forwarder, s.agent, s.broker, s.line, s.awaitingBroker]), ...st.mandates.flatMap((m) => [m.importer, m.broker])]);
      for (const x of Object.values(st.people)) if (x.org !== p.org && x.email) {
        expect(partners.has(x.org), `${who} reads ${x.id}'s e-mail`).toBe(true);
        expect(["customs", "agency", "operator"].includes(st.orgs[x.org]?.kind), `${who} reads officer ${x.id}'s e-mail`).toBe(false);
      }
      for (const r of st.requests) {
        const s = st.shipments.find((x) => x.id === r.shipment)!;
        if (r.token) expect(r.from === p.org || r.to === p.org || onImporterSide(s, p.org), `${who} holds the link of ${r.id}`).toBe(true);
      }
      checked++;
    }
    expect(checked).toBeGreaterThan(15);
  });
});
