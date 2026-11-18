import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import type { Doc, Org, Shipment, State } from "@core/types";
import { isLocode } from "@core/places";
import { open as unseal } from "../auth/crypto";
import type { Config } from "../config";
import { execute, systemCaller } from "../core/execute";
import { Slice } from "../core/slice";
import type { Q } from "../db/q";
import type { Change } from "../http/bus";
import { admissible } from "../lib/scan";
import { blobBytes, keepBytes } from "../core/blobs";
import { eblReady } from "@core/policy";
import { checksum, publicKeyFrom, sha256, signerFrom, verify, type Alg, type Signer } from "./jws";
import { check } from "./schema";
import { silaCodes, transportDocument, type IdentifyingCode, type TD } from "./td";
import { billShipper, eblHolderOf, eblOf, eblStage, isSilaBill } from "@core/bills";

// DCSA PINT 3.0 (spec/ebl-pint-3.0.0.json): eBLs moving between platforms in signed envelopes. The envelope's manifest
// and every entry of its transfer chain are JWS-signed by the platform that wrote them; the receiver checks each
// against that platform's registered keys, and that the checksums tie the chain together and to the transport
// document. The receiver's answer is signed too, and its signed response code decides the outcome, not the HTTP
// status. Sila is a receiver (/v3/envelopes) and a sender (deliver).

export type Partner = { id: string; kind: string; name: string; platform: string | null; org: string | null; baseUrl: string | null; keys: { kid: string; jwk: Record<string, unknown> }[]; outboundSealed: string | null };
/** `clamav`: the antivirus every file a partner sends goes through, as an upload does */
export type DcsaCtx = { platform: string; signer: Signer; secret: string; publish?: (c: Change) => void; clamav?: string };
type Envelope = { transportDocument: TD; envelopeManifestSignedContent: string; envelopeTransferChain: string[] };
type DocMeta = { name: string; size: number; mediaType: string; documentChecksum: string };
type Manifest = { transportDocumentChecksum: string; lastEnvelopeTransferChainEntrySignedContentChecksum: string; eBLVisualisationByCarrier?: DocMeta; supportingDocuments?: DocMeta[] };
type Party = { partyName: string; eblPlatform: string; identifyingCodes: IdentifyingCode[] };
type Tx = { actionCode: string; actor: Party; recipient?: Party; actionDateTime: string; comments?: string };
type Entry = { eblPlatform: string; transportDocumentChecksum: string; previousEnvelopeTransferChainEntrySignedContentChecksum?: string; issuanceManifestSignedContent?: string; transactions: Tx[] };
export type Code = "RECE" | "DUPE" | "BSIG" | "BENV" | "INCD" | "MDOC" | "DISE";
export type Finished = { lastEnvelopeTransferChainEntrySignedContentChecksum: string; responseCode: Code; reason?: string; duplicateOfAcceptedEnvelopeTransferChainEntrySignedContent?: string; missingAdditionalDocumentChecksums?: string[]; receivedAdditionalDocumentChecksums?: string[] };
/** An answer to a partner: a signed response, a JSON body, or an error in DCSA's ErrorResponse form. */
export type Reply = { status: number; signed?: string; json?: unknown; error?: string };

export const SYSTEM = systemCaller();
/** The status each signed response code goes with (the code decides; the status only follows it). */
const STATUS: Record<Code, number> = { RECE: 200, DUPE: 200, BSIG: 422, BENV: 422, INCD: 409, MDOC: 409, DISE: 409 };
/** Transactions Sila takes in a chain: possession comes to Sila by ISSUE, TRANSFER, or a carrier refusing a surrender
 * (SREJ, the eBL handed back); endorsements, signatures and earlier surrenders travel with them. */
const TAKEN = new Set(["ISSUE", "TRANSFER", "ENDORSE", "ENDORSE_TO_ORDER", "BLANK_ENDORSE", "SIGN", "SURRENDER_FOR_DELIVERY", "SURRENDER_FOR_AMENDMENT", "SACC", "SREJ"]);
const POSSESSION = new Set(["ISSUE", "TRANSFER", "SREJ"]);
const MAX_DOCUMENT = 25 * 1024 * 1024;

/**
 * eBLs with other eBL platforms and with carriers' own systems (DCSA PINT, Issuance and Surrender) are set aside for now
 * (the owner, 5 November): an eBL is issued, held and ended on Sila, and nothing comes in from outside it. The code stays
 * as it is, tested in its own lane (dcsa.test.ts hands the app its interop itself): turning this on brings it back.
 */
export const EBL_INTEROP = false;
/** Interop is on when it is turned on above and Sila has its DCSA platform code and its signing key. */
export async function dcsaFrom(config: Config, publish?: (c: Change) => void): Promise<DcsaCtx | null> {
  if (!EBL_INTEROP || !config.DCSA_PLATFORM || !config.DCSA_SIGNING_KEY) return null;
  const raw = config.DCSA_SIGNING_KEY.includes("BEGIN") ? config.DCSA_SIGNING_KEY : Buffer.from(config.DCSA_SIGNING_KEY, "base64").toString("utf8");
  return { platform: config.DCSA_PLATFORM, signer: await signerFrom(raw.replace(/\\n/g, "\n"), config.DCSA_SIGNING_ALG as Alg), secret: config.APP_SECRET, publish, clamav: config.CLAMAV };
}

const partnerRow = (r: Record<string, unknown>): Partner => ({ id: r.id as string, kind: r.kind as string, name: r.name as string, platform: (r.platform as string) ?? null, org: (r.org as string) ?? null, baseUrl: (r.base_url as string) ?? null, keys: (r.keys as Partner["keys"]) ?? [], outboundSealed: (r.outbound_sealed as string) ?? null });
export async function partnerByKey(pool: Pool, token: string): Promise<Partner | null> {
  if (!token) return null;
  const r = (await pool.query("select * from dcsa_partners where inbound_key_hash = $1", [sha256(token)])).rows[0];
  return r ? partnerRow(r) : null;
}
export async function partnerByPlatform(pool: Pool, platform: string): Promise<Partner | null> {
  const r = (await pool.query("select * from dcsa_partners where platform = $1 and kind = 'platform' order by created_at limit 1", [platform])).rows[0];
  return r ? partnerRow(r) : null;
}
/** The platforms an eBL can be sent to: registered, with an address and a credential to call them with. */
export async function platforms(pool: Pool): Promise<{ platform: string; name: string }[]> {
  return (await pool.query<{ platform: string; name: string }>("select platform, name from dcsa_partners where kind = 'platform' and base_url is not null and outbound_sealed is not null order by name")).rows;
}
/** The keys a platform signs with: its registered keys (and Sila's own, for entries Sila wrote earlier). */
function keysOf(pool: Pool, ctx: DcsaCtx) {
  return (platform: string) => async (kid: string) => {
    if (platform === ctx.platform && kid === ctx.signer.kid) return (await publicKeyFrom(ctx.signer.publicJwk as never, ctx.signer.alg)).key;
    const p = await partnerByPlatform(pool, platform);
    const k = p?.keys.find((x) => x.kid === kid);
    return k ? (await publicKeyFrom(k.jwk as never, ((k.jwk as { alg?: Alg }).alg ?? "RS256"))).key : null;
  };
}
/**
 * An issuance manifest's key by its id: the issuing platform's own, or a carrier's registered with Sila. `by` names
 * the carrier on Sila whose own key it was, the only case where the manifest speaks for a carrier Sila knows.
 */
class Unknown extends Error {}
function manifestKey(pool: Pool, ctx: DcsaCtx, platform: string, by: { carrier?: string }) {
  return async (kid: string) => {
    const own = await keysOf(pool, ctx)(platform)(kid);
    if (own) return own;
    const r = (await pool.query<{ org: string | null; jwk: Record<string, unknown> }>("select p.org, k->'jwk' as jwk from dcsa_partners p, jsonb_array_elements(p.keys) k where k->>'kid' = $1 and p.kind = 'carrier' limit 1", [kid])).rows[0];
    if (!r) throw new Unknown(kid);
    if (r.org) by.carrier = r.org;
    return (await publicKeyFrom(r.jwk as never, ((r.jwk as { alg?: Alg }).alg ?? "RS256"))).key;
  };
}
export const payloadOf = <T>(jws: string): T => JSON.parse(Buffer.from(jws.split(".")[1] ?? "", "base64url").toString("utf8")) as T;
const signedReply = async (ctx: DcsaCtx, f: Finished): Promise<Reply> => ({ status: STATUS[f.responseCode], signed: await ctx.signer.sign(f) });
const docsOf = (m: Manifest) => [m.eBLVisualisationByCarrier, ...(m.supportingDocuments ?? [])].filter((d): d is DocMeta => !!d);

/** The company on Sila a party names by Sila's codes; several codes for one party must not point at different ones. */
export function ours(ctx: DcsaCtx, codes: IdentifyingCode[] | undefined): string | null {
  const ids = [...new Set((codes ?? []).filter((c) => c.codeListProvider === ctx.platform || (c.codeListProvider === "ZZZ" && c.codeListName === "SILA")).map((c) => c.partyCode))];
  return ids.length === 1 ? ids[0] : null;
}

/** The company on Sila the chain's last transaction hands possession to, if it does. */
function possessor(ctx: DcsaCtx, entry: Entry): string | null {
  const last = entry.transactions[entry.transactions.length - 1];
  if (!last || !POSSESSION.has(last.actionCode) || !last.recipient || last.recipient.eblPlatform !== ctx.platform) return null;
  return ours(ctx, last.recipient.identifyingCodes);
}

/** The carrier as its own platform names it: the actor of the chain's ISSUE, when it gives a code to reach it by. */
function carrierParty(entries: Entry[]) {
  const issue = entries[0]?.transactions[0];
  const code = issue?.actionCode === "ISSUE" ? issue.actor.identifyingCodes?.[0] : undefined;
  if (!issue || !code) return undefined;
  return { name: issue.actor.partyName.slice(0, 70), platform: issue.actor.eblPlatform.slice(0, 4), code: code.partyCode.slice(0, 150), codeList: code.codeListProvider.slice(0, 100), ...(code.codeListName ? { codeListName: code.codeListName.slice(0, 100) } : {}) };
}

/**
 * Double spending: an envelope for an eBL that Sila holds now, or one whose chain doesn't run through the entry Sila
 * last sent it away with, contradicts what Sila knows of it.
 */
async function disputed(pool: Pool, tdSum: string, chainSums: string[]): Promise<string | null> {
  const held = (await pool.query<{ id: string; state: string; purpose: string | null }>("select id, data->'ebl'->>'state' as state, data->'ebl'->'dcsa'->>'purpose' as purpose from docs where data->'ebl'->'dcsa'->>'td' = $1", [tdSum])).rows;
  // away: held on another platform, or surrendered to its carrier there (who may hand it back)
  if (held.some((d) => !(d.state === "elsewhere" || (d.state === "surrendered" && d.purpose === "surrender")))) return "this eBL is held on this platform";
  const out = (await pool.query<{ last: string }>("select last_entry_checksum as last from dcsa_envelopes where direction = 'out' and td_checksum = $1 and state = 'accepted' order by updated_at desc limit 1", [tdSum])).rows[0];
  if (out && !chainSums.includes(out.last)) return "the transfer chain doesn't include this platform's last transfer of this eBL";
  return null;
}

/** What Sila keeps of a DCSA transport document on the eBL: its reference, form, parties as named, ship and cargo. */
export function tdFields(ctx: DcsaCtx, doc: TD) {
  const td = doc as Record<string, any>;
  const items = (td.consignmentItems ?? []) as { cargoItems?: { cargoGrossWeight?: { value: number; unit: string }; outerPackaging?: { numberOfPackages?: number } }[] }[];
  const cargo = items.flatMap((c) => c.cargoItems ?? []);
  const vv = td.transports?.vesselVoyages?.[0];
  const pol = td.transports?.portOfLoading;
  const consignee = ours(ctx, td.documentParties?.consignee?.identifyingCodes);
  return {
    number: String(td.transportDocumentReference).slice(0, 20), toOrder: !!td.isToOrder,
    issuedAt: new Date(td.issueDate && !Number.isNaN(Date.parse(td.issueDate)) ? td.issueDate : Date.now()).toISOString(),
    shipper: String(td.documentParties?.shipper?.partyName ?? "").slice(0, 70), ...(consignee ? { consignee } : {}),
    ...(vv?.vesselName ? { vessel: String(vv.vesselName).slice(0, 50) } : {}), ...(vv?.carrierExportVoyageNumber ? { voyage: String(vv.carrierExportVoyageNumber).slice(0, 50) } : {}),
    containers: ((td.utilizedTransportEquipments ?? []) as { equipment?: { equipmentReference?: string } }[]).map((u) => String(u.equipment?.equipmentReference ?? "").slice(0, 11)).filter(Boolean).slice(0, 500),
    packages: cargo.reduce((n, c) => n + (c.outerPackaging?.numberOfPackages ?? 0), 0),
    grossKg: Math.round(cargo.reduce((n, c) => n + (c.cargoGrossWeight?.unit === "LBR" ? c.cargoGrossWeight.value * 0.45359237 : c.cargoGrossWeight?.value ?? 0), 0) * 1000) / 1000,
    ...(pol?.locationName || pol?.UNLocationCode ? { pol: String(pol.locationName ?? pol.UNLocationCode).slice(0, 100) } : {}),
    ...(isLocode(pol?.UNLocationCode) ? { polCode: pol.UNLocationCode as string } : {}),
    // (the day shipped on board, and the planned arrival, where the document gives them)
    ...(td.shippedOnBoardDate && !Number.isNaN(Date.parse(td.shippedOnBoardDate)) ? { onBoard: new Date(td.shippedOnBoardDate).toISOString() } : {}),
    ...(td.transports?.plannedArrivalDate && !Number.isNaN(Date.parse(td.transports.plannedArrivalDate)) ? { eta: new Date(td.transports.plannedArrivalDate).toISOString() } : {}),
  };
}

// ---------------------------------------------------------------- receiving

/** POST /v3/envelopes: check the envelope, its manifest and its whole chain, then start the transfer. */
export async function startTransfer(pool: Pool, ctx: DcsaCtx, partner: Partner, body: unknown): Promise<Reply> {
  const bad = check("pint", "EblEnvelope", body);
  if (bad.length) return { status: 400, error: bad.slice(0, 5).map((p) => `${p.path} ${p.message}`).join("; ") };
  const env = body as Envelope;
  const tdSum = checksum(env.transportDocument);
  const last = env.envelopeTransferChain[env.envelopeTransferChain.length - 1];
  const lastSum = sha256(last);
  const reject = (responseCode: Code, reason: string) => signedReply(ctx, { lastEnvelopeTransferChainEntrySignedContentChecksum: lastSum, responseCode, reason: reason.slice(0, 255) });
  if (!partner.platform) return reject("BENV", "the sender isn't registered as an eBL platform");

  // the manifest, signed by the sending platform, ties the envelope together
  const keys = keysOf(pool, ctx);
  let manifest: Manifest;
  try { manifest = (await verify(env.envelopeManifestSignedContent, keys(partner.platform))).payload as Manifest; }
  catch (e) { return reject("BSIG", `manifest: ${(e as Error).message}`); }
  if (check("pint", "EnvelopeManifest", manifest).length) return reject("BENV", "the manifest isn't a valid envelope manifest");
  if (manifest.transportDocumentChecksum !== tdSum || manifest.lastEnvelopeTransferChainEntrySignedContentChecksum !== lastSum) return reject("BENV", "the manifest doesn't match the envelope");

  // every entry, signed by the platform that wrote it, linked to the one before and to this transport document
  let prev: string | undefined, entry: Entry | undefined;
  const sums: string[] = [];
  // the carrier on Sila the transport document names, when its own key signed the issuance manifest
  const signedBy: { carrier?: string } = {};
  for (const [i, jws] of env.envelopeTransferChain.entries()) {
    let e: Entry;
    try {
      const claimed = payloadOf<Entry>(jws).eblPlatform;
      e = (await verify(jws, keys(String(claimed ?? "")))).payload as Entry;
    } catch (err) { return reject("BSIG", `transfer chain entry ${i + 1}: ${(err as Error).message}`); }
    if (check("pint", "EnvelopeTransferChainEntry", e).length) return reject("BENV", `transfer chain entry ${i + 1} isn't a valid entry`);
    if (e.transportDocumentChecksum !== tdSum) return reject("BENV", `transfer chain entry ${i + 1} is for another transport document`);
    if (i === 0 ? !!e.previousEnvelopeTransferChainEntrySignedContentChecksum : e.previousEnvelopeTransferChainEntrySignedContentChecksum !== prev) return reject("BENV", `transfer chain entry ${i + 1} doesn't follow the one before`);
    if (i === 0) {
      if (!e.issuanceManifestSignedContent || e.transactions[0]?.actionCode !== "ISSUE") return reject("BENV", "the first entry must carry the issuance manifest and start with ISSUE");
      // the issuance manifest is the carrier's: checked against its key when the carrier is registered here
      if (payloadOf<{ documentChecksum?: string }>(e.issuanceManifestSignedContent).documentChecksum !== tdSum) return reject("BENV", "the issuance manifest is for another transport document");
      try { await verify(e.issuanceManifestSignedContent, manifestKey(pool, ctx, e.eblPlatform, signedBy)); }
      catch (err) { if (!(err instanceof Unknown)) return reject("BSIG", `issuance manifest: ${(err as Error).message}`); }
    } else if (e.transactions.some((t) => t.actionCode === "ISSUE")) return reject("BENV", `transfer chain entry ${i + 1} issues the eBL again`);
    prev = sha256(jws); sums.push(prev); entry = e;
  }
  if (entry!.eblPlatform !== partner.platform) return reject("BSIG", "the last entry wasn't written by the sending platform");
  const odd = entry!.transactions.find((t) => !TAKEN.has(t.actionCode));
  if (odd) return reject("BENV", `${odd.actionCode} isn't taken over PINT on this platform`);
  const holder = possessor(ctx, entry!);
  // the same test as receiver validation: a verified trading company, not suspended or held
  const org = holder ? (await pool.query<{ data: Org }>("select data from orgs where id = $1 and kind = 'trading'", [holder])).rows[0]?.data : undefined;
  if (!org || !eblReady({ orgs: { [org.id]: org } }, org.id)) return reject("BENV", "the recipient isn't a company that can receive eBLs on this platform");
  const code = String((env.transportDocument as { carrierCode?: unknown }).carrierCode ?? "");
  const carrierOrg = signedBy.carrier && code && (await pool.query("select 1 from orgs where id = $1 and data->'carrier'->>'code' = $2", [signedBy.carrier, code])).rowCount ? signedBy.carrier : undefined;

  // the same envelope again
  const seen = (await pool.query("select 1 from dcsa_envelopes where last_entry_checksum = $1 and direction = 'in' and state = 'accepted'", [lastSum])).rowCount;
  if (seen) return signedReply(ctx, { lastEnvelopeTransferChainEntrySignedContentChecksum: lastSum, responseCode: "DUPE", duplicateOfAcceptedEnvelopeTransferChainEntrySignedContent: last });
  const dispute = await disputed(pool, tdSum, sums);
  if (dispute) return reject("DISE", dispute);

  // a new start for the same eBL from the same platform: it is retrying, and the earlier start lapses
  await pool.query("update dcsa_envelopes set state = 'superseded', updated_at = now() where direction = 'in' and partner = $1 and td_checksum = $2 and state = 'started'", [partner.id, tdSum]);
  if (docsOf(manifest).some((d) => d.size > MAX_DOCUMENT)) return reject("BENV", "a document is larger than this platform takes (25 MB)");
  const wanted = docsOf(manifest).map((d) => d.documentChecksum);
  // only what this partner itself delivered before counts as here: a checksum is no proof of holding the file
  const have = new Set((await pool.query<{ sha256: string }>("select sha256 from blob_uploads where sha256 = any($1) and by = $2", [wanted, `dcsa:${partner.id}`])).rows.map((r) => r.sha256));
  const missing = [...new Set(wanted.filter((c) => !have.has(c)))];
  const reference = randomUUID();
  await pool.query("insert into dcsa_envelopes (reference, direction, partner, td_checksum, last_entry_checksum, envelope, missing, state) values ($1, 'in', $2, $3, $4, $5, $6, 'started')",
    [reference, partner.id, tdSum, lastSum, { ...env, manifest, ...(carrierOrg ? { carrierOrg } : {}) }, missing]);
  return { status: 201, json: { envelopeReference: reference, transportDocumentChecksum: tdSum, lastEnvelopeTransferChainEntrySignedContentChecksum: lastSum, missingAdditionalDocumentChecksums: missing } };
}

type InRow = { envelope: Envelope & { manifest: Manifest; carrierOrg?: string }; missing: string[]; state: string; last_entry_checksum: string; td_checksum: string; response: { signed?: string; code?: Code } | null };
const inbound = async (pool: Pool, partner: Partner, reference: string) => (await pool.query<InRow>(
  "select envelope, missing, state, last_entry_checksum, td_checksum, response from dcsa_envelopes where reference = $1 and partner = $2 and direction = 'in'", [reference, partner.id])).rows[0];

/** PUT /v3/envelopes/{ref}/additional-documents/{checksum}: one of the documents the manifest lists. */
export async function putDocument(pool: Pool, ctx: DcsaCtx, partner: Partner, reference: string, sum: string, body: unknown): Promise<Reply> {
  const row = await inbound(pool, partner, reference);
  if (!row || row.state !== "started") return { status: 404, error: "no transfer in progress with that reference" };
  const incd = (reason: string) => signedReply(ctx, { lastEnvelopeTransferChainEntrySignedContentChecksum: row.last_entry_checksum, responseCode: "INCD", reason });
  const meta = docsOf(row.envelope.manifest).find((d) => d.documentChecksum === sum);
  if (!meta) return incd("the manifest doesn't list this document");
  if (typeof body !== "string" || !/^[A-Za-z0-9+/]*={0,2}$/.test(body)) return { status: 400, error: "the body is the document in base64, as a JSON string" };
  const bytes = Buffer.from(body, "base64");
  if (bytes.length !== meta.size || sha256(bytes) !== sum) return incd("the document doesn't match its checksum or size");
  // kept as what its bytes are, never as the media type it claims, and checked as any upload is
  const ok = await admissible(bytes, ctx.clamav);
  if (!ok.ok) return ok.code === "scan_unavailable" ? { status: 503, error: "the document can't be scanned right now; send it again shortly" } : incd("the document isn't a plain PDF or image, or the antivirus refused it");
  const mime = ok.mime;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await keepBytes(client, sum, bytes, mime, `dcsa:${partner.id}`);
    await client.query("insert into blob_uploads (sha256, by) values ($1, $2) on conflict do nothing", [sum, `dcsa:${partner.id}`]);
    await client.query("update dcsa_envelopes set missing = array_remove(missing, $2), updated_at = now() where reference = $1", [reference, sum]);
    await client.query("COMMIT");
  } catch (e) { await client.query("ROLLBACK").catch(() => {}); throw e; } finally { client.release(); }
  return { status: 204 };
}

/** PUT /v3/envelopes/{ref}/finish-transfer: every document is here; the eBL goes to its recipient on Sila. */
export async function finishTransfer(pool: Pool, ctx: DcsaCtx, partner: Partner, reference: string): Promise<Reply> {
  const row = await inbound(pool, partner, reference);
  if (!row || row.state === "superseded") return { status: 404, error: "no transfer with that reference" };
  // finished before: the same answer again
  if (row.response?.signed) return { status: STATUS[row.response.code ?? "RECE"], signed: row.response.signed };
  if (row.state !== "started") return { status: 404, error: "no transfer in progress with that reference" };
  const lastSum = row.last_entry_checksum;
  const close = async (state: "accepted" | "rejected", f: Finished, doc?: string) => {
    const r = await signedReply(ctx, f);
    await pool.query("update dcsa_envelopes set state = $2, response = $3, doc = $4, updated_at = now() where reference = $1", [reference, state, { signed: r.signed, code: f.responseCode }, doc ?? null]);
    return r;
  };
  if (row.missing.length) return signedReply(ctx, { lastEnvelopeTransferChainEntrySignedContentChecksum: lastSum, responseCode: "MDOC", missingAdditionalDocumentChecksums: row.missing });
  const env = row.envelope;
  const entries = env.envelopeTransferChain.map((j) => payloadOf<Entry>(j));
  // what Sila knows may have changed since the start
  const dispute = await disputed(pool, row.td_checksum, env.envelopeTransferChain.map(sha256));
  if (dispute) return close("rejected", { lastEnvelopeTransferChainEntrySignedContentChecksum: lastSum, responseCode: "DISE", reason: dispute });

  const holder = possessor(ctx, entries[entries.length - 1])!;
  const history = entries.flatMap((e) => e.transactions.map((t) => ({
    action: t.actionCode.slice(0, 50), by: t.actor.partyName.slice(0, 70), ...(t.recipient ? { to: t.recipient.partyName.slice(0, 70) } : {}), on: e.eblPlatform.slice(0, 4),
    at: new Date(Number.isNaN(Date.parse(t.actionDateTime)) ? Date.now() : t.actionDateTime).toISOString(),
  }))).slice(-200);
  const visual = env.manifest.eBLVisualisationByCarrier;
  const blob = visual ? (await pool.query<{ mime: string; size: number }>("select mime, size from blobs where sha256 = $1", [visual.documentChecksum])).rows[0] : undefined;
  const td = env.transportDocument as Record<string, any>;
  const out = await execute(pool, SYSTEM, "receiveEbl", [{
    ...tdFields(ctx, env.transportDocument), holder, platform: entries[0].eblPlatform, td: row.td_checksum,
    // a carrier on Sila only when its own key signed the issuance; otherwise one known by the name the document gives
    carrier: { name: String(td.documentParties?.issuingParty?.partyName ?? td.carrierCode ?? "").slice(0, 70), code: env.carrierOrg && td.carrierCode ? String(td.carrierCode).slice(0, 4) : undefined, provider: td.carrierCodeListProvider === "NMFTA" ? "NMFTA" : "SMDG" },
    history, ...(carrierParty(entries) ? { carrierParty: carrierParty(entries) } : {}),
    ...(visual && blob && Number(blob.size) === visual.size ? { file: { name: visual.name.slice(0, 255), size: visual.size, sha256: visual.documentChecksum, mime: blob.mime } } : {}),
  }], `pint-in:${reference}`);
  if (out.changed) ctx.publish?.({ orgs: out.orgs, shipments: out.shipments });
  const docId = out.result as string | null;
  if (!docId) return close("rejected", { lastEnvelopeTransferChainEntrySignedContentChecksum: lastSum, responseCode: "BENV", reason: "the eBL couldn't be placed with its recipient" });
  return close("accepted", { lastEnvelopeTransferChainEntrySignedContentChecksum: lastSum, responseCode: "RECE", receivedAdditionalDocumentChecksums: docsOf(env.manifest).map((d) => d.documentChecksum) }, docId);
}

/** POST /v3/receiver-validation: the name of a company on Sila that can receive eBLs (a verified trading company),
 * by its code. */
export async function validateReceiver(pool: Pool, ctx: DcsaCtx, body: unknown): Promise<Reply> {
  if (check("pint", "IdentifyingCode", body).length) return { status: 400, error: "the body is an identifying code" };
  const c = body as IdentifyingCode;
  const ours = c.codeListProvider === ctx.platform || (c.codeListProvider === "ZZZ" && c.codeListName === "SILA");
  const org = ours ? (await pool.query<{ data: Org }>("select data from orgs where id = $1 and kind = 'trading'", [c.partyCode])).rows[0]?.data : undefined;
  if (!org || org.suspended || org.verified !== "verified") return { status: 404, error: "no party that can receive eBLs with that code" };
  return { status: 200, json: { partyName: org.name.en.slice(0, 70) } };
}

// ---------------------------------------------------------------- sending

const party = (o: Org | undefined, platform: string): Party => ({ partyName: (o?.name.en ?? "").trim().slice(0, 70), eblPlatform: platform, identifyingCodes: o ? silaCodes(o, platform) : [] });

/** What an outgoing eBL needs: the document, its file, the companies named along its way. */
async function loadDoc(pool: Pool, docId: string) {
  const slice = new Slice(pool as unknown as Q);
  await slice.load({ docs: [docId] }, null);
  const doc = slice.st.docs[docId];
  const e = eblOf(doc);
  if (!e) return null;
  await slice.orgs(e.steps.flatMap((x) => [x.by, x.to]));
  const s = doc.shipment ? slice.st.shipments.find((x) => x.id === doc.shipment) : undefined;
  return { st: slice.st, s, doc };
}

/** Whether an eBL can leave Sila as it stands, and if not, what's missing (the holder sees this before sending). */
export async function readiness(pool: Pool, ctx: DcsaCtx, docId: string): Promise<string[]> {
  const got = await loadDoc(pool, docId);
  if (!got) return ["no such eBL"];
  if (eblOf(got.doc)!.dcsa?.td) return [];
  if (!got.s) return ["attach the eBL to its shipment file first"];
  return transportDocument(got.st, got.s, got.doc, ctx.platform).problems.map((p) => p.message);
}

/**
 * The envelope for an eBL leaving Sila: its transport document as it first left (or as it arrived), the chain so far,
 * and Sila's signed entry ending with the transfer to the other platform's party.
 */
export async function buildOutgoing(pool: Pool, ctx: DcsaCtx, st: State, s: Shipment | undefined, doc: Doc): Promise<{ envelope: Envelope; tdSum: string; lastSum: string } | { problems: string[] }> {
  const ebl = eblOf(doc)!, to = ebl.dcsa?.to;
  if (!to) return { problems: ["no recipient"] };
  // an eBL that came in carries its document and chain; one issued here gets its document the first time it leaves,
  // and keeps that document from then on
  const came = ebl.dcsa?.td ? (await pool.query<{ envelope: Envelope & { manifest?: Manifest } }>("select envelope from dcsa_envelopes where direction = 'in' and td_checksum = $1 and state = 'accepted' order by updated_at desc limit 1", [ebl.dcsa.td])).rows[0]?.envelope : undefined;
  // an eBL a connected carrier issued into Sila: the carrier's document and its own signed issuance manifest
  const issued = !came && ebl.dcsa?.api ? (await pool.query<{ body: { document: TD; issuanceManifestSignedContent: string; visual?: { name: string; size: number; sha256: string; mime: string } } }>(
    "select body from dcsa_requests where kind = 'issuance' and direction = 'in' and doc = $1 and state = 'issued' limit 1", [doc.id])).rows[0]?.body : undefined;
  let td: TD, chain: string[] = [], issuance: string | undefined, visual: DocMeta | undefined;
  if (came) { td = came.transportDocument; chain = [...came.envelopeTransferChain]; }
  else if (issued) {
    td = issued.document; issuance = issued.issuanceManifestSignedContent;
    if (issued.visual) visual = { name: issued.visual.name.slice(0, 100), size: issued.visual.size, mediaType: issued.visual.mime, documentChecksum: issued.visual.sha256 };
  } else {
    if (!s || !isSilaBill(s, doc.id)) return { problems: ["this eBL wasn't issued in Sila and didn't come from another platform"] };
    const frozen = (await pool.query<{ td: TD }>("select envelope->'transportDocument' as td from dcsa_envelopes where direction = 'out' and doc = $1 order by created_at limit 1", [doc.id])).rows[0]?.td;
    if (frozen) td = frozen;
    else {
      const made = transportDocument(st, s, doc, ctx.platform);
      if (made.problems.length) return { problems: made.problems.map((p) => p.message) };
      td = made.td;
    }
    const shipper = st.orgs[billShipper(s)!];
    const issueTo = { partyName: party(shipper, ctx.platform).partyName, sendToPlatform: ctx.platform, identifyingCodes: shipper ? silaCodes(shipper, ctx.platform) : [] };
    issuance = await ctx.signer.sign({ documentChecksum: checksum(td), issueToChecksum: checksum(issueTo) });
  }
  const tdSum = checksum(td);
  if (ebl.dcsa?.td && ebl.dcsa.td !== tdSum) return { problems: ["the transport document changed since this eBL first left Sila"] };
  const at = (iso: string) => new Date(iso).toISOString();
  const txs: Tx[] = [];
  const back = ebl.steps.findLastIndex((y) => y.kind === "received");
  for (const [i, x] of ebl.steps.entries()) {
    if (i <= back) continue;
    if (x.kind === "issued") txs.push({ actionCode: "ISSUE", actor: party(st.orgs[x.by], ctx.platform), recipient: party(st.orgs[x.to], ctx.platform), actionDateTime: at(x.at) });
    // a refused set's eBL goes back to its presenter by endorsement too (UCP 600, Art. 16)
    if (x.kind === "endorsed" || x.kind === "returned") txs.push(
      { actionCode: "ENDORSE_TO_ORDER", actor: party(st.orgs[x.by], ctx.platform), recipient: party(st.orgs[x.to], ctx.platform), actionDateTime: at(x.at) },
      { actionCode: "TRANSFER", actor: party(st.orgs[x.by], ctx.platform), recipient: party(st.orgs[x.to], ctx.platform), actionDateTime: at(x.at) });
  }
  const recipient: Party = { partyName: to.name.slice(0, 70), eblPlatform: to.platform, identifyingCodes: [{ codeListProvider: to.codeList, partyCode: to.code, ...(to.codeListName ? { codeListName: to.codeListName } : {}) }] };
  const surrender = ebl.dcsa?.purpose === "surrender";
  // when it left: the step that sent it (a transfer, or a surrender to the carrier on its platform)
  const sent = ebl.steps.findLast((x) => (x.kind === "transferred" || x.kind === "surrendered") && !x.code && x.platform)?.at ?? new Date().toISOString();
  const holder = party(st.orgs[eblHolderOf(doc)!], ctx.platform);
  if (surrender) txs.push({ actionCode: "SURRENDER_FOR_DELIVERY", actor: holder, recipient, actionDateTime: at(sent) });
  else {
    if (ebl.form === "to_order") txs.push({ actionCode: "ENDORSE_TO_ORDER", actor: holder, recipient, actionDateTime: at(sent) });
    txs.push({ actionCode: "TRANSFER", actor: holder, recipient, actionDateTime: at(sent) });
  }
  const entry: Entry = {
    eblPlatform: ctx.platform, transportDocumentChecksum: tdSum, transactions: txs,
    ...(chain.length ? { previousEnvelopeTransferChainEntrySignedContentChecksum: sha256(chain[chain.length - 1]) } : { issuanceManifestSignedContent: issuance! }),
  };
  const problems = check("pint", "EnvelopeTransferChainEntry", entry);
  if (problems.length) return { problems: problems.map((p) => `${p.path} ${p.message}`) };
  chain.push(await ctx.signer.sign(entry));
  const lastSum = sha256(chain[chain.length - 1]);
  const carried = came?.manifest?.eBLVisualisationByCarrier ?? visual;
  const manifest: Manifest = { transportDocumentChecksum: tdSum, lastEnvelopeTransferChainEntrySignedContentChecksum: lastSum, ...(carried ? { eBLVisualisationByCarrier: carried } : {}), ...(came?.manifest?.supportingDocuments?.length ? { supportingDocuments: came.manifest.supportingDocuments } : {}) };
  const envelope: Envelope = { transportDocument: td, envelopeManifestSignedContent: await ctx.signer.sign(manifest), envelopeTransferChain: chain };
  return { envelope, tdSum, lastSum };
}

/** A failure that may pass: the partner unreachable, busy, or its answer not yet one Sila can rely on. */
export class Retry extends Error {}

const readBlob = blobBytes;

/**
 * Send an eBL that is on its way and record the receiving platform's signed answer through the rules. The envelope is
 * built once and sent as the same bytes on every retry, so a platform that already took it answers DUPE. Without a
 * signed answer Sila decides nothing: the eBL stays on its way (frozen for its holder) and the attempt is retried.
 */
export async function deliver(pool: Pool, ctx: DcsaCtx, docId: string, fetcher: typeof fetch = fetch): Promise<string> {
  const got = await loadDoc(pool, docId);
  const doc = got?.doc;
  const e = eblOf(doc);
  if (!got || !doc || !e || eblStage(doc) !== "transferring" || !e.dcsa?.to) return "SKIP";
  const step = e.steps.length;
  const answer = async (ok: boolean, code: string, td?: string) => {
    const out = await execute(pool, SYSTEM, "eblAnswered", [doc.id, ok, code.slice(0, 10), td], `pint-out:${doc.id}:${step}`);
    if (out.changed) ctx.publish?.({ orgs: out.orgs, shipments: out.shipments });
    return code;
  };
  const partner = await partnerByPlatform(pool, e.dcsa.to.platform);
  if (!partner?.baseUrl || !partner.outboundSealed || !partner.platform) return answer(false, "NOPARTNER");

  let row = (await pool.query<{ reference: string; envelope: Envelope; td_checksum: string; last_entry_checksum: string }>(
    "select reference, envelope, td_checksum, last_entry_checksum from dcsa_envelopes where direction = 'out' and doc = $1 and partner = $2 and state = 'sending' order by created_at desc limit 1", [doc.id, partner.id])).rows[0];
  if (!row) {
    const built = await buildOutgoing(pool, ctx, got.st, got.s, doc);
    if ("problems" in built) return answer(false, "INCOMPLETE");
    row = { reference: randomUUID(), envelope: built.envelope, td_checksum: built.tdSum, last_entry_checksum: built.lastSum };
    await pool.query("insert into dcsa_envelopes (reference, direction, partner, td_checksum, last_entry_checksum, envelope, state, doc) values ($1, 'out', $2, $3, $4, $5, 'sending', $6)",
      [row.reference, partner.id, row.td_checksum, row.last_entry_checksum, row.envelope, doc.id]);
  }
  const ref = row.reference;
  const end = async (state: "accepted" | "rejected" | "failed", ok: boolean, code: string, response?: unknown) => {
    await pool.query("update dcsa_envelopes set state = $2, response = $3, updated_at = now() where reference = $1", [ref, state, response ?? null]);
    return answer(ok, code, row.td_checksum);
  };

  const token = unseal(ctx.secret, "dcsa-outbound", partner.outboundSealed);
  const base = partner.baseUrl.replace(/\/$/, "");
  const call = async (method: "POST" | "PUT", path: string, body?: unknown) => {
    let res: Response;
    try {
      res = await fetcher(`${base}${path}`, {
        method, signal: AbortSignal.timeout(30_000),
        headers: { authorization: `Bearer ${token}`, "api-version": "3", ...(body !== undefined ? { "content-type": "application/json" } : {}) },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });
    } catch (e) { throw new Retry(`${path}: ${(e as Error).message}`); }
    if (res.status >= 500 || res.status === 429 || res.status === 408) throw new Retry(`${path}: HTTP ${res.status}`);
    return res;
  };
  const signedIn = async (res: Response) => {
    if (![200, 409, 422].includes(res.status)) return undefined;
    const t = (await small(res)).trim();
    try { const v = JSON.parse(t); return typeof v === "string" ? v : undefined; } catch { return /^[\w-]+\.[\w-]+\.[\w-]+$/.test(t) ? t : undefined; }
  };

  let res = await call("POST", "/v3/envelopes", row.envelope);
  if (res.status === 201) {
    const started = JSON.parse(await small(res)) as { envelopeReference?: string; missingAdditionalDocumentChecksums?: string[] };
    if (!started.envelopeReference) throw new Retry("the start had no envelope reference");
    const theirs = encodeURIComponent(started.envelopeReference);
    for (const sum of started.missingAdditionalDocumentChecksums ?? []) {
      const bytes = /^[0-9a-f]{64}$/.test(sum) ? await readBlob(pool, sum) : null;
      if (!bytes) return end("failed", false, "MDOC");
      const put = await call("PUT", `/v3/envelopes/${theirs}/additional-documents/${sum}`, bytes.toString("base64"));
      if (put.status !== 204) { res = put; break; }
    }
    if (res.status === 201) res = await call("PUT", `/v3/envelopes/${theirs}/finish-transfer`);
  }
  const signed = await signedIn(res);
  if (!signed) {
    // refused without a signed answer (a bad credential, an unknown route): the transfer never started there
    if (res.status >= 400 && res.status < 500 && ![409, 422].includes(res.status)) return end("failed", false, `HTTP${res.status}`, { status: res.status });
    throw new Retry(`unsigned answer, HTTP ${res.status}`);
  }
  let response: Finished;
  try { response = (await verify(signed, keysOf(pool, ctx)(partner.platform))).payload as Finished; }
  catch (e) { throw new Retry(`the answer isn't signed by ${partner.platform}: ${(e as Error).message}`); }
  if (check("pint", "EnvelopeTransferFinishedResponse", response).length || response.lastEnvelopeTransferChainEntrySignedContentChecksum !== row.last_entry_checksum) throw new Retry("the signed answer is about another envelope");
  const code = response.responseCode;
  if (code === "RECE" || code === "DUPE") return end("accepted", true, code, { signed, response });
  // documents still missing or not matching: the transfer is still open there; send it again
  if (code === "MDOC" || code === "INCD") throw new Retry(`${code} from ${partner.platform}`);
  return end("rejected", false, code, { signed, response });
}

/** A partner's answer, read up to 1 MB: anything longer is no answer this platform takes. */
async function small(res: Response, max = 1024 * 1024): Promise<string> {
  if (Number(res.headers.get("content-length") ?? 0) > max) throw new Retry("the answer is larger than this platform reads");
  const reader = res.body?.getReader();
  if (!reader) return "";
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) { await reader.cancel(); throw new Retry("the answer is larger than this platform reads"); }
    parts.push(value);
  }
  return Buffer.concat(parts).toString("utf8");
}

/** Ask another platform for the name behind a party code before sending an eBL there. */
export async function askReceiver(pool: Pool, ctx: DcsaCtx, platform: string, code: IdentifyingCode, fetcher: typeof fetch = fetch): Promise<{ partyName: string } | null> {
  const partner = await partnerByPlatform(pool, platform);
  if (!partner?.baseUrl || !partner.outboundSealed) return null;
  const res = await fetcher(`${partner.baseUrl.replace(/\/$/, "")}/v3/receiver-validation`, {
    method: "POST", signal: AbortSignal.timeout(15_000),
    headers: { authorization: `Bearer ${unseal(ctx.secret, "dcsa-outbound", partner.outboundSealed)}`, "content-type": "application/json", "api-version": "3" },
    body: JSON.stringify(code),
  }).catch(() => null);
  if (!res || res.status !== 200) return null;
  const body = await small(res).then((t) => JSON.parse(t) as unknown, () => null);
  return body && !check("pint", "ReceiverValidationResponse", body).length ? { partyName: (body as { partyName: string }).partyName } : null;
}

