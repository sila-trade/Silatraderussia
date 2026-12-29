// LM stand only: the demo seeded with the Bank of Russia's table already installed, so the file checks see rates.
import { connect } from "../src/db/client";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { loadConfig } from "../src/config";
import { installRates } from "../src/reference/fx";
installServerEnv();
loadTariffFile(tariffPath(process.env.TARIFF_FILE));
const { pool, close } = await connect(process.env.DATABASE_URL!, "pg", 2);
console.log("rates", (await installRates(pool))?.date);
await loadScenario(pool, "demo", { password: process.env.FIXTURE_PASSWORD, config: loadConfig() });
console.log("seeded");
await close();
