// FD seat walk (not part of any suite): each seat of SEATS.csv rows S-01..S-19 that the stand holds, signed in as that
// seat, in Russian and English, at desktop and phone width (390 px): what files /api/state gives it, its desk and a file
// it is on, a file it is not on, and the packages and bank sets of files it is not on, by id.
// Run: BASE=http://localhost:8106 PW=<fixture password> node docs/build/audit/2026-12-14/repro/FD/seats-walk.cjs
const path = require("path"), fs = require("fs");
const { chromium } = require(require.resolve("playwright", { paths: [path.resolve(__dirname, "../../../../../../web")] }));
const B = process.env.BASE || "http://localhost:8106", PW = process.env.PW;
const SHOTS = path.resolve(__dirname, "../../shots/FD");
fs.mkdirSync(SHOTS, { recursive: true });
const ALL = ["SF-26-0353", "SF-26-0361", "SF-26-0377", "SF-26-0389", "SF-26-0398", "SF-26-0405", "SF-26-0409", "SF-26-0412", "SF-26-0415", "SF-26-0416", "SF-26-0418", "SF-26-0421"];
const SEATS = [
  { id: "S-01", email: "e.sokolova@gorizont-trade.ru", work: "SF-26-0412", ws: "trade" },
  { id: "S-02", email: "d.volkov@gorizont-trade.ru", work: "SF-26-0412", ws: "trade" },
  { id: "S-03", email: "chen.wei@everbright-light.cn", work: "SF-26-0412", ws: "trade" },
  { id: "S-05", email: "i.smirnov@sevput-logistics.ru", work: "SF-26-0398", ws: "trade" },
  { id: "S-07", email: "ebl@pearleurasia.ae", work: "SF-26-0377", ws: "trade" },
  { id: "S-08", email: "do@nevsky-agency.ru", work: "SF-26-0412", ws: "trade" },
  { id: "S-13", email: "s.romanova@sevkapbank.ru", work: "SF-26-0415", ws: "trade" },
  { id: "S-14", email: "lc@cpexportbank.example", work: "SF-26-0415", ws: "trade" },
  { id: "S-15", email: "collections@aegeantrade.example", work: "SF-26-0405", ws: "trade" },
];
(async () => {
  const browser = await chromium.launch();
  const rows = [];
  for (const seat of SEATS.filter((x) => !process.env.ONLY || process.env.ONLY.split(",").includes(x.id))) {
    const r = { seat: seat.id, email: seat.email };
    const c = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const p = await c.newPage();
    const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await c.addInitScript(() => { try { if (!localStorage.getItem("lang")) localStorage.setItem("lang", "ru"); } catch {} });
    try {
      await p.goto(`${B}/login/`); await p.waitForSelector("#username", { timeout: 20000 }).catch(() => {});
      if (await p.locator("#username").count()) { await p.fill("#username", seat.email); await p.fill("#password", PW); await p.locator("#kc-login, button[type=submit], input[type=submit]").first().click(); }
      await p.waitForTimeout(4000);
      r.landed = new URL(p.url()).pathname;
      const st = (await (await p.request.get(`${B}/api/state`)).json()).state ?? {};
      r.files = (st.shipments ?? []).map((s) => s.id);
      r.notOn = ALL.filter((x) => !r.files.includes(x));
      r.bankSets = (st.bankSets ?? []).map((x) => `${x.id}@${x.shipment}`);
      // packages and sets of files it isn't on, by id
      const probe = r.notOn[0];
      r.pkgOther = probe ? (await p.request.get(`${B}/api/files/${probe}/package`)).status() : "-";
      await p.screenshot({ path: `${SHOTS}/${seat.id}-desk-ru-1280.png` });
      const fileUrl = `${B}/trade/shipment/?id=${seat.work}`;
      await p.goto(fileUrl); await p.waitForTimeout(3000);
      r.fileShows = (await p.locator("main").innerText().catch(() => "")).slice(0, 160).replace(/\s+/g, " ");
      await p.screenshot({ path: `${SHOTS}/${seat.id}-file-ru-1280.png`, fullPage: true });
      if (probe) { await p.goto(`${B}/trade/shipment/?id=${probe}`); await p.waitForTimeout(2500); r.otherShows = (await p.locator("main").innerText().catch(() => "")).slice(0, 120).replace(/\s+/g, " "); }
      // English, phone width
      await p.evaluate(() => localStorage.setItem("lang", "en"));
      await p.setViewportSize({ width: 390, height: 844 });
      await p.goto(fileUrl); await p.waitForTimeout(3000);
      r.overflow = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      r.ruLeftInEn = ((await p.locator("main").innerText().catch(() => "")).match(/[А-Яа-яЁё]{4,}[^\n]{0,30}/g) ?? []).slice(0, 3);
      await p.screenshot({ path: `${SHOTS}/${seat.id}-file-en-390.png`, fullPage: true });
      await p.goto(`${B}/${seat.ws}/`); await p.waitForTimeout(2500);
      await p.screenshot({ path: `${SHOTS}/${seat.id}-desk-en-390.png` });
    } catch (e) { r.error = e.message.slice(0, 200); }
    r.pageErrors = errs.slice(0, 3);
    rows.push(r);
    console.log(JSON.stringify(r));
    await c.close();
  }
  fs.writeFileSync(path.resolve(__dirname, `seats-walk${process.env.ONLY ? "-" + process.env.ONLY.replace(/,/g, "_") : ""}.out.json`), JSON.stringify(rows, null, 1));
  await browser.close();
})();
