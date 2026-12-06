import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";

// The production bundle: the server and its scripts with the shared rules compiled in, dependencies left to
// node_modules, the migrations and the EAEU tariff (ТН ВЭД) beside it.
const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.resolve(here, "..");
const core = path.resolve(root, "../web/src/lib/sila");
const ledger = path.resolve(root, "../web/src/lib/ledger");
fs.rmSync(path.join(root, "dist"), { recursive: true, force: true });
await build({
  entryPoints: { main: "src/main.ts", "pdf-worker": "src/pdf/worker.ts","scripts/seed": "scripts/seed.ts", "scripts/import-reference": "scripts/import-reference.ts", "scripts/create-admin": "scripts/create-admin.ts", "scripts/db-reset": "scripts/db-reset.ts", "scripts/ledger": "scripts/ledger.ts", "scripts/verify-proof": "scripts/verify-proof.ts", "scripts/dcsa": "scripts/dcsa.ts", "scripts/migrate": "src/db/migrate-cli.ts" },
  absWorkingDir: root, outdir: "dist", bundle: true, platform: "node", target: "node22", format: "esm", packages: "external", sourcemap: true,
  alias: { "@core": core, "@ledger": ledger },
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
  logLevel: "info",
});
fs.mkdirSync(path.join(root, "dist/data"), { recursive: true });
// the home tariff (web/src/lib/sila/home.ts: HOME.tariff.file)
fs.copyFileSync(path.resolve(root, "../web/public/data/ru-tariff.json"), path.join(root, "dist/data/ru-tariff.json"));
// UN/LOCODE, for the places goods leave from
fs.cpSync(path.resolve(root, "../web/public/data/locode"), path.join(root, "dist/data/locode"), { recursive: true });
// the showcase's files (src/core/showcase.ts), loaded on a first start with the demo account
fs.copyFileSync(path.join(root, "data/showcase.json.gz"), path.join(root, "dist/data/showcase.json.gz"));
// the fonts Sila's PDFs are drawn in, Cyrillic included (src/pdf/kit.ts)
fs.cpSync(path.join(root, "assets/fonts"), path.join(root, "dist/fonts"), { recursive: true });
