// SR's stand, second pass of setup-seats.mjs: what the first pass's arguments got wrong (customs' people take no admin
// switch from Sila; a seller arranges its own bill; other modes' carriers are asked for their document). Not in a suite.
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { BASE, signIn, nobody, testHeaders } from "./lib.mjs";
const made = JSON.parse(fs.readFileSync(new URL("./seats-made.json", import.meta.url)));
const cmd = (s, name, args) => s.post(`/api/commands/${name}`, { args, key: `sr-setup-${randomUUID()}` });
const mail = async (to) => {
  for (let i = 0; i < 30; i++) {
    const m = (await (await fetch(`${BASE}/api/test/mail?to=${encodeURIComponent(to)}`, { headers: testHeaders() })).json())?.payload;
    const url = m?.data?.url ?? m?.rendered?.text?.match(/https?:\/\/\S+/)?.[0];
    if (url) return url;
    await new Promise((x) => setTimeout(x, 500));
  }
  return null;
};
const accept = async (email) => {
  const url = await mail(email); const u = url && new URL(url);
  const token = u && (u.searchParams.get("t") || u.searchParams.get("token") || u.searchParams.get("invite"));
  if (!token) return { error: "no invitation e-mail" };
  const r = await nobody().post("/api/auth/invite/accept", { token, password: process.env.FIXTURE_PASSWORD });
  return { status: r.status };
};
const note = (seat, ok, what) => { made[ok ? "made" : "failed"][seat] = what; if (ok) delete made.failed[seat]; console.log(ok ? "made  " : "FAILED", seat, JSON.stringify(what).slice(0, 300)); };
const sila = await signIn("a.grigorieva@sila.ru");
for (const [seat, email, post] of [["S-28", "sr.lvovsky.head@example.com", "lvovsky"], ["S-27", "sr.lvovsky.officer@example.com", "lvovsky"],
  ["S-30", "sr.lars.head@example.com", "verkhny_lars"], ["S-29", "sr.lars.officer@example.com", "verkhny_lars"]]) {
  const r = await cmd(sila, "addPersonAt", ["fts", { name: `Audit ${seat}`, email, post }]);
  const a = r.status === 200 ? await accept(email) : null;
  note(seat, r.status === 200 && a?.status === 200, { person: r.body?.result, add: r.status, body: r.status === 200 ? undefined : r.body, accept: a });
  made[seat] = { person: r.body?.result, email };
}
// the line asked by the seller that arranges the carriage (S-41)
const rashid = await signIn("rashid@jadist.ae");
{
  const r = await cmd(rashid, "askLine", ["SF-26-0418", { name: "Audit Line", email: "sr.line@example.com", country: "AE" }]);
  const url = r.status === 200 ? await mail("sr.line@example.com") : null;
  note("S-41", r.status === 200 && !!url, { status: r.status, body: r.status === 200 ? undefined : r.body });
  made["S-41"] = { file: "SF-26-0418", email: "sr.line@example.com", url };
}
// the other modes' carriers, asked for their own transport document by whoever owes it on the file
const yug = await signIn("a.kuznetsov@yugstroy-m.ru"), dal = await signIn("s.lebedev@dalprodukt.ru"), sok = await signIn("e.sokolova@gorizont-trade.ru");
for (const [seat, s, file, type, name, email, country] of [["S-09", yug, "SF-26-0409", "AWB", "Audit Airline", "sr.airline@example.com", "DE"],
  ["S-10", sok, "SF-26-0421", "CIM", "Audit Railway", "sr.railway@example.com", "CN"], ["S-11", dal, "SF-26-0389", "CMR", "Audit Road Carrier", "sr.road@example.com", "TR"]]) {
  const r = await cmd(s, "askDocument", [file, type, { name, email, country }]);
  const url = r.status === 200 ? await mail(email) : null;
  note(seat, r.status === 200 && !!url, { file, status: r.status, body: r.status === 200 ? undefined : r.body });
  made[seat] = { file, email, url };
}
// the buyer's bank under prepayment (S-17)
{
  const r = await cmd(sok, "nameBank", ["SF-26-0361", "severny"]);
  note("S-17", r.status === 200, { file: "SF-26-0361", status: r.status, body: r.status === 200 ? undefined : r.body });
}
fs.writeFileSync(new URL("./seats-made.json", import.meta.url), JSON.stringify(made, null, 1));
