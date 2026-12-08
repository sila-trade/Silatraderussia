import type { Pool } from "pg";
import type { Q } from "../db/q";

// The command log (core/execute.ts) keeps what each command carried and answered for its days only (COMMAND_LOG_DAYS):
// the arguments repeat what the files hold, people's names and papers among them, and the ledger and the files are the
// record. Past the days, or at once when the account or the company it came from goes, only the name, the company, the
// person, the outcome and the time stay (152-ФЗ ст. 5 ч. 7; isms/privacy.md; QA AR-11). A refused command kept only its
// arguments' fingerprint and its reason already, so its answer stays: the same request sent again is refused alike.

const ERASED = `args = '{"erased":true}'::jsonb, result = case when status = 'refused' then result end, erased_at = now()`;

/** The log's arguments and answers past the days kept, the oldest first, in batches of n until none is left (the hourly sweep). */
export async function eraseOldCommands(pool: Pool, days: number, n = 1000) {
  let total = 0, done: number;
  do {
    done = (await pool.query(`update commands set ${ERASED} where id in (select id from commands
      where erased_at is null and created_at < now() - make_interval(days => $1) order by created_at limit $2)`, [days, n])).rowCount ?? 0;
    total += done;
  } while (done === n);
  return total;
}

/** What the commands of these accounts or companies carried, erased when they leave Sila. */
export async function eraseCommandsOf(q: Q, who: { users?: string[]; orgs?: string[] }) {
  return (await q.query(`update commands set ${ERASED} where erased_at is null and (user_id = any($1::uuid[]) or org = any($2))`,
    [who.users ?? [], who.orgs ?? []])).rowCount ?? 0;
}
