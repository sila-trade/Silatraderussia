// End-to-end click test: one person per workspace; the exporter works through its request page.
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".mp4": "video/mp4" };
const srv = http.createServer((req, res) => { let f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m);
  await page.goto(base + "/login/"); await page.evaluate(() => { localStorage.removeItem("sila_state"); localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws: "broker", org: "tpartner", person: "p-orlov", exp: Date.now() + 36e5 })); });
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
  const decl = async () => (await state()).shipments.find((s) => s.id === "SF-26-0398").declaration;
  // a file is started again from Sila's admin menu, then the page it was on opens again
  const restore = async (id) => {
    const back = page.url(); const prev = await page.evaluate(() => localStorage.getItem("sila_session"));
    await page.evaluate((p) => { const s = JSON.parse(p); localStorage.setItem("sila_session", JSON.stringify({ ...s, ws: "admin", org: "sila", person: "p-grigorieva" })); }, prev);
    await page.goto(base + "/admin/reset/"); await page.waitForTimeout(800);
    await page.locator("li", { hasText: id }).getByRole("button", { name: "Start again" }).click(); await page.getByRole("dialog").getByRole("button", { name: "Start again" }).click(); await page.waitForTimeout(500);
    await page.evaluate((p) => localStorage.setItem("sila_session", p), prev); await page.goto(back); await page.waitForTimeout(800);
  };
  // the one line under "Steps" that says where the declaration stands
  const badge = () => page.locator("h2", { hasText: /^Steps$/ }).locator("xpath=following-sibling::p[1]").innerText().catch(() => "?");
  const sign = async () => { const d = page.getByLabel("Review and sign"); await d.locator("input[type=checkbox]").check(); await d.getByRole("button", { name: "Approve declaration" }).click(); await page.waitForTimeout(3300); };
  const before = JSON.stringify((await (async () => { await page.goto(base + "/broker/declaration/?id=SF-26-0398"); await page.waitForTimeout(900); return (await state()).shipments.find((s) => s.id === "SF-26-0412"); })()));

  for (const round of [1, 2]) {
    await page.goto(base + "/broker/declaration/?id=SF-26-0398"); await page.waitForTimeout(900);
    const pos = await page.evaluate(() => { const y = (t) => { const h = Array.from(document.querySelectorAll("h2,h3,div")).find((e) => e.childElementCount === 0 && e.textContent.trim() === t); return h ? h.getBoundingClientRect().top : -1; }; return { next: y("Steps"), header: y("Values for the customs system") }; });
    ok(pos.next > 0 && pos.next < pos.header, `round ${round}: on a phone, the steps (${Math.round(pos.next)}px) come before the values (${Math.round(pos.header)}px)`);
    ok(/Waiting for your approval/.test(await badge()) && await page.locator("li[aria-current=step]", { hasText: "Approve" }).count() === 1, `round ${round}: one status line, and Approve is the step in hand (${await badge()})`);
    let d = await decl(); ok(d.state === "draft", `round ${round}: starts prepared, waiting for approval (${d.state})`);
    if (round === 1) await page.screenshot({ path: "decl/1-start.png" });
    await page.getByRole("button", { name: "Approve and sign" }).click(); await page.waitForTimeout(500); await sign();
    d = await decl(); const b1 = await badge();
    ok(d.state === "approved" && d.approvedBy === "p-orlov" && /Approved\. File it in the customs system/.test(b1) && await page.locator("li[aria-current=step]", { hasText: "File in the customs system" }).count() === 1,
      `round ${round}: approved, Sila's last step; "${b1}", filing in the customs system is the step in hand`);
    if (round === 1) await page.screenshot({ path: "decl/2-approved.png" });
    // the one thing after it: the number the customs system gives, recorded here (no duty, result or release to copy back)
    ok(await page.locator("#filed-no").count() === 1 && !(await page.getByRole("button", { name: /Record the (result|release)/ }).count()), `round ${round}: only the customs system's number is asked`);
    // the importer sees the file declared, with nothing more to do
    { const prev = await page.evaluate(() => localStorage.getItem("sila_session"));
      await page.evaluate((p) => { const s = JSON.parse(p); localStorage.setItem("sila_session", JSON.stringify({ ...s, ws: "trade", org: "dalprodukt", person: "p-slebedev" })); }, prev);
      await page.goto(base + "/trade/shipment/?id=SF-26-0398"); await page.waitForTimeout(900);
      const next = await page.locator("section[aria-label='Next step']").innerText();
      // (Rospotrebnadzor decides on the spices in its own system: the card names it instead)
      ok(/Declaration approved/.test(next) && /Nothing more is needed from you on Sila|decides (on the declaration )?in its own system/.test(next) && !(await page.locator("section[aria-label='Next step'] button").count()), `round ${round}: the importer's file says declared, nothing more to do`);
      if (round === 1) await page.screenshot({ path: "decl/3-importer.png" });
      await page.evaluate((p) => localStorage.setItem("sila_session", p), prev); await page.goto(base + "/broker/declaration/?id=SF-26-0398"); await page.waitForTimeout(900); }
    // filed in the customs system: its number recorded, every step done
    await page.fill("#filed-no", "IM-2026-118204"); await page.getByRole("button", { name: "Record as filed" }).click(); await page.waitForTimeout(700);
    { const f = await decl(), b2 = await badge();
      ok(f.state === "filed" && f.tempNo === "IM-2026-118204" && /Filed in the customs system · temporary declaration IM-2026-118204/.test(b2) && !(await page.locator("li[aria-current=step]").count()), `round ${round}: the customs system's number recorded, the file filed ("${b2}")`); }
    if (round === 1) await page.screenshot({ path: "decl/4-filed.png" });
    ok(!(await page.getByRole("button", { name: "Start this file again" }).count()), `round ${round}: no reset on the declaration sheet`);
    await restore("SF-26-0398");
    d = await decl(); const b3 = await badge(); const st = await state();
    const n4 = st.notices.find((n) => n.title.en === "Declaration waiting for your approval");
    const extra = st.notices.filter((n) => n.href.includes("SF-26-0398") && /Declaration approved/.test(n.title.en)).length;
    ok(d.state === "draft" && !d.approvedBy && /Waiting for your approval/.test(b3) && n4 && extra === 0, `round ${round}: back to the start (${d.state}, "${b3}", approval notice back, ${extra} later notices left)`);
    if (round === 1) await page.screenshot({ path: "decl/5-restored.png" });
  }
  const after = JSON.stringify((await state()).shipments.find((s) => s.id === "SF-26-0412"));
  ok(before === after, "other files untouched by the restore");
  // the same from the file's Details tab
  await page.goto(base + "/broker/declaration/?id=SF-26-0398"); await page.waitForTimeout(800);
  await page.getByRole("button", { name: "Approve and sign" }).click(); await page.waitForTimeout(500); await sign();
  await page.goto(base + "/broker/file/?id=SF-26-0398"); await page.waitForTimeout(900);
  const tabs = page.getByRole("tab"); const n = await tabs.count(); for (let i = 0; i < n; i++) { const t = await tabs.nth(i).innerText(); if (/Details|History/i.test(t)) { await tabs.nth(i).click(); break; } }
  await page.waitForTimeout(500); ok(!(await page.getByRole("button", { name: "Start this file again" }).count()), "no reset on the file's History tab");
  // Sila's admin starts every file again from its menu
  { const prev = await page.evaluate(() => localStorage.getItem("sila_session"));
    await page.evaluate((p) => { const s = JSON.parse(p); localStorage.setItem("sila_session", JSON.stringify({ ...s, ws: "admin", org: "sila", person: "p-grigorieva" })); }, prev);
    await page.goto(base + "/admin/reset/"); await page.waitForTimeout(800);
    ok(await page.locator("nav a", { hasText: "Start over" }).count() > 0, "the admin menu has Start over");
    await page.getByRole("button", { name: "Start every file again" }).click(); await page.getByRole("dialog").getByRole("button", { name: "Start over" }).click(); await page.waitForTimeout(600);
    await page.evaluate((p) => localStorage.setItem("sila_session", p), prev); }
  ok((await decl()).state === "draft", "starting every file again puts it back too");
  console.log(out.join("\n")); console.log("errors:", errors.length ? errors : "none");
  await browser.close(); srv.close();
})();
