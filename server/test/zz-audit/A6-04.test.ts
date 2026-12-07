import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { loadConfig } from "../../src/config";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { loadScenario } from "../../src/core/fixtures";
import { diligenceDue, diligenceFrom } from "../../src/diligence/diligence";
import type { Getter } from "../../src/lib/get";
import { freshDb } from "../db";

// A6-04: due diligence keeps the names of people acting for a Russian company away from a source abroad (pepCheck:
// "152-ФЗ, ст. 12"), but its registry check sends every Russian party's name and registration number to the Global LEI
// register (GLEIF, api.gleif.org): for an individual entrepreneur (ИП) that is the person's full name and ОГРНИП.
// isms/privacy.md lists Google and Wikidata as the only transfers out of Russia in production.

let pool: Pool, close: () => Promise<void>;
const asked: string[] = [];
const stub: Getter = async (url) => {
  asked.push(url);
  const body = new URL(url).host === "gleif.test" ? '{"data":[]}' : '{"head":{"vars":[]},"results":{"bindings":[]},"Status":0,"Answer":[]}';
  return { status: 200, body: Buffer.from(body), type: "application/json", url };
};


beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
  // a Russian supplier that is an individual entrepreneur: its name is a person's full name
  await pool.query(`update orgs set data = jsonb_set(data, '{name}', $2::jsonb) where id = $1`,
    ["dalprodukt", JSON.stringify({ en: "IP Ivanov Ivan Ivanovich", ru: "ИП Иванов Иван Иванович" })]);
});
afterAll(async () => { await close(); });

describe("A6-04: a Russian party's personal data stays in Russia during due diligence", () => {
  it("doesn't send an individual entrepreneur's name (a person's full name) to a register abroad", async () => {
    const config = { ...loadConfig(), DILIGENCE: "on" as const, GLEIF_BASE: "https://gleif.test/api/v1", WIKIDATA_SPARQL: "https://wikidata.test/sparql", RDAP_BASE: "https://rdap.test", DOH_BASE: "https://doh.test/resolve", VIES_BASE: "https://vies.test" };
    const ctx = diligenceFrom(config, stub, async () => {})!;
    const country = (await pool.query<{ c: string }>("select data->>'country' as c from orgs where id = 'dalprodukt'")).rows[0].c;
    expect(country).toBe("RU");
    await diligenceDue(pool, ctx, { info: () => {}, warn: () => {} }, () => {}, 1, "dalprodukt");
    const abroad = asked.filter((u) => /gleif\.test|wikidata\.test/.test(u)).map((u) => decodeURIComponent(u));
    const personal = abroad.filter((u) => /Ivanov|Иванов/.test(u));
    console.log(`A6-04: ${asked.length} requests; to registers abroad with the ИП's name: ${personal.length}, e.g. ${personal.slice(0, 2).map((u) => u.replace(/^https:\/\/gleif\.test\/api\/v1/, "GLEIF")).join(" | ")}`);
    expect(personal).toEqual([]);
  });
});
