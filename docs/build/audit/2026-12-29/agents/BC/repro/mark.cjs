// usage: node mark.cjs <user|-> <path> <out.png> <tab|-> <text1> [text2 ...]
// Signs in (unless "-"), opens the path, optionally clicks a tab, outlines in red the smallest element holding each text,
// and takes a full-page screenshot. Needs FIXTURE_PASSWORD from env.sh (never printed).
const { chromium } = require(process.env.PLAYWRIGHT || "/opt/node-tools/node_modules/playwright");
const B = "http://localhost:8203", PW = process.env.FIXTURE_PASSWORD;
const [user, path, out, tab, ...texts] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await c.addInitScript(() => { try { localStorage.setItem("lang", "ru"); } catch {} });
  const p = await c.newPage();
  if (user !== "-") {
    await p.goto(B + "/login/"); await p.locator("#kc-form-login").waitFor({ timeout: 30000 });
    await p.fill("#username", user); await p.fill("#password", PW); await p.click("#kc-login"); await p.waitForTimeout(3500);
  }
  await p.goto(B + path); await p.waitForTimeout(4500);
  if (tab && tab !== "-") { await p.getByRole("tab", { name: new RegExp("^" + tab) }).first().click(); await p.waitForTimeout(2000); }
  const found = await p.evaluate((texts) => texts.map((t) => {
    const all = [...document.querySelectorAll("main *, body *")].filter((e) => e.textContent && e.textContent.includes(t));
    const el = all.filter((e) => ![...e.children].some((ch) => ch.textContent.includes(t))).pop() || all.pop();
    if (!el) return t + ": NOT FOUND";
    el.style.outline = "3px solid #e00"; el.style.outlineOffset = "3px"; el.scrollIntoView({ block: "center" });
    return t + ": outlined";
  }), texts);
  console.log(found.join("\n"));
  await p.screenshot({ path: out, fullPage: true });
  await b.close();
})();
