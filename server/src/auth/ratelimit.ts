import type { Pool } from "pg";

// Fixed-window counters in Postgres, so a limit holds across every instance of the server.

export type Limit = { key: string; max: number; windowSeconds: number };

/** Count one more attempt; true while still within the limit. */
export async function hit(pool: Pool, { key, max, windowSeconds }: Limit): Promise<boolean> {
  const window = new Date(Math.floor(Date.now() / (windowSeconds * 1000)) * windowSeconds * 1000).toISOString();
  const { rows } = await pool.query<{ count: number }>(
    "insert into rate_limits (key, \"window\", count) values ($1, $2, 1) on conflict (key, \"window\") do update set count = rate_limits.count + 1 returning count",
    [key, window],
  );
  return rows[0].count <= max;
}

export const LIMITS = {
  // signing in and the second factor are held off by Keycloak's brute-force protection (docs/adr/0015)
  // (a per-address limit is shared by everyone behind one address: a large company's office, a ministry, a hotel at a
  // launch event. It holds off a script, not a room of people; what stops abuse is the limit per mailbox, the e-mail
  // confirmed before anything else, and Sila checking every company by hand)
  register: (ip: string): Limit => ({ key: `register:${ip}`, max: 100, windowSeconds: 3600 }),
  mail: (email: string): Limit => ({ key: `mail:${email}`, max: 5, windowSeconds: 3600 }),
  /** account e-mails one person (`user:<id>`) or one address (`ip:<ip>`) has Sila send, whatever the addresses */
  mailBy: (who: string): Limit => ({ key: `mailby:${who}`, max: who.startsWith("user:") ? 5 : 100, windowSeconds: 3600 }),
  /** an account asked for from a request link: the e-mail to the company's contact, a few times an hour at most */
  claim: (request: string): Limit => ({ key: `claim:${request}`, max: 3, windowSeconds: 3600 }),
  /** asks to join customs sent from one head's link, an hour: a link passed too far stops taking them */
  join: (link: string): Limit => ({ key: `join:${link}`, max: 30, windowSeconds: 3600 }),
  /** a holder checking who a party code names on another platform, before sending an eBL there */
  receiver: (org: string): Limit => ({ key: `receiver:${org}`, max: 60, windowSeconds: 3600 }),
  /** passwords tried for the platform's own accounts (password-signin.ts), per address */
  password: (ip: string): Limit => ({ key: `password:${ip}`, max: 20, windowSeconds: 900 }),
  /** sign-ins started, per address (a flow is kept ten minutes for each) */
  oidc: (ip: string): Limit => ({ key: `oidc:${ip}`, max: 3000, windowSeconds: 600 }),
  /** links that don't exist, per address */
  link: (ip: string): Limit => ({ key: `link:${ip}`, max: 100, windowSeconds: 900 }),
  /** API keys that aren't good, per address */
  apiKey: (ip: string): Limit => ({ key: `apikey:${ip}`, max: 30, windowSeconds: 900 }),
  /** API keys made, per person */
  apiKeyMade: (user: string): Limit => ({ key: `apikeymade:${user}`, max: 10, windowSeconds: 86400 }),
  upload: (who: string): Limit => ({ key: `upload:${who}`, max: 120, windowSeconds: 3600 }),
  /** suggestions sent from the corner of the screen, per person (`user:`) or request link (`link:`) */
  suggestion: (who: string): Limit => ({ key: `suggest:${who}`, max: 30, windowSeconds: 3600 }),
  /** commands, per person (`user:`) or request link (`link:`): a link does one party's few acts on one file */
  commands: (who: string): Limit => ({ key: `cmd:${who}`, max: who.startsWith("link:") ? 120 : 600, windowSeconds: 60 }),
  /** what the commands carry, in bytes, per person or link: far above any day's real work */
  commandBytes: (who: string): Limit => ({ key: `cmdb:${who}`, max: 50 * 1024 * 1024, windowSeconds: 3600 }),
  /** state reads, per person or link (a screen reads it as it opens and when something it shows changes) */
  state: (who: string): Limit => ({ key: `state:${who}`, max: 600, windowSeconds: 300 }),
  /** the server's time those reads take, in milliseconds, per person or link: no more than the clock passes (AR-06). Reads
   * one after another never reach it, however slow the machine (on a small instance a large company's every file takes
   * seconds); only reads run side by side do, which is a script, not a person */
  stateWork: (who: string): Limit => ({ key: `statework:${who}`, max: 300_000, windowSeconds: 300 }),
  /** signings started, per person or link */
  signBegin: (who: string): Limit => ({ key: `signbegin:${who}`, max: 60, windowSeconds: 900 }),
  /** changes to one file's dates */
  fileDates: (file: string): Limit => ({ key: `dates:${file}`, max: 60, windowSeconds: 3600 }),
  /** files downloaded, per person or link */
  download: (who: string): Limit => ({ key: `download:${who}`, max: 1200, windowSeconds: 3600 }),
  /** a history read link by link, per person or link */
  history: (who: string): Limit => ({ key: `history:${who}`, max: 120, windowSeconds: 300 }),
  /** files read onto a form, per uploader */
  read: (who: string): Limit => ({ key: `read:${who}`, max: 60, windowSeconds: 3600 }),
  /** attempts to sign with a typed name, per request link */
  sign: (who: string): Limit => ({ key: `sign:${who}`, max: 20, windowSeconds: 900 }),
  /** the codes Sila e-mails a bank to sign with, for each link */
  signCode: (request: string): Limit => ({ key: `signcode:${request}`, max: 10, windowSeconds: 3600 }),
  /** other eBL platforms calling Sila (DCSA PINT), per address */
  dcsa: (ip: string): Limit => ({ key: `dcsa:${ip}`, max: 600, windowSeconds: 300 }),
  /** the verifier's look-ups, per person signed in (`user:`; a customs officer checking documents) or per address */
  proof: (who: string): Limit => ({ key: `proof:${who}`, max: who.startsWith("user:") ? 120 : 300, windowSeconds: 300 }),
  /** look-ups in the ТН ВЭД (public data), per person signed in or per address */
  tariff: (who: string): Limit => ({ key: `tariff:${who}`, max: who.startsWith("user:") ? 300 : 1200, windowSeconds: 300 }),
};

/** Whom a look-up counts against: the person signed in, or else the address it comes from. */
export const lookerOf = (session: { userId: string } | null, ip: string) => (session ? `user:${session.userId}` : `ip:${ip}`);

/** Count `n` more (bytes, say) at once; true while still within the limit. */
export async function hitBy(pool: Pool, { key, max, windowSeconds }: Limit, n: number): Promise<boolean> {
  const window = new Date(Math.floor(Date.now() / (windowSeconds * 1000)) * windowSeconds * 1000).toISOString();
  const { rows } = await pool.query<{ count: number }>(
    "insert into rate_limits (key, \"window\", count) values ($1, $2, $3) on conflict (key, \"window\") do update set count = rate_limits.count + $3 returning count",
    [key, window, n],
  );
  return rows[0].count <= max;
}

/** Where a limit stands, without counting an attempt: true while more are allowed. */
export async function within(pool: Pool, { key, max, windowSeconds }: Limit): Promise<boolean> {
  const window = new Date(Math.floor(Date.now() / (windowSeconds * 1000)) * windowSeconds * 1000).toISOString();
  const { rows } = await pool.query<{ count: number }>("select count from rate_limits where key = $1 and \"window\" = $2", [key, window]);
  return (rows[0]?.count ?? 0) < max;
}

export async function sweepRateLimits(pool: Pool) {
  await pool.query("delete from rate_limits where \"window\" < now() - interval '1 day'");
}
