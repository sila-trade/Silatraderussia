// BS (third audit): the shared account's Sila seat (world "user", as on sila-ru) reading a file of a company of no
// account, as one that registered on its own: the file is not in its list, but its history by number, and the documents
// by the fingerprints the history gives. Modelled on BS's stand; p-grigorieva's world set back at the end.
//   BASE=… FIXTURE_PASSWORD=… PGURL=… node shared-admin-read.mjs
import { execFileSync } from "node:child_process";
import { signIn } from "./lib.mjs";
const q = (sql) => { try { return execFileSync("psql", [process.env.PGURL, "-tAc", sql], { stdio: ["ignore", "pipe", "pipe"] }).toString().trim(); } catch (e) { throw new Error(`psql: ${String(e.stderr).trim()}`); } };
q(`update people set data = jsonb_set(data, '{world}', '"user"') where id = 'p-grigorieva'`);
try {
  const s = await signIn("a.grigorieva@sila.ru");
  for (const f of ["SF-26-0412", "SF-26-0377"]) {
    const list = (await s.get("/api/state")).body.state.shipments.some((x) => x.id === f);
    const h = await s.get(`/api/ledger/history/file:${f}`);
    const fps = [...new Set(JSON.stringify(h.body).match(/[0-9a-f]{64}/g) ?? [])];
    let got = 0, bytes = 0;
    for (const fp of fps) { const r = await fetch(`${process.env.BASE}/api/blobs/${fp}`, { headers: { cookie: s.jar.header(process.env.BASE) } }); if (r.ok) { got++; bytes += (await r.arrayBuffer()).byteLength; } }
    console.log(`${f}: in its list ${list}; history ${h.status}; fingerprints in it ${fps.length}; documents downloaded ${got} (${bytes} bytes)`);
  }
} finally { q(`update people set data = data - 'world' where id = 'p-grigorieva'`); }
