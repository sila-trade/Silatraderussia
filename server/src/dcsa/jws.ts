import { createHash } from "node:crypto";
import { calculateJwkThumbprint, CompactSign, compactVerify, decodeProtectedHeader, exportJWK, importJWK, importPKCS8, importSPKI, importX509, type JWK } from "jose";
import { canonical } from "@ledger/index";

// DCSA's signatures (Digital Signatures for Transport Documents, v0.3): JWS compact serialisation, RS256 typical, the
// key named by its JWK thumbprint (RFC 7638), keys exchanged as certificates at onboarding. Checksums are SHA-256 of
// RFC 8785 canonical JSON (a document) or of the JWS text itself (a transfer chain entry).

export type Alg = "RS256" | "PS256" | "ES256";
export type Signer = { kid: string; alg: Alg; sign: (payload: unknown) => Promise<string>; publicJwk: JWK };
type VerifyKey = Awaited<ReturnType<typeof importJWK>>;

export const sha256 = (b: string | Uint8Array) => createHash("sha256").update(b).digest("hex");
/** A JSON value's DCSA checksum: SHA-256 of its RFC 8785 canonical form. */
export const checksum = (v: unknown) => sha256(canonical(v));

/** Sila's signer from its private key (PKCS #8 PEM). */
export async function signerFrom(pem: string, alg: Alg = "RS256"): Promise<Signer> {
  const key = await importPKCS8(pem, alg, { extractable: true });
  const jwk = await exportJWK(key);
  const publicJwk: JWK = jwk.kty === "RSA" ? { kty: "RSA", n: jwk.n, e: jwk.e } : { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y };
  const kid = await calculateJwkThumbprint(publicJwk);
  return {
    kid, alg, publicJwk: { ...publicJwk, kid, alg, use: "sig" },
    sign: (payload) => new CompactSign(new TextEncoder().encode(JSON.stringify(payload))).setProtectedHeader({ alg, kid }).sign(key),
  };
}

/** A partner's public key as registered at onboarding: a certificate, a public key, or a JWK. */
export async function publicKeyFrom(material: string | JWK, alg: Alg = "RS256"): Promise<{ kid: string; key: VerifyKey; jwk: JWK }> {
  const key = typeof material !== "string" ? await importJWK(material, alg)
    : material.includes("BEGIN CERTIFICATE") ? await importX509(material, alg, { extractable: true })
    : await importSPKI(material, alg, { extractable: true });
  const jwk = typeof material !== "string" ? material : await exportJWK(key as Parameters<typeof exportJWK>[0]);
  const pub: JWK = jwk.kty === "RSA" ? { kty: "RSA", n: jwk.n, e: jwk.e } : { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y };
  return { kid: await calculateJwkThumbprint(pub), key, jwk: pub };
}

/** Verify a JWS with the key its header names, from the keys this signer may use; the payload, parsed. */
export async function verify(jws: string, keys: (kid: string) => Promise<VerifyKey | null>, algs: Alg[] = ["RS256", "PS256", "ES256"]): Promise<{ payload: unknown; kid: string }> {
  const { kid, alg } = decodeProtectedHeader(jws);
  if (!kid || !alg || !algs.includes(alg as Alg)) throw new BadSignature("unknown key or algorithm");
  const key = await keys(kid);
  if (!key) throw new BadSignature(`no key ${kid} for this signer`);
  try {
    const { payload } = await compactVerify(jws, key, { algorithms: algs });
    return { payload: JSON.parse(new TextDecoder().decode(payload)), kid };
  } catch (e) { throw new BadSignature((e as Error).message); }
}

export class BadSignature extends Error {}
