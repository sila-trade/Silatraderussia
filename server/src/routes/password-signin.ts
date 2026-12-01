import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { Pool } from "pg";
import { z } from "zod";
import type { Org, Person } from "@core/types";
import { accountFor, passwordSignInOn } from "../auth/password-signin";
import { hit, LIMITS } from "../auth/ratelimit";
import { COOKIE, createSession, endSession, readSession } from "../auth/sessions";
import type { Config } from "../config";
import { HttpError } from "../core/execute";
import { seatOpens, sendError } from "../http/caller";
import { strictKinds } from "./oidc";

// The platform's own accounts sign in here with their password while Keycloak isn't set up (auth/password-signin.ts):
// the session is the one Keycloak's sign-in makes (routes/oidc.ts), each seat the account holds open from the chooser.

export function passwordSignInRoutes(app: FastifyInstance, pool: Pool, config: Config) {
  const route = (method: "GET" | "POST", url: string, handler: (req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    app.route({ method, url, handler: async (req, reply) => { try { return await handler(req, reply); } catch (e) { return sendError(reply, e); } } });

  /** How this platform signs in: with a password here, or at Keycloak. */
  route("GET", "/api/auth/signin", async () => ({ password: passwordSignInOn(config) }));

  route("POST", "/api/auth/signin", async (req, reply) => {
    if (!passwordSignInOn(config)) throw new HttpError(404, "not_found");
    if (!(await hit(pool, LIMITS.password(req.ip)))) throw new HttpError(429, "too_many_attempts");
    const b = z.object({ name: z.string().min(1).max(100), password: z.string().min(1).max(200) }).parse(req.body ?? {});
    const acct = await accountFor(b.name, b.password);
    if (!acct) throw new HttpError(401, "wrong_password", "the name or the password is wrong");
    const user = (await pool.query<{ id: string; disabled_at: string | null }>("select id, disabled_at from users where username = $1", [acct])).rows[0];
    if (!user || user.disabled_at) throw new HttpError(401, "no_account");
    await pool.query("update users set last_login_at = now() where id = $1", [user.id]);
    const seats = (await pool.query<{ person: Person; org: Org }>("select p.data as person, o.data as org from people p join orgs o on o.id = p.org where p.user_id = $1 and not p.\"left\"", [user.id])).rows.filter((x) => seatOpens(x.org));
    const old = await readSession(pool, req.cookies[COOKIE]);
    if (old) await endSession(pool, old.id);
    const s = await createSession(pool, user.id, { mfaDone: true, ip: req.ip, userAgent: req.headers["user-agent"], person: null, strict: seats.some((x) => strictKinds(x.org)) });
    reply.setCookie(COOKIE, s.token, { httpOnly: true, secure: config.secure, sameSite: "lax", path: "/", maxAge: 12 * 3600 });
    return { to: "/workspaces/" };
  });
}
