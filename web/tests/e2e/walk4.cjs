// Audit 3 walks, part 2: a broker invites a client, the client registers from the invitation and signs the
// appointment, Sila checks the company, the broker opens the client's first file; Sila admin's reading queue; an
// officer's look-up and scan; the public verify page.
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const { finishRegistering } = require("./registering.cjs");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"), OUT = "walk4";
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".mp4": "video/mp4" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
fs.mkdirSync(OUT, { recursive: true });
let n = 0;
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const errs = []; const log = (...a) => console.log(...a); const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m);
  const p = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); p.on("pageerror", (e) => errs.push(e.message));
  p.on("dialog", (d) => d.accept());
  await p.goto(B + "/login/"); await p.evaluate(() => { localStorage.removeItem("sila_state"); localStorage.setItem("lang", "en"); });
  const as = async (ws, org, person) => { await p.evaluate(([ws, org, person]) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws, org, person, exp: Date.now() + 36e5 })), [ws, org, person]); };
  const go = async (u) => { await p.goto(B + u, { waitUntil: "networkidle" }); await p.reload({ waitUntil: "networkidle" }); await p.waitForTimeout(300); };
  const st = () => p.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
  const shot = async (name) => { n++; await p.screenshot({ path: `${OUT}/${String(n).padStart(2, "0")}-${name}.png`, fullPage: true }); };
  const sign = async (confirm) => { const d = p.getByLabel("Review and sign"); await d.locator("input[type=checkbox]").check(); await d.getByRole("button", { name: confirm }).click(); await p.waitForTimeout(3300); };
  try {
    // 1. the broker invites a client
    await as("broker", "tpartner", "p-orlov"); await go("/broker/");
    await p.getByRole("button", { name: "Invite a client" }).click();
    await p.fill("#inv-name", "Mytishchi Home Furnishings"); await p.fill("#inv-email", "info@mytishchihome.ru");
    await p.getByRole("button", { name: "Send the invitation" }).click(); await p.waitForTimeout(400);
    // the broker can send the same link themselves, over WhatsApp or pasted anywhere
    { const wa = await p.getByRole("dialog").getByRole("link", { name: "WhatsApp" }).getAttribute("href").catch(() => "");
      ok(/register%2F%3Finvite%3D/.test(wa) && /Mytishchi%20Home%20Furnishings/.test(wa) && await p.getByRole("dialog").getByRole("button", { name: "Copy link" }).isVisible(), "after inviting: the link to send on WhatsApp or copy");
      await p.getByRole("dialog").getByRole("button", { name: "Done" }).click(); }
    let s = await st(); const org = Object.values(s.orgs).find((o) => o.email === "info@mytishchihome.ru");
    const mail = s.mails.find((m) => m.to === org.id);
    ok(org && !org.member && mail && mail.href === `/register/?invite=${org.id}`, "invitation e-mailed with a sign-up link");
    await go(`/broker/clients/?id=${org.id}`); await shot("brk-client-invited");
    // a new one-time link is made only when the broker asks for it, not each time the profile opens
    await p.getByRole("button", { name: "Send the link yourself" }).click(); await p.waitForTimeout(300);
    const wa = await p.getByRole("link", { name: "WhatsApp" }).getAttribute("href").catch(() => "");
    ok(await p.getByText("Invited", { exact: true }).isVisible() && wa.includes(encodeURIComponent(`/register/?invite=${org.id}`)), "client profile: invited, their invitation link to send");
    // 2. the client opens the invitation and registers
    await go(`/register/?invite=${org.id}`); await p.waitForTimeout(700);
    await shot("client-register");
    ok(await p.getByText(/Tamozhenny Partner invited you to Sila/).isVisible(), "registration explains the invitation");
    ok(await p.locator("#r-name").inputValue() === "Mytishchi Home Furnishings" && await p.locator("#r-email").inputValue() === "info@mytishchihome.ru", "company name and e-mail pre-filled");
    await p.fill("#r-cr", "CR 448812"); await p.fill("#r-city", "Block 6, Street 1, Mytishchi"); await p.fill("#r-licence", "IL-2026-188410"); await p.fill("#r-customsCode", "148812"); await p.fill("#r-person", "Galina Sokolova"); await p.fill("#r-role", "General manager"); await p.fill("#r-personEmail", "huda@mytishchihome.ru");
    await p.getByRole("button", { name: "Register and start" }).click(); await p.waitForURL(/trade\/partners/); await p.waitForTimeout(800);
    // registering's second step: its papers, then the appointment
    ok(await finishRegistering(p), "the client's papers added and signed");
    s = await st();
    ok(s.orgs[org.id].member && s.orgs[org.id].verified === "pending" && s.people[`p-${org.id.slice(4)}`], "the invited company is completed, not duplicated");
    ok(Object.values(s.orgs).filter((o) => o.email === "info@mytishchihome.ru").length === 1, "one company for the invitation");
    ok(s.notices.some((x) => x.org === "tpartner" && /Mytishchi Home Furnishings registered on Sila/.test(x.title.en)), "broker told the client registered");
    await shot("client-partners");
    ok(/Sila is verifying your company/.test(await p.locator("main").innerText()), "until Sila verifies it, the client signs nothing");
    // 3. Sila admin checks the company and verifies it
    const back = await p.evaluate(() => localStorage.getItem("sila_session"));
    await as("admin", "sila", "p-grigorieva"); await go("/admin/verifications/"); await shot("admin-verif");
    ok(await p.getByText("Mytishchi Home Furnishings").first().isVisible(), "admin sees the new company to check");
    { const card = p.getByText("Mytishchi Home Furnishings").first().locator("xpath=ancestor::*[.//button[normalize-space()='Verify']][1]"); for (let i = 0; i < 12 && await card.getByRole("button", { name: "Checked with the issuer" }).count(); i++) { await card.getByRole("button", { name: "Checked with the issuer" }).first().click(); await p.waitForTimeout(400); } await card.getByRole("button", { name: "Verify", exact: true }).click(); await p.waitForTimeout(300); }
    await p.getByRole("dialog").getByRole("button", { name: "Verify", exact: true }).click(); await p.waitForTimeout(500);
    ok((await st()).orgs[org.id].verified === "verified", "Sila verified the company");
    // then the client signs its broker's appointment
    await p.evaluate((x) => localStorage.setItem("sila_session", x), back); await go("/trade/partners/");
    await p.getByRole("button", { name: "Sign the appointment" }).click(); await sign("Sign appointment");
    s = await st();
    ok(s.mandates.find((m) => m.importer === org.id && m.broker === "tpartner").state === "active", "appointment signed: active");
    // 4. the broker opens the client's first file
    await as("broker", "tpartner", "p-orlov"); await go(`/broker/clients/?id=${org.id}`);
    ok(await p.getByRole("link", { name: "Open a file" }).isVisible(), "broker can open a file for the new client");
    // 5. Sila's reading queue
    await as("admin", "sila", "p-grigorieva"); await go("/admin/reviews/"); await shot("admin-reviews");
    log("REVIEWS:", (await p.locator("main").innerText()).slice(0, 600).replace(/\n+/g, " | "));
    const confirmBtn = p.getByRole("button", { name: /Confirm|Correct|Save/ }).first();
    if (await confirmBtn.count()) { await confirmBtn.click(); await p.waitForTimeout(400); log("REVIEWS AFTER:", (await p.locator("main").innerText()).slice(0, 400).replace(/\n+/g, " | ")); }
    // 6. an officer looks up and scans
    await as("customs", "fts", "p-vasiliev"); await go("/customs/lookup/");
    await p.getByRole("button", { name: "CL-2026-0871" }).click(); await p.waitForTimeout(500); await shot("lookup-invoice");
    log("LOOKUP CL-2026-0871:", (await p.locator("main").innerText()).slice(0, 700).replace(/\n+/g, " | "));
    await p.getByRole("tab", { name: "Scan a QR" }).click(); await p.waitForTimeout(400);
    log("SCAN:", (await p.locator("main").innerText()).slice(0, 500).replace(/\n+/g, " | ")); await shot("lookup-scan");
    // 7. the public verify page, from a document's fingerprint
    s = await st(); const d = Object.values(s.docs).find((x) => x.type === "COO" && x.shipment === "SF-26-0377");
    await p.evaluate(() => localStorage.removeItem("sila_session"));
    await go(`/verify/?fp=${d.fingerprint}`); await shot("verify-good");
    log("VERIFY GOOD:", (await p.locator("main").innerText()).slice(0, 500).replace(/\n+/g, " | "));
    await go(`/verify/?q=${d.number}`); log("VERIFY BY NUMBER:", (await p.locator("main").innerText()).slice(0, 400).replace(/\n+/g, " | "));
    await go(`/verify/?fp=deadbeef${d.fingerprint.slice(8)}`); await shot("verify-bad");
    log("VERIFY BAD:", (await p.locator("main").innerText()).slice(0, 400).replace(/\n+/g, " | "));
  } catch (e) { out.push("ERROR " + e.message.split("\n")[0]); await p.screenshot({ path: `${OUT}/error.png`, fullPage: true }); }
  console.log(out.join("\n"));
  log("page errors:", errs.slice(0, 3).join(" | ") || "none");
  await browser.close(); srv.close();
})();
