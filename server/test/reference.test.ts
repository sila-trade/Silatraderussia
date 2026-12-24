import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { resetEnv } from "@core/env";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { projection } from "../src/core/projection";
import type { Getter } from "../src/lib/get";
import { freshDb } from "./db";

let pool: Pool, close: () => Promise<void>;

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
});
afterAll(async () => { await close(); });

// FATF's lists, from HM Treasury's advisory notice on GOV.UK (the June 2026 one, as GOV.UK's content API serves it):
// read whole or not at all, kept by the day FATF published them, and weighed by on the server and in each viewer's state.
describe("FATF's lists of high-risk and monitored jurisdictions", () => {
  const JUNE = fs.readFileSync(path.join(__dirname, "fixtures/hmt-advisory-notice-june-2026.json"), "utf8");
  const answer = (body: string): Getter => async (url) => ({ status: 200, type: "application/json", url, body: Buffer.from(body) });
  // FATF's next lists, as the notice would carry them: three jurisdictions off the monitored list
  const october = JUNE.replace("On 19 June 2026, the FATF published", "On 30 October 2026, the FATF published")
    .replace(/\s*<li>Monaco<\/li>/, "").replace(/\s*<li>Bulgaria<\/li>/, "").replace(/\s*<li>Côte d’Ivoire<\/li>/, "");
  afterAll(async () => { (await import("@core/diligence")).setCountryRisk(); });

  it("reads both lists whole, each name as the country it is, and the day FATF published them", async () => {
    const { readNotice } = await import("../src/reference/country-risk");
    const { fatfLists } = await import("@core/diligence");
    const r = readNotice(JSON.parse(JUNE));
    expect(r).toMatchObject({ asOf: "2026-06-19", callForAction: ["IR", "KP", "MM"], published: "2026-06-22T10:00:07+01:00" });
    // (Lao PDR, Côte d'Ivoire, the Democratic Republic of the Congo, the British Virgin Islands among them)
    expect(r.monitored).toEqual([...fatfLists().monitored].sort());
    expect(r.source.en).toBe("FATF's lists of 19 June 2026, as HM Treasury republishes them");
  });

  it("refuses a notice it can't read whole: a list missing, a name it doesn't know, no day", async () => {
    const { readNotice } = await import("../src/reference/country-risk");
    const notice = (body: string) => ({ details: { body } });
    const html = JSON.parse(JUNE).details.body as string;
    expect(() => readNotice(notice(html.replace(/High-Risk Jurisdictions subject to a Call for Action/g, "Other jurisdictions")))).toThrow(/doesn't hold both of FATF's lists/);
    expect(() => readNotice(notice(html.replace("<li>Kenya</li>", "<li>Atlantis</li>")))).toThrow(/names not known: Atlantis/);
    expect(() => readNotice(notice(html.replace(/On 19 June 2026, the FATF published/, "The FATF published")))).toThrow(/the day FATF published/);
  });

  it("keeps each plenary's lists and weighs countries by the latest, here and in each viewer's state", async () => {
    const { refreshCountryRisk, riskFrom, latestCountryRisk } = await import("../src/reference/country-risk");
    const { countryRisk, fatfLists } = await import("@core/diligence");
    const url = "https://notice.example/api";
    expect(await refreshCountryRisk(pool, riskFrom(url, answer(JUNE)))).toMatchObject({ asOf: "2026-06-19", changed: true });
    expect(countryRisk("MC")).toBe("monitored");
    // the same notice the next day: the same lists, read again
    expect(await refreshCountryRisk(pool, riskFrom(url, answer(JUNE)))).toMatchObject({ changed: false });
    expect((await pool.query("select count(*)::int as n from ref_country_risk")).rows[0].n).toBe(1);
    // FATF's next plenary: Monaco, Bulgaria and Côte d'Ivoire off the monitored list, applied as read
    expect(await refreshCountryRisk(pool, riskFrom(url, answer(october)))).toMatchObject({ asOf: "2026-10-30", changed: true });
    expect([countryRisk("MC"), countryRisk("BG"), countryRisk("CI"), countryRisk("LB"), countryRisk("IR")]).toEqual([undefined, undefined, undefined, "monitored", "callForAction"]);
    expect(fatfLists()).toMatchObject({ asOf: "2026-10-30", source: { en: "FATF's lists of 30 October 2026, as HM Treasury republishes them" } });
    expect((await latestCountryRisk(pool))?.monitored).toHaveLength(19);
    const st = await projection(pool, { kind: "seat", ws: "trade", org: "kap", person: "p-kap" });
    expect(st.countryRisk).toMatchObject({ asOf: "2026-10-30", callForAction: ["IR", "KP", "MM"] });
    expect(st.countryRisk?.monitored).not.toContain("MC");
    // a notice it can't read changes nothing
    await expect(refreshCountryRisk(pool, riskFrom(url, answer(october.replace("<li>Kenya</li>", "<li>Atlantis</li>"))))).rejects.toThrow(/Atlantis/);
    await expect(refreshCountryRisk(pool, riskFrom(url, async (u) => ({ status: 503, type: "text/plain", url: u, body: Buffer.from("") })))).rejects.toThrow(/HTTP 503/);
    expect(fatfLists().asOf).toBe("2026-10-30");
  });
});

// The Bank of Russia's daily table (cbr.ru, XML_daily.asp), in windows-1251, each currency in roubles per its nominal.
// The stand-in answers in the bank's format with round figures of its own: the test is of the reading, not the market.
describe("exchange rates from the Bank of Russia", () => {
  const TABLE = [["USD", 1, "81,2345"], ["EUR", 1, "94,1000"], ["CNY", 1, "11,3200"], ["INR", 10, "9,5400"], ["JPY", 100, "53,2100"], ["AED", 1, "22,1200"],
    ["TRY", 10, "23,5000"], ["KZT", 100, "15,8700"], ["BYN", 1, "24,9000"], ["GBP", 1, "107,4500"], ["UZS", 10000, "64,1000"], ["AMD", 100, "20,7300"]] as const;
  const xml = (date: string, rows: readonly (readonly [string, number, string])[]) => new TextEncoder().encode(`<?xml version="1.0" encoding="windows-1251"?><ValCurs Date="${date}" name="Foreign Currency Market">${rows.map(([c, n, v], i) => `<Valute ID="R${i}"><NumCode>000</NumCode><CharCode>${c}</CharCode><Nominal>${n}</Nominal><Name>x</Name><Value>${v}</Value></Valute>`).join("")}</ValCurs>`);
  const feed: Getter = async (url) => {
    expect(url).toBe("https://fx.example/scripts/XML_daily.asp");
    return { status: 200, type: "application/xml", url, body: Buffer.from(xml("04.10.2026", TABLE)) };
  };
  it("keeps the day's table, and the rules convert with it here and in each viewer's state", async () => {
    const { fxFrom, refreshRates, latestRates } = await import("../src/reference/fx");
    const { toRub, ratesAsOf } = await import("@core/tariff");
    expect(await refreshRates(pool, fxFrom("https://fx.example/", feed))).toEqual({ day: "2026-10-04", currencies: TABLE.length });
    const fx = await latestRates(pool);
    expect(fx).toMatchObject({ date: "2026-10-04", source: "Bank of Russia" });
    expect(fx!.rub.USD).toBeCloseTo(81.2345, 8);
    // an invoice in rupees or yen is converted at its own rate, per its own nominal, not the dollar's
    expect(toRub(1000, "USD")).toBeCloseTo(81234.5, 2);
    expect(toRub(100000, "INR")).toBeCloseTo(95400, 2);
    expect(toRub(1000000, "JPY")).toBeCloseTo(532100, 2);
    expect(ratesAsOf()).toEqual({ date: "2026-10-04", source: "Bank of Russia" });
    const st = await projection(pool, { kind: "seat", ws: "trade", org: "kap", person: "p-kap" });
    expect(st.fx?.rub.CNY).toBeCloseTo(11.32, 8);
    // the same day again changes nothing
    expect((await refreshRates(pool, fxFrom("https://fx.example", feed))).day).toBe("2026-10-04");
    expect((await pool.query("select count(*)::int as n from ref_fx_rates")).rows[0].n).toBe(TABLE.length);
  });
  it("keeps each day's table, and hands out the days asked for, never one filled from another", async () => {
    const { fxFrom, refreshRates, ratesOn } = await import("../src/reference/fx");
    const { atRatesOf, toRub } = await import("@core/tariff");
    const day = (d: string, usd: string): Getter => async (url) => ({ status: 200, type: "application/xml", url, body: Buffer.from(xml(d, TABLE.map((r) => (r[0] === "USD" ? ["USD", 1, usd] as const : r)))) });
    await refreshRates(pool, fxFrom("https://fx.example", day("02.10.2026", "80,0000")));
    await refreshRates(pool, fxFrom("https://fx.example", day("03.10.2026", "90,0000")));
    const t = await ratesOn(pool, ["2026-10-02", "2026-10-03", "2026-09-01"]);
    expect(Object.keys(t).sort()).toEqual(["2026-10-02", "2026-10-03"]);
    // a day with no table of its own has the last one before it (a Sunday, a Monday, a day after the holidays), kept under its own day
    const last = (await pool.query<{ d: string }>("select max(day) as d from ref_fx_rates where day <= '2026-10-05'")).rows[0].d;
    expect(Object.keys(await ratesOn(pool, ["2026-10-05"]))).toEqual([last]);
    expect(atRatesOf("2026-10-02", () => toRub(1, "USD"))).toBe(80);
    expect(atRatesOf("2026-09-01", () => toRub(1, "USD"))).toBe(toRub(1, "USD"));
    expect(await ratesOn(pool, [])).toEqual({});
  });
  it("refuses a table that isn't the bank's", async () => {
    const { fxFrom, refreshRates } = await import("../src/reference/fx");
    const bad: Getter = async (url) => ({ status: 200, type: "application/json", url, body: Buffer.from(JSON.stringify([{ date: "2026-10-05", base: "EUR", quote: "USD", rate: 1.1 }])) });
    await expect(refreshRates(pool, fxFrom("https://fx.example", bad))).rejects.toThrow(/usable rows/);
    // (the bank's own format, with too few currencies to be its table)
    const few: Getter = async (url) => ({ status: 200, type: "application/xml", url, body: Buffer.from(xml("05.10.2026", [["USD", 1, "81,2"]])) });
    await expect(refreshRates(pool, fxFrom("https://fx.example", few))).rejects.toThrow(/usable rows/);
    const down: Getter = async (url) => ({ status: 503, type: "text/plain", url, body: Buffer.from("") });
    await expect(refreshRates(pool, fxFrom("https://fx.example", down))).rejects.toThrow(/HTTP 503/);
  });
});
