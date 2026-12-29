// BS (third audit): one document's bytes by its fingerprint, asked by every demo seat (run after c106.mjs, which puts
// Gorizont's contract on SF-26-0412). Who on the file's parties sees the contract on their screen, against who gets it.
//   BASE=… FIXTURE_PASSWORD=… node blob-cross.mjs <sha256>
import fs from "node:fs";
import { signIn } from "./lib.mjs";
const sha = process.argv[2];
const PEOPLE = JSON.parse(fs.readFileSync(new URL("./people.json", import.meta.url), "utf8"));
for (const p of PEOPLE) {
  let s; try { s = await signIn(p.email); } catch { continue; }
  const r = await fetch(`${process.env.BASE}/api/blobs/${sha}`, { headers: { cookie: s.jar.header(process.env.BASE) } });
  const st = (await s.get("/api/state?files=SF-26-0412")).body?.state;
  const onScreen = Object.values(st?.docs ?? {}).some((d) => d.file?.sha256 === sha);
  console.log(`${p.email.padEnd(34)} ${p.kind.padEnd(9)} bytes ${r.status}  on their screen ${onScreen}${r.status === 200 && !onScreen ? "  <-- reachable, not shown" : ""}`);
}
