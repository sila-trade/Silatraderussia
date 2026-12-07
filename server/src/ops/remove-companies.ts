import type { Pool } from "pg";
import type { Shipment } from "@core/types";
import type { Config } from "../config";
import { keycloakOn } from "../auth/accounts";
import { deleteKcUser } from "../auth/kc-admin";
import { eraseCommandsOf } from "../core/command-log";
import type { Change } from "../core/persist";
import { COLLS } from "../core/rows";
import { tx, type Q } from "../db/q";
import { appendEvents } from "../ledger/events";

// Companies taken out of Sila for good, with everything they brought in (removeOrg only closes one: its record stays,
// marked removed): made-up companies from test runs on a deployment that holds real ones. Its people and their sign-ins,
// the files it opened as the importer and what they carry, its papers, appointments, links, notices, e-mails, messages
// and bytes. A file of another company only waiting on one of them as its broker waits no more; anything else of
// another company that names one of them stops the removal. The append-only evidence stays: the ledger (each row
// removed or changed goes with an event that says so, in the history it belongs to), the log (what its commands carried
// erased: core/command-log.ts) and the signatures.

type Row = { id: string; data: unknown };
export type CompanyRemoval = {
  orgs: { id: string; name: string; kind: string }[];
  people: { id: string; name: string; org: string }[];
  files: string[];
  /** other companies' files that no longer wait on a broker removed here */
  released: string[];
  counts: Record<string, number>;
  events: number;
  /** what of another company names one of these: any of it stops the removal */
  anomalies: string[];
  signInsRemoved: number;
};

class Preview extends Error { constructor(public report: CompanyRemoval) { super("preview"); } }

/** The rows each ledger-recorded table loses. */
const WHERE: Record<string, string> = {
  orgs: "id in (select id from gone_orgs)",
  people: "id in (select id from gone_people)",
  shipments: "id in (select id from gone_files)",
  docs: `shipment in (select id from gone_files) or (shipment is null and (submitted_by in (select id from gone_orgs) or data->>'issuer' in (select id from gone_orgs)
    or data->>'holder' in (select id from gone_orgs) or data->'ebl'->>'holder' in (select id from gone_orgs)))`,
  papers: "org in (select id from gone_orgs)",
  mandates: "importer in (select id from gone_orgs) or broker in (select id from gone_orgs)",
  requests: "shipment in (select id from gone_files) or from_org in (select id from gone_orgs) or to_org in (select id from gone_orgs)",
  verifications: "org in (select id from gone_orgs) or data->>'person' in (select id from gone_people)",
  reviews: "shipment in (select id from gone_files)",
  bank_sets: "shipment in (select id from gone_files) or org in (select id from gone_orgs)",
  // theirs, about their files, or anyone's that names them
  notices: `org in (select id from gone_orgs) or person in (select id from gone_people)
    or substring(data->>'href' from '[?&]id=([^&#]+)') in (select id from gone_files union select id from gone_orgs)
    or exists (select 1 from orgs o where o.id in (select id from gone_orgs) and strpos(notices.data::text, o.data->'name'->>'en') > 0)`,
  messages: "shipment in (select id from gone_files) or from_org in (select id from gone_orgs) or to_org in (select id from gone_orgs)",
  mails: `shipment in (select id from gone_files) or to_org in (select id from gone_orgs) or data->>'person' in (select id from gone_people)
    or substring(data->>'href' from '[?&]id=([^&#]+)') in (select id from gone_files union select id from gone_orgs)`,
};

async function anomalies(q: Q): Promise<string[]> {
  const out: string[] = [];
  const found = async (what: string, sql: string) => { for (const r of (await q.query<{ id: string }>(sql)).rows) out.push(`${what}: ${r.id}`); };
  await found("public body or Sila", "select id from gone_orgs where id in (select id from orgs where kind in ('customs', 'agency', 'operator'))");
  await found("another company's file naming one", "select id from shipments where id not in (select id from gone_files) and parties && (select coalesce(array_agg(id), '{}') from gone_orgs)");
  await found("another company's file sent a document by one", "select id from docs where shipment is not null and shipment not in (select id from gone_files) and submitted_by in (select id from gone_orgs)");
  await found("a link on another company's file", "select id from requests where shipment not in (select id from gone_files) and (from_org in (select id from gone_orgs) or to_org in (select id from gone_orgs))");
  return out;
}

export async function removeCompanies(pool: Pool, config: Config, o: { orgs: string[]; by: { org: string; person: string }; preview?: boolean }): Promise<CompanyRemoval> {
  let kcIds: string[] = [];
  let report: CompanyRemoval;
  try {
    report = await tx(pool, async (q) => {
      await q.query("create temp table gone_orgs on commit drop as select id from orgs where id = any($1)", [o.orgs]);
      await q.query("create temp table gone_people on commit drop as select id from people where org in (select id from gone_orgs)");
      await q.query("create temp table gone_files on commit drop as select id from shipments where importer in (select id from gone_orgs)");
      const r: CompanyRemoval = { orgs: [], people: [], files: [], released: [], counts: {}, events: 0, anomalies: await anomalies(q), signInsRemoved: 0 };
      r.orgs = (await q.query<{ id: string; name: string; kind: string }>("select id, data->'name'->>'en' as name, kind from orgs where id in (select id from gone_orgs) order by id")).rows;
      if (r.orgs.length !== new Set(o.orgs).size) r.anomalies.push(`not on Sila: ${o.orgs.filter((id) => !r.orgs.some((x) => x.id === id)).join(", ")}`);
      r.people = (await q.query<{ id: string; name: string; org: string }>("select id, data->'name'->>'en' as name, org from people where id in (select id from gone_people) order by org, id")).rows;
      r.files = (await q.query<{ id: string }>("select id from gone_files order by id")).rows.map((x) => x.id);
      if (r.anomalies.length) throw new Preview(r);

      // another company's file waiting on one of them as its broker waits on none
      const waiting = (await q.query<{ id: string; data: Shipment }>(
        "select id, data from shipments where id not in (select id from gone_files) and awaiting_broker in (select id from gone_orgs)")).rows;
      const changes: Change[] = waiting.map((x) => { const row = { ...x.data }; delete row.awaitingBroker; return { table: "shipments", id: x.id, op: "update" as const, row, was: x.data }; });
      r.released = waiting.map((x) => x.id);

      // the ledger first: one event per history, each row removed or changed recorded as such
      const ids: Record<string, string[]> = {};
      for (const coll of COLLS) {
        const where = WHERE[coll.table];
        if (!where) continue;
        const rows = (await q.query<Row>(`select id, data from ${coll.table} where ${where}`)).rows;
        ids[coll.table] = rows.map((x) => x.id);
        r.counts[coll.table] = rows.length;
        for (const x of rows) changes.push({ table: coll.table, id: x.id, op: "delete", was: x.data });
      }
      if (changes.length) r.events = (await appendEvents(q, { at: new Date().toISOString(), cmd: "removeCompanies", by: { ...o.by, via: "system" }, changes })).length;
      for (const c of changes) if (c.op === "update") await q.query("update shipments set data = $2, awaiting_broker = null, version = version + 1, updated_at = now() where id = $1", [c.id, c.row]);

      // their sign-ins (an account goes only when nobody else's seat is on it) and addresses, before their people go
      const users = (await q.query<{ id: string; kc_id: string | null }>(`select id, kc_id from users where id in (select user_id from people where id = any($1) and user_id is not null)
        and id not in (select user_id from people where user_id is not null and not (id = any($1)))`, [ids.people ?? []])).rows;
      const emails = (await q.query<{ e: string }>(`select distinct lower(email) as e from people where id = any($1) and email is not null
        and lower(email) not in (select lower(email) from people where email is not null and not (id = any($1)))`, [ids.people ?? []])).rows.map((x) => x.e);
      for (const [table, list] of Object.entries(ids)) if (list.length) await q.query(`delete from ${table} where id = any($1)`, [list]);

      // what the ledger doesn't hold
      const userIds = users.map((u) => u.id);
      kcIds = users.map((u) => u.kc_id).filter((x): x is string => !!x);
      const del = async (table: string, where: string, params: unknown[] = []) => { r.counts[table] = (await q.query(`delete from ${table} where ${where}`, params)).rowCount ?? 0; };
      await del("sessions", "user_id = any($1::uuid[])", [userIds]);
      await del("oidc_flows", "user_id = any($1::uuid[])", [userIds]);
      await del("auth_tokens", "user_id = any($1::uuid[]) or person = any($2) or data->>'org' in (select id from gone_orgs)", [userIds, ids.people ?? []]);
      await del("users", "id = any($1::uuid[])", [userIds]);
      r.counts.commands = await eraseCommandsOf(q, { users: userIds, orgs: o.orgs });
      await del("outbox", `status not in ('sent', 'skipped') and ((kind = 'mail' and ref = any($1)) or (kind = 'account' and lower(coalesce(payload->'rendered'->>'to', payload->>'to')) = any($2)))`,
        [ids.mails ?? [], emails]);
      await del("readings", "doc = any($1)", [ids.docs ?? []]);
      await q.query(`create temp table gone_blobs on commit drop as select sha256 from blobs b where (created_by in (select id from gone_orgs) or created_by = any($1)
          or sha256 in (select data->'file'->>'sha256' from jsonb_array_elements($2::jsonb) as d(data)))
        and not exists (select 1 from docs d where d.blob = b.sha256 or d.data->'file'->>'sha256' = b.sha256)
        and not exists (select 1 from bank_sets x where strpos(x.data::text, b.sha256) > 0)
        and not exists (select 1 from briefs x where strpos(x.data::text, b.sha256) > 0)`,
        [ids.people ?? [], JSON.stringify(changes.filter((c) => c.table === "docs").map((c) => c.was))]);
      await del("blob_chunks", "sha256 in (select sha256 from gone_blobs)");
      await del("blob_uploads", "sha256 in (select sha256 from gone_blobs)");
      await del("blobs", "sha256 in (select sha256 from gone_blobs)");
      await del("chain_tokens", "from_org in (select id from gone_orgs) or to_org in (select id from gone_orgs)");
      await del("chain_acts", "from_org in (select id from gone_orgs) or shipment in (select id from gone_files)");
      await del("chain_files", "shipment in (select id from gone_files)");
      await del("chain_keys", "org in (select id from gone_orgs) or person = any($1)", [ids.people ?? []]);
      await del("chain_companies", "org in (select id from gone_orgs)");
      for (const t of ["diligence_runs", "registry_watch", "screened", "sanction_hits"]) await del(t, "org in (select id from gone_orgs)");
      if (o.preview) throw new Preview(r);
      return r;
    });
  } catch (e) {
    if (e instanceof Preview) return e.report;
    throw e;
  }
  if (keycloakOn(config)) for (const id of kcIds) { await deleteKcUser(config, id).catch(() => {}); report.signInsRemoved++; }
  return report;
}
