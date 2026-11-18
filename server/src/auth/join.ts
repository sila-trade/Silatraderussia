import { createHmac, timingSafeEqual } from "node:crypto";
import type { Pool } from "pg";
import { joinLinkOpen } from "@core/policy";
import type { JoinLink, Org } from "@core/types";

// The link someone at customs passes to colleagues to ask to join (actions.ts openJoinLink). It carries the link's id and a
// code the server makes from it with its secret: nothing to store, a head can copy it again whenever it likes, and a
// code nobody was given can't be guessed. The link's own record says whether it still opens.

const codeOf = (secret: string, link: string) => createHmac("sha256", secret).update(`join:${link}`).digest("base64url").slice(0, 32);

/** The token in the link's address: `<link id>.<code>`. */
export const joinToken = (secret: string, link: string) => `${link}.${codeOf(secret, link)}`;

/** The link a token names, if its code is good. */
export function linkOfToken(secret: string, token: string): string | null {
  const m = /^(JL-[A-Za-z0-9_-]{1,40})\.([A-Za-z0-9_-]{32})$/.exec(token);
  if (!m) return null;
  const want = Buffer.from(codeOf(secret, m[1])), got = Buffer.from(m[2]);
  return want.length === got.length && timingSafeEqual(want, got) ? m[1] : null;
}

/** Customs and the link, when it still opens. */
export async function openJoinLinkOf(pool: Pool, link: string): Promise<{ org: Org; link: JoinLink } | null> {
  const r = await pool.query<{ data: Org }>("select data from orgs where kind = 'customs' and data->'joins'->'links' @> $1::jsonb", [JSON.stringify([{ id: link }])]);
  const org = r.rows[0]?.data, l = org?.joins?.links.find((x) => x.id === link);
  return org && l && joinLinkOpen(l) ? { org, link: l } : null;
}
