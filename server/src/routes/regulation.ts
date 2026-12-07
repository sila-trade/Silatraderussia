import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { Pool } from "pg";
import type { Config } from "../config";
import { HttpError } from "../core/execute";
import type { Bus } from "../http/bus";
import { sendError, who } from "../http/caller";
import { checkSources, regulationState, type RegulationCtx } from "../regulation/watch";
import { jobOn } from "../ops/connections";

// The regulation watcher for Sila's admin (ADR 0016): the sources it reads and how each stood at its last check, and
// reading them all again now. What a change means for the rules is decided through the rules (`decideRegChange`).

export function regulationRoutes(app: FastifyInstance, pool: Pool, config: Config, bus: Bus, regulation: RegulationCtx | null, byDefault = !!regulation) {
  // (on as Sila's admin switched it, or as the deployment starts it: ops/connections.ts)
  const on = async () => !!regulation && (await jobOn(pool, "regulation", byDefault));
  const route = (method: "GET" | "POST", url: string, handler: (req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    app.route({ method, url, handler: async (req, reply) => { try { return await handler(req, reply); } catch (e) { return sendError(reply, e); } } });
  const admin = async (req: FastifyRequest, write = false) => {
    const w = await who(pool, config, req, { write, link: false });
    if (w.viewer.kind !== "seat" || w.viewer.ws !== "admin") throw new HttpError(403, "forbidden");
    return w;
  };
  const log = { info: (o: object, m?: string) => app.log.info(o, m), warn: (o: object, m?: string) => app.log.warn(o, m) };
  const status = async () => ({ on: await on(), ...(await regulationState(pool, regulation?.sources, regulation?.everyHours ?? config.REGULATION_WATCH_EVERY_HOURS)) });

  route("GET", "/api/regulation", async (req) => { await admin(req); return status(); });

  route("POST", "/api/regulation/check", async (req) => {
    await admin(req, true);
    if (!regulation || !(await on())) throw new HttpError(409, "regulation_watch_off");
    const r = await checkSources(pool, regulation, log, true, (c) => bus.publish(c));
    return { ...r, ...(await status()) };
  });
}
