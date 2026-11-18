import type { Q } from "../db/q";

/** Queue a document for the reader to read and be measured against (in the command's transaction). */
export async function queueMeasure(q: Q, docId: string) {
  await q.query("insert into outbox (kind, ref, payload) values ('reader', $1, $2)", [docId, { doc: docId }]);
}
