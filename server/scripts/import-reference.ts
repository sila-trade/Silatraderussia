import { connect } from "../src/db/client";
import { tariffPath } from "../src/core/env";
import { importTariff } from "../src/reference/tariff";

// Import the EAEU tariff (ТН ВЭД ЕАЭС) into the reference tables as a new version, and make it the active one. The same
// file the rules read (web/public/data/ru-tariff.json, HOME.tariff.file); importing the same file twice changes nothing. The server does this
// itself when it starts; this is for a database it doesn't serve.
const { pool, close } = await connect(process.env.DATABASE_URL!, (process.env.DB_DRIVER ?? "pg") as "pg" | "neon", 2);
try {
  const v = await importTariff(pool, tariffPath(process.env.TARIFF_FILE));
  console.log(`tariff version ${v.id} active: ${v.lines} lines (${v.checksum.slice(0, 12)})${v.imported ? "" : ", already imported"}`);
} finally { await close(); }
