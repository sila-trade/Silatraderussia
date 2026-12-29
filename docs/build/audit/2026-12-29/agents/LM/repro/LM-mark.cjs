// LM: node mark.cjs <user|-> <path> <out.png> <tab|-> [text...]  sign in, open, click a tab, outline each text in red,
// print the main text, full-page shot. FIXTURE_PASSWORD from env (never printed).
const { chromium } = require("/opt/node-tools/node_modules/playwright");
const B = "http://localhost:8201", PW = process.env.FIXTURE_PASSWORD;
const [user, path, out, tab, ...texts] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await c.addInitScript(() => { try { localStorage.setItem("lang", "ru"); } catch {} });
  const p = await c.newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(String(e)));
  if (user !== "-") {
    await p.goto(B + "/login/"); await p.locator("#kc-form-login").waitFor({ timeout: 30000 });
    await p.fill("#username", user); await p.fill("#password", PW); await p.click("#kc-login"); await p.waitForTimeout(3500);
  }
  await p.goto(B + path); await p.waitForTimeout(5000);
  if (tab && tab.startsWith("seq:")) { for (const t of tab.slice(4).split("|")) { try { if (t.startsWith("tab=")) await p.getByRole("tab", { name: new RegExp("^" + t.slice(4)) }).first().click({ timeout: 5000 }); else await p.getByText(t, { exact: false }).first().click({ timeout: 5000 }); await p.waitForTimeout(2500); } catch { console.error("noclick", t); } } } else if (tab && tab.startsWith("click:")) { for (const t of tab.slice(6).split("|")) { try { await p.getByText(t, { exact: false }).first().click({ timeout: 5000 }); await p.waitForTimeout(3000); } catch { console.error("noclick", t); } } } else if (tab && tab !== "-") { try { await p.getByRole("tab", { name: new RegExp("^" + tab) }).first().click(); await p.waitForTimeout(2500); } catch { console.error("notab", tab); } }
  const found = await p.evaluate((texts) => texts.map((t) => {
    const all = [...document.querySelectorAll("main *, body *")].filter((e) => e.textContent && e.textContent.includes(t));
    const el = all.filter((e) => ![...e.children].some((ch) => ch.textContent.includes(t))).pop() || all.pop();
    if (!el) return t + ": NOT FOUND";
    el.style.outline = "3px solid #e00"; el.style.outlineOffset = "3px"; el.scrollIntoView({ block: "center" });
    return t + ": outlined";
  }), texts);
  if (texts.length) console.error(found.join("\n"));
  if (out !== "-") await p.screenshot({ path: out, fullPage: true });
  console.log(await p.locator("main").last().innerText().catch(() => p.locator("body").innerText()));
  if (errs.length) console.error("ERRORS", errs.join("\n"));
  await b.close();
})();
