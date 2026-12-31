import type { Pool } from "pg";
import { visibleFiles, type Viewer } from "../core/projection";
import type { Change } from "./bus";

// What a screen fetches again after a change (core merge.ts, ARCHITECTURE.md §5): the change's files, and what is new
// in its own lists since it last read them, merged into what it holds; or everything.

/** the most files a screen fetches again at once after a change (more: everything) */
export const CHANGED_MAX = 20;
/** what a screen merges: its files' rows, the latest of its own lists, and the lists it is sent whole (a company or a
 * person changed is read again whole: who sees whose address follows from all of them; so are Sila's rules and the
 * posts, which a screen merging changes keeps) */
const MERGED = new Set(["shipments", "docs", "requests", "reviews", "bank_sets", "notices", "messages", "mails", "audit", "mandates", "verifications", "papers", "briefs", "reg_changes", "billing_ledger", "measures"]);
/** the lists a screen is sent what changed in since its last read: a row gone from one isn't among them */
const LISTS = new Set(["notices", "messages", "mails", "audit"]);

export type Refresh = { files: string[] } | { all: true } | { none: true };

/** A command's outcome as the change it publishes. */
export const changeOf = (o: Change): Change => ({ orgs: o.orgs, shipments: o.shipments, tables: o.tables, gone: o.gone, ...(o.scope ? { scope: true } : {}) });

/**
 * The change's files the viewer reads, and its lists, when every table it wrote is one a screen merges, no row left
 * its lists, and the viewer reads every one of its files; everything when it changed a company or a person, names more
 * files than a screen fetches at once, moved who sees which file, or one the viewer doesn't read (a file it has just lost, or another's: its name
 * isn't the viewer's to learn), or comes from a job that doesn't say what it changed.
 */
export async function refreshFor(pool: Pool, v: Viewer, e: Change): Promise<Refresh> {
  if (e.scope || !e.tables || e.tables.some((t) => !MERGED.has(t)) || e.gone?.some((t) => LISTS.has(t)) || e.shipments.length > CHANGED_MAX || e.orgs.includes("*")) return { all: true };
  if (!e.shipments.length) return { files: [] };
  const seen = await visibleFiles(pool, v, e.shipments).catch(() => []);
  return seen.length === new Set(e.shipments).size ? { files: seen } : { all: true };
}
