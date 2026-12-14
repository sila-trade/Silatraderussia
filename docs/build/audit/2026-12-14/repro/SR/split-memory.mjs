// SR (second audit): upload the 30-page PDF split-pdf.mjs makes (one ~22 MB image drawn on every page) as a seat, then
// split it into 30 one-page parts (POST /api/blobs/split), and say what the server's memory (RSS of PID) and its answer
// were. Then the same split sent 3 times side by side.
//   BASE=http://localhost:8108 PID=<server pid> node split-memory.mjs <big.pdf>
import fs from "node:fs";
import { signIn } from "./lib.mjs";
const rss = () => { try { return Math.round(Number(/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${process.env.PID}/status`, "utf8"))[1]) / 1024); } catch { return "gone"; } };
let peak = 0; const watch = setInterval(() => { const m = rss(); if (typeof m === "number" && m > peak) peak = m; }, 50);
const s = await signIn(process.env.SEAT_EMAIL || "e.sokolova@gorizont-trade.ru");
const bytes = fs.readFileSync(process.argv[2]);
console.log("upload", bytes.length, "bytes; server RSS before", rss(), "MB");
const up = await fetch(`${process.env.BASE || "http://localhost:8108"}/api/blobs`, { method: "POST", headers: { cookie: s.jar.header(process.env.BASE || "http://localhost:8108"), "x-sila-csrf": s.csrf, "content-type": "application/pdf" }, body: bytes });
const u = await up.json(); console.log("upload answer", up.status, JSON.stringify(u).slice(0, 100));
const parts = Array.from({ length: 30 }, (_, i) => ({ from: i + 1, to: i + 1 }));
peak = 0; let t = Date.now();
const one = await s.post("/api/blobs/split", { sha256: u.sha256, parts });
console.log("split 30 parts:", one.status, one.body?.parts ? `${one.body.parts.length} parts, ${one.body.parts.reduce((n, p) => n + p.size, 0)} bytes kept` : JSON.stringify(one.body).slice(0, 120), `${Date.now() - t} ms, peak RSS ${peak} MB`);
peak = 0; t = Date.now();
const three = await Promise.all([0, 1, 2].map(() => s.post("/api/blobs/split", { sha256: u.sha256, parts }).catch((e) => ({ status: String(e.message) }))));
console.log("3 at once:", three.map((x) => x.status).join(" "), `${Date.now() - t} ms, peak RSS ${peak} MB, now ${rss()}`);
clearInterval(watch);
