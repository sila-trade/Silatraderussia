// Look at one page as one person: node look.cjs <who> <path> [shot-name] — prints the page's text, saves a screenshot.
const path = require("path");
const { start } = require("../../lib.cjs");
(async () => {
  const t = await start();
  const [who, url, name = "look"] = process.argv.slice(2);
  const p = await t.page(who);
  const home = /\/(trade|broker|customs|agency|admin)\//;
  await t.signIn(p, who, process.env.SCENARIO_PW, home);
  await p.goto(`${t.B}${url}`); await p.waitForTimeout(2500);
  console.log((await p.locator("main").innerText().catch(() => p.locator("body").innerText())).slice(0, 4000));
  await p.screenshot({ path: path.resolve(__dirname, `../../out/scenario/${name}.png`), fullPage: true });
  await t.browser.close();
})().catch((e) => { console.log("ERROR", e.message); process.exit(1); });
