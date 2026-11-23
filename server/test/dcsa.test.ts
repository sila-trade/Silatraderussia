import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { check } from "../src/dcsa/schema";
import { scenarioState } from "../src/core/fixtures";
import { transportDocument } from "../src/dcsa/td";
import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { exportPKCS8, generateKeyPair } from "jose";
import { resetEnv } from "@core/env";
import type { Doc } from "@core/types";
import { buildApp } from "../src/app";
import { seal } from "../src/auth/crypto";
import { loadConfig } from "../src/config";
import { execute, type Caller } from "../src/core/execute";
import { loadScenario } from "../src/core/fixtures";
import { checksum, sha256, signerFrom, verify, publicKeyFrom, type Signer } from "../src/dcsa/jws";
import { buildOutgoing, type DcsaCtx, type Finished } from "../src/dcsa/pint";
import { drainTransfers } from "../src/dcsa/worker";
import pintSpec from "../src/dcsa/spec/ebl-pint-3.0.0.json" with { type: "json" };
import { freshDb } from "./db";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

describe("DCSA schemas", () => {
  it("compile from the published specs and tell what's wrong", () => {
    expect(check("issuance", "IssuanceResponse", { transportDocumentReference: "SILA0001", issuanceResponseCode: "ISSU" })).toEqual([]);
    const bad = check("issuance", "IssuanceResponse", { transportDocumentReference: "SILA0001" });
    expect(bad.some((p) => /issuanceResponseCode/.test(p.message))).toBe(true);
    expect(check("pint", "EnvelopeTransferFinishedResponse", { lastEnvelopeTransferChainEntrySignedContentChecksum: "a".repeat(64), responseCode: "NOPE" }).length).toBeGreaterThan(0);
  });
});


describe("a bill issued in Sila as a DCSA transport document", () => {
  installServerEnv();
  const st = scenarioState("demo", "2026-10-01T09:00:00.000Z");
  const s = st.shipments.find((x) => x.bl?.state === "issued" && x.bl.doc)!;
  const doc = st.docs[s.bl!.doc!];

  it("says what's missing instead of guessing it", () => {
    const { problems } = transportDocument(st, s, doc);
    const said = problems.map((p) => p.message);
    expect(said).toEqual(expect.arrayContaining(["the issuer's carrier code", "the issuer's street address", "the terms and conditions"]));
  });

  it("is valid against DCSA's schema once the bill and the issuer's record are complete", () => {
    const w = structuredClone(st), ws = w.shipments.find((x) => x.id === s.id)!;
    const issuer = w.orgs[ws.bl!.issuer];
    issuer.carrier = { code: "PGLU", provider: "SMDG", terms: "Carriage under the carrier's standard bill of lading terms." };
    issuer.address = { street: "Jebel Ali Free Zone, South", postCode: "17000" };
    ws.bl = { ...ws.bl!, booking: "PGL26BK0091", terms: issuer.carrier.terms, voyage: ws.bl!.voyage.trim() || "041W", vessel: ws.bl!.vessel.trim() || "Pearl Horizon" };
    ws.bl.goods = ws.bl.goods.map((g, i) => ({ ...g, container: ws.bl!.containers[i % ws.bl!.containers.length].no }));
    // DCSA carries the description and the marks as lines of at most 35 characters
    ws.bl.goods[0].desc = "XLPE insulated copper power cable, 4 x 95 mm2, 0.6/1 kV, on steel drums";
    ws.bl.marks = "MAYAK TRADING / SAINT PETERSBURG / SVO\nDRUM 1-12 / MADE IN OMAN";
    w.people[w.docs[ws.bl.doc!].person].email ||= "docs@pearleurasia.ae";
    const { td, problems } = transportDocument(w, ws, w.docs[ws.bl.doc!]);
    expect(problems).toEqual([]);
    expect((td as any).consignmentItems[0].descriptionOfGoods).toEqual(["XLPE insulated copper power cable,", "4 x 95 mm2, 0.6/1 kV, on steel", "drums"]);
    expect((td as any).consignmentItems[0].shippingMarks).toEqual(["MAYAK TRADING / SAINT PETERSBURG / SVO", "DRUM 1-12 / MADE IN OMAN"]);
    expect(td).toMatchObject({ transportDocumentTypeCode: "BOL", isElectronic: true, carrierCode: "PGLU", transports: { portOfDischarge: { UNLocationCode: expect.stringMatching(/^KW/) } } });
    // the port of loading picked from UN/LOCODE's list travels as its code
    ws.bl.polCode = "OMSOH"; ws.bl.pol = "Sohar";
    const coded = transportDocument(w, ws, w.docs[ws.bl.doc!]);
    expect(coded.problems).toEqual([]);
    expect((coded.td as any).transports.portOfLoading).toEqual({ UNLocationCode: "OMSOH" });
  });
});

// ---------------------------------------------------------------- PINT between Sila and another platform


const PLATFORM = "SILA", WAVE = "WAVE", TOKEN = "wave-calls-sila-with-this-key", OUT = "sila-calls-wave-with-this-key";
const quiet = { info: () => {}, warn: () => {} };
const seat: Caller = { kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "t", ws: "trade", actor: { org: "gorizont", person: "p-sokolova" } };
const example = (pintSpec as any).paths["/v3/envelopes"].post.requestBody.content["application/json"].examples.regularSTDExample.value.transportDocument;
const pdf = Buffer.concat([Buffer.from("%PDF-1.7\n"), Buffer.from("the carrier's visualisation of the eBL\n")]);

async function rsaSigner(): Promise<Signer> {
  const { privateKey } = await generateKeyPair("RS256", { extractable: true, modulusLength: 2048 });
  return signerFrom(await exportPKCS8(privateKey));
}

describe("eBLs between platforms (DCSA PINT 3.0)", () => {
  let app: FastifyInstance, pool: Pool, close: () => Promise<void>, ctx: DcsaCtx, wave: Signer;
  const config = loadConfig();
  const td = structuredClone(example) as Record<string, any>;
  const tdSum = checksum(td);
  const party = (name: string, platform: string, code: string, provider = platform) => ({ partyName: name, eblPlatform: platform, identifyingCodes: [{ codeListProvider: provider, partyCode: code }] });
  const shipper = party("DCSA CTK", WAVE, "ctk"), gorizont = party("Gorizont Trade LLC", PLATFORM, "gorizont"), waveBank = party("Wave Trade Bank", WAVE, "wtb");
  const at = "2026-09-30T08:00:00.000Z";
  let e1: string, e2: string;

  /** WAVE's first entry: issued to the shipper there, endorsed and handed to Gorizont on Sila. */
  async function firstEntry(to = gorizont) {
    const issuance = await wave.sign({ documentChecksum: tdSum, issueToChecksum: checksum({ partyName: shipper.partyName, sendToPlatform: WAVE, identifyingCodes: shipper.identifyingCodes }) });
    return wave.sign({ eblPlatform: WAVE, transportDocumentChecksum: tdSum, issuanceManifestSignedContent: issuance, transactions: [
      { actionCode: "ISSUE", actor: party("Mediterranean Shipping Company", WAVE, "msc"), recipient: shipper, actionDateTime: at },
      { actionCode: "ENDORSE_TO_ORDER", actor: shipper, recipient: to, actionDateTime: at },
      { actionCode: "TRANSFER", actor: shipper, recipient: to, actionDateTime: at },
    ] });
  }
  async function envelope(chain: string[], docs = true, signer = wave) {
    const manifest = { transportDocumentChecksum: tdSum, lastEnvelopeTransferChainEntrySignedContentChecksum: sha256(chain[chain.length - 1]), ...(docs ? { eBLVisualisationByCarrier: { name: "bl.pdf", size: pdf.length, mediaType: "application/pdf", documentChecksum: sha256(pdf) } } : {}) };
    return { transportDocument: td, envelopeManifestSignedContent: await signer.sign(manifest), envelopeTransferChain: chain };
  }
  const call = (method: "POST" | "PUT", url: string, payload?: unknown, token = TOKEN) =>
    app.inject({ method, url: `/api/dcsa/v3${url}`, headers: { authorization: `Bearer ${token}`, ...(payload !== undefined ? { "content-type": "application/json" } : {}) }, ...(payload !== undefined ? { payload: JSON.stringify(payload) } : {}) });
  /** Sila's signed answer, checked against Sila's published key. */
  async function answer(body: string): Promise<Finished> {
    const jwk = (await app.inject({ method: "GET", url: "/api/dcsa/jwks" })).json().keys[0];
    const key = await publicKeyFrom(jwk);
    return (await verify(JSON.parse(body), async (kid) => (kid === key.kid ? key.key : null))).payload as Finished;
  }
  const eblOf = async (id: string) => (await pool.query<{ data: Doc }>("select data from docs where id = $1", [id])).rows[0].data;

  beforeAll(async () => {
    resetEnv();
    ({ pool, close } = await freshDb());
    installServerEnv();
    loadTariffFile(tariffPath());
    await loadScenario(pool, "demo");
    ctx = { platform: PLATFORM, signer: await rsaSigner(), secret: config.APP_SECRET };
    wave = await rsaSigner();
    await pool.query("insert into dcsa_partners (id, kind, name, platform, base_url, keys, inbound_key_hash, outbound_sealed) values ('wave', 'platform', 'WaveBL', $1, 'https://wave.example/api/', $2, $3, $4)",
      [WAVE, JSON.stringify([{ kid: wave.kid, jwk: wave.publicJwk }]), sha256(TOKEN), seal(config.APP_SECRET, "dcsa-outbound", OUT)]);
    app = await buildApp(config, pool, undefined, ctx);
    e1 = await firstEntry();
  });
  afterAll(async () => { await app?.close(); await close?.(); });

  it("turns away callers it doesn't know and envelopes that aren't DCSA's", async () => {
    const r = await call("POST", "/envelopes", await envelope([e1]), "not-a-key");
    expect(r.statusCode).toBe(401);
    expect(r.json()).toMatchObject({ statusCode: 401, httpMethod: "POST", errors: [expect.objectContaining({ errorCodeMessage: expect.any(String) })] });
    expect(check("pint", "ErrorResponse", r.json())).toEqual([]);
    expect((await call("POST", "/envelopes", { transportDocument: {} })).statusCode).toBe(400);
  });

  it("refuses a chain whose signature doesn't hold (BSIG), and one for a party it doesn't have (BENV)", async () => {
    const [h, p, sig] = e1.split(".");
    const forged = `${h}.${Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(p, "base64url").toString()), transactions: [] })).toString("base64url")}.${sig}`;
    const r = await call("POST", "/envelopes", await envelope([forged]));
    expect(r.statusCode).toBe(422);
    expect((await answer(r.body)).responseCode).toBe("BSIG");
    const stranger = await call("POST", "/envelopes", await envelope([await firstEntry(party("Nobody", PLATFORM, "no-such-company"))]));
    expect(stranger.statusCode).toBe(422);
    expect(await answer(stranger.body)).toMatchObject({ responseCode: "BENV", reason: expect.stringMatching(/recipient/) });
  });

  it("names its companies to a platform that asks before sending", async () => {
    const r = await call("POST", "/receiver-validation", { codeListProvider: PLATFORM, partyCode: "gorizont" });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toEqual({ partyName: "Gorizont Trade LLC" });
    expect((await call("POST", "/receiver-validation", { codeListProvider: PLATFORM, partyCode: "nobody" })).statusCode).toBe(404);
  });

  it("delivers title only to a company that may hold it, and turns a suspended one away with its signed answer", async () => {
    await pool.query(`update orgs set data = data || '{"suspended": {"at": "2026-09-30T08:00:00.000Z", "reason": "test"}}'::jsonb where id = 'gorizont'`);
    const r = await call("POST", "/envelopes", await envelope([e1]));
    expect(r.statusCode).toBe(422);
    expect(await answer(r.body)).toMatchObject({ responseCode: "BENV", reason: expect.stringMatching(/recipient/) });
    await pool.query("update orgs set data = data - 'suspended' where id = 'gorizont'");
  });

  it("counts a document as here only when this platform delivered it, not because its bytes are on Sila", async () => {
    const other = Buffer.from("%PDF-1.7\n% another company's file\n%%EOF\n");
    await pool.query("insert into blobs (sha256, size, mime, created_by) values ($1, $2, 'application/pdf', 'gorizont') on conflict do nothing", [sha256(other), other.length]);
    const manifest = { transportDocumentChecksum: tdSum, lastEnvelopeTransferChainEntrySignedContentChecksum: sha256(e1), eBLVisualisationByCarrier: { name: "bl.pdf", size: other.length, mediaType: "application/pdf", documentChecksum: sha256(other) } };
    const r = await call("POST", "/envelopes", { transportDocument: td, envelopeManifestSignedContent: await wave.sign(manifest), envelopeTransferChain: [e1] });
    expect(r.statusCode).toBe(201);
    expect(r.json().missingAdditionalDocumentChecksums).toEqual([sha256(other)]);
  });

  let ebl = "";
  it("receives an eBL: the missing document first, then the signed RECE, and the eBL is with its holder", async () => {
    const env = await envelope([e1]);
    const started = await call("POST", "/envelopes", env);
    expect(started.statusCode).toBe(201);
    const { envelopeReference: ref, missingAdditionalDocumentChecksums: missing } = started.json();
    expect(missing).toEqual([sha256(pdf)]);
    // finishing early: the document is still missing
    const early = await call("PUT", `/envelopes/${ref}/finish-transfer`);
    expect(early.statusCode).toBe(409);
    expect(await answer(early.body)).toMatchObject({ responseCode: "MDOC", missingAdditionalDocumentChecksums: [sha256(pdf)] });
    // the wrong bytes under its checksum
    const wrong = await call("PUT", `/envelopes/${ref}/additional-documents/${sha256(pdf)}`, Buffer.from("something else").toString("base64"));
    expect(wrong.statusCode).toBe(409);
    expect((await answer(wrong.body)).responseCode).toBe("INCD");
    expect((await call("PUT", `/envelopes/${ref}/additional-documents/${sha256(pdf)}`, pdf.toString("base64"))).statusCode).toBe(204);
    const done = await call("PUT", `/envelopes/${ref}/finish-transfer`);
    expect(done.statusCode).toBe(200);
    expect(await answer(done.body)).toMatchObject({ responseCode: "RECE", lastEnvelopeTransferChainEntrySignedContentChecksum: sha256(e1) });
    // the same finish again gets the same answer
    expect((await call("PUT", `/envelopes/${ref}/finish-transfer`)).body).toBe(done.body);

    const row = (await pool.query<{ id: string }>("select id from docs where data->'ebl'->'dcsa'->>'td' = $1", [tdSum])).rows;
    expect(row).toHaveLength(1);
    ebl = row[0].id;
    const d = await eblOf(ebl);
    expect(d).toMatchObject({ type: "EBL", number: td.transportDocumentReference, file: { sha256: sha256(pdf), mime: "application/pdf" }, ebl: { holder: "gorizont", state: "active", form: "to_order", platform: { en: WAVE } } });
    expect(d.ebl!.steps[0]).toMatchObject({ kind: "received", platform: WAVE, history: [{ action: "ISSUE", by: "Mediterranean Shipping Company", to: "DCSA CTK", on: WAVE }, { action: "ENDORSE_TO_ORDER" }, { action: "TRANSFER", to: gorizont.partyName }] });
    expect(d.ebl!.dcsa).toMatchObject({ shipper: "DCSA CTK" });
  });

  it("answers the same envelope again with DUPE, and an eBL it holds sent again with DISE", async () => {
    const again = await call("POST", "/envelopes", await envelope([e1]));
    expect(again.statusCode).toBe(200);
    expect(await answer(again.body)).toMatchObject({ responseCode: "DUPE", duplicateOfAcceptedEnvelopeTransferChainEntrySignedContent: e1 });
    // the same eBL, from the same issuance, handed to Gorizont by another route: Sila holds it, so it's disputed
    const fork = await wave.sign({ eblPlatform: WAVE, transportDocumentChecksum: tdSum, issuanceManifestSignedContent: (JSON.parse(Buffer.from(e1.split(".")[1], "base64url").toString()) as { issuanceManifestSignedContent: string }).issuanceManifestSignedContent,
      transactions: [{ actionCode: "ISSUE", actor: party("Mediterranean Shipping Company", WAVE, "msc"), recipient: shipper, actionDateTime: at }, { actionCode: "TRANSFER", actor: shipper, recipient: gorizont, actionDateTime: "2026-09-30T09:00:00.000Z" }] });
    const r = await call("POST", "/envelopes", await envelope([fork]));
    expect(r.statusCode).toBe(409);
    expect((await answer(r.body)).responseCode).toBe("DISE");
    // and should two transfers race past those checks, the rules still won't place an eBL Sila already holds
    const race = await execute(pool, { kind: "system", actor: { org: "sila", person: "" } }, "receiveEbl", [{ number: "X", holder: "gorizont", platform: WAVE, td: tdSum, toOrder: true, issuedAt: at, carrier: { name: "MSC" }, shipper: "DCSA CTK", containers: [], packages: 0, grossKg: 0, history: [] }], "race-1");
    expect(race.result).toBeNull();
    expect((await pool.query("select count(*)::int as n from docs where data->'ebl'->'dcsa'->>'td' = $1", [tdSum])).rows[0].n).toBe(1);
  });

  /** WAVE's side of a transfer from Sila: it checks everything Sila signed, then answers as told. */
  function wavePlatform(reply: (env: { transportDocument: unknown; envelopeTransferChain: string[] }, last: string) => Promise<Response> | Response) {
    const seen: unknown[] = [];
    const fetcher = (async (url: string, init: RequestInit) => {
      expect((init.headers as Record<string, string>).authorization).toBe(`Bearer ${OUT}`);
      if (url.endsWith("/v3/envelopes")) {
        const env = JSON.parse(String(init.body));
        seen.push(env);
        expect(check("pint", "EblEnvelope", env)).toEqual([]);
        const silaKey = async () => (await publicKeyFrom(ctx.signer.publicJwk as never)).key;
        const manifest = (await verify(env.envelopeManifestSignedContent, silaKey)).payload as { transportDocumentChecksum: string; lastEnvelopeTransferChainEntrySignedContentChecksum: string };
        expect(manifest.transportDocumentChecksum).toBe(checksum(env.transportDocument));
        const chain = env.envelopeTransferChain as string[];
        expect(manifest.lastEnvelopeTransferChainEntrySignedContentChecksum).toBe(sha256(chain[chain.length - 1]));
        for (const [i, jws] of chain.entries()) {
          const by = JSON.parse(Buffer.from(jws.split(".")[1], "base64url").toString()).eblPlatform;
          const key = by === WAVE ? (await publicKeyFrom(wave.publicJwk as never)).key : await silaKey();
          const e = (await verify(jws, async () => key)).payload as { previousEnvelopeTransferChainEntrySignedContentChecksum?: string };
          if (i) expect(e.previousEnvelopeTransferChainEntrySignedContentChecksum).toBe(sha256(chain[i - 1]));
        }
        return reply(env, chain[chain.length - 1]);
      }
      return new Response(null, { status: 404 });
    }) as unknown as typeof fetch;
    return { fetcher, seen };
  }
  const signed = async (code: Finished["responseCode"], last: string, status = 200) => new Response(JSON.stringify(await wave.sign({ lastEnvelopeTransferChainEntrySignedContentChecksum: sha256(last), responseCode: code })), { status, headers: { "content-type": "application/json" } });

  it("sends an eBL to another platform: queued with the command, retried while unreachable, recorded on WAVE's signed RECE", async () => {
    const s = (await pool.query<{ id: string }>("select id from shipments where importer = 'gorizont' and data->>'mode' = 'sea' and not cancelled order by id limit 1")).rows[0];
    await execute(pool, seat, "attachEbl", [ebl, s.id], "attach-1");
    await execute(pool, seat, "sendEblAway", [s.id, ebl, { name: waveBank.partyName, platform: WAVE, code: "wtb", codeList: WAVE }], "send-1");
    expect((await eblOf(ebl)).ebl!.state).toBe("transferring");
    const queued = (await pool.query("select status from outbox where kind = 'pint' and ref = $1", [ebl])).rows;
    expect(queued).toEqual([{ status: "pending" }]);

    // WAVE is down: nothing is decided, the eBL stays on its way, and the same envelope goes again later
    const down = (async () => { throw new Error("connect ECONNREFUSED"); }) as unknown as typeof fetch;
    expect(await drainTransfers(pool, ctx, quiet, down)).toBe(1);
    expect((await eblOf(ebl)).ebl!.state).toBe("transferring");
    expect((await pool.query("select status, attempts from outbox where kind = 'pint' and ref = $1", [ebl])).rows[0]).toMatchObject({ status: "pending", attempts: 1 });
    await pool.query("update outbox set next_at = now() where kind = 'pint' and ref = $1", [ebl]);

    const wave1 = wavePlatform(async (_env, last) => signed("RECE", last));
    expect(await drainTransfers(pool, ctx, quiet, wave1.fetcher)).toBe(1);
    const d = await eblOf(ebl);
    expect(d.ebl).toMatchObject({ state: "elsewhere", dcsa: { td: tdSum, to: { platform: WAVE, code: "wtb" } } });
    // Sila's entry follows WAVE's and ends with the endorsement and transfer to the bank on WAVE
    const env = wave1.seen[0] as { envelopeTransferChain: string[] };
    expect(env.envelopeTransferChain[0]).toBe(e1);
    e2 = env.envelopeTransferChain[1];
    const entry = JSON.parse(Buffer.from(e2.split(".")[1], "base64url").toString());
    expect(entry).toMatchObject({ eblPlatform: PLATFORM, previousEnvelopeTransferChainEntrySignedContentChecksum: sha256(e1) });
    expect(entry.transactions.map((t: { actionCode: string }) => t.actionCode)).toEqual(["ENDORSE_TO_ORDER", "TRANSFER"]);
    expect(entry.transactions[1].recipient).toEqual(waveBank);
    expect((await pool.query("select state from dcsa_envelopes where direction = 'out' and doc = $1", [ebl])).rows).toEqual([{ state: "accepted" }]);
  });

  it("takes the eBL back when it returns through WAVE, and refuses a chain that skips Sila's transfer (DISE)", async () => {
    const e3 = await wave.sign({ eblPlatform: WAVE, transportDocumentChecksum: tdSum, previousEnvelopeTransferChainEntrySignedContentChecksum: sha256(e2), transactions: [
      { actionCode: "ENDORSE_TO_ORDER", actor: waveBank, recipient: gorizont, actionDateTime: "2026-10-01T08:00:00.000Z" },
      { actionCode: "TRANSFER", actor: waveBank, recipient: gorizont, actionDateTime: "2026-10-01T08:00:00.000Z" },
    ] });
    // a chain that leaves out Sila's entry: WAVE can't hand on what Sila never sent it
    const skip = await wave.sign({ eblPlatform: WAVE, transportDocumentChecksum: tdSum, previousEnvelopeTransferChainEntrySignedContentChecksum: sha256(e1), transactions: [{ actionCode: "TRANSFER", actor: waveBank, recipient: gorizont, actionDateTime: "2026-10-01T08:00:00.000Z" }] });
    const bad = await call("POST", "/envelopes", await envelope([e1, skip]));
    expect((await answer(bad.body)).responseCode).toBe("DISE");

    const started = await call("POST", "/envelopes", await envelope([e1, e2, e3]));
    expect(started.statusCode).toBe(201);
    expect(started.json().missingAdditionalDocumentChecksums).toEqual([]);
    const done = await call("PUT", `/envelopes/${started.json().envelopeReference}/finish-transfer`);
    expect((await answer(done.body)).responseCode).toBe("RECE");
    const d = await eblOf(ebl);
    expect(d.ebl).toMatchObject({ state: "active", holder: "gorizont" });
    expect(d.ebl!.steps[d.ebl!.steps.length - 1].kind).toBe("received");
    expect((await pool.query("select count(*)::int as n from docs where data->'ebl'->'dcsa'->>'td' = $1", [tdSum])).rows[0].n).toBe(1);
  });

  it("gives the eBL back to its holder when the other platform refuses it with a signed answer", async () => {
    const s = (await pool.query<{ shipment: string }>("select data->>'shipment' as shipment from docs where id = $1", [ebl])).rows[0];
    await execute(pool, seat, "sendEblAway", [s.shipment, ebl, { name: "Unknown Party", platform: WAVE, code: "nobody", codeList: WAVE }], "send-2");
    const refuse = wavePlatform(async (_env, last) => signed("BENV", last, 422));
    await drainTransfers(pool, ctx, quiet, refuse.fetcher);
    const d = await eblOf(ebl);
    expect(d.ebl).toMatchObject({ state: "active", holder: "gorizont" });
    expect(d.ebl!.steps[d.ebl!.steps.length - 1]).toMatchObject({ kind: "transferred", platform: WAVE, code: "BENV" });
    // a forged answer decides nothing: the eBL stays on its way
    await execute(pool, seat, "sendEblAway", [s.shipment, ebl, { name: waveBank.partyName, platform: WAVE, code: "wtb", codeList: WAVE }], "send-3");
    const forger = await rsaSigner();
    const forged = wavePlatform(async (_env, last) => new Response(JSON.stringify(await forger.sign({ lastEnvelopeTransferChainEntrySignedContentChecksum: sha256(last), responseCode: "RECE" })), { status: 200 }));
    await drainTransfers(pool, ctx, quiet, forged.fetcher);
    expect((await eblOf(ebl)).ebl!.state).toBe("transferring");
  });

  it("surrenders an eBL from another platform to its carrier there, and takes it back when the carrier refuses (SREJ)", async () => {
    const td2 = { ...structuredClone(example), transportDocumentReference: "WAVE26SURR0001" };
    const sum2 = checksum(td2);
    const msc = party("Mediterranean Shipping Company", WAVE, "msc");
    const issuance = await wave.sign({ documentChecksum: sum2, issueToChecksum: checksum({ partyName: shipper.partyName, sendToPlatform: WAVE, identifyingCodes: shipper.identifyingCodes }) });
    const f1 = await wave.sign({ eblPlatform: WAVE, transportDocumentChecksum: sum2, issuanceManifestSignedContent: issuance, transactions: [
      { actionCode: "ISSUE", actor: msc, recipient: shipper, actionDateTime: at }, { actionCode: "TRANSFER", actor: shipper, recipient: gorizont, actionDateTime: at }] });
    const env2 = { transportDocument: td2, envelopeManifestSignedContent: await wave.sign({ transportDocumentChecksum: sum2, lastEnvelopeTransferChainEntrySignedContentChecksum: sha256(f1) }), envelopeTransferChain: [f1] };
    const started = await call("POST", "/envelopes", env2);
    await call("PUT", `/envelopes/${started.json().envelopeReference}/finish-transfer`);
    const id = (await pool.query<{ id: string }>("select id from docs where data->'ebl'->'dcsa'->>'td' = $1", [sum2])).rows[0].id;
    // the carrier as WAVE names it is kept: a surrender goes to it
    expect((await eblOf(id)).ebl!.dcsa).toMatchObject({ carrier: { name: "Mediterranean Shipping Company", platform: WAVE, code: "msc", codeList: WAVE } });
    const s = (await pool.query<{ id: string }>("select id from shipments where importer = 'gorizont' and data->>'mode' = 'sea' and not cancelled order by id offset 1 limit 1")).rows[0];
    await execute(pool, seat, "attachEbl", [id, s.id], "attach-2");
    await execute(pool, seat, "surrenderElsewhere", [s.id, id], "surrender-1");
    const sent = wavePlatform(async (_env, last) => signed("RECE", last));
    await drainTransfers(pool, ctx, quiet, sent.fetcher);
    const out = sent.seen[0] as { envelopeTransferChain: string[] };
    const e2 = out.envelopeTransferChain[1];
    const tx = JSON.parse(Buffer.from(e2.split(".")[1], "base64url").toString()).transactions;
    expect(tx).toEqual([expect.objectContaining({ actionCode: "SURRENDER_FOR_DELIVERY", recipient: msc })]);
    const done = await eblOf(id);
    expect(done.ebl).toMatchObject({ state: "surrendered", holder: done.ebl!.carrier });
    // MSC refuses the surrender on WAVE and hands the eBL back to Gorizont
    const back = await wave.sign({ eblPlatform: WAVE, transportDocumentChecksum: sum2, previousEnvelopeTransferChainEntrySignedContentChecksum: sha256(e2), transactions: [{ actionCode: "SREJ", actor: msc, recipient: gorizont, actionDateTime: "2026-10-02T08:00:00.000Z", comments: "Freight unpaid" }] });
    const env3 = { transportDocument: td2, envelopeManifestSignedContent: await wave.sign({ transportDocumentChecksum: sum2, lastEnvelopeTransferChainEntrySignedContentChecksum: sha256(back) }), envelopeTransferChain: [f1, e2, back] };
    const r = await call("POST", "/envelopes", env3);
    expect(r.statusCode).toBe(201);
    expect((await answer((await call("PUT", `/envelopes/${r.json().envelopeReference}/finish-transfer`)).body)).responseCode).toBe("RECE");
    expect((await eblOf(id)).ebl).toMatchObject({ state: "active", holder: "gorizont" });
  });

  describe("a carrier connected to Sila (DCSA issuance and surrender)", () => {
    let carrier: Signer, carrierOrg = "";
    const CARRIER_KEY = "the-carrier-calls-sila-with-this", CARRIER_OUT = "sila-calls-the-carrier-with-this";
    const td3 = () => ({ ...structuredClone(example), transportDocumentReference: "PGLU26KWI0001", documentParties: { ...example.documentParties, consignee: { partyName: gorizont.partyName, identifyingCodes: [{ codeListProvider: PLATFORM, partyCode: "gorizont" }] } } });
    const issueTo = { partyName: gorizont.partyName, sendToPlatform: PLATFORM, identifyingCodes: [{ codeListProvider: PLATFORM, partyCode: "gorizont" }] };
    const request = async (doc: Record<string, unknown>, by = carrier) => ({
      document: doc, issueTo, eBLVisualisationByCarrier: { name: "PGLU26KWI0001.pdf", content: pdf.toString("base64"), contentType: "application/pdf" },
      issuanceManifestSignedContent: await by.sign({ documentChecksum: checksum(doc), issueToChecksum: checksum(issueTo), eBLVisualisationByCarrierChecksum: sha256(pdf) }),
    });
    const carrierCall = (method: "POST" | "PUT", url: string, payload: unknown, token = CARRIER_KEY) =>
      app.inject({ method, url: `/api/dcsa/v3${url}`, headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, payload: JSON.stringify(payload) });
    /** The carrier's own system: it takes Sila's answers and requests, and keeps them. */
    const carrierSystem = () => {
      const got: { url: string; body: any }[] = [];
      const fetcher = (async (url: string, init: RequestInit) => {
        expect((init.headers as Record<string, string>).authorization).toBe(`Bearer ${CARRIER_OUT}`);
        got.push({ url, body: JSON.parse(String(init.body)) });
        return new Response(null, { status: 204 });
      }) as unknown as typeof fetch;
      return { got, fetcher };
    };
    let issued = "";

    beforeAll(async () => {
      carrier = await rsaSigner();
      carrierOrg = "pearl";
      await pool.query("insert into dcsa_partners (id, kind, name, org, base_url, keys, inbound_key_hash, outbound_sealed) values ('c-pglu', 'carrier', 'Pearl Eurasia Line', $1, 'https://carrier.example/dcsa', $2, $3, $4)",
        [carrierOrg, JSON.stringify([{ kid: carrier.kid, jwk: carrier.publicJwk }]), sha256(CARRIER_KEY), seal(config.APP_SECRET, "dcsa-outbound", CARRIER_OUT)]);
    });

    it("checks an issuance request at once: DCSA's schema, the carrier's signature, a reference used once, carriers only", async () => {
      const forger = await rsaSigner();
      const bad = await carrierCall("PUT", "/ebl-issuance-requests", await request(td3(), forger));
      expect(bad.statusCode).toBe(400);
      expect(bad.json().errors[0].errorCodeMessage).toMatch(/signature/);
      expect((await carrierCall("PUT", "/ebl-issuance-requests", { document: {} })).statusCode).toBe(400);
      expect((await carrierCall("PUT", "/ebl-issuance-requests", await request(td3()), TOKEN)).statusCode).toBe(403);
      expect((await carrierCall("PUT", "/ebl-issuance-requests", await request(td3()))).statusCode).toBe(204);
      expect((await carrierCall("PUT", "/ebl-issuance-requests", await request(td3()))).statusCode).toBe(409);
    });

    it("issues the eBL to the company it names, and tells the carrier ISSU", async () => {
      const sys = carrierSystem();
      await drainTransfers(pool, ctx, quiet, sys.fetcher);
      expect(sys.got).toEqual([{ url: "https://carrier.example/dcsa/v3/ebl-issuance-responses", body: { transportDocumentReference: "PGLU26KWI0001", issuanceResponseCode: "ISSU" } }]);
      expect(check("issuance", "IssuanceResponse", sys.got[0].body)).toEqual([]);
      issued = (await pool.query<{ id: string }>("select id from docs where data->'ebl'->'dcsa'->>'td' = $1", [checksum(td3())])).rows[0].id;
      const d = await eblOf(issued);
      expect(d).toMatchObject({ issuer: carrierOrg, consignee: "gorizont", file: { sha256: sha256(pdf), mime: "application/pdf" }, ebl: { carrier: carrierOrg, holder: "gorizont", state: "active", platform: { en: "Sila" }, dcsa: { api: true } } });
      expect(d.ebl!.steps[0]).toMatchObject({ kind: "issued", by: carrierOrg, to: "gorizont" });
      // told once: nothing more goes to the carrier
      const again = carrierSystem();
      await drainTransfers(pool, ctx, quiet, again.fetcher);
      expect(again.got).toEqual([]);
    });

    it("asks the carrier to take the eBL back for delivery, and records its decision; one answer per request", async () => {
      const s = (await pool.query<{ id: string }>("select id from shipments where importer = 'gorizont' and data->>'mode' = 'sea' and not cancelled order by id offset 2 limit 1")).rows[0];
      await execute(pool, seat, "attachEbl", [issued, s.id], "attach-3");
      await execute(pool, seat, "askSurrender", [s.id, issued, "delivery"], "ask-1");
      expect((await eblOf(issued)).ebl!.state).toBe("surrendering");
      const sys = carrierSystem();
      await drainTransfers(pool, ctx, quiet, sys.fetcher);
      expect(sys.got).toHaveLength(1);
      expect(sys.got[0].url).toBe("https://carrier.example/dcsa/v3/ebl-surrender-requests");
      expect(check("surrender", "SurrenderRequestDetails", sys.got[0].body)).toEqual([]);
      expect(sys.got[0].body).toMatchObject({ transportDocumentReference: "PGLU26KWI0001", surrenderRequestCode: "SREQ", endorsementChain: [expect.objectContaining({ actionCode: "ISSUE" })] });
      const ref = sys.got[0].body.surrenderRequestReference;
      expect((await carrierCall("POST", "/ebl-surrender-responses", { surrenderRequestReference: "nope", action: "SURR" })).statusCode).toBe(404);
      expect((await carrierCall("POST", "/ebl-surrender-responses", { surrenderRequestReference: ref, action: "SURR" })).statusCode).toBe(204);
      expect((await eblOf(issued)).ebl).toMatchObject({ state: "surrendered", holder: carrierOrg });
      expect((await carrierCall("POST", "/ebl-surrender-responses", { surrenderRequestReference: ref, action: "SREJ" })).statusCode).toBe(409);
    });

    it("sends an eBL the carrier issued into Sila on to another platform, with the carrier's own issuance manifest", async () => {
      const doc = { ...td3(), transportDocumentReference: "PGLU26KWI0002" };
      expect((await carrierCall("PUT", "/ebl-issuance-requests", await request(doc))).statusCode).toBe(204);
      await drainTransfers(pool, ctx, quiet, carrierSystem().fetcher);
      const id = (await pool.query<{ id: string }>("select id from docs where data->'ebl'->'dcsa'->>'td' = $1", [checksum(doc)])).rows[0].id;
      const s = (await pool.query<{ id: string }>("select id from shipments where importer = 'gorizont' and data->>'mode' = 'sea' and not cancelled order by id offset 3 limit 1")).rows[0];
      await execute(pool, seat, "attachEbl", [id, s.id], "attach-4");
      await execute(pool, seat, "sendEblAway", [s.id, id, { name: waveBank.partyName, platform: WAVE, code: "wtb", codeList: WAVE }], "send-api-1");
      const w = wavePlatform(async (_env, last) => signed("RECE", last));
      await drainTransfers(pool, ctx, quiet, w.fetcher);
      expect((await eblOf(id)).ebl!.state).toBe("elsewhere");
      const env = w.seen[0] as { envelopeTransferChain: string[]; envelopeManifestSignedContent: string };
      const first = JSON.parse(Buffer.from(env.envelopeTransferChain[0].split(".")[1], "base64url").toString());
      const im = (await verify(first.issuanceManifestSignedContent, async () => (await publicKeyFrom(carrier.publicJwk as never)).key)).payload as { documentChecksum: string };
      expect(im.documentChecksum).toBe(checksum(doc));
      expect(first.transactions.map((t: { actionCode: string }) => t.actionCode)).toEqual(["ISSUE", "ENDORSE_TO_ORDER", "TRANSFER"]);
      const manifest = JSON.parse(Buffer.from(env.envelopeManifestSignedContent.split(".")[1], "base64url").toString());
      expect(manifest.eBLVisualisationByCarrier).toMatchObject({ documentChecksum: sha256(pdf), size: pdf.length, mediaType: "application/pdf" });
    });
  });
});

describe("an eBL issued in Sila leaving for another platform", () => {
  it("starts its chain with Sila's issuance manifest and ISSUE, valid against DCSA's schema", async () => {
    installServerEnv();
    const st = scenarioState("demo", "2026-10-01T09:00:00.000Z");
    const s = st.shipments.find((x) => x.bl?.state === "issued" && x.bl.doc && st.docs[x.bl.doc]?.ebl)!;
    const issuer = st.orgs[s.bl!.issuer];
    issuer.carrier = { code: "PGLU", provider: "SMDG", terms: "Carriage under the carrier's standard bill of lading terms." };
    issuer.address = { street: "Big Port of Saint Petersburg, Gate 3", postCode: "13001" };
    s.bl = { ...s.bl!, booking: "PGL26BK0091", terms: issuer.carrier.terms, voyage: s.bl!.voyage.trim() || "041W", vessel: s.bl!.vessel.trim() || "Pearl Horizon" };
    s.bl.goods = s.bl.goods.map((g, i) => ({ ...g, container: s.bl!.containers[i % s.bl!.containers.length].no }));
    const doc = st.docs[s.bl.doc!];
    st.people[doc.person].email ||= "docs@pearleurasia.example";
    doc.ebl = { ...doc.ebl!, state: "transferring", dcsa: { td: "", to: { name: "Wave Trade Bank", platform: "WAVE", code: "wtb", codeList: "WAVE" } } };
    doc.ebl.steps.push({ at: "2026-10-01T10:00:00.000Z", kind: "transferred", by: doc.ebl.holder, to: doc.ebl.holder });
    const signer = await rsaSigner();
    const none = { query: async () => ({ rows: [], rowCount: 0 }) } as unknown as Pool;
    const out = await buildOutgoing(none, { platform: "SILA", signer, secret: "x" }, st, s, doc);
    if ("problems" in out) throw new Error(out.problems.join("; "));
    expect(check("pint", "EblEnvelope", out.envelope)).toEqual([]);
    const entry = JSON.parse(Buffer.from(out.envelope.envelopeTransferChain[0].split(".")[1], "base64url").toString());
    expect(entry.transactions[0]).toMatchObject({ actionCode: "ISSUE", actor: { partyName: issuer.name.en.slice(0, 70) } });
    expect(entry.transactions[entry.transactions.length - 1]).toMatchObject({ actionCode: "TRANSFER", recipient: { eblPlatform: "WAVE" } });
    const im = (await verify(entry.issuanceManifestSignedContent, async () => (await publicKeyFrom(signer.publicJwk as never)).key)).payload as { documentChecksum: string };
    expect(im.documentChecksum).toBe(out.tdSum);
  });
});
