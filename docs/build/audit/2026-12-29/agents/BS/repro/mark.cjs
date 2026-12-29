// BS (third audit): sign in (unless "-"), open the path, outline in red the smallest element holding each text, and take
// a screenshot (full page, or the viewport around the first outline with VIEW=1). From BC's mark.cjs, its base BS's stand.
//   (CLICK="a|b": texts clicked first, in order)
//   BASE=http://localhost:8205 FIXTURE_PASSWORD=… node mark.cjs <user|-> <path> <out.png> <text1> [text2 …]
const { chromium } = require(process.env.PLAYWRIGHT || "/opt/node-tools/node_modules/playwright");
const B = process.env.BASE || "http://localhost:8205", PW = process.env.FIXTURE_PASSWORD;
const [user, path, out, ...texts] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await c.addInitScript(() => { try { localStorage.setItem("lang", "ru"); } catch {} });
  const p = await c.newPage();
  if (user !== "-") {
    await p.goto(B + "/login/"); await p.locator("#kc-form-login").waitFor({ timeout: 30000 });
    await p.fill("#username", user); await p.fill("#password", PW); await p.click("#kc-login"); await p.waitForTimeout(3500);
  }
  await p.goto(B + path); await p.waitForTimeout(5000);
  for (const t of (process.env.CLICK || "").split("|").filter(Boolean)) { await p.getByText(t, { exact: false }).first().click({ timeout: 8000 }).catch(() => console.error("noclick", t)); await p.waitForTimeout(2000); }
  await p.evaluate(([a, r]) => { window.__ALL = a; window.__ROW = r; }, [!!process.env.ALL, !!process.env.ROW]);
  const found = await p.evaluate((texts) => texts.map((t) => {
    const all = [...document.querySelectorAll("body *")].filter((e) => e.offsetParent !== null && e.textContent && e.textContent.includes(t));
    // (ALL=1: every element holding the text, not only the last; ROW=1: its table row)
    const leaves = all.filter((e) => ![...e.children].some((ch) => ch.textContent.includes(t)));
    const els = (window.__ALL ? leaves : [leaves.pop() || all.pop()]).filter(Boolean).map((e) => (window.__ROW && e.closest("tr")) || e);
    if (!els.length) return t + ": NOT FOUND";
    for (const el of els) { el.style.outline = "3px solid #e00"; el.style.outlineOffset = "2px"; }
    els[0].scrollIntoView({ block: "center" });
    return `${t}: outlined ${els.length}`;
  }), texts);
  console.log(found.join("\n"));
  await p.screenshot({ path: out, fullPage: !process.env.VIEW });
  await b.close();
})();
