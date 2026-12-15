import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { Pool } from "pg";
import { z } from "zod";
import { lineOf } from "@core/tariff";
import { keyHolds } from "../auth/apikeys";
import { hit, hitBy, LIMITS, lookerOf, within } from "../auth/ratelimit";
import type { Config } from "../config";
import { execute, HttpError, parseArgs, type Outcome } from "../core/execute";
import { deleteAccount } from "../auth/account-deletion";
import { isSigned, noNul, REGISTRY } from "../core/registry";
import { sandboxOn } from "../auth/sandbox";
import { awaitsVerification, canChangeEveryCompany, joinLinkOpen, mustRegister } from "@core/policy";
import { joinToken } from "../auth/join";
import { briefsSeen, capsOf, deskPosts, lookupFiles, FILES_PAGE, moreFiles, olderFiles, PAGES_MAX, postCounts, projection, projectionSince, seesBlob, type Viewer } from "../core/projection";
import type { BillingEntry, Brief, Doc, Org, Person, Shipment } from "@core/types";
import { FINANCE_ID, type Finance } from "@core/finance";
import { invoicePdf } from "../pdf/invoice";
import { blobStream, keepWithinBudget, readBlob, storeBlob } from "../core/blobs";
import { pdfThread } from "../pdf/worker";
import { reportIdOf } from "@core/filing";
import { liveLink, seatOpens, seatState, sendError, sessionOf, who, type Who } from "../http/caller";
import { admissible } from "../lib/scan";
import { PAGES_PIXELS, pngPixels } from "../lib/image";
import { addPages, splitPdf } from "../pdf/kit";
import { isWorkbook } from "../lib/workbook";
import type { Bus } from "../http/bus";
import { CHANGED_MAX, changeOf, refreshFor } from "../http/refresh";
import { KeptReads } from "../http/kept";
import { awake } from "../ops/idle";
import { removeCompanies } from "../ops/remove-companies";
import { restorePartners } from "../ops/restore-partners";
import { claimSent, createAuthToken } from "../auth/tokens";
import { bump, INVITES_DAILY } from "../mail/burst";
import { queueMail } from "../mail/outbox";
import { PDFDocument } from "pdf-lib";
import { systemCaller } from "../core/execute";
import { OPERATOR } from "@core/gov";
import { POSTS } from "@core/catalog";
import { storageFull } from "../ops/storage";
import { declarationOf } from "@core/engine";

import { ruOf } from "../../../web/src/lib/i18n";
// The product's API: the viewer's state, every change as a command, live notice of changes, uploads, and Russia's
// tariff for look-ups.

const MAX_UPLOAD = 25 * 1024 * 1024;
/** upload bodies held at once, by the size each declares: two of the largest (each is held whole while it is checked) */
const HELD_MAX = 2 * MAX_UPLOAD;
let held = 0;
/** Room for `n` bytes in the memory uploads, joined pages and split parts share: its release, or busy past what it takes. */
function take(n: number): () => void {
  if (held + n > HELD_MAX) throw new HttpError(503, "busy", "Sila is busy for a moment. Try again.");
  held += n;
  let gone = false;
  return () => { if (!gone) { gone = true; held -= n; } };
}
/** live streams open, by session or link: each one's end, oldest first */
const streams = new Map<string, (() => void)[]>();
/** downloads under way */
let downloads = 0;
/** state reads under way, by viewer and what they ask */
const reading = new Map<string, ReturnType<typeof projectionSince>>();
export function apiRoutes(app: FastifyInstance, pool: Pool, config: Config, bus: Bus, interop = false) {
  // whole reads kept for a company's desk until it hears of a change (http/kept.ts)
  const kept = new KeptReads(bus);
  app.addHook("onClose", async () => { kept.stop(); await pdfs.stop(); });
  // stopping: the live streams end first (a browser reconnects to the next server), or closing waits on them for ever
  app.addHook("preClose", (done) => { for (const ends of [...streams.values()]) for (const end of [...ends]) end(); done(); });
  // the web build served, read once: the build id every page of it carries (a page compares its own, so one restored
  // from a phone's cache after a deploy knows it is old); a build without one, by its page's fingerprint
  // (read again when the page changes under a running server: a web build put in place on its own)
  let web: string | null | undefined, webAt = 0;
  const webBuild = () => {
    const file = config.WEB_ROOT ? path.join(path.resolve(config.WEB_ROOT), "index.html") : null;
    const at = file ? (() => { try { return fs.statSync(file).mtimeMs; } catch { return 0; } })() : 0;
    if (web === undefined || at !== webAt) {
      webAt = at;
      try {
        const html = file ? fs.readFileSync(file, "utf8") : null;
        web = html === null ? null : (html.match(/\\"b\\":\\"([\w-]+)\\"/)?.[1] ?? createHash("sha256").update(html).digest("hex").slice(0, 16));
      } catch { web = null; }
    }
    return web;
  };
  const route = (method: "GET" | "POST", url: string, handler: (req: FastifyRequest, reply: FastifyReply) => Promise<unknown>, opts: { bodyLimit?: number } = {}) =>
    app.route({ method, url, ...opts, handler: async (req, reply) => { try { return await handler(req, reply); } catch (e) { return sendError(reply, e); } } });
  const uploader = (w: Who) => (w.kind === "seat" ? `user:${w.session.userId}` : `link:${w.requestId}`);
  // the PDFs Sila makes from a file's documents, on a thread of their own (DR-09), with Sila's seal when a key and
  // certificate are set (SEAL_KEY, SEAL_CERT); without, unsealed
  const pdfs = pdfThread({ SEAL_KEY: config.SEAL_KEY, SEAL_CERT: config.SEAL_CERT, SEAL_PASSPHRASE: config.SEAL_PASSPHRASE, SEAL_NAME: config.SEAL_NAME, TARIFF_FILE: config.TARIFF_FILE });
  /**
   * A PDF Sila makes from many files (a bank set, a filing package): one built at a time, a second request for the
   * same one waiting for it, and none from more than the server can hold at once.
   */
  const builds = new Map<string, Promise<string>>();
  let queue: Promise<unknown> = Promise.resolve();
  const building = (key: string, make: () => Promise<string>) => {
    let b = builds.get(key);
    if (!b) {
      b = queue.then(make, make).finally(() => builds.delete(key));
      queue = b.catch(() => undefined);
      builds.set(key, b);
    }
    return b;
  };
  const JOIN_BYTES = 150 * 1024 * 1024;
  const joinable = async (docs: string[]) => {
    const n = Number((await pool.query<{ n: string }>("select coalesce(sum(b.size), 0) as n from docs d join blobs b on b.sha256 = d.blob where d.id = any($1)", [docs])).rows[0].n);
    if (n > JOIN_BYTES) throw new HttpError(413, "too_large", "These documents are too large to join into one PDF. Download them one by one.");
  };
  /** A PDF Sila keeps, streamed to whoever may have it. */
  const servePdf = async (reply: FastifyReply, sha: string, name: string) => {
    const meta = (await pool.query<{ size: number }>("select size from blobs where sha256 = $1", [sha])).rows[0];
    if (!meta) throw new HttpError(404, "not_found");
    reply.header("content-type", "application/pdf").header("content-disposition", `attachment; filename="${name}"`).header("content-length", String(meta.size))
      .header("cache-control", "private, no-store").header("x-content-type-options", "nosniff").header("x-sila-sha256", sha);
    return reply.send(blobStream(pool, sha));
  };

  // the database is asked only while Sila is awake: the host's checks every few seconds don't keep it from sleeping
  // it also names the web build served (a page opened before a deploy loads again: web/src/lib/live/fresh.ts)
  route("GET", "/api/health", async (_req, reply) => {
    if (awake()) await pool.query("select 1");
    reply.header("cache-control", "no-store");
    return { ok: true, ...(config.SOURCE_COMMIT ? { commit: config.SOURCE_COMMIT.slice(0, 8) } : {}), ...(webBuild() ? { web: webBuild() } : {}) };
  });

  // the customs and agency desks Sila's admin may view as their people, read-only (http/caller.ts, previewOf)
  route("GET", "/api/preview/desks", async (req) => {
    const w = await who(pool, config, req);
    if (w.kind !== "seat" || w.viewer.kind !== "seat" || w.viewer.ws !== "admin") throw new HttpError(403, "sila_admins_only");
    const rows = (await pool.query<{ p: Person; o: Org }>(
      `select p.data as p, o.data as o from people p join orgs o on o.id = p.org
        where not p."left" and o.data->>'kind' in ('customs', 'agency') order by o.id, p.id`)).rows;
    // (an agency's desk only where agencies are on Sila: set aside in the MVP)
    const orgs = [...new Map(rows.map((r) => [r.o.id, r.o])).values()].filter(seatOpens);
    return { desks: orgs.map((o) => ({ org: { id: o.id, name: o.name, short: o.short, kind: o.kind },
      people: rows.filter((r) => r.o.id === o.id).map(({ p }) => ({ id: p.id, name: p.name, role: p.role, post: p.post ?? null, admin: !!p.admin })) })) };
  });

  // Sila's admin takes companies out for good, test companies made up on a deployment with real ones
  // (ops/remove-companies.ts): `preview` says what would go and changes nothing
  route("POST", "/api/admin/companies/remove", async (req) => {
    const w = await who(pool, config, req, { write: true });
    if (w.kind !== "seat" || w.viewer.kind !== "seat" || w.viewer.ws !== "admin" || !canChangeEveryCompany(seatState(w), w.caller.actor)) throw new HttpError(403, "sila_admins_only");
    const b = z.object({ orgs: z.array(z.string().max(60)).min(1).max(100), preview: z.boolean() }).strict().safeParse(req.body);
    if (!b.success) throw new HttpError(422, "invalid");
    const r = await removeCompanies(pool, config, { orgs: b.data.orgs, by: w.caller.actor, preview: b.data.preview || undefined });
    if (r.anomalies.length) return { ...r, refused: "tied_to_other_companies" };
    if (!b.data.preview) {
      const id = `AU-${randomUUID()}`, at = new Date().toISOString(), names = r.orgs.map((o) => o.name).join(", ");
      const entry = { id, at, who: { en: `${w.person.name.en} (${w.org.short.en})`, ru: `${ruOf(w.person.name)} (${ruOf(w.org.short)})` },
        what: { en: `Removed for good: ${names}`, ru: `Удалено окончательно: ${names}` }, ws: "admin", org: w.org.id };
      await pool.query("insert into audit (id, at, org, ws, post, data) values ($1, $2, $3, 'admin', null, $4)", [id, at, w.org.id, entry]);
      bus.publish({ orgs: r.orgs.map((o) => o.id), shipments: [...r.files, ...r.released] });
    }
    return r;
  });

  // Sila's admin deletes someone's account at their request (auth/account-deletion.ts): every seat the account holds,
  // or the one seat of someone invited who never signed in
  route("POST", "/api/admin/people/delete", async (req) => {
    const w = await who(pool, config, req, { write: true });
    if (w.kind !== "seat" || w.viewer.kind !== "seat" || w.viewer.ws !== "admin" || w.caller.kind !== "seat" || !canChangeEveryCompany(seatState(w), w.caller.actor)) throw new HttpError(403, "sila_admins_only");
    const b = z.object({ person: z.string().max(60), reason: z.string().trim().min(1).max(500) }).strict().safeParse(req.body);
    if (!b.success) throw new HttpError(422, "invalid");
    const p = (await pool.query<{ user_id: string | null }>(`select user_id from people where id = $1 and not "left"`, [b.data.person])).rows[0];
    if (!p) throw new HttpError(404, "not_found");
    const heard = (o: Outcome) => { if (o.changed) bus.publish(changeOf(o)); };
    if (p.user_id) await deleteAccount(pool, config, p.user_id, { userId: w.caller.userId, sessionId: w.caller.sessionId, ...w.caller.actor, reason: b.data.reason }, heard);
    else heard(await execute(pool, w.caller, "deleteAccountOf", [b.data.person, b.data.reason], `delete-account:${b.data.person}`, { publicUrl: config.PUBLIC_URL, config }));
    return { ok: true };
  });

  // Sila's admin finds again the companies each company worked with on files since deleted or cleared
  // (ops/restore-partners.ts), each change recorded in the ledger: `preview` says what would be added and changes nothing
  route("POST", "/api/admin/partners/restore", async (req) => {
    const w = await who(pool, config, req, { write: true });
    if (w.kind !== "seat" || w.viewer.kind !== "seat" || w.viewer.ws !== "admin" || !canChangeEveryCompany(seatState(w), w.caller.actor)) throw new HttpError(403, "sila_admins_only");
    const b = z.object({ preview: z.boolean() }).strict().safeParse(req.body);
    if (!b.success) throw new HttpError(422, "invalid");
    const r = await restorePartners(pool, { by: w.caller.actor, preview: b.data.preview || undefined });
    if (!b.data.preview && r.orgs.length) {
      const id = `AU-${randomUUID()}`, at = new Date().toISOString(), n = r.orgs.length;
      const entry = { id, at, who: { en: `${w.person.name.en} (${w.org.short.en})`, ru: `${ruOf(w.person.name)} (${ruOf(w.org.short)})` },
        what: { en: `Restored the companies ${n} companies worked with on files since cleared`, ru: `Восстановлены компании, с которыми ${n} компаний работали по досье, закрытым с тех пор` }, ws: "admin", org: w.org.id };
      await pool.query("insert into audit (id, at, org, ws, post, data) values ($1, $2, $3, 'admin', null, $4)", [id, at, w.org.id, entry]);
      bus.publish({ orgs: r.orgs.map((o) => o.id), shipments: [] });
    }
    return r;
  });

  // the viewer's state: its current files, plus particular older ones (?files=a,b) or the whole history (?history=1);
  // or a change's files alone (?only=a,b, none: its lists alone) with what its lists gained since a read (?since=cursor)
  route("GET", "/api/state", async (req, reply) => {
    const w = await who(pool, config, req);
    const q = z.object({ files: z.string().max(2000).optional(), history: z.enum(["1"]).optional(), only: z.string().max(1000).optional(),
      since: z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{1,6})?Z$/).optional(), posts: z.string().max(400).optional(), pages: z.coerce.number().int().min(1).max(PAGES_MAX).optional() }).safeParse(req.query);
    const ids = (x?: string, n = 100) => (x ?? "").split(",").map((y) => y.trim()).filter((y) => /^[A-Za-z0-9-]{1,40}$/.test(y)).slice(0, n);
    const files = ids(q.success ? q.data.files : undefined);
    const history = q.success && q.data.history === "1";
    // a change's files alone, for a screen that holds the rest (core merge.ts)
    const only = q.success && q.data.only !== undefined ? ids(q.data.only, CHANGED_MAX) : undefined;
    const since = only && q.success ? q.data.since : undefined;
    // a customs or agency desk: the posts its desk shows (core projection.ts, deskPosts)
    const posts = q.success && q.data.posts ? q.data.posts.split(",").filter((p) => p === "all" || Object.hasOwn(POSTS, p)) : undefined;
    // a whole read carries pages of files, a page unless more are asked for (core projection.ts, FILES_PAGE: AR-03)
    const upTo = only ? undefined : FILES_PAGE * ((q.success && q.data.pages) || 1);
    if (!(await hit(pool, LIMITS.state(uploader(w))))) throw new HttpError(429, "too_many_attempts");
    // and to the server's work the reads cost, counted once each is done (AR-06)
    if (!(await within(pool, LIMITS.stateWork(uploader(w))))) throw new HttpError(429, "too_many_attempts");
    // the same read asked again while it runs (several tabs, a burst of changes) waits for the one under way
    // (only the same seat's, through the same session or key: one login at two seats reads two states, SEC-24)
    const key = `${w.kind === "seat" ? (w.key ? `key:${w.key.id}` : `s:${w.session.id}`) : `l:${w.requestId}`}|${JSON.stringify(w.viewer)}|${files.join(",")}|${history ? 1 : 0}|${only?.join(",") ?? "*"}|${since ?? ""}|${posts?.join(",") ?? ""}|${upTo ?? 0}`;
    let run = reading.get(key), began = 0;
    if (!run) { began = Date.now(); run = kept.read(pool, w.viewer, { files, history, only, since, posts, upTo }).finally(() => reading.delete(key)); reading.set(key, run); }
    const { st, cursor } = await run;
    // (charged to the read that ran it, not to those that waited for it)
    if (began) await hitBy(pool, LIMITS.stateWork(uploader(w)), Math.max(1, Date.now() - began));
    reply.header("cache-control", "no-store");
    return {
      state: st, viewer: w.viewer, cursor, ...(only ? { only, ...(since ? { caps: capsOf(w.viewer) } : {}) } : { older: history ? 0 : await olderFiles(pool, w.viewer, { posts }), more: await moreFiles(pool, w.viewer, { history, posts, upTo }) }), sandbox: sandboxOn(config) || undefined, ...(config.EBL === "off" ? { ebl: false } : {}),
      // a customs or agency desk: the posts read ("all": every one), and the open files at each, for its location picker
      ...(!only && w.viewer.kind === "seat" && (w.viewer.ws === "customs" || w.viewer.ws === "agency")
        ? { posts: deskPosts(w.viewer, { posts }) ?? "all", postCounts: await postCounts(pool, w.viewer) } : {}),
      // a link's party the file's eBL passes through registers first: decided on the whole file, which its own view of
      // it doesn't show (another's draft bill, documents not released to it)
      register: w.kind === "link" ? (await registerFirst(pool, w.caller.shipment, w.caller.actor.org)) || undefined : undefined,
      // the account e-mail this link's party asked for, still to be used: its page says to check the inbox, not to register again
      claimSent: w.kind === "link" ? (await claimSent(pool, w.requestId)) ?? undefined : undefined,
      me: w.kind === "seat" ? { org: w.org.id, person: w.person.id } : { org: w.caller.actor.org, person: w.caller.actor.person, link: true },
    };
  });

  // a number looked up on a customs or agency desk: the files carrying it that the desk may read, at any post (core
  // projection.ts, lookupFiles); the screen then asks for them by name
  route("GET", "/api/lookup", async (req, reply) => {
    const w = await who(pool, config, req);
    if (w.viewer.kind !== "seat" || (w.viewer.ws !== "customs" && w.viewer.ws !== "agency")) throw new HttpError(404, "not_found");
    const q = z.object({ q: z.string().min(1).max(100) }).safeParse(req.query);
    if (!q.success) throw new HttpError(422, "invalid");
    if (!(await hit(pool, LIMITS.state(uploader(w))))) throw new HttpError(429, "too_many_attempts");
    reply.header("cache-control", "no-store");
    return { files: await lookupFiles(pool, w.viewer, q.data.q) };
  });

  // what a caller may send (docs/API.md): each command's arguments as JSON Schema, whether a request link may send it,
  // which desks may, and whether it takes its person's signature in Sila (never a key's)
  let catalogue: unknown[] | undefined;
  route("GET", "/api/commands", async (req, reply) => {
    await who(pool, config, req);
    catalogue ??= Object.entries(REGISTRY).filter(([, s]) => s && !s.system).map(([name, s]) => ({
      name, signed: isSigned(name), link: !!s!.link, desks: s!.ws ?? null, args: z.toJSONSchema(s!.args, { unrepresentable: "any", io: "input" }),
    }));
    reply.header("cache-control", "private, max-age=300");
    return { commands: catalogue };
  });

  route("POST", "/api/commands/:name", async (req) => {
    const w = await who(pool, config, req, { write: true });
    if (!(await hit(pool, LIMITS.commands(uploader(w))))) throw new HttpError(429, "too_many_attempts");
    const b = z.object({ args: z.array(z.unknown()).max(12), key: z.string().min(8).max(100), signature: z.string().uuid().optional() }).safeParse(req.body);
    if (!b.success) throw new HttpError(422, "invalid", "body is { args: [...], key, signature? }");
    if (!(await hitBy(pool, LIMITS.commandBytes(uploader(w)), Buffer.byteLength(JSON.stringify(b.data.args))))) throw new HttpError(429, "too_many_attempts");
    const { name, args } = parseArgs((req.params as { name: string }).name, b.data.args, w.caller);
    // a file's dates change a few times as a shipment moves, not hundreds of times an hour
    if (name === "updateDates" && !(await hit(pool, LIMITS.fileDates(String(args[0]))))) throw new HttpError(429, "too_many_attempts");
    // an uploaded file named in a command must be one this caller uploaded
    if (name === "submitDocument" || name === "addDocument" || name === "renewPaper" || name === "addPaper" || name === "giveKyb") {
      // the file's place among the arguments (a supplier's verification carries its bank's letter too)
      const at = name === "submitDocument" || name === "addDocument" ? [2] : name === "giveKyb" ? [1, 2] : [1];
      for (const f of at.map((i) => args[i] as { sha256?: string } | undefined)) if (f?.sha256) {
        const r = await pool.query("select 1 from blob_uploads where sha256 = $1 and by = $2 union all select 1 from blobs where sha256 = $1 and created_by = $2 limit 1", [f.sha256, uploader(w)]);
        if (!r.rowCount) throw new HttpError(422, "unknown_file");
      }
    }
    // an eBL goes only to a platform (or a carrier) Sila is connected to
    if (name === "sendEblAway" || name === "surrenderElsewhere") {
      const platform = name === "sendEblAway" ? (args[2] as { platform: string }).platform.toUpperCase()
        : (await pool.query<{ p: string }>("select data->'ebl'->'dcsa'->'carrier'->>'platform' as p from docs where id = $1", [args[1]])).rows[0]?.p;
      const ok = interop && platform && (await pool.query("select 1 from dcsa_partners where kind = 'platform' and platform = $1 and base_url is not null and outbound_sealed is not null", [platform])).rowCount;
      if (!ok) throw new HttpError(422, "unknown_platform", "Sila isn't connected to that platform");
    }
    if (name === "askSurrender") {
      const ok = interop && (await pool.query("select 1 from docs d join dcsa_partners p on p.kind = 'carrier' and p.org = d.data->'ebl'->>'carrier' and p.base_url is not null and p.outbound_sealed is not null where d.id = $1", [args[1]])).rowCount;
      if (!ok) throw new HttpError(422, "unknown_carrier", "Sila can't reach this eBL's carrier");
    }
    // a consequential act goes only with the signature made for it, and that is made by its person in Sila
    if (isSigned(name) && w.kind === "seat" && w.key) throw new HttpError(403, "sign_in_sila", "An act that needs your signature is signed in Sila, not through an API key");
    if (isSigned(name) && !b.data.signature) throw new HttpError(428, "signature_required", "sign the act first");
    const out = await execute(pool, w.caller, name, args, b.data.key, { publicUrl: config.PUBLIC_URL, signature: isSigned(name) ? b.data.signature : undefined, sent: noNul(b.data.args) as unknown[], config });
    // (a quiet change, something read or marked, goes to the reads kept, not to the screens)
    if (out.changed) bus.publish({ ...changeOf(out), ...(out.quiet ? { quiet: true } : {}) });
    // a supplier verified from a link changed only the link's file: Sila carries where it stands to its other files
    if (name === "giveKyb" && w.caller.kind === "link" && out.changed && !out.replay) {
      const carried = await execute(pool, { kind: "system", actor: { org: w.caller.actor.org, person: w.caller.actor.person } }, "kybCarried", [w.caller.actor.org], `kyb-carried:${b.data.key}`, { publicUrl: config.PUBLIC_URL });
      if (carried.changed) bus.publish(changeOf(carried));
    }
    if (out.mails.length || (["sendEblAway", "surrenderElsewhere", "askSurrender"].includes(name) && out.changed)) bus.wakeMailer();
    // what changed may be a party Sila checks (named, invited, its papers or details given): its checks run now
    if (out.changed && !out.replay) bus.wakeChecks();
    return { result: out.result, changed: out.changed, replay: !!out.replay, refresh: out.changed ? await refreshFor(pool, w.viewer, changeOf(out)) : { none: true } };
  });

  // a company invited to register, its link for the inviter to pass on themselves (copied, or through the device's share
  // sheet): the same one-time invitation Sila e-mails, while it waits; whoever registers from it still confirms their own
  // e-mail
  route("POST", "/api/invitations/:org/link", async (req) => {
    const w = await who(pool, config, req, { write: true, link: false });
    if (w.kind !== "seat") throw new HttpError(403, "not_from_a_link");
    // the gates every command has: a suspended company or one Sila hasn't verified invites no one
    if (w.org.suspended && w.org.kind !== "operator") throw new HttpError(403, "company_suspended");
    if (awaitsVerification({ orgs: { [w.org.id]: w.org } }, w.org.id)) throw new HttpError(403, "not_verified");
    if (!(await hit(pool, LIMITS.commands(uploader(w))))) throw new HttpError(429, "too_many_attempts");
    const org = (req.params as { org: string }).org;
    // invited, its appointment unsigned or signed as it was invited (by e-mail alone). A brokerage invited by more than
    // one importer is one record: its link then goes only to its own mailbox, in Sila's e-mail, never to one importer to
    // pass on (who could register as the brokerage another importer invited)
    const { rows } = await pool.query<{ email: string }>(
      `select o.email from orgs o join mandates m on m.data->>'state' in ('pending', 'requested')
         and ((m.importer = o.id and m.broker = $2 and m.data->>'invitedBy' = $2)
           or (m.broker = o.id and m.importer = $2 and not exists (select 1 from mandates x where x.broker = o.id and x.importer <> $2 and x.data->>'state' <> 'ended')))
       where o.id = $1 and not o.member and o.email is not null limit 1`, [org, w.org.id]);
    if (!rows[0]) throw new HttpError(404, "not_found");
    // one live copied link per invitee, besides the one Sila e-mailed; who made it is kept with it
    await pool.query("update auth_tokens set used_at = now() where purpose = 'client-invite' and used_at is null and data->>'org' = $1 and data->>'via' = 'link'", [org]);
    const token = await createAuthToken(pool, "client-invite", { email: rows[0].email, data: { org, via: "link", by: w.person.id, from: w.org.id } });
    return { url: `${config.PUBLIC_URL}/register/?invite=${encodeURIComponent(token)}` };
  });

  // someone at customs copying the link they made for colleagues to ask to join (actions.ts openJoinLink): made again
  // from the link's id whenever it's asked for (auth/join.ts), never stored
  const ownLink = (w: Awaited<ReturnType<typeof who>>) => {
    if (w.kind !== "seat" || w.org.kind !== "customs" || w.person.left) throw new HttpError(403, "not_customs");
    const l = w.org.joins?.links.find((x) => x.by === w.person.id && joinLinkOpen(x));
    if (!l) throw new HttpError(404, "no_link");
    return { w, l };
  };
  route("GET", "/api/customs/join-link", async (req) => {
    const { l } = ownLink(await who(pool, config, req));
    return { id: l.id, url: `${config.PUBLIC_URL}/join/?t=${encodeURIComponent(joinToken(config.APP_SECRET, l.id))}`, until: l.until, domain: l.domain ?? null };
  });

  // ...and e-mailing it to addresses they give: each gets its own link with the address on it, so the person only gives
  // a name; the ask still waits for a head's approval. At the link's domain only, when it has one; nobody already at
  // customs or already asking; within customs' invitations for the day
  route("POST", "/api/customs/join-link/send", async (req) => {
    const { w, l } = ownLink(await who(pool, config, req, { write: true }));
    if (w.kind !== "seat") throw new HttpError(403, "not_customs");
    const b = z.object({ emails: z.array(z.string().trim().toLowerCase().email().max(254)).min(1).max(20), lang: z.enum(["en", "ru"]).optional() }).strict().safeParse(req.body);
    if (!b.success) throw new HttpError(422, "invalid");
    const taken = new Set((await pool.query<{ e: string }>(`select lower(data->>'email') as e from people where org = $1 and not "left"`, [w.org.id])).rows.map((r) => r.e));
    const asking = new Set((await pool.query<{ e: string }>(`select lower(x->>'email') as e from orgs, jsonb_array_elements(coalesce(data->'joins'->'asks', '[]'::jsonb)) x where id = $1 and x->'decided' is null`, [w.org.id])).rows.map((r) => r.e));
    const sent: string[] = [], skipped: { email: string; why: string }[] = [];
    for (const email of [...new Set(b.data.emails)]) {
      if (l.domain && !email.endsWith(`@${l.domain}`)) { skipped.push({ email, why: "join_domain_only" }); continue; }
      if (taken.has(email)) { skipped.push({ email, why: "already_on_team" }); continue; }
      if (asking.has(email)) { skipped.push({ email, why: "join_waiting" }); continue; }
      if ((await bump(pool as never, `invite:${w.org.id}`, 86_400)) > INVITES_DAILY.verified) { skipped.push({ email, why: "too_many_invitations" }); continue; }
      const token = await createAuthToken(pool, "join-invite", { email, data: { link: l.id, email, by: w.person.id } });
      await queueMail(pool, email, "joinInvite", { url: `${config.PUBLIC_URL}/join/?invite=${encodeURIComponent(token)}`, org: w.org.short, by: w.person.name }, b.data.lang ?? "ru");
      sent.push(email);
    }
    if (sent.length) bus.wakeMailer();
    return { sent, skipped };
  });

  // live notice of changes: the screen refetches its state when something it shows changed
  // a few streams for each session or link (a browser opens one a tab), each dropped when it stops reading, ended when
  // its session or link no longer holds, and renewed every hour (the browser reconnects, through who() again). A page
  // left behind can hold its stream until the next beat finds it gone: past the few, the oldest one ends, never the new
  route("GET", "/api/events", async (req, reply) => {
    const w = await who(pool, config, req);
    const key = w.kind === "seat" ? `s:${w.session.id}` : `l:${w.requestId}`;
    const open = streams.get(key) ?? [];
    while (open.length >= 8) open.shift()!();
    reply.hijack();
    const res = reply.raw;
    res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store", connection: "keep-alive", "x-accel-buffering": "no" });
    const send = (x: string) => { if (res.writableLength > 64 * 1024) res.destroy(); else res.write(x); };
    send(": connected\n\n");
    // that something it shows changed, and which of its files: those alone are fetched again (or everything, refresh)
    const off = bus.subscribe(w.viewer, (e) => { void refreshFor(pool, w.viewer, e).then((r) => { if (!closed) send(`event: changed\ndata: ${JSON.stringify(r)}\n\n`); }); });
    // still signed in (read without touching the session), or the link still there
    const holds = async () => (w.kind === "seat" && w.key ? keyHolds(pool, w.key.id) : w.kind === "seat"
      ? (await pool.query(`select 1 from sessions s join people p on p.id = s.person and not p."left" where s.id = $1 and s.expires_at > now() and s.last_seen_at + make_interval(secs => s.idle_seconds) > now()`, [w.session.id])).rowCount
      : await liveLink(pool, w.token).then((r) => !!r, () => false));
    const beat = setInterval(() => { void holds().then((ok) => (ok ? send(": beat\n\n") : res.end()), () => send(": beat\n\n")); }, 25_000);
    const life = setTimeout(() => res.end(), 60 * 60_000);
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true; clearInterval(beat); clearTimeout(life); off();
      const left = (streams.get(key) ?? []).filter((x) => x !== end);
      if (left.length) streams.set(key, left); else streams.delete(key);
    };
    const end = () => { close(); res.end(); };
    streams.set(key, [...(streams.get(key) ?? []), end]);
    req.raw.on("close", close); res.on("close", close);
  });

  // ---------------------------------------------------------------- uploads

  // uploads have a corner of their own: whoever uploads is known, and within their limits, before the body is read
  // (anywhere else a file's bytes are no body at all)
  void app.register(async (up) => {
    up.addContentTypeParser(["application/pdf", "image/png", "image/jpeg", "image/tiff", "image/webp", "application/octet-stream"], { parseAs: "buffer", bodyLimit: MAX_UPLOAD }, (_req, body, done) => done(null, body));
    // (a file of another type, as its browser names it, an Excel or HEIC file: its bytes say what it is, and the sender is
    // told what to do with it, not given a technical error: QA RD-01)
    up.addContentTypeParser("*", { parseAs: "buffer", bodyLimit: MAX_UPLOAD }, (_req, body, done) => done(null, body));
    const known = new WeakMap<FastifyRequest, Who>(), holding = new WeakMap<FastifyRequest, () => void>();
    up.addHook("onRequest", async (req, reply) => {
      try {
        const w = await who(pool, config, req, { write: true });
        if (!(await hit(pool, LIMITS.upload(uploader(w))))) throw new HttpError(429, "too_many_attempts");
        // the bodies held at once stay within what the server's memory takes: past that, a moment's wait
        holding.set(req, take(Math.min(Number(req.headers["content-length"]) || MAX_UPLOAD, MAX_UPLOAD)));
        known.set(req, w);
      } catch (e) { return sendError(reply, e); }
    });
    // the room a body took is free once its answer has gone, or its sender has gone
    const free = async (req: FastifyRequest) => { holding.get(req)?.(); holding.delete(req); };
    up.addHook("onResponse", free);
    up.addHook("onRequestAbort", free);
    up.route({ method: "POST", url: "/api/blobs", bodyLimit: MAX_UPLOAD, handler: async (req, reply) => { try {
    const w = known.get(req)!;
    const buf = req.body as Buffer;
    if (!Buffer.isBuffer(buf) || !buf.length) throw new HttpError(422, "empty_file");
    // a document is a page to read: one that runs code, starts a program or carries other files is refused
    const ok = await admissible(buf, config.CLAMAV, true);
    if (!ok.ok) {
      if (ok.code === "infected") req.log.warn({ signature: ok.signature, by: uploader(w) }, "upload refused by the antivirus");
      throw new HttpError(ok.status, ok.code, ok.message);
    }
    const mime = ok.mime;
    const sha = createHash("sha256").update(buf).digest("hex");
    // the database nearly full: uploads stop short of it, so every other change still writes (ops/storage.ts)
    if (await storageFull(pool, config.STORAGE_LIMIT_MB, buf.length)) {
      req.log.error({ limitMb: config.STORAGE_LIMIT_MB }, "storage nearly full: uploads stopped");
      throw new HttpError(507, "storage_full", "Sila can't keep more files for now. Try again later, or write to team@sila.example.");
    }
    await keepWithinBudget(pool, uploader(w), w.kind, [{ sha256: sha, bytes: buf, mime }]);
    reply.code(201);
    return { sha256: sha, size: buf.length, mime };
    } catch (e) { return sendError(reply, e); } } });
  });

  // a paper document photographed page by page (on a phone): its photos, uploaded each as above, joined into one PDF in
  // the order given, a page each at A4 width, kept as the document's file
  route("POST", "/api/blobs/pages", async (req, reply) => {
    const w = await who(pool, config, req, { write: true });
    if (!(await hit(pool, LIMITS.upload(uploader(w))))) throw new HttpError(429, "too_many_attempts");
    const b = z.object({ pages: z.array(z.string().regex(/^[0-9a-f]{64}$/)).min(2).max(30) }).safeParse(req.body);
    if (!b.success) throw new HttpError(422, "invalid", "body is { pages: [sha256, ...] }, 2 to 30 photos or PDFs");
    // what the pages are and come to, known before any is read: the caller's own uploads, photos or PDFs, 25 MB together
    const meta = new Map((await pool.query<{ sha256: string; size: number; mime: string }>(
      "select b.sha256, b.size, b.mime from blobs b join blob_uploads u on u.sha256 = b.sha256 and u.by = $2 where b.sha256 = any($1)", [b.data.pages, uploader(w)])).rows.map((r) => [r.sha256, r]));
    if (meta.size !== new Set(b.data.pages).size) throw new HttpError(422, "unknown_file");
    if ([...meta.values()].some((m) => m.mime !== "image/jpeg" && m.mime !== "image/png" && m.mime !== "application/pdf")) throw new HttpError(415, "unsupported_file", "Photos as JPEG or PNG, or PDFs");
    const total = b.data.pages.reduce((n, sha) => n + Number(meta.get(sha)!.size), 0);
    if (total > MAX_UPLOAD) throw new HttpError(413, "too_large", "The pages come to more than 25 MB together");
    // the photos are held while the PDF is made of them: within the room the uploads coming in share
    const release = take(total);
    try {
      const pdf = await PDFDocument.create();
      const files: { sha: string; bytes: Buffer; mime: string }[] = [];
      for (const sha of new Set(b.data.pages)) {
        const f = await readBlob(pool, sha);
        if (!f) throw new HttpError(422, "unknown_file");
        files.push({ sha, ...f });
      }
      // their pixels, from their headers, before any is decoded (SEC-21)
      if (pngPixels(b.data.pages.map((sha) => files.find((f) => f.sha === sha)!)) > PAGES_PIXELS) throw new HttpError(413, "too_large", "The photos are too large together. Save them as JPEG, or smaller.");
      const why = { image_too_large: "This photo is too large to take. Save it as a JPEG, or smaller.", unreadable_image: "A photo can't be read as an image. Take it again, or upload it as it is.",
        unreadable_pdf: "A PDF can't be opened to join it. Upload it on its own." };
      for (const sha of b.data.pages) {
        const no = await addPages(pdf, files.find((x) => x.sha === sha)!);
        if (no) throw new HttpError(422, no, why[no]);
      }
      const saved = await pdf.save();
      const bytes = Buffer.from(saved.buffer, saved.byteOffset, saved.byteLength);
      if (bytes.length > MAX_UPLOAD) throw new HttpError(413, "too_large", "The pages come to more than 25 MB together");
      if (await storageFull(pool, config.STORAGE_LIMIT_MB, bytes.length)) throw new HttpError(507, "storage_full", "Sila can't keep more files for now. Try again later, or write to team@sila.example.");
      const sha = createHash("sha256").update(bytes).digest("hex");
      await keepWithinBudget(pool, uploader(w), w.kind, [{ sha256: sha, bytes, mime: "application/pdf" }]);
      reply.code(201);
      return { sha256: sha, size: bytes.length, mime: "application/pdf" };
    } finally { release(); }
  });

  // a combined PDF the sender confirmed the split of (the reader proposes it: reader.ts forForm `split`): each range of its
  // pages kept as a file of its own, for the document's row (QA RD-08)
  route("POST", "/api/blobs/split", async (req, reply) => {
    const w = await who(pool, config, req, { write: true });
    if (!(await hit(pool, LIMITS.upload(uploader(w))))) throw new HttpError(429, "too_many_attempts");
    const b = z.object({ sha256: z.string().regex(/^[0-9a-f]{64}$/), parts: z.array(z.object({ from: z.number().int().min(1), to: z.number().int().min(1) })).min(2).max(30) }).safeParse(req.body);
    if (!b.success) throw new HttpError(422, "invalid", "body is { sha256, parts: [{ from, to }, ...] }, 2 to 30 page ranges");
    const own = (await pool.query("select 1 from blob_uploads where sha256 = $1 and by = $2", [b.data.sha256, uploader(w)])).rowCount;
    const src = own ? await readBlob(pool, b.data.sha256) : null;
    if (!src || src.mime !== "application/pdf") throw new HttpError(422, "unknown_file");
    // the source is held, read, while its parts are made one at a time, each taking its room in the memory uploads share
    // before the next: a part over 25 MB, or parts together past that room, are refused (audit 14.12, SR-03)
    const releases = [take(src.bytes.length * 2)];
    let mine = src.bytes.length * 2, tooLarge = false;
    try {
      const cut = await splitPdf(src.bytes, b.data.parts, (n) => {
        if (n > MAX_UPLOAD || mine + n > HELD_MAX) { tooLarge = true; return false; }
        if (held + n > HELD_MAX) return false;
        releases.push(take(n)); mine += n;
        return true;
      });
      if (cut === "no_room") throw tooLarge ? new HttpError(413, "too_large", "The parts come to more than Sila takes at once. Split the file into fewer pages per part, or upload them on their own.")
        : new HttpError(503, "busy", "Sila is busy for a moment. Try again.");
      if (!cut) throw new HttpError(422, "unreadable_pdf", "The file can't be split by these pages");
      if (await storageFull(pool, config.STORAGE_LIMIT_MB, cut.reduce((n, x) => n + x.length, 0))) throw new HttpError(507, "storage_full", "Sila can't keep more files for now. Try again later, or write to team@sila.example.");
      const files = cut.map((bytes) => ({ sha256: createHash("sha256").update(bytes).digest("hex"), bytes, mime: "application/pdf" }));
      await keepWithinBudget(pool, uploader(w), w.kind, files);
      const parts = files.map((f, i) => ({ sha256: f.sha256, size: f.bytes.length, mime: "application/pdf", ...b.data.parts[i] }));
      reply.code(201);
      return { parts };
    } finally { for (const r of releases) r(); }
  });

  route("GET", "/api/blobs/:sha", async (req, reply) => {
    const w = await who(pool, config, req);
    const sha = (req.params as { sha: string }).sha;
    if (!/^[0-9a-f]{64}$/.test(sha)) throw new HttpError(404, "not_found");
    if (!(await seesBlob(pool, w.viewer as Viewer, sha, uploader(w)))) throw new HttpError(404, "not_found");
    if (!(await hit(pool, LIMITS.download(uploader(w))))) throw new HttpError(429, "too_many_attempts");
    const meta = await pool.query<{ mime: string; size: number }>("select mime, size from blobs where sha256 = $1", [sha]);
    if (!meta.rows[0]) throw new HttpError(404, "not_found");
    // a few downloads at once, each streamed chunk by chunk; the browser keeps no copy of a document after the page
    if (downloads >= 16) throw new HttpError(503, "busy", "Sila is busy for a moment. Try again.");
    downloads++;
    const body = blobStream(pool, sha);
    let done = false;
    const free = () => { if (!done) { done = true; downloads--; } };
    body.on("end", free); body.on("close", free); body.on("error", free);
    reply.header("content-type", meta.rows[0].mime).header("content-length", String(meta.rows[0].size)).header("cache-control", "private, no-store").header("x-content-type-options", "nosniff").header("content-disposition", "inline");
    return reply.send(body);
  });

  // an Excel workbook's print form (В-43): a PDF Sila draws from its cells for the document's page, to whoever sees the
  // workbook; drawn when asked, never kept (the workbook is the document)
  route("GET", "/api/blobs/:sha/print", async (req, reply) => {
    const w = await who(pool, config, req);
    const sha = (req.params as { sha: string }).sha;
    if (!/^[0-9a-f]{64}$/.test(sha)) throw new HttpError(404, "not_found");
    if (!(await seesBlob(pool, w.viewer as Viewer, sha, uploader(w)))) throw new HttpError(404, "not_found");
    if (!(await hit(pool, LIMITS.download(uploader(w))))) throw new HttpError(429, "too_many_attempts");
    const meta = await pool.query<{ mime: string }>("select mime from blobs where sha256 = $1", [sha]);
    if (!meta.rows[0] || !isWorkbook(meta.rows[0].mime)) throw new HttpError(404, "not_found");
    const made = await pdfs.make({ kind: "sheet", sha }, (h) => readBlob(pool, h), config.PUBLIC_URL);
    reply.header("content-type", "application/pdf").header("cache-control", "private, no-store").header("x-content-type-options", "nosniff").header("content-disposition", "inline");
    return reply.send(Buffer.from(made.bytes));
  });

  // a bank document set as one PDF, made by Sila from the documents' own files (server/src/pdf/bank-set.ts). Whoever
  // sees the set gets it; it is built from the whole set, so it is the same for everyone, kept once with its
  // fingerprint, and served as kept after
  route("GET", "/api/bank-sets/:id/pdf", async (req, reply) => {
    const w = await who(pool, config, req);
    const id = (req.params as { id: string }).id;
    if (!/^[A-Za-z0-9-]{1,60}$/.test(id)) throw new HttpError(404, "not_found");
    const at = (await pool.query<{ shipment: string }>("select shipment from bank_sets where id = $1", [id])).rows[0];
    if (!at) throw new HttpError(404, "not_found");
    const mine = (await projection(pool, w.viewer as Viewer, { files: [at.shipment], alone: true })).bankSets?.find((x) => x.id === id);
    if (!mine) throw new HttpError(404, "not_found");
    let sha = mine.pdf?.sha256;
    if (!sha) sha = await building(`set:${id}`, async () => {
      const all = await projection(pool, { kind: "seat", ws: "admin", org: OPERATOR, person: "system" }, { files: [at.shipment], alone: true });
      const set = all.bankSets!.find((x) => x.id === id)!;
      await joinable(set.docs);
      const made = await pdfs.make({ kind: "set", st: all, set: set.id }, (h) => readBlob(pool, h), config.PUBLIC_URL);
      const buf = Buffer.from(made.bytes);
      const h = createHash("sha256").update(buf).digest("hex");
      await storeBlob(pool, h, buf, "application/pdf", OPERATOR);
      // a first request at the same moment may have kept its own: the set keeps one, and that one is served
      const out = await execute(pool, systemCaller("system"), "recordSetPdf", [at.shipment, id, { sha256: h, size: buf.length, pages: made.pages }], `set-pdf:${id}`, { publicUrl: config.PUBLIC_URL });
      if (out.changed && !out.quiet) bus.publish(changeOf(out));
      return out.result as string;
    });
    return servePdf(reply, sha, `${id}.pdf`);
  });

  // the filing package the broker attaches in the customs system, as one PDF made by Sila (server/src/pdf/filing.ts): for the
  // file's broker, built from the documents as the broker holds them, kept for the file's current check report
  route("GET", "/api/files/:id/package", async (req, reply) => {
    const w = await who(pool, config, req);
    const id = (req.params as { id: string }).id;
    if (!/^[A-Za-z0-9-]{1,40}$/.test(id)) throw new HttpError(404, "not_found");
    const v = w.viewer as Viewer;
    const seen = (await projection(pool, v, { files: [id], alone: true })).shipments.find((x) => x.id === id);
    const admin = v.kind === "seat" && v.ws === "admin";
    if (!seen?.broker || !(admin || (v.kind === "seat" && v.ws === "broker" && v.org === seen.broker))) throw new HttpError(404, "not_found");
    const held = await projection(pool, { kind: "seat", ws: "broker", org: seen.broker, person: v.kind === "seat" && !admin ? v.person : "system" }, { files: [id], alone: true });
    const s = held.shipments.find((x) => x.id === id)!;
    const report = reportIdOf(s);
    const pkg = declarationOf(s).package;
    let sha = pkg?.report === report ? pkg.sha256 : undefined;
    if (!sha) sha = await building(`pkg:${id}:${report}`, async () => {
      await joinable(s.docs);
      const made = await pdfs.make({ kind: "filing", st: held, file: s.id }, (h) => readBlob(pool, h), config.PUBLIC_URL);
      const buf = Buffer.from(made.bytes);
      const h = createHash("sha256").update(buf).digest("hex");
      await storeBlob(pool, h, buf, "application/pdf", OPERATOR);
      const out = await execute(pool, systemCaller("system"), "recordPackagePdf", [id, report, { sha256: h, size: buf.length, pages: made.pages }], `package-pdf:${id}:${report}`, { publicUrl: config.PUBLIC_URL });
      if (out.changed && !out.quiet) bus.publish(changeOf(out));
      return out.result as string;
    });
    return servePdf(reply, sha, `${report}.pdf`);
  });

  // a post's integrity brief for a month, kept by Sila (server/src/ops/briefs.ts): for those whose state carries it
  route("GET", "/api/briefs/:id/pdf", async (req, reply) => {
    const w = await who(pool, config, req);
    const id = (req.params as { id: string }).id;
    if (!/^BRF-[A-Z]{2,20}-\d{4}-\d{2}$/.test(id)) throw new HttpError(404, "not_found");
    const seen = await briefsSeen(pool, w.viewer as Viewer);
    const brief = seen ? (await pool.query<{ data: Brief }>(`select data from briefs where id = $${seen[1].length + 1} and (${seen[0]})`, [...seen[1], id])).rows[0]?.data : undefined;
    if (!brief) throw new HttpError(404, "not_found");
    return servePdf(reply, brief.pdf.sha256, `${id}.pdf`);
  });

  // an invoice for a top-up of an importer's balance (decision В-41, pdf/invoice.ts): for the importer's own people and
  // Sila's administrator, made from Sila's details as the invoice carries them
  route("GET", "/api/billing/invoices/:id/pdf", async (req, reply) => {
    const w = await who(pool, config, req);
    const id = (req.params as { id: string }).id;
    const v = w.viewer as Viewer;
    if (!/^[A-Za-z0-9_-]{1,80}$/.test(id) || v.kind !== "seat") throw new HttpError(404, "not_found");
    const inv = (await pool.query<{ data: BillingEntry }>("select data from billing_ledger where id = $1 and kind = 'invoice'", [id])).rows[0]?.data;
    const silaAdmin = v.ws === "admin" && v.org === OPERATOR;
    if (!inv || (inv.org !== v.org && !silaAdmin)) throw new HttpError(404, "not_found");
    const seller = inv.seller ?? (await pool.query<{ data: Finance }>("select data from finance where id = $1", [FINANCE_ID])).rows[0]?.data.seller;
    const buyer = (await pool.query<{ data: Org }>("select data from orgs where id = $1", [inv.org])).rows[0]?.data;
    if (!seller || !buyer) throw new HttpError(404, "not_found");
    const bytes = await invoicePdf(inv, seller, buyer);
    return reply.header("content-type", "application/pdf").header("content-disposition", `inline; filename="${id}.pdf"`).send(Buffer.from(bytes));
  });

  // ---------------------------------------------------------------- reference data

  // the ТН ВЭД is public data: anyone may look a line up, as often as a person typing would
  const looked = async (req: FastifyRequest) => { if (!(await hit(pool, LIMITS.tariff(lookerOf(await sessionOf(pool, req), req.ip))))) throw new HttpError(429, "too_many_attempts"); };

  route("GET", "/api/ref/tariff/:code", async (req) => {
    await looked(req);
    const code = (req.params as { code: string }).code.replace(/\D/g, "");
    const line = lineOf(code);
    if (!line) throw new HttpError(404, "not_in_the_tariff");
    return line;
  });

  route("GET", "/api/ref/tariff", async (req) => {
    await looked(req);
    const q = String((req.query as { q?: string }).q ?? "").trim().slice(0, 80);
    if (q.length < 2) return { lines: [] };
    const digits = q.replace(/\D/g, "");
    const { rows } = await pool.query<{ code: string; en: string; ru?: string; rate: number | null; agencies: number[] }>(
      `select l.code, l.en, l.ar, l.rate, l.agencies from ref_tariff_lines l join ref_tariff_versions v on v.id = l.version and v.active
       where ($1 <> '' and l.code like $1 || '%') or l.en ilike '%' || $2 || '%' or l.ar like '%' || $2 || '%' order by l.code limit 50`, [digits, q]);
    return { lines: rows };
  });

  route("GET", "/api/ref/tariff-version", async () => {
    const { rows } = await pool.query("select id, checksum, source, lines, created_at as imported_at from ref_tariff_versions where active");
    return rows[0] ?? null;
  });
}

/** Whether a link's party must register before it acts on the file (policy: mustRegister), on the whole file. */
async function registerFirst(pool: Pool, shipment: string, org: string): Promise<boolean> {
  const s = (await pool.query<{ data: Shipment }>("select data from shipments where id = $1", [shipment])).rows[0]?.data;
  const o = (await pool.query<{ data: Org }>("select data from orgs where id = $1", [org])).rows[0]?.data;
  if (!s || !o) return false;
  const docs = Object.fromEntries((await pool.query<{ id: string; data: Doc }>("select id, data from docs where shipment = $1", [shipment])).rows.map((r) => [r.id, r.data]));
  return mustRegister({ orgs: { [o.id]: o }, docs }, s, org);
}
