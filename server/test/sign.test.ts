import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { decodeJwt, importJWK, jwtVerify, type JWK } from "jose";
import { resetEnv } from "@core/env";
import { buildApp } from "../src/app";
import { loadConfig } from "../src/config";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { setKcPassword, wipeKcUsers } from "../src/auth/kc-admin";
import { signingNonce } from "../src/routes/oidc";
import { openRow } from "../src/core/sealed";
import { browsers } from "./browser";
import { freshDb, lastSignCode } from "./db";

// Signatures on consequential acts (docs/adr/0011, 0015): a statement fixed and hashed when signing starts; a person in
// a seat signs it by signing in again at Keycloak, for that statement (the ID token is the evidence); someone on a link
// types their name. Used once by the next command, named in the ledger, and kept unchanged.

const PW = "fixture-password-2026";
let app: FastifyInstance, pool: Pool, close: () => Promise<void>;
const config = loadConfig();

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await wipeKcUsers(config);
  await loadScenario(pool, "demo", { password: PW, config });
  app = await buildApp(config, pool);
});
afterAll(async () => { await app.close(); await close(); });

class Browser extends browsers(() => app, { password: PW, code: () => lastSignCode(pool) }) {
  // (a note's statement, by default for the note its number names, with the arguments its command is sent with)
  override begin(title = "Submit the certificate of origin", fields = [{ label: "Number", value: "CCPIT-NB-26-77" }], act: { name: string; args: unknown[] } = { name: "addDocument", args: ADD(fields[0]?.value ?? "") }) { return super.begin(title, fields, act); }
  send(name: string, args: unknown[], signature?: string) { return this.call("POST", `/api/commands/${name}`, { args, key: `k-${randomBytes(6).toString("hex")}`, ...(signature ? { signature } : {}) }); }
}

const ADD = (n: string) => ["SF-26-0412", "NOTE", null, { number: n }];
/** a session of its own, so its first statement asks for the password (signing in again covers a session's next ones) */
const freshSession = async (email = "e.sokolova@gorizont-trade.ru") => { const b = new Browser(); expect((await b.login(email)).ok).toBe(true); return b; };

describe("signing a consequential act", () => {
  const sokolova = new Browser();
  beforeAll(async () => { expect((await sokolova.login("e.sokolova@gorizont-trade.ru")).ok).toBe(true); });

  it("takes the act only with a signature made for it, once", async () => {
    expect((await sokolova.send("addDocument", ADD("N-1"))).statusCode).toBe(428);
    const begun = await sokolova.begin(undefined, [{ label: "Number", value: "N-1" }]);
    expect(begun.methods).toEqual(["idp"]);
    expect(begun.idp).toBe(`/api/sign/idp/start?id=${begun.id}`);
    expect(begun.digest).toMatch(/^[0-9a-f]{64}$/);
    // not signed until the person signs in again
    expect((await sokolova.finish(begun.id, { method: "idp" })).json().error).toBe("not_signed_yet");
    expect((await sokolova.signIdp(begun.id, "not-the-password")).ok).toBe(false);
    expect((await sokolova.signIdp(begun.id)).signed).toBe(begun.id);
    const signed = (await sokolova.finish(begun.id, { method: "idp" })).json();
    expect(signed).toEqual({ signature: begun.id, method: "idp" });
    expect((await sokolova.send("addDocument", ADD("N-1"), signed.signature)).json().changed).toBe(true);
    // used: it signs nothing else, and it can't be signed again
    expect((await sokolova.send("addDocument", ADD("N-2"), signed.signature)).statusCode).toBe(428);
    expect((await sokolova.signIdp(begun.id)).error).toBe("no_signature");
    // and someone else can't use a signature that isn't theirs
    const volkov = new Browser(); await volkov.login("d.volkov@gorizont-trade.ru");
    // (the file is hers, who worked it: she names him on it, so it is the signature that stops him, not c106)
    expect((await sokolova.send("assignFile", ["SF-26-0412", "p-volkov"])).json().changed).toBe(true);
    const other = await sokolova.begin();
    await sokolova.signIdp(other.id);
    expect((await volkov.send("addDocument", ADD("N-3"), other.id)).statusCode).toBe(428);
    // nor start signing it
    expect((await volkov.signIdp(other.id)).error).toBe("no_signature");
  });

  it("is bound to the statement: Keycloak's ID token carries its digest, and is kept as the evidence", async () => {
    const sokolova = await freshSession();
    const begun = await sokolova.begin("Approve the declaration", [{ label: "File", value: "SF-26-0412" }]);
    const before = Math.floor(Date.now() / 1000) - 1;
    await sokolova.signIdp(begun.id);
    const row = (await pool.query<{ nonce: string; method: string; evidence: { idToken: string; key: JWK; issuer: string; authTime: number } }>("select nonce, method, evidence from signatures where id = $1", [begun.id])).rows[0];
    expect(row.method).toBe("idp");
    const claims = decodeJwt(row.evidence.idToken);
    expect(claims.nonce).toBe(signingNonce(begun.digest, row.nonce));
    expect(claims.auth_time as number).toBeGreaterThanOrEqual(before);
    expect(claims.email).toBe("e.sokolova@gorizont-trade.ru");
    // anyone can check it with the realm key kept beside it
    const { payload } = await jwtVerify(row.evidence.idToken, await importJWK(row.evidence.key, row.evidence.key.alg ?? "RS256"), { issuer: row.evidence.issuer, currentDate: new Date((claims.iat as number) * 1000) });
    expect(payload.sub).toBe((await pool.query("select kc_id from users where lower(email) = 'e.sokolova@gorizont-trade.ru'")).rows[0].kc_id);
  });

  it("refuses someone else signing in for the person", async () => {
    await setKcPassword(config, (await pool.query("select kc_id from users where lower(email) = 'd.volkov@gorizont-trade.ru'")).rows[0].kc_id, "volkov-own-password-2026");
    const sokolova = await freshSession();
    const begun = await sokolova.begin();
    const r = await sokolova.throughKeycloak((await sokolova.call("GET", `/api/sign/idp/start?id=${begun.id}`)).headers.location as string, { username: "d.volkov@gorizont-trade.ru", password: "volkov-own-password-2026" });
    expect(r.ok).toBe(false);
    expect(r.location ?? "").not.toMatch(/signed=/);
    expect((await pool.query("select state from signatures where id = $1", [begun.id])).rows[0].state).toBe("pending");
  });

  it("names the signature in the ledger, and keeps it unchanged", async () => {
    const begun = await sokolova.begin("Add a note", [{ label: "Number", value: "N-LEDGER" }]);
    await sokolova.signIdp(begun.id);
    await sokolova.finish(begun.id, { method: "idp" });
    await sokolova.send("addDocument", ADD("N-LEDGER"), begun.id);
    const ev = (await pool.query<{ body: { by: { sig?: { id: string; digest: string; method: string } } } }>("select body from ledger_events where cmd = 'addDocument' order by at desc limit 1")).rows[0];
    expect(ev.body.by.sig).toEqual({ id: begun.id, digest: begun.digest, method: "idp" });
    const row = (await pool.query("select state, title, command from signatures where id = $1", [begun.id])).rows[0];
    expect(row).toMatchObject({ state: "used", title: "Add a note", command: expect.stringMatching(/:k-/) });
    await expect(pool.query("update signatures set title = 'something else' where id = $1", [begun.id])).rejects.toThrow(/does not change/);
    await expect(pool.query("delete from signatures where id = $1", [begun.id])).rejects.toThrow(/kept/);
    await expect(pool.query("truncate signatures")).rejects.toThrow(/append-only/);
    // a statement opened and never signed is nobody's evidence: it may go
    const left = await (await freshSession()).begin();
    expect((await pool.query("delete from signatures where id = $1", [left.id])).rowCount).toBe(1);
  });

  it("signing in again covers the person's next statements in that session for 15 minutes: each shown and confirmed, naming the sign-in it rests on", async () => {
    const sokolova = await freshSession();
    const first = await sokolova.begin("Add a note", [{ label: "Number", value: "N-W1" }]);
    expect(first.confirmed).toBeUndefined();
    await sokolova.signIdp(first.id);
    await sokolova.finish(first.id, { method: "idp" });
    // the next statement in the same session: no sign-in window, signed on the first one's
    const next = await sokolova.begin("Add a note", [{ label: "Number", value: "N-W2" }]);
    expect(next.confirmed).toBeDefined();
    expect(next.idp).toBeUndefined();
    expect(Date.parse(next.confirmed!.until) - Date.parse(next.confirmed!.at)).toBe(15 * 60_000);
    const row = (await pool.query<{ state: string; method: string; evidence: { reauthOf: string; authTime: number } }>("select state, method, evidence from signatures where id = $1", [next.id])).rows[0];
    expect(row).toMatchObject({ state: "signed", method: "idp", evidence: { reauthOf: first.id } });
    expect((await sokolova.finish(next.id, { method: "idp" })).json()).toEqual({ signature: next.id, method: "idp" });
    expect((await sokolova.send("addDocument", ADD("N-W2"), next.id)).json().changed).toBe(true);
    // another session of the same person asks for the password again
    const elsewhere = await freshSession();
    expect((await elsewhere.begin("Add a note", [{ label: "Number", value: "N-W3" }])).confirmed).toBeUndefined();
    // and an act on an eBL's title always does
    expect((await sokolova.begin("Endorse the eBL", [{ label: "File", value: "SF-26-0412" }], { name: "endorseEbl", args: ["SF-26-0412"] })).confirmed).toBeUndefined();
  });

  it("is for one act: the command it was begun for, on that file, for that company, and no other", async () => {
    const signed = async (act: { name: string; args: unknown[] }) => {
      const begun = await sokolova.begin("Add a note", [{ label: "Number", value: "N-ACT" }], act);
      await sokolova.signIdp(begun.id);
      return (await sokolova.finish(begun.id, { method: "idp" })).json().signature as string;
    };
    // made for a note on another file, or for another act: not this one
    expect((await sokolova.send("addDocument", ADD("N-ACT-1"), await signed({ name: "addDocument", args: ["SF-26-0409", ...ADD("N-ACT-1").slice(1)] }))).statusCode).toBe(428);
    expect((await sokolova.send("addDocument", ADD("N-ACT-2"), await signed({ name: "approveDeclaration", args: ADD("N-ACT-2") }))).statusCode).toBe(428);
    // made for the same act on the same file with other details: not this one (SEC-06: an invoice signed at 100 USD, sent at 12 000)
    expect((await sokolova.send("addDocument", ADD("N-ACT-12000"), await signed({ name: "addDocument", args: ADD("N-ACT-100") }))).statusCode).toBe(428);
    // and nothing that isn't a signed act can be named
    expect((await sokolova.call("POST", "/api/sign/begin", { title: "x", fields: [], act: { name: "cancelShipment", args: ["SF-26-0412"] } })).statusCode).toBe(422);
    expect((await sokolova.send("addDocument", ADD("N-ACT-3"), await signed({ name: "addDocument", args: ADD("N-ACT-3") }))).json().changed).toBe(true);
  });

  it("on a request link, the party signs with its name and the code Sila e-mails to its mailbox; the name names a contact Sila knew only by e-mail", async () => {
    // the importer adds a supplier that isn't on Sila, by its e-mail, and opens a file with it
    const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();
    const supplier = (await sokolova.cmd("inviteOrg", ["Shenzhen Brightway Lighting Co., Ltd.", "CN", "docs@brightway-lighting.example"])).json().result as string;
    const file = (await sokolova.cmd("createShipment", [{ mode: "sea", country: "CN",
      locode: "CNSNZ", post: "spb", etd: day(5), eta: day(26), exporter: supplier, currency: "USD", incoterm: "CFR Saint Petersburg", share: false, codes: ["9405420039"],
      // paid in advance: a sea waybill, no eBL, so the supplier works from its link without registering
      payment: "advance" }])).json().result as string;
    // Sila knows its contact only by the e-mail address
    const contact = (await pool.query<{ id: string; data: { name: { en: string }; unnamed?: boolean } }>("select id, data from people where org = $1", [supplier])).rows[0];
    expect(contact.data).toMatchObject({ unnamed: true, name: { en: "docs" } });
    // the supplier opens the link in the e-mail Sila sends it
    // (the link's token is kept sealed where it is stored: core/sealed.ts)
    const mail = (await pool.query<{ data: { token?: string } }>("select data from mails where data->>'to' = $1 and data->>'shipment' = $2", [supplier, file])).rows.map((r) => openRow("mails", r.data)).find((d) => d.token)!;
    const sup = new Browser(); sup.link = mail.token!;
    const pl = (await pool.query<{ data: { checklist: { key: string; type: string }[] } }>("select data from shipments where id = $1", [file])).rows[0].data.checklist.find((i) => i.type === "PROFORMA")!.key;
    // holding the link is not enough: the importer that sent it holds it too
    const proforma = [file, pl, null, null, null, { number: "BW-PI-26-SIGN", currency: "USD", total: 2000, payBank: "Bank of Ningbo", payBic: "BKNBCN2NXXX", payAccount: "6222 0212 3456 7890", lines: [{ desc: { en: "LED lamps" }, hs: "", qty: 1000, unit: "pcs", unitPrice: 2, value: 2000, netKg: 0, grossKg: 0, packages: 0, origin: "" }] }];
    const begun = await sup.begin(undefined, undefined, { name: "submitDocument", args: proforma });
    expect(begun).toMatchObject({ methods: ["code"], to: "do•••@brightway-lighting.example" });
    const code = (await pool.query<{ payload: { to: string; data: { code: string } } }>("select payload from outbox where kind = 'account' and payload->>'template' = 'signCode' order by id desc limit 1")).rows[0].payload;
    expect(code.to).toBe("docs@brightway-lighting.example");
    expect((await sup.finish(begun.id, { method: "name", name: "Chen Wei" })).json().error).toBe("code_needed");
    expect((await sup.finish(begun.id, { method: "idp" })).statusCode).toBe(422);
    expect((await sup.finish(begun.id, { method: "code", name: "Chen Wei", code: code.data.code })).json()).toEqual({ signature: begun.id, method: "code" });
    expect((await sup.send("submitDocument", proforma, begun.id)).json().changed).toBe(true);
    expect((await pool.query("select evidence from signatures where id = $1", [begun.id])).rows[0].evidence).toEqual({ name: "Chen Wei", mailbox: "docs@brightway-lighting.example", sitting: expect.stringMatching(/^[0-9a-f]{64}$/) });
    const named = (await pool.query<{ data: { name: { en: string }; unnamed?: boolean } }>("select data from people where id = $1", [contact.id])).rows[0].data;
    expect(named.name.en).toBe("Chen Wei");
    expect(named.unnamed).toBeUndefined();
  });

  it("on a link, a company whose papers name who signs for it signs by one of them", async () => {
    const supplier = (await pool.query<{ id: string }>("select id from orgs where data->'name'->>'en' = 'Shenzhen Brightway Lighting Co., Ltd.'")).rows[0].id;
    const token = (await pool.query<{ data: { token?: string } }>("select data from mails where data->>'to' = $1", [supplier])).rows.map((r) => openRow("mails", r.data)).find((d) => d.token)!.token!;
    const file = (await pool.query<{ id: string }>("select id from shipments where data->>'exporter' = $1", [supplier])).rows[0].id;
    // what its authority to sign gives (core: addPaper keeps the names from the paper)
    await pool.query("update orgs set data = jsonb_set(data, '{signatories}', '[\"Li Na\", \"Zhang Wei\"]') where id = $1", [supplier]);
    const sup = new Browser(); sup.link = token;
    const begun = await sup.begin(undefined, undefined, { name: "submitDocument", args: [file] });
    expect(begun).toMatchObject({ methods: ["code"], signatories: ["Li Na", "Zhang Wei"] });
    const code = (await pool.query<{ payload: { data: { code: string } } }>("select payload from outbox where kind = 'account' and payload->>'template' = 'signCode' order by id desc limit 1")).rows[0].payload.data.code;
    expect((await sup.finish(begun.id, { method: "code", name: "Chen Wei", code })).json().error).toBe("not_a_signatory");
    expect((await sup.finish(begun.id, { method: "code", name: " li  na ", code })).json()).toEqual({ signature: begun.id, method: "code" });
    expect((await pool.query("select evidence from signatures where id = $1", [begun.id])).rows[0].evidence).toEqual({ name: "Li Na", mailbox: "docs@brightway-lighting.example", sitting: expect.stringMatching(/^[0-9a-f]{64}$/) });
    // none on file: any name, with the code
    await pool.query("update orgs set data = data - 'signatories' where id = $1", [supplier]);
    expect((await sup.begin(undefined, undefined, { name: "submitDocument", args: [file] })).signatories).toBeUndefined();
  });

  it("on a bank's link, the bank signs with the code Sila e-mails to the bank: holding the link isn't enough", async () => {
    // a document on the file to send the bank
    expect((await sokolova.cmd("addDocument", ADD("N-BANK"))).json().changed).toBe(true);
    const docs = (await pool.query<{ id: string }>("select id from docs where data::text like '%N-BANK%'")).rows.map((r) => r.id);
    expect(docs).toHaveLength(1);
    // the bank is named by an address at the bank, not one the importer picks
    const away = await sokolova.cmd("shareWithBank", ["SF-26-0412", { name: "VTB Bank", email: "vtb.tf@gmail.com", country: "RU" }, [docs[0]], []]);
    expect(away.json().refused).toBe("not_the_banks_email");
    const token = (await sokolova.cmd("shareWithBank", ["SF-26-0412", { name: "VTB Bank", email: "tradefinance@vtb.ru", country: "RU" }, [docs[0]], []])).json().result as string;
    // the importer sent the link and can open it, as the bank can
    const holder = new Browser(); holder.link = token;
    const codeOf = async () => (await pool.query<{ payload: { to: string; data: { code: string } } }>("select payload from outbox where kind = 'account' and payload->>'template' = 'signCode' order by id desc limit 1")).rows[0].payload;
    const begun = await holder.begin("Record: the documents comply", [{ label: "Set", value: "BS-1" }], { name: "recordBankAct", args: ["SF-26-0412"] });
    expect(begun.methods).toEqual(["code"]);
    expect(begun.to).toBe("tr•••@vtb.ru");
    const sent = await codeOf();
    expect(sent.to).toBe("tradefinance@vtb.ru");
    expect(sent.data.code).toMatch(/^\d{6}$/);
    // a typed name alone signs nothing for a bank, nor does a guess at the code
    expect((await holder.finish(begun.id, { method: "name", name: "Elena Rybakova" })).json().error).toBe("code_needed");
    const wrong = String((Number(sent.data.code) + 1) % 1_000_000).padStart(6, "0");
    expect((await holder.finish(begun.id, { method: "code", name: "Elena Rybakova", code: wrong })).json().error).toBe("wrong_code");
    // whoever reads the bank's mailbox signs, and the evidence says where the code went
    const signed = await holder.finish(begun.id, { method: "code", name: "Yuri Matveev", code: sent.data.code });
    expect(signed.json()).toEqual({ signature: begun.id, method: "code" });
    // the browser it was typed in keeps a cookie for the window, out of the page's reach
    expect(String(signed.headers["set-cookie"])).toMatch(/^sila_sitting=[\w-]{43}; Max-Age=43200; Path=\/api\/; HttpOnly; SameSite=Strict/);
    const first = (await pool.query("select evidence from signatures where id = $1", [begun.id])).rows[0].evidence;
    expect(first).toEqual({ name: "Yuri Matveev", mailbox: "tradefinance@vtb.ru", sitting: expect.stringMatching(/^[0-9a-f]{64}$/) });
    // the code isn't in the bank's e-mails on the file, where the link shows them
    const mails = (await pool.query<{ data: unknown }>("select m.data from mails m join orgs o on o.id = m.to_org where o.email = 'tradefinance@vtb.ru'")).rows;
    expect(JSON.stringify(mails)).not.toContain(sent.data.code);

    // the same browser's next statement on this link signs on that code, by the same person, without a new one
    const mailed = (await pool.query("select count(*)::int as n from outbox where payload->>'template' = 'signCode'")).rows[0].n;
    const next = await holder.begin("Record: the documents comply", [{ label: "Set", value: "BS-2" }], { name: "recordBankAct", args: ["SF-26-0412"] });
    expect(next).toMatchObject({ methods: ["code"], name: "Yuri Matveev", confirmed: { at: expect.any(String), until: expect.any(String) } });
    expect(next.to).toBeUndefined();
    expect((await holder.finish(next.id, { method: "code", name: "", code: "" })).json()).toEqual({ signature: next.id, method: "code" });
    expect((await pool.query("select evidence from signatures where id = $1", [next.id])).rows[0].evidence).toEqual({ name: "Yuri Matveev", mailbox: "tradefinance@vtb.ru", codeOf: begun.id });
    expect((await pool.query("select count(*)::int as n from outbox where payload->>'template' = 'signCode'")).rows[0].n).toBe(mailed);
    // an act on an eBL's title takes its own code
    const title = await holder.begin("Endorse the bill", [{ label: "Bill", value: "B-1" }], { name: "endorseEbl", args: ["SF-26-0412"] });
    expect(title.confirmed).toBeUndefined();
    expect(title.to).toBe("tr•••@vtb.ru");
    // and once the window has passed (the cookie lasts it), so does the next statement
    holder.cookie = "";
    expect((await holder.begin("Record: the documents comply", [{ label: "Set", value: "BS-3" }], { name: "recordBankAct", args: ["SF-26-0412"] })).confirmed).toBeUndefined();

    // another browser holding the link (the importer's) signs nothing without the code
    const importer = new Browser(); importer.link = token;
    const theirs = await importer.begin("Record: the documents comply", [{ label: "Set", value: "BS-4" }], { name: "recordBankAct", args: ["SF-26-0412"] });
    expect(theirs.confirmed).toBeUndefined();
    expect(theirs.methods).toEqual(["code"]);
    expect((await importer.finish(theirs.id, { method: "code", name: "Yuri Matveev", code: "" })).json().error).toBe("wrong_code");

    // five wrong codes and that signing is over: a new one starts with a new code
    const again = await importer.begin("Record: the documents comply", [{ label: "Set", value: "BS-1" }], { name: "recordBankAct", args: ["SF-26-0412"] });
    const fresh = (await codeOf()).data.code;
    const off = (n: number) => String((Number(fresh) + n) % 1_000_000).padStart(6, "0");
    for (let i = 1; i <= 5; i++) expect((await importer.finish(again.id, { method: "code", name: "Yuri Matveev", code: off(i) })).json().error).toBe("wrong_code");
    expect((await importer.finish(again.id, { method: "code", name: "Yuri Matveev", code: fresh })).statusCode).toBe(429);
  });
});
