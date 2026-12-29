// BS (third audit): from a file's number alone to its documents' bytes, as a colleague who doesn't handle it (c106).
//   the file's number (sequential, SF-26-0412) -> its ledger history -> each document's fingerprint -> the bytes.
// Run after c106.mjs. BASE=http://localhost:8205 FIXTURE_PASSWORD=… node c106-chain.mjs <email> <file>
import { signIn } from "./lib.mjs";
const [email, file] = [process.argv[2] ?? "d.volkov@gorizont-trade.ru", process.argv[3] ?? "SF-26-0412"];
const s = await signIn(email);
const own = (await s.get("/api/state")).body.state.shipments.map((x) => x.id);
console.log(`${email}: ${file} in their list: ${own.includes(file)}`);
const h = await s.get(`/api/ledger/history/file:${file}`);
const text = JSON.stringify(h.body);
const shas = [...new Set(text.match(/\b[0-9a-f]{64}\b/g) ?? [])];
console.log(`ledger history: ${h.status}, ${h.body?.events?.length ?? 0} events; kinds: ${[...new Set((h.body?.events ?? []).map((e) => e.kind ?? e.type ?? e.event?.kind))].join(" ")}`);
console.log("fields of one event:", Object.keys(h.body?.events?.[0] ?? {}).join(","), "| payload keys:", Object.keys(h.body?.events?.at(-1)?.payload ?? h.body?.events?.at(-1)?.data ?? {}).join(","));
let got = 0;
for (const sha of shas) {
  const r = await fetch(`${process.env.BASE}/api/blobs/${sha}`, { headers: { cookie: s.jar.header(process.env.BASE) } });
  if (r.status === 200) { got++; console.log(`  fingerprint ${sha.slice(0, 12)}… -> ${r.status} ${r.headers.get("content-type")} ${r.headers.get("content-length")} B`); }
}
console.log(`${shas.length} 64-hex values in the history; ${got} open as a document`);
