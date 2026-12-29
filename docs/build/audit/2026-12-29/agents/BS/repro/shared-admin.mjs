// BS (third audit): what the shared account `user` can do on sila-ru, where it sits as Sila's main administrator
// (core demo-accounts.ts accountsWorld: the first account takes DESK_SEATS, admin p-grigorieva, with world "user"),
// modelled on BS's stand: p-grigorieva's world set to "user" (as accountsWorld leaves it), every demo company left with no
// world, as a company that registered on its own has. Then, as her: the files she sees, the companies and people she
// sees, and a new administrator added at Горизонт Трейд, a company of no account, from Sila's side. Also as the rules
// editor (i.tarasov), who is not an administrator. Undone at the end (world back, the added people removed by Gorizont).
//   BASE=… FIXTURE_PASSWORD=… PGURL=… node shared-admin.mjs
import { execFileSync } from "node:child_process";
import { signIn } from "./lib.mjs";
// (psql errors are shown without the command line, which carries the stand database's address)
const q = (sql) => { try { return execFileSync("psql", [process.env.PGURL, "-tAc", sql], { stdio: ["ignore", "pipe", "pipe"] }).toString().trim(); } catch (e) { throw new Error(`psql: ${String(e.stderr).trim()}`); } };
q(`update people set data = jsonb_set(data, '{world}', '"user"') where id = 'p-grigorieva'`);
try {
  const adm = await signIn("a.grigorieva@sila.ru");
  const st = (await adm.get("/api/state")).body.state;
  const files = st.shipments?.length ?? 0, orgs = Object.values(st.orgs ?? {}), people = Object.values(st.people ?? {});
  console.log(`Sila's admin as the shared account "user": files ${files}; companies ${orgs.length} (Горизонт: ${orgs.some((o) => o.id === "gorizont")}); people ${people.length}, with e-mail ${people.filter((p) => p.email).length}`);
  for (const [who, s] of [["shared admin", adm], ["rules editor", await signIn("i.tarasov@sila.ru")]]) {
    const email = `bs.insider.${who.replace(/\W/g, "")}.${Date.now()}@example.com`;
    const r = await s.post("/api/commands/addPersonAt", { args: ["gorizont", { name: `BS ${who}`, email }], key: `bs-ins-${Date.now()}-${who}` });
    console.log(`${who} adds an administrator at Горизонт Трейд: ${r.status} ${r.body?.refused ?? r.body?.error ?? (r.body?.changed ? "changed" : "")}`);
    console.log("   the new seat:", q(`select id || ' admin=' || (data->>'admin') || ' invited=' || coalesce(data->>'invited','') from people where lower(data->>'email') = '${email}'`));
    console.log("   an invitation queued for it:", q(`select count(*) || ' (' || coalesce(string_agg(distinct status, ','), '') || ')' from outbox where payload::text ilike '%${email}%'`));
  }
} finally {
  q(`update people set data = data - 'world' where id = 'p-grigorieva'`);
}
const g = await signIn("e.sokolova@gorizont-trade.ru");
for (const id of q(`select id from people where org = 'gorizont' and data->>'email' like 'bs.insider.%' and not "left"`).split("\n").filter(Boolean)) {
  const r = await g.post("/api/commands/removeMember", { args: [id], key: `bs-rm-${id}-${Date.now()}` });
  console.log(`undone: Gorizont removes ${id}: ${r.status} ${r.body?.refused ?? r.body?.error ?? ""}`);
}
