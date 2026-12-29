// BS (third audit, 29 December 2026), on BS's stand only. Two at once and twice, as users do:
//   1. the same administrator in two browsers adds the same colleague at the same instant, 10 times side by side (the
//      second audit's SR-05: four people with one address);
//   2. a command sent twice with the same key (a phone on a slow line resending): one change;
//   3. the importer and its broker change one file at the same instant (dates and a message), 10 pairs: both land;
//   4. two people send the same document row at once (the importer's contract, signed): one document or two?
// PGURL is the stand's database (never printed). BASE=… FIXTURE_PASSWORD=… PGURL=… node race.mjs
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { signIn, signedCommand } from "./lib.mjs";
const q = (sql) => execFileSync("psql", [process.env.PGURL, "-tAc", sql]).toString().trim();
const BASE = process.env.BASE;

const a = await signIn("e.sokolova@gorizont-trade.ru"), b = await signIn("e.sokolova@gorizont-trade.ru");
const email = `bs.race.${Date.now()}@example.com`;
const rs = await Promise.all(Array.from({ length: 10 }, (_, i) => (i % 2 ? a : b).post("/api/commands/addMember", { args: [{ name: "BS Race", email }], key: `bs-race-${i}-${Date.now()}` })));
console.log("1. ten adds of one colleague at once:", rs.map((r) => (r.status === 200 ? (r.body.changed ? "added" : "unchanged") : `${r.status}:${r.body?.refused ?? r.body?.error}`)).join(" "));
console.log("   people with that address:", q(`select count(*) from people where lower(data->>'email') = '${email}' and not "left"`));

const key = `bs-twice-${Date.now()}`;
const twice = await Promise.all([0, 1].map(() => a.post("/api/commands/sendMessage", { args: ["tpartner", { ru: `BS дважды ${key}`, en: "BS" }, "SF-26-0421"], key })));
const again = await a.post("/api/commands/sendMessage", { args: ["tpartner", { ru: `BS дважды ${key}`, en: "BS" }, "SF-26-0421"], key });
console.log("2. one message sent twice at once and once more, one key:", twice.map((r) => `${r.status}${r.body?.replay ? " replay" : ""}`).join(" "), "|", again.status, again.body?.replay ? "replay" : "");
console.log("   messages stored:", q(`select count(*) from messages where data->'text'->>'ru' = 'BS дважды ${key}'`));

const br = await signIn("a.orlov@tampartner.ru");
const pairs = await Promise.all(Array.from({ length: 10 }, (_, i) => Promise.all([
  a.post("/api/commands/updateDates", { args: ["SF-26-0421", null, `2027-01-${String(10 + i).padStart(2, "0")}`], key: `bs-d-${i}-${Date.now()}` }),
  br.post("/api/commands/sendMessage", { args: ["gorizont", { ru: `BS пара ${i}`, en: "BS" }, "SF-26-0421"], key: `bs-m-${i}-${Date.now()}` }),
])));
console.log("3. importer's dates and broker's message on one file, 10 pairs at once:", pairs.map(([x, y]) => `${x.status}/${y.status}`).join(" "));
console.log("   broker's messages stored:", q("select count(*) from messages where data->'text'->>'ru' like 'BS пара %'"), "| the file's ETA now:", q("select data->>'eta' from shipments where id = 'SF-26-0421'"));

const pdf = fs.readFileSync(new URL("./tiny.pdf", import.meta.url));
const upl = async (s, extra) => { const r = await fetch(BASE + "/api/blobs", { method: "POST", headers: { cookie: s.jar.header(BASE), "x-sila-csrf": s.csrf, "content-type": "application/pdf" }, body: Buffer.concat([pdf, Buffer.from(`%${extra}\n`)]) }); return r.json(); };
const [f1, f2] = [await upl(a, "a"), await upl(b, "b")];
const doc = (f, n) => ["SF-26-0421", "CONTRACT", { sha256: f.sha256, name: `contract-${n}.pdf`, size: f.size, mime: "application/pdf" }, "member", null, { number: `BS-RACE-${n}`, date: "2026-12-21" }];
const before = q("select count(*) from docs where shipment = 'SF-26-0421' and type = 'CONTRACT'");
const both = await Promise.all([signedCommand(a, "e.sokolova@gorizont-trade.ru", "submitDocument", doc(f1, 1)), signedCommand(b, "e.sokolova@gorizont-trade.ru", "submitDocument", doc(f2, 2))]);
console.log("4. the contract row sent from two browsers at once:", both.map((r) => `${r.status} ${r.body?.refused ?? r.body?.error ?? (r.body?.changed ? "changed" : "")}`).join(" | "));
console.log("   contracts on the file before/after:", before, "/", q("select count(*) from docs where shipment = 'SF-26-0421' and type = 'CONTRACT'"), "| the row points at:", q("select x->>'doc' from shipments, jsonb_array_elements(data->'checklist') x where id = 'SF-26-0421' and x->>'key' = 'CONTRACT'"));
