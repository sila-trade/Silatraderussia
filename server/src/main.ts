import { loadConfig } from "./config";
import { buildApp } from "./app";
import { connect } from "./db/client";
import { migrate } from "./db/migrate";
import { ensureAccounts, passwordSignInOn } from "./auth/password-signin";
import { installServerEnv, loadTariffFile, tariffPath } from "./core/env";
import { setEnv } from "@core/env";
import { Bus } from "./http/bus";
import { dcsaFrom, EBL_INTEROP } from "./dcsa/pint";
import { drainTransfers } from "./dcsa/worker";
import { drainReads, readerFrom } from "./reader/reader";
import { refreshLists, releaseIndex, screenDue, screeningFrom } from "./screening/screening";
import { benchmarksFrom, refreshBenchmarks } from "./reference/comtrade";
import { importTariff } from "./reference/tariff";
import { fxFrom, installRates, refreshRates } from "./reference/fx";
import { installCountryRisk, refreshCountryRisk, riskFrom } from "./reference/country-risk";
import { publishRules } from "./reference/rules";
import { drainOutbox, sweepMail } from "./mail/outbox";
import { sweepRateLimits } from "./auth/ratelimit";
import { sweepSessions } from "./auth/sessions";
import { sweepSignatures } from "./auth/signing";
import { rewrapFiles, sealOldFiles, sweepBlobs, useFilesKey } from "./core/blobs";
import { eraseOldCommands } from "./core/command-log";
import { sealOldTokens, tokensUnopened, useRowSecret } from "./core/sealed";
import { anchoringFrom, anchorPending } from "./ledger/anchor";
import { chainFrom, chainRound, recordRound, recordsFrom } from "./chain/chain";
import { buildBatch } from "./ledger/batch";
import { ensureGenesis } from "./ledger/genesis";
import { checkSources, regulationFrom, waitingFor, watchingEvery } from "./regulation/watch";
import { jobByDefault, jobOn, jobsNow } from "./ops/connections";
import { diligenceDue, diligenceFrom, russiaFrom } from "./diligence/diligence";
import { execute, systemCaller } from "./core/execute";
import { endedSignIns } from "./core/hooks";
import { makeBriefs } from "./ops/briefs";
import { remindInPages } from "./ops/round";
import { movePapersToAccounts, recheckOpenFiles, retariffOpenFiles } from "./ops/papers";
import { fillAgenciesLive } from "./ops/columns";
import { sandboxOn } from "./auth/sandbox";
import { sealFrom } from "./pdf/seal";
import { awake, restAfter, sweepGate, wakeFor, windowOpens } from "./ops/idle";
import { sweepClosedFiles } from "./core/closed-files";
import { noticeRetention } from "./mail/retention";
import { alertOps } from "./ops/alerts";
import type { Jobs } from "./ops/status";
import { homeClock, homeDay } from "../../web/src/lib/format";
import { PERIODS } from "@core/periods";

// Start: check the configuration, install the rules' server environment and the ТН ВЭД, connect and migrate,
// then serve (ROLE=web), work the outbox (ROLE=worker), or both (ROLE=all, the default).

const config = loadConfig();
installServerEnv();
// a sandbox lists Sila's test bank beside the licensed ones (core/banks.ts)
if (sandboxOn(config)) setEnv({ sandbox: true });
// no eBLs in Sila until its rulebook is in force, where the deployment says so
if (config.EBL === "off") setEnv({ ebl: false });
// Sila charges for opening a file only where the deployment says so, never in a sandbox
if (config.BILLING === "on" && !sandboxOn(config)) setEnv({ billing: true });
loadTariffFile(tariffPath(config.TARIFF_FILE));
useFilesKey(config);
useRowSecret(config.APP_SECRET, config.APP_SECRET_PREVIOUS);
const { db, pool, close } = await connect(config.DATABASE_URL, config.DB_DRIVER, config.DB_POOL);
if (process.env.MIGRATE_ON_START !== "false") await migrate(db, config.DB_DRIVER);
await ensureGenesis(pool);
// a new APP_SECRET without the one before: said now, before any link is read (core/sealed.ts)
{ const why = await tokensUnopened(pool); if (why) { console.error(`Sila can't start: ${why}`); process.exit(1); } }
// the tariff the rules read is the active version in the reference tables too
const tariff = await importTariff(pool, tariffPath(config.TARIFF_FILE));
if (tariff.imported) console.log(`tariff version ${tariff.id} imported and active: ${tariff.lines} lines (${tariff.checksum.slice(0, 12)})`);
// the platform's own accounts, while Keycloak isn't set up: their companies on a first start (auth/password-signin.ts)
if (passwordSignInOn(config)) await ensureAccounts(pool, config);
// and the exchange rates it converts with: the Bank of Russia's latest table, once fetched
await installRates(pool);
// and FATF's lists the due diligence weighs countries by, as last read
await installCountryRisk(pool);
// the document rules every checklist is built from, as this release carries them
{
  const r = await publishRules(pool);
  const n = r.added.length + r.changed.length + r.retired.length;
  if (n) console.log(`document rules ${r.release.slice(0, 12)} published: ${r.added.length} added, ${r.changed.length} updated, ${r.retired.length} retired`);
}
// the company papers are the account's: files still being prepared that listed them as shipment documents lose them
{
  const n = await movePapersToAccounts(pool);
  if (n) console.log(`company papers moved off ${n} file${n === 1 ? "" : "s"} still being prepared`);
}
// each file's agencies still acting on it, on the files saved before it was written (ops/columns.ts)
{
  const n = await fillAgenciesLive(pool);
  if (n) console.log(`the agencies still acting on ${n} file${n === 1 ? "" : "s"} written`);
}

const bus = new Bus();
// eBLs between platforms (DCSA PINT), when interop is turned on and Sila has its platform code and signing key
const dcsa = await dcsaFrom(config, (c) => bus.publish(c));
// reading uploads into fields: Sila's own rules, or a model when one is configured (research/21)
const reader = readerFrom(config);
// sanctions screening, when it is on: the lists fetched daily, everyone screened against them
const screening = screeningFrom(config);
const diligence = diligenceFrom(config);
// (the job's own, built whether or not it runs: Sila's admin switches it, DILIGENCE is where it starts)
const diligenceJob = diligence ?? diligenceFrom({ ...config, DILIGENCE: "on" })!;
// Russia's registers ride on the party checks, while Sila's admin has them on (QA RF-07)
const russia = russiaFrom(config, () => jobOn(pool, "registries", jobByDefault(config, "registries")));
if (russia) diligenceJob.russia = russia;
const app = await buildApp(config, pool, bus, dcsa, reader, screening, undefined, diligence);
const log = app.log;
// rest while nobody uses Sila, so a database that sleeps when idle can (ops/idle.ts)
restAfter(config.IDLE_AFTER_MINUTES);
// changes travel between the instances through Postgres, when there is more than one
if (config.BUS === "pg") await bus.overPostgres(pool, log);
let stopping = false;
// the e-mail being sent when Sila is told to stop: it finishes, and is recorded, before the database closes
let sending: Promise<void> = Promise.resolve();

if (config.ROLE !== "worker") await app.listen({ port: config.PORT, host: config.HOST });

if (config.ROLE !== "web") {
  // once serving, in the background, a page of files at a time (AR-05, PP-09): a new version of the tariff reaches the
  // files not yet declared, under the rules just published (what their lines now call for is asked of whoever owes it,
  // what they no longer do leaves them); then every live file's checks as this release's rules read them
  // (shortcut: a tariff version whose pages a stop cut short reaches the rest with the next version; a restart then
  // should run it again for the active version if that matters)
  void (async () => {
    try {
      if (tariff.imported) {
        const n = await retariffOpenFiles(pool, tariff.id, undefined, () => stopping);
        if (n) log.info(`tariff version ${tariff.id} reached ${n} open file${n === 1 ? "" : "s"}`);
      }
      const n = await recheckOpenFiles(pool, undefined, () => stopping);
      if (n) log.info(`checks updated on ${n} file${n === 1 ? "" : "s"}`);
    } catch (e) { log.error({ err: (e as Error).message }, "rechecking live files"); }
  })();
  // files kept before files were encrypted, encrypted now, a few at a time while Sila serves (core/blobs.ts)
  void (async () => {
    let n = 0, k;
    try { while (!stopping && (k = await sealOldFiles(pool, 20)) > 0) n += k; } catch (e) { log.error({ err: (e as Error).message }, "encrypting older files"); }
    if (n) log.info(`${n} older file${n === 1 ? "" : "s"} encrypted`);
    // files whose key is wrapped under an earlier files key (FILES_KEY set or changed), moved to the current one
    let w = 0;
    try { while (!stopping && (k = await rewrapFiles(pool, 200)) > 0) w += k; } catch (e) { log.error({ err: (e as Error).message }, "rewrapping files' keys"); }
    if (w) log.info(`${w} file key${w === 1 ? "" : "s"} moved to the current files key`);
    // and the links' tokens stored before they were sealed (core/sealed.ts)
    let t = 0;
    try { while (!stopping && (k = await sealOldTokens(pool, 200)) > 0) t += k; } catch (e) { log.error({ err: (e as Error).message }, "sealing older links"); }
    if (t) log.info(`${t} stored link${t === 1 ? "" : "s"} sealed`);
  })();
  let running = false, again = false;
  const work = async () => {
    if (running) { again = true; return; }
    running = true;
    let finished = () => {};
    sending = new Promise((r) => { finished = r; });
    // (three at a time: each claims its own e-mail, so a provider's slow answer doesn't hold up a signing code behind it)
    const sender = async () => { while ((await drainOutbox(pool, config, log, 20, () => stopping)) > 0 && !stopping); };
    try { do { again = false; await Promise.all([sender(), sender(), sender()]); } while (again && !stopping); }
    catch (e) { log.error({ err: (e as Error).message }, "outbox"); }
    finally { running = false; finished(); }
  };
  // eBLs on their way to other platforms, beside the e-mail so a slow platform never holds up a message
  let moving = false, more = false;
  const transfers = async () => {
    if (!dcsa) return;
    if (moving) { more = true; return; }
    moving = true;
    try { do { more = false; while ((await drainTransfers(pool, dcsa, log)) > 0 && !stopping); } while (more && !stopping); }
    catch (e) { log.error({ err: (e as Error).message }, "eBL transfers"); }
    finally { moving = false; }
  };
  // documents stated from uploaded files, measured against what the reader reads (set aside when no reader is on)
  let reading = false;
  const reads = async () => {
    if (reading) return;
    reading = true;
    try { while ((await drainReads(pool, reader, log)) > 0 && !stopping); }
    catch (e) { log.error({ err: (e as Error).message }, "reader"); }
    finally { reading = false; }
  };
  // the sanctions lists when they are due, then whoever is due to be screened (new, renamed, or the lists changed)
  let screeningNow = false, screenAgain = false;
  const screen = async () => {
    if (!screening) return;
    if (screeningNow) { screenAgain = true; return; }
    screeningNow = true;
    try {
      do {
        screenAgain = false;
        await refreshLists(pool, screening, log, false, (c) => bus.publish(c));
        const r = await screenDue(pool, log, (c) => bus.publish(c));
        if (r.screened) log.info(r, "screening");
      } while (screenAgain && !stopping);
      releaseIndex();
    } catch (e) { log.error({ err: (e as Error).message }, "screening"); }
    finally { screeningNow = false; }
  };
  const screens = screening ? setInterval(() => { if (awake()) void screen(); }, 120_000) : undefined;
  // due diligence on every party (docs/adr/0021): those due (new, changed, or a month on), a few at a time, until none
  // is left; a wake while it runs runs it again after
  let diligent = false, diligenceAgain = false;
  const diligenceRun = async () => {
    if (!(await jobOn(pool, "diligence", !!diligence))) return;
    if (diligent) { diligenceAgain = true; return; }
    diligent = true;
    try {
      do {
        diligenceAgain = false;
        while (!stopping && (await diligenceDue(pool, diligenceJob, log, (c) => bus.publish(c))).checked.length > 0);
      } while (diligenceAgain && !stopping);
    } catch (e) { log.error({ err: (e as Error).message }, "due diligence"); }
    finally { diligent = false; }
  };
  const diligences = setInterval(() => { if (awake()) void diligenceRun(); }, 120_000);
  // a company came into play or changed: screened and checked now, not at the next round (a burst of changes runs once)
  let checksSoon: ReturnType<typeof setTimeout> | null = null;
  bus.onChecks(() => {
    if (checksSoon) return;
    checksSoon = setTimeout(() => { checksSoon = null; void screen().then(() => diligenceRun()); }, 300);
  });
  // valuation benchmarks for the products and origins on files, a few at a time (Comtrade's public rate limit)
  const comtrade = benchmarksFrom(config.COMTRADE_BASE);
  let valuing = false;
  const value = async () => {
    if (valuing || !(await jobOn(pool, "benchmarks", config.BENCHMARKS === "on"))) return;
    valuing = true;
    try { await refreshBenchmarks(pool, comtrade, log); }
    catch (e) { log.error({ err: (e as Error).message }, "valuation benchmarks"); }
    finally { valuing = false; }
  };
  const values = setInterval(() => { if (awake()) void value(); }, 600_000);
  // the Bank of Russia's exchange rates: its table once a day (checked hourly, so a missed day is soon made up)
  const fx = fxFrom(config.FX_BASE);
  let rating = false;
  const rate = async () => {
    if (rating || !(await jobOn(pool, "fx", config.FX_RATES === "on"))) return;
    rating = true;
    try {
      const last = await pool.query<{ at: string | null }>("select max(fetched_at) as at from ref_fx_rates");
      if (last.rows[0].at && Date.now() - Date.parse(last.rows[0].at) < 20 * 3_600_000) return;
      const r = await refreshRates(pool, fx);
      log.info({ day: r.day, currencies: r.currencies }, "exchange rates");
    } catch (e) { log.error({ err: (e as Error).message }, "exchange rates"); }
    finally { rating = false; }
  };
  const rates = setInterval(() => { if (awake()) void rate(); }, 3_600_000);
  // FATF's lists, as HM Treasury republishes them after each plenary: read once a day (checked hourly, and soon after
  // starting), applied as read; a change is logged with what came and went
  const risk = riskFrom(config.COUNTRY_RISK_URL);
  let weighing = false;
  const weigh = async () => {
    if (weighing || !(await jobOn(pool, "country-risk", config.COUNTRY_RISK === "on"))) return;
    weighing = true;
    try {
      const last = await pool.query<{ at: string | null }>("select max(fetched_at) as at from ref_country_risk");
      if (last.rows[0].at && Date.now() - Date.parse(last.rows[0].at) < 20 * 3_600_000) return;
      const r = await refreshCountryRisk(pool, risk);
      log.info({ asOf: r.asOf, callForAction: r.callForAction.length, monitored: r.monitored.length, changed: r.changed }, "country risk");
    } catch (e) { log.error({ err: (e as Error).message }, "country risk"); }
    finally { weighing = false; }
  };
  const weighs = setInterval(() => { if (awake()) void weigh(); }, 3_600_000);
  setTimeout(() => void weigh(), 60_000).unref();
  // the regulation watcher: the government sources Sila's rules rest on, each read when due (a week apart unless set)
  // (built whether or not it runs: Sila's admin switches it, REGULATION_WATCH is where it starts; ops/connections.ts)
  const regulation = regulationFrom(config);
  watchingEvery(regulation.everyHours); waitingFor(regulation);
  let watching = false;
  const watch = async () => {
    if (watching || !(await jobOn(pool, "regulation", config.REGULATION_WATCH === "on"))) return;
    watching = true;
    try {
      const r = await checkSources(pool, regulation, log, false, (c) => bus.publish(c));
      if (r.changed.length || r.failed.length || r.first.length) log.info(r, "regulation watch");
    } catch (e) { log.error({ err: (e as Error).message }, "regulation watch"); }
    finally { watching = false; }
  };
  const watches = setInterval(() => { if (awake()) void watch(); }, 600_000);
  // Sila's daily round, from 07:00 in Moscow: each post's integrity brief for the month just ended (once, the first
  // round of the month), the day's reminders on open files, then the day's e-mail to the people working in Sila (which
  // tells a head their brief is in). Each runs once a day (its command's key carries the date, a brief's its month), and
  // a server that was asleep through the morning runs it when it wakes.
  const SYSTEM = systemCaller("system");
  const seal = sealFrom(config);
  let rounding = false;
  const round = async () => {
    if (rounding || homeClock().hour < PERIODS.dailyRoundHour) return;
    rounding = true;
    const day = homeDay(Date.now());
    try {
      // a brief that fails to make is tried again at the next round, without holding up the reminders
      await makeBriefs(pool, { publicUrl: config.PUBLIC_URL, seal }, (c) => bus.publish(c))
        .then((briefs) => { if (briefs.length) log.info({ briefs }, "integrity briefs"); }, (e) => log.error({ err: (e as Error).message }, "integrity briefs"));
      // the reminders a page of open files at a time (ops/round.ts), then the day's e-mail
      const r = await remindInPages(pool, day, { publicUrl: config.PUBLIC_URL });
      log.info({ day, step: "remindDue", files: r.files, pages: r.pages, reminded: r.shipments.length }, "daily round");
      const out = await execute(pool, SYSTEM, "sendDigests", [], `round:sendDigests:${day}`, { publicUrl: config.PUBLIC_URL });
      if (!out.replay) log.info({ day, step: "sendDigests", changed: out.changed }, "daily round");
      // a sign-in whose every seat has ended goes, as it does when the last one ends (core/hooks.ts)
      const ended = await endedSignIns(pool, config);
      if (ended) log.info({ day, step: "endedSignIns", users: ended }, "daily round");
      // what the round changed is heard by the reads kept (http/kept.ts); the screens are told nothing new
      if (r.shipments.length || out.changed) bus.publish({ orgs: ["*"], shipments: [], quiet: true });
      void work();
    } catch (e) { log.error({ err: (e as Error).message }, "daily round"); }
    finally { rounding = false; }
  };
  const rounds = setInterval(() => { if (awake()) void round(); }, 600_000);
  void round();
  // a check on the monitoring page that goes red, or comes back, is told to Sila's admin (ops/alerts.ts): every ten
  // minutes while awake, and in each window
  const jobs: Jobs = {
    anchoring: !!(config.ANCHOR_RPC_URL && config.ANCHOR_CONTRACT && config.ANCHOR_KEY), screening: !!screening, benchmarks: config.BENCHMARKS === "on", fx: config.FX_RATES === "on",
    countryRisk: config.COUNTRY_RISK === "on", screeningHours: config.SCREENING_EVERY_HOURS, regulationHours: config.REGULATION_WATCH === "on" ? config.REGULATION_WATCH_EVERY_HOURS : undefined,
    diligenceDays: diligence ? config.DILIGENCE_EVERY_DAYS : undefined,
  };
  let alerting = false;
  const alert = async () => {
    if (alerting) return;
    alerting = true;
    try { const told = await alertOps(pool, config, await jobsNow(pool, config, jobs), (c) => bus.publish(c)); if (told.length) log.warn({ told }, "monitoring alerts"); }
    catch (e) { log.error({ err: (e as Error).message }, "monitoring alerts"); }
    finally { alerting = false; }
  };
  const alerts = setInterval(() => { if (awake()) void alert(); }, 600_000);
  bus.onMail(() => { void work(); void transfers(); void reads(); });
  const tick = setInterval(() => { if (awake()) { void work(); void transfers(); void reads(); } }, 5_000);
  const sweepDue = sweepGate();
  const sweep = setInterval(() => {
    if (!sweepDue()) return;
    for (const f of [sweepSessions, sweepRateLimits, sweepMail, sweepSignatures, sweepBlobs]) void f(pool).catch(() => {});
    void eraseOldCommands(pool, config.COMMAND_LOG_DAYS).catch(() => {});
    void noticeRetention(pool, config).then(() => sweepClosedFiles(pool, config.TRADE_RECORDS_YEARS)).catch((e) => log.error({ err: (e as Error).message }, "closed files sweep"));
  }, 60_000);
  // resting, the day's jobs still run: a short window every six hours, each job once as it opens
  const windows = config.IDLE_AFTER_MINUTES ? setInterval(() => {
    if (!windowOpens() || awake()) return;
    wakeFor(15 * 60_000);
    void round(); void screen(); void diligenceRun(); void rate(); void weigh(); void value(); void watch(); void work(); void alert();
  }, 60_000) : undefined;
  // the evidence ledger: waiting events into a Merkle batch every few minutes
  const batchNow = () => void buildBatch(pool).then((b) => b && log.info({ batch: b.n, size: b.size, root: b.root }, "ledger batch")).catch((e) => log.error({ err: (e as Error).message }, "ledger batch"));
  const batch = config.LEDGER_BATCH_SECONDS > 0 ? setInterval(() => { if (awake()) batchNow(); }, config.LEDGER_BATCH_SECONDS * 1000) : undefined;
  // and once shortly after starting, so a run of restarts (deploys) doesn't keep events waiting
  if (config.LEDGER_BATCH_SECONDS > 0) setTimeout(batchNow, 30_000).unref();
  // and each batch's root onto the public chain, in order, when anchoring is configured
  const anchoring = anchoringFrom(config);
  const anchor = anchoring ? setInterval(() => {
    if (!awake()) return;
    void anchorPending(pool, anchoring, log).catch((e) => log.error({ err: (e as Error).message }, "ledger anchoring"));
  }, config.ANCHOR_INTERVAL_SECONDS * 1000) : undefined;
  // and each document's delivery, and each eBL's title, as tokens on the same chain (docs/adr/0022): recorded from now
  // on, published whenever a chain is connected (the backlog first, in order)
  const chain = chainFrom(config), records = recordsFrom(config);
  let chaining = false;
  const chained = chain || records ? setInterval(() => {
    if (chaining || !awake()) return;
    chaining = true;
    const round = chain ? chainRound(pool, chain, log) : recordRound(pool, records!);
    void round.then((r) => r && Object.values(r).some(Boolean) && log.info(r, chain ? "chain round" : "chain records"))
      .catch((e) => log.error({ err: (e as Error).message }, "chain round")).finally(() => { chaining = false; });
  }, config.CHAIN_INTERVAL_SECONDS * 1000) : undefined;
  if (config.SANDBOX === "on") log.warn({}, "sandbox: Sila's admins can open any seat and read every e-mail sent (test data only, ADR 0017)");
  if (anchoring) log.info({ chainId: anchoring.chainId, contract: anchoring.contract, from: anchoring.signer.address }, "ledger anchoring on");
  if (chain) log.info({ documents: chain.documents, titles: chain.titles ?? null, every: `${config.CHAIN_INTERVAL_SECONDS} s` }, "deliveries on chain on");
  else if (records) log.info({ network: config.CHAIN_NETWORK ?? null, every: `${config.CHAIN_INTERVAL_SECONDS} s` }, "chain records kept, to publish once a chain is connected");
  if (dcsa) log.info({ platform: dcsa.platform, kid: dcsa.signer.kid }, "eBL interop on");
  else if (config.DCSA_PLATFORM && !EBL_INTEROP) log.info({}, "eBL interop set aside: DCSA_PLATFORM is not used");
  log.info({ reader: reader.id, ...(reader.cfg ? { endpoint: new URL(reader.cfg.baseUrl).host } : {}) }, "reader on");
  // (each job that reads an outside source as it starts: switched by Sila's admin from then on, ops/connections.ts)
  void Promise.all((["benchmarks", "fx", "country-risk", "regulation", "diligence"] as const).map(async (j) => [j, await jobOn(pool, j, j === "benchmarks" ? config.BENCHMARKS === "on" : j === "fx" ? config.FX_RATES === "on" : j === "country-risk" ? config.COUNTRY_RISK === "on" : j === "regulation" ? config.REGULATION_WATCH === "on" : !!diligence)] as const))
    .then((on) => log.info(Object.fromEntries(on), "outside sources"), () => {});
  if (screening) log.info({ every: `${screening.everyHours} h`, from: [...new Set(Object.values(screening.urls).map((u) => new URL(u).host))] }, "sanctions screening on");
  log.info({ every: `${regulation.everyHours} h`, sources: regulation.sources.length, waiting: regulation.waiting?.size ?? 0, gateway: !!regulation.proxyFor }, "regulation watcher");
  if (diligence) log.info({ every: `${diligence.everyDays} d`, from: [diligence.src.wikidata, diligence.src.gleif, diligence.src.rdap].filter((u): u is string => !!u).map((u) => new URL(u).host) }, "due diligence on");
  process.once("beforeExit", () => { clearInterval(alerts); clearInterval(tick); clearInterval(sweep); clearInterval(batch); clearInterval(anchor); clearInterval(chained); clearInterval(screens); clearInterval(diligences); clearInterval(values); clearInterval(rates); clearInterval(weighs); clearInterval(watches); clearInterval(rounds); clearInterval(windows); });
  void work();
  void transfers();
  void screen();
  void value();
  void rate();
  void watch();
}

for (const sig of ["SIGTERM", "SIGINT"] as const) process.once(sig, async () => {
  stopping = true;
  log.info({ sig }, "stopping");
  // at most one e-mail is in flight (each is claimed on its own): it goes and is recorded, within the host's grace period
  await Promise.race([sending, new Promise((r) => setTimeout(r, 25_000))]);
  await app.close().catch(() => {});
  bus.stop();
  await close().catch(() => {});
  process.exit(0);
});
