import "@fastify/cookie";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { Pool } from "pg";
import { keySeat } from "@core/account-page";
import { agenciesOn } from "@core/env";
import type { Doc, Org, Person, Request, Shipment, Ws } from "@core/types";
import { linkLive } from "@core/view";
import { isDeclared } from "@core/engine";
import { owesOriginals } from "@core/originals";
import { cancelledLinkSub } from "@core/link-words";
import type { Bi } from "../../../web/src/lib/i18n";
import { readApiKey } from "../auth/apikeys";
import { sha256hex, safeEqual } from "../auth/crypto";
import { hit, LIMITS, within } from "../auth/ratelimit";
import { ownSeat, sandboxOn, silaAdminSeat } from "../auth/sandbox";
import { COOKIE, csrfFor, readSession, type Session } from "../auth/sessions";
import type { Config } from "../config";
import { HttpError, type Caller } from "../core/execute";
import type { Viewer } from "../core/projection";
import { randomUUID } from "node:crypto";
import { deskOfKind } from "@core/policy";
import { requestDeclined, requestTakenBack, requestUntil, requestWithdrawn, rowDocId } from "@core/rows";

import { ruOf } from "../../../web/src/lib/i18n";
// Who is calling: a signed-in person in a seat, a person through one of their API keys (`Authorization: Bearer`), or a
// request link (`x-sila-link`). Writes from a session also carry the CSRF header the session's /me answer gave out; a
// key is no cookie a browser sends by itself, so it needs none.

/** The desk a company works at (policy.ts deskOfKind: the one function the rules read too). */
export const wsOfKind = (k: Org["kind"]): Ws => deskOfKind(k);
/** A company whose workspace opens: an agency's desk only where agencies are on Sila (set aside in the MVP: docs/build/MVP-PLAN.md §1). */
export const seatOpens = (o: Pick<Org, "kind">) => o.kind !== "agency" || agenciesOn();

export type Who =
  /** `key`: through an API key; `session` then stands for the key (its id `key:<id>`), and no session is behind it */
  | { kind: "seat"; caller: Caller & { kind: "seat" }; viewer: Viewer; session: Session; person: Person; org: Org; key?: { id: string; name: string; access: "read" | "act" } }
  | { kind: "link"; caller: Caller & { kind: "link" }; viewer: Viewer; requestId: string; token: string };

/**
 * The request a link token opens, while it still opens its file (linkLive): a cancelled file, a party no longer on it
 * or a bank's closed space answers 410. Null when no request has this token.
 */
export async function liveLink(pool: Pool, token: string) {
  const { rows } = await pool.query<{ id: string; state: Request["state"]; data: Pick<Request, "shipment" | "to" | "until" | "withdrawn" | "declined" | "takenBack">; file: Shipment | null }>(
    "select r.id, r.state, r.data, s.data as file from requests r left join shipments s on s.id = r.shipment where r.token_hash = $1", [sha256hex(token)]);
  const r = rows[0];
  if (!r) return null;
  // a bank whose space closed still passes on the file's eBL it holds
  const docs = r.file && requestUntil(r.data) ? r.file.checklist.map((i) => rowDocId(i)).filter((d): d is string => !!d) : [];
  const holds = docs.length > 0 && (await pool.query("select 1 from docs where id = any($1) and data->'ebl'->>'state' = 'active' and data->'ebl'->>'holder' = $2 limit 1", [docs, r.data.to])).rowCount! > 0;
  // a suspended company acts on no file: that it is suspended says more than any one file's state
  const suspended = (await pool.query("select 1 from orgs where id = $1 and data->'suspended' is not null and kind <> 'operator'", [r.data.to])).rowCount! > 0;
  if (suspended) throw new HttpError(403, "company_suspended");
  // a party that still sends the originals once the file is declared (the seller's courier under open account): its file's
  // documents, to tell what it holds (originals.ts owesOriginals)
  const fileDocs = r.file && isDeclared(r.file) ? r.file.checklist.map((i) => rowDocId(i)).filter((d): d is string => !!d) : [];
  const papers = fileDocs.length ? Object.fromEntries((await pool.query<{ id: string; data: Doc }>("select id, data from docs where id = any($1)", [fileDocs])).rows.map((x) => [x.id, x.data])) : {};
  const sends = !!r.file && fileDocs.length > 0 && owesOriginals({ docs: papers }, r.file, r.data.to);
  const live = r.file ? linkLive(r.file, { to: r.data.to, state: r.state, until: requestUntil(r.data), withdrawn: requestWithdrawn(r.data), declined: requestDeclined(r.data), takenBack: requestTakenBack(r.data) }, undefined, holds, sends) : "closed";
  // (with who cancelled it, when and why, as its page says them: link-words.ts cancelledLinkSub)
  if (live === "cancelled") {
    const imp = r.file ? (await pool.query<{ data: { short: Bi } }>("select data from orgs where id = $1", [r.file.importer])).rows[0]?.data.short : undefined;
    throw new HttpError(410, "file_cancelled", undefined, r.file ? cancelledLinkSub(imp ?? { en: "The importer", ru: "Импортер" }, r.file) : undefined);
  }
  if (live === "withdrawn") throw new HttpError(410, "link_withdrawn");
  if (live === "declined") throw new HttpError(410, "link_declined");
  if (live === "taken_back") throw new HttpError(410, "link_taken_back");
  if (live === "done") throw new HttpError(410, "link_done");
  if (live !== "live") throw new HttpError(410, "link_closed");
  return r;
}

export async function sessionOf(pool: Pool, req: FastifyRequest): Promise<Session | null> {
  return readSession(pool, req.cookies[COOKIE]);
}

/** The signed-in user with a seat chosen and the second factor given, or a link; else 401/403. */
/** The signed-in seat as the rules core reads it: its company and its person (policy.ts rules on an Actor). */
export const seatState = (w: { person: Person; org: Org }) => ({ orgs: { [w.org.id]: w.org }, people: { [w.person.id]: w.person } });

export async function who(pool: Pool, config: Config, req: FastifyRequest, opts: { write?: boolean; link?: boolean } = {}): Promise<Who> {
  const bearer = /^Bearer\s+(\S+)$/i.exec(req.headers.authorization ?? "")?.[1];
  if (bearer) return byKey(pool, req, bearer, !!opts.write);
  const linkToken = req.headers["x-sila-link"];
  if (typeof linkToken === "string" && linkToken) {
    if (opts.link === false) throw new HttpError(403, "not_from_a_link");
    // guessing at links is what's limited: an address with too many links that don't exist is held off for a while,
    // while one office working on many real links is not
    if (!(await within(pool, LIMITS.link(req.ip)))) throw new HttpError(429, "too_many_attempts");
    const r = await liveLink(pool, linkToken);
    if (!r) { await hit(pool, LIMITS.link(req.ip)); throw new HttpError(404, "link_not_found"); }
    const people = await pool.query<{ data: Person }>("select data from people where org = $1 and not \"left\" order by (data->>'admin')::boolean is not true, id", [r.data.to]);
    const person = people.rows[0]?.data;
    const actor = { org: r.data.to, person: person?.id ?? "", link: true as const };
    // who is at the keys: in a sandbox, someone signed in elsewhere (a Sila admin, or one tester playing every party on
    // one device) acts through the link and is recorded as such; outside one, someone signed in at another company (the
    // importer looking at what its supplier sees) only looks
    const s = await sessionOf(pool, req);
    const seat = s?.mfaAt && s.person && sandboxOn(config)
      ? await silaAdminSeat(pool, s.userId, s.person) ?? await ownSeat(pool, s.userId, s.person) : null;
    const admin = seat && seat.org.id !== r.data.to ? seat : null;
    if (!seat && opts.write && s?.person) {
      const at = (await pool.query<{ org: string }>("select org from people where id = $1", [s.person])).rows[0]?.org;
      if (at && at !== r.data.to) throw new HttpError(403, "preview_only");
    }
    const keys = admin ? { sandbox: { person: admin.person.id, name: admin.person.name, org: admin.org.short }, userId: s!.userId } : {};
    return { kind: "link", requestId: r.id, token: linkToken, caller: { kind: "link", requestId: r.id, shipment: r.data.shipment, actor, ...keys }, viewer: { kind: "link", org: r.data.to, shipment: r.data.shipment, request: r.id } };
  }
  const session = await sessionOf(pool, req);
  if (!session) throw new HttpError(401, "signed_out");
  if (!session.mfaAt) throw new HttpError(401, "second_factor_needed");
  if (opts.write) {
    const sent = req.headers["x-sila-csrf"];
    if (typeof sent !== "string" || !safeEqual(sent, csrfFor(config.APP_SECRET, session.id))) throw new HttpError(403, "csrf");
  }
  // Sila's admin looking at a customs or agency desk as one of its people (`x-sila-preview`, or `?preview=` where a
  // header can't be set): read-only, on the audit once a sitting
  const asked = req.headers["x-sila-preview"] ?? (req.query as { preview?: unknown } | undefined)?.preview;
  if (typeof asked === "string" && asked) return previewOf(pool, session, asked, !!opts.write);
  if (!session.person) throw new HttpError(403, "no_seat_chosen");
  const p = await pool.query<{ data: Person; user_id: string }>("select data, user_id from people where id = $1", [session.person]);
  const person = p.rows[0]?.data;
  if (!person || person.left || p.rows[0].user_id !== session.userId) throw new HttpError(403, "seat_gone");
  const o = await pool.query<{ data: Org }>("select data from orgs where id = $1", [person.org]);
  const org = o.rows[0]?.data;
  if (!org || !seatOpens(org)) throw new HttpError(403, "seat_gone");
  const ws = wsOfKind(org.kind);
  const actor = { org: org.id, person: person.id };
  return {
    kind: "seat", session, person, org,
    caller: { kind: "seat", userId: session.userId, sessionId: session.id, ws, actor },
    viewer: { kind: "seat", ws, org: org.id, person: person.id, post: person.post },
  };
}

/**
 * A person through one of their API keys (auth/apikeys.ts): the seat the key was made in, while the person is still at
 * that company and their account is open; a read-only key reads only. Keys that aren't good are limited per address.
 */
async function byKey(pool: Pool, req: FastifyRequest, token: string, write: boolean): Promise<Who> {
  if (!(await within(pool, LIMITS.apiKey(req.ip)))) throw new HttpError(429, "too_many_attempts");
  const k = await readApiKey(pool, token);
  if (!k) { await hit(pool, LIMITS.apiKey(req.ip)); throw new HttpError(401, "key_not_valid"); }
  if (write && k.access !== "act") throw new HttpError(403, "read_only_key");
  const r = (await pool.query<{ person: Person; org: Org; user_id: string; disabled: string | null }>(
    `select p.data as person, o.data as org, p.user_id, u.disabled_at as disabled from people p join orgs o on o.id = p.org
       join users u on u.id = p.user_id where p.id = $1`, [k.person])).rows[0];
  if (!r || r.person.left || r.user_id !== k.user_id || r.disabled || r.org.id !== k.org || !seatOpens(r.org)) throw new HttpError(403, "seat_gone");
  if (!keySeat(wsOfKind(r.org.kind))) throw new HttpError(403, "no_keys_for_seat");
  const { person, org } = r;
  const ws = wsOfKind(org.kind);
  const actor = { org: org.id, person: person.id };
  const session: Session = { id: `key:${k.id}`, userId: k.user_id, person: person.id, expiresAt: k.expires_at, lastSeenAt: new Date().toISOString(), idleSeconds: 0, mfaAt: k.created_at };
  return {
    kind: "seat", session, person, org, key: { id: k.id, name: k.name, access: k.access },
    caller: { kind: "seat", userId: k.user_id, sessionId: session.id, ws, actor, key: { id: k.id, name: k.name } },
    viewer: { kind: "seat", ws, org: org.id, person: person.id, post: person.post },
  };
}

// a preview is recorded once per session and desk a day: the set starts afresh each day, so it never grows past one
let previewed = new Set<string>(), previewDay = "";

/** A real officer's desk, as they see it, for Sila's admin: nothing written from it. */
async function previewOf(pool: Pool, session: Session, target: string, write: boolean): Promise<Who> {
  if (write) throw new HttpError(403, "preview_read_only");
  const admin = await silaAdminSeat(pool, session.userId);
  if (!admin) throw new HttpError(403, "sila_admins_only");
  const r = (await pool.query<{ p: Person; o: Org }>(
    `select p.data as p, o.data as o from people p join orgs o on o.id = p.org
      where p.id = $1 and not p."left" and o.data->>'kind' in ('customs', 'agency')`, [target])).rows[0];
  if (!r || !seatOpens(r.o)) throw new HttpError(404, "no_such_desk");
  const { p: person, o: org } = r;
  const day = new Date().toISOString().slice(0, 10);
  if (day !== previewDay) { previewed = new Set(); previewDay = day; }
  const key = `${session.id}|${person.id}`;
  if (!previewed.has(key)) {
    previewed.add(key);
    const id = `AU-${randomUUID()}`, at = new Date().toISOString();
    const entry = { id, at, who: { en: `${admin.person.name.en} (${admin.org.short.en})`, ru: `${ruOf(admin.person.name)} (${ruOf(admin.org.short)})` },
      what: { en: `Viewed ${org.short.en}'s desk as ${person.name.en}, read-only`, ru: `Просмотр рабочего места ${ruOf(org.short)} от имени ${ruOf(person.name)}, только чтение` }, ws: "admin", org: admin.org.id };
    await pool.query("insert into audit (id, at, org, ws, post, data) values ($1, $2, $3, 'admin', null, $4)", [id, at, admin.org.id, entry]);
  }
  const ws = wsOfKind(org.kind);
  const actor = { org: org.id, person: person.id };
  return {
    kind: "seat", session, person, org,
    caller: { kind: "seat", userId: session.userId, sessionId: session.id, ws, actor },
    viewer: { kind: "seat", ws, org: org.id, person: person.id, post: person.post },
  };
}

export function sendError(reply: FastifyReply, e: unknown) {
  if (e instanceof HttpError) return reply.code(e.status).send({ error: e.code, message: e.message, ...(e.reason ? { reason: e.reason, refused: e.refused } : {}) });
  throw e;
}
