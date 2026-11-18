import type { Pool } from "pg";
import { runJob } from "./carrier";
import { deliver, Retry, type DcsaCtx } from "./pint";

// The DCSA worker: eBLs on their way to other platforms (outbox rows of kind `pint`) and carrier work (kind `dcsa`:
// issuances to decide and answer, surrenders to send), one at a time, each leased while it runs so another worker
// leaves it alone. A failure that may pass is retried with a growing wait; past the last attempt the row stays failed
// for Sila to resolve (an eBL on its way stays frozen for its holder; `npm run dcsa -- retry` sends it again).

export type Log = { info: (o: object, m?: string) => void; warn: (o: object, m?: string) => void };

export async function drainTransfers(pool: Pool, ctx: DcsaCtx, log: Log, fetcher: typeof fetch = fetch, max = 5): Promise<number> {
  let n = 0;
  for (; n < max; n++) {
    const r = (await pool.query<{ id: number; kind: string; ref: string; attempts: number; payload: { job?: string } }>(
      "update outbox set status = 'working', attempts = attempts + 1, next_at = now() + interval '10 minutes' where id = (select id from outbox where kind in ('pint', 'dcsa') and status in ('pending', 'working') and next_at <= now() order by id limit 1 for update skip locked) returning id, kind, ref, attempts, payload")).rows[0];
    if (!r) break;
    try {
      const code = r.kind === "pint" ? await deliver(pool, ctx, r.ref, fetcher) : await runJob(pool, ctx, r.payload.job ?? "", r.ref, fetcher);
      await pool.query("update outbox set status = 'sent', sent_at = now(), last_error = null, payload = payload || $2 where id = $1", [r.id, { code }]);
      log.info({ kind: r.kind, job: r.payload.job, ref: r.ref, code }, "DCSA");
    } catch (e) {
      const msg = String((e as Error).message).slice(0, 500);
      const failed = r.attempts >= 10;
      await pool.query("update outbox set status = $2, last_error = $3, next_at = now() + ($4 || ' seconds')::interval where id = $1", [r.id, failed ? "failed" : "pending", msg, String(Math.min(3600, 2 ** r.attempts * 15))]);
      log.warn({ kind: r.kind, job: r.payload.job, ref: r.ref, err: msg, attempts: r.attempts, failed, retry: e instanceof Retry }, "DCSA");
    }
  }
  return n;
}
