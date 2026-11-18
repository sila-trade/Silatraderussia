import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import type { Doc, State } from "@core/types";
import { open as unseal } from "../auth/crypto";
import { execute } from "../core/execute";
import { Slice } from "../core/slice";
import type { Q } from "../db/q";
import { admissible } from "../lib/scan";
import { keepBytes } from "../core/blobs";
import { checksum, publicKeyFrom, sha256, verify, type Alg } from "./jws";
import { ours, Retry, SYSTEM, tdFields, type DcsaCtx, type Partner, type Reply } from "./pint";
import { queueJob } from "./queue";
import { check } from "./schema";
import { eblOf, isSurrenderingEbl } from "@core/bills";

// DCSA's Issuance and Surrender APIs 3.0.2 (spec/ebl-issuance-3.0.2.json, spec/ebl-surrender-3.0.2.json), for a
// carrier connected to Sila directly: it issues an eBL into Sila for a company here (its issuance manifest signed with
// its own key), Sila answers once the eBL is with that company, and a surrender goes back to the carrier, who decides in
// its own system and answers. Each request is kept with its answer (dcsa_requests).

type IssueTo = { partyName: string; sendToPlatform: string; identifyingCodes: { codeListProvider: string; partyCode: string; codeListName?: string }[] };
type IssuanceRequest = { document: Record<string, unknown> & { transportDocumentReference: string }; issueTo: IssueTo; eBLVisualisationByCarrier?: { name: string; content: string; contentType?: string }; issuanceManifestSignedContent: string };
type IssuanceManifest = { documentChecksum: string; issueToChecksum: string; eBLVisualisationByCarrierChecksum?: string };
type Code = "ISSU" | "BREQ" | "REFU";
const MAX_VISUAL = 25 * 1024 * 1024;

const keysOf = (p: Partner) => async (kid: string) => {
  const k = p.keys.find((x) => x.kid === kid);
  return k ? (await publicKeyFrom(k.jwk as never, ((k.jwk as { alg?: Alg }).alg ?? "RS256"))).key : null;
};
const outbound = (ctx: DcsaCtx, p: Partner) => ({ base: (p.baseUrl ?? "").replace(/\/$/, ""), token: unseal(ctx.secret, "dcsa-outbound", p.outboundSealed!) });
async function post(fetcher: typeof fetch, url: string, token: string, body: unknown) {
  try {
    return await fetcher(url, { method: "POST", signal: AbortSignal.timeout(30_000), headers: { authorization: `Bearer ${token}`, "content-type": "application/json", "api-version": "3" }, body: JSON.stringify(body) });
  } catch (e) { throw new Retry(`${url}: ${(e as Error).message}`); }
}

// ---------------------------------------------------------------- issuance (a carrier → Sila)

/**
 * PUT /v3/ebl-issuance-requests. What can be checked at once is (the request against DCSA's schema, the carrier's
 * signature on its manifest, the checksums of the document, the party and the visualisation); the eBL is then issued
 * by the worker and the carrier told the outcome on its /v3/ebl-issuance-responses.
 */
export async function issuanceRequest(pool: Pool, partner: Partner, body: unknown, clamav?: string): Promise<Reply> {
  if (partner.kind !== "carrier" || !partner.org) return { status: 403, error: "only a carrier issues eBLs" };
  const bad = check("issuance", "IssuanceRequest", body);
  if (bad.length) return { status: 400, error: bad.slice(0, 5).map((p) => `${p.path} ${p.message}`).join("; ") };
  const req = body as IssuanceRequest;
  let manifest: IssuanceManifest;
  try { manifest = (await verify(req.issuanceManifestSignedContent, keysOf(partner))).payload as IssuanceManifest; }
  catch (e) { return { status: 400, error: `the issuance manifest's signature: ${(e as Error).message}` }; }
  if (check("issuance", "IssuanceManifest", manifest).length) return { status: 400, error: "the issuance manifest isn't DCSA's" };
  const tdSum = checksum(req.document);
  if (manifest.documentChecksum !== tdSum) return { status: 400, error: "the issuance manifest is for another document" };
  if (manifest.issueToChecksum !== checksum(req.issueTo)) return { status: 400, error: "the issuance manifest is for another party" };
  const visual = req.eBLVisualisationByCarrier ? Buffer.from(req.eBLVisualisationByCarrier.content, "base64") : undefined;
  if ((visual ? sha256(visual) : undefined) !== manifest.eBLVisualisationByCarrierChecksum) return { status: 400, error: "the visualisation doesn't match the issuance manifest" };
  if (visual && visual.length > MAX_VISUAL) return { status: 400, error: "the visualisation is larger than this platform takes (25 MB)" };
  // checked as any upload is: a plain PDF or image, and the antivirus's word when there is one
  const ok = visual ? await admissible(visual, clamav) : undefined;
  if (ok && !ok.ok) return ok.code === "scan_unavailable" ? { status: 503, error: "the visualisation can't be scanned right now; send it again shortly" } : { status: 400, error: "the visualisation isn't a plain PDF or image, or the antivirus refused it" };

  const id = randomUUID();
  const { eBLVisualisationByCarrier: v, ...kept } = req;
  const meta = v && visual && ok?.ok ? { name: v.name.slice(0, 255), size: visual.length, sha256: sha256(visual), mime: ok.mime } : undefined;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const ins = await client.query("insert into dcsa_requests (id, kind, direction, partner, reference, td_checksum, body, state) values ($1, 'issuance', 'in', $2, $3, $4, $5, 'received') on conflict do nothing",
      [id, partner.id, req.document.transportDocumentReference, tdSum, { ...kept, ...(meta ? { visual: meta } : {}) }]);
    // the same transport document reference again: issued already, or pending (DCSA's 409)
    if (!ins.rowCount) { await client.query("ROLLBACK"); return { status: 409, error: "this transport document reference was used before" }; }
    if (visual && meta) {
      await keepBytes(client, meta.sha256, visual, meta.mime, `dcsa:${partner.id}`);
      await client.query("insert into blob_uploads (sha256, by) values ($1, $2) on conflict do nothing", [meta.sha256, `dcsa:${partner.id}`]);
    }
    await queueJob(client as unknown as Q, "issue", id);
    await client.query("COMMIT");
  } catch (e) { await client.query("ROLLBACK").catch(() => {}); throw e; } finally { client.release(); }
  return { status: 204 };
}

/** Decide an issuance (once) and tell the carrier (until it acknowledges). */
async function issue(pool: Pool, ctx: DcsaCtx, id: string, fetcher: typeof fetch): Promise<string> {
  const row = (await pool.query<{ partner: string; reference: string; td_checksum: string; body: IssuanceRequest & { visual?: { name: string; size: number; sha256: string; mime: string } }; state: string; answer: { code: Code; reason?: string; told?: boolean } | null }>(
    "select partner, reference, td_checksum, body, state, answer from dcsa_requests where id = $1 and kind = 'issuance' and direction = 'in'", [id])).rows[0];
  if (!row) return "SKIP";
  const partner = (await pool.query("select * from dcsa_partners where id = $1", [row.partner])).rows[0];
  let answer = row.answer;
  if (!answer) {
    const req = row.body;
    const holder = req.issueTo.sendToPlatform === ctx.platform ? ours(ctx, req.issueTo.identifyingCodes) : null;
    let doc: string | null = null;
    if (req.issueTo.sendToPlatform !== ctx.platform) answer = { code: "REFU", reason: `this platform issues to its own parties; ${req.issueTo.sendToPlatform} isn't this platform` };
    else if (!holder) answer = { code: "BREQ", reason: "the party to issue to isn't named by this platform's code" };
    else {
      const out = await execute(pool, SYSTEM, "eblIssuedByCarrier", [partner.org, {
        ...tdFields(ctx, req.document), holder, td: row.td_checksum, ...(row.body.visual ? { file: row.body.visual } : {}),
      }], `dcsa-iss:${id}`);
      if (out.changed) ctx.publish?.({ orgs: out.orgs, shipments: out.shipments });
      doc = out.result as string | null;
      answer = doc ? { code: "ISSU" } : { code: "REFU", reason: "the party can't hold eBLs on this platform, or this document was issued before" };
    }
    await pool.query("update dcsa_requests set state = $2, answer = $3, doc = $4, updated_at = now() where id = $1", [id, answer.code === "ISSU" ? "issued" : "refused", answer, doc]);
  }
  if (answer.told) return answer.code;
  if (!partner?.base_url || !partner.outbound_sealed) throw new Retry("no address or credential to answer the carrier with");
  const { base, token } = outbound(ctx, { baseUrl: partner.base_url, outboundSealed: partner.outbound_sealed } as Partner);
  const res = await post(fetcher, `${base}/v3/ebl-issuance-responses`, token, { transportDocumentReference: row.reference, issuanceResponseCode: answer.code, ...(answer.reason ? { reason: answer.reason.slice(0, 255) } : {}) });
  if (res.status !== 204 && res.status !== 200) throw new Retry(`the carrier answered HTTP ${res.status}`);
  await pool.query("update dcsa_requests set answer = answer || '{\"told\": true}'::jsonb, updated_at = now() where id = $1", [id]);
  return answer.code;
}

// ---------------------------------------------------------------- surrender (Sila → the carrier, and its answer)

/** The eBL, its carrier's connection, and who held it along the way, for a surrender request. */
async function loadDoc(pool: Pool, docId: string) {
  const slice = new Slice(pool as unknown as Q);
  await slice.load({ docs: [docId] }, null);
  const doc = slice.st.docs[docId];
  const e = eblOf(doc);
  if (!e) return null;
  await slice.orgs(e.steps.flatMap((x) => [x.by, x.to]));
  return { st: slice.st, doc };
}
const chainOf = (ctx: DcsaCtx, st: State, doc: Doc) => eblOf(doc)!.steps.filter((x) => x.kind === "issued" || x.kind === "endorsed" || x.kind === "returned").map((x) => {
  const p = (org: string) => ({ partyName: (st.orgs[org]?.name.en ?? org).slice(0, 70), eblPlatform: ctx.platform, identifyingCodes: [{ codeListProvider: ctx.platform, partyCode: org }] });
  return { actionDateTime: new Date(x.at).toISOString(), actionCode: x.kind === "issued" ? "ISSUE" : "ENDORSE_TO_ORDER", actor: p(x.by), recipient: p(x.to) };
});

/** Send the holder's surrender to the carrier (once; the same request on every retry). */
async function surrender(pool: Pool, ctx: DcsaCtx, docId: string, fetcher: typeof fetch): Promise<string> {
  const got = await loadDoc(pool, docId);
  const doc = got?.doc;
  if (!got || !doc || !isSurrenderingEbl(doc)) return "SKIP";
  const e = eblOf(doc)!, step = e.steps.length;
  const refuse = async (why: string) => {
    const out = await execute(pool, SYSTEM, "surrenderAnswered", [doc.id, false, why], `dcsa-sur-fail:${doc.id}:${step}`);
    if (out.changed) ctx.publish?.({ orgs: out.orgs, shipments: out.shipments });
    return "REFUSED";
  };
  const partner = (await pool.query("select * from dcsa_partners where kind = 'carrier' and org = $1 and base_url is not null and outbound_sealed is not null order by created_at limit 1", [e.carrier])).rows[0];
  if (!partner) return refuse("Sila can't reach this carrier");
  let row = (await pool.query<{ id: string; body: Record<string, unknown> }>("select id, body from dcsa_requests where kind = 'surrender' and direction = 'out' and doc = $1 and state = 'sending' order by created_at desc limit 1", [doc.id])).rows[0];
  if (!row) {
    const paper = e.dcsa?.asked === "paper";
    const body = {
      surrenderRequestReference: randomUUID(), transportDocumentReference: doc.number.slice(0, 20), surrenderRequestCode: paper ? "AREQ" : "SREQ",
      ...(paper ? { reasonCode: "SWTP" } : {}), endorsementChain: chainOf(ctx, got.st, doc),
    };
    const problems = check("surrender", "SurrenderRequestDetails", body);
    if (problems.length) return refuse(`the request isn't DCSA's: ${problems[0].path} ${problems[0].message}`);
    row = { id: randomUUID(), body };
    await pool.query("insert into dcsa_requests (id, kind, direction, partner, reference, td_checksum, body, state, doc) values ($1, 'surrender', 'out', $2, $3, $4, $5, 'sending', $6)",
      [row.id, partner.id, body.surrenderRequestReference, e.dcsa?.td ?? null, body, doc.id]);
  }
  const { base, token } = outbound(ctx, { baseUrl: partner.base_url, outboundSealed: partner.outbound_sealed } as Partner);
  const res = await post(fetcher, `${base}/v3/ebl-surrender-requests`, token, row.body);
  if (res.status >= 500 || res.status === 429 || res.status === 408) throw new Retry(`the carrier answered HTTP ${res.status}`);
  if (res.status !== 204 && res.status !== 200) {
    await pool.query("update dcsa_requests set state = 'failed', answer = $2, updated_at = now() where id = $1", [row.id, { status: res.status }]);
    return refuse(`the carrier refused the request (HTTP ${res.status})`);
  }
  await pool.query("update dcsa_requests set state = 'sent', updated_at = now() where id = $1", [row.id]);
  return "SENT";
}

/** POST /v3/ebl-surrender-responses: the carrier's decision on a surrender Sila sent it (one answer per request). */
export async function surrenderResponse(pool: Pool, ctx: DcsaCtx, partner: Partner, body: unknown): Promise<Reply> {
  if (partner.kind !== "carrier") return { status: 403, error: "only a carrier answers surrenders" };
  const bad = check("surrender", "SurrenderRequestAnswer", body);
  if (bad.length) return { status: 400, error: bad.slice(0, 5).map((p) => `${p.path} ${p.message}`).join("; ") };
  const a = body as { surrenderRequestReference: string; action: "SURR" | "SREJ"; comments?: string };
  const row = (await pool.query<{ id: string; state: string; doc: string }>("select id, state, doc from dcsa_requests where partner = $1 and kind = 'surrender' and direction = 'out' and reference = $2", [partner.id, a.surrenderRequestReference])).rows[0];
  if (!row) return { status: 404, error: "no surrender request with that reference" };
  if (row.state === "accepted" || row.state === "rejected") return { status: 409, error: "this surrender request was answered already" };
  const out = await execute(pool, SYSTEM, "surrenderAnswered", [row.doc, a.action === "SURR", a.comments?.slice(0, 255)], `dcsa-sur:${row.id}`);
  if (out.changed) ctx.publish?.({ orgs: out.orgs, shipments: out.shipments });
  await pool.query("update dcsa_requests set state = $2, answer = $3, updated_at = now() where id = $1", [row.id, a.action === "SURR" ? "accepted" : "rejected", a]);
  return { status: 204 };
}

/** One DCSA job from the outbox. */
export function runJob(pool: Pool, ctx: DcsaCtx, job: string, ref: string, fetcher: typeof fetch = fetch) {
  if (job === "issue") return issue(pool, ctx, ref, fetcher);
  if (job === "surrender") return surrender(pool, ctx, ref, fetcher);
  return Promise.resolve("SKIP");
}
