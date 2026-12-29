// card screenshots with the defect outlined in red: each target signs in as its user, opens its page, outlines the
// smallest elements whose text matches, saves the viewport as a small JPEG
const path = require("path"), fs = require("fs");
const { start } = require(path.resolve(__dirname, "../app/web/tests/e2e-live/lib.cjs"));
const OUT = "/home/user/Silatraderussia/docs/build/audit/2026-12-29/agents/US/shots/cards";
const PW = process.env.FIXTURE_PASSWORD, NEWPW = "Lf-" + (PW || "").slice(3) + "x9";
const T = JSON.parse(fs.readFileSync(path.join(__dirname, "shoot-targets.json"), "utf8"));
(async () => {
  const t = await start();
  for (const g of T) {
    if (process.env.ONLY && !g.name.startsWith(process.env.ONLY)) continue;
    try {
      const w = g.w || 1440;
      const p = await t.page(g.name, { lang: g.lang || "ru", viewport: { width: w, height: w < 500 ? 844 : 900 } });
      if (g.user) await t.signIn(p, g.user, g.pw === "new" ? NEWPW : PW, /\/(trade|broker|admin|customs|agency|workspaces)\//);
      let url = g.url;
      if (g.mailTo) { const ms = await (await fetch(`${t.B}/api/test/mail?to=${encodeURIComponent(g.mailTo)}&all=1`)).json(); url = t.local(ms.map((m) => m.payload?.data?.url ?? m.payload?.rendered?.text?.match(/https?:\/\/\S+/)?.[0]).filter(Boolean).pop()); }
      await p.goto(url.startsWith("http") ? url : `${t.B}${url}`); await p.waitForTimeout(g.wait || 3000);
      for (const c of g.click || []) { await p.getByRole("button", { name: new RegExp(c) }).first().click().catch(() => {}); await p.waitForTimeout(900); }
      const n = await p.evaluate((pats) => {
        let n = 0;
        for (const s of pats) {
          const rx = new RegExp(s);
          const all = [...document.querySelectorAll("body *")].filter((e) => e.offsetParent !== null || e.tagName === "BODY");
          const hit = all.filter((e) => rx.test(e.innerText || e.value || "") && ![...e.children].some((c) => rx.test(c.innerText || "")));
          for (const e of hit.slice(0, 4)) { e.style.outline = "3px solid #e00"; e.style.outlineOffset = "2px"; n++; }
          if (hit[0] && !window.__scrolled) { hit[0].scrollIntoView({ block: "center" }); window.__scrolled = 1; }
        }
        return n;
      }, g.mark || []);
      if (g.top) await p.evaluate(() => window.scrollTo(0, 0));
      await p.waitForTimeout(400);
      await p.screenshot({ path: path.join(OUT, `${g.name}.jpg`), type: "jpeg", quality: 60, fullPage: false });
      console.log(g.name, "marked", n);
      await p.context().close();
    } catch (e) { console.log(g.name, "ERROR", String(e).slice(0, 200)); }
  }
  await t.browser.close();
})();
