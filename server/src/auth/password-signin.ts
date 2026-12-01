import { pbkdf2, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { Pool } from "pg";
import { accountsWorld } from "@core/demo-accounts";
import type { Config } from "../config";
import { loadState, scenarioState } from "../core/fixtures";

// The platform's own accounts, while Keycloak isn't set up (PASSWORD_SIGNIN=on, the owner, 1 December): each signs in with
// its password and works every seat of the parties it holds, as the site's accounts do in a browser (web/src/lib/auth.ts,
// the same password hashes). On a first start the database takes their companies (core demo-accounts.ts accountsWorld),
// each account with parties of its own.

export const passwordSignInOn = (c: Config) => c.PASSWORD_SIGNIN === "on";

/** Each account: its password's PBKDF2 (SHA-256, 600 000 rounds, salt "sila:<name>"), as the site checks it, and its name. */
export const ACCOUNTS: Record<string, { hash: string; name: string }> = {
  user: { hash: "c0b1e5e08f639a1849f519eec32d3b018342030f90c9225df01688bcf5afc750", name: "User" },
  broker: { hash: "97a1cb521996abb38b3f0254ae26a22e8f8c069b489287266c6b951c7ef08f40", name: "Broker" },
};

const derive = promisify(pbkdf2);

/** The account a name and password open, or null (names ignore case: phones capitalise the first letter). */
export async function accountFor(name: string, password: string): Promise<string | null> {
  const acct = name.trim().toLowerCase(), a = ACCOUNTS[acct];
  const got = await derive(password, `sila:${acct}`, 600_000, 32, "sha256");
  // (an unknown name takes the same time as a known one)
  return a && timingSafeEqual(got, Buffer.from(a.hash, "hex")) ? acct : null;
}

/** An account's address on this platform: its name at the platform's own host. */
const addressOf = (config: Config, acct: string) => `${acct}@${new URL(config.PUBLIC_URL).hostname}`;

/**
 * On a first start (no accounts yet): the accounts' companies and the people each sits as, then the accounts, each
 * holding its seats. Done once: a database that has them already is left as it is.
 */
export async function ensureAccounts(pool: Pool, config: Config) {
  const names = Object.keys(ACCOUNTS);
  const have = (await pool.query<{ n: number }>("select count(*)::int as n from users where username = any($1)", [names])).rows[0].n;
  if (have) return;
  const { state, seats } = accountsWorld(scenarioState("demo"), names);
  await loadState(pool, state);
  for (const acct of names) {
    const { rows } = await pool.query<{ id: string }>(
      "insert into users (email, name, username, lang, email_verified_at) values ($1, $2, $3, 'ru', now()) returning id",
      [addressOf(config, acct), ACCOUNTS[acct].name, acct]);
    await pool.query("update people set user_id = $1 where id = any($2)", [rows[0].id, seats[acct]]);
  }
  console.log(`accounts ready: ${names.join(", ")}, ${Object.keys(state.orgs).length} companies`);
}
