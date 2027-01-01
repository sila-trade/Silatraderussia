// Every page the public sees and every page of every party of the crawl suite, on a laptop and on a phone, saved as
// pictures in SNAP=<dir>; screens-diff.py then compares two such sets (docs/build/SCREENS-LOCK.md, "Before a deploy").
const E = __dirname;
const { start } = require(`${E}/lib.cjs`); const { PW } = require(`${E}/parties.cjs`);
const fs = require("fs"); const D = process.env.SNAP; fs.mkdirSync(D, { recursive: true });
const src = fs.readFileSync(`${E}/crawl.cjs`, "utf8");
const pub = ["/", "/about", "/contact", "/ebl-rulebook", "/faq", "/login", "/register", "/platform/ebl", "/platform/how-it-works", "/platform/security", "/privacy", "/terms", "/solutions/agencies", "/solutions/banks", "/solutions/brokers", "/solutions/exporters", "/solutions/government", "/solutions/importers", "/solutions/logistics"];
(async () => {
  const t = await start(); const { B, page, signIn, state } = t;
  const people = eval(src.slice(src.indexOf("const people = [") + 15, src.indexOf("];", src.indexOf("const people = [")) + 1));
  const still = async (p) => { await p.waitForTimeout(2000); };
  const slug = (s) => s.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "home";
  for (const [vn, viewport] of [["L", { width: 1360, height: 900 }], ["P", { width: 390, height: 844 }]]) {
    const pp = await page("pub" + vn, { lang: "ru", viewport });
    for (const r of pub) { await pp.goto(`${B}${r}`); await still(pp); await pp.screenshot({ path: `${D}/${vn}_public_${slug(r)}.png`, fullPage: true, animations: "disabled", caret: "hide" }); }
    await pp.context().close();
    for (const x of people) {
      const p = await page(x.who + vn, { lang: "ru", viewport });
      await signIn(p, x.user, x.pw, x.home);
      const st = await state(p); const id = st.shipments?.[0]?.id; const cl = Object.keys(st.mandates ?? {})[0];
      for (const r of [...x.routes, ...(id && x.file ? x.file(id) : [])]) { await p.goto(`${B}${r}`); await still(p); await p.screenshot({ path: `${D}/${vn}_${slug(x.who)}_${slug(r)}.png`, fullPage: true, animations: "disabled", caret: "hide" }); }
      await p.context().close();
    }
  }
  await t.finish();
})().catch((e) => { console.log(`ERROR ${e.message}`); process.exit(1); });
