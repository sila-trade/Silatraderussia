import { pbkdf2, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { Pool } from "pg";
import { accountsWorld } from "@core/demo-accounts";
import type { State } from "@core/types";
import type { Config } from "../config";
import { loadState, scenarioState } from "../core/fixtures";
import { emptyState } from "../core/rows";
import { showcaseSeats, withShowcase } from "../core/showcase";

// The platform's own accounts, while Keycloak isn't set up (PASSWORD_SIGNIN=on, the owner, 1 December): each signs in with
// its password and works every seat of the parties it holds, as the site's accounts do in a browser (web/src/lib/auth.ts,
// the same password hashes). On a first start the database takes their companies (core demo-accounts.ts accountsWorld),
// each account with parties of its own.

export const passwordSignInOn = (c: Config) => c.PASSWORD_SIGNIN === "on";

/** Each account: its password's PBKDF2 (SHA-256, 600 000 rounds, salt "sila:<name>"), as the site checks it, and its name. */
// (the showcase first: the first account keeps the demo companies' ids, which the showcase's files name; core/showcase.ts)
export const ACCOUNTS: Record<string, { hash: string; name: string }> = {
  demo: { hash: "eaeb83ddf895f1bb31b7d68b5f1f3da582d6efd0b752887cde4d3afb389d8b2a", name: "Demo" },
  user: { hash: "c0b1e5e08f639a1849f519eec32d3b018342030f90c9225df01688bcf5afc750", name: "User" },
  broker: { hash: "97a1cb521996abb38b3f0254ae26a22e8f8c069b489287266c6b951c7ef08f40", name: "Broker" },
  // (the owner, 6 December: an account with nothing in it, every file opened and filled by hand)
  start: { hash: "317a8785f77a0cbe630bb3ba83c3de938ef4ba4546b9ed88c4f494134e228885", name: "Start" },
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
 * holding its seats. An account added later (after the first) gets its own companies on the next start; a database that
 * has every account is left as it is.
 */
export async function ensureAccounts(pool: Pool, config: Config) {
  const names = Object.keys(ACCOUNTS);
  const have = new Set((await pool.query<{ username: string }>("select username from users where username = any($1)", [names])).rows.map((r) => r.username));
  const adding = names.filter((n) => !have.has(n));
  if (!adding.length) return;
  const full = scenarioState("demo");
  const { state, seats } = accountsWorld(full, names);
  if (!have.size) {
    // the showcase account: the demo's files and every case's, with a seat at each company of its world
    if (seats.demo) { withShowcase(state, full); seats.demo = showcaseSeats(state, seats.demo); }
    await loadState(pool, state);
  } else {
    if (adding.includes(names[0])) throw new Error(`the first account (${names[0]}) holds the demo companies: it is added on a new database only`);
    await loadState(pool, accountPart(state, adding));
  }
  for (const acct of adding) {
    const { rows } = await pool.query<{ id: string }>(
      "insert into users (email, name, username, lang, email_verified_at) values ($1, $2, $3, 'ru', now()) returning id",
      [addressOf(config, acct), ACCOUNTS[acct].name, acct]);
    await pool.query("update people set user_id = $1 where id = any($2)", [rows[0].id, seats[acct]]);
  }
  console.log(`accounts ready: ${adding.join(", ")} added, ${Object.keys(state.orgs).length} companies`);
}

/** What only the accounts named hold in accountsWorld's state: their companies, their people (at the shared bodies too),
 * papers and appointments; the bodies they share with the rest are in the database already. */
export function accountPart(st: State, accts: string[]): State {
  const orgs = Object.fromEntries(Object.entries(st.orgs).filter(([, o]) => accts.includes(o.world ?? "")));
  const papers = st.papers.filter((x) => orgs[x.org]);
  return { ...emptyState(st.seededAt), orgs, people: Object.fromEntries(Object.entries(st.people).filter(([, p]) => accts.includes(p.world ?? ""))),
    papers, docs: Object.fromEntries(papers.map((x) => [x.doc, st.docs[x.doc]]).filter(([, d]) => d)), mandates: st.mandates.filter((m) => orgs[m.importer]) };
}
