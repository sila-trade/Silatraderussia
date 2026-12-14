// FD stand (not part of any suite): the demo seed plus the bank seats the demo lacks, loaded into the FD stand's own
// database with sign-ins for every person (FIXTURE_PASSWORD), the way the test reset loads a state.
// Run from server/: set -a; . <stand env>; set +a; npx tsx ../docs/build/audit/2026-12-14/repro/FD/stand-seats.mts
import { COMMANDS } from "../../../../../../web/src/lib/sila/actions";
import { seed } from "../../../../../../web/src/lib/sila/seed";
import { resetEnv, setEnv } from "../../../../../../web/src/lib/sila/env";
import { bankRoleWords } from "../../../../../../web/src/lib/sila/desk-page";
import { holdingBank } from "../../../../../../web/src/lib/sila/money";
import { installServerEnv, loadTariffFile, tariffPath } from "../../../../../../server/src/core/env";
import { loadState } from "../../../../../../server/src/core/fixtures";
import { connect } from "../../../../../../server/src/db/client";
import { loadConfig } from "../../../../../../server/src/config";
import { wipeKcUsers } from "../../../../../../server/src/auth/kc-admin";

installServerEnv(); loadTariffFile(tariffPath());
resetEnv(); setEnv({ fabricate: false });
const st = seed(new Date().toISOString());
const f = (id: string) => st.shipments.find((s) => s.id === id)!;
const tryDo = (what: string, fn: () => unknown) => { try { fn(); console.log("ok  ", what); } catch (e) { console.log("FAIL", what, (e as Error).message); } };
// the nominated bank on the credit (S-14)
tryDo("0415 seller names its bank", () => COMMANDS.nameSellerBank(st, { org: "siam", person: "p-somchai" }, "SF-26-0415", { name: "Chao Phraya Export Bank", country: "TH", email: "lc@cpexportbank.example" }));
// the collection: the importer's collecting bank (S-16) and the seller's remitting bank (S-15)
tryDo("0405 importer names its collecting bank", () => COMMANDS.nameBank(st, { org: "yugstroy", person: "p-akuznetsov" }, "SF-26-0405", "severny"));
tryDo("0405 seller names its remitting bank", () => COMMANDS.nameSellerBank(st, { org: "izmir", person: "p-emre" }, "SF-26-0405", { name: "Aegean Trade Bank", country: "TR", email: "collections@aegeantrade.example" }));
// the goods consigned to the issuing bank (S-18, and with its credit S-19: two roles on one file), and the buyer's bank
// on a file paid in advance (S-17): set on the file as a bill to the bank's order and a financing file leave them
f("SF-26-0415").bankHold = { bank: "severny" };
f("SF-26-0361").bank = "severny";
for (const id of ["SF-26-0415", "SF-26-0405", "SF-26-0361"]) {
  const s = f(id);
  console.log(id, s.payment, "bank", s.bank, "sellerBank", s.sellerBank, "hold", holdingBank(s), "roles:", Object.values(st.orgs).filter((o) => o.kind === "bank").map((o) => `${o.id}=${bankRoleWords(s, o.id)?.en ?? "-"}`).join(" "));
}
for (const o of Object.values(st.orgs).filter((o) => o.kind === "bank")) console.log("bank", o.id, o.verified, o.member, Object.values(st.people).filter((p) => p.org === o.id).map((p) => `${p.id}:${p.email}`).join(" "));
if (process.argv.includes("--load")) {
  const config = loadConfig();
  const { pool, close } = await connect(config.DATABASE_URL, config.DB_DRIVER, 2);
  const tables = (await pool.query<{ tablename: string }>("select tablename from pg_tables where schemaname = 'public' and tablename not like 'ref\\_%'")).rows.map((r) => r.tablename);
  const guarded = ["audit", "ledger_events", "ledger_batches", "signatures"];
  for (const t of guarded) await pool.query(`alter table "${t}" disable trigger user`);
  await pool.query(`truncate ${tables.map((t) => `"${t}"`).join(", ")} restart identity`);
  for (const t of guarded) await pool.query(`alter table "${t}" enable trigger user`);
  await pool.query("alter sequence file_seq restart with 1001");
  await wipeKcUsers(config);
  await loadState(pool, st, { password: process.env.FIXTURE_PASSWORD, config, accounts: true });
  console.log("loaded into", config.DATABASE_URL.replace(/\/\/[^@]*@/, "//"));
  await close();
}
