import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { uid } from "@core/engine";
import { setEnv } from "@core/env";
import { setTariff, type TariffData } from "@core/tariff";
import { type CountryFile, type Place, placesIn, searchPlaces, setPlaceLookup, setPlaceScan } from "@core/places";
import { installSha256 } from "@ledger/index";
import { HOME } from "@core/home";

// The server's clock, identifiers and hash for the shared rules (docs/adr/0001), and the ТН ВЭД loaded once.

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford base32: no I, L, O, U
function base32(bytes: Buffer) {
  let out = "", bits = 0, value = 0;
  for (const byte of bytes) {
    value = (value << 8) | byte; bits += 8;
    while (bits >= 5) { out += ALPHABET[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

export const sha256 = (s: string | Buffer) => createHash("sha256").update(s).digest("hex");
/** 80 random bits: identifiers that never collide in practice and say nothing about order or volume. */
export const newServerId = (prefix: string) => `${prefix}-${base32(randomBytes(10))}`;
/** 128 random bits, URL-safe: request links, session cookies, one-time tokens. */
export const newSecret = () => randomBytes(16).toString("base64url");

let pendingFileRef: string | undefined;
/** The next file's number, fetched from the sequence before the command runs. */
export function withFileRef<T>(ref: string | undefined, fn: () => T): T {
  pendingFileRef = ref;
  try { return fn(); } finally { pendingFileRef = undefined; }
}

export function installServerEnv() {
  setEnv({
    now: () => Date.now(),
    id: newServerId,
    token: newSecret,
    digest: (s) => sha256(s),
    fileRef: () => { const r = pendingFileRef; pendingFileRef = undefined; return r; },
    // the real product: nothing made up, ever (docs/adr/0007)
    fabricate: false,
  });
  installSha256((data) => createHash("sha256").update(data).digest());
  // the rules must see these settings through their own imports: a second copy of the shared code (a loader treating
  // it as CommonJS beside the server's ES modules) would keep the demo's ids, hash and made-up documents
  if (!/^X-[0-9A-Z]{16}$/.test(uid("X"))) throw new Error("the shared rules don't see the server's settings: the core is loaded twice");
  // places goods leave from: UN/LOCODE's, read from the country's file when a code from it comes in
  const dir = locodeDir();
  const lists = new Map<string, Place[]>();
  const listOf = (c: string) => {
    if (!lists.has(c)) {
      const f = path.join(dir, `${c}.json`);
      lists.set(c, fs.existsSync(f) ? placesIn(c, JSON.parse(fs.readFileSync(f, "utf8")) as CountryFile) : []);
    }
    return lists.get(c)!;
  };
  setPlaceLookup((code) => listOf(code.slice(0, 2)).find((p) => p.code === code) ?? null);
  // (a place a delivery term names without its code: the countries whose files carry that name; the browser holds only the lists it loaded)
  setPlaceScan((q) => fs.readdirSync(dir).filter((f) => /^[A-Z]{2}\.json$/.test(f)).map((f) => f.slice(0, 2)).filter((c) => searchPlaces(listOf(c), q, "sea", 1).length));
}

/** UN/LOCODE's files: LOCODE_DIR, or the web app's copy next to the source or the bundle. */
export function locodeDir(configured = process.env.LOCODE_DIR) {
  if (configured) return configured;
  const here = path.dirname(fileURLToPath(import.meta.url));
  for (const p of [path.resolve(here, "../../../web/public/data/locode"), path.resolve(here, "data/locode"), path.resolve(here, "../data/locode")]) if (fs.existsSync(path.join(p, "index.json"))) return p;
  throw new Error("UN/LOCODE's files not found: set LOCODE_DIR");
}

/** The tariff file: TARIFF_FILE, or the web app's copy next to the source or the bundle. */
export function tariffPath(configured?: string) {
  if (configured) return configured;
  const here = path.dirname(fileURLToPath(import.meta.url));
  const file = HOME.tariff.file;
  for (const p of [path.resolve(here, `../../../web/public/data/${file}`), path.resolve(here, `data/${file}`), path.resolve(here, `../data/${file}`)]) if (fs.existsSync(p)) return p;
  throw new Error(`${file} not found: set TARIFF_FILE`);
}

export function loadTariffFile(file: string): TariffData {
  const d = JSON.parse(fs.readFileSync(file, "utf8")) as TariffData;
  setTariff(d);
  return d;
}
