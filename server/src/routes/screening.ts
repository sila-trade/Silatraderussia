import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { Pool } from "pg";
import type { Config } from "../config";
import { HttpError } from "../core/execute";
import type { Bus } from "../http/bus";
import { sendError, who } from "../http/caller";
import { diligenceDue, type DiligenceCtx } from "../diligence/diligence";
import { refreshLists, screenDue, screeningStatus, type ScreeningCtx } from "../screening/screening";

// Sanctions screening for Sila's admin: the lists as last fetched (or why a fetch failed), how many companies and
// signatories are screened, and screening again now (after a list update, or to check a company that just arrived);
// and due diligence on one party again now.

export function screeningRoutes(app: FastifyInstance, pool: Pool, config: Config, bus: Bus, screening: ScreeningCtx | null, diligence: DiligenceCtx | null = null) {
  const route = (method: "GET" | "POST", url: string, handler: (req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    app.route({ method, url, handler: async (req, reply) => { try { return await handler(req, reply); } catch (e) { return sendError(reply, e); } } });
  const admin = async (req: FastifyRequest, write = false) => {
    const w = await who(pool, config, req, { write, link: false });
    if (w.viewer.kind !== "seat" || w.viewer.ws !== "admin") throw new HttpError(403, "forbidden");
    return w;
  };
  const quiet = { info: (o: object, m?: string) => app.log.info(o, m), warn: (o: object, m?: string) => app.log.warn(o, m) };

  route("GET", "/api/screening", async (req) => { await admin(req); return { on: !!screening, ...(await screeningStatus(pool)) }; });

  route("POST", "/api/screening/run", async (req) => {
    await admin(req, true);
    if (!screening) throw new HttpError(409, "screening_off");
    const lists = await refreshLists(pool, screening, quiet, true, (c) => bus.publish(c));
    const run = await screenDue(pool, quiet, (c) => bus.publish(c));
    return { on: true, ...lists, ...run, ...(await screeningStatus(pool)) };
  });

  // due diligence on one party, now (docs/adr/0021): Sila's admin asking again after the party changed something
  route("POST", "/api/diligence/run", async (req) => {
    await admin(req, true);
    if (!diligence) throw new HttpError(409, "diligence_off");
    const org = String((req.body as { org?: unknown } | undefined)?.org ?? "");
    if (!/^[\w.-]{1,120}$/.test(org)) throw new HttpError(400, "bad_org");
    const r = await diligenceDue(pool, diligence, quiet, (c) => bus.publish(c), 1, org);
    if (!r.checked.length) throw new HttpError(404, "not_checked");
    return r;
  });
}
