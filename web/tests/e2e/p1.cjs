// P1: the next step, the regrouped checklist and the journey, per role and state, on a phone.
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"), OUT = "p1";
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".mp4": "video/mp4" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errs = [];
  for (const lang of ["", "ar"]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
    const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(B + "/login/"); await p.evaluate((l) => { localStorage.removeItem("sila_state"); if (l) localStorage.setItem("lang", l); }, lang);
    const as = (ws, org, person) => p.evaluate(([ws, org, person]) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws, org, person, exp: Date.now() + 36e5 })), [ws, org, person]);
    const card = async () => (await p.locator('section[aria-label="Next step"], section[aria-label="الخطوة التالية"]').innerText()).replace(/\n/g, " | ");
    const L = lang || "en";
    const shots = [
      ["trade", "gorizont", "p-sokolova", "/trade/shipment/?id=SF-26-0412", "imp-0412"],
      ["trade", "gorizont", "p-sokolova", "/trade/shipment/?id=SF-26-0377", "imp-0377"],
      ["trade", "gorizont", "p-sokolova", "/trade/shipment/?id=SF-26-0361", "imp-0361"],
      ["broker", "tpartner", "p-kozlova", "/broker/file/?id=SF-26-0412", "brk-0412"],
      ["broker", "tpartner", "p-kozlova", "/broker/file/?id=SF-26-0398", "brk-0398-clerk"],
      ["broker", "tpartner", "p-orlov", "/broker/file/?id=SF-26-0398", "brk-0398-licensed"],
      ["broker", "tpartner", "p-orlov", "/broker/file/?id=SF-26-0389", "brk-0389"],
      ["broker", "tpartner", "p-orlov", "/broker/file/?id=SF-26-0405", "brk-0405"],
      ["broker", "tpartner", "p-orlov", "/broker/file/?id=SF-26-0409", "brk-0409"],
    ];
    for (const [ws, org, person, url, name] of shots) {
      await as(ws, org, person); await p.goto(B + url, { waitUntil: "networkidle" }); await p.waitForTimeout(700);
      if (L === "en") out.push(`CARD ${name}: ${await card()}`);
      ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${L} ${name}: no sideways scroll`);
      await p.screenshot({ path: `${OUT}/${name}-${L}.png`, fullPage: true });
    }
    if (L === "en") {
      // a remind from the card turns into "Reminded today"; a message opens the conversation
      await as("broker", "tpartner", "p-orlov"); await p.goto(B + "/broker/file/?id=SF-26-0405", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
      const btn = p.locator('section[aria-label="Next step"] button', { hasText: "Remind" });
      const label = await btn.first().innerText();
      await btn.first().click(); await p.waitForTimeout(500);
      const after = await card();
      ok(/Remind/.test(label) && /Reminded today/.test(after), `remind from the card (${label.trim()} → ${/Reminded today/.test(after) ? "reminded today" : after})`);
      await as("broker", "tpartner", "p-orlov"); await p.goto(B + "/broker/file/?id=SF-26-0389", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
      await p.locator('section[aria-label="Next step"] button', { hasText: "Message" }).click(); await p.waitForTimeout(800);
      ok(/\/broker\/messages\/\?file=SF-26-0389&with=/.test(p.url()), `message from the card opens the shipment's conversation in Messages (${p.url()})`);
      // waiting on a party that works from a link (Izmir has no account; a supplier with one works in it, with no link
      // to share): the link, shared however it already talks
      await as("broker", "tpartner", "p-orlov"); await p.goto(B + "/broker/file/?id=SF-26-0405", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
      await p.locator('section[aria-label="Next step"] button', { hasText: "Share the link" }).click(); await p.waitForTimeout(300);
      { const sec = p.locator('section[aria-label="Next step"]');
        const wa = await sec.getByRole("link", { name: "WhatsApp" }).getAttribute("href"), mail = await sec.getByRole("link", { name: "E-mail" }).getAttribute("href");
        ok(/^https:\/\/wa\.me\/\?text=/.test(wa) && decodeURIComponent(wa).includes("/request/?t=izm-7f3k2") && /Izmir Steel Profiles/.test(decodeURIComponent(wa))
          && /^mailto:/.test(mail) && decodeURIComponent(mail).includes("/request/?t=izm-7f3k2") && await sec.getByRole("button", { name: "Copy link" }).count() === 1,
          "waiting on the supplier: its link goes by copy, WhatsApp or e-mail, from the next step"); }
      // the supplier with an account works in it: the importer waiting on it has no link to share
      await as("trade", "gorizont", "p-sokolova"); await p.goto(B + "/trade/shipment/?id=SF-26-0412", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
      ok(/^Waiting on Ningbo Everbright Lighting/.test(await card()) && await p.locator('section[aria-label="Next step"] button', { hasText: "Share the link" }).count() === 0,
        `waiting on a supplier with an account: no link to share (${(await card()).slice(0, 60)})`);
      await as("broker", "tpartner", "p-orlov"); await p.goto(B + "/broker/file/?id=SF-26-0405#documents", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
      ok(await p.locator("main").getByRole("link", { name: "WhatsApp" }).count() >= 1, "the request on the Documents tab has the same choices, in view");
      // a declared file: Sila's part is done, nothing more is asked
      await as("trade", "gorizont", "p-sokolova"); await p.goto(B + "/trade/shipment/?id=SF-26-0377", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
      // (where agencies decide on the goods, each does so in its own system: the card names them instead)
      ok(/^Declaration approved/.test(await card()) && /Nothing more is needed from you on Sila|decides (on the declaration )?in its own system/.test(await card()), `declared file: nothing more asked of the importer (${(await card()).slice(0, 80)})`);
      // counts: the broker no longer owes delivery orders weeks before arrival
      await as("broker", "tpartner", "p-orlov"); await p.goto(B + "/broker/", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
      out.push("DESK " + (await p.locator("main").innerText()).split("\n").slice(0, 8).join(" | "));
      await as("trade", "gorizont", "p-sokolova"); await p.goto(B + "/trade/", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
      await p.screenshot({ path: `${OUT}/imp-home-en.png`, fullPage: true });
    }
    await ctx.close();
  }
  ok(errs.length === 0, `no page errors ${errs.slice(0, 2).join(" | ")}`);
  console.log(out.join("\n"));
  await browser.close(); srv.close();
})();
