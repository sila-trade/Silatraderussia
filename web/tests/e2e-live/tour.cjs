// The by-hand review in the language the product speaks: after a run (everyone*.cjs) leaves its file, every account
// signs in and every link opens, on a build in Russian, and each window is kept for a person to read (the live suites
// drive the English build, which is the one they can read). Each account's desk and every file it has, each tab of
// it; the broker's declaration sheet; customs' pack; each request link the importer sent.
//
//   SHOTS=/tmp/tour node tests/e2e-live/tour.cjs        (against a server serving the Russian build)
//   TOUR_LANG=en SHOTS=/tmp/tour-en node tests/e2e-live/tour.cjs   (each window in English, as a party abroad picks it:
//   the Russian any window still shows, beside people's names and the data they gave, is kept in russian.txt)
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { PW } = require("./parties.cjs");

const B = process.env.BASE ?? "http://localhost:8080";
const DIR = process.env.SHOTS ?? "/tmp/tour";
const LANG = process.env.TOUR_LANG === "en" ? "en" : "ru";
/** the runs of Russian words a window shows, but for a company's name in «…» (data people gave) */
const russianIn = (text) => [...new Set(text.replace(/(?:[А-ЯЁ]{2,4}\s+)?«[^»]*»+/g, " ").match(/[А-Яа-яЁё][А-Яа-яЁё.\-]*(?:[ \t,]+[А-Яа-яЁё][А-Яа-яЁё.\-]*)*/g) ?? [])];
const ACCOUNTS = [
  ["admin", PW.staff, "Sila"], ["s.gusev@customs.example", PW.head], ["ivanova.desk@customs.example", PW.desk], ["a.vasiliev@customs.example", PW.officer],
  ["orlov@oazis.example", PW.broker], ["kozlova@oazis.example", PW.clerk], ["r.kondratieva@baltikafoods.example", PW.imp], ["ilebedev@baltikafoods.example", PW.colleague],
];
let n = 0;
const keep = async (p, who) => {
  await p.waitForLoadState("networkidle", { timeout: 6000 }).catch(() => {}); await p.waitForTimeout(600);
  const f = `tour-${String(++n).padStart(3, "0")}-${who.replace(/[^\w]+/g, "_")}.png`;
  await p.screenshot({ path: path.join(DIR, f), fullPage: true }).catch(() => {});
  fs.appendFileSync(path.join(DIR, "index.jsonl"), `${JSON.stringify({ n, who, url: p.url(), file: f })}\n`);
  const text = await p.evaluate(() => document.body?.innerText ?? "").catch(() => "");
  fs.writeFileSync(path.join(DIR, f.replace(/\.png$/, ".txt")), text);
  if (LANG === "en") { const ru = russianIn(text); if (ru.length) fs.appendFileSync(path.join(DIR, "russian.txt"), `${f}\t${p.url()}\t${ru.join(" | ")}\n`); }
};

(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const browser = await chromium.launch();
  const links = new Map();
  for (const [user, pw, label] of ACCOUNTS) {
    const c = await browser.newContext({ viewport: { width: 1360, height: 900 }, locale: LANG === "en" ? "en-GB" : "ru-RU", timezoneId: "Europe/Moscow" }); await c.addInitScript((l) => { try { localStorage.setItem("lang", l); } catch {} }, LANG); const p = await c.newPage();
    await p.goto(`${B}/login/`);
    const form = p.locator("#kc-form-login"); await form.waitFor({ timeout: 20000 });
    await form.locator("#username").fill(user); await form.locator("#password").fill(pw); await form.locator("#kc-login").click();
    await p.waitForURL((u) => !/\/realms\//.test(String(u)) && !/\/login\/?$/.test(new URL(String(u)).pathname), { timeout: 20000 }).catch(() => {});
    const who = label ?? user.split("@")[0];
    await keep(p, who);
    const st = (await (await p.request.get(`${B}/api/state`)).json()).state ?? {};
    const home = new URL(p.url()).pathname.split("/")[1];
    for (const s of st.shipments ?? []) {
      if (home === "trade") for (const tab of ["", "#documents", "#customs"]) { await p.goto(`${B}/trade/shipment/?id=${s.id}${tab}`); await keep(p, `${who} ${s.id}${tab}`); }
      if (home === "broker") { await p.goto(`${B}/broker/shipment/?id=${s.id}`); await keep(p, `${who} ${s.id}`); await p.goto(`${B}/broker/declaration/?id=${s.id}`); await keep(p, `${who} sheet ${s.id}`); }
      if (home === "customs") { await p.goto(`${B}/customs/pack/?id=${s.id}`); await keep(p, `${who} pack ${s.id}`); }
      for (const r of (st.requests ?? []).filter((x) => x.shipment === s.id && x.token)) links.set(r.token, st.orgs?.[r.to]?.short?.en ?? r.to);
    }
    await c.close();
  }
  // each request link, as the company it went to opens it
  for (const [token, to] of links) {
    const c = await browser.newContext({ viewport: { width: 1360, height: 900 }, locale: LANG === "en" ? "en-GB" : "ru-RU", timezoneId: "Europe/Moscow" }); await c.addInitScript((l) => { try { localStorage.setItem("lang", l); } catch {} }, LANG); const p = await c.newPage();
    await p.goto(`${B}/request/?t=${token}`); await keep(p, `link ${to}`);
    await c.close();
  }
  await browser.close();
  console.log(`${n} windows in ${DIR}`);
})().catch((e) => { console.log("ERROR " + e.message + ((e.stack ?? "").match(/[\w-]+\.cjs:\d+/) ? ` (at ${(e.stack ?? "").match(/[\w-]+\.cjs:\d+/g).join(" < ")})` : "")); process.exit(1); });
