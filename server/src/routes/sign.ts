import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { Pool } from "pg";
import { z } from "zod";
import { beginSigning, finishSigning, LINK_SITTING_HOURS, SITTING, type Proof } from "../auth/signing";
import type { Config } from "../config";
import type { Bus } from "../http/bus";
import { HttpError } from "../core/execute";
import { isSigned, noNul } from "../core/registry";
import { LINK_SPEAKS } from "@core/policy";
import { hit, LIMITS } from "../auth/ratelimit";
import { sendError, who } from "../http/caller";

// Signing over HTTP: begin (the statement the screen shows, fixed and hashed) and finish (a typed name on a link, with
// the e-mailed code on a bank's, or the re-authentication at Keycloak routes/oidc.ts took). A signature is then sent
// with its command (routes/api.ts). The code typed on a link leaves a cookie in that browser (SITTING): its next
// statements on that link sign on it for a while (auth/signing.ts).

const statement = z.object({
  title: z.string().trim().min(1).max(300),
  fields: z.array(z.object({ label: z.string().max(100), value: z.string().max(2000) }).strict()).max(30),
  // the act it is for: a signed command, with the arguments the screen sends it with (the signature binds them, SEC-06);
  // or, on a request link, an act that speaks for the company, which the code Sila e-mails it confirms first (policy.ts
  // LINK_SPEAKS; audit 29.12, BS-08)
  act: z.object({ name: z.string().refine((n) => isSigned(n) || LINK_SPEAKS.has(n), "not a signed act"), args: z.array(z.unknown()).max(12) }).strict(),
}).strict();
const proof = z.discriminatedUnion("method", [
  z.object({ method: z.literal("idp") }),
  z.object({ method: z.literal("name"), name: z.string().max(200) }),
  z.object({ method: z.literal("code"), name: z.string().max(200), code: z.string().max(12) }),
]);

export function signRoutes(app: FastifyInstance, pool: Pool, config: Config, bus?: Bus) {
  const route = (method: "GET" | "POST", url: string, handler: (req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    app.route({ method, url, handler: async (req, reply) => { try { return await handler(req, reply); } catch (e) { return sendError(reply, e); } } });
  const parse = <T>(schema: z.ZodType<T>, req: FastifyRequest) => {
    const r = schema.safeParse(noNul(req.body));
    if (!r.success) throw new HttpError(422, "invalid", r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
    return r.data;
  };
  // a binding act is signed by its person, in Sila: never through an API key
  const notByKey = (w: Awaited<ReturnType<typeof who>>) => { if (w.kind === "seat" && w.key) throw new HttpError(403, "sign_in_sila", "An act that needs your signature is signed in Sila, not through an API key"); };
  route("POST", "/api/sign/begin", async (req) => {
    const w = await who(pool, config, req, { write: true });
    notByKey(w);
    if (!(await hit(pool, LIMITS.signBegin(w.kind === "seat" ? `user:${w.session.userId}` : `link:${w.requestId}`)))) throw new HttpError(429, "too_many_attempts");
    const { act, ...st } = parse(statement, req);
    const begun = await beginSigning(pool, config, w, st, act, { ip: req.ip, userAgent: req.headers["user-agent"], sitting: w.kind === "link" ? req.cookies[SITTING] : undefined });
    // a bank's code goes out now, not with the mailer's next round
    if (begun.methods.includes("code")) bus?.wakeMailer();
    return begun;
  });

  route("POST", "/api/sign/finish", async (req, reply) => {
    const w = await who(pool, config, req, { write: true });
    notByKey(w);
    const b = parse(z.object({ id: z.string().uuid(), proof }).strict(), req);
    const { sitting, ...done } = { sitting: undefined, ...(await finishSigning(pool, config, w, b.id, b.proof as Proof)) };
    // (the signing window is the server's: 15 minutes for the next signatures, LINK_SITTING_HOURS for the link's acts that
    // speak for the company, policy.ts LINK_SPEAKS; the commands read it too)
    if (sitting) reply.setCookie(SITTING, sitting, { httpOnly: true, secure: config.secure, sameSite: "strict", path: "/api/", maxAge: LINK_SITTING_HOURS * 3600 });
    return done;
  });

}
