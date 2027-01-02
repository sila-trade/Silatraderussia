// Add t4's own companies (from world.json, built by t4-world.ts) to the t4 stand, as the stand's seed loads the demo:
// with the app's own loader (core/fixtures.ts loadState), each person a sign-in at the stand's Keycloak.
import fs from "node:fs";
import { connect } from "../src/db/client";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadState } from "../src/core/fixtures";
import { emptyState } from "../src/core/rows";
import { loadConfig } from "../src/config";
installServerEnv(); loadTariffFile(tariffPath(process.env.TARIFF_FILE));
const all = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const part: any = emptyState(all.seededAt); part.v = all.v;
for (const [k, o] of Object.entries(all.orgs) as any) if (k.startsWith("t4")) part.orgs[k] = o;
for (const [k, p] of Object.entries(all.people) as any) if (p.org.startsWith("t4")) part.people[k] = { ...p, email: p.email.replace("t4-importer@", "t4-imp@").replace("t4-broker@", "t4-brk@").replace("t4-importer2@", "t4-imp2@") };
for (const pp of all.papers.filter((x: any) => x.org.startsWith("t4"))) { part.papers.push(pp); part.docs[pp.doc] = all.docs[pp.doc]; }
const { pool, close } = await connect(process.env.DATABASE_URL!, "pg", 2);
const had = (await pool.query("select count(*)::int n from orgs where id like 't4%'")).rows[0].n;
if (had) throw new Error("t4's companies are in already");
await loadState(pool, part, { password: process.env.T4_PASSWORD, config: loadConfig(), accounts: true });
console.log("loaded", Object.keys(part.orgs), Object.values(part.people).map((p: any) => p.email));
await close();
