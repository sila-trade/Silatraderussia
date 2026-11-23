// Messages: folders by shipment, a shipment's parties and threads, the client profile, unread counts across workspaces, phone and desktop, en and ar.
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"), OUT = "msg";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".mp4": "video/mp4" };
const srv = http.createServer((req, res) => { let f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errors = [];
  const sess = (ws, org, person) => JSON.stringify({ user: "demo", ws, org, person, exp: Date.now() + 36e5 });
  const start = async (vp, lang, keep) => {
    const ctx = await browser.newContext(vp.width < 500 ? { viewport: vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: vp }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(base + "/login/", { waitUntil: "networkidle" }); await p.evaluate(([l, s, keep]) => { if (!keep) localStorage.removeItem("sila_state"); else localStorage.setItem("sila_state", keep); if (l) localStorage.setItem("lang", l); localStorage.setItem("sila_session", s); }, [lang, sess("broker", "tpartner", "p-orlov"), keep]);
    return { ctx, p };
  };
  const state = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
  const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth > innerWidth);

  let ctx, p;
  try {
  // phone, broker: the folders (one per shipment), then a shipment's conversation with the one who wrote
  ({ ctx, p } = await start({ width: 390, height: 844 }));
  await p.goto(base + "/broker/messages/"); await p.waitForTimeout(900);
  const rows = await p.locator('a[href*="/broker/messages/?file="]').count();
  ok(rows >= 4, `broker messages lists ${rows} folders`);
  ok(!(await overflow(p)), "phone folders: no sideways scroll");
  await p.screenshot({ path: `${OUT}/m1-inbox-phone.png`, fullPage: true });
  let st = await state(p);
  const unreadBefore = st.messages.filter((m) => m.to === "tpartner" && !m.read).length;
  const fromDalprodukt = st.messages.find((m) => m.to === "tpartner" && m.from === "dalprodukt" && !m.read);
  const folder = fromDalprodukt?.shipment ?? "general";
  await p.locator(`a[href*="/broker/messages/?file=${folder}"]`).first().click(); await p.waitForURL(new RegExp(`file=${folder}`)); await p.waitForTimeout(900);
  st = await state(p);
  ok(st.messages.filter((m) => m.to === "tpartner" && m.from === "dalprodukt" && !m.read && (m.shipment ?? "general") === folder).length === 0, "opening the folder opens the unread conversation and marks it read");
  await p.locator("textarea").fill("Thanks Saud. Once the corrected note is in I will prepare the declaration.");
  await p.getByRole("button", { name: "Send" }).click(); await p.waitForTimeout(400);
  st = await state(p);
  const sent = st.messages[st.messages.length - 1];
  ok(sent.from === "tpartner" && sent.to === "dalprodukt" && (sent.shipment ?? "general") === folder && sent.by === "p-orlov" && !sent.read, `send: from the brokerage, to the client, in this shipment's folder (${sent.shipment})`);
  ok(await p.getByText("Thanks Saud. Once").last().isVisible(), "the message shows in the thread");
  ok(!(await overflow(p)), "phone thread: no sideways scroll");
  await p.screenshot({ path: `${OUT}/m2-thread-phone.png` });
  ok(unreadBefore >= 1, `unread for the brokerage at the start (${unreadBefore})`);
  const keep = await p.evaluate(() => localStorage.getItem("sila_state"));
  await ctx.close();

  // desktop, broker: a shipment's messages are its folder in Messages; the shipment links to it
  ({ ctx, p } = await start({ width: 1440, height: 900 }, "", keep));
  await p.goto(base + "/broker/file/?id=SF-26-0412"); await p.waitForTimeout(900);
  ok(!(await p.getByRole("tab", { name: /^Messages/ }).count()), "the shipment has no Messages tab");
  ok(await p.locator('main a[href*="messages/?file=SF-26-0412"]').count() > 0, "the shipment links to its folder in Messages");
  await p.goto(base + "/broker/file/?id=SF-26-0412#messages"); await p.waitForURL(/messages\/\?file=SF-26-0412/); await p.waitForTimeout(900);
  ok(true, "an old link to the shipment's messages opens its folder");
  await p.locator("textarea").fill("Ningbo's invoice is in. The HS code for the panels needs to be the 12-digit tariff code.");
  await p.getByRole("button", { name: "Link a document" }).click(); await p.waitForTimeout(200);
  await p.getByRole("button", { name: /^Commercial invoice$/ }).click(); await p.waitForTimeout(200);
  await p.locator("textarea").focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(400);
  st = await state(p);
  const fm = st.messages[st.messages.length - 1];
  ok(fm.shipment === "SF-26-0412" && fm.type === "INV" && fm.to === "gorizont", "Enter sends in the shipment's folder, about the invoice, to the importer");
  await p.screenshot({ path: `${OUT}/m4-file-desk.png` });
  await p.getByRole("tab", { name: /Ningbo/ }).click(); await p.waitForTimeout(400);
  ok(await p.getByText("Start a conversation with Ningbo").isVisible(), "the folder's parties: switching shows that party's conversation");
  await p.goto(base + "/broker/clients/?id=gorizont"); await p.waitForTimeout(900);
  await p.screenshot({ path: `${OUT}/m5-profile-desk.png`, fullPage: true });
  ok(await p.getByText("invoice is in").last().isVisible(), "the profile shows the conversation across files");
  await p.goto(base + "/broker/"); await p.waitForTimeout(700);
  const keep2 = await p.evaluate(() => localStorage.getItem("sila_state"));
  await ctx.close();

  // the client sees it: trade workspace, unread count by folder, and the conversation
  ({ ctx, p } = await start({ width: 1440, height: 900 }, "", keep2));
  await p.evaluate((s) => localStorage.setItem("sila_session", s), sess("trade", "gorizont", "p-sokolova"));
  await p.goto(base + "/trade/"); await p.waitForTimeout(900);
  st = await state(p);
  const waiting = st.messages.filter((m) => m.to === "gorizont" && !m.read);
  const nav = await p.locator('a[href="/trade/messages"], a[href="/trade/messages/"]').first().innerText();
  ok(new RegExp(`Messages\\s*${waiting.length}`).test(nav.replace(/\n/g, " ")), `trade nav shows ${waiting.length} unread (${nav.replace(/\n/g, " ")})`);
  await p.goto(base + "/trade/messages/"); await p.waitForTimeout(900);
  ok(/\b1\b/.test(await p.locator('a[href*="/trade/messages/?file=SF-26-0412"]').first().innerText()), "the shipment's folder shows its unread count");
  await p.screenshot({ path: `${OUT}/m6-trade-folders.png` });
  for (const f of [...new Set(waiting.map((m) => m.shipment ?? "general"))]) { await p.goto(base + `/trade/messages/?file=${f}&with=tpartner`); await p.waitForTimeout(700); }
  await p.screenshot({ path: `${OUT}/m6-trade-desk.png` });
  st = await state(p);
  ok(st.messages.filter((m) => m.to === "gorizont" && m.from === "tpartner" && !m.read).length === 0, "the client reading each folder clears the count");
  await ctx.close();

  // Arabic, phone: the folders and a shipment's conversation
  ({ ctx, p } = await start({ width: 390, height: 844 }, "ar"));
  await p.goto(base + "/broker/messages/"); await p.waitForTimeout(900);
  ok(!(await overflow(p)), "Arabic phone folders: no sideways scroll");
  await p.goto(base + "/broker/messages/?file=SF-26-0389"); await p.waitForTimeout(900);
  ok(!(await overflow(p)), "Arabic phone conversation: no sideways scroll");
  await p.screenshot({ path: `${OUT}/m7-thread-phone-ar.png` });
  await ctx.close();
  } catch (e) {
    const where = p ? `${p.url()}: ${(await p.locator("body").innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 300)}` : "no page";
    out.push(`ERROR ${e.message.split("\n")[0]} (at ${where})`);
  }

  ok(errors.length === 0, `no page errors ${errors.slice(0, 3).join(" | ")}`);
  console.log(out.join("\n"));
  await browser.close(); srv.close();
})();
