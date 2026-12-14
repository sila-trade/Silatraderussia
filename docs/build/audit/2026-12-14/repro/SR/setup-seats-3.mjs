// SR's stand, third pass: officers added by their post's head (Sila adds a post's head only), and the bill of lading
// asked by the seller that arranges it, on a file whose bill is still to come. Not in a suite.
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
for (const [seat, head, email] of [["S-27", "sr.lvovsky.head@example.com", "sr.lvovsky.officer2@example.com"], ["S-29", "sr.lars.head@example.com", "sr.lars.officer2@example.com"]]) {
  const h = await signIn(head);
  const r = await cmd(h, "addMember", [{ name: `Audit ${seat} officer`, email }]);
  const a = r.status === 200 ? await accept(email) : null;
  note(seat, r.status === 200 && a?.status === 200, { person: r.body?.result, add: r.status, body: r.status === 200 ? undefined : r.body, accept: a });
  made[seat] = { person: r.body?.result, email };
}
const emre = await signIn("export@izmirsteel.com.tr");
{
  const r = await cmd(emre, "askLine", ["SF-26-0405", { name: "Audit Line", email: "sr.line@example.com", country: "TR" }]);
  const url = r.status === 200 ? await mail("sr.line@example.com") : null;
  note("S-41", r.status === 200 && !!url, { status: r.status, body: r.status === 200 ? undefined : r.body });
  made["S-41"] = { file: "SF-26-0405", email: "sr.line@example.com", url };
}
fs.writeFileSync(new URL("./seats-made.json", import.meta.url), JSON.stringify(made, null, 1));
