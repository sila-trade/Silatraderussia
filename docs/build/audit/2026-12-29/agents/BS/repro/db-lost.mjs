// BS (third audit, 29 December 2026), on BS's stand only: the database lost in the middle of commands. Thirty messages
// are sent one after another while every connection the server holds to its database is cut every 150 ms
// (pg_terminate_backend, the way a restarted or failed-over database drops them). Then each message that didn't come
// back 200 is sent again with the same key, as the screen retries. Counted: answers, messages stored, any stored twice.
//   BASE=… FIXTURE_PASSWORD=… PGURL=… PGADMIN=… node db-lost.mjs   (PGADMIN: a superuser's psql command prefix)
import { execFileSync, execSync } from "node:child_process";
import { signIn } from "./lib.mjs";
const q = (sql) => execFileSync("psql", [process.env.PGURL, "-tAc", sql]).toString().trim();
const s = await signIn("e.sokolova@gorizont-trade.ru");
const tag = `BS-dblost-${Date.now()}`;
let cutting = true, cuts = 0;
const cutter = (async () => {
  while (cutting) {
    try { execFileSync(process.env.PGADMIN, ["select pg_terminate_backend(pid) from pg_stat_activity where datname = 'sila_stand_bs' and pid <> pg_backend_pid() and usename = 'sila_bs' and application_name not like 'psql%'"], { stdio: "ignore" }); cuts++; } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
})();
const sent = [];
for (let i = 0; i < 30; i++) {
  const key = `${tag}-${i}`;
  const r = await s.post("/api/commands/sendMessage", { args: ["tpartner", { ru: `${tag} ${i}`, en: "BS" }, "SF-26-0421"], key }).catch((e) => ({ status: `error ${e.message}` }));
  sent.push({ i, key, status: r.status, err: r.body?.error });
}
cutting = false; await cutter;
const tally = (xs) => Object.entries(xs.reduce((m, x) => ((m[`${x.status}${x.err ? ":" + x.err : ""}`] = (m[`${x.status}${x.err ? ":" + x.err : ""}`] ?? 0) + 1), m), {})).map(([k, v]) => `${k}×${v}`).join(" ");
console.log(`30 messages while the database's connections were cut ${cuts} times: ${tally(sent)}`);
console.log("stored after the first round:", q(`select count(*) from messages where data->'text'->>'ru' like '${tag} %'`));
await new Promise((r) => setTimeout(r, 2000));
const again = [];
for (const x of sent.filter((x) => x.status !== 200)) {
  const r = await s.post("/api/commands/sendMessage", { args: ["tpartner", { ru: `${tag} ${x.i}`, en: "BS" }, "SF-26-0421"], key: x.key });
  again.push({ status: r.status, err: r.body?.replay ? "replay" : r.body?.error });
}
console.log(`sent again with the same key: ${tally(again) || "none needed"}`);
console.log("stored now:", q(`select count(*) from messages where data->'text'->>'ru' like '${tag} %'`), "| stored twice:", q(`select count(*) from (select data->'text'->>'ru' t from messages where data->'text'->>'ru' like '${tag} %' group by 1 having count(*) > 1) x`));
console.log("the server still answers:", (await s.get("/api/state")).status);
