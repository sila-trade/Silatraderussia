import type { Pool } from "pg";
import { fileHref } from "@core/actions";
import { retentionNotices } from "../core/closed-files";
import { bump } from "./burst";
import { queueMail } from "./outbox";
import type { Config } from "../config";

/** Ninety days before a closed file's records are destroyed, its importer is told, once (the count of its key says so). */
export async function noticeRetention(pool: Pool, config: Pick<Config, "TRADE_RECORDS_YEARS" | "PUBLIC_URL">): Promise<number> {
  let sent = 0;
  for (const f of await retentionNotices(pool, config.TRADE_RECORDS_YEARS)) {
    if ((await bump(pool, `retention:${f.id}`, 20 * 365 * 86_400)) !== 1) continue;
    const on = new Date(Date.parse(f.closed) + config.TRADE_RECORDS_YEARS * 365 * 86_400_000).toISOString().slice(0, 10);
    await queueMail(pool, f.to, "retention", { file: f.id, closed: f.closed, on, url: `${config.PUBLIC_URL.replace(/\/$/, "")}${fileHref("trade", f.id)}` }, "ru");
    sent++;
  }
  return sent;
}
