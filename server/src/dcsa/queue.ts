import type { Q } from "../db/q";

/** Queue an eBL that was sent to another platform (the command's hook, in its transaction); dcsa/pint.ts sends it. */
export async function queueTransfer(q: Q, docId: string) {
  await q.query("insert into outbox (kind, ref, payload) values ('pint', $1, $2)", [docId, { doc: docId }]);
}

/** Queue work for the DCSA worker in the same transaction: an issuance to decide and answer, a surrender to send. */
export async function queueJob(q: Q, job: "issue" | "surrender", ref: string) {
  await q.query("insert into outbox (kind, ref, payload) values ('dcsa', $1, $2)", [ref, { job }]);
}
