// BS (third audit): in a sandbox (SANDBOX=on, as sila-ru runs with real brokers' files), the importer signed in at its
// own company opens the supplier's request link its file screen offers ("what they see") and acts through it as the
// supplier: a message and a document sent, the document signed with the supplier's typed name. Outside a sandbox the
// same link is a preview only (403 preview_only).
//   BASE=… FIXTURE_PASSWORD=… node sandbox-link.mjs
import fs from "node:fs";
import { signIn } from "./lib.mjs";
const BASE = process.env.BASE;
const imp = await signIn("e.sokolova@gorizont-trade.ru");
const st = (await imp.get("/api/state?files=SF-26-0412")).body.state;
const req = st.requests.find((r) => r.to === "ningbo" && r.token);
console.log("the importer's state carries the supplier's link:", !!req, req ? `(${req.id}, token ${req.token.length} chars)` : "");
if (!req) process.exit(1);
const h = { cookie: imp.jar.header(BASE), "x-sila-csrf": imp.csrf, "x-sila-link": req.token, "content-type": "application/json" };
const as = async (path, body) => { const r = await fetch(BASE + path, { method: body ? "POST" : "GET", headers: h, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, body: await r.json().catch(() => null) }; };
const view = await as("/api/state");
console.log("state through the link, signed in as the importer:", view.status, "viewer", JSON.stringify(view.body?.viewer));
const up = await fetch(BASE + "/api/blobs", { method: "POST", headers: { ...h, "content-type": "application/pdf" }, body: fs.readFileSync(new URL("./tiny.pdf", import.meta.url)) });
const blob = await up.json();
console.log("upload as the supplier's link:", up.status);
const args = ["SF-26-0412", "PL", { sha256: blob.sha256, name: "packing-list.pdf", size: blob.size, mime: "application/pdf" }, "link", null, { number: "PL-BS-1", date: "2026-12-20" }];
const b = await as("/api/sign/begin", { title: "Packing list", fields: [], act: { name: "submitDocument", args } });
console.log("signing begins:", b.status, "methods", JSON.stringify(b.body?.methods));
const f = await as("/api/sign/finish", { id: b.body?.id, proof: { method: "name", name: "Chen Wei" } });
console.log("signed with the supplier's name typed by the importer:", f.status, JSON.stringify(f.body).slice(0, 120));
const c = await as("/api/commands/submitDocument", { args, key: `bs-sbx-${Date.now()}`, signature: f.body?.id ?? f.body?.signature });
console.log("the supplier's packing list sent by the importer:", c.status, JSON.stringify(c.body).slice(0, 160));
const after = (await (await signIn("chen.wei@everbright-light.cn")).get("/api/state?files=SF-26-0412")).body.state;
const pl = Object.values(after.docs).find((d) => d.number === "PL-BS-1");
console.log("what the supplier then sees on its own file:", pl ? `${pl.type} ${pl.number}, submitted by ${pl.submittedBy}, person ${pl.person}` : "nothing");
const audit = (after.audit ?? []).filter((a) => /PL-BS-1|упаков|packing/i.test(JSON.stringify(a))).map((a) => a.who?.ru ?? JSON.stringify(a.who));
console.log("the record of who did it:", audit.join(" | ") || "(no audit line in the supplier's state)");
// an act that takes no signature: a message from the supplier to the importer, typed by the importer
const m = await as("/api/commands/sendMessage", { args: ["gorizont", { ru: "Инвойс будет завтра (написал импортер от имени поставщика)", en: "BS" }, "SF-26-0412"], key: `bs-sbx-m-${Date.now()}` });
console.log("a message as the supplier, typed by the importer:", m.status, JSON.stringify(m.body).slice(0, 100));
const inbox = (await imp.get("/api/state?files=SF-26-0412")).body.state.messages.filter((x) => /написал импортер/.test(JSON.stringify(x)));
console.log("the importer's messages now show it from:", inbox.map((x) => `${x.from} / ${JSON.stringify(x.by ?? x.who ?? x.author ?? "").slice(0, 120)}`).join(" | "));
