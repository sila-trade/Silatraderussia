// usage: node shot.cjs <user|-> <path> <out.png> [width] [lang] [clickText...]
const { chromium } = require(process.env.PLAYWRIGHT || "/opt/node-tools/node_modules/playwright");
const B = "http://localhost:8203", PW = process.env.FIXTURE_PASSWORD;
const [user, path, out, w = "1440", lang = "ru", ...clicks] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: +w, height: 900 } });
  await c.addInitScript((l) => { try { localStorage.setItem("lang", l); } catch {} }, lang);
  const p = await c.newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(String(e)));
  if (user !== "-") {
    await p.goto(B + "/login/"); await p.locator("#kc-form-login").waitFor({ timeout: 30000 });
    await p.fill("#username", user); await p.fill("#password", PW); await p.click("#kc-login"); await p.waitForTimeout(3500);
  }
  await p.goto(B + path); await p.waitForTimeout(4000);
  for (const t of clicks) { try { await p.getByText(t, { exact: false }).first().click({ timeout: 5000 }); await p.waitForTimeout(1500); } catch (e) { console.error("noclick", t); } }
  await p.screenshot({ path: out, fullPage: true });
  const txt = await p.locator("main").last().innerText().catch(() => p.locator("body").innerText());
  console.log(txt);
  if (errs.length) console.error("ERRORS", errs.join("\n"));
  await b.close();
})();
