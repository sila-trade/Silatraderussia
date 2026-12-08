import { sql } from "drizzle-orm";
import { bigint, bigserial, boolean, customType, doublePrecision, index, integer, jsonb, numeric, pgSequence, pgTable, primaryKey, serial, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import type { Finance } from "@core/finance";
import type { AuditEntry, BankSet, BillingEntry, Brief, Doc, Mail, Mandate, Measure, Message, Notice, Org, Paper, Person, PostConfig, RegChange, Request, Review, Rule, Shipment, Verification } from "@core/types";

// The database (docs/architecture/ARCHITECTURE.md §4). Objects the rules use are rows with their key, the object as
// JSONB, a version for optimistic writes, and real columns for everything a query filters on, written from the object
// on every save. Accounts, sessions, the command log, the outbox, uploads and reference data are ordinary tables.

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "string" });
const created = () => ts("created_at").notNull().defaultNow();
const updated = () => ts("updated_at").notNull().defaultNow();
const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });
const xid8 = customType<{ data: string }>({ dataType: () => "xid8" });

/** The columns every aggregate table has. */
const aggregate = <T>() => ({
  id: text("id").primaryKey(),
  data: jsonb("data").$type<T>().notNull(),
  version: integer("version").notNull().default(1),
  createdAt: created(),
  updatedAt: updated(),
});

// ------------------------------------------------------------------ what the rules work on

export const orgs = pgTable("orgs", {
  ...aggregate<Org>(),
  kind: text("kind").notNull(),
  country: text("country"),
  member: boolean("member").notNull().default(false),
  verified: text("verified").notNull(),
  email: text("email"),
}, (t) => [index("orgs_kind").on(t.kind), index("orgs_email").on(sql`lower(${t.email})`)]);

export const people = pgTable("people", {
  ...aggregate<Person>(),
  org: text("org").notNull(),
  email: text("email"),
  userId: uuid("user_id"),
  left: boolean("left").notNull().default(false),
}, (t) => [index("people_org").on(t.org), index("people_user").on(t.userId), index("people_email").on(sql`lower(${t.email})`)]);

export const shipments = pgTable("shipments", {
  ...aggregate<Shipment>(),
  importer: text("importer").notNull(),
  exporter: text("exporter").notNull(),
  broker: text("broker"),
  forwarder: text("forwarder"),
  agent: text("agent"),
  line: text("line"),
  /** the brokerage asked to take the file on, and whether it was asked on the file (not by its client's appointment) */
  awaitingBroker: text("awaiting_broker"),
  brokerAsked: boolean("broker_asked").notNull().default(false),
  /** the customs post the file arrives at; none for goods of the Union from another member state (0041) */
  post: text("post"),
  /** every company on the file: importer, supplier, forwarder, agent, broker, the line, the bank */
  parties: text("parties").array().notNull(),
  /** the agencies (their organisations) that approve the goods: the files each agency sees */
  agencyOrgs: text("agency_orgs").array().notNull(),
  /** those of them still acting on it (agencyLive): an agency's open files by post; none yet on a file not saved since */
  agenciesLive: text("agencies_live").array(),
  shared: boolean("shared").notNull().default(false),
  cancelled: boolean("cancelled").notNull().default(false),
  declState: text("decl_state").notNull(),
  stage: text("stage").notNull(),
  eta: ts("eta"),
  openedAt: ts("opened_at").notNull(),
  /** when it closed (engine.ts closedAt): its records are destroyed TRADE_RECORDS_YEARS after (closed-files.ts); none while open */
  closedAt: ts("closed_at"),
}, (t) => [
  index("shipments_closed_at").on(t.closedAt),
  index("shipments_parties").using("gin", t.parties),
  index("shipments_agency_orgs").using("gin", t.agencyOrgs),
  index("shipments_agencies_live").using("gin", t.agenciesLive),
  index("shipments_post_shared").on(t.post, t.shared),
  index("shipments_importer").on(t.importer, t.declState),
  index("shipments_eta").on(t.eta),
  index("shipments_awaiting_broker").on(t.awaitingBroker),
  index("shipments_package_sha256").on(sql`(${t.data}->'declaration'->'package'->>'sha256')`),
]);

export const docs = pgTable("docs", {
  ...aggregate<Doc>(),
  shipment: text("shipment"),
  type: text("type").notNull(),
  number: text("number"),
  submittedBy: text("submitted_by"),
  fingerprint: text("fingerprint"),
  supersedes: text("supersedes"),
  /** the SHA-256 of the uploaded file, when there is one */
  blob: text("blob"),
}, (t) => [index("docs_shipment").on(t.shipment), index("docs_type_number").on(t.type, t.number), index("docs_fingerprint").on(t.fingerprint), index("docs_blob").on(t.blob),
  // the public verifier looks documents up by number, whatever its case
  index("docs_number_lower").on(sql`lower(${t.number})`)]);

export const papers = pgTable("papers", { ...aggregate<Paper>(), org: text("org").notNull(), type: text("type").notNull() },
  (t) => [index("papers_org").on(t.org)]);

export const mandates = pgTable("mandates", { ...aggregate<Mandate>(), importer: text("importer").notNull(), broker: text("broker").notNull(), state: text("state").notNull() },
  (t) => [index("mandates_importer").on(t.importer), index("mandates_broker").on(t.broker)]);

export const requests = pgTable("requests", {
  ...aggregate<Request>(),
  shipment: text("shipment").notNull(),
  fromOrg: text("from_org").notNull(),
  toOrg: text("to_org").notNull(),
  state: text("state").notNull(),
  /** SHA-256 of the link's token: links are looked up by it */
  tokenHash: text("token_hash").notNull(),
}, (t) => [index("requests_shipment").on(t.shipment), uniqueIndex("requests_token").on(t.tokenHash), index("requests_to").on(t.toOrg, t.state)]);

export const verifications = pgTable("verifications", { ...aggregate<Verification>(), org: text("org").notNull(), state: text("state").notNull() },
  (t) => [index("verifications_org").on(t.org), index("verifications_state").on(t.state)]);

export const reviews = pgTable("reviews", { ...aggregate<Review>(), shipment: text("shipment").notNull(), doc: text("doc").notNull(), state: text("state").notNull() },
  (t) => [index("reviews_shipment").on(t.shipment)]);

export const rules = pgTable("rules", { ...aggregate<Rule>(), active: boolean("active").notNull() });
export const posts = pgTable("posts", { ...aggregate<PostConfig>() });
export const measures = pgTable("measures", { ...aggregate<Measure>(), org: text("org").notNull(), hs: text("hs").notNull() },
  (t) => [index("measures_org").on(t.org)]);
export const bankSets = pgTable("bank_sets", { ...aggregate<BankSet>(), shipment: text("shipment").notNull(), org: text("org").notNull() },
  (t) => [index("bank_sets_shipment").on(t.shipment), index("bank_sets_id_lower").on(sql`lower(${t.id})`), index("bank_sets_pdf_sha256").on(sql`(${t.data}->'pdf'->>'sha256')`)]);
/** Each post's integrity brief for each month, made by Sila. */
export const briefs = pgTable("briefs", { ...aggregate<Brief>(), post: text("post").notNull() },
  (t) => [index("briefs_post").on(t.post), index("briefs_pdf_sha256").on(sql`(${t.data}->'pdf'->>'sha256')`)]);
/** What the regulation watcher found at a source, for Sila's reviewer (ADR 0016). */
export const regChanges = pgTable("reg_changes", { ...aggregate<RegChange>(), source: text("source").notNull(), state: text("state").notNull(), at: ts("at").notNull() },
  (t) => [index("reg_changes_state").on(t.state)]);

/** Each importer's journal with Sila (decision В-41): invoices asked for, payments recorded, fees charged. Rows are only added. */
export const billingLedger = pgTable("billing_ledger", {
  ...aggregate<BillingEntry>(),
  org: text("org").notNull(),
  kind: text("kind").notNull(),
  /** roubles to the kopeck: a payment is credited as the bank's statement shows it */
  rub: numeric("rub", { precision: 14, scale: 2, mode: "number" }).notNull(),
  at: ts("at").notNull(),
  shipment: text("shipment"),
  invoice: text("invoice"),
}, (t) => [index("billing_ledger_org").on(t.org, t.at),
  // a file is charged once; an invoice is paid once (a race of two commands ends in a conflict, not a second row)
  uniqueIndex("billing_ledger_charge").on(t.shipment).where(sql`kind = 'charge'`), uniqueIndex("billing_ledger_topup").on(t.invoice).where(sql`kind = 'topup'`)]);

/** Sila's fee settings and its details for invoices (core finance.ts): one row, set by Sila's administrator in «Финансы». */
export const finance = pgTable("finance", { ...aggregate<Finance>() });

export const notices = pgTable("notices", {
  ...aggregate<Notice>(),
  org: text("org").notNull(),
  ws: text("ws").notNull(),
  post: text("post"),
  person: text("person"),
  at: ts("at").notNull(),
  read: boolean("read").notNull().default(false),
  /** the file it is about: it goes with the file (closed-files.ts) */
  shipment: text("shipment"),
}, (t) => [index("notices_owner").on(t.org, t.ws, t.at), index("notices_updated").on(t.updatedAt), index("notices_shipment").on(t.shipment)]);

export const messages = pgTable("messages", {
  ...aggregate<Message>(),
  fromOrg: text("from_org").notNull(),
  toOrg: text("to_org").notNull(),
  // who wrote it, and the person it is written to (only they two read it: projection.ts)
  byPerson: text("by_person"),
  toPerson: text("to_person"),
  shipment: text("shipment"),
  at: ts("at").notNull(),
}, (t) => [index("messages_from").on(t.fromOrg, t.at), index("messages_to").on(t.toOrg, t.at), index("messages_shipment").on(t.shipment), index("messages_updated").on(t.updatedAt)]);

export const mails = pgTable("mails", {
  ...aggregate<Mail>(),
  toOrg: text("to_org").notNull(),
  shipment: text("shipment"),
  at: ts("at").notNull(),
}, (t) => [index("mails_to").on(t.toOrg), index("mails_shipment").on(t.shipment), index("mails_updated").on(t.updatedAt)]);

/** Append-only: a trigger refuses updates and deletes (migration 0001). */
export const audit = pgTable("audit", {
  id: text("id").primaryKey(),
  at: ts("at").notNull(),
  org: text("org"),
  ws: text("ws").notNull(),
  post: text("post"),
  data: jsonb("data").$type<AuditEntry>().notNull(),
  createdAt: created(),
}, (t) => [index("audit_at").on(t.at), index("audit_org").on(t.org, t.at), index("audit_post").on(t.post, t.at), index("audit_created").on(t.createdAt)]);

/** File numbers: SF-<year>-<n>, one sequence for every company. */
export const fileSeq = pgSequence("file_seq", { startWith: 1001 });

// ------------------------------------------------------------------ accounts

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull(),
  /** an optional short sign-in name (Sila's own staff), used instead of the e-mail */
  username: text("username"),
  name: text("name").notNull(),
  emailVerifiedAt: ts("email_verified_at"),
  lastLoginAt: ts("last_login_at"),
  disabledAt: ts("disabled_at"),
  lang: text("lang").notNull().default("en"),
  /** the person's sign-in at Keycloak: its user id (`sub`), once made (docs/adr/0015) */
  kcId: text("kc_id"),
  /** a second factor (an authenticator code or a passkey) set up at Keycloak, as last seen at sign-in */
  mfaOn: boolean("mfa_on").notNull().default(false),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => [uniqueIndex("users_email").on(sql`lower(${t.email})`), uniqueIndex("users_username").on(sql`lower(${t.username})`), uniqueIndex("users_kc_id").on(t.kcId)]);

export const sessions = pgTable("sessions", {
  /** SHA-256 of the cookie's token */
  id: text("id").primaryKey(),
  userId: uuid("user_id").notNull(),
  /** the seat in use: a person id */
  person: text("person"),
  createdAt: created(),
  expiresAt: ts("expires_at").notNull(),
  lastSeenAt: ts("last_seen_at").notNull().defaultNow(),
  idleSeconds: integer("idle_seconds").notNull(),
  /** set once the second factor was given (or none is needed) */
  mfaAt: ts("mfa_at"),
  ip: text("ip"),
  userAgent: text("user_agent"),
  /** the Keycloak session it came from: its id (back-channel logout names it), its refresh token sealed, and when it
   * was last checked to be alive there */
  kcSid: text("kc_sid"),
  kcRefresh: text("kc_refresh"),
  kcCheckedAt: ts("kc_checked_at"),
  /** in a sandbox (ADR 0017), the Sila admin's own seat (a person id) when they opened someone else's */
  sandboxBy: text("sandbox_by"),
}, (t) => [index("sessions_user").on(t.userId), index("sessions_expires").on(t.expiresAt), index("sessions_kc_sid").on(t.kcSid)]);

/**
 * A person's API key (docs/adr/0027): it acts as that person in one seat, as they could in Sila, read-only or also to
 * act, never to sign. Made from the account page after signing in again; Sila keeps only its hash and shows it once.
 */
export const apiKeys = pgTable("api_keys", {
  id: text("id").primaryKey(),
  userId: uuid("user_id").notNull(),
  /** the seat it acts in: a person id, and that person's company */
  person: text("person").notNull(),
  org: text("org").notNull(),
  name: text("name").notNull(),
  /** "read" or "act" */
  access: text("access").notNull(),
  /** SHA-256 of the key */
  hash: text("hash").notNull(),
  /** its first characters, to tell keys apart */
  hint: text("hint").notNull(),
  createdAt: created(),
  expiresAt: ts("expires_at").notNull(),
  lastUsedAt: ts("last_used_at"),
  revokedAt: ts("revoked_at"),
}, (t) => [uniqueIndex("api_keys_hash").on(t.hash), index("api_keys_user").on(t.userId)]);

/**
 * A sign-in at Keycloak in progress (docs/adr/0015): what it is for (signing in, signing a statement, a step at
 * Keycloak such as setting up the code), its nonce, the PKCE verifier sealed, where to go after. Keyed by the state's
 * hash; one use; ten minutes.
 */
export const oidcFlows = pgTable("oidc_flows", {
  id: text("id").primaryKey(),
  purpose: text("purpose").notNull(),
  nonce: text("nonce").notNull(),
  verifier: text("verifier").notNull(),
  returnTo: text("return_to"),
  signature: text("signature"),
  userId: uuid("user_id"),
  createdAt: created(),
  expiresAt: ts("expires_at").notNull(),
}, (t) => [index("oidc_flows_expires").on(t.expiresAt)]);

/**
 * A signature on a consequential act: what the signer saw (title and fields, hashed), who, how (a passkey, the
 * authenticator code, the password, or a typed name on a request link) with the evidence that method leaves, and the
 * command it went with. Pending until signed; used once.
 */
export const signatures = pgTable("signatures", {
  id: text("id").primaryKey(),
  userId: uuid("user_id"),
  sessionId: text("session_id"),
  /** the request link it was signed on */
  request: text("request"),
  person: text("person"),
  org: text("org").notNull(),
  title: text("title").notNull(),
  fields: jsonb("fields").notNull(),
  /** SHA-256 of the canonical statement signed */
  digest: text("digest").notNull(),
  nonce: text("nonce").notNull(),
  /** pending → signed → used */
  state: text("state").notNull(),
  method: text("method"),
  evidence: jsonb("evidence"),
  ip: text("ip"),
  userAgent: text("user_agent"),
  /** the command it went with: `<user or link>:<key>` */
  command: text("command"),
  /** the act it is for: the command's name, and the SHA-256 of that command, its arguments and the company signing */
  act: text("act"),
  actDigest: text("act_digest"),
  createdAt: created(),
  signedAt: ts("signed_at"),
  usedAt: ts("used_at"),
}, (t) => [index("signatures_user").on(t.userId, t.createdAt), index("signatures_command").on(t.command)]);

/** E-mail confirmations, password resets, invitations and sign-up from a request link: one-time, hashed, expiring. */
export const authTokens = pgTable("auth_tokens", {
  id: text("id").primaryKey(),
  purpose: text("purpose").notNull(),
  userId: uuid("user_id"),
  email: text("email"),
  person: text("person"),
  data: jsonb("data").$type<Record<string, unknown>>(),
  expiresAt: ts("expires_at").notNull(),
  usedAt: ts("used_at"),
  createdAt: created(),
}, (t) => [index("auth_tokens_user").on(t.userId, t.purpose)]);

export const rateLimits = pgTable("rate_limits", {
  key: text("key").notNull(),
  window: ts("window").notNull(),
  count: integer("count").notNull().default(0),
}, (t) => [primaryKey({ columns: [t.key, t.window] })]);

// ------------------------------------------------------------------ the command log and the outbox

export const commands = pgTable("commands", {
  /** `<user or link>:<idempotency key>` */
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  userId: uuid("user_id"),
  person: text("person"),
  org: text("org"),
  /** the request link it came through, if any */
  request: text("request"),
  args: jsonb("args").notNull(),
  result: jsonb("result"),
  status: text("status").notNull(),
  changed: jsonb("changed"),
  ms: integer("ms"),
  at: created(),
  /** the transaction it was written in: whether a read was taken before it (http/kept.ts) */
  xact: xid8("xact").default(sql`pg_current_xact_id()`),
  /** when what it carried and answered was erased: past the days kept, or when its account was deleted (QA AR-11) */
  erasedAt: ts("erased_at"),
}, (t) => [index("commands_at").on(t.at), index("commands_org").on(t.org, t.at), index("commands_kept").on(t.at).where(sql`${t.erasedAt} is null`)]);

/** Sila's own settings that change at run time, not in its configuration: the mailbox it sends from, connected by its admin. */
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<Record<string, unknown>>().notNull(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

export const outbox = pgTable("outbox", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  kind: text("kind").notNull(),
  ref: text("ref"),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
  status: text("status").notNull().default("pending"),
  attempts: integer("attempts").notNull().default(0),
  nextAt: ts("next_at").notNull().defaultNow(),
  lastError: text("last_error"),
  sentAt: ts("sent_at"),
  createdAt: created(),
}, (t) => [index("outbox_pending").on(t.status, t.nextAt)]);

// ------------------------------------------------------------------ uploads

export const blobs = pgTable("blobs", {
  sha256: text("sha256").primaryKey(),
  size: bigint("size", { mode: "number" }).notNull(),
  mime: text("mime").notNull(),
  /** "pg-aes": the chunks encrypted under the file's own key; "pg": kept before files were encrypted (core/blobs.ts) */
  storage: text("storage").notNull().default("pg"),
  /** the file's own key, wrapped under Sila's files key */
  key: text("key"),
  createdBy: text("created_by"),
  createdAt: created(),
  /** when a command first named the file: one never named is swept two days on (core/blobs.ts sweepBlobs; QA AR-11) */
  namedAt: ts("named_at"),
});
/** Everyone who uploaded a file, the first (`blobs.created_by`) and any who uploaded the same bytes after: each may name it. */
export const blobUploads = pgTable("blob_uploads", {
  sha256: text("sha256").notNull(),
  by: text("by").notNull(),
  at: created(),
}, (t) => [primaryKey({ columns: [t.sha256, t.by] })]);
export const blobChunks = pgTable("blob_chunks", {
  sha256: text("sha256").notNull(),
  seq: integer("seq").notNull(),
  bytes: bytea("bytes").notNull(),
}, (t) => [primaryKey({ columns: [t.sha256, t.seq] })]);

// ------------------------------------------------------------------ reference data

export const tariffVersions = pgTable("ref_tariff_versions", {
  id: serial("id").primaryKey(),
  checksum: text("checksum").notNull(),
  source: jsonb("source").$type<Record<string, string>>().notNull(),
  /** agencies, units, headings, subheadings, groups and decrees, as the tariff file has them */
  meta: jsonb("meta").$type<Record<string, unknown>>().notNull(),
  lines: integer("lines").notNull(),
  active: boolean("active").notNull().default(false),
  importedAt: created(),
}, (t) => [uniqueIndex("ref_tariff_versions_checksum").on(t.checksum)]);

export const tariffLines = pgTable("ref_tariff_lines", {
  version: integer("version").notNull(),
  code: text("code").notNull(),
  en: text("en").notNull(),
  // (the line's name in the tariff's own language, the Russian of ТН ВЭД ЕАЭС: the column kept its first name, and the
  // importer writes it, reference/tariff.ts)
  ar: text("ar").notNull(),
  rate: doublePrecision("rate"),
  unit: integer("unit").notNull(),
  agencies: integer("agencies").array().notNull(),
  prohibited: integer("prohibited").array().notNull(),
  note: text("note").notNull(),
  decree: integer("decree").notNull(),
}, (t) => [primaryKey({ columns: [t.version, t.code] }), index("ref_tariff_lines_agencies").using("gin", t.agencies)]);

// ---------------------------------------------------------------- evidence ledger (research/23 §8, docs/adr/0009)

/** The latest event of each history: a command locks the heads it extends, so each history stays one line. */
export const ledgerHeads = pgTable("ledger_heads", {
  chain: text("chain").primaryKey(),
  n: integer("n").notNull(),
  hash: text("hash").notNull(),
});

/** Every change, as an event in its file's (or company's) history; append-only, filled into a batch once. */
export const ledgerEvents = pgTable("ledger_events", {
  seq: bigserial("seq", { mode: "number" }).primaryKey(),
  hash: text("hash").notNull(),
  chain: text("chain").notNull(),
  n: integer("n").notNull(),
  prev: text("prev").notNull(),
  at: ts("at").notNull(),
  cmd: text("cmd").notNull(),
  body: jsonb("body").notNull(),
  /** the fingerprints of the documents it records, to find an event from a file */
  fps: text("fps").array().notNull().default(sql`'{}'::text[]`),
  batch: integer("batch"),
  leaf: integer("leaf"),
}, (t) => [
  uniqueIndex("ledger_events_hash").on(t.hash), uniqueIndex("ledger_events_chain_n").on(t.chain, t.n),
  index("ledger_events_fps").using("gin", t.fps), index("ledger_events_batch").on(t.batch, t.leaf),
  index("ledger_events_unbatched").on(t.seq).where(sql`${t.batch} is null`),
]);

/** A Merkle tree over a run of events; its root is what leaves the country, anchored on a public chain. */
export const ledgerBatches = pgTable("ledger_batches", {
  n: integer("n").primaryKey(),
  root: text("root").notNull(),
  prev: text("prev").notNull(),
  size: integer("size").notNull(),
  firstSeq: bigint("first_seq", { mode: "number" }).notNull(),
  lastSeq: bigint("last_seq", { mode: "number" }).notNull(),
  builtAt: ts("built_at").notNull().defaultNow(),
  /** built → sent → anchored (or failed, retried) */
  state: text("state").notNull().default("built"),
  anchor: jsonb("anchor"),
  anchoredAt: ts("anchored_at"),
}, (t) => [index("ledger_batches_state").on(t.state)]);

// ---------------------------------------------------------------- DCSA eBL interoperability

/** A carrier or eBL platform Sila exchanges eBLs with: its keys (from onboarding), where to reach it, and how. */
export const dcsaPartners = pgTable("dcsa_partners", {
  id: text("id").primaryKey(),
  kind: text("kind").notNull(), // platform | carrier
  name: text("name").notNull(),
  /** a platform's DCSA code (CARX, WAVE…) */
  platform: text("platform"),
  /** the Sila company a carrier is */
  org: text("org"),
  /** its API base, up to and without /v3 */
  baseUrl: text("base_url"),
  /** its signing keys: [{ kid, jwk, from?, until? }] */
  keys: jsonb("keys").notNull().default(sql`'[]'::jsonb`),
  /** the key it calls Sila with, hashed */
  inboundKeyHash: text("inbound_key_hash"),
  /** the credential Sila calls it with, sealed with the app secret */
  outboundSealed: text("outbound_sealed"),
  createdAt: created(),
}, (t) => [uniqueIndex("dcsa_partners_inbound").on(t.inboundKeyHash), index("dcsa_partners_platform").on(t.platform)]);

/** An eBL envelope moving between platforms (PINT), either way, with what it carried and how it ended. */
export const dcsaEnvelopes = pgTable("dcsa_envelopes", {
  reference: text("reference").primaryKey(),
  direction: text("direction").notNull(), // in | out
  partner: text("partner").notNull(),
  tdChecksum: text("td_checksum").notNull(),
  lastEntryChecksum: text("last_entry_checksum").notNull(),
  envelope: jsonb("envelope").notNull(),
  missing: text("missing").array().notNull().default(sql`'{}'::text[]`),
  /** started → accepted (RECE), or rejected with its code; sent → accepted | rejected for the ones going out */
  state: text("state").notNull(),
  response: jsonb("response"),
  /** the eBL in Sila it became, or came from */
  doc: text("doc"),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => [index("dcsa_envelopes_td").on(t.tdChecksum), index("dcsa_envelopes_last").on(t.lastEntryChecksum)]);

/** A carrier's request or Sila's (DCSA Issuance and Surrender APIs), either way: what was asked, and the answer. */
export const dcsaRequests = pgTable("dcsa_requests", {
  id: text("id").primaryKey(),
  /** issuance | surrender */
  kind: text("kind").notNull(),
  /** in: a carrier asked Sila; out: Sila asked a carrier */
  direction: text("direction").notNull(),
  partner: text("partner").notNull(),
  /** the transport document reference (issuance) or the surrender request reference */
  reference: text("reference").notNull(),
  tdChecksum: text("td_checksum"),
  body: jsonb("body").notNull(),
  /** received → issued | refused (issuance in); sent → accepted | rejected (surrender out) */
  state: text("state").notNull(),
  answer: jsonb("answer"),
  /** the eBL in Sila it is about */
  doc: text("doc"),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => [uniqueIndex("dcsa_requests_ref").on(t.partner, t.kind, t.direction, t.reference), index("dcsa_requests_doc").on(t.doc)]);

/**
 * A reader's reading of an uploaded file as a document type (research/21): the fields with their confidence, which
 * reader read it, and, once the sender stated and signed the document, how the reading compared.
 */
export const readings = pgTable("readings", {
  id: uuid("id").primaryKey(),
  sha256: text("sha256").notNull(),
  type: text("type").notNull(),
  /** the reader that read it: provider, model and the version of its fields and instructions */
  reader: text("reader").notNull(),
  reading: jsonb("reading"),
  /** why it couldn't be read (a format the reader doesn't take), instead of a reading */
  error: text("error"),
  ms: integer("ms"),
  tokens: jsonb("tokens"),
  /** the document the sender stated from this file, and the comparison: field by field, agreed of all */
  doc: text("doc"),
  outcome: jsonb("outcome"),
  agreed: integer("agreed"),
  total: integer("total"),
  comparedAt: ts("compared_at"),
  createdAt: created(),
}, (t) => [uniqueIndex("readings_file").on(t.sha256, t.type, t.reader), index("readings_type").on(t.type, t.comparedAt)]);

/** How each document type is read: in the background and measured (shadow), or onto the sender's form (prefill). */
export const readerTypes = pgTable("reader_types", {
  type: text("type").primaryKey(),
  mode: text("mode").notNull(),
  changedBy: text("changed_by").notNull(),
  changedAt: ts("changed_at").notNull().defaultNow(),
});

/**
 * The sanctions lists Sila screens against (UN, EU, US SDN), as last fetched: when it was published, the hash of the
 * file, how many it lists, and when it was last checked for a new version (or why the check failed).
 */
export const sanctionLists = pgTable("sanction_lists", {
  id: text("id").primaryKey(),
  url: text("url").notNull(),
  published: text("published").notNull().default(""),
  sha256: text("sha256").notNull().default(""),
  entries: integer("entries").notNull().default(0),
  /** when this version was fetched (null: never fetched yet) and when Sila last checked for a newer one */
  fetchedAt: ts("fetched_at"),
  checkedAt: ts("checked_at"),
  error: text("error"),
  errorAt: ts("error_at"),
});

/**
 * A government source the regulation watcher reads (ADR 0016): the text it read last time, to compare the next read
 * with, and how its last check went. A source that fails keeps its last good text, with the error noted.
 */
export const regSources = pgTable("reg_sources", {
  id: text("id").primaryKey(),
  url: text("url").notNull(),
  sha256: text("sha256").notNull().default(""),
  text: text("text").notNull().default(""),
  checkedAt: ts("checked_at"),
  changedAt: ts("changed_at"),
  error: text("error"),
  errorAt: ts("error_at"),
});

/**
 * Due diligence on each party (docs/adr/0021): what the last run was made on (the names, the e-mail, the LEI), when,
 * and how it went. A party is due again when what it ran on changes, every DILIGENCE_EVERY_DAYS, or, when a source
 * couldn't be read, a few hours later. What the checks found is on the party itself (orgs.data.dd).
 */
export const diligenceRuns = pgTable("diligence_runs", {
  org: text("org").primaryKey(),
  input: text("input").notNull(),
  at: ts("at").notNull().defaultNow(),
  failed: text("failed"),
});

/**
 * Deliveries and eBL titles on the public chain (docs/adr/0022). Each company's inbox and key there; each act sent (a
 * company's signed act of sending, or one move of an eBL's title), with what it signed, the transaction and its state;
 * each token it made, by document; and how far each file has been looked at.
 */
export const chainCompanies = pgTable("chain_companies", {
  org: text("org").primaryKey(),
  inbox: text("inbox").notNull(),
  signer: text("signer").notNull(),
  /** "new" until the company is registered and its key approved on chain */
  state: text("state").notNull().default("new"),
  tx: text("tx"),
  at: ts("at").notNull().defaultNow(),
});

/** Each person's own key, approved to sign for their company while they are on its team, disabled when they leave. */
export const chainKeys = pgTable("chain_keys", {
  signer: text("signer").primaryKey(),
  org: text("org").notNull(),
  person: text("person").notNull(),
  /** "new" until approved on chain, "approved", then "disabled" once the person left the company's team */
  state: text("state").notNull().default("new"),
  tx: text("tx"),
  at: ts("at").notNull().defaultNow(),
}, (t) => [index("chain_keys_state").on(t.state), index("chain_keys_person").on(t.person)]);

export const chainActs = pgTable("chain_acts", {
  id: text("id").primaryKey(),
  /** "delivery" (SilaDocuments) or "title" (SilaTitles) */
  kind: text("kind").notNull(),
  shipment: text("shipment").notNull(),
  /** Sila's act: a release, a document sent (`sent:<doc>`), an eBL step (`<doc>:<step>`) */
  ref: text("ref").notNull(),
  fromOrg: text("from_org").notNull(),
  byPerson: text("by_person"),
  /** what goes on chain: the deliveries, or the title move */
  payload: jsonb("payload").notNull(),
  seq: bigserial("seq", { mode: "number" }).notNull(),
  /** pending, sent, done or failed (with the contract's reason) */
  state: text("state").notNull().default("pending"),
  signer: text("signer"),
  signature: text("signature"),
  tx: text("tx"),
  block: bigint("block", { mode: "number" }),
  error: text("error"),
  createdAt: created(),
  doneAt: ts("done_at"),
}, (t) => [index("chain_acts_state").on(t.state, t.kind, t.seq), index("chain_acts_shipment").on(t.shipment), uniqueIndex("chain_acts_ref").on(t.kind, t.ref)]);

export const chainTokens = pgTable("chain_tokens", {
  token: text("token").primaryKey(),
  act: text("act").notNull(),
  doc: text("doc").notNull(),
  fromOrg: text("from_org").notNull(),
  toOrg: text("to_org").notNull(),
  digest: text("digest").notNull(),
}, (t) => [index("chain_tokens_doc").on(t.doc), index("chain_tokens_digest").on(t.digest), index("chain_tokens_act").on(t.act)]);

export const chainFiles = pgTable("chain_files", {
  shipment: text("shipment").primaryKey(),
  seen: bigint("seen", { mode: "number" }).notNull(),
});

/** Who a list names: every name it lists them under, their countries and the programmes they are listed under. */
export const sanctionEntries = pgTable("sanction_entries", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  list: text("list").notNull(),
  ref: text("ref").notNull(),
  kind: text("kind").notNull(),
  names: text("names").array().notNull(),
  countries: text("countries").array().notNull(),
  programs: text("programs").array().notNull(),
  listedOn: text("listed_on"),
  /** what the list says of them beside the names: a person's birth date and place, a company's ИНН and ОГРН, the act */
  details: text("details"),
}, (t) => [index("sanction_entries_list").on(t.list)]);

/** The language a party chose for the e-mails to its address (the line at the top of an e-mail with its link): they start in it. */
export const mailLang = pgTable("mail_lang", {
  email: text("email").primaryKey(),
  lang: text("lang").notNull(),
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
});

/** Each company and signatory screened: the name screened, against which versions of the lists, and when. */
export const screened = pgTable("screened", {
  subject: text("subject").primaryKey(),
  org: text("org").notNull(),
  name: text("name").notNull(),
  lists: text("lists").notNull(),
  matches: integer("matches").notNull(),
  at: ts("at").notNull().defaultNow(),
}, (t) => [index("screened_org").on(t.org)]);

/** A possible match found by screening, raised once for Sila's reviewer to decide (it is never raised again). */
export const sanctionHits = pgTable("sanction_hits", {
  subject: text("subject").notNull(),
  list: text("list").notNull(),
  ref: text("ref").notNull(),
  org: text("org").notNull(),
  name: text("name").notNull(),
  listed: text("listed").notNull(),
  /** the words that matched, one to one, and how: the same word, or the same name in another spelling */
  words: jsonb("words").$type<{ ours: string; listed: string; how: "same" | "spelling" }[]>().notNull().default([]),
  at: ts("at").notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.subject, t.list, t.ref] }), index("sanction_hits_org").on(t.org)]);

/**
 * Valuation benchmarks from UN Comtrade (Russia's imports, CIF), by product and origin (`hs6-CC`): per kilo, and per
 * item or square metre where Russia counts them, over the years they come from. `fetchedAt`: when Comtrade last
 * answered (none until it has); a row without values that it answered: Comtrade had nothing usable. `error`: the last
 * try failed, `failures` times running since `failedSince`; the last price stays and the key is tried again.
 */
export const refBenchmarks = pgTable("ref_benchmarks", {
  key: text("key").primaryKey(),
  hs6: text("hs6").notNull(),
  origin: text("origin").notNull(),
  usdKg: doublePrecision("usd_kg"),
  usdUnit: doublePrecision("usd_unit"),
  unit: text("unit"),
  years: text("years"),
  fetchedAt: ts("fetched_at"),
  checkedAt: ts("checked_at").notNull().defaultNow(),
  error: text("error"),
  failures: integer("failures").notNull().default(0),
  failedSince: ts("failed_since"),
});

/**
 * The Bank of Russia's exchange rates, by day: roubles for one unit of each currency, as the bank
 * published them (its daily table, through Frankfurter). Duty estimates and the valuation checks convert with the
 * latest day's; the days before stay, for what a file was estimated at.
 */
export const refFxRates = pgTable("ref_fx_rates", {
  day: text("day").notNull(),
  currency: text("currency").notNull(),
  rub: doublePrecision("rub").notNull(),
  source: text("source").notNull(),
  fetchedAt: ts("fetched_at").notNull(),
}, (t) => [primaryKey({ columns: [t.day, t.currency] })]);

/**
 * FATF's two public lists, as HM Treasury's advisory notice republishes them in full after each plenary (read through
 * GOV.UK's content API: FATF's own site turns automated readers away), kept by the day FATF published them. The due
 * diligence weighs countries by the latest; a read finding the same lists again only notes when it read them.
 */
export const refCountryRisk = pgTable("ref_country_risk", {
  asOf: text("as_of").primaryKey(),
  callForAction: jsonb("call_for_action").$type<string[]>().notNull(),
  monitored: jsonb("monitored").$type<string[]>().notNull(),
  url: text("url").notNull(),
  published: text("published"),
  fetchedAt: ts("fetched_at").notNull(),
});

/**
 * What people send from the corner of their screens as they work (the owner's ask, 29 October): what is wrong, unclear
 * or missing, with the page it was sent from and who sent it (a person in their seat, or a company on its request
 * link). Sila's admin reads them under Suggestions and marks each handled.
 */
export const suggestions = pgTable("suggestions", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  text: text("text").notNull(),
  page: text("page").notNull(),
  lang: text("lang").notNull(),
  org: text("org").notNull(),
  person: text("person"),
  viaLink: boolean("via_link").notNull().default(false),
  file: text("file"),
  at: ts("at").notNull().defaultNow(),
  handledAt: ts("handled_at"),
  handledBy: text("handled_by"),
}, (t) => [index("suggestions_at").on(t.at)]);

/**
 * Sila's admin's switch on each job that reads an outside source (web/src/lib/sila/connections.ts): on or off, who set
 * it and when. A job with no row runs as the deployment's settings say (QA RF-06).
 */
export const connectionSwitches = pgTable("connection_switches", {
  id: text("id").primaryKey(),
  on: boolean("on").notNull(),
  by: text("by").notNull(),
  at: ts("at").notNull().defaultNow(),
});
