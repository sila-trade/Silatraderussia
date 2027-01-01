import { randomUUID } from "node:crypto";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { Pool } from "pg";
import { z } from "zod";
import { langOfCountry } from "@core/countries";
import { HOME } from "@core/home";
import { keySeat } from "@core/account-page";
import { roleOf } from "@core/parties";
import { CUSTOMS_POSITIONS } from "@core/roles";
import { claimsAccount } from "@core/policy";
import type { Org, Person } from "@core/types";
import { confirmEmail, createAccount, giveSignIn, keycloakOn, moveEmail, setPassword } from "../auth/accounts";
import { open } from "../auth/crypto";
import { kcCredentialList, signOutKcUser } from "../auth/kc-admin";
import { endAtIdp, idpOf } from "../auth/oidc";
import { passwordProblem } from "../auth/passwords";
import { invitationsFor, takeInvitation } from "../auth/invitations";
import { linkOfToken, openJoinLinkOf } from "../auth/join";
import { hit, LIMITS } from "../auth/ratelimit";
import { COOKIE, createSession, csrfFor, endAllSessions, endSession, idleFor, readSession, type Session } from "../auth/sessions";
import { askDeletion, deleteAccount } from "../auth/account-deletion";
import { claimSent, createAuthToken, peekAuthToken, revokeAuthTokens, useAuthToken } from "../auth/tokens";
import { createApiKey, DAYS, listApiKeys, liveKeyCount, MAX_KEYS, revokeApiKey, type KeyRow } from "../auth/apikeys";
import type { Config } from "../config";
import type { Bus } from "../http/bus";
import { execute, HttpError, parseArgs, type Caller, type Outcome } from "../core/execute";
import { changeOf } from "../http/refresh";
import { tx } from "../db/q";
import { liveLink, seatOpens, sendError, wsOfKind } from "../http/caller";
import { strictKinds } from "./oidc";
import { queueMail } from "../mail/outbox";
import { systemCaller } from "../core/execute";

import { ruOf } from "../../../web/src/lib/i18n";
/** an officer asking to join customs names the position from the Service's own list, or none (c42) */
const POSITION = z.enum(Object.keys(CUSTOMS_POSITIONS) as [string, ...string[]]);
// Accounts (docs/adr/0015). People sign in at Keycloak (routes/oidc.ts); what stays here is Sila's side: registering a
// company, confirming an address, a new password, invitations, sign-up from a request link, the session's seat, signing
// out. Every answer about an e-mail address that might not exist is the same whether it exists or not.

type User = { id: string; email: string; username: string | null; name: string; kc_id: string | null; email_verified_at: string | null; mfa_on: boolean; disabled_at: string | null; lang: string };

const email = z.string().trim().toLowerCase().email().max(254);
/** the kinds of company that work from request links, and so may ask for an account from one */
/** the language the contact reads: Sila's e-mails to them are in it */
const password = z.string().min(1).max(200);
const lang = z.enum(["en", "ru"]).optional();

export function authRoutes(app: FastifyInstance, pool: Pool, config: Config, bus?: Bus) {
  // what an account's step changed is heard by the reads kept (http/kept.ts); the screens are told nothing new
  const heard = <T extends Outcome>(out: T) => { if (out.changed) bus?.publish({ ...changeOf(out), quiet: true }); return out; };
  const ipOf = (req: FastifyRequest) => req.ip;
  const userByEmail = async (e: string) => (await pool.query<User>("select * from users where lower(email) = lower($1)", [e])).rows[0];
  const userById = async (id: string) => (await pool.query<User>("select * from users where id = $1", [id])).rows[0];
  /** an account nobody confirmed, taken over: nothing it set up comes with it (its sessions, its links, the seats it registered) */
  const forgetUnconfirmed = async (userId: string) => {
    await pool.query("delete from sessions where user_id = $1", [userId]);
    await pool.query("update auth_tokens set used_at = now() where user_id = $1 and used_at is null", [userId]);
    await pool.query("update people set user_id = null where user_id = $1", [userId]);
  };
  /** a person's address, at every company they work for */
  const ownEmailEverywhere = async (userId: string, email: string, key: string) => {
    for (const seat of await seatsOf(userId)) {
      heard(await execute(pool, { kind: "system", actor: { org: seat.org.id, person: seat.person.id } }, "setOwnEmail", [email], `${key}:${seat.person.id}`, { publicUrl: config.PUBLIC_URL }));
    }
  };
  const seatsOf = async (userId: string) => (await pool.query<{ person: Person; org: Org }>(
    "select p.data as person, o.data as org from people p join orgs o on o.id = p.org where p.user_id = $1 and not p.\"left\" order by o.id", [userId])).rows.filter((x) => seatOpens(x.org));
  const strictSeat = (org: Org) => org.kind === "customs" || org.kind === "operator";
  // `role`: what the company is (a supplier, a forwarder, a line, a ship agent, a bank), beside the workspace it opens in
  const seatView = (s: { person: Person; org: Org }) => ({ person: s.person.id, name: s.person.name, org: s.org.id, orgName: s.org.short, ws: wsOfKind(s.org.kind), role: roleOf(s.org) ?? null, admin: !!s.person.admin, post: s.person.post ?? null, invited: !!s.person.invited });
  const body = <T extends z.ZodType>(schema: T, req: FastifyRequest): z.infer<T> => {
    const p = schema.safeParse(req.body);
    if (!p.success) throw new HttpError(422, "invalid", p.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
    return p.data;
  };
  const limited = async (l: Parameters<typeof hit>[1]) => { if (!(await hit(pool, l))) throw new HttpError(429, "too_many_attempts"); };
  /** After an account step: where the person signs in (Keycloak, the address filled in). */
  const signInNext = (u: Pick<User, "email" | "username">, returnTo = "/workspaces/") => ({ signIn: `/api/auth/oidc/start?hint=${encodeURIComponent(u.username ?? u.email)}&return=${encodeURIComponent(returnTo)}` });
  /**
   * A link that has just proved the mailbox of an account it made or confirmed opens the session at once: the person
   * set the password a minute ago and isn't asked for it again (audit 29.12, US-20). Customs' and Sila's staff still sign
   * in at Keycloak, as their sessions must (strictKinds); an account that already worked signs in as it always does.
   */
  const openFromLink = async (req: FastifyRequest, reply: FastifyReply, u: Pick<User, "id" | "email" | "username">, returnTo = "/workspaces/") => {
    const seats = (await pool.query<{ person: Person; org: Org }>("select p.data as person, o.data as org from people p join orgs o on o.id = p.org where p.user_id = $1 and not p.\"left\"", [u.id])).rows.filter((x) => seatOpens(x.org));
    if (!seats.length || seats.some((x) => strictKinds(x.org))) return signInNext(u, returnTo);
    const old = await readSession(pool, req.cookies[COOKIE]);
    if (old) await endSession(pool, old.id);
    const s = await createSession(pool, u.id, { mfaDone: true, ip: req.ip, userAgent: req.headers["user-agent"], person: seats.length === 1 ? seats[0].person.id : null });
    reply.setCookie(COOKIE, s.token, { httpOnly: true, secure: config.secure, sameSite: "lax", path: "/", maxAge: 12 * 3600 });
    const home = returnTo !== "/workspaces/" ? returnTo : seats.length === 1 ? `/${wsOfKind(seats[0].org.kind)}/` : "/workspaces/";
    return { signIn: home, signedIn: true };
  };
  const route = (method: "GET" | "POST", url: string, handler: (req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    app.route({ method, url, handler: async (req, reply) => { try { return await handler(req, reply); } catch (e) { return sendError(reply, e); } } });
  /** The session for a write, with the CSRF header. */
  const sessionFor = async (req: FastifyRequest): Promise<Session> => {
    const s = await readSession(pool, req.cookies[COOKIE]);
    if (!s) throw new HttpError(401, "signed_out");
    if (req.method !== "GET" && req.headers["x-sila-csrf"] !== csrfFor(config.APP_SECRET, s.id)) throw new HttpError(403, "csrf");
    return s;
  };
  const system: Caller = systemCaller("system");

  // ---------------------------------------------------------------- registration

  route("POST", "/api/auth/register", async (req, reply) => {
    await limited(LIMITS.register(ipOf(req)));
    const b = body(z.object({
      kind: z.enum(["trading", "broker"]),
      company: z.object({ name: z.string().trim().min(2).max(200), cr: z.string().trim().min(1).max(60), city: z.string().trim().min(2).max(200), email, licence: z.string().trim().max(60).optional(), customsCode: z.string().trim().max(40).optional() }),
      person: z.object({ name: z.string().trim().min(2).max(200), role: z.string().trim().max(120), email }),
      password, invite: z.string().max(100).optional(), lang,
      // (the signatory's consent to the processing of their personal data, 152-ФЗ ст. 9: the form doesn't send without it)
      consent: z.literal(true),
    }), req);
    // a brokerage's entry in the register of customs representatives (ТК ЕАЭС ст. 402); Russia licenses no importer as such
    if (b.kind === "broker" && !b.company.licence) throw new HttpError(422, "licence_needed");
    // the company's taxpayer number (ИНН): an importer's declarations name it by it, a customs representative is
    // entered in the register under it (audit R2-06)
    if (!b.company.customsCode) throw new HttpError(422, "customs_code_needed");
    const problem = passwordProblem(b.password, b.person.email);
    if (problem) throw new HttpError(422, "weak_password", problem);
    // the same answer whether the address has an account or not: its owner hears of it, nothing else happens
    const existing = await userByEmail(b.person.email);
    if (existing?.email_verified_at) {
      if (await hit(pool, LIMITS.mail(b.person.email))) await queueMail(pool, existing.email, "registerExisting", { signIn: `${config.PUBLIC_URL}/login/` }, (existing.lang as "en") ?? HOME.language);
      reply.code(201);
      return { verify: true };
    }
    await limited(LIMITS.mail(b.person.email));
    const invite = b.invite ? await peekAuthToken(pool, "client-invite", b.invite) : null;
    if (b.invite && !invite) throw new HttpError(410, "invitation_expired");
    const inviteOrg = invite?.data?.org as string | undefined;
    // an invitation is for a kind of company: a brokerage registers as one, a client company as a trading company
    const invited = inviteOrg ? (await pool.query<{ kind: string }>("select kind from orgs where id = $1", [inviteOrg])).rows[0] : undefined;
    if (invited && invited.kind !== b.kind) throw new HttpError(422, "invitation_kind");
    // the sign-in is made at Keycloak, with the password, and confirmed once the e-mail link is used. An account made
    // with this address but never confirmed is nobody's yet: this registration takes its place, and whoever opens the
    // link in the mailbox is the one it ends up with
    let userId: string, kcId: string | null = null;
    if (existing) {
      await giveSignIn(pool as never, config, existing.id, { email: b.person.email, name: b.person.name, password: b.password, emailVerified: false, lang: b.lang ?? HOME.language });
      // the company it registered before, never confirmed: this registration replaces it, so it is closed, not left in
      // Sila's review without anyone in it (audit 29.12, US-01). One with files or someone else in it stays
      const before = (await pool.query<{ org: string; person: string }>("select p.org, p.id as person from people p where p.user_id = $1 and not p.\"left\"", [existing.id])).rows;
      for (const x of before) {
        const others = (await pool.query("select 1 from people where org = $1 and id <> $2 and not \"left\"", [x.org, x.person])).rowCount;
        if (others) continue;
        await execute(pool, { kind: "system", actor: { org: x.org, person: x.person } }, "closeCompany", [], `register-again:${x.person}:${randomUUID()}`, { publicUrl: config.PUBLIC_URL }).catch(() => undefined);
      }
      await forgetUnconfirmed(existing.id);
      userId = existing.id;
    } else ({ id: userId, kcId } = await createAccount(pool as never, config, { email: b.person.email, name: b.person.name, password: b.password, emailVerified: false, lang: b.lang ?? HOME.language }));
    try {
      const reg = { kind: b.kind, name: b.company.name, cr: b.company.cr, city: b.company.city, email: b.company.email, licence: b.company.licence, customsCode: b.company.customsCode, consent: true, person: { name: b.person.name, role: b.person.role, email: b.person.email } };
      const parsed = parseArgs("registerCompany", [reg, inviteOrg], system);
      // each registration is its own: one that takes over an unconfirmed account makes a new company, not the earlier one again
      const out = heard(await execute(pool, system, parsed.name, parsed.args, `register:${userId}:${randomUUID()}`, { publicUrl: config.PUBLIC_URL }));
      const made = out.result as { org: string; person: string };
      await pool.query("update people set user_id = $1 where id = $2", [userId, made.person]);
      // a new company: its screening and due diligence start now
      bus?.wakeChecks();
      if (b.invite) await useAuthToken(pool, "client-invite", b.invite);
      const token = await createAuthToken(pool, "verify", { userId, email: b.person.email });
      await queueMail(pool, b.person.email, "verify", { url: `${config.PUBLIC_URL}/verify-email/?token=${encodeURIComponent(token)}`, name: b.person.name }, b.lang ?? HOME.language);
      reply.code(201);
      return { verify: true };
    } catch (e) {
      // the company is already on Sila (its ОГРН, ИНН or register entry): no second one is made; its administrators hear
      // who registered (registeredAgain), and the form says to ask them for access (audit 29.12, BS-07, US-02)
      const twin = e instanceof HttpError && e.refused === "company_exists";
      if (twin) {
        const reg = { kind: b.kind, name: b.company.name, cr: b.company.cr, city: b.company.city, email: b.company.email, licence: b.company.licence, customsCode: b.company.customsCode, consent: true, person: { name: b.person.name, role: b.person.role, email: b.person.email } };
        await execute(pool, system, "registeredAgain", [reg], `register-again-told:${userId}:${randomUUID()}`, { publicUrl: config.PUBLIC_URL }).catch(() => undefined);
      }
      if (kcId) {
        await pool.query("delete from users where id = $1", [userId]);
        await import("../auth/kc-admin").then((k) => k.deleteKcUser(config, kcId!)).catch(() => undefined);
      }
      throw twin ? new HttpError(409, "company_exists") : e;
    }
  });

  route("POST", "/api/auth/verify", async (req, reply) => {
    const b = body(z.object({ token: z.string().max(100) }), req);
    const t = await useAuthToken(pool, "verify", b.token);
    if (!t?.user_id) throw new HttpError(410, "link_expired");
    await confirmEmail(pool as never, config, t.user_id);
    const u = await userById(t.user_id);
    return { ok: true, ...(await openFromLink(req, reply, u)) };
  });

  route("POST", "/api/auth/verify/resend", async (req) => {
    const b = body(z.object({ email }), req);
    await limited(LIMITS.mailBy(`ip:${ipOf(req)}`));
    await limited(LIMITS.mail(b.email));
    const u = await userByEmail(b.email);
    if (u && !u.email_verified_at) {
      const token = await createAuthToken(pool, "verify", { userId: u.id, email: u.email });
      await queueMail(pool, u.email, "verify", { url: `${config.PUBLIC_URL}/verify-email/?token=${encodeURIComponent(token)}`, name: u.name }, u.lang as "en");
    }
    return { ok: true };
  });

  // ---------------------------------------------------------------- signing in and out

  route("POST", "/api/auth/logout", async (req, reply) => {
    const s = await readSession(pool, req.cookies[COOKIE]);
    if (s) {
      // Sila's session ends first, whatever Keycloak says; then Keycloak's, as far as it can be reached
      const r = (await pool.query<{ kc_refresh: string | null }>("select kc_refresh from sessions where id = $1", [s.id])).rows[0];
      await endSession(pool, s.id);
      if (r?.kc_refresh && keycloakOn(config)) {
        try { await endAtIdp(await idpOf(config), open(config.APP_SECRET, "kc-refresh", r.kc_refresh)); }
        catch (e) { req.log.warn({ err: (e as Error).message }, "keycloak sign-out skipped"); }
      }
    }
    reply.clearCookie(COOKIE, { path: "/" });
    return { ok: true };
  });

  route("GET", "/api/auth/me", async (req) => {
    const s = await readSession(pool, req.cookies[COOKIE]);
    if (!s) throw new HttpError(401, "signed_out");
    const u = await userById(s.userId);
    const seats = await seatsOf(u.id);
    return {
      user: { id: u.id, email: u.email, name: u.name, lang: u.lang },
      // the second factor is Keycloak's: set up there, asked there
      mfa: { enabled: u.mfa_on, done: true },
      // the day's e-mail of what is new for them (actions.ts sendDigests): on unless they turned it off
      mail: { daily: (seats.find((x) => x.person.id === s.person) ?? seats[0])?.person.daily !== false },
      seats: seats.map(seatView), seat: s.person, csrf: csrfFor(config.APP_SECRET, s.id), expiresAt: s.expiresAt,
      // seats waiting for this address (auth/invitations.ts): taken here as from the e-mail's link
      invitations: u.email_verified_at ? (await invitationsFor(pool, u.email)).filter((x) => seatOpens(x.org)).map(seatView) : [],
    };
  });

  /**
   * Everything Sila holds about the signed-in person, as one file (the right of access and to portability: GDPR Art. 15
   * and 20, Roskomnadzor's data privacy regulation): the account, the seats at each company, the sessions, the signatures they
   * made, the documents they sent and the messages they wrote. What other parties put on files is theirs, and isn't here.
   */
  route("GET", "/api/auth/my-data", async (req, reply) => {
    const s = await sessionFor(req);
    const u = (await pool.query("select id, email, username, name, lang, email_verified_at, last_login_at, mfa_on, created_at, kc_id from users where id = $1", [s.userId])).rows[0];
    const people = (await pool.query<{ id: string; org: string; data: Person; left: boolean }>("select id, org, data, \"left\" from people where user_id = $1", [s.userId])).rows;
    const ids = people.map((p) => p.id);
    const q = async (sql: string, args: unknown[]) => (await pool.query(sql, args)).rows;
    const out = {
      exportedAt: new Date().toISOString(),
      account: { ...u, kc_id: undefined },
      seats: people.map((p) => ({ person: p.id, company: p.org, name: p.data.name, role: p.data.role, email: p.data.email, admin: !!p.data.admin, left: p.left })),
      sessions: await q("select created_at, last_seen_at, expires_at, ip, user_agent from sessions where user_id = $1 order by created_at", [s.userId]),
      signatures: await q("select title, method, state, signed_at, ip, user_agent, digest from signatures where user_id = $1 order by created_at", [s.userId]),
      documentsSent: await q("select id, data->>'type' as type, data->>'number' as number, shipment, data->>'at' as at from docs where data->>'person' = any($1) order by created_at", [ids]),
      messagesWritten: await q("select id, data->'text' as text, from_org, to_org, shipment, at from messages where data->>'by' = any($1) order by at", [ids]),
      // the API keys they made: which seat, what they may do, when used; never the key
      apiKeys: await q("select id, person, org, name, access, hint, created_at, expires_at, last_used_at, revoked_at from api_keys where user_id = $1 order by created_at", [s.userId]),
      // the key each seat signs on the public chain with (only Sila holds that it is this person's)
      signingKeys: await q("select signer, org, state, at from chain_keys where person = any($1) order by at", [ids]),
      // how they sign in, as Keycloak holds it: the kinds and names, never a secret
      signIn: u?.kc_id && keycloakOn(config)
        ? await kcCredentialList(config, u.kc_id).then((l) => l.map((c) => ({ type: c.type, name: c.userLabel ?? null, createdAt: c.createdDate ? new Date(c.createdDate).toISOString() : null })), () => null)
        : null,
      notices: await q("select id, org, data->'title' as title, at, read from notices where person = any($1) order by at", [ids]),
      // what they did in Sila, without what it carried (that can name other parties)
      commands: await q("select name, org, person, status, created_at as at from commands where user_id = $1 order by created_at", [s.userId]),
      // the e-mails Sila sent them: what and when, never the links in them
      emails: await q(`select data->>'kind' as kind, data->'subject' as subject, data->>'at' as at from mails where data->>'person' = any($1) or lower(data->>'email') = lower($2)
        union all select payload->>'template', null, created_at::text from outbox where kind = 'account' and lower(ref) = lower($2) order by at`, [ids, u?.email ?? ""]),
    };
    reply.header("cache-control", "no-store").header("content-disposition", `attachment; filename="sila-my-data-${out.exportedAt.slice(0, 10)}.json"`);
    return out;
  });

  /** How the person signs in, as Keycloak holds it: the account page lists it, and opens Keycloak's steps to change it. */
  route("GET", "/api/auth/credentials", async (req) => {
    const s = await sessionFor(req);
    const u = await userById(s.userId);
    if (!u.kc_id || !keycloakOn(config)) return { password: false, codes: [], recovery: false, passkeys: [] };
    const list = await kcCredentialList(config, u.kc_id).catch((e) => { req.log.warn({ err: (e as Error).message }, "keycloak credential list"); throw new HttpError(502, "sign_in_unavailable", "sign-in settings are unavailable"); });
    const when = (d?: number) => (d ? new Date(d).toISOString() : null);
    return {
      password: list.some((c) => c.type === "password"),
      codes: list.filter((c) => c.type === "otp").map((c) => ({ id: c.id, name: c.userLabel ?? "", createdAt: when(c.createdDate) })),
      recovery: list.some((c) => c.type === "recovery-authn-codes"),
      passkeys: list.filter((c) => c.type === "webauthn-passwordless").map((c) => ({ id: c.id, name: c.userLabel ?? "", createdAt: when(c.createdDate) })),
    };
  });

  route("POST", "/api/auth/seat", async (req) => {
    const s = await sessionFor(req);
    const b = body(z.object({ person: z.string().max(120) }), req);
    const seat = (await seatsOf(s.userId)).find((x) => x.person.id === b.person);
    if (!seat) throw new HttpError(403, "not_your_seat");
    await pool.query("update sessions set person = $2, idle_seconds = least(idle_seconds, $3) where id = $1", [s.id, seat.person.id, idleFor(strictSeat(seat.org))]);
    return { ok: true, seat: seatView(seat) };
  });

  /** The language the signed-in person chose from the language menu: Sila's e-mails to them start in it. */
  route("POST", "/api/auth/lang", async (req) => {
    const s = await sessionFor(req);
    const b = body(z.object({ lang: z.enum(["en", "ru"]) }), req);
    await pool.query("update users set lang = $2 where id = $1", [s.userId, b.lang]);
    return { ok: true };
  });

  /**
   * The language chosen on a request link (the e-mail's "Read in English · Читать по-русски" line): kept for the address
   * the link's e-mails go to, so the next ones start in it (В-34). The link is its proof; nothing else is learned.
   */
  route("POST", "/api/auth/link-lang", async (req) => {
    const b = body(z.object({ link: z.string().max(100), lang: z.enum(["en", "ru"]) }), req);
    await limited(LIMITS.register(ipOf(req)));
    const request = await liveLink(pool, b.link);
    if (!request) throw new HttpError(404, "link_not_found");
    // (the address Sila's e-mails to the company go to: its admin's, else the company's own)
    const to = request.data.to;
    const email = (await pool.query<{ email: string | null }>(`select coalesce((select data->>'email' from people where org = $1 and not "left" and (data->>'admin')::boolean is true limit 1), (select data->>'email' from orgs where id = $1)) as email`, [to])).rows[0]?.email;
    if (email) await pool.query("insert into mail_lang (email, lang) values ($1, $2) on conflict (email) do update set lang = $2, at = now()", [email.trim().toLowerCase(), b.lang]);
    return { ok: true };
  });

  /** An invitation waiting for the signed-in address, taken without its e-mail: the seat joins the account. */
  route("POST", "/api/auth/invitations/accept", async (req) => {
    const s = await sessionFor(req);
    const b = body(z.object({ person: z.string().max(120) }), req);
    const u = await userById(s.userId);
    if (!u.email_verified_at) throw new HttpError(403, "email_not_verified");
    const seat = (await invitationsFor(pool, u.email)).find((x) => x.person.id === b.person && seatOpens(x.org));
    if (!seat) throw new HttpError(410, "invitation_expired");
    await tx(pool, async (q) => { if (!(await takeInvitation(q, u.email, seat.person.id, u.id))) throw new HttpError(410, "invitation_expired"); });
    // the team no longer shows them as invited
    heard(await execute(pool, { kind: "system", actor: { org: seat.org.id, person: seat.person.id } }, "joined", [], `joined:${seat.person.id}`, { publicUrl: config.PUBLIC_URL }));
    return { ok: true, seat: seatView(seat) };
  });

  // ---------------------------------------------------------------- the person's own e-mail

  /**
   * A new address for the signed-in person, theirs alone to give. They sign in again first (an open browser isn't
   * them): the address waits ten minutes for it (routes/oidc.ts, purpose "reauth"), then a link goes to it, and nothing
   * changes until that is opened.
   */
  route("POST", "/api/auth/email", async (req) => {
    const s = await sessionFor(req);
    const b = body(z.object({ email }), req);
    await limited(LIMITS.mailBy(`user:${s.userId}`));
    await limited(LIMITS.mail(b.email));
    const u = await userById(s.userId);
    if (u.email.toLowerCase() === b.email) throw new HttpError(422, "same_email");
    const pending = await createAuthToken(pool, "email-pending", { userId: u.id, email: b.email, data: { session: s.id } });
    return { reauth: `/api/auth/oidc/reauth?t=${encodeURIComponent(pending)}` };
  });

  // ---------------------------------------------------------------- deleting the account

  /**
   * The person deleting their own account (auth/account-deletion.ts). What stops it is said at once (a company left
   * without an admin, or without anyone); otherwise they sign in again first (routes/oidc.ts, purpose "reauth").
   */
  route("POST", "/api/auth/delete", async (req) => {
    const s = await sessionFor(req);
    const pending = await askDeletion(pool, s.userId, s.id);
    return { reauth: `/api/auth/oidc/reauth?for=delete&t=${encodeURIComponent(pending)}` };
  });

  /** Back from signing in again, in the session that asked: every seat ends, the sign-in goes, and so does this session. */
  route("POST", "/api/auth/delete/confirm", async (req, reply) => {
    const s = await sessionFor(req);
    const b = body(z.object({ token: z.string().max(100) }), req);
    const t = await peekAuthToken(pool, "delete-ready", b.token);
    if (!t || t.user_id !== s.userId || t.data?.session !== s.id) throw new HttpError(410, "link_expired");
    if (!(await useAuthToken(pool, "delete-ready", b.token))) throw new HttpError(410, "link_expired");
    await deleteAccount(pool, config, s.userId, undefined, heard);
    reply.clearCookie(COOKIE, { path: "/" });
    return { ok: true };
  });

  /** The link opened: the address is the person's, at Keycloak, on the account, and at every company they work for. */
  route("POST", "/api/auth/email/confirm", async (req) => {
    const b = body(z.object({ token: z.string().max(100) }), req);
    const t = await peekAuthToken(pool, "email", b.token);
    if (!t?.user_id || !t.email) throw new HttpError(410, "link_expired");
    const u = await userById(t.user_id);
    if (!u || u.disabled_at) throw new HttpError(410, "link_expired");
    const other = await userByEmail(t.email);
    if (other && other.id !== u.id) throw new HttpError(409, "email_taken");
    if (!(await useAuthToken(pool, "email", b.token))) throw new HttpError(410, "link_expired");
    await moveEmail(pool as never, config, u.id, t.email);
    // the links sent to the old address, and any other change waiting, end here
    await revokeAuthTokens(pool, u.id, ["reset", "email", "email-pending", "verify"]);
    await ownEmailEverywhere(u.id, t.email, `own-email:${t.id}`);
    // the old address hears of it, with a week to take the account back if it wasn't them
    const back = await createAuthToken(pool, "email-revert", { userId: u.id, email: u.email });
    await queueMail(pool, u.email, "emailChanged", { to: t.email, url: `${config.PUBLIC_URL}/verify-email/?revert=${encodeURIComponent(back)}` }, u.lang as "en");
    return { ok: true, email: t.email };
  });

  /**
   * The old address takes the account back: the address returns, every session ends, here and at Keycloak, and the
   * person sets a new password from a reset link sent there.
   */
  route("POST", "/api/auth/email/revert", async (req) => {
    const b = body(z.object({ token: z.string().max(100) }), req);
    const t = await useAuthToken(pool, "email-revert", b.token);
    if (!t?.user_id || !t.email) throw new HttpError(410, "link_expired");
    const u = await userById(t.user_id);
    if (!u) throw new HttpError(410, "link_expired");
    const other = await userByEmail(t.email);
    if (other && other.id !== u.id) throw new HttpError(409, "email_taken");
    await moveEmail(pool as never, config, u.id, t.email);
    await revokeAuthTokens(pool, u.id, ["reset", "email", "email-pending", "verify", "email-revert"]);
    await endAllSessions(pool, u.id);
    if (u.kc_id && keycloakOn(config)) await signOutKcUser(config, u.kc_id).catch((e) => req.log.warn({ err: (e as Error).message }, "keycloak sign-out skipped"));
    await ownEmailEverywhere(u.id, t.email, `own-email-back:${t.id}`);
    const reset = await createAuthToken(pool, "reset", { userId: u.id, email: t.email });
    await queueMail(pool, t.email, "reset", { url: `${config.PUBLIC_URL}/reset-password/?token=${encodeURIComponent(reset)}`, back: true }, u.lang as "en");
    return { ok: true, email: t.email };
  });

  // ---------------------------------------------------------------- API keys (docs/adr/0027)

  const keyView = (k: KeyRow & { org_name?: unknown }) => ({
    id: k.id, name: k.name, access: k.access, hint: k.hint, org: k.org, orgName: k.org_name ?? null,
    createdAt: k.created_at, expiresAt: k.expires_at, lastUsedAt: k.last_used_at, revokedAt: k.revoked_at,
    live: !k.revoked_at && Date.parse(k.expires_at) > Date.now(),
  });
  /** the person in a seat, while it is still theirs */
  const ownSeatOf = async (userId: string, person: string) => (await pool.query<{ person: Person; org: Org }>(
    "select p.data as person, o.data as org from people p join orgs o on o.id = p.org where p.id = $1 and p.user_id = $2 and not p.\"left\"", [person, userId])).rows[0];
  /** what happened to a key, on the company's history */
  const keyAudit = async (seat: { person: Person; org: Org }, what: { en: string; ru?: string }) => {
    const id = `AU-${randomUUID()}`, at = new Date().toISOString();
    const entry = { id, at, who: { en: seat.person.name.en }, what, ws: wsOfKind(seat.org.kind), org: seat.org.id };
    await pool.query("insert into audit (id, at, org, ws, post, data) values ($1, $2, $3, $4, null, $5)", [id, at, seat.org.id, entry.ws, entry]);
  };
  const accessText = (a: string) => (a === "act" ? { en: "can act", ru: "может действовать" } : { en: "read only", ru: "только чтение" });

  /** The person's API keys: the ones in use, and those revoked or run out lately. */
  route("GET", "/api/auth/api-keys", async (req) => {
    const s = await sessionFor(req);
    if (!s.mfaAt) throw new HttpError(401, "second_factor_needed");
    return { keys: (await listApiKeys(pool, s.userId)).map(keyView), max: MAX_KEYS, days: DAYS };
  });

  /**
   * A new key for the seat in use. Its person signs in again first (an open browser isn't them), as for a new address
   * (routes/oidc.ts, purpose "reauth"); back on the account page, the key is made and shown once (below).
   */
  route("POST", "/api/auth/api-keys", async (req) => {
    const s = await sessionFor(req);
    if (!s.mfaAt) throw new HttpError(401, "second_factor_needed");
    if (!s.person) throw new HttpError(403, "no_seat_chosen");
    const b = body(z.object({ name: z.string().trim().min(1).max(60), access: z.enum(["read", "act"]), days: z.union([z.literal(DAYS[0]), z.literal(DAYS[1])]) }), req);
    const seat = await ownSeatOf(s.userId, s.person);
    if (!seat) throw new HttpError(403, "seat_gone");
    if (!keySeat(wsOfKind(seat.org.kind))) throw new HttpError(403, "no_keys_for_seat");
    if ((await liveKeyCount(pool, s.userId)) >= MAX_KEYS) throw new HttpError(409, "too_many_keys", `At most ${MAX_KEYS} keys at once: revoke one first`);
    const pending = await createAuthToken(pool, "apikey-pending", { userId: s.userId, person: s.person, data: { session: s.id, name: b.name, access: b.access, days: b.days } });
    return { reauth: `/api/auth/oidc/reauth?for=key&t=${encodeURIComponent(pending)}` };
  });

  /** Back from signing in again: the key is made now, and this is the only time it is shown. */
  route("POST", "/api/auth/api-keys/issue", async (req) => {
    const s = await sessionFor(req);
    const b = body(z.object({ token: z.string().max(100) }), req);
    const t = await peekAuthToken(pool, "apikey-ready", b.token);
    if (!t?.person || t.user_id !== s.userId || t.data?.session !== s.id) throw new HttpError(410, "link_expired");
    await limited(LIMITS.apiKeyMade(s.userId));
    const seat = await ownSeatOf(s.userId, t.person);
    if (!seat) throw new HttpError(403, "seat_gone");
    if (!keySeat(wsOfKind(seat.org.kind))) throw new HttpError(403, "no_keys_for_seat");
    if ((await liveKeyCount(pool, s.userId)) >= MAX_KEYS) throw new HttpError(409, "too_many_keys", `At most ${MAX_KEYS} keys at once: revoke one first`);
    if (!(await useAuthToken(pool, "apikey-ready", b.token))) throw new HttpError(410, "link_expired");
    const d = t.data as { name: string; access: "read" | "act"; days: number };
    const { row, key } = await createApiKey(pool, { userId: s.userId, person: seat.person.id, org: seat.org.id, name: d.name, access: d.access, days: d.days });
    const until = row.expires_at.slice(0, 10), a = accessText(d.access);
    await keyAudit(seat, { en: `Made API key “${d.name}” (${a.en}), until ${until}`, ru: `Создан API-ключ «${d.name}» (${ruOf(a)}), до ${until}` });
    return { key, ...keyView({ ...row, org_name: seat.org.short }) };
  });

  /** One of the person's own keys stops, at once. */
  route("POST", "/api/auth/api-keys/:id/revoke", async (req) => {
    const s = await sessionFor(req);
    const id = (req.params as { id: string }).id;
    if (!/^AK-[A-Za-z0-9_-]{1,40}$/.test(id)) throw new HttpError(404, "not_found");
    const r = await revokeApiKey(pool, s.userId, id);
    if (!r) throw new HttpError(404, "not_found");
    const seat = (await pool.query<{ person: Person; org: Org }>("select p.data as person, o.data as org from people p join orgs o on o.id = p.org where p.id = $1", [r.person])).rows[0];
    if (seat) await keyAudit(seat, { en: `Revoked API key “${r.name}”`, ru: `Отозван API-ключ «${r.name}»` });
    return { ok: true };
  });

  // ---------------------------------------------------------------- passwords

  route("POST", "/api/auth/password/forgot", async (req) => {
    const b = body(z.object({ email }), req);
    await limited(LIMITS.mailBy(`ip:${ipOf(req)}`));
    await limited(LIMITS.mail(b.email));
    const u = await userByEmail(b.email);
    if (u && !u.disabled_at) {
      const token = await createAuthToken(pool, "reset", { userId: u.id, email: u.email });
      await queueMail(pool, u.email, "reset", { url: `${config.PUBLIC_URL}/reset-password/?token=${encodeURIComponent(token)}` }, u.lang as "en");
    }
    return { ok: true };
  });

  route("POST", "/api/auth/password/reset", async (req) => {
    const b = body(z.object({ token: z.string().max(100), password }), req);
    const peek = await peekAuthToken(pool, "reset", b.token);
    if (!peek?.user_id) throw new HttpError(410, "link_expired");
    const u = await userById(peek.user_id);
    const problem = passwordProblem(b.password, u.email);
    if (problem) throw new HttpError(422, "weak_password", problem);
    if (!(await useAuthToken(pool, "reset", b.token))) throw new HttpError(410, "link_expired");
    // any other reset link, and any address change waiting, ends with this one
    await revokeAuthTokens(pool, u.id, ["reset", "email", "email-pending"]);
    // at Keycloak, which signs the person out everywhere; the link proves the address
    await setPassword(pool as never, config, u.id, b.password);
    await confirmEmail(pool as never, config, u.id);
    await queueMail(pool, u.email, "passwordChanged", {}, u.lang as "en");
    return { ok: true, ...signInNext(u) };
  });

  // ---------------------------------------------------------------- invitations

  route("GET", "/api/auth/invite", async (req) => {
    const token = String((req.query as { token?: string }).token ?? "");
    const t = await peekAuthToken(pool, "invite", token) ?? await peekAuthToken(pool, "client-invite", token);
    if (!t) throw new HttpError(410, "invitation_expired");
    if (t.purpose === "client-invite") {
      const o = await pool.query<{ data: Org }>("select data from orgs where id = $1", [t.data?.org]);
      // a broker's client company, or an importer's broker: the kind of company it registers as, and who invited it
      const broker = o.rows[0]?.data.kind === "broker";
      // (an appointment the importer signed as it invited the brokerage waits for its answer: "requested")
      const m = await pool.query<{ by: string; state: string }>(`select ${broker ? "importer" : "broker"} as by, data->>'state' as state from mandates where ${broker ? "broker" : "importer"} = $1 and data->>'state' in ('pending', 'requested') order by id limit 1`, [t.data?.org]);
      const by = m.rows[0] ? (await pool.query<{ data: Org }>("select data from orgs where id = $1", [m.rows[0].by])).rows[0]?.data.short ?? null : null;
      // a brokerage invited by its e-mail alone goes by it until it names itself here: no name to fill in
      const named = o.rows[0] && o.rows[0].data.name.en !== o.rows[0].data.email ? o.rows[0].data : undefined;
      return { kind: broker ? "broker" : "client", email: t.email, org: named?.short ?? null, orgName: named?.name ?? null, by, signed: m.rows[0]?.state === "requested" };
    }
    const p = await pool.query<{ data: Person }>("select data from people where id = $1", [t.person]);
    const o = p.rows[0] ? await pool.query<{ data: Org }>("select data from orgs where id = $1", [p.rows[0].data.org]) : null;
    if (o?.rows[0] && !seatOpens(o.rows[0].data)) throw new HttpError(410, "invitation_expired");
    return { kind: "colleague", email: t.email, name: p.rows[0]?.data.name ?? null, org: o?.rows[0]?.data.short ?? null, existing: !!(t.email && (await userByEmail(t.email))?.email_verified_at) };
  });

  route("POST", "/api/auth/invite/accept", async (req, reply) => {
    const b = body(z.object({ token: z.string().max(100), password: password.optional(), lang }), req);
    const t = await peekAuthToken(pool, "invite", b.token);
    if (!t?.person || !t.email) throw new HttpError(410, "invitation_expired");
    const p = await pool.query<{ data: Person; user_id: string | null }>("select data, user_id from people where id = $1", [t.person]);
    const person = p.rows[0]?.data;
    const at = person && (await pool.query<{ data: Org }>("select data from orgs where id = $1", [person.org])).rows[0]?.data;
    if (!person || person.left || !at || !seatOpens(at)) throw new HttpError(410, "invitation_expired");
    let u = await userByEmail(t.email);
    const fresh = () => {
      if (!b.password) throw new HttpError(422, "password_needed");
      const problem = passwordProblem(b.password, t.email!);
      if (problem) throw new HttpError(422, "weak_password", problem);
      return b.password;
    };
    // (an account this link makes or confirms opens its session from it; one that already worked signs in: US-20)
    const madeHere = !u || !u.email_verified_at;
    if (!u) {
      // the invitation came to this address: it is confirmed
      const made = await createAccount(pool as never, config, { email: t.email, name: person.name.en, password: fresh(), emailVerified: true, lang: b.lang ?? HOME.language });
      u = await userById(made.id);
    } else if (!u.email_verified_at) {
      // an account made with this address but never confirmed: whoever made it chose its password, and this invitation
      // is the first proof of the mailbox. Its sign-in is replaced by one the invitee sets, then the address confirmed
      await giveSignIn(pool as never, config, u.id, { email: t.email, name: person.name.en, password: fresh(), emailVerified: true });
      await forgetUnconfirmed(u.id);
      await confirmEmail(pool as never, config, u.id);
    }
    await tx(pool, async (q) => {
      if (!(await useAuthToken(q, "invite", b.token))) throw new HttpError(410, "invitation_expired");
      await q.query("update people set user_id = $1 where id = $2", [u!.id, person.id]);
    });
    const claim = t.data?.claim as string | undefined;
    if (claim) {
      // a party's account asked for from its request link: its company joins Sila, its verification starts
      heard(await execute(pool, { kind: "system", actor: { org: person.org, person: person.id } }, "claimAccount", [person.org, String(t.data?.name ?? "")], `claim:${claim}`, { publicUrl: config.PUBLIC_URL }));
      return { ok: true, ...(madeHere ? await openFromLink(req, reply, u, "/trade/") : signInNext(u, "/trade/")) };
    }
    // in from the invitation: the team no longer shows them as invited
    heard(await execute(pool, { kind: "system", actor: { org: person.org, person: person.id } }, "joined", [], `joined:${person.id}`, { publicUrl: config.PUBLIC_URL }));
    return { ok: true, ...(madeHere ? await openFromLink(req, reply, u) : signInNext(u)) };
  });

  // ---------------------------------------------------------------- asking to join customs from a colleague's link
  /** What the link is for, while it opens: customs, the domain its addresses must be at, until when. */
  route("GET", "/api/join", async (req) => {
    const token = String((req.query as { t?: string }).t ?? "");
    const link = linkOfToken(config.APP_SECRET, token);
    if (!link) { await limited(LIMITS.link(ipOf(req))); throw new HttpError(404, "link_not_found"); }
    const open = await openJoinLinkOf(pool, link);
    if (!open) throw new HttpError(410, "join_closed");
    return { org: open.org.short, domain: open.link.domain ?? null, until: open.link.until };
  });

  /**
   * Someone asking to join from the link: nothing reaches the head until they open the e-mail Sila sends the address
   * (holding the link proves nothing about the mailbox; links get passed on).
   */
  route("POST", "/api/join", async (req) => {
    const b = body(z.object({ t: z.string().max(100), name: z.string().trim().min(2).max(200), email, title: POSITION.optional(), lang }), req);
    await limited(LIMITS.register(ipOf(req)));
    const link = linkOfToken(config.APP_SECRET, b.t);
    if (!link) throw new HttpError(404, "link_not_found");
    const open = await openJoinLinkOf(pool, link);
    if (!open) throw new HttpError(410, "join_closed");
    if (open.link.domain && !b.email.endsWith(`@${open.link.domain}`)) throw new HttpError(422, "join_domain_only", `This link takes addresses at ${open.link.domain} only`);
    await limited(LIMITS.join(link));
    await limited(LIMITS.mail(b.email));
    const writeIn = b.lang ?? "ru";
    const token = await createAuthToken(pool, "join", { email: b.email, data: { link, name: b.name, email: b.email, lang: writeIn, ...(b.title ? { title: b.title } : {}) } });
    await queueMail(pool, b.email, "joinConfirm", { url: `${config.PUBLIC_URL}/join/?confirm=${encodeURIComponent(token)}`, org: open.org.short }, writeIn);
    bus?.wakeMailer();
    return { sent: true };
  });

  /** A colleague's e-mail inviting an address to ask: what it is for, with the address it went to. */
  route("GET", "/api/join/invited", async (req) => {
    const t = await peekAuthToken(pool, "join-invite", String((req.query as { token?: string }).token ?? ""));
    if (!t?.data) throw new HttpError(410, "join_expired");
    const d = t.data as { link: string; email: string };
    const open = await openJoinLinkOf(pool, d.link);
    if (!open) throw new HttpError(410, "join_closed");
    return { org: open.org.short, domain: open.link.domain ?? null, until: open.link.until, email: d.email };
  });

  /** ...and the ask from it: the mailbox is proven by the e-mail, so it goes to the heads at once (askToJoin), once. */
  route("POST", "/api/join/invited", async (req) => {
    const b = body(z.object({ token: z.string().max(100), name: z.string().trim().min(2).max(200), title: POSITION.optional(), lang }), req);
    const t = await peekAuthToken(pool, "join-invite", b.token);
    if (!t?.data) throw new HttpError(410, "join_expired");
    const d = t.data as { link: string; email: string };
    heard(await execute(pool, systemCaller("join"), "askToJoin", [d.link, { name: b.name, email: d.email, lang: b.lang ?? "ru", ...(b.title ? { title: b.title } : {}) }], `join:${t.id}`, { publicUrl: config.PUBLIC_URL }));
    await useAuthToken(pool, "join-invite", b.token);
    return { ok: true };
  });

  /** The address confirmed: the ask goes to customs' heads (actions.ts askToJoin), once. */
  route("POST", "/api/join/confirm", async (req) => {
    const b = body(z.object({ token: z.string().max(100) }), req);
    const t = await peekAuthToken(pool, "join", b.token);
    if (!t?.data) throw new HttpError(410, "join_expired");
    const d = t.data as { link: string; name: string; email: string; title?: string; lang?: "en" };
    heard(await execute(pool, systemCaller("join"), "askToJoin", [d.link, { name: d.name, email: d.email, ...(d.lang ? { lang: d.lang } : {}), ...(d.title ? { title: d.title } : {}) }], `join:${t.id}`, { publicUrl: config.PUBLIC_URL }));
    await useAuthToken(pool, "join", b.token);
    return { ok: true };
  });

  /**
   * A supplier, forwarder, carrier or bank asking for an account from its request link. Holding the link proves nothing
   * about the mailbox: whoever asked for the documents holds it too, and links get passed on. So Sila e-mails the
   * company's contact on record a one-time link, and the account is made only from that (invite/accept, with the
   * claim it carries).
   */
  route("POST", "/api/auth/claim", async (req) => {
    // (`again`: the e-mail sent once more, under the name given the first time when none is given now)
    const b = body(z.object({ link: z.string().max(100), name: z.string().trim().min(2).max(200).optional(), again: z.boolean().optional() }), req);
    await limited(LIMITS.register(ipOf(req)));
    // a link that no longer opens its file claims nothing either
    const request = await liveLink(pool, b.link);
    if (!request) throw new HttpError(404, "link_not_found");
    await limited(LIMITS.claim(request.id));
    const org = (await pool.query<{ data: Org }>("select data from orgs where id = $1", [request.data.to])).rows[0]?.data;
    // only a company that works from links can ask: never customs, an agency, Sila or a brokerage (they register), nor a
    // bank (Sila's team opens its account once it gets in touch)
    if (org?.kind === "bank") throw new HttpError(409, "bank_by_contact");
    if (!org || !claimsAccount(org)) throw new HttpError(409, "not_claimable");
    if (org.member) throw new HttpError(409, "already_claimed");
    const people = await pool.query<{ data: Person; user_id: string | null }>("select data, user_id from people where org = $1 and not \"left\" order by (data->>'admin')::boolean is not true, id", [request.data.to]);
    const contact = people.rows[0];
    if (!contact?.data.email) throw new HttpError(409, "no_contact");
    if (contact.user_id) throw new HttpError(409, "already_claimed");
    // the e-mail already went and its link is still to be used: a second ask sends another only when asked again
    // (a page reloaded, a button pressed twice, never a second e-mail)
    const sent = await claimSent(pool, request.id);
    if (sent && !b.again) return { sent: true, at: sent };
    const name = b.name ?? (sent ? (await pool.query<{ name: string }>("select data->>'name' as name from auth_tokens where purpose = 'invite' and used_at is null and expires_at > now() and data->>'claim' = $1 order by created_at desc limit 1", [request.id])).rows[0]?.name : undefined);
    if (!name) throw new HttpError(400, "name_required");
    // (the e-mail sent again replaces the one before: only its link makes the account)
    if (sent) await pool.query("update auth_tokens set used_at = now() where purpose = 'invite' and used_at is null and data->>'claim' = $1", [request.id]);
    const token = await createAuthToken(pool, "invite", { email: contact.data.email, person: contact.data.id, data: { claim: request.id, name } });
    await queueMail(pool, contact.data.email, "claim", { url: `${config.PUBLIC_URL}/accept/?token=${encodeURIComponent(token)}`, org: org.short }, langOfCountry(org.country));
    bus?.wakeMailer();
    return { sent: true };
  });
}
