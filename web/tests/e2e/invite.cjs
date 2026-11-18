// The importer invites its customs broker, not on Sila yet: Sila e-mails the brokerage its invitation; the brokerage's
// register page knows who invited it and what it registers as; the importer sees it waiting until it registers.
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const ROOT = process.env.ROOT || path.resolve(__dirname, "../../out");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".mp4": "video/mp4" };
const srv = http.createServer((req, res) => { let f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errors = [];
  for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
    const ctx = await browser.newContext({ viewport: vp }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
    const as = async (ws, org, person) => p.evaluate((s) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", exp: Date.now() + 36e5, ...s })), { ws, org, person });
    const st = () => p.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
    const w = vp.width;
    await p.goto(base + "/login/"); await p.evaluate(() => localStorage.removeItem("sila_state"));
    await as("trade", "gulf", "p-fatima");
    await p.goto(base + "/trade/partners/"); await p.waitForTimeout(900);
    await p.getByRole("button", { name: /^Add (your|another) broker by their e-mail$/ }).click();
    await p.fill("#ib-name", "Al-Rayan Customs Brokerage"); await p.fill("#ib-email", "ops@alrayan-brokers.com.kw");
    await p.getByRole("button", { name: "Add the broker" }).click(); await p.waitForTimeout(700);
    const s = await st();
    const org = Object.values(s.orgs).find((o) => o.email === "ops@alrayan-brokers.com.kw");
    ok(org?.kind === "broker" && org.member === false, `${w}: the brokerage is on record, not on Sila yet`);
    ok(s.mandates.some((m) => m.importer === "gulf" && m.broker === org?.id && m.state === "pending"), `${w}: its appointment waits`);
    const mail = s.mails.find((m) => m.to === org?.id);
    ok(mail?.kind === "invite_broker" && mail.href === `/register/?invite=${org?.id}` && /invites you to Sila as its customs broker/.test(mail.subject.en), `${w}: Sila e-mails it the invitation (${mail?.kind})`);
    // the importer can send the same invitation itself: copied, or over WhatsApp
    { const wa = await p.getByRole("link", { name: "WhatsApp" }).first().getAttribute("href");
      ok(wa.includes(encodeURIComponent(`/register/?invite=${org?.id}`)) && /invites%20you%20to%20Sila%20as%20its%20customs%20broker|%D8%AA%D8%AF%D8%B9%D9%88%D9%83%D9%85/.test(wa) && await p.getByRole("button", { name: "Copy link" }).first().isVisible(), `${w}: after inviting, its link to send on WhatsApp or copy`);
      await p.getByRole("button", { name: "Done" }).click(); await p.waitForTimeout(200);
      ok(await p.getByRole("button", { name: "Send the link yourself" }).isVisible() && !(await p.getByRole("link", { name: "WhatsApp" }).count()), `${w}: then one button on the waiting brokerage`);
      await p.getByRole("button", { name: "Send the link yourself" }).click(); await p.waitForTimeout(200);
      ok(await p.getByRole("link", { name: "WhatsApp" }).count() === 1, `${w}: which opens the same three ways to send it`); }
    ok(await p.getByText(/waiting for them to register/).isVisible(), `${w}: the importer sees it waiting to register`);
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${w}: no sideways scroll`);
    await p.screenshot({ path: path.join(__dirname, "out", `invite-${w}-partners.png`), fullPage: true });
    // the brokerage opens its link: it registers as a customs brokerage, told who invited it
    await p.goto(base + `/register/?invite=${org?.id}`); await p.waitForTimeout(900);
    ok(await p.getByText(/invited Al-Rayan Customs Brokerage to Sila as its customs broker/).isVisible(), `${w}: the register page says who invited it`);
    ok(await p.locator("#r-name").inputValue() === "Al-Rayan Customs Brokerage", `${w}: its name is filled in`);
    ok(await p.locator("#r-licence").count() > 0, `${w}: it registers as a brokerage (licence asked)`);
    ok(!(await p.getByText("What kind of company?").count()) && await p.getByRole("heading", { name: "Register your brokerage" }).isVisible(), `${w}: no choosing the kind of company: the invitation says it`);
    await p.screenshot({ path: path.join(__dirname, "out", `invite-${w}-register.png`), fullPage: true });
    await ctx.close();
  }
  ok(errors.length === 0, `no page errors (${errors.slice(0, 2).join(" | ")})`);
  console.log(out.join("\n")); console.log(`${out.filter((x) => x.startsWith("PASS")).length} pass, ${out.filter((x) => x.startsWith("FAIL")).length} fail`);
  await browser.close(); srv.close();
  process.exit(out.some((x) => x.startsWith("FAIL")) ? 1 : 0);
})();
