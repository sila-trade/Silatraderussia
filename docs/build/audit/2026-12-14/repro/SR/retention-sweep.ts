// SR (second audit, 14 December 2026): the retention sweep run once against a copy of the stand's database whose closed
// files were moved six years back (`update shipments set closed_at = now() - interval '6 years', updated_at = ...`).
// Run from server/: DATABASE_URL=postgres://sila:sila@127.0.0.1:5432/sila_sr_ledger npx tsx ../docs/build/audit/2026-12-14/repro/SR/retention-sweep.ts
import { installServerEnv } from "../../../../../../server/src/core/env";
import { useRowSecret } from "../../../../../../server/src/core/sealed";
import { connect } from "../../../../../../server/src/db/client";
import { sweepClosedFiles } from "../../../../../../server/src/core/closed-files";
async function main() {
  if (!/sila_sr_/.test(process.env.DATABASE_URL ?? "")) throw new Error("SR's copies only");
  installServerEnv(); useRowSecret(process.env.APP_SECRET!);
  const { pool, close } = await connect(process.env.DATABASE_URL!, "pg", 2);
  console.log("swept", await sweepClosedFiles(pool, 5));
  await close();
}
main();
