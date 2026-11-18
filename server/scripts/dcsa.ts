import fs from "node:fs";
import { parseArgs } from "node:util";
import { exportPKCS8, generateKeyPair } from "jose";
import { randomToken, seal } from "../src/auth/crypto";
import { loadConfig } from "../src/config";
import { connect } from "../src/db/client";
import { publicKeyFrom, sha256, signerFrom, type Alg } from "../src/dcsa/jws";

// Onboarding other eBL platforms (DCSA PINT) by hand. Keys are exchanged at onboarding: Sila registers each platform's
// public key (a certificate, a PEM public key or a JWK) and gives it a key to call Sila with; the platform gives Sila
// the credential Sila calls it with. Credentials go through files, never the command line or the terminal.
//
//   dcsa new-key <file> [--alg RS256]        a signing key for Sila (PKCS #8 PEM, owner-only) and its public JWK beside it
//   dcsa jwk                                 Sila's public key from DCSA_SIGNING_KEY, to send to a partner
//   dcsa partners                            the registered platforms, their keys and credentials (never the secrets)
//   dcsa add-platform <CODE> --name <name> --url <api base> --key <file> --inbound-out <file>
//   dcsa add-carrier <CODE> --org <company id> --name <name> --url <api base> --key <file> --inbound-out <file>
//                                            a carrier issuing into Sila (DCSA issuance) and answering surrenders
//   dcsa add-key <CODE> --key <file>         another signing key for a platform or carrier (a key rotation)
//   dcsa remove-key <CODE> <kid>
//   dcsa outbound <CODE> --token-file <file> the credential Sila calls the platform with (sealed with APP_SECRET)
//   dcsa new-inbound <CODE> --inbound-out <file>  a new key for the platform to call Sila with (the old one stops working)
//   dcsa retry <doc>                         send a stuck transfer again

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { name: { type: "string" }, url: { type: "string" }, key: { type: "string" }, "inbound-out": { type: "string" }, "token-file": { type: "string" }, alg: { type: "string" }, org: { type: "string" } },
});
const [cmd, a1, a2] = positionals;
const writeSecret = (file: string, text: string) => { fs.writeFileSync(file, text, { mode: 0o600 }); fs.chmodSync(file, 0o600); };
const material = async (file: string) => {
  const text = fs.readFileSync(file, "utf8").trim();
  const k = await publicKeyFrom(text.startsWith("{") ? JSON.parse(text) : text, (values.alg as Alg) ?? "RS256");
  return { kid: k.kid, jwk: { ...k.jwk, alg: (values.alg as Alg) ?? "RS256" } };
};
const usage = () => { console.log(fs.readFileSync(new URL(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//   ")).map((l) => l.slice(5)).join("\n")); process.exitCode = 2; };

if (cmd === "new-key" && a1) {
  const alg = ((values.alg as Alg) ?? "RS256");
  const { privateKey } = await generateKeyPair(alg, { extractable: true, ...(alg === "ES256" ? {} : { modulusLength: 3072 }) });
  const pem = await exportPKCS8(privateKey);
  writeSecret(a1, pem);
  const s = await signerFrom(pem, alg);
  fs.writeFileSync(`${a1}.pub.json`, JSON.stringify(s.publicJwk, null, 2));
  console.log(`written to ${a1} (owner-only), its public key to ${a1}.pub.json. kid ${s.kid}`);
} else if (cmd === "new-key" || cmd === "jwk") {
  if (cmd === "new-key") usage();
  else {
    const config = loadConfig();
    if (!config.DCSA_SIGNING_KEY) { console.log("DCSA_SIGNING_KEY isn't set"); process.exitCode = 1; }
    else {
      const raw = config.DCSA_SIGNING_KEY.includes("BEGIN") ? config.DCSA_SIGNING_KEY : Buffer.from(config.DCSA_SIGNING_KEY, "base64").toString("utf8");
      const s = await signerFrom(raw.replace(/\\n/g, "\n"), config.DCSA_SIGNING_ALG as Alg);
      console.log(JSON.stringify({ platform: config.DCSA_PLATFORM ?? null, keys: [s.publicJwk] }, null, 2));
    }
  }
} else {
  const config = loadConfig();
  const { pool, close } = await connect(config.DATABASE_URL, config.DB_DRIVER, 2);
  const code = (a1 ?? "").toUpperCase();
  try {
    if (cmd === "partners") {
      const rows = (await pool.query("select id, kind, name, platform, org, base_url, keys, inbound_key_hash is not null as inbound, outbound_sealed is not null as outbound from dcsa_partners order by name")).rows;
      for (const r of rows) console.log(`${r.platform ?? r.id}  ${r.kind}${r.org ? ` (${r.org})` : ""}  ${r.name}  ${r.base_url ?? "(no address)"}  keys: ${(r.keys as { kid: string }[]).map((k) => k.kid).join(", ") || "none"}  calls Sila: ${r.inbound ? "yes" : "no"}  Sila calls it: ${r.outbound ? "yes" : "no"}`);
      if (!rows.length) console.log("no platforms registered");
    } else if (cmd === "add-platform" && /^[A-Z0-9]{1,4}$/.test(code) && values.name && values.url && values.key && values["inbound-out"]) {
      const url = new URL(values.url);
      if (url.protocol !== "https:" && config.NODE_ENV === "production") throw new Error("a platform's address is https");
      const k = await material(values.key);
      const token = randomToken(32);
      await pool.query("insert into dcsa_partners (id, kind, name, platform, base_url, keys, inbound_key_hash) values ($1, 'platform', $2, $3, $4, $5, $6)",
        [code.toLowerCase(), values.name, code, url.toString(), JSON.stringify([k]), sha256(token)]);
      writeSecret(values["inbound-out"], token);
      console.log(`${code} registered with key ${k.kid}. Its key to call Sila is in ${values["inbound-out"]} (owner-only): give it to ${values.name} over a secure channel, then delete the file.`);
    } else if (cmd === "add-carrier" && /^[A-Z0-9]{1,4}$/.test(code) && values.org && values.name && values.url && values.key && values["inbound-out"]) {
      const url = new URL(values.url);
      if (url.protocol !== "https:" && config.NODE_ENV === "production") throw new Error("a carrier's address is https");
      const org = (await pool.query("select 1 from orgs where id = $1 and kind = 'carrier'", [values.org])).rowCount;
      if (!org) throw new Error(`${values.org} isn't a carrier on Sila: add it as a shipping line first`);
      const k = await material(values.key);
      const token = randomToken(32);
      await pool.query("insert into dcsa_partners (id, kind, name, platform, org, base_url, keys, inbound_key_hash) values ($1, 'carrier', $2, null, $3, $4, $5, $6)",
        [`c-${code.toLowerCase()}`, values.name, values.org, url.toString(), JSON.stringify([k]), sha256(token)]);
      writeSecret(values["inbound-out"], token);
      console.log(`carrier ${code} registered for ${values.org} with key ${k.kid}. Its key to call Sila is in ${values["inbound-out"]} (owner-only): give it to ${values.name} over a secure channel, then delete the file.`);
    } else if (cmd === "add-key" && code && values.key) {
      const k = await material(values.key);
      const r = await pool.query("update dcsa_partners set keys = keys || $2::jsonb where (platform = $1 or id = 'c-' || lower($1)) and not exists (select 1 from jsonb_array_elements(keys) x where x->>'kid' = $3)", [code, JSON.stringify([k]), k.kid]);
      console.log(r.rowCount ? `key ${k.kid} added to ${code}` : `no change: ${code} isn't registered, or already has ${k.kid}`);
    } else if (cmd === "remove-key" && code && a2) {
      const r = await pool.query("update dcsa_partners set keys = coalesce((select jsonb_agg(x) from jsonb_array_elements(keys) x where x->>'kid' <> $2), '[]'::jsonb) where platform = $1 or id = 'c-' || lower($1)", [code, a2]);
      console.log(r.rowCount ? `key ${a2} removed from ${code}` : `${code} isn't registered`);
    } else if (cmd === "outbound" && code && values["token-file"]) {
      const token = fs.readFileSync(values["token-file"], "utf8").trim();
      if (!token) throw new Error("the credential file is empty");
      const r = await pool.query("update dcsa_partners set outbound_sealed = $2 where platform = $1 or id = 'c-' || lower($1)", [code, seal(config.APP_SECRET, "dcsa-outbound", token)]);
      console.log(r.rowCount ? `Sila now calls ${code} with the credential from ${values["token-file"]}` : `${code} isn't registered`);
    } else if (cmd === "new-inbound" && code && values["inbound-out"]) {
      const token = randomToken(32);
      const r = await pool.query("update dcsa_partners set inbound_key_hash = $2 where platform = $1 or id = 'c-' || lower($1)", [code, sha256(token)]);
      if (r.rowCount) { writeSecret(values["inbound-out"], token); console.log(`${code}'s new key to call Sila is in ${values["inbound-out"]} (owner-only); the old one no longer works`); }
      else console.log(`${code} isn't registered`);
    } else if (cmd === "retry" && a1) {
      const r = await pool.query("update outbox set status = 'pending', next_at = now(), attempts = 0 where kind in ('pint', 'dcsa') and ref = $1 and status = 'failed'", [a1]);
      console.log(r.rowCount ? `the transfer of ${a1} goes again` : `no stuck transfer for ${a1}`);
    } else usage();
  } finally { await close(); }
}
