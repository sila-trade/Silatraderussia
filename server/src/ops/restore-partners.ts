import type { Pool } from "pg";
import type { Org } from "@core/types";
import type { Change } from "../core/persist";
import { tx } from "../db/q";
import { appendEvents } from "../ledger/events";

// The companies each company worked with on files (its suppliers, forwarders, brokers, banks and lines), found again
// where the files are gone: from the files there are (every two companies on one), and from the command log (whoever
// changed one file, with every company that change reached on it). Added to what each company keeps, never taken from
// it; every company changed goes with a ledger event, as any change made through the rules.

export type PartnersRestored = { orgs: { id: string; name: string; added: string[] }[]; events: number };

const MET = `
  WITH "met" AS (
    SELECT a.p AS "org", b.p AS "partner" FROM "shipments" s, unnest(s."parties") a(p), unnest(s."parties") b(p) WHERE a.p <> b.p
    UNION
    SELECT c."org", o FROM "commands" c, jsonb_array_elements_text(coalesce(c."changed"->'orgs', '[]'::jsonb)) o
     WHERE c."status" = 'changed' AND c."org" IS NOT NULL AND o <> c."org"
       AND jsonb_typeof(c."changed"->'shipments') = 'array' AND jsonb_array_length(c."changed"->'shipments') = 1
  ), "both" AS (
    SELECT "org", "partner" FROM "met" UNION SELECT "partner", "org" FROM "met"
  )
  SELECT m."org", array_agg(DISTINCT m."partner") AS "list" FROM "both" m
    JOIN "orgs" a ON a."id" = m."org" AND a."kind" IN ('trading', 'broker', 'bank', 'carrier')
    JOIN "orgs" b ON b."id" = m."partner" AND b."kind" IN ('trading', 'broker', 'bank', 'carrier')
  GROUP BY m."org"`;

export async function restorePartners(pool: Pool, o: { by: { org: string; person: string }; preview?: boolean }): Promise<PartnersRestored> {
  return tx(pool, async (q) => {
    const found = (await q.query<{ org: string; list: string[] }>(MET)).rows;
    const rows = new Map((await q.query<{ id: string; data: Org }>("select id, data from orgs where id = any($1)", [found.map((x) => x.org)])).rows.map((r) => [r.id, r.data]));
    const r: PartnersRestored = { orgs: [], events: 0 };
    const changes: Change[] = [];
    for (const { org, list } of found) {
      const was = rows.get(org);
      if (!was) continue;
      const added = list.filter((x) => !was.partners?.includes(x)).sort();
      if (!added.length) continue;
      r.orgs.push({ id: org, name: was.name.en, added });
      changes.push({ table: "orgs", id: org, op: "update", row: { ...was, partners: [...(was.partners ?? []), ...added] }, was });
    }
    if (o.preview || !changes.length) return r;
    r.events = (await appendEvents(q, { at: new Date().toISOString(), cmd: "restorePartners", by: { ...o.by, via: "system" }, changes })).length;
    for (const c of changes) await q.query("update orgs set data = $2, version = version + 1, updated_at = now() where id = $1", [c.id, c.row]);
    return r;
  });
}
