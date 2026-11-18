import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { Pool } from "pg";
import type { BankSet, Brief, Doc, Org, Person, Shipment } from "@core/types";
import { docNamed } from "@core/catalog";

type Bi = Org["name"];
import { hit, LIMITS, lookerOf } from "../auth/ratelimit";
import { HttpError } from "../core/execute";
import { sendError, sessionOf } from "../http/caller";
import { eblHolderOf, eblStage, isEbl } from "@core/bills";

// Public verification (Sila Verify), with no account. By the file's SHA-256, whoever holds the file learns who sent
// and signed it, when, whether a newer version exists, and gets the ledger proof separately. By a document's number,
// only that a document with this number came through Sila from this company (no signer, no fingerprint). A bank set's
// reference lists its documents, for the bank holding it.

type Found = {
  /** its name on its file, as the file's parties see it (a request for acceptance under a collection D/A, a Murabaha
   * contract, a proforma invoice for goods of no commercial value) */
  type: string; name: Bi; number: string; version: number; at: string;
  sender: { name: Bi; verified: boolean };
  signer?: Bi; fingerprint?: string;
  newer?: { version: number; at: string };
  ebl?: { state: string; holder: Bi | null };
  /** on the public chain (docs/adr/0022), for whoever holds the file: how many companies it was delivered to there and
   * the first transaction; for an eBL, how many moves its title made there and the latest */
  chain?: { deliveries: number; tx: string; at: string; title?: { moves: number; tx: string; at: string } };
};

export function verifyRoutes(app: FastifyInstance, pool: Pool) {
  const route = (url: string, handler: (req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    app.route({ method: "GET", url, handler: async (req, reply) => { try { return await handler(req, reply); } catch (e) { return sendError(reply, e); } } });

  const orgs = async (ids: string[]) => new Map((await pool.query<{ id: string; data: Org }>("select id, data from orgs where id = any($1)", [ids])).rows.map((r) => [r.id, r.data]));

  async function describe(docs: Doc[], full: boolean): Promise<Found[]> {
    // an eBL's holder only to whoever holds the file itself: a number alone says it came through Sila, and from whom
    const os = await orgs([...new Set(docs.flatMap((d) => [d.submittedBy, full ? eblHolderOf(d) : undefined].filter((x): x is string => !!x)))]);
    const people = full ? new Map((await pool.query<{ id: string; data: Person }>("select id, data from people where id = any($1)", [docs.map((d) => d.person)])).rows.map((r) => [r.id, r.data])) : new Map<string, Person>();
    const newer = new Map((await pool.query<{ supersedes: string; data: Doc }>("select supersedes, data from docs where supersedes = any($1)", [docs.map((d) => d.id)])).rows.map((r) => [r.supersedes, r.data]));
    const ids = docs.map((d) => d.id);
    const files = new Map((await pool.query<{ id: string; data: Shipment }>("select id, data from shipments where id = any($1)", [[...new Set(docs.map((d) => d.shipment).filter((x): x is string => !!x))]])).rows.map((r) => [r.id, r.data]));
    const sent = full ? new Map((await pool.query<{ doc: string; n: number; tx: string; at: string | Date }>(`
      select t.doc, count(*)::int as n, (array_agg(a.tx order by a.seq))[1] as tx, min(a.done_at) as at
      from chain_tokens t join chain_acts a on a.id = t.act and a.state = 'done' where t.doc = any($1) group by t.doc`, [ids])).rows.map((r) => [r.doc, r])) : new Map();
    const moved = full ? new Map((await pool.query<{ doc: string; n: number; tx: string; at: string | Date }>(`
      select split_part(ref, ':', 1) as doc, count(*)::int as n, (array_agg(tx order by seq desc))[1] as tx, max(done_at) as at
      from chain_acts where kind = 'title' and state = 'done' and split_part(ref, ':', 1) = any($1) group by 1`, [ids])).rows.map((r) => [r.doc, r])) : new Map();
    return docs.map((d) => {
      const o = os.get(d.submittedBy), n = newer.get(d.id);
      return {
        type: d.type, name: docNamed(files.get(d.shipment ?? ""), d), number: d.number, version: d.version, at: d.at,
        sender: { name: o?.short ?? { en: "", ar: "" }, verified: o?.verified === "verified" },
        ...(full ? { signer: people.get(d.person)?.name, fingerprint: d.file?.sha256 ?? d.fingerprint } : {}),
        ...(n ? { newer: { version: n.version, at: n.at } } : {}),
        ...(full && isEbl(d) ? { ebl: { state: eblStage(d)!, holder: os.get(eblHolderOf(d)!)?.short ?? null } } : {}),
        ...(() => {
          const c = sent.get(d.id), t = moved.get(d.id);
          if (!c && !t) return {};
          const title = t ? { moves: t.n, tx: t.tx, at: new Date(t.at).toISOString() } : undefined;
          return { chain: { deliveries: c?.n ?? 0, tx: c?.tx ?? t!.tx, at: new Date(c?.at ?? t!.at).toISOString(), ...(title ? { title } : {}) } };
        })(),
      };
    });
  }

  route("/api/verify", async (req, reply) => {
    if (!(await hit(pool, LIMITS.proof(lookerOf(await sessionOf(pool, req), req.ip))))) throw new HttpError(429, "too_many_attempts");
    reply.header("cache-control", "no-store");
    const q = String((req.query as { q?: string }).q ?? "").trim();
    if (!q || q.length > 120) throw new HttpError(422, "invalid", "q is a document number, a file's SHA-256 or a bank set's reference");
    // a bank set, by its reference or by the fingerprint of the PDF Sila made of it
    const bySet = async (set: BankSet) => {
      const docs = (await pool.query<{ data: Doc }>("select data from docs where id = any($1)", [set.docs])).rows.map((r) => r.data);
      const maker = (await orgs([set.org])).get(set.org);
      return { by: "set", set: { id: set.id, at: set.at, maker: { name: maker?.short ?? { en: "", ar: "" }, verified: maker?.verified === "verified" }, ...(set.pdf ? { pdf: { sha256: set.pdf.sha256, pages: set.pdf.pages } } : {}), docs: await describe(docs, true) } };
    };
    if (/^[0-9a-f]{64}$/i.test(q)) {
      const k = q.toLowerCase();
      const docs = (await pool.query<{ data: Doc }>("select data from docs where blob = $1 or fingerprint = $1 order by created_at limit 10", [k])).rows.map((r) => r.data);
      if (docs.length) return { by: "file", docs: await describe(docs, true) };
      const made = (await pool.query<{ data: BankSet }>("select data from bank_sets where data->'pdf'->>'sha256' = $1", [k])).rows[0]?.data;
      if (made) return await bySet(made);
      // a filing package Sila made: which check report it is, and when (the file itself stays with its parties)
      const pkg = (await pool.query<{ p: { report: string; pages: number; at: string } }>("select data->'declaration'->'package' as p from shipments where data->'declaration'->'package'->>'sha256' = $1", [k])).rows[0]?.p;
      if (pkg) return { by: "package", package: { report: pkg.report, pages: pkg.pages, at: pkg.at } };
      // a post's integrity brief: which post and month it is (its figures stay with customs)
      const brief = (await pool.query<{ data: Brief }>("select data from briefs where data->'pdf'->>'sha256' = $1", [k])).rows[0]?.data;
      if (brief) return { by: "brief", brief: { id: brief.id, post: brief.post, month: brief.month, pages: brief.pdf.pages, at: brief.at } };
      return { by: "file", docs: [] };
    }
    const set = (await pool.query<{ data: BankSet }>("select data from bank_sets where lower(id) = lower($1)", [q])).rows[0]?.data;
    if (set) return await bySet(set);
    const docs = (await pool.query<{ data: Doc }>("select data from docs where lower(number) = lower($1) order by created_at limit 5", [q])).rows.map((r) => r.data);
    return { by: "number", docs: await describe(docs, false) };
  });
}
