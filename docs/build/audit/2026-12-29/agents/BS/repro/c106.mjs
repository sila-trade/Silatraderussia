// BS (third audit, 29 December 2026), on BS's stand only. The owner's c106: "a file has the person who answers for it; a
// colleague sees their own files, the administrator all". Does the server hold it for a colleague who knows the file's
// number (they are sequential, SF-26-0412, and in every e-mail and notice) or a document's fingerprint?
//   1. the importer's administrator (e.sokolova, Gorizont) names herself for SF-26-0412;
//   2. she uploads the contract (a PDF) on its row, signed as Sila asks;
//   3. the colleague (d.volkov, Gorizont, not an administrator) is checked: the file in his list, the file by id, the
//      document's bytes by fingerprint, the bank set's PDF, and a command on the file (a message to the broker on it).
// The same for the broker: a.orlov names m.kozlova on SF-26-0412, and n.popov is checked.
//   BASE=http://localhost:8205 FIXTURE_PASSWORD=… node c106.mjs
import fs from "node:fs";
import { signIn, signedCommand } from "./lib.mjs";
const BASE = process.env.BASE;
const F = "SF-26-0412";
const key = () => `bs-c106-${Math.random().toString(36).slice(2, 12)}`;
const cmd = (s, name, args) => s.post(`/api/commands/${name}`, { args, key: key() });

const admin = await signIn("e.sokolova@gorizont-trade.ru");
console.log("1. admin names herself for", F, (await cmd(admin, "assignFile", [F, "p-sokolova"])).status);

const sup = admin;
const pdf = fs.readFileSync(new URL("./tiny.pdf", import.meta.url));
const up = await fetch(BASE + "/api/blobs", { method: "POST", headers: { cookie: sup.jar.header(BASE), "x-sila-csrf": sup.csrf, "content-type": "application/pdf" }, body: pdf });
const blob = await up.json();
console.log("2. the administrator uploads the contract", up.status, blob.sha256?.slice(0, 12));
const st = (await sup.get(`/api/state?files=${F}`)).body.state;
const row = st.shipments[0].checklist.find((i) => i.key === "CONTRACT") ?? st.shipments[0].checklist.find((i) => i.owner === "ningbo");
const sent = await signedCommand(sup, "e.sokolova@gorizont-trade.ru", "submitDocument", [F, row.key, { sha256: blob.sha256, name: "invoice-bs.pdf", size: blob.size, mime: "application/pdf" }, "member", null, { number: "BS-2026-001", date: "2026-12-20" }]);
console.log("   sent on row", row.key, sent.status, JSON.stringify(sent.body).slice(0, 120));

const check = async (label, s, to) => {
  const own = (await s.get("/api/state")).body.state.shipments.map((x) => x.id);
  const byId = (await s.get(`/api/state?files=${F}`)).body.state.shipments.map((x) => x.id);
  const only = (await s.get(`/api/state?only=${F}`)).body.state?.shipments?.map((x) => x.id) ?? [];
  const bytes = await fetch(`${BASE}/api/blobs/${blob.sha256}`, { headers: { cookie: s.jar.header(BASE) } });
  const chain = await s.get(`/api/ledger/history/file:${F}`);
  const msg = await cmd(s, "sendMessage", [to, { ru: "BS c106: сообщение по чужому досье", en: "BS c106" }, F]);
  console.log(`3. ${label}: in own list ${own.includes(F)}; by id ${byId.includes(F)}; only= ${only.includes(F)}; document bytes ${bytes.status} (${bytes.headers.get("content-length")} B); ledger history ${chain.status} (${Array.isArray(chain.body?.events) ? chain.body.events.length + " events" : JSON.stringify(chain.body).slice(0, 40)}); a message on the file ${msg.status} ${JSON.stringify(msg.body).slice(0, 80)}`);
};
await check("importer's colleague d.volkov", await signIn("d.volkov@gorizont-trade.ru"), "tpartner");

const bAdmin = await signIn("a.orlov@tampartner.ru");
console.log("1b. broker admin names m.kozlova for", F, (await cmd(bAdmin, "assignFile", [F, "p-kozlova"])).status);
await check("broker's colleague n.popov", await signIn("n.popov@tampartner.ru"), "gorizont");
