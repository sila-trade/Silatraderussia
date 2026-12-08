import type { Shipment, State } from "@core/types";
import { Conflict, type Q } from "../db/q";
import { COLLS, fileParties, rowsOf, type Coll } from "./rows";
import type { Slice } from "./slice";
import { CUSTOMS, OPERATOR } from "@core/gov";
import { sealRow } from "./sealed";

// Write what a command changed: the slice before and after, compared row by row. New rows are inserted; changed rows
// are updated only if nobody changed them since they were read (`version`); removed rows are deleted the same way.

/**
 * A row a command changed: its new content, or for a delete what it was (the ledger files it under its history).
 * `append`: a company whose only change is others added to its partners, written in place (see `write`).
 */
export type Change = { table: string; id: string; op: "insert" | "update" | "delete"; row?: unknown; was?: unknown; append?: string[] };

/** The companies only added to a company's partners (actions.ts meet), when that is all that changed on it. */
function partnersAdded(prev: unknown, row: unknown): string[] | undefined {
  const p = prev as { partners?: string[] }, r = row as { partners?: string[] };
  const was = p.partners ?? [], now = r.partners ?? [];
  if (now.length <= was.length || was.some((x, i) => now[i] !== x)) return undefined;
  if (JSON.stringify({ ...p, partners: undefined }) !== JSON.stringify({ ...r, partners: undefined })) return undefined;
  return now.slice(was.length);
}
export type Written = { changes: Change[]; orgs: string[]; shipments: string[]; mails: string[] };

export function diff(before: State, after: State, slice: Slice): Change[] {
  const out: Change[] = [];
  for (const coll of COLLS) {
    const a = rowsOf(before, coll), b = rowsOf(after, coll);
    for (const [id, row] of b) {
      const prev = a.get(id);
      if (prev === undefined) { out.push({ table: coll.table, id, op: "insert", row }); continue; }
      if (JSON.stringify(prev) === JSON.stringify(row)) continue;
      if (coll.appendOnly) throw new Error(`${coll.table} is append-only: ${id} changed`);
      if (slice.readonly.has(`${coll.table}:${id}`)) throw new Error(`${coll.table}:${id} was loaded to read only, and the command changed it`);
      const append = coll.table === "orgs" ? partnersAdded(prev, row) : undefined;
      // (with the row as it was: whoever saw it hears it changed, a company the change takes off it too, heardBy)
      out.push({ table: coll.table, id, op: "update", row, was: prev, ...(append ? { append } : {}) });
    }
    for (const id of a.keys()) {
      if (b.has(id)) continue;
      if (coll.appendOnly) throw new Error(`${coll.table} is append-only: ${id} removed`);
      out.push({ table: coll.table, id, op: "delete", was: a.get(id) });
    }
  }
  return out;
}

const byTable = Object.fromEntries(COLLS.map((x) => [x.table, x])) as Record<string, Coll>;

export async function write(q: Q, changes: Change[], slice: Slice, after: State): Promise<Written> {
  const ctx = { st: after };
  const orgs = new Set<string>(), shipments = new Set<string>(), mails: string[] = [];
  for (const ch of changes) {
    const coll = byTable[ch.table];
    const version = slice.versions.get(`${ch.table}:${ch.id}`);
    if (ch.op === "delete") {
      const r = await q.query(`delete from ${ch.table} where id = $1 and version = $2`, [ch.id, version]);
      if (r.rowCount !== 1) throw new Conflict(`${ch.table}:${ch.id} changed since it was read`);
      // whoever saw the row hears it is gone (a deleted file leaves its parties' screens)
      heard(ch, orgs, shipments);
      continue;
    }
    const cols = coll.cols(ch.row as never, ctx);
    const names = Object.keys(cols);
    const quoted = names.map((n) => `"${n}"`);
    if (ch.table === "audit") {
      await q.query(`insert into audit (${["id", "data", ...quoted].join(", ")}) values (${["$1", "$2", ...names.map((_, i) => `$${i + 3}`)].join(", ")})`, [ch.id, ch.row, ...Object.values(cols)]);
    } else if (ch.op === "insert") {
      await q.query(`insert into ${ch.table} (${["id", "data", ...quoted].join(", ")}) values (${["$1", "$2", ...names.map((_, i) => `$${i + 3}`)].join(", ")})`, [ch.id, sealRow(ch.table, ch.row), ...Object.values(cols)]);
    } else if (ch.append) {
      // a company only met others on a file: they are added to its partners as it stands now, whoever wrote it since it
      // was read, so that files naming the same busy agent, brokerage or supplier at the same moment don't conflict over
      // it; the row as written is what the ledger records
      const r = await q.query<{ data: unknown }>(`update orgs set data = jsonb_set(data, '{partners}', coalesce(data->'partners', '[]'::jsonb) || coalesce((select jsonb_agg(x order by o)
          from jsonb_array_elements($2::jsonb) with ordinality t(x, o) where not coalesce(data->'partners', '[]'::jsonb) @> jsonb_build_array(x)), '[]'::jsonb)),
        version = version + 1, updated_at = now() where id = $1 returning data`, [ch.id, JSON.stringify(ch.append)]);
      if (r.rowCount !== 1) throw new Conflict(`${ch.table}:${ch.id} changed since it was read`);
      ch.row = r.rows[0].data;
    } else {
      const set = quoted.map((n, i) => `${n} = $${i + 4}`).join(", ");
      const r = await q.query(`update ${ch.table} set data = $3, version = version + 1, updated_at = now()${set ? `, ${set}` : ""} where id = $1 and version = $2`, [ch.id, version, sealRow(ch.table, ch.row), ...Object.values(cols)]);
      if (r.rowCount !== 1) throw new Conflict(`${ch.table}:${ch.id} changed since it was read`);
    }
    heard(ch, orgs, shipments);
    if (ch.table === "mails" && ch.op === "insert") mails.push(ch.id);
  }
  return { changes, orgs: [...orgs], shipments: [...shipments], mails };
}

/**
 * Who hears that a row changed: the companies whose screens showed it before the change and those that show it after,
 * and the files it belongs to. A company the change takes off a row hears it too, so its screens let it go at once: the
 * brokerage that declined a shipment still listed it among its requests, offering Accept and Decline, until its kept
 * read ran out (manual run E2; http/kept.ts reads a desk again only on a change it hears of).
 */
export function heardBy(ch: Change): { orgs: string[]; shipments: string[] } {
  const orgs = new Set<string>(), shipments = new Set<string>();
  heard(ch, orgs, shipments);
  return { orgs: [...orgs], shipments: [...shipments] };
}
function heard(ch: Change, orgs: Set<string>, shipments: Set<string>) {
  touched(ch, orgs, shipments);
  if (ch.was !== undefined) touched({ ...ch, row: ch.was }, orgs, shipments);
}

/** The companies whose screens show the row. */
function touched(ch: Change, orgs: Set<string>, shipments: Set<string>) {
  const r = ch.row as Record<string, unknown> | undefined;
  if (!r) return;
  const add = (x: unknown) => { if (typeof x === "string" && x) orgs.add(x); };
  switch (ch.table) {
    case "shipments": {
      shipments.add(ch.id);
      // the companies the file is shown to, the banks among them (one list with the index: rows.ts)
      for (const o of fileParties(r as unknown as Shipment)) add(o);
      // (and the brokerage the file waits for: it lists the shipment among its requests, projection.ts)
      add(r.awaitingBroker);
      if ((r.customs as { shared?: boolean } | undefined)?.shared) orgs.add(CUSTOMS);
      for (const k of Object.keys((r.agencies as object) ?? {})) add(k);
      // whoever a release names (customs is the file's post, added above once shared)
      for (const x of (r.releases as { to?: string[] }[] | undefined) ?? []) for (const o of x.to ?? []) add(o);
      break;
    }
    case "docs": case "requests": case "reviews": case "bank_sets": if (typeof r.shipment === "string") shipments.add(r.shipment); add(r.from); add(r.to); add(r.org); break;
    case "notices": add(r.org); break;
    case "messages": add(r.from); add(r.to); break;
    case "orgs": add(r.id); break;
    case "people": add(r.org); break;
    case "mandates": add(r.importer); add(r.broker); break;
    case "verifications": add(r.org); orgs.add(OPERATOR); break;
    case "reg_changes": orgs.add(OPERATOR); break;
    case "billing_ledger": add(r.org); orgs.add(OPERATOR); break;
    case "briefs": orgs.add(CUSTOMS); orgs.add(OPERATOR); break;
    case "measures": add(r.org); break;
    case "rules": case "posts": case "finance": orgs.add("*"); break;
  }
}
