// Teams: a licensed broker adds, promotes and removes people; the new clerk signs in; Sila confirms the new broker;
// a trading company's staff can't manage; the head of a customs post manages officers of that post only.
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2", ".svg": "image/svg+xml" };
const srv = http.createServer((req, res) => { let f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  const as = async (ws, org, person, url) => { await p.evaluate(([ws, org, person]) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws, org, person, exp: Date.now() + 36e5 })), [ws, org, person]); await p.goto(base + url); await p.reload(); await p.waitForTimeout(900); };
  const st = () => p.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
  await p.goto(base + "/login/"); await p.evaluate(() => localStorage.removeItem("sila_state"));
  await as("broker", "tpartner", "p-orlov", "/broker/team/");
  const team = p.locator("main").getByRole("heading", { name: /^Team/ }).locator("xpath=ancestor::div[contains(@class,'glass') or contains(@class,'rounded')][1]");
  ok(await p.getByRole("button", { name: "Add a person" }).isVisible(), "admin sees Add a person");
  // add a member: no switches
  await p.getByRole("button", { name: "Add a person" }).click();
  await p.fill("#tm-name", "Svetlana Kotova"); await p.fill("#tm-email", "sara@almirqab.ru");
  ok(!(await p.locator("#tm-admin").isChecked()) && !(await p.locator("#tm-licensed").isChecked()), "no switches on by default");
  await p.getByRole("button", { name: "Send the invitation" }).click(); await p.waitForTimeout(400);
  ok(await p.getByText("Invitation sent to sara@almirqab.ru.").isVisible(), "invitation confirmed");
  const sara = p.locator("li", { hasText: "Svetlana Kotova" });
  ok(await sara.getByText("Invited").isVisible() && await sara.getByText("Member", { exact: true }).isVisible(), "Sara shows as an invited member");
  // add a licensed broker: licence needed, then being checked
  await p.getByRole("button", { name: "Add a person" }).click();
  await p.fill("#tm-name", "Fedor Savelyev"); await p.fill("#tm-email", "faisal@almirqab.ru");
  await p.locator("#tm-licensed").check();
  ok(await p.getByRole("button", { name: "Send the invitation" }).isDisabled(), "licence number required for a licensed broker");
  await p.fill("#tm-licence", "CB-2231-07"); await p.getByRole("button", { name: "Send the invitation" }).click(); await p.waitForTimeout(400);
  const faisal = p.locator("li", { hasText: "Fedor Savelyev" });
  ok(await faisal.getByText("Licence being checked").isVisible() && await faisal.getByText(/CB-2231-07/).isVisible(), "new licensed broker: licence being checked");
  // Ravi gets a licence: asks for the number
  await p.getByLabel("Ravi Menon is a licensed broker").check(); await p.waitForTimeout(300);
  ok(await p.locator("#tm-promote").isVisible(), "ticking Licensed asks for the licence number");
  await p.fill("#tm-promote", "CB-2231-04"); await p.getByRole("button", { name: "Send for checking" }).click(); await p.waitForTimeout(400);
  ok(await p.locator("li", { hasText: "Ravi Menon" }).getByText("Licence being checked").isVisible(), "Ravi's licence sent for checking");
  // Mona becomes an admin
  await p.getByLabel("Marina Kondratieva is an admin").check(); await p.waitForTimeout(300);
  let s = await st();
  ok(s.people["p-kozlova"].admin === true, "Mona is now an admin");
  // remove Ravi: his pending check goes too
  await p.locator("li", { hasText: "Ravi Menon" }).getByRole("button", { name: "Remove" }).click(); await p.getByRole("dialog").getByRole("button", { name: "Remove" }).click(); await p.waitForTimeout(400);
  s = await st();
  ok(!(await p.locator("main li", { hasText: "Ravi Menon" }).count()) && s.people["p-popov"].left && !s.verifications.some((v) => v.person === "p-popov" && v.state === "pending_review"), "Ravi removed, kept in history, his check dropped");
  ok(!(await p.getByLabel("Alexey Orlov is an admin").count()) && !(await p.locator("li", { hasText: "Alexey Orlov" }).getByRole("button", { name: "Remove" }).count()), "you can't change or remove yourself");
  await p.screenshot({ path: "team/1-broker-team.png", fullPage: true });
  // account menu: switch to Sara
  await p.getByRole("button", { name: "Account" }).click();
  ok(await p.getByRole("button", { name: /Svetlana Kotova/ }).isVisible() && !(await p.getByRole("button", { name: /Ravi Menon/ }).count()), "account menu lists the team from Sila (Sara in, Ravi out)");
  await p.getByRole("button", { name: /Svetlana Kotova/ }).click(); await p.waitForTimeout(900);
  s = await st();
  const sid = Object.keys(s.people).find((k) => s.people[k].email === "sara@almirqab.ru");
  ok(!s.people[sid].invited, "Sara signed in: no longer invited");
  await p.goto(base + "/broker/team/"); await p.waitForTimeout(800);
  ok(!(await p.getByRole("button", { name: "Add a person" }).count()) && await p.getByText("An admin adds and removes people.").first().isVisible(), "a member can't manage the team");
  // a licensed broker still being checked can't approve
  const fid = Object.keys(s.people).find((k) => s.people[k].email === "faisal@almirqab.ru");
  await as("broker", "tpartner", fid, "/broker/declaration/?id=SF-26-0398");
  ok(!(await p.getByRole("button", { name: /Approve/ }).count()), "a licence still being checked can't approve");
  // Sila admin confirms Faisal's licence
  await as("admin", "sila", "p-grigorieva", "/admin/verifications/");
  ok(await p.getByText(/Fedor Savelyev.s broker licence/).isVisible(), "admin sees the licence check");
  await p.locator("div").filter({ hasText: /Fedor Savelyev.s broker licence/ }).getByRole("button", { name: "Confirm", exact: true }).last().click();
  await p.getByRole("dialog").getByRole("button", { name: "Confirm", exact: true }).click(); await p.waitForTimeout(600);
  s = await st();
  ok(!s.people[fid].checking && s.people[fid].licence === "CB-2231-07", "Faisal's licence confirmed");
  await as("broker", "tpartner", fid, "/broker/declaration/?id=SF-26-0398");
  ok(await p.getByRole("button", { name: /Approve/ }).count() > 0, "once confirmed, Faisal can approve declarations");
  // trading company: a member can't manage; an admin can
  await as("trade", "gorizont", "p-volkov", "/trade/settings/");
  ok(!(await p.getByRole("button", { name: "Add a person" }).count()), "a trading company member can't add people");
  await as("trade", "gorizont", "p-sokolova", "/trade/settings/");
  ok(await p.getByRole("button", { name: "Add a person" }).isVisible(), "an admin of the trading company can add people");
  await p.getByRole("button", { name: "Add a person" }).click();
  ok(await p.locator("#tm-admin").isVisible() && !(await p.locator("#tm-licensed").count()), "trading company: an Admin switch, no licence");
  await p.screenshot({ path: "team/2-trade-team.png", fullPage: true });
  // customs: Saint Petersburg head sees only Saint Petersburg officers; adds one, removes one
  await as("customs", "fts", "p-petrov", "/customs/officers/");
  const names = await p.locator("main ul").first().locator("li").allInnerTexts();
  ok(names.some((t) => t.includes("Andrey Vasiliev")) && !names.some((t) => /Noura|Mishari|Hessa|Bandar/.test(t)), `Saint Petersburg head sees only the post's officers (${names.length})`);
  await p.getByRole("button", { name: "Add an officer" }).click();
  await p.fill("#tm-name", "Diana Rybina"); await p.fill("#tm-email", "d.alrifai@customs.gov.ru");
  await p.getByRole("button", { name: "Send the invitation" }).click(); await p.waitForTimeout(400);
  s = await st();
  const dana = Object.values(s.people).find((x) => x.email === "d.alrifai@customs.gov.ru");
  ok(dana && dana.post === "spb" && !dana.admin, "new officer works at Saint Petersburg");
  await p.locator("li", { hasText: "Andrey Vasiliev" }).getByRole("button", { name: "Remove" }).click(); await p.getByRole("dialog").getByRole("button", { name: "Remove" }).click(); await p.waitForTimeout(300);
  ok(!(await p.locator("main ul").first().locator("li", { hasText: "Andrey Vasiliev" }).count()), "head removes an officer's access");
  await p.getByRole("tab", { name: /Access log/ }).click(); await p.waitForTimeout(300);
  ok(await p.getByText("Removed Andrey Vasiliev's access").isVisible(), "the access log shows it");
  await p.getByRole("tab", { name: /Officers/ }).click(); await p.waitForTimeout(300);
  await p.screenshot({ path: "team/3-customs-officers.png", fullPage: true });
  await as("customs", "fts", "p-novorossiysk", "/customs/officers/");
  const novorossiyskOfficers = await p.locator("main li", { hasText: "Diana Rybina" }).count();
  await p.getByRole("tab", { name: /Access log/ }).click(); await p.waitForTimeout(300);
  ok(!novorossiyskOfficers && !(await p.getByText("Andrey Vasiliev").count()), "Novorossiysk head sees neither Saint Petersburg's officers nor its access log");
  // phone, Arabic: no sideways overflow
  const ph = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); const q = await ph.newPage(); q.on("pageerror", (e) => errors.push(e.message));
  await q.goto(base + "/login/");
  for (const [lang, ws, org, person, url] of [["en", "broker", "tpartner", "p-orlov", "/broker/team/"], ["ar", "broker", "tpartner", "p-orlov", "/broker/team/"], ["ar", "trade", "gorizont", "p-sokolova", "/trade/settings/"], ["en", "customs", "fts", "p-petrov", "/customs/officers/"]]) {
    await q.evaluate(([lang, ws, org, person]) => { localStorage.setItem("lang", lang); localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws, org, person, exp: Date.now() + 36e5 })); }, [lang, ws, org, person]);
    await q.goto(base + url); await q.reload(); await q.waitForTimeout(900);
    const add = q.getByRole("button", { name: /Add a person|أضف شخصاً|Add an officer/ }); if (await add.count()) await add.click();
    ok(!(await q.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `phone ${lang} ${url}: no sideways overflow`);
    await q.screenshot({ path: `team/ph-${lang}-${ws}.png`, fullPage: true });
  }
  console.log(out.join("\n")); console.log("errors:", errors.length ? errors : "none");
  await browser.close(); srv.close();
})();
