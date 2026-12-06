import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { digest } from "@core/env";
import type { Org, State } from "@core/types";

// The showcase (the owner, 6 December: a demo account to show every case and every screen's behaviour): the demo's own
// files, and one file for each case the walks take, each at the step that shows it (server/data/showcase.json.gz, built
// by scripts/showcase-build.ts; the list in server/data/showcase-cases.md). Each case's dates move with the day it is
// loaded, so its file stands where the walk left it, as of today.

export type ShowcaseCase = { n: string; ru: string; now: number; part: Partial<State> };

const DAY = 86_400_000;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/, DATE = /^\d{4}-\d{2}-\d{2}$/;

/** The cases, as built: beside the source in development, in dist/data in the bundle. */
export function showcaseCases(): ShowcaseCase[] {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const file = [path.resolve(here, "../../data/showcase.json.gz"), path.resolve(here, "data/showcase.json.gz")].find((p) => fs.existsSync(p));
  if (!file) throw new Error("showcase.json.gz not found: npx tsx scripts/showcase-build.ts");
  return JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString("utf8"));
}

/** Every date and time in `x` moved by whole days. */
export function shifted<T>(x: T, days: number): T {
  const move = (v: unknown): unknown => typeof v === "string"
    ? ISO.test(v) ? new Date(Date.parse(v) + days * DAY).toISOString() : DATE.test(v) ? new Date(Date.parse(v) + days * DAY).toISOString().slice(0, 10) : v
    : Array.isArray(v) ? v.map(move) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, move(w)])) : v;
  return move(x) as T;
}

/**
 * The showcase in the first account's world (`st`, accountsWorld's): the demo's own files (from `full`, the demo
 * scenario) and every case's, its dates as of `at`, each file's history chained again over its moved times.
 */
export function withShowcase(st: State, full: State, at = Date.now(), cases = showcaseCases()): State {
  const world = st.orgs.gorizont?.world;
  const add = (part: Partial<State>) => {
    st.shipments.push(...(part.shipments ?? []));
    Object.assign(st.docs, part.docs ?? {});
    for (const k of ["requests", "bankSets", "messages", "notices", "mails", "reviews", "mandates", "verifications", "papers", "audit"] as const)
      ((st[k] ??= [] as never) as unknown[]).push(...((part[k] as unknown[] | undefined) ?? []));
    for (const o of Object.values(part.orgs ?? {})) if (!st.orgs[o.id]) st.orgs[o.id] = { ...o, ...(world && !["customs", "agency", "operator"].includes(o.kind) ? { world } : {}) } as Org;
    for (const p of Object.values(part.people ?? {})) if (!st.people[p.id]) st.people[p.id] = { ...p, ...(world ? { world } : {}) };
  };
  const own = new Set(Object.keys(st.docs));
  add({ shipments: full.shipments, docs: Object.fromEntries(Object.entries(full.docs).filter(([k]) => !own.has(k))), requests: full.requests, bankSets: full.bankSets, messages: full.messages,
    notices: full.notices, mails: full.mails, reviews: full.reviews, audit: full.audit });
  // (each walk names its own forwarder; one company of that name and address stands for all of them, its partners
  // joined: the owner's report, 6 December, «23 duplicate Origin Freight Ltd»)
  const seen = new Map<string, string>();
  for (const c of cases) {
    let part = shifted(c.part, Math.round((at - c.now) / DAY));
    for (const o of Object.values(part.orgs ?? {})) {
      const key = `${o.kind}|${o.profile ?? ""}|${o.email ?? ""}|${JSON.stringify(o.name)}`, first = seen.get(key);
      if (!first) { seen.set(key, o.id); continue; }
      const kept = st.orgs[first];
      kept.partners = [...new Set([...(kept.partners ?? []), ...(o.partners ?? [])])];
      part = JSON.parse(JSON.stringify(part).replaceAll(o.id, first));
    }
    for (const s of part.shipments ?? []) {
      let prev = "0".repeat(64);
      for (const e of s.events) { e.hash = digest(prev + e.at + e.action.en); prev = e.hash; }
    }
    // (what each party was told on the way is read: the file's own screen says where it stands)
    for (const x of part.notices ?? []) x.read = true;
    add(part);
  }
  return st;
}

/** The showcase account's seats: its desks, and the person who signs for each company of its world. */
export function showcaseSeats(st: State, desks: string[]): string[] {
  const world = st.orgs.gorizont?.world;
  const heads = Object.values(st.orgs).filter((o) => o.world === world && !o.removed).flatMap((o) => {
    const team = Object.values(st.people).filter((p) => p.org === o.id && !p.left);
    const p = team.find((x) => x.admin) ?? team[0];
    return p ? [p.id] : [];
  });
  return [...new Set([...desks, ...heads])];
}
