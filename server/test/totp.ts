import { createHmac } from "node:crypto";

// An authenticator app, for the tests (RFC 6238: SHA-1, 30 seconds, 6 digits), reading the secret Keycloak holds.

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const decode = (secret: string) => {
  const out: number[] = [];
  let bits = 0, value = 0;
  for (const ch of secret.replace(/=+$/, "").toUpperCase()) { value = (value << 5) | B32.indexOf(ch); bits += 5; if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; } }
  return Buffer.from(out);
};
export const codeAt = (secret: string, step: number) => codeOf(decode(secret), step);
/** The code now (or at a step) for a key as bytes. */
export function codeOf(key: Buffer, step = stepNow()) {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(step));
  const h = createHmac("sha1", key).update(msg).digest();
  const o = h[h.length - 1] & 15;
  return String((((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1_000_000).padStart(6, "0");
}
export const stepNow = (now = Date.now()) => Math.floor(now / 30_000);
