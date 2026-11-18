import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { Pool } from "pg";
import { z } from "zod";
import { hit, LIMITS } from "../auth/ratelimit";
import type { Config } from "../config";
import { HttpError } from "../core/execute";
import { sendError, who } from "../http/caller";

// Suggestions (the owner's ask, 29 October): anyone working in Sila, in a seat or on a request link, sends what is
// wrong, unclear or missing from the corner of the screen, with the page it was on; Sila's admin reads them under
// Suggestions and marks each handled. A link's token never goes with the page.

const sent = z.object({ text: z.string().trim().min(1).max(2000), page: z.string().max(500), lang: z.enum(["en", "ar"]) }).strict();

/** The page as a path in Sila, without a request link's token. */
export function pageOf(page: string) {
  let u: URL;
  try { u = new URL(page, "https://sila.invalid"); } catch { return "/"; }
  if (u.origin !== "https://sila.invalid") return "/";
  u.searchParams.delete("t");
  return `${u.pathname}${u.search}${u.hash}`.slice(0, 300);
}

export function suggestionRoutes(app: FastifyInstance, pool: Pool, config: Config) {
  const route = (method: "GET" | "POST", url: string, handler: (req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    app.route({ method, url, handler: async (req, reply) => { try { return await handler(req, reply); } catch (e) { return sendError(reply, e); } } });

  route("POST", "/api/suggestions", async (req) => {
    const w = await who(pool, config, req, { write: true, link: true });
    const b = sent.safeParse(req.body);
    if (!b.success) throw new HttpError(422, "invalid", "body is { text, page, lang }");
    if (!(await hit(pool, LIMITS.suggestion(w.kind === "seat" ? `user:${w.session.userId}` : `link:${w.requestId}`)))) throw new HttpError(429, "too_many_attempts");
    const page = pageOf(b.data.page);
    // the file it was sent from: a link's own, or the one the page shows
    const file = w.kind === "link" ? w.caller.shipment : (/[?&](?:id|file)=(SF-[\w-]{1,40})/.exec(page)?.[1] ?? null);
    const org = w.kind === "seat" ? w.org.id : w.caller.actor.org, person = w.kind === "seat" ? w.person.id : null;
    const { rows } = await pool.query<{ id: number }>("insert into suggestions (text, page, lang, org, person, via_link, file) values ($1, $2, $3, $4, $5, $6, $7) returning id",
      [b.data.text, page, b.data.lang, org, person, w.kind === "link", file]);
    return { id: rows[0].id };
  });

  const admin = async (req: FastifyRequest, write = false) => {
    const w = await who(pool, config, req, { link: false, write });
    if (w.kind !== "seat" || w.viewer.kind !== "seat" || w.viewer.ws !== "admin") throw new HttpError(403, "forbidden");
    return w;
  };

  // newest first: what was sent, from where, by whom, and whether it was handled
  route("GET", "/api/admin/suggestions", async (req) => {
    await admin(req);
    const { rows } = await pool.query(
      `select s.id, s.text, s.page, s.lang, s.org, s.via_link as "viaLink", s.file, s.at, s.handled_at as "handledAt",
          o.data->'short' as "orgName", p.data->'name' as "personName", h.data->'name' as "handledBy"
        from suggestions s left join orgs o on o.id = s.org left join people p on p.id = s.person left join people h on h.id = s.handled_by
        order by s.at desc limit 500`);
    return rows;
  });

  // handled, or open again
  route("POST", "/api/admin/suggestions/:id", async (req) => {
    const w = await admin(req, true);
    const id = Number((req.params as { id: string }).id);
    const b = z.object({ handled: z.boolean() }).strict().safeParse(req.body);
    if (!Number.isInteger(id) || !b.success) throw new HttpError(422, "invalid", "body is { handled }");
    const { rowCount } = await pool.query(b.data.handled ? "update suggestions set handled_at = now(), handled_by = $2 where id = $1" : "update suggestions set handled_at = null, handled_by = null where id = $1",
      b.data.handled ? [id, w.person.id] : [id]);
    if (!rowCount) throw new HttpError(404, "not_found");
    return { ok: true };
  });
}
