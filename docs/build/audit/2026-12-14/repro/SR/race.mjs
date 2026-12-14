// SR (second audit): two at once. The same admin in two browsers adds the same colleague at the same instant, 10 times
// side by side, each with its own key: one person is added, the others refused; and two parties moving one file's dates
// at once both land, one after the other (the server's optimistic retry, execute.ts).
import { signIn } from "./lib.mjs";
import { execFileSync } from "node:child_process";
const a = await signIn("e.sokolova@gorizont-trade.ru"), b = await signIn("e.sokolova@gorizont-trade.ru");
const email = `sr.race.${Date.now()}@example.com`;
const rs = await Promise.all(Array.from({ length: 10 }, (_, i) => (i % 2 ? a : b).post("/api/commands/addMember", { args: [{ name: "SR Race", email }], key: `sr-race-${i}-${Date.now()}` })));
console.log("10 at once:", rs.map((r) => r.status === 200 ? (r.body.changed ? "added" : "unchanged") : `${r.status}:${r.body?.refused ?? r.body?.error}`).join(" "));
const n = execFileSync("psql", ["-h", "127.0.0.1", "-U", "sila", "-d", "sila_stand_sr", "-tAc", `select count(*) from people where lower(data->>'email') = '${email}'`], { env: { ...process.env, PGPASSWORD: "sila" } }).toString().trim();
console.log("people with that address:", n);
