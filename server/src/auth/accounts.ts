import type { Config } from "../config";
import { HOME } from "@core/home";
import { HttpError } from "../core/http-error";
import type { Q } from "../db/q";
import { argon2Credential, confirmKcEmail, createKcUser, deleteKcUser, findKcUser, KcError, setKcEmail, setKcPassword, signOutKcUser, totpCredential } from "./kc-admin";

// A person's account: Sila's user (who they are at which companies, through their seats) and their sign-in at
// Keycloak (docs/adr/0015). Every way an account is made goes through here, so the two stay one.

export const keycloakOn = (c: Config) => !!(c.KEYCLOAK_URL && c.KEYCLOAK_CLIENT_SECRET && c.KEYCLOAK_ADMIN_CLIENT_SECRET);

const needKeycloak = (c: Config) => { if (!keycloakOn(c)) throw new HttpError(503, "sign_in_unavailable", "Keycloak is not configured"); };

/** Keycloak's refusals, as Sila's API words them. */
function asHttp(e: unknown): never {
  if (e instanceof KcError) {
    if (e.code === "weak_password") throw new HttpError(422, "weak_password", e.message);
    if (e.code === "email_taken") throw new HttpError(409, "email_taken");
    throw new HttpError(502, "sign_in_unavailable", e.message);
  }
  throw e;
}

export type NewAccount = {
  email: string; name: string; username?: string; lang?: string;
  /** the password as typed (Keycloak checks it against its policy), or one Sila holds as an argon2 hash */
  password?: string; passwordHash?: string;
  /** an authenticator secret Sila already holds (base32), carried over as the person's own */
  otpSecret?: string;
  emailVerified: boolean;
};

/**
 * A sign-in at Keycloak for the address. The same address (or username) already at Keycloak with no Sila user (a
 * person whose Sila side was removed) is a sign-in nobody holds: it goes, with whatever second factor it had, and a new
 * one is made. `self`: the Sila user it is for, when there is one already.
 */
async function newSignIn(q: Q, c: Config, a: NewAccount, self?: string): Promise<string> {
  needKeycloak(c);
  const email = a.email.trim().toLowerCase();
  const username = a.username?.toLowerCase();
  if ((await q.query("select 1 from users where lower(email) = $1 and id is distinct from $2", [email, self ?? null])).rowCount) throw new HttpError(409, "email_taken");
  if (username && (await q.query("select 1 from users where username = $1 and id is distinct from $2", [username, self ?? null])).rowCount) throw new HttpError(409, "username_taken");
  const held = [...(a.passwordHash ? [argon2Credential(a.passwordHash)] : []), ...(a.otpSecret ? [totpCredential(a.otpSecret)] : [])];
  const make = () => createKcUser(c, { email, username, name: a.name, lang: a.lang, emailVerified: a.emailVerified, password: a.passwordHash ? undefined : a.password, credentials: held.length ? [...(a.passwordHash ? [] : a.password ? [{ type: "password", value: a.password, temporary: false }] : []), ...held] : undefined });
  try {
    return await make();
  } catch (e) {
    if (!(e instanceof KcError && e.code === "email_taken")) asHttp(e);
    const found = [await findKcUser(c, { email }).catch(() => undefined), await findKcUser(c, { username: username ?? email }).catch(() => undefined)];
    const left = [...new Map(found.filter((u): u is NonNullable<typeof u> => !!u).map((u) => [u.id, u])).values()];
    if (!left.length) asHttp(e);
    for (const u of left) {
      if ((await q.query("select 1 from users where kc_id = $1 and id is distinct from $2", [u.id, self ?? null])).rowCount) throw new HttpError(409, "email_taken");
      await deleteKcUser(c, u.id).catch(asHttp);
    }
    return make().catch(asHttp);
  }
}

/** Make a sign-in at Keycloak and the Sila user it belongs to. */
export async function createAccount(q: Q, c: Config, a: NewAccount): Promise<{ id: string; kcId: string }> {
  const kcId = await newSignIn(q, c, a);
  try {
    const { rows } = await q.query<{ id: string }>(
      "insert into users (email, name, username, kc_id, lang, email_verified_at) values ($1, $2, $3, $4, $5, $6) returning id",
      [a.email.trim().toLowerCase(), a.name, a.username?.toLowerCase() ?? null, kcId, a.lang ?? HOME.language, a.emailVerified ? new Date().toISOString() : null]);
    return { id: rows[0].id, kcId };
  } catch (e) {
    await deleteKcUser(c, kcId).catch(() => undefined);
    throw e;
  }
}

/** A sign-in at Keycloak for a Sila user who has none (one made before Keycloak, or whose username changed). */
export async function giveSignIn(q: Q, c: Config, userId: string, a: NewAccount): Promise<string> {
  const kcId = await newSignIn(q, c, a, userId);
  try {
    await q.query("update users set kc_id = $2, username = $3 where id = $1", [userId, kcId, a.username?.toLowerCase() ?? null]);
    return kcId;
  } catch (e) {
    await deleteKcUser(c, kcId).catch(() => undefined);
    throw e;
  }
}

/** The address is confirmed: at Keycloak too. */
export async function confirmEmail(q: Q, c: Config, userId: string) {
  const u = (await q.query<{ kc_id: string | null }>("update users set email_verified_at = coalesce(email_verified_at, now()) where id = $1 returning kc_id", [userId])).rows[0];
  if (u?.kc_id && keycloakOn(c)) await confirmKcEmail(c, u.kc_id).catch(asHttp);
}

/** The person's new address, opened from the link sent to it: at Keycloak (they sign in with it), then here. */
export async function moveEmail(q: Q, c: Config, userId: string, email: string) {
  const u = (await q.query<{ kc_id: string | null }>("select kc_id from users where id = $1", [userId])).rows[0];
  if (u?.kc_id && keycloakOn(c)) await setKcEmail(c, u.kc_id, email).catch(asHttp);
  await q.query("update users set email = $2, email_verified_at = now() where id = $1", [userId, email.trim().toLowerCase()]);
}

/** A new password, set at Keycloak; every session ends, there and here. */
export async function setPassword(q: Q, c: Config, userId: string, password: string) {
  needKeycloak(c);
  const u = (await q.query<{ kc_id: string | null }>("select kc_id from users where id = $1", [userId])).rows[0];
  if (!u?.kc_id) throw new HttpError(409, "no_sign_in");
  await setKcPassword(c, u.kc_id, password).catch(asHttp);
  await signOutKcUser(c, u.kc_id).catch(() => undefined);
  await q.query("delete from sessions where user_id = $1", [userId]);
}
