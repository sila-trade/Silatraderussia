// BS (third audit): sanctions screening as sila-ru runs it (SCREENING=on). Whose names are screened, who sees a
// possible match on a person, and what it says. The names are the demo's; the lists are the bodies' own, fetched today.
import { signIn } from "./lib.mjs";
for (const email of ["a.grigorieva@sila.ru", "e.sokolova@gorizont-trade.ru", "a.orlov@tampartner.ru", "a.kuznetsov@yugstroy-m.ru", "chen.wei@everbright-light.cn"]) {
  const s = await signIn(email);
  const st = (await s.get("/api/state")).body.state;
  const hits = Object.values(st.screening ?? {}).filter((x) => /person:/.test(JSON.stringify(x)));
  console.log(`${email}: ${Object.values(st.screening ?? {}).length} screening records in state; on persons: ${hits.length}`);
  for (const h of hits.slice(0, 2)) console.log("   ", JSON.stringify(h).replace(/"details":"[^"]*"/g, '"details":"…"').slice(0, 400));
}
const adm = await signIn("a.grigorieva@sila.ru");
const r = await adm.get("/api/screening");
console.log("GET /api/screening (Sila):", r.status, JSON.stringify(r.body).replace(/"details":"[^"]*"/g, '"details":"…"').slice(0, 900));
