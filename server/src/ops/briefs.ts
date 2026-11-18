import { createHash } from "node:crypto";
import type { Pool } from "pg";
import type { Change } from "../http/bus";
import { changeOf } from "../http/refresh";
import { briefOf, monthBefore, monthOf, sharedIn } from "@core/brief";
import { briefId } from "@core/actions";
import { POSTS } from "@core/catalog";
import { storeBlob } from "../core/blobs";
import { execute, systemCaller } from "../core/execute";
import { projection } from "../core/projection";
import { briefPdf } from "../pdf/brief";
import type { Seal } from "../pdf/seal";
import { homeAt } from "../../../web/src/lib/format";
import { OPERATOR } from "@core/gov";

// Each post's integrity brief for the month just ended, made at the start of the next (in the daily round): counted
// from the files shared with the post during the month, as its head sees them, made into a PDF, kept with its
// fingerprint (`recordBrief`, in the ledger), and the head told. A brief already kept is never made again; a post with
// no head yet, or with no file shared during the month, gets none.

const SYSTEM = systemCaller("system");

export async function makeBriefs(pool: Pool, o: { publicUrl: string; seal: Seal | null; now?: number }, publish: (c: Change) => void): Promise<string[]> {
  const now = o.now ?? Date.now();
  const month = monthBefore(monthOf(now));
  // the month at home: from its first day's midnight there to the next month's
  const from = homeAt(`${month}-01`), to = homeAt(`${monthOf(Date.parse(from) + 32 * 86_400_000)}-01`);
  const made: string[] = [];
  for (const post of Object.keys(POSTS)) {
    const id = briefId(post, month);
    if ((await pool.query("select 1 from briefs where id = $1", [id])).rowCount) continue;
    const head = (await pool.query<{ id: string; org: string }>(
      `select p.id, p.org from people p join orgs o on o.id = p.org
        where o.kind = 'customs' and (p.data->>'admin')::boolean and p.data->>'left' is null and p.data->>'post' = $1 order by p.id limit 1`, [post])).rows[0];
    if (!head) continue;
    const ids = (await pool.query<{ id: string }>(
      `select id from shipments where shared and post = $1
        and coalesce(data->'customs'->>'reachedAt', data->'customs'->>'sharedAt', data->>'createdAt')::timestamptz >= $2 and coalesce(data->'customs'->>'reachedAt', data->'customs'->>'sharedAt', data->>'createdAt')::timestamptz < $3`,
      [post, from, to])).rows.map((r) => r.id);
    if (!ids.length) continue;
    const st = await projection(pool, { kind: "seat", ws: "customs", org: head.org, person: head.id, post }, { files: ids });
    const files = sharedIn(st, post, month);
    if (!files.length) continue;
    const figures = briefOf(st, files, now);
    const at = new Date(now);
    const pdf = await briefPdf(st, { id, post, month, figures, at }, o.publicUrl, o.seal);
    const buf = Buffer.from(pdf.bytes);
    const sha256 = createHash("sha256").update(buf).digest("hex");
    await storeBlob(pool, sha256, buf, "application/pdf", OPERATOR);
    const out = await execute(pool, SYSTEM, "recordBrief", [post, month, figures, { sha256, size: buf.length, pages: pdf.pages }], `brief:${id}`, { publicUrl: o.publicUrl });
    if (out.changed && !out.quiet) publish(changeOf(out));
    if (!out.replay) made.push(id);
  }
  return made;
}
