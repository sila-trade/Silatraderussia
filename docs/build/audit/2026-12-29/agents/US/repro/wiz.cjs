// drive the new-shipment wizard step by step; each step: screenshot, text, controls; then the planned action
const path=require("path"), fs=require("fs"); const { start } = require(path.resolve(__dirname, "../app/web/tests/e2e-live/lib.cjs"));
const { T } = require(path.resolve(__dirname, "../app/web/tests/e2e-live/ru.cjs"));
const NEWPW = "Lf-" + (process.env.FIXTURE_PASSWORD || "").slice(3) + "x9";
const W = +(process.env.W || 1440), USER = process.env.U || "buyer10002@example.com", PWD = process.env.PWD_ || NEWPW, TAG = process.env.TAG || "wiz";
const LOG = path.join(__dirname, `${TAG}.log`); fs.writeFileSync(LOG, "");
(async () => { const t = await start();
  const p = await t.page("importer", { lang: process.env.L || "ru", viewport: { width: W, height: W < 500 ? 844 : 900 } });
  await t.signIn(p, USER, PWD, /\/(trade|broker)\//);
  await p.goto(`${t.B}${process.env.START || "/trade/new/"}`); await p.waitForTimeout(2000);
  let i = 0;
  const dump = async (label) => {
    i++;
    await p.screenshot({ path: `life-shots/${TAG}-${String(i).padStart(2, "0")}-${label}.png`, fullPage: true });
    const txt = await p.locator("main").last().innerText();
    const ctrls = await p.evaluate(() => [...document.querySelectorAll("main input, main select, main textarea")].filter(e => e.offsetParent).map(e => `${e.tagName.toLowerCase()}#${e.id}[${e.type||""}] "${(e.labels?.[0]?.innerText||e.getAttribute("aria-label")||e.placeholder||"").replace(/\s+/g," ").slice(0,60)}"${e.tagName==="SELECT"?" opts="+[...e.options].slice(0,12).map(o=>o.value+"="+o.text.slice(0,25)).join(","):""}`));
    const btns = (await p.locator("main button:visible").allInnerTexts()).map(s=>s.replace(/\s+/g," ").trim()).filter(Boolean);
    fs.appendFileSync(LOG, `\n===== ${i} ${label} ${p.url()}\n${txt}\n-- controls: ${ctrls.join(" | ")}\n-- buttons: ${btns.join(" | ")}\n`);
  };
  const plan = JSON.parse(process.env.PLAN || "[]");
  await dump("start");
  for (const st of plan) {
    try {
      if (st.click) await p.getByRole("button", { name: new RegExp(st.click) }).first().click();
      if (st.fill) await p.fill(st.fill, st.v);
      if (st.sel) await p.selectOption(st.sel, st.v);
      if (st.goods) await t.pickGoods(p, st.goods);
      if (st.place) await t.pickPlace(p, st.place);
      if (st.port) await t.pickPort(p, st.port, st.id);
      if (st.dates) await t.setDates(p, st.dates[0], st.dates[1]);
      if (st.check) await p.check(st.check);
      if (st.label) await p.getByLabel(new RegExp(st.label)).first().fill(st.v);
      if (st.sign) { await p.waitForTimeout(800); await t.signHere(p, PWD); }
      if (st.wait) await p.waitForTimeout(st.wait);
      await p.waitForTimeout(600);
      if (st.dump) await dump(st.dump);
    } catch (e) { fs.appendFileSync(LOG, `\n!! step ${JSON.stringify(st)} failed: ${String(e).slice(0,300)}\n`); await dump("fail"); break; }
  }
  fs.writeFileSync(`${TAG}.url`, p.url());
  await t.browser.close(); })();
