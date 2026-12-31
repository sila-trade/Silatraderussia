import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { Pool } from "pg";
import { isHex32, verifyChain, type EventBody } from "@ledger/index";
import { hit, LIMITS, lookerOf } from "../auth/ratelimit";
import type { Config } from "../config";
import { HttpError } from "../core/execute";
import { sendError, sessionOf, who } from "../http/caller";
import { buildBatch, listBatches, proofForEvent, proofsForFile } from "../ledger/batch";
import { checkLedger } from "../ledger/check";
import { anchoringFrom, anchorPending, lastAnchored } from "../ledger/anchor";
import type { Viewer } from "../core/projection";
import { seesOwn } from "../core/own-files";
import type { ChainRecord, ChainRecords } from "@ledger/records";
import type { Org } from "@core/types";

// The evidence ledger over HTTP. Whether a file is recorded, and the batches, are public: whoever holds a file learns
// without an account that Sila records it (research/23 §8.4). A proof, which names the file, the company and the person
// that recorded it, is for whoever sees the history it is in, and once downloaded anyone checks it without trusting
// Sila; a file's whole history is for the file's own parties; the integrity check and building a batch are Sila's.

export function ledgerRoutes(app: FastifyInstance, pool: Pool, config: Config) {
  const route = (method: "GET" | "POST", url: string, handler: (req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    app.route({ method, url, handler: async (req, reply) => { try { return await handler(req, reply); } catch (e) { return sendError(reply, e); } } });
  const limited = async (req: FastifyRequest) => { if (!(await hit(pool, LIMITS.proof(lookerOf(await sessionOf(pool, req), req.ip))))) throw new HttpError(429, "too_many_attempts"); };
  const admin = async (req: FastifyRequest) => {
    const w = await who(pool, config, req, { write: req.method === "POST" });
    if (w.kind !== "seat" || w.viewer.kind !== "seat" || w.viewer.ws !== "admin") throw new HttpError(403, "forbidden");
    return w;
  };

  /**
   * Whether the ledger records a file with this SHA-256, to anyone; the events that record it, each with its Merkle proof
   * once batched, only to whoever sees the history each is in (QA SEC-14: to anyone, they named the file, its company
   * and the person who sent it).
   */
  route("GET", "/api/ledger/proof", async (req) => {
    await limited(req);
    const file = String((req.query as { file?: string }).file ?? "").toLowerCase();
    if (!isHex32(file)) throw new HttpError(422, "invalid", "file is a SHA-256 in hex");
    const all = await proofsForFile(pool, file);
    const v = await who(pool, config, req).then((w) => w.viewer, () => null);
    const proofs = [];
    if (v) for (const p of all) if (await seesChain(v, p.event.body.chain)) proofs.push(p);
    return { file, registered: all.length > 0, proofs };
  });

  /**
   * One event with its proof, for whoever sees the history it is in (its file's parties, the company itself, Sila):
   * an event names the one before it, so from one document nobody else walks a file's or a company's story. The same
   * answer whether the event is there or not.
   */
  route("GET", "/api/ledger/event/:hash", async (req) => {
    await limited(req);
    const hash = (req.params as { hash: string }).hash;
    if (!isHex32(hash)) throw new HttpError(404, "not_found");
    const v = (await who(pool, config, req)).viewer;
    const p = await proofForEvent(pool, hash);
    if (!p || !(await seesChain(v, p.event.body.chain))) throw new HttpError(404, "not_found");
    return p;
  });

  /** Where the anchors are, and a public node to ask about them without going through Sila. */
  route("GET", "/api/ledger/chain", async () => ({
    chainId: config.ANCHOR_CHAIN_ID ?? null, contract: config.ANCHOR_CONTRACT ?? null,
    rpc: config.ANCHOR_PUBLIC_RPC_URL ?? null, explorer: config.ANCHOR_EXPLORER_URL ?? null,
  }));

  /** The batches, newest first: their roots, links and anchors. */
  route("GET", "/api/ledger/batches", async (req) => {
    await limited(req);
    const raw = (req.query as { before?: string }).before, n = Number(raw);
    if (raw !== undefined && !(Number.isInteger(n) && n > 0 && n <= 2_147_483_647)) throw new HttpError(422, "invalid", "before is a batch number");
    const before = raw === undefined ? undefined : n;
    return { batches: await listBatches(pool, before) };
  });

  /** Whether this viewer sees the file: one of its parties (whoever sees it there, as the list: c106), the customs post
   * or agency it is shared with, its link, or Sila. */
  async function seesFile(v: Viewer, id: string) {
    if (v.kind === "seat" && v.ws === "admin") return true;
    if (v.kind === "link") return v.shipment === id;
    if (v.ws === "customs") return !!(await pool.query("select 1 from shipments where id = $1 and shared and ($2::text is null or post = $2)", [id, v.post ?? null])).rowCount;
    if (v.ws === "agency") return !!(await pool.query("select 1 from shipments where id = $1 and $2 = any(agency_orgs)", [id, v.org])).rowCount;
    return !!(await pool.query(`select 1 from shipments where id = $1 and $2 = any(parties) and ${seesOwn(2, 3)}`, [id, v.org, v.person])).rowCount;
  }

  /**
   * A file's records on the public chain (docs/adr/0022), as far as this viewer is in them: the deliveries it sent or
   * received, each with its transaction, and the title moves of the file's eBLs, which every viewer of the file sees in
   * the file already. Sila sees them all.
   */
  route("GET", "/api/chain/file/:id", async (req) => {
    const id = (req.params as { id: string }).id;
    if (!/^[\w.-]{1,80}$/.test(id)) throw new HttpError(404, "not_found");
    const v = (await who(pool, config, req)).viewer;
    if (!(await seesFile(v, id))) throw new HttpError(404, "not_found");
    if (!config.CHAIN_DOCUMENTS) return { on: false, acts: [] } satisfies ChainRecords;
    const all = v.kind === "seat" && v.ws === "admin";
    type Row = { id: string; kind: string; from_org: string; state: string; tx: string | null; block: number | null; done_at: string | Date | null; created_at: string | Date;
      payload: { deliveries?: { doc: string; to: string; type: string }[]; move?: { kind: string; action?: string; key: string; by?: string; carrier?: string; to?: string } } };
    const rows = (await pool.query<Row>("select id, kind, from_org, state, tx, block, done_at, created_at, payload from chain_acts where shipment = $1 order by seq", [id])).rows;
    const at = (r: Row) => new Date(r.done_at ?? r.created_at).toISOString();
    const state = (r: Row) => (r.state === "done" ? "done" as const : "waiting" as const);
    const acts = rows.flatMap((r): ChainRecord[] => {
      if (r.kind === "title") {
        const m = r.payload.move!;
        return [{ kind: "title", doc: m.key.split(":")[0], action: m.kind === "move" ? m.action! : m.kind === "issue" ? "ISSUE" : "ARRIVE", by: m.by ?? m.carrier ?? r.from_org, to: m.to ?? null, state: state(r), tx: r.state === "done" ? r.tx : null, block: r.block, at: at(r) }];
      }
      const ds = (r.payload.deliveries ?? []).filter((d) => all || r.from_org === v.org || d.to === v.org);
      if (!ds.length) return [];
      return [{ kind: "delivery", from: r.from_org, docs: [...new Map(ds.map((d) => [d.doc, { doc: d.doc, type: d.type }])).values()], to: [...new Set(ds.map((d) => d.to))], state: state(r), tx: r.state === "done" ? r.tx : null, block: r.block, at: at(r) }];
    });
    const ids = [...new Set(acts.flatMap((a) => (a.kind === "title" ? [a.by, a.to] : [a.from, ...a.to])).filter((x): x is string => !!x))];
    const names = Object.fromEntries((await pool.query<{ id: string; short: Org["short"] }>("select id, data->'short' as short from orgs where id = any($1)", [ids])).rows.map((o) => [o.id, o.short]));
    const out: ChainRecords = { on: true, chainId: config.ANCHOR_CHAIN_ID ?? null, explorer: config.ANCHOR_EXPLORER_URL ?? null, documents: config.CHAIN_DOCUMENTS, titles: config.CHAIN_TITLES ?? null, names, acts };
    return out;
  });

  /**
   * Who reads a history: a file's, its own parties (each on its link, a link only its file); a company's, the company
   * itself signed in at its own seat (never through a link it was sent); every one, Sila.
   */
  async function seesChain(v: Viewer, chain: string) {
    if (v.kind === "seat" && v.ws === "admin") return true;
    const m = /^(file|org):([\w.-]{1,80})$/.exec(chain);
    if (!m) return false;
    return m[1] === "org" ? v.kind === "seat" && v.org === m[2] : seesFile(v, m[2]);
  }

  /** A file's (or company's) history, link by link, for its own parties and Sila. */
  route("GET", "/api/ledger/history/:chain", async (req) => {
    const chain = (req.params as { chain: string }).chain;
    if (!/^(file|org):([\w.-]{1,80})$/.test(chain)) throw new HttpError(404, "not_found");
    const w = await who(pool, config, req);
    if (!(await seesChain(w.viewer, chain))) throw new HttpError(404, "not_found");
    if (!(await hit(pool, LIMITS.history(w.kind === "seat" ? `user:${w.session.userId}` : `link:${w.requestId}`)))) throw new HttpError(429, "too_many_attempts");
    // in pages of 500, from after event `after`; `next` says where the next page starts
    const after = Math.max(0, Number((req.query as { after?: string }).after) | 0);
    const rows = (await pool.query<{ hash: string; body: EventBody; batch: number | null }>("select hash, body, batch from ledger_events where chain = $1 and n > $2 order by n limit 501", [chain, after])).rows;
    const events = rows.slice(0, 500);
    return { chain, events, next: rows.length > 500 ? events[499].body.n : null, verified: verifyChain(events, { n: after, prev: events[0]?.body.prev ?? "" }) };
  });

  route("GET", "/api/ledger/check", async (req) => {
    await admin(req);
    const chain = (req.query as { chain?: string }).chain;
    return checkLedger(pool, chain ? { chain } : {});
  });

  route("POST", "/api/ledger/batch", async (req) => {
    await admin(req);
    return { batch: await buildBatch(pool) };
  });

  /** Anchor the built batches now, rather than at the next round. */
  route("POST", "/api/ledger/anchor", async (req) => {
    await admin(req);
    const a = anchoringFrom(config);
    if (!a) throw new HttpError(409, "anchoring_off", "anchoring isn't configured");
    // (waiting for a round already sending, and saying what the chain holds after: the minute's round may have anchored
    // the batch while this waited)
    const anchored = await anchorPending(pool, a, undefined, 20, 60_000);
    return { anchored, last: await lastAnchored(pool) };
  });
}
