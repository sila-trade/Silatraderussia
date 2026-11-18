import type { Pool } from "pg";
import { execute, systemCaller } from "../core/execute";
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

/** Every live file's checks as the rules read now (recheckFiles): on start, after a release changed a rule or its wording. */
export async function recheckOpenFiles(pool: Pool): Promise<number> {
  const out = await execute(pool, SYSTEM, "recheckFiles", [], `recheck-files:${new Date().toISOString()}`);
  return Number(out.result ?? 0);
}

/** Kuwait's tariff in a new version: the files not yet declared take it (retariffFiles), once per version. */
export async function retariffOpenFiles(pool: Pool, version: number): Promise<number> {
  const out = await execute(pool, SYSTEM, "retariffFiles", [], `retariff-files:${version}`);
  return Number(out.result ?? 0);
}
