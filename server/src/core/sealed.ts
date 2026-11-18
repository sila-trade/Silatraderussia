import { open, seal } from "../auth/crypto";
import type { Q } from "../db/q";

// A request link's token, kept sealed where it is stored (SECURITY_BACKLOG.md O2): on its request, and on the e-mail
// that carries it. The rules, the screens and the ledger's digests read the row as it is, the token in it; only the
// stored JSON holds it sealed under the app's secret, so a copy of the database opens no file through its links. The
// token's hash stays a column for looking a link up (rows.ts).

const IN = new Set(["requests", "mails"]);
let secret: string | null = null;
export const useRowSecret = (s: string) => { secret = s; };

type Row = Record<string, unknown>;

/** The row as it is stored: its token sealed. */
export function sealRow<T>(table: string, row: T): T {
  const r = row as Row | undefined;
  if (!secret || !IN.has(table) || !r || typeof r.token !== "string") return row;
  const { token, ...rest } = r;
  return { ...rest, tokenSealed: seal(secret, "link-token", token as string) } as T;
}

/** The row as the rules read it: its token opened. */
export function openRow<T>(table: string, data: T): T {
  const r = data as Row | undefined;
  if (!secret || !IN.has(table) || !r || typeof r.tokenSealed !== "string") return data;
  const { tokenSealed, ...rest } = r;
  return { ...rest, token: open(secret, "link-token", tokenSealed as string) } as T;
}

/**
 * Tokens stored before they were sealed, sealed now, up to `n` rows a table: the row's content is the same to the
 * rules and the ledger, so its version and history don't move. Returns how many; run until it returns 0.
 */
export async function sealOldTokens(pool: Q, n = 200) {
  if (!secret) return 0;
  let done = 0;
  for (const table of IN) {
    // only a token that is text is sealed (sealRow leaves any other as it is), so only those are picked: a row left
    // unchanged would come back on every round and the caller's loop would never end
    const rows = (await pool.query<{ id: string; data: Row }>(`select id, data from ${table} where jsonb_typeof(data->'token') = 'string' limit $1`, [n])).rows;
    for (const r of rows) done += (await pool.query(`update ${table} set data = $2 where id = $1 and jsonb_typeof(data->'token') = 'string'`, [r.id, sealRow(table, r.data)])).rowCount ?? 0;
  }
  return done;
}
