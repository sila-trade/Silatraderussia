import type { Pool } from "pg";
import type { Config } from "../config";
import { queueMail } from "../mail/outbox";
import { createAuthToken, useAuthToken } from "./tokens";

// A person's new sign-in address, once they have signed in again (routes/oidc.ts, purpose "reauth"): the address they
// gave waited in a ten-minute token, theirs alone; now its confirmation link goes to it. An address another account
// holds gets nothing, and the person is told the same either way.

export async function emailChangeAfterReauth(pool: Pool, config: Config, userId: string, pending: string): Promise<"sent" | "expired"> {
  const t = await useAuthToken(pool, "email-pending", pending);
  if (!t?.email || t.user_id !== userId) return "expired";
  const taken = (await pool.query("select 1 from users where lower(email) = lower($1)", [t.email])).rowCount;
  if (!taken) {
    const u = (await pool.query<{ name: string; lang: string }>("select name, lang from users where id = $1", [userId])).rows[0];
    const token = await createAuthToken(pool, "email", { userId, email: t.email });
    await queueMail(pool, t.email, "emailChange", { url: `${config.PUBLIC_URL}/verify-email/?change=${encodeURIComponent(token)}`, name: u.name }, u.lang as "en" | "ar");
  }
  return "sent";
}
