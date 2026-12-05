import { createHash } from "node:crypto";
import type { Pool } from "pg";
import { execute, systemCaller } from "../core/execute";
import { NOT_DONE } from "../core/projection";
import { DECLARED } from "../core/rows";

// A company's papers are its account's: an importer and a brokerage give them when they register, and a shipment
// never carries them (catalog: papersFor). Files opened while the papers were a shipment's documents lose them on
// start, while they are still being prepared.

const SYSTEM = systemCaller();

/** Files still being prepared that list company papers as shipment documents: they come off (papersToAccounts). */
export async function movePapersToAccounts(pool: Pool): Promise<number> {
  const waiting = await pool.query(`select 1 from shipments where decl_state not in ${DECLARED} and not cancelled and data->'checklist' @> '[{"fromPapers": true}]' limit 1`);
  if (!waiting.rowCount) return 0;
  const out = await execute(pool, SYSTEM, "papersToAccounts", [], `papers-to-accounts:${new Date().toISOString()}`);
  return Number(out.result ?? 0);
}

/** Files to a page of a recheck: each page its own command, so none holds every live file at once (AR-05). */
export const RECHECK_PAGE = 200;

/** A command over the files `where` finds, a page of their ids at a time, until `stop` says so; how many it changed. */
async function inPages(pool: Pool, name: "recheckFiles" | "retariffFiles", where: string, key: (page: string[]) => string, size: number, stop: () => boolean) {
  const ids = (await pool.query<{ id: string }>(`select id from shipments where ${where} order by id`)).rows.map((r) => r.id);
  let n = 0;
  for (let i = 0; i < ids.length && !stop(); i += size) {
    const page = ids.slice(i, i + size);
    n += Number((await execute(pool, SYSTEM, name, [page], key(page))).result ?? 0);
  }
  return n;
}
const pageKey = (page: string[]) => createHash("sha256").update(page.join(",")).digest("hex").slice(0, 16);

/** Every live file's checks as the rules read now (recheckFiles): after start, in the background, after a release changed
 * a rule or its wording. */
export async function recheckOpenFiles(pool: Pool, size = RECHECK_PAGE, stop = () => false): Promise<number> {
  const at = new Date().toISOString();
  return inPages(pool, "recheckFiles", NOT_DONE, (p) => `recheck-files:${at}:${pageKey(p)}`, size, stop);
}

/** the ТН ВЭД in a new version: the files not yet declared take it (retariffFiles), each page once per version (a
 * restart part-way takes the pages it hadn't). */
export async function retariffOpenFiles(pool: Pool, version: number, size = RECHECK_PAGE, stop = () => false): Promise<number> {
  return inPages(pool, "retariffFiles", `not cancelled and decl_state not in ${DECLARED}`, (p) => `retariff-files:${version}:${pageKey(p)}`, size, stop);
}
