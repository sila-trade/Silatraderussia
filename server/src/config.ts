import { z } from "zod";

// Every setting the server reads, checked once at start. Secrets come from the environment only (docs/adr/0006).

const bool = z.union([z.boolean(), z.string()]).transform((v) => v === true || v === "true" || v === "1");

const Schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().default(8080),
  HOST: z.string().default("0.0.0.0"),
  DATABASE_URL: z.string().min(1),
  DB_DRIVER: z.enum(["pg", "neon"]).default("pg"),
  DB_POOL: z.coerce.number().int().default(10),
  APP_SECRET: z.string().min(32, "APP_SECRET must be at least 32 characters"),
  /** the APP_SECRET before a rotation: still opens the files and link tokens kept under it (core/blobs.ts, core/sealed.ts) */
  APP_SECRET_PREVIOUS: z.string().min(32, "APP_SECRET_PREVIOUS must be at least 32 characters").optional(),
  /** the key every file's own key is wrapped under (core/blobs.ts): 32 bytes, 64 hex characters or base64; one derived
   * from APP_SECRET where none is set. The one before it (FILES_KEY_PREVIOUS) opens what it wrapped while rewrapFiles runs */
  FILES_KEY: z.string().optional(),
  FILES_KEY_PREVIOUS: z.string().optional(),
  PUBLIC_URL: z.string().url().default("http://localhost:8080"),
  // which proxies in front of the server are trusted to say the client's address: a number of hops (the hosted app
  // sits behind Cloudflare and Render's balancer: 2), a list of their addresses, or "true" for every proxy (a client
  // can then name its own address, so only where the last proxy overwrites the header). None trusted unless said;
  // production must say (A6-06)
  TRUST_PROXY: z.string().default("false"),
  WEB_ROOT: z.string().optional(),
  MAIL_TRANSPORT: z.enum(["log", "smtp", "brevo", "gmail"]).default("log"),
  MAIL_FROM: z.string().default("Sila <no-reply@sila.example>"),
  /** where replies to Sila's e-mail go, when not to MAIL_FROM */
  MAIL_REPLY_TO: z.string().optional(),
  SMTP_URL: z.string().optional(),
  /** Brevo's transactional e-mail API (HTTPS, for hosts that block outbound SMTP, such as Render's free plan) */
  BREVO_API_KEY: z.string().optional(),
  BREVO_BASE: z.string().url().default("https://api.brevo.com"),
  /** a Gmail account's API (HTTPS): the Google OAuth client Sila's admin connects the account through, once */
  GMAIL_CLIENT_ID: z.string().optional(),
  GMAIL_CLIENT_SECRET: z.string().optional(),
  GOOGLE_AUTH_BASE: z.string().url().default("https://accounts.google.com"),
  GOOGLE_TOKEN_BASE: z.string().url().default("https://oauth2.googleapis.com"),
  GMAIL_API_BASE: z.string().url().default("https://gmail.googleapis.com"),
  /** Sila's seal on the PDFs it makes: its key and certificate (PEM, or PEM in base64), the key's passphrase (none: unsealed) */
  SEAL_KEY: z.string().optional(),
  SEAL_CERT: z.string().optional(),
  SEAL_PASSPHRASE: z.string().optional(),
  SEAL_NAME: z.string().default("Sila"),
  TEST_ROUTES: bool.default(false),
  /** what the test routes ask for (header x-sila-test): 16 characters or more, needed where TEST_ROUTES is on */
  TEST_ROUTES_SECRET: z.string().optional(),
  /** where the app serves under its own login (server/src/db/roles.ts): the schema owner's connection, for the test
   * reset alone, which empties the evidence tables past their guards; never set where TEST_ROUTES is off */
  TEST_RESET_DATABASE_URL: z.string().optional(),
  /** e-mails about one file to one address go out as one (mail/burst.ts): this many minutes after the last of them, and
   * at most MAIL_BATCH_MAX_MINUTES after the first; 0 sends each at once (the default where the test routes are on) */
  MAIL_BATCH_MINUTES: z.coerce.number().min(0).max(60).optional(),
  MAIL_BATCH_MAX_MINUTES: z.coerce.number().min(0).max(120).default(15),
  /** the command log keeps what each command carried and answered this many days, then only its name, company,
   * person, outcome and time (core/command-log.ts, isms/privacy.md; QA AR-11) */
  COMMAND_LOG_DAYS: z.coerce.number().int().min(30).max(3650).default(180),
  ROLE: z.enum(["all", "web", "worker"]).default("all"),
  // how a change reaches the viewers: within this instance, or through Postgres for more than one (or a worker apart)
  BUS: z.enum(["memory", "pg"]).default("memory"),
  TARIFF_FILE: z.string().optional(),
  /** rest the background work after this many minutes without a request, so a database that sleeps when idle can
   * (ops/idle.ts); 0: never rest */
  IDLE_AFTER_MINUTES: z.coerce.number().int().min(0).default(0),
  /** how often waiting ledger events go into a Merkle batch, in seconds (0: never, by hand only) */
  LEDGER_BATCH_SECONDS: z.coerce.number().int().min(0).default(600),
  /** anchoring the ledger's batches on a public chain: all four set, or none (no anchoring) */
  ANCHOR_RPC_URL: z.string().url().optional(),
  ANCHOR_CHAIN_ID: z.coerce.number().int().positive().optional(),
  ANCHOR_CONTRACT: z.string().regex(/^0x[0-9a-fA-F]{40}$/).optional(),
  /** the anchoring key (development and testnet); production signs through the HSM behind the same interface */
  ANCHOR_KEY: z.string().regex(/^0x[0-9a-fA-F]{64}$/).optional(),
  /** a public node anyone can ask about the anchors (the verify page asks it directly), and the chain's explorer */
  ANCHOR_PUBLIC_RPC_URL: z.string().url().optional(),
  ANCHOR_EXPLORER_URL: z.string().url().optional(),
  ANCHOR_CONFIRMATIONS: z.coerce.number().int().min(1).default(2),
  ANCHOR_INTERVAL_SECONDS: z.coerce.number().int().min(10).default(600),
  /** skip a round when the network asks more than this per gas (gwei); unset: no cap */
  ANCHOR_MAX_FEE_GWEI: z.coerce.number().positive().optional(),
  /** each delivery of a document, and each eBL's title, on the same chain (docs/adr/0022): SilaDocuments' address and,
   * for eBLs, SilaTitles'; the anchoring key relays (and pays) for them. Companies' keys are derived from
   * CHAIN_KEY_SEED here (development and testnet); production holds them in the HSM behind the same interface */
  CHAIN_DOCUMENTS: z.string().regex(/^0x[0-9a-fA-F]{40}$/).optional(),
  CHAIN_TITLES: z.string().regex(/^0x[0-9a-fA-F]{40}$/).optional(),
  CHAIN_KEY_SEED: z.string().min(32, "CHAIN_KEY_SEED is a secret of 32 characters or more (32 random bytes in hex, or any long random string)").optional(),
  /** the public chain Sila publishes to, by name: its chain id, public node and explorer come with it (CargoX uses
   * Polygon PoS). Without a funded key and the contracts it is only the network planned: records are kept, not sent */
  CHAIN_NETWORK: z.enum(["polygon", "polygon-amoy", "base", "base-sepolia", "local"]).optional(),
  CHAIN_INTERVAL_SECONDS: z.coerce.number().int().min(10).default(120),
  /** eBLs between platforms (DCSA PINT): Sila's platform code from DCSA's list and the key it signs with (PKCS #8
   * PEM, or that PEM in base64); both, or none (no interop) */
  DCSA_PLATFORM: z.string().regex(/^[A-Z0-9]{1,4}$/, "DCSA_PLATFORM is the code DCSA registered (up to 4 letters or digits)").optional(),
  DCSA_SIGNING_KEY: z.string().min(1).optional(),
  DCSA_SIGNING_ALG: z.enum(["RS256", "PS256", "ES256"]).default("RS256"),
  /** reading uploads into fields (research/21, ADR 0012): Sila's own rules on the PDF's text always; a model (Claude,
   * through Anthropic's API or an in-country gateway) only when set to "claude" with a key */
  READER_PROVIDER: z.enum(["off", "claude"]).default("off"),
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
  /** the model's endpoint; production points it at the in-country gateway so documents stay in Russia */
  ANTHROPIC_BASE_URL: z.string().url().default("https://api.anthropic.com"),
  READER_MODEL: z.string().min(1).default("claude-sonnet-5-5"),
  /** a model's reading of each change the regulation watcher finds, for Sila's reviewer to confirm or reject (the owner,
   * c105; research/21_AI_SCOPE.md): on with "claude" and the server's own ANTHROPIC_API_KEY. The law's wording only */
  REG_ANALYSIS: z.enum(["off", "claude"]).default("off"),
  REG_ANALYSIS_MODEL: z.string().min(1).default("claude-opus-5-6"),
  /** staging only: let documents reach the model outside Russia */
  READER_ALLOW_ABROAD: bool.default(false),
  /** a type is read onto the sender's form only once readings agree this often with what senders state, over this many */
  READER_BAR: z.coerce.number().min(0.5).max(1).default(0.98),
  READER_MIN: z.coerce.number().int().min(1).default(50),
  /** below this confidence, a field read onto the form is marked for the sender to check */
  READER_CHECK_BELOW: z.coerce.number().min(0).max(1).default(0.9),
  /** Sila's OCR on its own server (reader/engine.ts: Tesseract, Arabic and English), for scans, photos and pages with
   * Arabic: their text read by the same rules; off, or where the engine isn't installed, a scan is typed */
  READER_OCR: z.enum(["local", "off"]).default("local"),
  /** or Sila's OCR service at an address (infra/ocr) instead */
  READER_OCR_URL: z.string().url().optional(),
  /** what Sila's own engine takes on (QA RD-10): the pages of a scan it reads (12; fewer on a small server), the files it
   * reads at once (1), and how long the sender's Autofill waits on a reading before the form says Sila is reading it and
   * asks again */
  READER_OCR_PAGES: z.coerce.number().int().min(1).max(12).default(12),
  READER_OCR_AT_ONCE: z.coerce.number().int().min(1).max(8).default(1),
  READER_WAIT_SECONDS: z.coerce.number().int().min(5).max(90).default(25),
  READER_OCR_TOKEN: z.string().min(1).optional(),
  // sanctions screening: the lists this deployment screens against (screening/screening.ts SCREENED: Russia's own),
  // fetched every SCREENING_EVERY_HOURS, from each body or a mirror
  SCREENING: z.enum(["off", "on"]).default("off"),
  SCREENING_EVERY_HOURS: z.coerce.number().min(1).max(168).default(24),
  /** a mirror serving rfm.html and un.xml (and eu.xml, ofac.xml, uk.xml and us.csv, for a test of the mechanism): an
   *  in-country copy, or a stand-in in tests */
  SANCTIONS_MIRROR: z.string().url().optional(),
  // the regulation watcher (ADR 0016): the government sources Sila's rules rest on, read every
  // REGULATION_WATCH_EVERY_HOURS (a week; 24 reads them daily), from each publisher or a mirror serving them by id
  REGULATION_WATCH: z.enum(["off", "on"]).default("off"),
  REGULATION_WATCH_EVERY_HOURS: z.coerce.number().min(1).max(24 * 31).default(168),
  REGULATION_MIRROR: z.string().url().optional(),
  /** where Sila's server runs (ISO country): the FCS's, Rosselkhoznadzor's and pravo.gov.ru's services answer only from Russia, so they are read when this is RU */
  HOST_COUNTRY: z.string().length(2).toUpperCase().optional(),
  /** Sila's gateway in Russia, an HTTPS proxy the sites that answer only from Russia are read through while the server
   * runs elsewhere (the watcher's sources, the registries: ЕГРЮЛ, the FCS's register, Rosaccreditation's; QA RF-06, RF-07) */
  RU_PROXY: z.string().url().optional(),
  /** the Russian registries (ЕГРЮЛ, the FCS's register of customs representatives, Rosaccreditation's register), read
   * from Russia or through RU_PROXY: on by default once one of those is set; Sila's admin switches it either way */
  REGISTRIES: z.enum(["off", "on"]).optional(),
  REGISTRIES_EVERY_DAYS: z.coerce.number().min(1).max(90).default(7),
  /** where the Unified State Register's search and the FCS register of customs representatives' open data are read (QA RF-07) */
  EGRUL_BASE: z.string().url().default("https://egrul.nalog.ru"),
  FTS_REPRESENTATIVES_URL: z.string().url().default("https://customs.gov.ru/opendata/7730176610-reesrtampredst"),
  /** GLEIF's API (the due diligence's look-up), or a stand-in in tests */
  GLEIF_BASE: z.string().url().default("https://api.gleif.org/api/v1"),
  /** the EU's VAT register (VIES), the European Commission's REST service */
  VIES_BASE: z.string().url().default("https://ec.europa.eu/taxation_customs/vies/rest-api"),
  // due diligence on every party (docs/adr/0021): politically exposed people (Wikidata), the registry and ownership
  // (GLEIF), the contact domain (RDAP, DNS) and the papers, the moment a party comes into play or changes and every
  // DILIGENCE_EVERY_DAYS; a source that can't be read is tried again after DILIGENCE_RETRY_HOURS
  DILIGENCE: z.enum(["off", "on"]).default("off"),
  DILIGENCE_EVERY_DAYS: z.coerce.number().min(1).max(365).default(30),
  DILIGENCE_RETRY_HOURS: z.coerce.number().min(1).max(168).default(1),
  /** the RDAP bootstrap (a foreign company's domain only), or a stand-in in tests */
  RDAP_BASE: z.string().url().default("https://rdap.org"),
  /** Wikidata's query service: off unless set (the owner's decision of 8 December: no source abroad by default, В-37); a
   * stand-in in tests */
  WIKIDATA_SPARQL: z.string().url().optional(),
  /** a DNS-over-HTTPS resolver's JSON API in Russia: whether a company's e-mail domain exists; unset: not checked (В-37) */
  DOH_BASE: z.string().url().optional(),
  // a sandbox (ADR 0017): a deployment holding test data only, where Sila's admins can open any party's seat and read
  // every e-mail Sila sent. Never on a deployment that holds real companies' data.
  SANDBOX: z.enum(["off", "on"]).default("off"),
  /** in a sandbox, who it writes to: its testers' addresses, or @domains, comma-separated; every other e-mail is kept in
   * the mail view, never sent (outbox.ts heldBack) */
  SANDBOX_MAIL_TO: z.string().optional(),
  /** the platform's own accounts (auth/password-signin.ts) sign in with their password while Keycloak isn't set up, never
   * beside it; on a first start the database takes their companies */
  PASSWORD_SIGNIN: z.enum(["off", "on"]).default("off"),
  /** the commit this server was built from, as /api/health names it (audit SR-16): the image's build argument, or Render's
   * RENDER_GIT_COMMIT */
  SOURCE_COMMIT: z.string().regex(/^[0-9a-f]{7,40}$/).optional(),
  /** eBLs issued, received and passed on in Sila (core env.ts): Sila's own record of the bill between the file's parties
   * on Sila. Its standing as a Russian electronic bill (КТМ РФ ст. 117, ГИС ЭПД), a ledger and other platforms' eBLs come
   * later (docs/architecture/EBL-RUSSIA.md); `off` (the default, the owner 24 December 2026: until Sila is connected to
   * ГИС ЭПД with an enhanced signature) shows the eBL greyed with its reason and leaves paper bills and sea waybills */
  EBL: z.enum(["off", "on"]).default("off"),
  /** an antivirus daemon (ClamAV's clamd, host:port) every upload is scanned by before it is kept; unset or `off`, PDFs
   * are still refused when they carry active content (lib/scan.ts). Production needs it given, `off` included */
  CLAMAV: z.string().regex(/^([\w.-]+:\d{2,5}|off)$/, "CLAMAV is host:port, or off").optional(),
  /** the storage the database may use, in MB (the hosting plan's; uploads are kept in the database): Sila's admin is
   * warned from 70%, and uploads stop at 95% so every other change still writes (ops/storage.ts). Unset: no limit known */
  STORAGE_LIMIT_MB: z.coerce.number().int().positive().optional(),
  /** a file's papers, uploads and files are destroyed this many years after it closes; its log entries are anonymised
   * (core/closed.ts, isms/privacy.md; A6-08) */
  TRADE_RECORDS_YEARS: z.coerce.number().int().min(5).max(30).default(5),
  // the Bank of Russia's exchange rates, fetched daily for duty estimates
  FX_RATES: z.enum(["off", "on"]).default("off"),
  /** where the bank's daily table is read (Frankfurter's mirror of it), or a stand-in in tests */
  FX_BASE: z.string().url().default("https://www.cbr.ru"),
  // FATF's lists of high-risk and monitored jurisdictions, as HM Treasury republishes them, read daily for the due
  // diligence (server/src/reference/country-risk.ts)
  COUNTRY_RISK: z.enum(["off", "on"]).default("on"),
  /** where HM Treasury's notice is read (GOV.UK's content API), or a stand-in in tests */
  COUNTRY_RISK_URL: z.string().url().optional(),
  // sign-in through Keycloak (docs/adr/0015): the realm's address as the server reaches it, and as the browser does
  KEYCLOAK_URL: z.string().url().optional(),
  KEYCLOAK_PUBLIC_URL: z.string().url().optional(),
  KEYCLOAK_REALM: z.string().min(1).default("sila"),
  /** the app server as Keycloak's client, for people signing in */
  KEYCLOAK_CLIENT_ID: z.string().min(1).default("sila-app"),
  KEYCLOAK_CLIENT_SECRET: z.string().min(16).optional(),
  /** the app server's own client for Keycloak's admin API (creating sign-ins, setting passwords) */
  KEYCLOAK_ADMIN_CLIENT_ID: z.string().min(1).default("sila-server"),
  KEYCLOAK_ADMIN_CLIENT_SECRET: z.string().min(16).optional(),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
});

export type Config = z.infer<typeof Schema> & { secure: boolean };

/**
 * The database URL as given: the driver prefix some tools write (postgresql+psycopg://) is dropped, and DB_NAME, when
 * set, names the database (so the provider's connection string can be pasted as it is).
 */
export function databaseUrl(raw: string, name?: string) {
  let u = raw.trim().replace(/^postgres(ql)?\+[a-z0-9]+:\/\//, "postgresql://");
  if (name) u = u.replace(/^(postgres(?:ql)?:\/\/[^/]+\/)([^?]*)/, `$1${name}`);
  return u;
}

/** The public chains Sila can publish to: Polygon PoS as CargoX does, Base, their test networks, a local node. */
export const NETWORKS: Record<string, { name: string; chainId: number; rpc: string; explorer: string; currency: string }> = {
  polygon: { name: "Polygon PoS", chainId: 137, rpc: "https://polygon-rpc.com", explorer: "https://polygonscan.com", currency: "POL" },
  "polygon-amoy": { name: "Polygon Amoy (test)", chainId: 80002, rpc: "https://rpc-amoy.polygon.technology", explorer: "https://amoy.polygonscan.com", currency: "POL" },
  base: { name: "Base", chainId: 8453, rpc: "https://mainnet.base.org", explorer: "https://basescan.org", currency: "ETH" },
  "base-sepolia": { name: "Base Sepolia (test)", chainId: 84532, rpc: "https://sepolia.base.org", explorer: "https://sepolia.basescan.org", currency: "ETH" },
  local: { name: "Local node", chainId: 31337, rpc: "http://127.0.0.1:8545", explorer: "", currency: "ETH" },
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  // a variable left empty (as .env.example has them, or a blank field in a host's dashboard) is not set
  env = Object.fromEntries(Object.entries(env).filter(([, v]) => v !== undefined && v.trim() !== ""));
  // on Render the public address is known: no need to set it by hand; nor the commit it runs
  if (!env.PUBLIC_URL && env.RENDER_EXTERNAL_URL) env = { ...env, PUBLIC_URL: env.RENDER_EXTERNAL_URL };
  if (!env.SOURCE_COMMIT && env.RENDER_GIT_COMMIT) env = { ...env, SOURCE_COMMIT: env.RENDER_GIT_COMMIT };
  if (env.DATABASE_URL) env = { ...env, DATABASE_URL: databaseUrl(env.DATABASE_URL, env.DB_NAME) };
  const parsed = Schema.safeParse(env);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Configuration is incomplete:\n${lines}`);
  }
  const c = parsed.data;
  if (c.NODE_ENV === "production" && c.TEST_ROUTES) throw new Error("TEST_ROUTES is refused in production");
  if (c.TEST_ROUTES && (c.TEST_ROUTES_SECRET ?? "").length < 16) throw new Error("TEST_ROUTES needs TEST_ROUTES_SECRET, 16 characters or more (the test routes ask for it as x-sila-test)");
  // where the test routes read each e-mail as it is sent, nothing waits unless asked to
  c.MAIL_BATCH_MINUTES ??= c.TEST_ROUTES ? 0 : 5;
  if (c.MAIL_TRANSPORT === "smtp" && !c.SMTP_URL) throw new Error("MAIL_TRANSPORT=smtp needs SMTP_URL");
  if (c.MAIL_TRANSPORT === "brevo" && !c.BREVO_API_KEY) throw new Error("MAIL_TRANSPORT=brevo needs BREVO_API_KEY");
  if (c.MAIL_TRANSPORT === "gmail" && !(c.GMAIL_CLIENT_ID && c.GMAIL_CLIENT_SECRET)) throw new Error("MAIL_TRANSPORT=gmail needs GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET");
  // a named network fills in its chain id, public node and explorer, once there is a key and a contract to use them with
  const net = c.CHAIN_NETWORK ? NETWORKS[c.CHAIN_NETWORK] : undefined;
  if (net && c.ANCHOR_KEY && c.ANCHOR_CONTRACT) {
    c.ANCHOR_CHAIN_ID ??= net.chainId;
    c.ANCHOR_RPC_URL ??= net.rpc;
    c.ANCHOR_PUBLIC_RPC_URL ??= net.rpc;
    c.ANCHOR_EXPLORER_URL ??= net.explorer || undefined;
  }
  if (net && c.ANCHOR_CHAIN_ID !== undefined && c.ANCHOR_CHAIN_ID !== net.chainId) throw new Error(`CHAIN_NETWORK ${c.CHAIN_NETWORK} is chain ${net.chainId}, not ANCHOR_CHAIN_ID ${c.ANCHOR_CHAIN_ID}`);
  const anchoring = [c.ANCHOR_RPC_URL, c.ANCHOR_CHAIN_ID, c.ANCHOR_CONTRACT, c.ANCHOR_KEY].filter((x) => x !== undefined).length;
  if (anchoring !== 0 && anchoring !== 4) throw new Error("Anchoring needs ANCHOR_RPC_URL, ANCHOR_CHAIN_ID, ANCHOR_CONTRACT and ANCHOR_KEY together");
  if ((c.CHAIN_DOCUMENTS || c.CHAIN_TITLES) && !(anchoring === 4 && c.CHAIN_DOCUMENTS && c.CHAIN_KEY_SEED))
    throw new Error("Deliveries on chain need anchoring set up, CHAIN_DOCUMENTS and CHAIN_KEY_SEED (CHAIN_TITLES for eBLs)");
  if (c.READER_PROVIDER === "claude" && !c.ANTHROPIC_API_KEY) throw new Error("READER_PROVIDER=claude needs ANTHROPIC_API_KEY");
  if (c.REG_ANALYSIS === "claude" && !c.ANTHROPIC_API_KEY) throw new Error("REG_ANALYSIS=claude needs ANTHROPIC_API_KEY");
  // government-grade hosting: in production, documents reach the model only through the in-country endpoint
  if (c.READER_PROVIDER === "claude" && c.NODE_ENV === "production" && c.ANTHROPIC_BASE_URL === "https://api.anthropic.com" && !c.READER_ALLOW_ABROAD)
    throw new Error("The reader would send documents outside Russia: set ANTHROPIC_BASE_URL to the in-country gateway (or READER_ALLOW_ABROAD=true on staging)");
  if (!c.DCSA_PLATFORM !== !c.DCSA_SIGNING_KEY) throw new Error("eBL interop needs DCSA_PLATFORM and DCSA_SIGNING_KEY together");
  const kc = [c.KEYCLOAK_URL, c.KEYCLOAK_CLIENT_SECRET, c.KEYCLOAK_ADMIN_CLIENT_SECRET].filter((x) => x !== undefined).length;
  if (kc !== 0 && kc !== 3) throw new Error("Sign-in needs KEYCLOAK_URL, KEYCLOAK_CLIENT_SECRET and KEYCLOAK_ADMIN_CLIENT_SECRET together");
  if (c.PASSWORD_SIGNIN === "on" && kc !== 0) throw new Error("PASSWORD_SIGNIN is for a platform without Keycloak: not both");
  if (c.NODE_ENV === "production" && kc === 0 && c.PASSWORD_SIGNIN !== "on") throw new Error("Sign-in needs Keycloak in production: KEYCLOAK_URL, KEYCLOAK_CLIENT_SECRET, KEYCLOAK_ADMIN_CLIENT_SECRET");
  // a deployment where real companies work never rests: its health check reads the database each time, and the
  // background work never waits for a request (ops/idle.ts; QA AR-10)
  if (c.NODE_ENV === "production" && c.SANDBOX !== "on" && c.IDLE_AFTER_MINUTES) throw new Error("IDLE_AFTER_MINUTES is for a sandbox: a deployment with real companies never rests");
  // cookies marked Secure and HSTS come from an https address: production never runs without them
  if (c.NODE_ENV === "production" && !c.PUBLIC_URL.startsWith("https://")) throw new Error("PUBLIC_URL must be https in production");
  if (c.NODE_ENV === "production" && c.READER_OCR_URL && !c.READER_OCR_TOKEN) throw new Error("READER_OCR_URL needs READER_OCR_TOKEN in production");
  // every upload is scanned in production: a host without an antivirus says so outright (CLAMAV=off), never by leaving it out
  if (c.NODE_ENV === "production" && !c.CLAMAV) throw new Error("CLAMAV is needed in production: clamd's host:port, or off where the host has no antivirus");
  if (c.CLAMAV === "off") c.CLAMAV = undefined;
  if (c.NODE_ENV === "production") {
    // what a production host says outright, never by leaving it out: every missing one named at once. A sandbox (the
    // test stand that shows the product) may leave where it runs and its storage out for now (the owner, 8 December)
    const sandbox = c.SANDBOX === "on";
    const missing = [!env.TRUST_PROXY && "TRUST_PROXY (the proxies in front of the server: 1, a list of addresses, or false)",
      !sandbox && !c.HOST_COUNTRY && !c.RU_PROXY && "HOST_COUNTRY (RU where the server runs in Russia) or RU_PROXY",
      !sandbox && !c.STORAGE_LIMIT_MB && "STORAGE_LIMIT_MB (0.8 of the uploads volume, in MB)"].filter(Boolean);
    if (missing.length) throw new Error(`Production needs: ${missing.join("; ")}`);
    // Russian participants' data stays in Russia (В-37): mail goes through the host's own SMTP, never a service abroad
    if ((c.MAIL_TRANSPORT === "gmail" || c.MAIL_TRANSPORT === "brevo") && c.SANDBOX !== "on") throw new Error(`MAIL_TRANSPORT=${c.MAIL_TRANSPORT} sends e-mail through a service abroad: production uses smtp to a server in Russia (only a sandbox may use it)`);
  }
  return { ...c, secure: c.PUBLIC_URL.startsWith("https://") };
}
