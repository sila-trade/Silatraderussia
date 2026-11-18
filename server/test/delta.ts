import type { Pool } from "pg";
import { expect } from "vitest";
import { mergeFiles } from "@core/merge";
import type { State, Ws } from "@core/types";
import { capsOf, projection, type Viewer } from "../src/core/projection";
import { hears, type Change } from "../src/http/bus";
import { changeOf, refreshFor } from "../src/http/refresh";

// A screen brought up to date from what a change asks it to fetch again is the screen read again whole (core merge.ts,
// http/refresh.ts, ARCHITECTURE §5): for each viewer, before the change and after it, the state merged from the files
// the change touched and what its lists gained since the read before, against the whole state read again. One that
// doesn't hear of the change sees no file of its change otherwise.

/** a state with its rows in id order (two reads of the same rows may list them differently) */
export const norm = (st: State) => JSON.parse(JSON.stringify(st, (_k, v: unknown) =>
  Array.isArray(v) && v.length && v.every((x) => x && typeof x === "object" && typeof (x as { id?: unknown }).id === "string")
    ? [...v].sort((a, b) => String(a.id).localeCompare(String(b.id))) : v));

/** one person at each company with people, at its desk */
export async function everyone(pool: Pool): Promise<Viewer[]> {
  const desk = (k: string): Ws => (k === "operator" ? "admin" : k === "broker" || k === "customs" || k === "agency" ? k : "trade");
  return (await pool.query<{ org: string; kind: string; person: string }>(`select distinct on (o.id) o.id as org, o.kind, p.id as person from orgs o join people p on p.org = o.id and not p."left" order by o.id, p.id`)).rows
    .map((r) => ({ kind: "seat" as const, ws: desk(r.kind), org: r.org, person: r.person }));
}

export async function deltaHolds<T extends Change & { changed: boolean; quiet: boolean }>(pool: Pool, viewers: Viewer[], change: () => Promise<T>): Promise<T> {
  // (the moment the reads before are taken from: nothing else writes meanwhile, so no minute's margin, as a screen's has)
  const since = (await pool.query<{ c: string }>("select now() as c")).rows[0].c;
  const before = await Promise.all(viewers.map((v) => projection(pool, v)));
  const out = await change();
  for (const [i, v] of viewers.entries()) {
    const after = await projection(pool, v), who = JSON.stringify(v);
    const told = out.changed && !out.quiet && hears(v, out);
    // (what isn't a file's, a company's log or another company's details in the directory, waits for its next read)
    if (!told) { expect(differences(norm(after), norm(before[i])).filter((d) => /^(shipments|requests|reviews|bankSets)\.|^docs\.[^:]+: (merged|whole) \{[^|]*"shipment":/.test(d)), `${who} sees a file change it wasn't told of`).toEqual([]); continue; }
    // (a change the screen reads again whole needs no merging)
    const r = await refreshFor(pool, v, changeOf(out));
    if (!("files" in r)) continue;
    const merged = norm(mergeFiles(before[i], await projection(pool, v, { only: r.files, since }), r.files, capsOf(v))), whole = norm(after);
    expect(differences(merged, whole), `${who}: the files ${r.files.join(", ") || "(none)"} and the lists merged`).toEqual([]);
  }
  return out;
}

/** where two states differ: each top-level part, and in it the rows (by id) or keys that differ */
function differences(a: Record<string, unknown>, b: Record<string, unknown>): string[] {
  const out: string[] = [];
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (JSON.stringify(a[k]) === JSON.stringify(b[k])) continue;
    const x = a[k] as Record<string, unknown> | unknown[] | undefined, y = b[k] as Record<string, unknown> | unknown[] | undefined;
    const rows = (z: typeof x) => new Map(Array.isArray(z) ? z.map((r, i) => [String((r as { id?: string })?.id ?? i), r]) : Object.entries(z ?? {}));
    if (x && y && typeof x === "object" && typeof y === "object") {
      const [rx, ry] = [rows(x), rows(y)];
      for (const id of new Set([...rx.keys(), ...ry.keys()])) if (JSON.stringify(rx.get(id)) !== JSON.stringify(ry.get(id))) out.push(`${k}.${id}: merged ${JSON.stringify(rx.get(id))?.slice(0, 160)} | whole ${JSON.stringify(ry.get(id))?.slice(0, 160)}`);
    } else out.push(`${k}: merged ${JSON.stringify(x)?.slice(0, 120)} | whole ${JSON.stringify(y)?.slice(0, 120)}`);
  }
  return out;
}
