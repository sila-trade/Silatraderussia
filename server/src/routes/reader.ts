import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { Pool } from "pg";
import { z } from "zod";
import { DOC_TYPES, type DocType } from "@core/types";
import { hit, LIMITS } from "../auth/ratelimit";
import type { Config } from "../config";
import { HttpError } from "../core/execute";
import { blobBytes } from "../core/blobs";
import { sendError, who } from "../http/caller";
import { forForm, setMode, stats, type ReaderCtx } from "../reader/reader";
import { readDeclarationNo } from "../reader/rules";

// The reader over HTTP: the sender's form asks for what a file says (only for a type Sila reads onto the form, and
// only for a file this sender uploaded); Sila sees how the reader performs per type and turns reading onto the form on
// for a type that cleared the bar.

export function readerRoutes(app: FastifyInstance, pool: Pool, config: Config, reader: ReaderCtx | null) {
  const route = (method: "GET" | "POST", url: string, handler: (req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    app.route({ method, url, handler: async (req, reply) => { try { return await handler(req, reply); } catch (e) { return sendError(reply, e); } } });
  const admin = async (req: FastifyRequest, write = false) => {
    const w = await who(pool, config, req, { write, link: false });
    if (w.viewer.kind !== "seat" || w.viewer.ws !== "admin") throw new HttpError(403, "forbidden");
    return w;
  };

  route("POST", "/api/reader/read", async (req) => {
    const w = await who(pool, config, req, { write: true });
    const b = z.object({ sha256: z.string().regex(/^[0-9a-f]{64}$/), type: z.enum(DOC_TYPES) }).strict().safeParse(req.body);
    if (!b.success) throw new HttpError(422, "invalid", "sha256 and type");
    const uploader = w.kind === "seat" ? `user:${w.session.userId}` : `link:${w.requestId}`;
    if (!(await pool.query("select 1 from blob_uploads where sha256 = $1 and by = $2 union all select 1 from blobs where sha256 = $1 and created_by = $2 limit 1", [b.data.sha256, uploader])).rowCount) throw new HttpError(404, "not_found");
    if (!(await hit(pool, LIMITS.read(uploader)))) throw new HttpError(429, "too_many_attempts");
    return forForm(pool, reader, b.data.sha256, b.data.type as DocType);
  });

  // the broker's printout of a filed declaration: the number on it, for the broker to check before recording the filing
  route("POST", "/api/reader/declaration", async (req) => {
    const w = await who(pool, config, req, { write: true, link: false });
    if (w.kind !== "seat" || w.viewer.kind !== "seat" || w.viewer.ws !== "broker") throw new HttpError(403, "brokers_only");
    const b = z.object({ sha256: z.string().regex(/^[0-9a-f]{64}$/) }).strict().safeParse(req.body);
    if (!b.success) throw new HttpError(422, "invalid", "sha256");
    const uploader = `user:${w.session.userId}`;
    if (!(await pool.query("select 1 from blob_uploads where sha256 = $1 and by = $2 union all select 1 from blobs where sha256 = $1 and created_by = $2 limit 1", [b.data.sha256, uploader])).rowCount) throw new HttpError(404, "not_found");
    if (!(await hit(pool, LIMITS.read(uploader)))) throw new HttpError(429, "too_many_attempts");
    const bytes = (await blobBytes(pool, b.data.sha256)) ?? Buffer.alloc(0);
    return readDeclarationNo(bytes, reader?.ocr, reader?.fetcher);
  });

  route("GET", "/api/reader/stats", async (req) => { await admin(req); return stats(pool, reader); });

  route("POST", "/api/reader/mode", async (req) => {
    const w = await admin(req, true);
    const b = z.object({ type: z.enum(DOC_TYPES), mode: z.enum(["shadow", "prefill"]) }).strict().safeParse(req.body);
    if (!b.success) throw new HttpError(422, "invalid", "type and mode");
    await setMode(pool, reader, b.data.type as DocType, b.data.mode, w.kind === "seat" ? w.person.id : "");
    return stats(pool, reader);
  });
}
