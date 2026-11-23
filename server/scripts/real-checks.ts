// Sila's party checks on real companies, from the real sources: the five sanctions lists, then due diligence (people in
// public office, the LEI register and its ownership records, the news, the e-mail domain, the papers). What Sila would
// conclude about each, printed: what refuses it at once, what goes to a reviewer, what each source said.
//
// It runs on a scratch database (its name must contain "check" or "test"; it is wiped first). The companies are invited
// by the demo's importer as a buyer would; their invitations wait in that database's outbox and are never sent.
//
//   DATABASE_URL=postgresql://…/sila_check npx tsx scripts/real-checks.ts [companies.json]
//
// companies.json: [{ "name": "Almarai Company", "country": "SA", "email": "contact@almarai.com", "registryNo": "1010084223" }, …]
// A company with its registration number gives it as a supplier would (with a stand-in extract and account), so the
// register's confirmation of the number is seen too.
import { createHash } from "node:crypto";
import fs from "node:fs";
import { sql } from "drizzle-orm";
import { riskOf, verdict } from "@core/diligence";
import type { Org } from "@core/types";
import { connect } from "../src/db/client";
import { migrate } from "../src/db/migrate";
import { loadConfig } from "../src/config";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { storeBlob } from "../src/core/blobs";
import { execute } from "../src/core/execute";
import { loadScenario } from "../src/core/fixtures";
import { diligenceDue, diligenceFrom } from "../src/diligence/diligence";
import { importTariff } from "../src/reference/tariff";
import { refreshLists, screenDue, screeningFrom } from "../src/screening/screening";

type Company = { name: string; country: string; email: string; registryNo?: string; authority?: string };

/** Real suppliers of goods Russia imports, and two the lists name, so the checks are seen both ways. */
const DEFAULT: Company[] = [
  { name: "Almarai Company", country: "SA", email: "contact@almarai.com", registryNo: "1010084223", authority: "Ministry of Commerce, Saudi Arabia" },
  { name: "BRF S.A.", country: "BR", email: "contact@brf-global.com" },
  { name: "KRBL Limited", country: "IN", email: "contact@krblrice.com", registryNo: "L01111DL1993PLC052845", authority: "Ministry of Corporate Affairs, India" },
  { name: "Opple Lighting Co., Ltd.", country: "CN", email: "contact@opple.com" },
  { name: "Arçelik A.Ş.", country: "TR", email: "contact@arcelik.com" },
  { name: "Porcelanosa S.A.", country: "ES", email: "contact@porcelanosa.com" },
  { name: "Thai Bridgestone Co., Ltd.", country: "TH", email: "contact@bridgestone.co.th" },
  { name: "Agthia Group PJSC", country: "AE", email: "contact@agthia.com" },
  { name: "Olam Group Limited", country: "SG", email: "contact@olamgroup.com", registryNo: "202180000W", authority: "ACRA, Singapore" },
  { name: "Hangzhou Hikvision Digital Technology Co., Ltd.", country: "CN", email: "contact@hikvision.com", registryNo: "91330000733796106P", authority: "State Administration for Market Regulation, China" },
  { name: "Islamic Republic of Iran Shipping Lines", country: "IR", email: "contact@irisl.net" },
  { name: "Gulf Star Foodstuff Trading LLC", country: "AE", email: "gulfstarfoodstuff@gmail.com" },
];

const log = { info: () => {}, warn: (o: object, m?: string) => console.error("  warn:", m ?? "", JSON.stringify(o).slice(0, 300)), error: (o: object, m?: string) => console.error("  error:", m ?? "", JSON.stringify(o).slice(0, 300)) };

async function main() {
  const companies: Company[] = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], "utf8")) : DEFAULT;
  const conn = await connect(process.env.DATABASE_URL!, "pg", 5);
  const [{ name }] = (await conn.db.execute(sql`select current_database() as name`)).rows as { name: string }[];
  if (!/check|test/.test(name)) throw new Error(`refusing to wipe ${name}: run on a database whose name contains "check" or "test"`);
  await conn.db.execute(sql`drop schema if exists drizzle cascade`);
  await conn.db.execute(sql`drop schema public cascade`);
  await conn.db.execute(sql`create schema public`);
  await migrate(conn.db, "pg");
  const pool = conn.pool;
  installServerEnv();
  loadTariffFile(tariffPath());
  await importTariff(pool, tariffPath());
  await loadScenario(pool, "demo");

  const config = loadConfig({ ...process.env, SCREENING: "on", DILIGENCE: "on" });
  // a buyer invites each as its supplier, as it would on a shipment
  const ids: string[] = [];
  for (const c of companies) {
    const out = await execute(pool, { kind: "system", actor: { org: "gorizont", person: "p-sokolova" } }, "inviteOrg", [c.name, c.country, c.email, "exporter"], `real-check:${c.email}`);
    const id = out.result as string;
    ids.push(id);
    if (!c.registryNo) continue;
    // what it gives to verify it: its number as the register keeps it; the extract and account are stand-ins
    const bytes = Buffer.from(`%PDF-1.4 real-check extract ${c.name}`), sha256 = createHash("sha256").update(bytes).digest("hex");
    await storeBlob(pool, sha256, bytes, "application/pdf", `upload:${id}`);
    await execute(pool, { kind: "system", actor: { org: id, person: `p-${id}` } }, "giveKyb", [{ registryNo: c.registryNo, authority: c.authority ?? "", signatory: "Stand-in signatory",
      iban: c.country === "SA" ? "SA35 1000 0000 1234 5678 9012" : "6222021001123456789" }, { name: "extract.pdf", size: bytes.length, sha256, mime: "application/pdf" }], `real-check-kyb:${c.email}`);
  }

  console.error("reading the sanctions lists…");
  const screening = screeningFrom(config)!;
  // (a script of its own: no screen of it to tell; a running server's kept reads are read again within a minute)
  const told = () => {};
  const lists = await refreshLists(pool, screening, log, true, told);
  if (lists.failed.length) console.error("  lists not read:", lists.failed.join(", "));
  await screenDue(pool, log, told);

  console.error("due diligence…");
  const ctx = diligenceFrom(config)!;
  for (const id of ids) await diligenceDue(pool, ctx, log, told, 1, id);

  for (const [i, id] of ids.entries()) {
    const o = { ...(await pool.query<{ data: Org }>("select data from orgs where id = $1", [id])).rows[0].data, id };
    const hits = (await pool.query<{ list: string; ref: string; listed: string; words: { ours: string; listed: string; how: string }[] }>("select list, ref, listed, words from sanction_hits where org = $1 order by jsonb_array_length(words) desc", [id])).rows;
    const v = verdict(o), r = riskOf(o);
    console.log(`\n## ${companies[i].name} (${companies[i].country}, ${companies[i].email.split("@")[1]})`);
    console.log(`risk: ${r?.risk ?? "-"} (${r?.level ?? "-"})${v.fail.length ? `  REFUSED: ${v.fail.map((x) => x.en).join("; ")}` : ""}`);
    if (hits.length) console.log(`sanctions: ${hits.slice(0, 5).map((h) => `${h.list.toUpperCase()} ${h.ref} "${h.listed}" (${h.words.map((w) => (w.how === "same" ? w.ours : `${w.ours}=${w.listed}`)).join(", ")})`).join(" | ")}${hits.length > 5 ? ` (+${hits.length - 5})` : ""}`);
    else console.log("sanctions: no match");
    for (const c of o.dd?.checks ?? []) console.log(`  ${c.key.padEnd(9)} ${c.state.padEnd(6)} ${c.note.en}${c.items?.length ? ` · ${c.items.slice(0, 3).map((x) => x.label).join(" | ")}` : ""}`);
    if (o.kyb?.given) console.log(`  gave registration ${o.kyb.given.registryNo}: registry check ${o.kyb.checks.registry.state}${o.kyb.checks.registry.ref ? ` (${o.kyb.checks.registry.ref})` : ""}`);
    if (v.review.length) console.log(`  to review: ${v.review.map((x) => x.en).join("; ")}`);
  }
  await conn.pool.end();
}

main().catch((e) => { console.error(e); process.exit(1); });
