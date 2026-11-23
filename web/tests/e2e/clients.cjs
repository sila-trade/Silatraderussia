// End-to-end click test: one person per workspace; the exporter works through its request page.
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".mp4": "video/mp4" };
const srv = http.createServer((req, res) => { let f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errors = [];
  const start = async (vp, lang) => {
    const ctx = await browser.newContext(vp.width < 500 ? { viewport: vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: vp }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(base + "/login/"); await p.evaluate((l) => { localStorage.removeItem("sila_state"); if (l) localStorage.setItem("lang", l); localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws: "broker", org: "tpartner", person: "p-orlov", exp: Date.now() + 36e5 })); }, lang);
    return { ctx, p };
  };
  // phone: cards, then a profile, then work a file from it
  let { ctx, p } = await start({ width: 390, height: 844 });
  await p.goto(base + "/broker/"); await p.waitForTimeout(900);
  const cards = await p.locator('a[href*="/broker/clients/?id="]').count();
  ok(cards >= 3 && /Clients/.test(await p.getByRole("tab", { selected: true }).innerText()), `desk on a phone: ${cards} client cards under the Clients tab`);
  await p.screenshot({ path: "decl/c1-desk-phone.png", fullPage: true });
  await p.locator('a[href*="/broker/clients/?id=dalprodukt"]').click(); await p.waitForURL(/clients\/\?id=dalprodukt/); await p.waitForTimeout(800);
  const h1 = await p.locator("h1").innerText();
  ok(/Dalprodukt/.test(h1), `card opens the profile (${h1.trim()})`);
  const hd = await p.evaluate(() => Array.from(document.querySelectorAll("main h2, main h3")).map((h) => h.textContent)); ok(hd.some((t) => t.startsWith("Company papers")) && hd.some((t) => t.startsWith("Usual suppliers")) && hd.some((t) => t.startsWith("Files")), "profile has files, papers and suppliers");
  await p.screenshot({ path: "decl/c2-profile-phone.png", fullPage: true });
  // Rospotrebnadzor's food release is Rospotrebnadzor's, in its own system after the declaration: nothing the broker owes on Sila
  ok(!(await p.locator("main li li", { hasText: "Food release" }).count()), "no food release owed on the profile: Rospotrebnadzor gives it in its own system");
  await p.goto(base + "/broker/clients/"); await p.waitForTimeout(1000);
  ok(/^\/broker\/?$/.test(new URL(p.url()).pathname), "the old Clients address goes to the desk");
  await ctx.close();
  // desktop: Desk stays highlighted on a profile; no Clients item in the menu
  ({ ctx, p } = await start({ width: 1440, height: 900 }));
  await p.goto(base + "/broker/"); await p.waitForTimeout(900); await p.screenshot({ path: "decl/c3-desk-desk.png" });
  await p.goto(base + "/broker/clients/?id=gorizont"); await p.waitForTimeout(900);
  const nav = await p.evaluate(() => ({ active: Array.from(document.querySelectorAll("aside nav a")).filter((a) => a.className.includes("bg-accent-soft")).map((a) => a.textContent.trim()), clients: Array.from(document.querySelectorAll("aside nav a")).some((a) => a.textContent.trim() === "Clients") }));
  ok(nav.active.length === 1 && /Desk/.test(nav.active[0]) && !nav.clients, `menu: "${nav.active}" highlighted, no separate Clients item`);
  await p.screenshot({ path: "decl/c4-profile-desk.png" });
  await ctx.close();
  // Arabic phone: nothing spills sideways
  ({ ctx, p } = await start({ width: 390, height: 844 }, "ar"));
  for (const u of ["/broker/", "/broker/clients/?id=dalprodukt"]) { await p.goto(base + u); await p.waitForTimeout(900); ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `Arabic ${u}: no sideways overflow`); }
  await p.goto(base + "/broker/"); await p.waitForTimeout(600); await p.screenshot({ path: "decl/c5-desk-ar.png" });
  await ctx.close();
  console.log(out.join("\n")); console.log("errors:", errors.length ? errors : "none");
  await browser.close(); srv.close();
})();
