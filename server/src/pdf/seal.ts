import { createHash, createPrivateKey, type KeyObject, sign, X509Certificate } from "node:crypto";
import type { PDFDocument } from "pdf-lib";
import { pdflibAddPlaceholder } from "@signpdf/placeholder-pdf-lib";
import signpdfModule from "@signpdf/signpdf";
import { Signer } from "@signpdf/utils";

// Sila's seal on the PDFs it makes (ADR 0020): a PDF signature with Sila's certificate, so a copy can be checked on
// its own in any PDF reader, not only against Sila. The key and its certificate are settings (SEAL_KEY and SEAL_CERT,
// PEM or PEM in base64; SEAL_PASSPHRASE for an encrypted key): an HSM or a qualified provider's is the owner's choice;
// without them the PDFs go unsealed. The signature is CMS (PKCS#7, detached, SHA-256) written here and signed with
// Node's own crypto: the content type, the signing time, the digest, and the signing certificate's hash (ESS
// signing-certificate-v2). It carries the PDF's own date, so the same PDF always seals to the same bytes (RSA; an EC
// key's signature differs each time, as ECDSA does).

export type Seal = { key: KeyObject; certs: Buffer[]; name: string; location: string };

// the package is CommonJS: its sign() hangs off the default export
const signpdf = ((signpdfModule as unknown as { default?: typeof signpdfModule }).default ?? signpdfModule) as { sign: (pdf: Buffer, signer: Signer, at?: Date) => Promise<Buffer> };

const pem = (v: string) => (v.trimStart().startsWith("-----BEGIN") ? v : Buffer.from(v, "base64").toString("utf8"));

/** The seal from the settings, or none. A key and certificate that don't make a seal are refused at start. */
export function sealFrom(c: { SEAL_KEY?: string; SEAL_CERT?: string; SEAL_PASSPHRASE?: string; SEAL_NAME: string }): Seal | null {
  if (!c.SEAL_KEY && !c.SEAL_CERT) return null;
  try {
    if (!c.SEAL_KEY || !c.SEAL_CERT) throw new Error("both are needed");
    const key = createPrivateKey({ key: pem(c.SEAL_KEY), ...(c.SEAL_PASSPHRASE ? { passphrase: c.SEAL_PASSPHRASE } : {}) });
    if (key.asymmetricKeyType !== "rsa" && key.asymmetricKeyType !== "ec") throw new Error(`an ${key.asymmetricKeyType} key: RSA or EC only`);
    // the certificate first, then the chain up to the issuer, if given
    const blocks = pem(c.SEAL_CERT).match(/-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----/g) ?? [];
    if (!blocks.length) throw new Error("no certificate");
    const certs = blocks.map((b) => new X509Certificate(b));
    if (!certs[0].checkPrivateKey(key)) throw new Error("the certificate is not the key's");
    return { key, certs: certs.map((x) => x.raw), name: c.SEAL_NAME, location: "Russia" };
  } catch (e) {
    throw new Error(`SEAL_KEY and SEAL_CERT don't make a seal: ${(e as Error).message}`);
  }
}

/** Save the PDF, sealed when there is a seal. */
export async function finish(pdf: PDFDocument, seal: Seal | null, at: Date, reason: string): Promise<Uint8Array> {
  if (!seal) return pdf.save({ useObjectStreams: false });
  pdflibAddPlaceholder({ pdfDoc: pdf, reason, contactInfo: "", name: seal.name, location: seal.location, signingTime: at, signatureLength: 16384, appName: "Sila" });
  const unsigned = Buffer.from(await pdf.save({ useObjectStreams: false }));
  return new Uint8Array(await signpdf.sign(unsigned, new CmsSigner(seal), at));
}

class CmsSigner extends Signer {
  constructor(private seal: Seal) { super(); }
  async sign(content: Buffer, at?: Date): Promise<Buffer> { return cms(this.seal, content, at ?? new Date()); }
}

// ---------------------------------------------------------------- DER, as much as a CMS signature needs

const len = (n: number) => {
  if (n < 0x80) return Buffer.from([n]);
  const b: number[] = [];
  for (; n > 0; n = Math.floor(n / 256)) b.unshift(n & 0xff);
  return Buffer.from([0x80 | b.length, ...b]);
};
const tlv = (tag: number, ...parts: Buffer[]) => { const body = Buffer.concat(parts); return Buffer.concat([Buffer.from([tag]), len(body.length), body]); };
const seq = (...p: Buffer[]) => tlv(0x30, ...p);
/** a SET OF, its members in DER's order */
const setOf = (...p: Buffer[]) => tlv(0x31, ...[...p].sort(Buffer.compare));
const octets = (b: Buffer) => tlv(0x04, b);
const NULL = Buffer.from([0x05, 0x00]);
const ONE = Buffer.from([0x02, 0x01, 0x01]);
function oid(dotted: string) {
  const [a, b, ...rest] = dotted.split(".").map(Number);
  const bytes = [40 * a + b];
  for (const n of rest) {
    const part = [n & 0x7f];
    for (let v = Math.floor(n / 128); v > 0; v = Math.floor(v / 128)) part.unshift(0x80 | (v & 0x7f));
    bytes.push(...part);
  }
  return tlv(0x06, Buffer.from(bytes));
}
/** UTCTime for 1950–2049, GeneralizedTime after (RFC 5652 §11.3) */
const time = (d: Date) => {
  const iso = d.toISOString().replace(/[-:T]/g, "").slice(0, 14) + "Z";
  return d.getUTCFullYear() < 2050 ? tlv(0x17, Buffer.from(iso.slice(2))) : tlv(0x18, Buffer.from(iso));
};
/** the parts of a DER element: where its value starts and where it ends */
function read(b: Buffer, at: number) {
  let n = b[at + 1], head = 2;
  if (n & 0x80) { const k = n & 0x7f; n = 0; for (let i = 0; i < k; i++) n = n * 256 + b[at + 2 + i]; head = 2 + k; }
  return { tag: b[at], at, body: at + head, end: at + head + n };
}
function inside(b: Buffer, e: ReturnType<typeof read>) {
  const out: ReturnType<typeof read>[] = [];
  for (let at = e.body; at < e.end; at = out[out.length - 1].end) out.push(read(b, at));
  return out;
}

const OID = {
  data: "1.2.840.113549.1.7.1", signedData: "1.2.840.113549.1.7.2", sha256: "2.16.840.1.101.3.4.2.1",
  contentType: "1.2.840.113549.1.9.3", messageDigest: "1.2.840.113549.1.9.4", signingTime: "1.2.840.113549.1.9.5",
  signingCertificateV2: "1.2.840.113549.1.9.16.2.47", rsa: "1.2.840.113549.1.1.1", ecdsaSha256: "1.2.840.10045.4.3.2",
};

/** A detached CMS SignedData over the content, by the seal's key, carrying its certificates. */
function cms(seal: Seal, content: Buffer, at: Date): Buffer {
  const cert = seal.certs[0];
  // the certificate's issuer and serial number, as they are written in it (TBSCertificate: [0] version, serial, ...)
  const tbs = inside(cert, inside(cert, read(cert, 0))[0]);
  const i = tbs[0].tag === 0xa0 ? 1 : 0;
  const issuerAndSerial = seq(cert.subarray(tbs[i + 2].at, tbs[i + 2].end), cert.subarray(tbs[i].at, tbs[i].end));
  const sha256 = (x: Buffer) => createHash("sha256").update(x).digest();
  const attrs = [
    seq(oid(OID.contentType), setOf(oid(OID.data))),
    seq(oid(OID.signingTime), setOf(time(at))),
    seq(oid(OID.messageDigest), setOf(octets(sha256(content)))),
    seq(oid(OID.signingCertificateV2), setOf(seq(seq(seq(octets(sha256(cert))))))),
  ];
  const signed = setOf(...attrs);
  const ec = seal.key.asymmetricKeyType === "ec";
  const signature = sign("sha256", signed, ec ? { key: seal.key, dsaEncoding: "der" } : seal.key);
  const digestAlg = seq(oid(OID.sha256), NULL);
  const signerInfo = seq(
    ONE, issuerAndSerial, digestAlg,
    Buffer.concat([Buffer.from([0xa0]), signed.subarray(1)]), // the signed attributes, [0] IMPLICIT
    ec ? seq(oid(OID.ecdsaSha256)) : seq(oid(OID.rsa), NULL),
    octets(signature),
  );
  const signedData = seq(ONE, setOf(digestAlg), seq(oid(OID.data)), tlv(0xa0, ...seal.certs), setOf(signerInfo));
  return seq(oid(OID.signedData), tlv(0xa0, signedData));
}
