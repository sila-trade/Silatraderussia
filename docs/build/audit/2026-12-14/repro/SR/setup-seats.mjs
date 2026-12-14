// SR's stand: the seats the demo seed doesn't hold, made through Sila's own commands as each company would make them
// (an admin inviting a colleague, Sila's staff adding officers, the importer naming banks and carriers). Run once on a
// freshly seeded sila_stand_sr; writes seats-made.json (who and which file each extra seat is). Not part of any suite.
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { BASE, signIn, nobody, testHeaders } from "./lib.mjs";

const out = { made: {}, failed: {} };
const cmd = async (s, name, args) => {
  const r = await s.post(`/api/commands/${name}`, { args, key: `sr-setup-${randomUUID()}` });
  return r;
};
const mail = async (to) => {
  for (let i = 0; i < 30; i++) {
    const r = await fetch(`${BASE}/api/test/mail?to=${encodeURIComponent(to)}`, { headers: testHeaders() });
    const m = (await r.json())?.payload;
    const url = m?.data?.url ?? m?.rendered?.text?.match(/https?:\/\/\S+/)?.[0];
    if (url) return url;
    await new Promise((x) => setTimeout(x, 500));
  }
  return null;
};
const note = (seat, ok, what) => { (ok ? out.made : out.failed)[seat] = what; console.log(ok ? "made  " : "FAILED", seat, JSON.stringify(what).slice(0, 300)); };
/** an invitation accepted with a password, through the same route the /accept page uses */
const accept = async (email) => {
  const url = await mail(email);
  const token = url && new URL(url).searchParams.get("t") || url && new URL(url).searchParams.get("token") || url && new URL(url).searchParams.get("invite");
  if (!token) return { error: "no invitation e-mail", url };
  const r = await nobody().post("/api/auth/invite/accept", { token, password: process.env.FIXTURE_PASSWORD });
  return { status: r.status, body: r.body };
};

const orlov = await signIn("a.orlov@tampartner.ru");
const sokolova = await signIn("e.sokolova@gorizont-trade.ru");
const sila = await signIn("a.grigorieva@sila.ru");

// the brokerage's signatory whose licence Sila is still checking (S-23), and one who has left (S-24)
for (const [seat, email, lic] of [["S-23", "sr.checking@example.com", "SR-CHK-0001"], ["S-24", "sr.leftsig@example.com", "SR-LFT-0002"]]) {
  const r = await cmd(orlov, "addMember", [{ name: `Audit ${seat}`, email, licence: lic }]);
  const a = r.status === 200 ? await accept(email) : null;
  note(seat, r.status === 200 && a?.status === 200, { person: r.body?.result, email, add: r.status, accept: a });
  out[seat] = { person: r.body?.result, email };
}
// the importer's colleague still invited (S-46, S-42), and one who has left (S-45)
{
  const r = await cmd(sokolova, "addMember", [{ name: "Audit Pending", email: "sr.pending@example.com" }]);
  const url = await mail("sr.pending@example.com");
  note("S-46", r.status === 200, { person: r.body?.result, email: "sr.pending@example.com", add: r.status });
  out["S-46"] = { person: r.body?.result, email: "sr.pending@example.com", url };
  const r2 = await cmd(sokolova, "addMember", [{ name: "Audit Leaver", email: "sr.leaver@example.com" }]);
  const a = r2.status === 200 ? await accept("sr.leaver@example.com") : null;
  note("S-45", r2.status === 200 && a?.status === 200, { person: r2.body?.result, add: r2.status, accept: a });
  out["S-45"] = { person: r2.body?.result, email: "sr.leaver@example.com" };
}
// customs officers and heads at an inland clearance post (Lvovsky) and at the road crossing a transit departs from
// (Verkhny Lars), added by Sila's staff as it adds customs' people
for (const [seat, email, post, admin] of [["S-27", "sr.lvovsky.officer@example.com", "lvovsky", false], ["S-28", "sr.lvovsky.head@example.com", "lvovsky", true],
  ["S-29", "sr.lars.officer@example.com", "verkhny_lars", false], ["S-30", "sr.lars.head@example.com", "verkhny_lars", true]]) {
  const r = await cmd(sila, "addPersonAt", ["fts", { name: `Audit ${seat}`, email, post, admin }]);
  const a = r.status === 200 ? await accept(email) : null;
  note(seat, r.status === 200 && a?.status === 200, { person: r.body?.result, add: r.status, body: r.status === 200 ? undefined : r.body, accept: a });
  out[seat] = { person: r.body?.result, email };
}
// the road file goes to the inland post: customs transit from the crossing (S-29, S-30 see it as its departure post)
{
  const dal = await signIn("s.lebedev@dalprodukt.ru");
  const r = await cmd(dal, "setCarriage", ["SF-26-0389", { post: "lvovsky" }]);
  note("road-to-inland", r.status === 200, { status: r.status, body: r.body });
}
// banks in each role: the importer names its bank, the seller its own; a bank not on Sila works from a link
{
  const yug = await signIn("a.kuznetsov@yugstroy-m.ru");
  const r1 = await cmd(yug, "nameBank", ["SF-26-0405", "severny"]);
  note("S-16", r1.status === 200, { file: "SF-26-0405", status: r1.status, body: r1.status === 200 ? undefined : r1.body });
  const r2 = await cmd(yug, "nameBank", ["SF-26-0353", "severny"]);
  note("S-17", r2.status === 200, { file: "SF-26-0353", status: r2.status, body: r2.status === 200 ? undefined : r2.body });
  const izmir = await signIn("export@izmirsteel.com.tr").catch((e) => null);
  out.izmir = !!izmir;
  const siam = await signIn("somchai@siamtyre.co.th").catch(() => null);
  out.siam = !!siam;
}
// carriers asked for their transport document (each works from its link): an airline, a railway, a road carrier, a line
{
  const dal = await signIn("s.lebedev@dalprodukt.ru");
  const yug = await signIn("a.kuznetsov@yugstroy-m.ru");
  for (const [seat, s, file, name, email, country] of [["S-09", yug, "SF-26-0409", "Audit Airline", "sr.airline@example.com", "DE"],
    ["S-10", sokolova, "SF-26-0421", "Audit Railway", "sr.railway@example.com", "CN"], ["S-11", dal, "SF-26-0389", "Audit Road Carrier", "sr.road@example.com", "TR"],
    ["S-41", sokolova, "SF-26-0418", "Audit Line", "sr.line@example.com", "AE"]]) {
    const r = await cmd(s, "askLine", [file, { name, email, country }]);
    const url = r.status === 200 ? await mail(email) : null;
    note(seat, r.status === 200 && !!url, { file, status: r.status, body: r.status === 200 ? undefined : r.body, url: url ? url.replace(/(token|t|k)=[^&]+/, "$1=…") : null });
    out[seat] = { file, email, url };
  }
  // a party asked for a document through a link (S-39)
  const r = await cmd(sokolova, "askDocument", ["SF-26-0412", "COO", { name: "Audit Chamber", email: "sr.chamber@example.com", country: "CN" }]);
  const url = r.status === 200 ? await mail("sr.chamber@example.com") : null;
  note("S-39", r.status === 200 && !!url, { status: r.status, body: r.status === 200 ? undefined : r.body });
  out["S-39"] = { file: "SF-26-0412", email: "sr.chamber@example.com", url };
}
// the leavers leave last (their sign-ins were made while they were there)
{
  const r1 = await cmd(orlov, "removeMember", [out["S-24"].person]);
  note("S-24-left", r1.status === 200, { status: r1.status, body: r1.status === 200 ? undefined : r1.body });
  const r2 = await cmd(sokolova, "removeMember", [out["S-45"].person]);
  note("S-45-left", r2.status === 200, { status: r2.status, body: r2.status === 200 ? undefined : r2.body });
}
fs.writeFileSync(new URL("./seats-made.json", import.meta.url), JSON.stringify(out, null, 1));
