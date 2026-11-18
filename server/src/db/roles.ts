import type { Pool } from "pg";
import { tx } from "./q";

// The app's own database login (docs/architecture/ARCHITECTURE.md §19, security finding O1). It reads and writes rows,
// never the schema: the tables, their append-only guards and the migrations belong to the login migrations run under,
// so the app's login can't alter a table, drop a guard or switch it off. On the guarded tables it may do only what each
// guard lets through: the audit takes new rows; a ledger event, once written, only joins its batch; a batch only takes
// its anchor; a signature still pending may be withdrawn. Nothing anywhere is truncated. Applied after every
// migration, as the owner (`npm run db:migrate` with APP_DB_ROLE), so a table a migration adds is granted with it.

/** What the app's login may do on each append-only table (every other table: read, add, change, remove rows). */
export const GUARDED: Record<string, string> = {
  audit: "select, insert",
  ledger_events: "select, insert, update",
  ledger_batches: "select, insert, update",
  signatures: "select, insert, update, delete",
};

const ident = (role: string) => {
  if (!/^[a-z_][a-z0-9_]{0,62}$/.test(role)) throw new Error(`not a role name: ${role}`);
  return `"${role}"`;
};

/** Grant the app's login its rights on every table and sequence there is now, and nothing more. */
export async function grantApp(pool: Pool, role: string) {
  const r = ident(role);
  await tx(pool, async (c) => {
    // nobody but the owner makes objects in the schema
    await c.query("revoke create on schema public from public");
    await c.query(`grant usage on schema public to ${r}`);
    await c.query(`revoke all on all tables in schema public from ${r}`);
    await c.query(`grant select, insert, update, delete on all tables in schema public to ${r}`);
    for (const [t, rights] of Object.entries(GUARDED)) {
      await c.query(`revoke all on "${t}" from ${r}`);
      await c.query(`grant ${rights} on "${t}" to ${r}`);
    }
    await c.query(`revoke all on all sequences in schema public from ${r}`);
    await c.query(`grant usage, select, update on all sequences in schema public to ${r}`);
  });
}
