// usage: node tab.cjs <user> <path> <out.png> <tabName> [width] [lang]
const { chromium } = require(process.env.PLAYWRIGHT || "/opt/node-tools/node_modules/playwright");
const B = "http://localhost:8203", PW = process.env.FIXTURE_PASSWORD;
const [user, path, out, tab, w = "1440", lang = "ru"] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: +w, height: 900 } });
  await c.addInitScript((l) => { try { localStorage.setItem("lang", l); } catch {} }, lang);
  const p = await c.newPage();
  await p.goto(B + "/login/"); await p.locator("#kc-form-login").waitFor({ timeout: 30000 });
  await p.fill("#username", user); await p.fill("#password", PW); await p.click("#kc-login"); await p.waitForTimeout(3500);
  await p.goto(B + path); await p.waitForTimeout(4000);
  await p.getByRole("tab", { name: new RegExp("^" + tab) }).first().click(); await p.waitForTimeout(2000);
  await p.screenshot({ path: out, fullPage: true });
  console.log(await p.locator("main").last().innerText());
  await b.close();
})();
