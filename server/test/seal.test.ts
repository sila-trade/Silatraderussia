import { execFileSync } from "node:child_process";
import { createHash, generateKeyPairSync, verify, X509Certificate } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { FastifyInstance } from "fastify";
import forge from "node-forge";
import type { Pool } from "pg";
import { PDFDocument } from "pdf-lib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { buildApp } from "../src/app";
import { createSession } from "../src/auth/sessions";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { execute, type Caller } from "../src/core/execute";
import { dbState } from "./state";
import { loadConfig } from "../src/config";
import { finish, sealFrom } from "../src/pdf/seal";
import { freshDb } from "./db";

// Sila's seal on the PDFs it makes: with a key and certificate set, each PDF carries a standard signature (CMS,
// detached, SHA-256) over all its bytes but the signature itself, so any PDF reader can check a copy without asking
// Sila; OpenSSL checks it here too. The same PDF seals to the same bytes (RSA), so the fingerprint Sila keeps still names it.

/** an RSA key (encrypted, as PEM) and a self-signed certificate for it, as a provider would issue them */
function certificate(passphrase: string) {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const key = forge.pki.privateKeyFromPem(privateKey.export({ type: "pkcs1", format: "pem" }) as string);
  const cert = forge.pki.createCertificate();
  cert.publicKey = forge.pki.publicKeyFromPem(publicKey.export({ type: "spki", format: "pem" }) as string);
  cert.serialNumber = "01";
  cert.validity.notBefore = new Date("2026-01-01T00:00:00Z");
  cert.validity.notAfter = new Date("2036-01-01T00:00:00Z");
  const subject = [{ name: "commonName", value: "Sila test seal" }, { name: "countryName", value: "RU" }];
  cert.setSubject(subject); cert.setIssuer(subject);
  cert.sign(key, forge.md.sha256.create());
  const pem = forge.pki.certificateToPem(cert);
  return { key: privateKey.export({ type: "pkcs8", format: "pem", cipher: "aes-256-cbc", passphrase }) as string, cert: Buffer.from(pem).toString("base64"), pem };
}
const openssl = (() => { try { execFileSync("openssl", ["version"]); return true; } catch { return false; } })();

/** check a sealed PDF the way a reader does: the bytes the signature covers, their digest, the signature, the signer */
function checkSeal(pdf: Buffer, pem: string) {
  const m = /\/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\]/.exec(pdf.toString("latin1"));
  expect(m).not.toBeNull();
  const [a, b, c, d] = m!.slice(1).map(Number);
  expect(a).toBe(0);
  expect(c + d).toBe(pdf.length); // everything but the signature itself
  const covered = Buffer.concat([pdf.subarray(a, a + b), pdf.subarray(c, c + d)]);
  const hex = pdf.subarray(a + b + 1, c - 1).toString("latin1"); // between < and >
  // the signature is padded with zeros to its reserved space (forge reads past them with parseAllBytes off)
  const fromDer = forge.asn1.fromDer as unknown as (b: forge.util.ByteStringBuffer, o: { parseAllBytes: boolean }) => forge.asn1.Asn1;
  const p7 = fromDer(forge.util.createBuffer(Buffer.from(hex, "hex").toString("binary")), { parseAllBytes: false });
  const signed = (p7.value as forge.asn1.Asn1[])[1].value as forge.asn1.Asn1[];
  const body = signed[0].value as forge.asn1.Asn1[];
  const certs = body.find((x) => x.tagClass === forge.asn1.Class.CONTEXT_SPECIFIC && x.type === 0)!.value as forge.asn1.Asn1[];
  const signer = ((body[body.length - 1].value as forge.asn1.Asn1[])[0]).value as forge.asn1.Asn1[];
  const attrs = signer.find((x) => x.tagClass === forge.asn1.Class.CONTEXT_SPECIFIC && x.type === 0)!;
  const attr = (oid: string) => (attrs.value as forge.asn1.Asn1[]).find((x) => forge.asn1.derToOid((x.value as forge.asn1.Asn1[])[0].value as string) === oid);
  const digest = ((attr(forge.pki.oids.messageDigest)!.value as forge.asn1.Asn1[])[1].value as forge.asn1.Asn1[])[0].value as string;
  expect(Buffer.from(digest, "binary").toString("hex")).toBe(createHash("sha256").update(covered).digest("hex"));
  // the signature is over the signed attributes as a SET
  const set = forge.asn1.toDer(forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SET, true, attrs.value as forge.asn1.Asn1[])).getBytes();
  const signature = signer[signer.length - 1].value as string;
  expect(verify("sha256", Buffer.from(set, "binary"), pem, Buffer.from(signature, "binary"))).toBe(true);
  // the signing certificate named by its hash (ESS signing-certificate-v2), so it can't be swapped for another
  const certDer = Buffer.from(forge.asn1.toDer(certs[0]).getBytes(), "binary");
  const ess = attr("1.2.840.113549.1.9.16.2.47")!;
  const certHash = ((((((ess.value as forge.asn1.Asn1[])[1].value as forge.asn1.Asn1[])[0].value as forge.asn1.Asn1[])[0].value as forge.asn1.Asn1[])[0].value as forge.asn1.Asn1[])[0].value) as string;
  expect(Buffer.from(certHash, "binary").toString("hex")).toBe(createHash("sha256").update(certDer).digest("hex"));
  // and OpenSSL, on its own, agrees
  if (openssl) {
    const dir = mkdtempSync(join(tmpdir(), "seal-"));
    writeFileSync(join(dir, "sig.der"), Buffer.from(hex, "hex")); writeFileSync(join(dir, "content"), covered); writeFileSync(join(dir, "cert.pem"), pem);
    const out = execFileSync("openssl", ["cms", "-verify", "-binary", "-inform", "DER", "-in", join(dir, "sig.der"), "-content", join(dir, "content"), "-CAfile", join(dir, "cert.pem"), "-purpose", "any", "-out", "/dev/null"], { stdio: ["ignore", "pipe", "pipe"] }).toString();
    void out;
    rmSync(dir, { recursive: true, force: true });
  }
  return /CN=([^\n,]+)/.exec(new X509Certificate(certDer).subject)![1];
}

describe("the seal", () => {
  const passphrase = "test-passphrase";
  const cert = certificate(passphrase);

  it("is off without a key and certificate, and refused at start when they don't make one", () => {
    expect(sealFrom({ SEAL_NAME: "Sila" })).toBeNull();
    expect(() => sealFrom({ SEAL_KEY: cert.key, SEAL_CERT: cert.cert, SEAL_PASSPHRASE: "wrong", SEAL_NAME: "Sila" })).toThrow(/SEAL_KEY/);
    expect(() => sealFrom({ SEAL_KEY: cert.key, SEAL_PASSPHRASE: passphrase, SEAL_NAME: "Sila" })).toThrow(/both are needed/);
    expect(() => sealFrom({ SEAL_KEY: cert.key, SEAL_CERT: Buffer.from("not a certificate").toString("base64"), SEAL_PASSPHRASE: passphrase, SEAL_NAME: "Sila" })).toThrow(/no certificate/);
    const other = certificate(passphrase);
    expect(() => sealFrom({ SEAL_KEY: cert.key, SEAL_CERT: other.cert, SEAL_PASSPHRASE: passphrase, SEAL_NAME: "Sila" })).toThrow(/not the key's/);
  });

  it("signs the whole PDF so a reader can check it on its own, the same bytes each time", async () => {
    const seal = sealFrom({ SEAL_KEY: cert.key, SEAL_CERT: cert.cert, SEAL_PASSPHRASE: passphrase, SEAL_NAME: "Sila" })!;
    const make = async () => {
      const pdf = await PDFDocument.create({ updateMetadata: false });
      pdf.addPage([595, 842]);
      const at = new Date("2026-04-14T09:30:00Z");
      pdf.setCreationDate(at); pdf.setModificationDate(at);
      return Buffer.from(await finish(pdf, seal, at, "Sila made this document set from the documents in it"));
    };
    const one = await make(), two = await make();
    expect(checkSeal(one, cert.pem)).toBe("Sila test seal");
    expect(createHash("sha256").update(two).digest("hex")).toBe(createHash("sha256").update(one).digest("hex"));
    expect(one.toString("latin1")).toMatch(/\/SubFilter\s*\/adbe\.pkcs7\.detached/);
    expect((await PDFDocument.load(one)).getPageCount()).toBe(1);
  });

  it.skipIf(!openssl)("signs with an EC key as well", async () => {
    const dir = mkdtempSync(join(tmpdir(), "seal-ec-"));
    execFileSync("openssl", ["req", "-x509", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:P-256", "-nodes", "-keyout", join(dir, "k.pem"), "-out", join(dir, "c.pem"), "-subj", "/CN=Sila EC seal/C=KW", "-days", "30"], { stdio: "ignore" });
    const key = readFileSync(join(dir, "k.pem"), "utf8"), pem = readFileSync(join(dir, "c.pem"), "utf8");
    rmSync(dir, { recursive: true, force: true });
    const seal = sealFrom({ SEAL_KEY: key, SEAL_CERT: pem, SEAL_NAME: "Sila" })!;
    const pdf = await PDFDocument.create({ updateMetadata: false });
    pdf.addPage([595, 842]);
    const at = new Date("2026-04-14T09:30:00Z");
    const out = Buffer.from(await finish(pdf, seal, at, "Sila made this brief"));
    expect(checkSeal(out, pem)).toBe("Sila EC seal");
  });
});

describe("Sila's PDFs, sealed", () => {
  const passphrase = "test-passphrase";
  const cert = certificate(passphrase);
  let pool: Pool, close: () => Promise<void>, app: FastifyInstance;

  beforeAll(async () => {
    resetEnv();
    ({ pool, close } = await freshDb());
    installServerEnv();
    loadTariffFile(tariffPath());
    await loadScenario(pool, "demo");
    app = await buildApp(loadConfig({ ...process.env, SEAL_KEY: Buffer.from(cert.key).toString("base64"), SEAL_CERT: cert.cert, SEAL_PASSPHRASE: passphrase }), pool);
  });
  afterAll(async () => { await app.close(); await close(); });

  it("a bank set's PDF goes out sealed, and its fingerprint is the sealed file's", async () => {
    const user = (await pool.query<{ id: string }>("insert into users (email, name, email_verified_at) values ('k@seal.example', 'k', now()) returning id")).rows[0].id;
    await pool.query("update people set user_id = $1 where id = 'p-somchai'", [user]);
    const token = (await createSession(pool, user, { mfaDone: true, person: "p-somchai" })).token;
    const siam: Caller = { kind: "seat", userId: user, sessionId: "test", ws: "trade", actor: { org: "siam", person: "p-somchai" } };
    const st = await dbState(pool);
    const s = st.shipments.find((x) => x.id === "SF-26-0415")!;
    const sent = s.checklist.filter((i) => i.doc && st.docs[i.doc].submittedBy === "siam").map((i) => i.doc!);
    const set = (await execute(pool, siam, "makeBankSet", ["SF-26-0415", sent], "seal-set")).result as string;
    const r = await app.inject({ method: "GET", url: `/api/bank-sets/${set}/pdf`, cookies: { sila_session: token } });
    expect(r.statusCode).toBe(200);
    expect(checkSeal(r.rawPayload, cert.pem)).toBe("Sila test seal");
    const sha = createHash("sha256").update(r.rawPayload).digest("hex");
    expect((await app.inject({ method: "GET", url: `/api/verify?q=${sha}` })).json()).toMatchObject({ by: "set" });
  });
});
