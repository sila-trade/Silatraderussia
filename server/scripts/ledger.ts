import { loadConfig } from "../src/config";
import { connect } from "../src/db/client";
import { buildBatch, proofsForFile } from "../src/ledger/batch";
import { checkLedger } from "../src/ledger/check";
import { ensureGenesis } from "../src/ledger/genesis";
import { installServerEnv } from "../src/core/env";
import { useRowSecret } from "../src/core/sealed";

// The evidence ledger by hand: `check` (every history, batch and row), `batch` (put the waiting events in a batch now),
// `proof <sha256>` (the proof bundles for a file), `genesis` (start the histories of a database loaded before the ledger).

const [cmd, arg] = process.argv.slice(2);
const config = loadConfig();
installServerEnv();
// the key the request links are stored sealed under, as main.ts installs it: the rows' digests are read through it
useRowSecret(config.APP_SECRET, config.APP_SECRET_PREVIOUS);
const { pool, close } = await connect(config.DATABASE_URL, config.DB_DRIVER, 2);
try {
  if (cmd === "check") {
    const r = await checkLedger(pool, arg ? { chain: arg } : {});
    console.log(`${r.chains} histories, ${r.events} events, ${r.batches} batches, ${r.rows} rows checked`);
    for (const p of r.problems) console.log(`PROBLEM ${p.kind} ${p.where}: ${p.why}`);
    process.exitCode = r.problems.length ? 1 : 0;
  } else if (cmd === "batch") {
    const b = await buildBatch(pool);
    console.log(b ? `batch ${b.n}: ${b.size} events, root ${b.root}` : "nothing waiting");
  } else if (cmd === "proof" && arg) {
    console.log(JSON.stringify(await proofsForFile(pool, arg.toLowerCase()), null, 2));
  } else if (cmd === "genesis") {
    console.log(`${await ensureGenesis(pool)} histories started`);
  } else {
    console.log("usage: ledger check [chain] | batch | proof <sha256> | genesis");
    process.exitCode = 2;
  }
} finally { await close(); }
