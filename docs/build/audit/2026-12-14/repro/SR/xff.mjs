// SR (second audit): with TRUST_PROXY unset (false), a forged X-Forwarded-For doesn't give a new address for the
// per-address limits: 110 reads with links that don't exist, each from a "different" forwarded address.
const BASE = process.env.BASE || "http://localhost:8108";
if (!/^http:\/\/(localhost|127\.0\.0\.1):81\d\d$/.test(BASE)) throw new Error("SR's stand only");
const seen = {};
for (let i = 0; i < 110; i++) {
  const r = await fetch(`${BASE}/api/state`, { headers: { "x-sila-link": `nolink${i}xxxxxxxxxxxxxxxxxxxx`, "x-forwarded-for": `203.0.113.${i % 250}` } });
  seen[r.status] = (seen[r.status] ?? 0) + 1;
}
console.log(JSON.stringify(seen));
