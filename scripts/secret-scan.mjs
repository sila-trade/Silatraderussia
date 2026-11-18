// Every file the repository tracks, read for secrets that must never be committed: private keys, cloud and platform
// tokens, keys in environment assignments, credentials in URLs. Run in every build (CI); exits 1 naming the file and line
// of each finding, never the value. A value that is test-only and harmless says so on its line (`secret-scan: test`).
// node scripts/secret-scan.mjs
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const RULES = [
  ["private key", /-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/],
  ["AWS access key", /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ["GitHub token", /\b(?:ghp|gho|ghu|ghs|ghr|github_pat)_[A-Za-z0-9_]{30,}\b/],
  ["Google API key", /\bAIza[0-9A-Za-z_-]{35}\b/],
  ["Google OAuth client secret", /\bGOCSPX-[0-9A-Za-z_-]{20,}\b/],
  ["Slack token", /\bxox[abpors]-[0-9A-Za-z-]{10,}\b/],
  ["Stripe key", /\b(?:sk|rk)_live_[0-9A-Za-z]{20,}\b/],
  ["Anthropic key", /\bsk-ant-[0-9A-Za-z_-]{20,}\b/],
  ["Render API key", /\brnd_[0-9A-Za-z]{20,}\b/],
  ["Brevo key", /\bxkeysib-[0-9a-f]{40,}\b/],
  ["an Ethereum key in an assignment", /\b(?:[A-Z_]*KEY|SEED|SECRET|PRIVATE)[A-Z_]*\s*[:=]\s*["']?0x[0-9a-fA-F]{64}\b/],
  ["a credential in a URL", /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp|https?):\/\/[^\s:/@"'`]+:[^\s@/"'`]{6,}@[^\s"'`]+/],
  // Sila's own secrets, as an environment file or a workflow sets them
  ["a secret in an assignment", /^\s*(?:export\s+|-\s+)?[A-Z][A-Z0-9_]*(?:SECRET|PASSWORD|PASSPHRASE|TOKEN|API_KEY|SIGNING_KEY|SEAL_KEY|KEY_SEED)\s*[=:]\s*["']?[A-Za-z0-9+/_.~=-]{16,}["']?\s*$/],
  ["a private key in base64", /LS0tLS1CRUdJTi[A-Za-z0-9+/]{20,}/],
  ["an Ethereum key in an assignment (any case)", /(?:private|anchor|signing)_?key["']?\s*[:=]\s*["']?0x[0-9a-fA-F]{64}\b/i],
];
/** files that are secrets by their name, whatever they hold */
const SECRET_FILE = /(^|\/)(?:[^/]*\.(?:pem|key|p12|pfx)|[^/]*\.env|\.(?:render|neon|hosted|gmail|proton|chain_seed|anchor|demo_pw|scenario_pw|admin_pw)[^/]*)$/;
/** credentials in URLs that are local test databases, or placeholders in capitals (USER:PASSWORD), not secrets */
const LOCAL = /:\/\/[^@]+@(?:127\.0\.0\.1|localhost|postgres|db)(?::\d+)?\/|:\/\/[A-Z_]+:[A-Z_]+@|:\/\/<[^>]+>:<[^>]+>@/;

const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean)
  .filter((f) => !/\.(png|jpe?g|webp|gif|ico|mp4|webm|woff2?|ttf|otf|pdf|zip|gz|blend|glb|exr|hdr|svgz)$/i.test(f) && !f.endsWith("package-lock.json"));
const found = [];
for (const f of files) if (SECRET_FILE.test(f) && !f.endsWith(".env.example")) found.push(`${f}: a secret file by name`);
for (const f of files) {
  let text;
  try { if (fs.statSync(f).size > 5_000_000) continue; text = fs.readFileSync(f, "utf8"); } catch { continue; }
  if (text.includes("\0")) continue;
  text.split("\n").forEach((line, i) => {
    if (line.includes("secret-scan: test")) return;
    for (const [what, re] of RULES) {
      if (!re.test(line)) continue;
      if (what === "a credential in a URL" && LOCAL.test(line)) continue;
      found.push(`${f}:${i + 1}: ${what}`);
    }
  });
}
if (found.length) { console.error(`secret scan: ${found.length} finding(s)\n${found.join("\n")}`); process.exit(1); }
console.log(`secret scan: ${files.length} files, nothing found`);
