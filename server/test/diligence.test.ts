import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { resetEnv, setEnv } from "@core/env";
import { accountProblem, countryRisk, fatfLists, iban, registryProblem, riskOf, verdict } from "@core/diligence";
import { handChecks, reviewOf, reviewSummary } from "@core/review";
import type { DdCheck, Org, State, Verification } from "@core/types";
import { Bus, type Change } from "../src/http/bus";
import { buildApp } from "../src/app";
import { storeBlob } from "../src/core/blobs";
import { execute } from "../src/core/execute";
import { loadConfig } from "../src/config";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { diligenceDue, diligenceFrom, type DiligenceCtx } from "../src/diligence/diligence";
import { countryRiskCheck } from "../src/ops/status";
import { importTariff } from "../src/reference/tariff";
import { refreshLists, screenAgainst, screenDue, screeningFrom } from "../src/screening/screening";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { nameMatch, words } from "../src/screening/match";
import type { Getter, Sender } from "../src/lib/get";
import { allKcUsers, deleteKcUser } from "../src/auth/kc-admin";
import { browsers } from "./browser";
import { freshDb, lastSignCode } from "./db";
import { onePage } from "./one-page";

// Due diligence on every party, by one method (docs/adr/0021): a company that comes into play is checked automatically
// against the public sources (Wikidata's public office holders, the Global LEI register and its parents,
// RDAP), each as recorded from the source (the parent record and the people edited for the test); the risk follows from
// fixed rules, the findings are Sila's reviewers' alone, and a reviewer's call holds while the finding stays the same.

const PW = "fixture-password-2026";
const FX = path.join(__dirname, "fixtures");
const read = (f: string) => fs.readFileSync(path.join(FX, f));
let app: FastifyInstance, pool: Pool, close: () => Promise<void>;
const quiet = { info: () => {}, warn: () => {} };
// the jobs tell the app what they changed, as main.ts wires them
const bus = new Bus(), heard = (c: Change) => bus.publish(c);
const asked: string[] = [];
/** Russia's registers as stand-ins (QA RF-07): the Unified State Register's record for ВЭД Партнер, by its OGRN; the FCS
 * register of customs representatives, its passport and its newest file */
const VED_ROW = { k: "ul", n: "ОБЩЕСТВО С ОГРАНИЧЕННОЙ ОТВЕТСТВЕННОСТЬЮ \"ВЭД ПАРТНЕР\"", c: "ООО \"ВЭД ПАРТНЕР\"", i: "7801234567", o: "1147847268117", p: "780101001", a: "199106, ГОРОД САНКТ-ПЕТЕРБУРГ", g: "ГЕНЕРАЛЬНЫЙ ДИРЕКТОР: Орлов Павел Сергеевич", r: "14.05.2014", e: "" };
const PASSPORT = "property,title,value\nsource,Гиперссылка (URL) на набор,data-20261128T0000-structure-20191220T0928.csv\n";
const REPRESENTATIVES = "\"Номер регистрации\";\"Наименование организации / филиала\";\"Дата начала деятельности\";\"Дата окончания деятельности\";\"ИНН\";\"КПП\"\n"
  + "\"384\";\"ООО \"\"ВЭД ПАРТНЕР\"\"\";\"14.05.2014\";\"\";\"7801234567\";\"780101001\"\n"
  + "\"217\";\"ООО \"\"ДЕКЛАРАНТ СЕРВИС\"\"\";\"02.02.2016\";\"01.03.2025\";\"7802345678\";\"780201001\"\n";
/** each source as a stand-in, answering as the real one did */
let registerDown = false;
const sources: Getter = async (url) => {
  asked.push(url);
  const ok = (body: Buffer | string, type = "application/json") => ({ status: 200, body: Buffer.isBuffer(body) ? body : Buffer.from(body), type, url });
  const u = new URL(url);
  if (u.host === "mirror.test") {
    const file = path.basename(u.pathname);
    return ok(read(`sanctions/${file}`), file.endsWith(".csv") ? "text/csv" : "application/xml");
  }
  if (u.host === "wikidata.test") {
    const q = decodeURIComponent(u.searchParams.get("query") ?? "");
    return ok(/Kirill Rodionov|Кирилл Родионов/.test(q) ? read("diligence/wikidata.json") : '{"head":{"vars":[]},"results":{"bindings":[]}}', "application/sparql-results+json");
  }
  if (u.host === "gleif.test") {
    if (registerDown) return { status: 503, body: Buffer.from("Service unavailable"), type: "text/plain", url };
    const q = decodeURIComponent(u.search);
    // records as the register keeps them: a Saudi company under its commercial registration, its English name among the
    // other names; a Brazilian one whose short name is its whole name
    // Bloomberg's LEI, the one documentation everywhere uses as its example
    if (u.pathname.endsWith("/lei-records/5493001KJTIIGC8Y1R12")) return ok(leiJson("5493001KJTIIGC8Y1R12", "Bloomberg Finance L.P.", [], "US", "2276541"));
    if (/filter\[entity\.registeredAs\]=1010445566&filter\[entity\.legalAddress\.country\]=SA/.test(q)) return ok(leiJson("5493000NAJDPALM00012", "شركة نخيل نجد للتمور", ["NAJD PALM DATES COMPANY"], "SA", "1010445566"));
    // a name searched with its legal form finds nothing at the register; its own words find it
    if (/filter\[fulltext\]=arcelik&filter\[entity\.legalAddress\.country\]=TR/.test(q)) return ok(leiJson("789000748KTQCUMJ0R25", "ARÇELİK ANONİM ŞİRKETİ", ["Arçelik Anonim Şirketi"], "TR", "54957"));
    if (/filter\[fulltext\]=BRF S\.A\.&filter\[entity\.legalAddress\.country\]=BR/.test(q)) return ok(leiJson("254900MTXR9LUVQFU480", "BRF S.A.", [], "BR", "01838723000127"));
    if (u.pathname.endsWith("/direct-parent")) return u.pathname.includes("5493000SEVSKLAD00141") ? ok(read("diligence/parent.json")) : { status: 404, body: Buffer.from("{}"), type: "application/json", url };
    if (u.pathname.endsWith("/ultimate-parent")) return { status: 404, body: Buffer.from("{}"), type: "application/json", url };
    // the registration authorities as GLEIF keeps them: Russia's Unified State Register of Legal Entities, Saudi Arabia's commercial register
    if (u.pathname.endsWith("/registration-authorities/RA000499")) return ok(read("gleif/ra.json"));
    if (u.pathname.endsWith("/registration-authorities/RA000513")) return ok(read("gleif/ra-sa.json"));
    if (u.pathname.includes("/registration-authorities/")) return { status: 404, body: Buffer.from("{}"), type: "application/json", url };
    return ok(/severny sklad/i.test(decodeURIComponent(u.search)) ? read("gleif/search.json") : '{"data":[]}');
  }
  if (u.host === "rdap.test") {
    if (u.pathname.endsWith("/severnysklad-new.ru")) return ok(read("diligence/rdap.json").toString().replace("REGISTERED", new Date(Date.now() - 40.5 * 86_400_000).toISOString()), "application/rdap+json");
    if (u.pathname.endsWith(".example")) return ok('{"events":[{"eventAction":"registration","eventDate":"2004-03-01T00:00:00Z"}]}', "application/rdap+json");
    return { status: 404, body: Buffer.from('{"errorCode":404}'), type: "application/rdap+json", url };
  }
  // the DNS over HTTPS: every domain is there but the one made up for the test
  // (and its mail servers: inboxly.com's mail goes to a throwaway mail service's)
  if (u.host === "dns.test" && u.searchParams.get("type") === "MX") return ok(/inboxly/.test(u.searchParams.get("name") ?? "") ? '{"Status":0,"Answer":[{"name":"inboxly.com.","type":15,"data":"10 in.mail.tm."}]}' : '{"Status":0}', "application/dns-json");
  if (u.host === "egrul.test") return ok(JSON.stringify({ rows: u.pathname.endsWith("/T1147847268117") ? [VED_ROW] : [] }));
  if (u.host === "customs.test") return ok(u.pathname.endsWith("/meta.csv") ? PASSPORT : REPRESENTATIVES, "text/csv");
  if (u.host === "dns.test") return ok(/ghost/.test(u.searchParams.get("name") ?? "") ? '{"Status":3}' : '{"Status":0}', "application/dns-json");
  throw new Error(`no stand-in for ${url}`);
};
/** one record as GLEIF answers a search with it */
const leiJson = (lei: string, name: string, other: string[], country: string, number: string) => JSON.stringify({ data: [{ type: "lei-records", id: lei, attributes: { lei,
  entity: { legalName: { name }, otherNames: other.map((n) => ({ name: n })), legalAddress: { addressLines: ["PO Box 1"], city: "Riyadh", country, postalCode: "11411" }, registeredAt: { id: country === "SA" ? "RA000513" : "RA999999" }, registeredAs: number, legalForm: { id: "8888" }, status: "ACTIVE" },
  registration: { status: "ISSUED", lastUpdateDate: "2026-05-01T00:00:00Z", nextRenewalDate: "2027-05-01T00:00:00Z" } } }] });
const config = loadConfig({
  ...process.env, SCREENING: "on", SANCTIONS_MIRROR: "http://mirror.test/lists", DILIGENCE: "on",
  WIKIDATA_SPARQL: "https://wikidata.test/sparql", RDAP_BASE: "https://rdap.test", GLEIF_BASE: "https://gleif.test/api/v1", DOH_BASE: "https://dns.test/resolve",
});
let ctx: DiligenceCtx;

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await importTariff(pool, tariffPath());
  for (const u of await allKcUsers(config)) if (!u.username.startsWith("service-account-")) await deleteKcUser(config, u.id);
  await loadScenario(pool, "demo", { password: PW, config });
  screenAgainst(["un", "eu", "ofac", "uk", "us"]);
  const screening = screeningFrom(config, sources)!;
  await refreshLists(pool, screening, quiet, false, heard);
  ctx = diligenceFrom(config, sources, async () => {})!;
  app = await buildApp(config, pool, bus, null, null, screening, undefined, ctx);
});
afterAll(async () => { await app.close(); await close(); });

class Browser extends browsers(() => app, { password: PW, code: () => lastSignCode(pool) }) {
  async state() { return (await this.call("GET", "/api/state")).json().state as State; }
}

describe("the rules", () => {
  it("an IBAN by its own digits, and the country it is in", () => {
    expect(iban("IBAN DE89 3704 0044 0532 0130 00 at Commerzbank")).toEqual({ iban: "DE89370400440532013000", country: "DE", valid: true });
    expect(iban("GB82 WEST 1234 5698 7654 33")?.valid).toBe(false);
    expect(iban("Account 12345 at Bank of China")).toBeUndefined();
  });
  it("a supplier's account: an IBAN by its digits and never SWIFT's example; where banks use no IBAN, the bank's number", () => {
    expect(accountProblem("SA35 1000 0000 1234 5678 9012", "SA")).toBeUndefined();
    expect(accountProblem("SA03 8000 0000 6080 1016 7519", "SA")?.en).toBe("The account number given, SA0380000000608010167519, is the example IBAN SWIFT publishes, not an account");
    expect(accountProblem("1234 5678 9012", "SA")?.en).toMatch(/isn't a valid IBAN$/);
    expect(accountProblem("6222 0210 0112 3456 789", "CN")).toBeUndefined();
    expect(accountProblem("BANK OF CHINA", "CN")?.en).toMatch(/isn't an account number$/);
  });
  it("a registration number in its register's form: Saudi Arabia's ten digits, China's credit code by its check, the UK's eight", () => {
    expect(registryProblem("1010 123456", "SA")).toBeUndefined();
    expect(registryProblem("CR-55512", "SA")?.en).toBe("The registration number given, CR-55512, isn't a Saudi commercial registration number (ten digits)");
    expect(registryProblem("91330100799655058B", "CN")).toBeUndefined();
    expect(registryProblem("91330100799655058C", "CN")?.en).toMatch(/isn't a Chinese unified social credit code/);
    expect(registryProblem("SC123456", "GB")).toBeUndefined();
    // a register with no one form: its own check, once Sila reads it
    expect(registryProblem("55512", "QA")).toBeUndefined();
  });
  it("a company's name against its register's: the legal form in any language set aside", () => {
    expect(nameMatch("company", words("Arçelik A.Ş."), words("ARÇELİK ANONİM ŞİRKETİ"))?.unmatched).toEqual({ ours: [], listed: [] });
    expect(nameMatch("company", words("Porcelanosa S.A."), words("PORCELANOSA SOCIEDAD ANONIMA"))?.unmatched).toEqual({ ours: [], listed: [] });
    expect(nameMatch("company", words("Opple Lighting Co., Ltd."), words("Opple Lighting Youxian Gongsi"))?.unmatched).toEqual({ ours: [], listed: [] });
  });
  it("country risk: FATF's lists and comprehensive embargoes; Sila's home jurisdiction is its own assessment's", () => {
    // the UN Security Council's sanctions, binding on Russia (North Korea); not the US Treasury's programmes: trade with
    // Iran and Cuba is lawful for Russia, Iran stays on FATF's call for action (RC-09)
    expect(countryRisk("KP")).toBe("embargo");
    expect(countryRisk("IR")).toBe("callForAction");
    expect(countryRisk("CU")).toBeUndefined();
    expect(countryRisk("MM")).toBe("callForAction");
    expect(countryRisk("LB")).toBe("monitored");
    expect(countryRisk("KW")).toBe("monitored");
    expect(countryRisk("RU")).toBeUndefined();
    expect(countryRisk("DE")).toBeUndefined();
    // read every day from HM Treasury's notice: Sila's health page says when the lists fall behind a FATF plenary
    // (about four months apart), or the read stops working
    const lists = fatfLists(), day = (n: number) => Date.parse(`${lists.asOf}T12:00:00Z`) + n * 86_400_000, at = (n: number) => new Date(day(n)).toISOString();
    expect(countryRiskCheck(lists, at(9), true, day(10))).toMatchObject({ ok: true, detail: { en: expect.stringMatching(/^FATF plenary of .*: 10 days old; read 24 h ago$/) } });
    expect(countryRiskCheck(lists, at(139), true, day(140)).ok).toBe(true);
    expect(countryRiskCheck(lists, at(140), true, day(141))).toMatchObject({ ok: false, detail: { en: expect.stringMatching(/141 days old; read 24 h ago\. FATF has met since and HM Treasury's notice hasn't followed/) } });
    expect(countryRiskCheck(lists, at(10), true, day(14))).toMatchObject({ ok: false, detail: { en: expect.stringMatching(/The daily read has failed for three days/) } });
    expect(countryRiskCheck(lists, undefined, true, day(10), 60).ok).toBe(true);
    expect(countryRiskCheck(lists, undefined, true, day(10), 7200)).toMatchObject({ ok: false, detail: { en: expect.stringMatching(/not read yet$/) } });
  });
  it("Russia's registers: a Russian company the Unified State Register doesn't hold or holds struck off, and a broker out of the register of customs representatives, weigh high, each a reason it can't be so as given; another name or number needs a look; a finding the reviewer dismissed no longer counts (QA RF-07)", () => {
    const at = "2026-12-01T00:00:00.000Z", source = { en: "a register" }, note = { en: "what it holds" };
    const ru = (checks: DdCheck[]) => ({ id: "ru1", kind: "broker", country: "RU", email: "desk@vedpartner.ru", name: { en: "VED Partner LLC", ru: "ООО «ВЭД Партнер»" }, dd: { at, checks } }) as Org;
    const on = (o: Org) => riskOf(o)!.factors.map((f) => `${f.risk}:${f.on}`);
    const out = ru([{ key: "egrul", state: "found", at, source, note, mismatch: "ended", ended: "2025-03-01" }, { key: "representative", state: "found", at, source, note, mismatch: "absent" }]);
    expect(on(out)).toEqual(["high:egrul", "high:representative"]);
    expect(verdict(out).fail.map((x) => x.en)).toEqual([expect.stringMatching(/^Struck off the Unified State Register on \S/), "The FCS register of customs representatives doesn't hold it"]);
    expect(on(ru([{ key: "egrul", state: "found", at, source, note, mismatch: "other-name" }, { key: "representative", state: "found", at, source, note, mismatch: "other-number" }]))).toEqual(["medium:egrul", "medium:representative"]);
    expect(on(ru([{ key: "egrul", state: "clear", at, source, note }, { key: "representative", state: "found", at, source, note, mismatch: "absent", review: { relevant: false, by: "a.grigorieva", at, note: "Joined the register this week" } }]))).toEqual([]);
  });
  it("a party with nothing against it is low risk; a government body isn't checked", () => {
    const o = { id: "x", kind: "trading", country: "DE", email: "a@b.de", name: { en: "X" } } as Org;
    expect(riskOf(o)).toEqual({ risk: "low", level: "standard", factors: [] });
    expect(riskOf({ ...o, kind: "customs" })).toBeUndefined();
  });
});

describe("every party that comes into play", () => {
  const admin = new Browser();
  const imp = new Browser();
  /** a supplier abroad whose director held a public position */
  let abroad = "";
  beforeAll(async () => { await admin.login("a.grigorieva@sila.ru"); await imp.login("e.sokolova@gorizont-trade.ru"); });

  it("is checked automatically: people, registry, ownership and domain, each with where the check was made", async () => {
    const reg = await new Browser().call("POST", "/api/auth/register", { kind: "trading", company: { name: "Severny Sklad Warehousing Company", cr: "1027700289253", city: "Moscow", email: "trade@severnysklad-new.ru", customsCode: "7702892530" }, person: { name: "Kirill Rodionov", role: "Director", email: "orlov@severnysklad-new.ru" }, password: "a-long-new-password-1" });
    expect(reg.statusCode).toBe(201);
    const run = await diligenceDue(pool, ctx, quiet, heard, 50);
    const st = await admin.state();
    const o = Object.values(st.orgs).find((x) => x.name.en === "Severny Sklad Warehousing Company")!;
    expect(run.checked).toContain(o.id);
    const c = Object.fromEntries(o.dd!.checks.map((x) => [x.key, x]));
    // the names of the people acting for a company in Russia aren't sent abroad (152-ФЗ ст. 12; QA AR-11)
    expect(c.pep).toMatchObject({ state: "none", note: { en: expect.stringMatching(/^Not checked: the names of people acting for a company in Russia aren't sent to a source abroad/) } });
    expect(asked.some((u) => u.includes("wikidata.test") && /Rodionov|Родионов/.test(decodeURIComponent(u)))).toBe(false);
    expect(c.registry).toMatchObject({ state: "clear", lei: "5493000SEVSKLAD00141", entity: "ACTIVE", registration: "ISSUED", note: { en: expect.stringMatching(/^LEI 5493000SEVSKLAD00141: SEVERNY SKLAD WAREHOUSING COMPANY LLC, registered at Federal Tax Service \(Ministry of Finance\): Unified State Register of Legal Entities as 1027700289253/) } });
    // its parent, screened: on the EU and US lists, and in a country under embargo
    expect(c.ownership).toMatchObject({ state: "found", countries: ["IR"], items: [{ label: "MAHAN AIR (IR)", detail: expect.stringMatching(/^Possible match: .*(EU\.12240\.1|SDN-12927)/) }] });
    // the news isn't read: the lists, the registers and the domain are what the checks rest on
    expect(c.media).toBeUndefined();
    expect(c.domain).toMatchObject({ state: "found", ageDays: 40 });
    expect(Object.values(c).every((x) => x.source.en.length > 0)).toBe(true);
    // the risk, by fixed rules: high, enhanced diligence, each factor said
    const r = riskOf(o)!;
    expect(r).toMatchObject({ risk: "high", level: "enhanced" });
    expect(r.factors.map((f) => `${f.risk}:${f.on}`)).toEqual(["high:ownership", "high:ownership", "medium:domain"]);
    // Sila's reviewers hear once
    expect(st.notices.some((n) => n.title.en === "Due diligence found something: Severny Sklad Warehousing Company" && /ownership, e-mail address/i.test(n.body.en))).toBe(true);
  });

  it("the people acting for a company abroad are looked up among public office holders: a minister today, not the namesakes whose offices ended long ago", async () => {
    abroad = (await imp.cmd("inviteOrg", ["Caspian Optics FZE", "AE", "k.rodionov@caspianoptics.ae", "exporter"])).json().result as string;
    await pool.query(`update people set data = jsonb_set(data, '{name}', '{"en":"Kirill Rodionov"}') where org = $1`, [abroad]);
    await diligenceDue(pool, ctx, quiet, heard, 1, abroad);
    const o = (await admin.state()).orgs[abroad];
    expect(o.dd!.checks.find((x) => x.key === "pep")).toMatchObject({ state: "found", items: [{ label: "Kirill Rodionov: Kirill Rodionov (Q90000001)", detail: "Deputy Minister of Industry and Trade of the Russian Federation (2022–)", url: "https://www.wikidata.org/wiki/Q90000001" }] });
    expect(riskOf(o)!.factors.map((f) => `${f.risk}:${f.on}`)).toContain("high:pep");
  });

  it("the findings and the risk are Sila's reviewers' alone: the company and its counterparties never see them", async () => {
    const theirs = await imp.state();
    expect(Object.values(theirs.orgs).some((x) => x.dd)).toBe(false);
    expect(JSON.stringify(theirs)).not.toMatch(/Q90000001|Customs inquiry names|Minister of Industry/);
    // Sila's own reviewers see every party's
    expect(Object.values((await admin.state()).orgs).filter((x) => x.dd).length).toBeGreaterThan(5);
  });

  it("the reviewer decides each finding, signed and with a reason; the risk follows from what is left", async () => {
    const id = Object.values((await admin.state()).orgs).find((x) => x.name.en === "Severny Sklad Warehousing Company")!.id;
    expect((await admin.cmd("reviewFinding", [abroad, "pep", false, ""])).statusCode).toBe(409);
    expect((await admin.cmd("reviewFinding", [abroad, "pep", false, "A different Kirill Rodionov: date of birth and passport number don't match the deputy minister's"])).json().changed).toBe(true);
    expect(riskOf((await admin.state()).orgs[abroad])!.factors.map((f) => f.on)).not.toContain("pep");
    expect((await admin.cmd("reviewFinding", [id, "ownership", false, "GLEIF's parent record for this LEI was corrected; the parent is Severny Sklad Holdings"])).json().changed).toBe(true);
    // nobody but Sila's staff reviews
    expect((await imp.cmd("reviewFinding", [id, "domain", false, "fine"])).statusCode).toBe(403);
    let o = (await admin.state()).orgs[id];
    // the parent's country still counts, and the new domain
    expect(riskOf(o)?.factors.map((f) => `${f.risk}:${f.on}`)).toEqual(["high:ownership", "medium:domain"]);
    // checked again (Sila's admin asks): the same findings keep the reviewer's call
    const again = await admin.call("POST", "/api/diligence/run", { org: abroad });
    expect(again.statusCode).toBe(200);
    o = (await admin.state()).orgs[abroad];
    expect(o.dd!.checks.find((c) => c.key === "pep")?.review).toMatchObject({ relevant: false, note: expect.stringMatching(/^A different Kirill/) });
    expect((await imp.call("POST", "/api/diligence/run", { org: abroad })).statusCode).toBe(403);
  });

  it("a supplier the importer names is checked the same way; a source that can't be read is said, and tried again", async () => {
    registerDown = true;
    const org = (await imp.cmd("inviteOrg", ["Shenzhen Brightway Lighting", "CN", "brightway.sales@163.com", "exporter"])).json().result as string;
    // not due again for 30 days, unless it changes; the new supplier is due now
    const run = await diligenceDue(pool, ctx, quiet, heard, 50);
    expect(run.checked).toEqual([org]);
    expect(run.failed).toEqual([org]);
    const o = (await admin.state()).orgs[org];
    const c = Object.fromEntries(o.dd!.checks.map((x) => [x.key, x]));
    expect(c.domain).toMatchObject({ state: "found", freeMail: true });
    expect(c.registry).toMatchObject({ state: "failed", note: { en: expect.stringMatching(/^Couldn't be read: GLEIF answered 503/) } });
    expect(riskOf(o)).toMatchObject({ risk: "medium", factors: [{ on: "domain" }] });
    // a failed source is tried again after DILIGENCE_RETRY_HOURS, not straight away
    registerDown = false;
    expect((await diligenceDue(pool, ctx, quiet, heard, 50)).checked).toEqual([]);
    await pool.query("update diligence_runs set at = now() - interval '2 hours' where org = $1", [org]);
    expect((await diligenceDue(pool, ctx, quiet, heard, 50)).checked).toEqual([org]);
    expect((await admin.state()).orgs[org].dd!.checks.find((x) => x.key === "registry")?.state).toBe("none");
  });

  it("a Russian party at Russia's registers, through the gateway: its Unified State Register record and a broker's entry in the register of customs representatives, each dated; out of the register weighs high; switched off, what they found stays (QA RF-07)", async () => {
    const via: string[] = [];
    const post: Sender = async (url, body, _h, opts) => { via.push(`${new URL(url).host} ${new URLSearchParams(body).get("query")} via ${opts?.proxy}`); return { status: 200, body: Buffer.from(JSON.stringify({ t: `T${new URLSearchParams(body).get("query")}` })), type: "application/json", url }; };
    let on = true;
    ctx.russia = { on: async () => on, everyDays: 7, post, proxy: "http://gw.test:3128", egrul: "https://egrul.test", representatives: "https://customs.test/od" };
    try {
      for (const id of ["tpartner", "deklarant"]) await diligenceDue(pool, ctx, quiet, heard, 1, id);
      const st = await admin.state(), of = (id: string) => Object.fromEntries(st.orgs[id].dd!.checks.map((c) => [c.key, c]));
      // ВЭД Партнер by its OGRN: the record under its own name, registered in 2014; its entry 0384/00 is the register's no. 384
      expect(of("tpartner").egrul).toMatchObject({ state: "clear", entry: "1147847268117", since: "2014-05-14", note: { ru: "ООО \"ВЭД ПАРТНЕР\", ОГРН 1147847268117, ИНН 7801234567, КПП 780101001; дата регистрации 14.05.2014" } });
      expect(of("tpartner").representative).toMatchObject({ state: "clear", entry: "384", since: "2014-05-14", asOf: "2026-11-28", note: { ru: "№ 384 в реестре с 14.05.2014, по состоянию на 28.11.2026" } });
      // Декларант Сервис gave no INN or OGRN, and left the register in March 2025: for Sila's reviewer, weighing high
      expect(of("deklarant").egrul).toMatchObject({ state: "none" });
      expect(of("deklarant").representative).toMatchObject({ state: "found", mismatch: "ended", entry: "217", ended: "2025-03-01" });
      expect(riskOf(st.orgs.deklarant)!.factors.map((f) => `${f.risk}:${f.on}`)).toContain("high:representative");
      expect(via).toEqual(["egrul.test 1147847268117 via http://gw.test:3128"]);
      // switched off by Sila's admin: the next check keeps what the registers found, as of the day they were read
      on = false;
      const was = of("deklarant").representative.at;
      await diligenceDue(pool, ctx, quiet, heard, 1, "deklarant");
      expect((await admin.state()).orgs.deklarant.dd!.checks.find((c) => c.key === "representative")).toMatchObject({ mismatch: "ended", at: was });
      expect(via).toHaveLength(1);
    } finally { delete ctx.russia; }
  });

  it("customs and the agencies are never checked; every trading, broking, carrying and banking party is", async () => {
    const kinds = (await pool.query<{ kind: string; n: number; done: number }>(
      "select o.kind, count(*)::int as n, count(d.org)::int as done from orgs o left join diligence_runs d on d.org = o.id group by o.kind")).rows;
    for (const k of kinds) expect(k.done).toBe(["trading", "broker", "carrier", "bank"].includes(k.kind) ? k.n : 0);
  });
});

// Sila's automatic checks on an application (docs/adr/0021): what can't be so weighs high, with why, and what is only
// worth a look weighs medium; nothing refuses or verifies a company by itself: Sila's reviewer decides every
// application with the results beside it. Each fake as one would try it.
describe("a company that can't be what it says", () => {
  const admin = new Browser();
  beforeAll(async () => { await admin.login("a.grigorieva@sila.ru"); });
  /** a valid INN for a test company, from its OGRN: ten digits, the last the Federal Tax Service's check digit */
  const innOf = (ogrn: string) => {
    const base = `77${ogrn.slice(-7)}`, w = [2, 4, 10, 3, 5, 9, 4, 6, 8];
    return base + String(w.reduce((a, k, i) => a + k * Number(base[i]), 0) % 11 % 10);
  };
  const register = async (name: string, domain: string, cr: string) => {
    const r = await new Browser().call("POST", "/api/auth/register", { kind: "trading", company: { name, cr, city: "Saint Petersburg", email: `info@${domain}`, licence: `IL-${cr}`, customsCode: innOf(cr) }, person: { name: "Nazar Subbotin", role: "Manager", email: `nawaf@${domain}` }, password: "a-long-new-password-1" });
    expect(r.statusCode).toBe(201);
    return Object.values((await admin.state()).orgs).find((x) => x.name.en === name)!.id;
  };
  const verification = async (org: string) => (await admin.state()).verifications.find((v) => v.org === org && !v.person && v.state === "pending_review") ?? (await admin.state()).verifications.find((v) => v.org === org && !v.person)!;
  /** the application's lines that weigh, as [key, severity, what it says] */
  const weighs = (st: State, v: Verification) => reviewOf(st, v).filter((c) => c.state === "issue").map((c) => [c.key, c.severity, c.note.en]);
  const pdf = async (seed: string, by: string) => {
    const bytes = onePage(seed);
    const sha256 = require("node:crypto").createHash("sha256").update(bytes).digest("hex") as string;
    await storeBlob(pool, sha256, bytes, "application/pdf", by);
    return { name: `${seed}.pdf`, size: bytes.length, sha256, mime: "application/pdf" };
  };

  it("writing from a domain reserved for examples: weighs high, with why; the reviewer decides, with a reason to verify it", async () => {
    const org = await register("Neva Example Trading", "gorizont-trading.example", "1027706000013");
    await diligenceDue(pool, ctx, quiet, heard, 50);
    const st = await admin.state(), v = await verification(org);
    expect(v).toMatchObject({ state: "pending_review" });
    expect(v.auto).toBeUndefined();
    expect(weighs(st, v)).toEqual(expect.arrayContaining([[expect.stringMatching(/^dd-domain/), "high", expect.stringMatching(/gorizont-trading\.example, a domain reserved for examples that no company can hold/)]]));
    expect(st.orgs[org].verified).toBe("pending");
    // only a complete application is verified, each paper checked with its issuer; and what weighs high takes the reviewer's reason
    expect((await admin.cmd("decideVerification", [v.id, true, "Known to us"])).json().refused).toBe("incomplete");
    await givePapers(org, "Neva Example Trading", "1027706000013");
    expect((await admin.cmd("decideVerification", [v.id, true, "Known to us"])).json().refused).toBe("not_checked");
    await checkEach(org);
    expect((await admin.cmd("decideVerification", [v.id, true, ""])).json().refused).toBe("no_reason");
    expect((await admin.cmd("decideVerification", [v.id, true, "Known to us: its domain moved, the old one is still on its papers"])).json().changed).toBe(true);
    expect((await admin.state()).orgs[org].verified).toBe("verified");
  });

  it("writing from a domain that doesn't exist: weighs high", async () => {
    const org = await register("Ghost Trading Co.", "ghost-trading.ru", "1027706000024");
    await diligenceDue(pool, ctx, quiet, heard, 50);
    const st = await admin.state(), v = await verification(org);
    expect(v.state).toBe("pending_review");
    expect(weighs(st, v).filter(([, sev]) => sev === "high").map(([, , note]) => note)).toEqual(["The e-mail domain ghost-trading.ru doesn't exist"]);
  });

  it("writing from a domain whose mail goes to a throwaway mail service: weighs high", async () => {
    const org = await register("Inboxly Trading Co.", "inboxly.com", "1027706000090");
    await diligenceDue(pool, ctx, quiet, heard, 50);
    const st = await admin.state(), v = await verification(org);
    expect(weighs(st, v).filter(([, sev]) => sev === "high").map(([, , note]) => note)).toEqual(["Mail for inboxly.com goes to in.mail.tm, a throwaway mail service: not an address a company holds"]);
  });

  it("giving another company's paper as its own: weighs high on that paper; the company that gave it first is clear of it", async () => {
    const first = await register("Oazis General Trading", "oazis.ru", "1027706000035");
    const copier = await register("Vesna Copy Trading", "vesnacopy.ru", "1027706000046");
    const file = await pdf("oazis-cr", "upload:test");
    const sys = (org: string) => ({ kind: "system" as const, actor: { org, person: `p-${org.slice(4)}` } });
    await execute(pool, sys(first), "addPaper", ["CR", file, { number: "1027706000035", issuingBody: "Federal Tax Service" }], `t-cr-${first}`);
    await execute(pool, sys(copier), "addPaper", ["CR", file, { number: "1027706000046", issuingBody: "Federal Tax Service" }], `t-cr-${copier}`);
    await diligenceDue(pool, ctx, quiet, heard, 50);
    let st = await admin.state();
    expect(weighs(st, await verification(copier)).find(([key]) => key === "cr")).toEqual(["cr", "high", "The same file another company gave Sila first"]);
    expect((await verification(copier)).state).toBe("pending_review");
    expect(weighs(st, await verification(first)).find(([key]) => key === "cr")?.[1]).not.toBe("high");
    // corrected, it gives its own paper: the same application, the finding gone
    await execute(pool, sys(copier), "renewPaper", ["CR", await pdf("wahacopy-cr", "upload:test"), { number: "1027706000046" }], `t-cr2-${copier}`);
    await diligenceDue(pool, ctx, quiet, heard, 50);
    st = await admin.state();
    expect(st.verifications.filter((v) => v.org === copier && !v.person).map((v) => v.state)).toEqual(["pending_review"]);
    expect(weighs(st, await verification(copier)).find(([key]) => key === "cr")?.[1]).not.toBe("high");
  });

  it("a supplier gives what verifies it: an account number that fails its own digits weighs high on its application; given right, it is gone", async () => {
    const imp = new Browser(); await imp.login("e.sokolova@gorizont-trade.ru");
    const org = (await imp.cmd("inviteOrg", ["Riyadh Sands Trading", "SA", "sales.riyadhsands@gmail.com", "exporter"])).json().result as string;
    const as = { kind: "system" as const, actor: { org, person: `p-${org}` } };
    const extract = await pdf("riyadh-sands-cr", "upload:test");
    const give = (iban: string, key: string) => execute(pool, as, "giveKyb", [{ registryNo: "1010998877", authority: "Ministry of Commerce, Saudi Arabia", signatory: "Faisal Al-Harbi", title: "General manager", iban, bank: "Al Rajhi Bank" }, extract], key);
    await give("SA00 1234 5678 9012 3456 7890", "t-kyb-1");
    let st = await admin.state(), o = st.orgs[org];
    expect(o.kyb?.refused).toBeUndefined();
    expect(weighs(st, await verification(org)).find(([key]) => key === "bank")).toEqual(["bank", "high", "The account number given, SA0012345678901234567890, isn't a valid IBAN"]);
    expect(o.kyb?.checks.registry).toMatchObject({ state: "pending" });
    await give("SA35 1000 0000 1234 5678 9012", "t-kyb-2");
    st = await admin.state(); o = st.orgs[org];
    expect(o.kyb?.given).toMatchObject({ iban: "SA3510000000123456789012", signatory: "Faisal Al-Harbi" });
    expect(weighs(st, await verification(org)).find(([key]) => key === "bank")?.[1]).not.toBe("high");
  });

  it("the register confirms what a supplier gave: its number held by an active LEI record under its name makes the registry check", async () => {
    const imp = new Browser(); await imp.login("e.sokolova@gorizont-trade.ru");
    const org = (await imp.cmd("inviteOrg", ["Najd Palm Dates Company", "SA", "export@najdpalm.com.sa", "exporter"])).json().result as string;
    const extract = await pdf("palm-cr", "upload:test");
    await execute(pool, { kind: "system", actor: { org, person: `p-${org}` } }, "giveKyb", [{ registryNo: "1010 445566", authority: "Ministry of Commerce, Saudi Arabia", signatory: "Stepan Orekhov", iban: "SA35 1000 0000 1234 5678 9012", bank: "Al Rajhi Bank" }, extract], "t-najd");
    await diligenceDue(pool, ctx, quiet, heard, 50);
    const st = await admin.state(), o = st.orgs[org];
    // found by the number, in its country; the register's English name shown, not its Arabic legal name
    expect(asked.some((u) => u.includes("filter%5Bentity.registeredAs%5D=1010445566&filter%5Bentity.legalAddress.country%5D=SA"))).toBe(true);
    expect(o.dd!.checks.find((c) => c.key === "registry")).toMatchObject({ state: "clear", lei: "5493000NAJDPALM00012", registeredAs: "1010445566", note: { en: expect.stringMatching(/^LEI 5493000NAJDPALM00012: NAJD PALM DATES COMPANY, registered at/) } });
    expect(o.kyb!.checks.registry).toMatchObject({ state: "ok", ref: "LEI 5493000NAJDPALM00012", source: { en: "Global LEI register: registered as 1010445566, active, LEI 5493000NAJDPALM00012" } });
    // its extract is no PDF with text: the signatory waits on one Sila can read, asked of the supplier
    expect(o.kyb!.checks.signatory).toMatchObject({ state: "missing", source: { en: "Sila couldn't read the extract's text (a scan or a photo): give the PDF the registry issued" } });
    expect(st.audit.some((a) => a.who.en === "Sila's automatic checks" && a.what.en === "Registry confirmed for Najd Palm Dates Company at the Global LEI register (1010445566)")).toBe(true);
    expect(riskOf(o)?.factors.some((f) => f.on === "registry")).toBe(false);
  });

  it("a number the register holds under another company's name: for Sila's reviewer, never confirmed, not refused", async () => {
    const imp = new Browser(); await imp.login("e.sokolova@gorizont-trade.ru");
    const org = (await imp.cmd("inviteOrg", ["Qassim Gold Dates", "SA", "sales@qassimgold.com.sa", "exporter"])).json().result as string;
    await execute(pool, { kind: "system", actor: { org, person: `p-${org}` } }, "giveKyb", [{ registryNo: "1010445566", authority: "Ministry of Commerce, Saudi Arabia", signatory: "Fahad Al-Qahtani", iban: "SA35 1000 0000 1234 5678 9012" }, await pdf("qassim-cr", "upload:test")], "t-qassim");
    await diligenceDue(pool, ctx, quiet, heard, 50);
    const o = (await admin.state()).orgs[org];
    expect(o.dd!.checks.find((c) => c.key === "registry")).toMatchObject({ state: "found", note: { en: expect.stringMatching(/^The registration number given, 1010445566, is NAJD PALM DATES COMPANY's at the LEI register/) } });
    expect(o.kyb!.checks.registry.state).not.toBe("ok");
    expect(o.kyb!.refused).toBeUndefined();
    expect(riskOf(o)?.factors.find((f) => f.on === "registry")?.text.en).toBe("Its LEI record doesn't match the name or registration number it gave");
  });

  it("an LEI another company holds (a valid one copied from elsewhere): never confirmed, its owners not taken for this company's", async () => {
    const imp = new Browser(); await imp.login("e.sokolova@gorizont-trade.ru");
    const org = (await imp.cmd("inviteOrg", ["Neva Test Bank", "RU", "trade@nevatestbank.example", "exporter"])).json().result as string;
    // the LEI its papers gave
    await pool.query("update orgs set data = jsonb_set(data, '{ids,lei}', '\"5493001KJTIIGC8Y1R12\"') where id = $1", [org]);
    await diligenceDue(pool, ctx, quiet, heard, 50);
    const o = (await admin.state()).orgs[org];
    expect(o.dd!.checks.find((c) => c.key === "registry")).toMatchObject({ state: "found", lei: "5493001KJTIIGC8Y1R12",
      note: { en: expect.stringMatching(/^The LEI given, 5493001KJTIIGC8Y1R12, is Bloomberg Finance L\.P\.'s \(US\) at the LEI register, not Neva Test Bank's/) } });
    // the parents asked of the register are never Bloomberg's
    expect(asked.some((u) => u.includes("5493001KJTIIGC8Y1R12/direct-parent") || u.includes("5493001KJTIIGC8Y1R12/ultimate-parent"))).toBe(false);
    expect(riskOf(o)?.factors.find((f) => f.on === "registry")?.text.en).toBe("Its LEI record doesn't match the name or registration number it gave");
  });

  it("a name that is only its legal form and three letters (BRF S.A.): found at the register in its own country", async () => {
    const imp = new Browser(); await imp.login("e.sokolova@gorizont-trade.ru");
    const org = (await imp.cmd("inviteOrg", ["BRF S.A.", "BR", "export@brf-global.com", "exporter"])).json().result as string;
    await diligenceDue(pool, ctx, quiet, heard, 50);
    expect((await admin.state()).orgs[org].dd!.checks.find((c) => c.key === "registry")).toMatchObject({ state: "clear", lei: "254900MTXR9LUVQFU480" });
  });

  it("a name the register's search misses with its legal form (Arçelik A.Ş.): found by its own words", async () => {
    const imp = new Browser(); await imp.login("e.sokolova@gorizont-trade.ru");
    const org = (await imp.cmd("inviteOrg", ["Arçelik A.Ş.", "TR", "export@arcelik.com.tr", "exporter"])).json().result as string;
    await diligenceDue(pool, ctx, quiet, heard, 50);
    expect((await admin.state()).orgs[org].dd!.checks.find((c) => c.key === "registry")).toMatchObject({ state: "clear", lei: "789000748KTQCUMJ0R25", registeredAs: "54957" });
  });

  it("a supplier on two files gives what verifies it from its link on one: nothing refused by itself; the reviewer's rejection is between Sila and the supplier, both files checked again", async () => {
    const sup = new Browser(); sup.link = "t-0412";
    const upload = async (seed: string) => (await sup.call("POST", "/api/blobs", onePage(seed), { "content-type": "application/pdf" })).json() as { sha256: string; size: number };
    // China's banks use no IBAN: an account number there is the bank's own; one written as an IBAN must pass its digits
    const given = { registryNo: "91330212MA2H000006", authority: "Ningbo Administration for Market Regulation", signatory: "Chen Wei", title: "Export manager", iban: "GB00 BARC 2000 0012 3456 78", bank: "Barclays, BARCGB22" };
    // a file Sila holds from someone else isn't this link's to give
    const other = await pdf("someone-elses-extract", "upload:test");
    expect((await sup.cmd("giveKyb", [given, { name: "x.pdf", size: other.size, sha256: other.sha256, mime: "application/pdf" }])).json().error).toBe("unknown_file");
    const f = await upload("ningbo-extract");
    const r = await sup.cmd("giveKyb", [given, { name: "extract.pdf", size: f.size, sha256: f.sha256, mime: "application/pdf" }]);
    expect(r.statusCode).toBe(200);
    let st = await admin.state();
    expect(st.orgs.ningbo.kyb?.refused).toBeUndefined();
    const v = (await verification("ningbo"))!;
    expect(weighs(st, v).find(([key]) => key === "bank")).toEqual(["bank", "high", "The account number given, GB00BARC20000012345678, isn't a valid IBAN"]);
    // the reviewer sends it back: the supplier reads why; to its buyer it is still being verified, its files say
    // nothing of it, and nobody else reads the reviewer's note (the owner, 6 November)
    const note = "The account number given isn't a valid IBAN";
    expect((await admin.cmd("decideVerification", [v.id, false, note])).json().changed).toBe(true);
    st = await admin.state();
    expect(st.orgs.ningbo.kyb!.refused!.reasons[0].en).toBe(note);
    for (const id of ["SF-26-0412", "SF-26-0361"]) expect(st.shipments.find((s) => s.id === id)!.events.some((e) => e.action.en.includes(note) || /couldn't verify/.test(e.action.en)), id).toBe(false);
    const sokolova = new Browser(); await sokolova.login("e.sokolova@gorizont-trade.ru");
    const hers = await sokolova.state();
    expect(hers.orgs.ningbo.kyb?.refused).toBeUndefined();
    expect(JSON.stringify(hers)).not.toContain(note);
    expect(hers.notices.some((n) => /couldn't verify/.test(n.title.en))).toBe(false);
    expect((await sup.state()).orgs.ningbo.kyb!.refused!.reasons[0].en).toBe(note);
    // the background checks run again: still nothing said on the files
    await diligenceDue(pool, ctx, quiet, heard, 50);
    const again = await admin.state();
    for (const id of ["SF-26-0412", "SF-26-0361"]) expect(again.shipments.find((s) => s.id === id)!.events.some((e) => e.action.en.includes(note))).toBe(false);
    // corrected to its Chinese account (the bank's number, its SWIFT code beside it): a new application; verified by the reviewer, the rejection lifts
    expect((await sup.cmd("giveKyb", [{ ...given, iban: "6222 0210 0112 3456 789", bank: "Bank of Ningbo, BKNBCN2N" }])).statusCode).toBe(200);
    const next = (await verification("ningbo"))!;
    expect(next.id).not.toBe(v.id);
    expect(next.state).toBe("pending_review");
    expect((await admin.cmd("decideVerification", [next.id, true, "Account corrected; the bank's letter follows"])).json().changed).toBe(true);
    const lifted = await admin.state();
    expect(lifted.orgs.ningbo.kyb?.refused).toBeUndefined();
    expect(lifted.orgs.ningbo.kyb?.given?.iban).toBe("6222021001123456789");
  });

  it("another supplier gives the same extract file: it may upload and name the same bytes, and the checks weigh it high as another company's", async () => {
    const sup = new Browser(); sup.link = "izm-7f3k2";
    const f = (await sup.call("POST", "/api/blobs", onePage("ningbo-extract"), { "content-type": "application/pdf" })).json() as { sha256: string; size: number };
    const r = await sup.cmd("giveKyb", [{ registryNo: "MERSIS 0123456789012345", authority: "Izmir Chamber of Commerce, Trade Registry", signatory: "Mehmet Kaya", iban: "TR36 0001 0001 2345 6789 0123 45", bank: "Ziraat Bankasi, TCZBTR2A" },
      { name: "extract.pdf", size: f.size, sha256: f.sha256, mime: "application/pdf" }]);
    expect(r.statusCode).toBe(200);
    // the background checks find the file was another company's first
    await diligenceDue(pool, ctx, quiet, heard, 50);
    const st = await admin.state();
    expect(st.orgs.izmir.kyb?.refused).toBeUndefined();
    expect(weighs(st, await verification("izmir")).find(([key]) => key === "paper-EXTRACT-copied")).toEqual(["paper-EXTRACT-copied", "high", expect.stringMatching(/the same file another company gave Sila first$/)]);
  });

  /** a PDF with these lines as its own text, kept as a company uploaded it */
  const textPdf = async (seed: string, lines: string[]) => {
    const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica), p = d.addPage([595, 842]);
    lines.forEach((l, i) => p.drawText(l, { x: 48, y: 780 - i * 18, size: 11, font: f }));
    d.setTitle(seed);
    const bytes = Buffer.from(await d.save());
    const sha256 = require("node:crypto").createHash("sha256").update(bytes).digest("hex") as string;
    await storeBlob(pool, sha256, bytes, "application/pdf", "upload:test");
    return { name: `${seed}.pdf`, size: bytes.length, sha256, mime: "application/pdf" };
  };
  /** a Russian importer's two papers (its state registration and its signatory's authority), each carrying the numbers it registered */
  const givePapers = async (org: string, name: string, cr: string) => {
    const sys = { kind: "system" as const, actor: { org, person: `p-${org.slice(4)}` } };
    for (const [type, number, issuer] of [["CR", cr, "Federal Tax Service"], ["SIG", `SIG-${cr.slice(-5)}`, name]])
      await execute(pool, sys, "addPaper", [type, await textPdf(`${org}-${type}`, [issuer, name, `No. ${number}`, "Valid until 2027-06-30"]), { number, issuingBody: issuer, validUntil: "2027-06-30T00:00:00.000Z" }], `gp-${org}-${type}`);
  };
  /** Sila's reviewer checks each of the application's papers with its issuer */
  const checkEach = async (org: string) => {
    const st = await admin.state(), v = st.verifications.find((x) => x.org === org && !x.person && x.state === "pending_review")!;
    for (const c of handChecks(st, v)) expect((await admin.cmd("checkByHand", [v.id, c.key])).json().changed).toBe(true);
  };

  it("a supplier's extract and bank letter read on Sila's server: registry, signatory and account made by the rules; the application waits for the reviewer, nothing weighing", async () => {
    const imp = new Browser(); await imp.login("e.sokolova@gorizont-trade.ru");
    const org = (await imp.cmd("inviteOrg", ["Hangzhou Bright Optics Co., Ltd.", "CN", "export@brightoptics.cn", "exporter"])).json().result as string;
    const extract = await textPdf("bright-extract", ["Zhejiang Administration for Market Regulation", "Business licence", "Unified social credit code: 91330000733796106P",
      "Name: Hangzhou Bright Optics Co., Ltd.", "Legal representative: Zhou Lan", "Status: in operation"]);
    const letter = await textPdf("bright-letter", ["Bank of Hangzhou", "Account confirmation", "Account holder: Hangzhou Bright Optics Co., Ltd.", "Account number: 6222 0210 0998 7654 321", "SWIFT: HZCBCN2H"]);
    await execute(pool, { kind: "system", actor: { org, person: `p-${org}` } }, "giveKyb", [{ registryNo: "91330000733796106P", authority: "Zhejiang Administration for Market Regulation", issued: new Date(Date.now() - 20 * 86_400_000).toISOString(),
      signatory: "Zhou Lan", title: "Legal representative", iban: "6222 0210 0998 7654 321", bank: "Bank of Hangzhou, HZCBCN2H" }, extract, letter], "t-bright");
    await screenDue(pool, quiet, heard);
    await diligenceDue(pool, ctx, quiet, heard, 50);
    const o = (await admin.state()).orgs[org];
    expect(o.kyb!.checks.registry).toMatchObject({ state: "ok", ref: "91330000733796106P" });
    expect(o.kyb!.checks.signatory).toMatchObject({ state: "ok", source: { en: "Zhou Lan, Legal representative: named on the registry extract" } });
    expect(o.kyb!.checks.bank).toMatchObject({ state: "ok", source: { en: "6222021009987654321 · HZCBCN2H: an account in China in the company's name, on its bank's letter" } });
    // the signatory it named was screened and looked up among public office holders, like the people on Sila
    expect(asked.some((u) => u.includes("wikidata.test") && decodeURIComponent(u).includes("Zhou Lan"))).toBe(true);
    expect((await pool.query("select 1 from screened where subject = $1", [`signatory:${org}`])).rowCount).toBe(1);
    const st = await admin.state(), v = await verification(org);
    expect(v).toMatchObject({ state: "pending_review", ready: expect.any(String), checked: expect.any(String) });
    expect(reviewSummary(reviewOf(st, v))).toMatchObject({ high: 0, medium: 0 });
  });

  it("a Russian company whose papers carry the numbers it registered, with nothing found: its application reaches the reviewer once its checks are in", async () => {
    const org = await register("Holmy General Trading", "holmy.ru", "1027706000112");
    const sys = { kind: "system" as const, actor: { org, person: `p-${org.slice(4)}` } };
    const paper = async (type: string, number: string, issuer: string) =>
      execute(pool, sys, "addPaper", [type, await textPdf(`prostor-${type}`, [issuer, `Holmy General Trading`, `No. ${number}`, "Valid until 2027-06-30"]), { number, issuingBody: issuer, validUntil: "2027-06-30T00:00:00.000Z" }], `t-prostor-${type}`);
    await paper("CR", "1027706000112", "Federal Tax Service");
    // not complete yet: nothing for the reviewer
    expect((await verification(org)).ready).toBeUndefined();
    await paper("SIG", "SIG-77120", "Holmy General Trading");
    expect((await verification(org)).ready).toBeTruthy();
    await screenDue(pool, quiet, heard);
    await diligenceDue(pool, ctx, quiet, heard, 50);
    const st = await admin.state(), v = st.verifications.find((x) => x.org === org && !x.person)!;
    // the checks are in, nothing found; its two papers agree with the registration and their files, which the reviewer
    // still checks by hand with their issuers, and decides
    expect(v).toMatchObject({ state: "pending_review", checked: expect.any(String) });
    expect(reviewSummary(reviewOf(st, v))).toMatchObject({ high: 0, medium: 0, waiting: 0, manual: 2 });
    expect(st.notices.filter((n) => n.ws === "admin" && n.title.en === "Ready to review: Holmy General Trading").map((n) => n.body.en)).toEqual(["Sila's checks are in: 2 to check by hand."]);
    expect(st.orgs[org].verified).toBe("pending");
    // each checked with its issuer by the reviewer, on the record: then verified
    expect((await admin.cmd("decideVerification", [v.id, true, ""])).json().refused).toBe("not_checked");
    await checkEach(org);
    expect(reviewSummary(reviewOf(await admin.state(), (await admin.state()).verifications.find((x) => x.id === v.id)!))).toMatchObject({ manual: 0, pass: expect.any(Number) });
    expect((await admin.cmd("decideVerification", [v.id, true, ""])).json().changed).toBe(true);
    expect((await admin.state()).orgs[org].verified).toBe("verified");
  });

  it("a Russian company whose paper carries no text to read: that paper weighs medium, to compare by eye", async () => {
    const org = await register("Sadovy Trading", "sadovy.ru", "1027706000123");
    const sys = { kind: "system" as const, actor: { org, person: `p-${org.slice(4)}` } };
    await execute(pool, sys, "addPaper", ["CR", await pdf("sadovy-cr-scan", "upload:test"), { number: "1027706000123", issuingBody: "Federal Tax Service" }], "t-sadovy-cr");
    for (const [type, number] of [["SIG", "SIG-1"]])
      await execute(pool, sys, "addPaper", [type, await textPdf(`sadovy-${type}`, ["Sadovy Trading", `No. ${number}`]), { number, issuingBody: "Sadovy Trading" }], `t-sadovy-${type}`);
    await screenDue(pool, quiet, heard);
    await diligenceDue(pool, ctx, quiet, heard, 50);
    const st = await admin.state(), v = await verification(org);
    expect(v.state).toBe("pending_review");
    expect(weighs(st, v).find(([key]) => key === "cr")).toEqual(["cr", "medium", "A scan or a photo: Sila couldn't read 1027706000123 on it. Compare it by eye"]);
  });

  it("a supplier is asked to verify only when a file requires it (an eBL); asked once, with no period: it stays not verified until it gives; nothing is refused", async () => {
    const imp = new Browser(); await imp.login("e.sokolova@gorizont-trade.ru");
    const org = (await imp.cmd("inviteOrg", ["Silent Exports Ltd", "AE", "info@silentexports.ae", "exporter"])).json().result as string;
    const open = (billKind: string) => imp.cmd("createShipment", [{ mode: "sea", country: "AE", locode: "AEJEA", post: "spb", exporter: org, broker: "tpartner", currency: "USD", incoterm: "FOB Jebel Ali", codes: ["9405420039"], share: false, payment: "open", billKind }]);
    // on a paper bill, nothing requires it: Sila asks nothing (its name is screened each day all the same)
    expect((await open("paper")).statusCode).toBe(200);
    await execute(pool, { kind: "system", actor: { org: "sila", person: "system" } }, "remindDue", [], "t-round-0");
    expect((await admin.state()).orgs[org].kyb?.asked).toBeUndefined();
    // an eBL passes only between verified companies: on a file opened as an eBL, it is asked
    expect((await open("ebl")).statusCode).toBe(200);
    await execute(pool, { kind: "system", actor: { org: "sila", person: "system" } }, "remindDue", [], "t-round-1");
    expect((await admin.state()).orgs[org].kyb?.asked?.at).toBeTruthy();
    // with no period: weeks on, it is still simply not verified, and nothing more is asked or decided
    setEnv({ now: () => Date.now() + 30 * 86_400_000 });
    try { await execute(pool, { kind: "system", actor: { org: "sila", person: "system" } }, "remindDue", [], "t-round-2"); }
    finally { installServerEnv(); }
    const st = await admin.state(), o = st.orgs[org];
    expect(o.kyb?.refused).toBeUndefined();
    expect(o.kyb?.asked?.due).toBeUndefined();
    expect(st.notices.filter((n) => n.ws === "admin" && n.title.en.startsWith("Gave nothing"))).toHaveLength(0);
  });
});
