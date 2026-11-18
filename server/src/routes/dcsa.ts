import { randomUUID } from "node:crypto";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { Pool } from "pg";
import { z } from "zod";
import { eblReady } from "@core/policy";
import { hit, LIMITS } from "../auth/ratelimit";
import type { Config } from "../config";
import { HttpError } from "../core/execute";
import { issuanceRequest, surrenderResponse } from "../dcsa/carrier";
import { askReceiver, finishTransfer, partnerByKey, platforms, putDocument, readiness, startTransfer, validateReceiver, type DcsaCtx, type Partner, type Reply } from "../dcsa/pint";
import { sendError, who } from "../http/caller";

// eBLs between platforms over HTTP (DCSA PINT 3.0). Other platforms call /api/dcsa/v3/… with the key Sila gave them at
// onboarding and get DCSA's own answers (signed responses, ErrorResponse); Sila's people ask which platforms they can
// send to, who a code names there, and whether an eBL is ready to leave. All of it is off until Sila has its DCSA
// platform code and signing key.

const TEXT: Record<number, string> = { 400: "Bad Request", 401: "Unauthorized", 403: "Forbidden", 404: "Not Found", 409: "Conflict", 413: "Content Too Large", 422: "Unprocessable Content", 429: "Too Many Requests", 500: "Internal Server Error" };
/** DCSA's ErrorResponse. */
const errorBody = (req: FastifyRequest, status: number, message: string) => ({
  httpMethod: req.method, requestUri: req.url.split("?")[0], statusCode: status, statusCodeText: TEXT[status] ?? "Error", statusCodeMessage: message.slice(0, 200),
  providerCorrelationReference: randomUUID(), errorDateTime: new Date().toISOString(), errors: [{ errorCodeText: (TEXT[status] ?? "Error").slice(0, 100), errorCodeMessage: message.slice(0, 200) }],
});

export function dcsaRoutes(app: FastifyInstance, pool: Pool, config: Config, ctx: DcsaCtx | null) {
  // ---------------------------------------------------------------- other platforms
  // open only when interop is: the calling platform or carrier is known before its body is read, and a body is small
  // unless it carries a document (25 MB, in base64)
  if (ctx) void app.register(async (pint) => {
    // DCSA's bodies are JSON (a document travels as a base64 JSON string), and a finish may come with the JSON content
    // type and no body at all
    pint.removeContentTypeParser("application/json");
    pint.addContentTypeParser("application/json", { parseAs: "string", bodyLimit: 2 * 1024 * 1024 }, (_req, body, done) => {
      if (!body) return done(null, undefined);
      try { done(null, JSON.parse(body as string)); } catch { done(Object.assign(new Error("the body isn't JSON"), { statusCode: 400 }), undefined); }
    });
    pint.setErrorHandler((e: Error & { statusCode?: number }, req, reply) => {
      const status = e.statusCode && e.statusCode >= 400 && e.statusCode < 500 ? e.statusCode : 500;
      if (status === 500) req.log.error({ err: e.message }, "dcsa");
      return reply.code(status).send(errorBody(req, status, status === 500 ? "something went wrong on this platform" : e.message));
    });

    const send = (req: FastifyRequest, reply: FastifyReply, r: Reply) => {
      reply.code(r.status).header("api-version", "3.0.0");
      if (r.signed) return reply.type("application/json").send(JSON.stringify(r.signed));
      if (r.error) return reply.send(errorBody(req, r.status, r.error));
      return r.json === undefined ? reply.send() : reply.send(r.json);
    };
    /** The calling platform or carrier, by the key Sila issued it. */
    const caller = async (req: FastifyRequest, kind: "platform" | "carrier"): Promise<Partner | Reply> => {
      if (!ctx) return { status: 404, error: "eBL interop isn't open on this platform" };
      if (!(await hit(pool, LIMITS.dcsa(req.ip)))) return { status: 429, error: "too many requests" };
      const auth = req.headers.authorization ?? "";
      const partner = /^Bearer\s+\S+$/i.test(auth) ? await partnerByKey(pool, auth.replace(/^Bearer\s+/i, "")) : null;
      if (!partner) return { status: 401, error: "unknown credential" };
      if (partner.kind !== kind) return { status: 403, error: `this is for ${kind === "platform" ? "eBL platforms" : "carriers"}` };
      return partner;
    };
    const known = new WeakMap<FastifyRequest, Partner>();
    pint.addHook("onRequest", async (req, reply) => {
      const kind = (req.routeOptions.config as { kind?: "platform" | "carrier" } | undefined)?.kind ?? "platform";
      const p = await caller(req, kind);
      if ("status" in p) return send(req, reply, p);
      known.set(req, p);
    });
    const as = (handler: (req: FastifyRequest, p: Partner, c: DcsaCtx) => Promise<Reply>) => async (req: FastifyRequest, reply: FastifyReply) =>
      send(req, reply, await handler(req, known.get(req)!, ctx!));
    /** a document in base64, with room for its JSON */
    const DOCUMENT = { bodyLimit: 36 * 1024 * 1024 };
    const params = (req: FastifyRequest) => req.params as { ref: string; sum: string };

    pint.post("/api/dcsa/v3/envelopes", as((req, p, c) => startTransfer(pool, c, p, req.body)));
    pint.put("/api/dcsa/v3/envelopes/:ref/additional-documents/:sum", DOCUMENT, as(async (req, p, c) => {
      const { ref, sum } = params(req);
      if (!/^[0-9a-f]{64}$/.test(sum)) return { status: 400, error: "documentChecksum is a SHA-256 in lower-case hex" };
      return putDocument(pool, c, p, ref.slice(0, 100), sum, req.body);
    }));
    pint.put("/api/dcsa/v3/envelopes/:ref/finish-transfer", as((req, p, c) => finishTransfer(pool, c, p, params(req).ref.slice(0, 100))));
    pint.post("/api/dcsa/v3/receiver-validation", as((req, _p, c) => validateReceiver(pool, c, req.body)));
    // carriers connected to Sila directly: DCSA's Issuance and Surrender APIs
    pint.put("/api/dcsa/v3/ebl-issuance-requests", { ...DOCUMENT, config: { kind: "carrier" } }, as((req, p) => issuanceRequest(pool, p, req.body, config.CLAMAV)));
    pint.post("/api/dcsa/v3/ebl-surrender-responses", { config: { kind: "carrier" } }, as((req, p, c) => surrenderResponse(pool, c, p, req.body)));
  });

  // ---------------------------------------------------------------- Sila's people
  const route = (method: "GET" | "POST", url: string, handler: (req: FastifyRequest) => Promise<unknown>) =>
    app.route({ method, url, handler: async (req, reply) => { try { return await handler(req); } catch (e) { return sendError(reply, e); } } });
  const on = () => { if (!ctx) throw new HttpError(404, "interop_off"); return ctx; };
  const member = async (req: FastifyRequest, write = false) => {
    const w = await who(pool, config, req, { write, link: false });
    if (w.kind !== "seat" || (w.viewer.kind === "seat" && !["trade", "broker", "admin"].includes(w.viewer.ws))) throw new HttpError(403, "forbidden");
    return w;
  };

  /** Sila's public signing key, for other platforms to register at onboarding. */
  route("GET", "/api/dcsa/jwks", async () => {
    const c = on();
    return { platform: c.platform, keys: [c.signer.publicJwk] };
  });

  /** The platforms an eBL can be sent to, and Sila's own code among them (none while interop is off or set aside). */
  route("GET", "/api/dcsa/platforms", async (req) => {
    await member(req);
    return { platforms: ctx ? await platforms(pool) : [], platform: ctx?.platform ?? null };
  });

  /** What an eBL still needs before it can leave Sila (only its holder asks). */
  route("GET", "/api/dcsa/ready", async (req) => {
    const c = on();
    const w = await member(req);
    const doc = String((req.query as { doc?: string }).doc ?? "");
    const held = await pool.query("select 1 from docs where id = $1 and data->'ebl'->>'holder' = $2", [doc, w.org.id]);
    if (!held.rowCount) throw new HttpError(404, "not_found");
    return { problems: await readiness(pool, c, doc) };
  });

  /** Who a party code names on another platform, before sending an eBL there (like checking a bank transfer's payee). */
  route("POST", "/api/dcsa/receiver", async (req) => {
    const c = on();
    const w = await member(req, true);
    // Sila asks the other platform in its own name: only for a company that holds an eBL it may send on
    if (w.kind !== "seat" || !eblReady({ orgs: { [w.org.id]: w.org } }, w.org.id)) throw new HttpError(403, "forbidden");
    if (!(await pool.query("select 1 from docs where data->'ebl'->>'holder' = $1 and data->'ebl'->>'state' = 'active' limit 1", [w.org.id])).rowCount) throw new HttpError(403, "forbidden");
    if (!(await hit(pool, LIMITS.receiver(w.org.id)))) throw new HttpError(429, "too_many_attempts");
    const b = z.object({ platform: z.string().regex(/^[A-Z0-9]{1,4}$/), code: z.string().trim().min(1).max(150), codeList: z.string().trim().min(1).max(100), codeListName: z.string().trim().min(1).max(100).optional() }).safeParse(req.body);
    if (!b.success) throw new HttpError(422, "invalid", "platform, code and codeList");
    const found = await askReceiver(pool, c, b.data.platform, { codeListProvider: b.data.codeList, partyCode: b.data.code, ...(b.data.codeListName ? { codeListName: b.data.codeListName } : {}) });
    if (!found) throw new HttpError(404, "not_found", "that platform doesn't know a party with this code that can receive eBLs");
    return found;
  });

  /** Sila's view of the platforms it works with, and transfers waiting or stuck. */
  route("GET", "/api/dcsa/partners", async (req) => {
    const w = await member(req);
    if (w.viewer.kind !== "seat" || w.viewer.ws !== "admin") throw new HttpError(403, "forbidden");
    const partners = (await pool.query("select id, kind, name, platform, org, base_url as \"baseUrl\", jsonb_array_length(keys) as keys, outbound_sealed is not null as \"canCall\", inbound_key_hash is not null as \"canBeCalled\", created_at as \"at\" from dcsa_partners order by name")).rows;
    const transfers = (await pool.query("select ref, kind, payload->>'job' as job, status, attempts, last_error as \"lastError\", next_at as \"nextAt\" from outbox where kind in ('pint', 'dcsa') and status <> 'sent' order by id desc limit 100")).rows;
    return { on: !!ctx, platform: ctx?.platform ?? null, partners, transfers };
  });

  /** Sila sends a stuck transfer again (the eBL stayed on its way; the envelope is the same bytes). */
  route("POST", "/api/dcsa/retry", async (req) => {
    on();
    const w = await member(req, true);
    if (w.viewer.kind !== "seat" || w.viewer.ws !== "admin") throw new HttpError(403, "forbidden");
    const doc = String((req.body as { doc?: string } | undefined)?.doc ?? "");
    const r = await pool.query("update outbox set status = 'pending', next_at = now(), attempts = 0 where kind in ('pint', 'dcsa') and ref = $1 and status = 'failed'", [doc]);
    if (!r.rowCount) throw new HttpError(404, "not_found");
    return { ok: true };
  });
}
