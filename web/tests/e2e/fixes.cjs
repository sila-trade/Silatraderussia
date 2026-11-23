// Audit 2 fixes: broker opens a file and invites a client; Sila's e-mails and link opened; messages from everyone on
const { pickGoods, transport, setDates, DESKS } = require("./goods.cjs");
// the link; release only after arrival; correct and cancel a file; suspend a company; add a rule; forwarder link title.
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

  // M1: the broker opens a file for a client
  await as("broker", "tpartner", "p-orlov", "/broker/");
  await p.getByRole("link", { name: "Open a file" }).click(); await p.waitForURL(/broker\/new/); await p.waitForTimeout(700);
  await p.getByRole("button", { name: /Gorizont Trading/ }).click();
  await p.getByRole("button", { name: "Continue" }).click();
  // the supplier is the client's to name: the broker's steps have none
  ok(!(await p.getByRole("button", { name: /Ningbo Everbright/ }).count()), "the broker isn't shown the client's suppliers");
  await pickGoods(p, [DESKS]);
  await p.selectOption("#origin", "CN");
  await p.getByRole("button", { name: "Continue" }).click(); await p.waitForTimeout(300);
  await p.getByRole("button", { name: /^Sea$/ }).click(); await p.waitForTimeout(200);
  // how the client pays is asked once the delivery terms are chosen, and names its supplier
  await p.getByRole("button", { name: /^FOB/ }).first().click(); await p.waitForTimeout(200);
  ok(await p.getByRole("heading", { name: /^How does Gorizont Trading pay its supplier/ }).isVisible(), "the form speaks about the client");
  await transport(p, "Ningbo", { forwarder: "Volga Logistics" });
  ok(await p.getByText("What happens when you open it").isVisible(), "the last step says what happens");
  await p.screenshot({ path: "fixes/0-last-step.png", fullPage: true });
  await p.getByRole("button", { name: /^Open the file$/ }).click(); await p.waitForURL(/broker\/file/); await p.waitForTimeout(800);
  let s = await st();
  const nf = s.shipments[0];
  ok(nf.importer === "gorizont" && nf.broker === "tpartner" && nf.createdBy === "tpartner" && nf.goods.en === "Desks" && nf.exporter === "", `file opened for the client, its supplier left to it (${nf.id})`);
  ok(await p.getByText(/Waiting for Gorizont Trading to name its supplier/).first().isVisible(), "the broker waits for the client to name its supplier");
  ok(s.notices.some((n) => n.org === "gorizont" && /opened a file for you: name your supplier/.test(n.title.en)), "the client is told to name its supplier");
  ok(!s.mails.some((m) => m.to === "ningbo" && m.shipment === nf.id) && s.mails.some((m) => m.to === "severput" && m.shipment === nf.id), "Sila e-mailed the forwarder, not a supplier");
  // the client names its supplier, and the request goes from it
  await as("trade", "gorizont", "p-sokolova", `/trade/shipment/?id=${nf.id}`);
  ok(await p.getByText("Name your supplier").first().isVisible(), "the client's next step: name your supplier");
  await p.getByRole("button", { name: "Name the supplier" }).click(); await p.waitForTimeout(300);
  await p.getByRole("dialog").getByRole("button", { name: /Ningbo Everbright/ }).click();
  await p.getByRole("button", { name: "Name it and send the request" }).click(); await p.waitForTimeout(600);
  s = await st();
  ok(s.shipments.find((x) => x.id === nf.id).exporter === "ningbo" && s.mails.some((m) => m.to === "ningbo" && m.shipment === nf.id), "the supplier is named by the client and e-mailed its request");
  await p.screenshot({ path: "fixes/1b-client-named-supplier.png", fullPage: true });
  const fwReq = s.requests.find((r) => r.shipment === nf.id && r.to === "severput");
  // P1: the forwarder owes the bill of lading first
  await as("admin", "sila", "p-grigorieva", `/request/?t=${fwReq.token}`);
  // (titled for the party that asks, as every link is)
  ok(await p.getByRole("heading", { name: "Documents for Tamozhenny Partner" }).isVisible() && !(await p.getByRole("heading", { name: "The delivery order" }).count()), "forwarder link: titled for its documents, not the delivery order");
  s = await st();
  ok(!!s.requests.find((r) => r.token === fwReq.token).opened, "opening the link is recorded");

  // a new client, invited from the first step of a new file
  await as("broker", "tpartner", "p-orlov", "/broker/new/");
  await p.getByRole("button", { name: /A new client/ }).click();
  await p.fill("#nc-name", "Podolsk Food Stores"); await p.fill("#nc-email", "imports@podolskfood.ru");
  await p.getByRole("button", { name: "Send the invitation" }).click(); await p.waitForTimeout(500);
  ok(await p.getByText(/Once they register and appoint you, open the file for them here/).isVisible(), "a new client is invited from the new file's first step");
  s = await st();
  ok(s.mails.some((m) => m.email === "imports@podolskfood.ru" && /invites you to Sila/.test(m.subject.en)), "Sila e-mailed the new client's invitation");
  await p.screenshot({ path: "fixes/1c-new-client.png", fullPage: true });

  // M1: invite a client
  await as("broker", "tpartner", "p-orlov", "/broker/");
  await p.getByRole("button", { name: "Invite a client" }).click();
  await p.fill("#inv-name", "Volga Home Supplies"); await p.fill("#inv-email", "ops@volgahome.ru");
  await p.getByRole("button", { name: "Send the invitation" }).click(); await p.waitForTimeout(500);
  await p.getByRole("dialog").getByRole("button", { name: "Done" }).click(); await p.waitForTimeout(300);
  ok(await p.getByRole("link", { name: /Volga Home Supplies/ }).getByText(/waiting for them to register and appoint you/).isVisible(), "the invited client waits on the desk");
  s = await st();
  ok(s.mails.some((m) => m.email === "ops@volgahome.ru" && /invites you to Sila/.test(m.subject.en)), "Sila e-mailed the invitation");
  await p.screenshot({ path: "fixes/1-desk.png", fullPage: true });

  // W2: the importer sees Sila's e-mails and whether links were opened
  // (a supplier not on Sila works from its link; one with an account has the request on its desk)
  await as("trade", "yugstroy", "p-akuznetsov", "/trade/shipment/?id=SF-26-0405#documents");
  ok(await p.getByText(/E-mailed by Sila/).first().isVisible() && await p.getByText(/Opened /).first().isVisible(), "requests show Sila's e-mail and opened / not opened");
  await p.screenshot({ path: "fixes/2-requests.png", fullPage: true });
  await as("trade", "gorizont", "p-sokolova", "/trade/shipment/?id=SF-26-0412#documents");
  ok(await p.getByText("On Sila").first().isVisible() && !(await p.getByText(/E-mailed by Sila|Not opened yet/).count()), "a request to a company on Sila is on its desk: no link, nothing e-mailed to open");

  // W3: the broker's message, sent in the shipment's folder in Messages, reaches the supplier's link
  await as("broker", "tpartner", "p-kozlova", "/broker/messages/?file=SF-26-0412");
  await p.getByRole("tab", { name: /Ningbo/ }).click(); await p.waitForTimeout(500);
  await p.locator("textarea").fill("Please add the HS codes on the invoice.");
  await p.getByRole("button", { name: "Send" }).click(); await p.waitForTimeout(400);
  ok((await st()).messages.some((m) => m.from === "tpartner" && m.to === "ningbo" && m.text.en === "Please add the HS codes on the invoice."), "the broker sends the supplier a message from the file");
  await as("admin", "sila", "p-grigorieva", "/request/?t=t-0412");
  ok(await p.getByRole("button", { name: /Tamozhenny Partner/ }).isVisible(), "the link shows the broker as a party to message");
  await p.getByRole("button", { name: /Tamozhenny Partner/ }).click(); await p.waitForTimeout(300);
  ok(await p.getByText("Please add the HS codes on the invoice.").isVisible(), "the broker's message is on the supplier's link");

  // W1: declared before the truck reaches the border (pre-clearance), with the road consignment note still out for
  // correction: the broker may prepare it all the same, and the file records what was open. Approved and signed by the
  // licensed broker, filed, checked by customs; the release, before the truck arrives, asks first
  await as("broker", "tpartner", "p-orlov", "/broker/declaration/?id=SF-26-0389");
  ok(/Still open/.test(await p.locator("main").innerText()) && /road consignment note \(CMR\) was sent back for correction/.test(await p.locator("main").innerText()), "the sheet lists what is still open");
  await p.getByRole("button", { name: "Prepare the declaration" }).click(); await p.waitForTimeout(300);
  await p.getByRole("alertdialog").getByRole("button", { name: "Prepare it anyway" }).click(); await p.waitForTimeout(500);
  { const x = (await st()).shipments.find((y) => y.id === "SF-26-0389");
    ok(x.declaration.state === "draft" && x.wentAhead?.some((w) => w.step === "prepare" && w.by === "p-orlov" && w.open.some((o) => o.code === "correction")) && x.events.some((e) => /^Went ahead with this still open: The road consignment note/.test(e.action.en)),
      "prepared with the note still out for correction, and the file says so"); }
  await p.getByRole("button", { name: "Approve and sign" }).click(); await p.waitForTimeout(500);
  { const d = p.getByLabel("Review and sign"); await d.locator("input[type=checkbox]").check(); await d.getByRole("button", { name: "Approve declaration" }).click(); await p.waitForTimeout(3300); }
  { const x = (await st()).shipments.find((y) => y.id === "SF-26-0389");
    ok(x.declaration.state === "approved" && new Date(x.eta).getTime() > Date.now(), `the dates are declared before the truck arrives (${x.declaration.state}, arrives ${x.eta.slice(0, 10)})`); }
  ok(!(await p.getByRole("button", { name: /Record the (declaration|result|release)/ }).count()), "nothing from the customs system to copy back after the approval");

  // M3: correct the details, then cancel
  await as("trade", "gorizont", "p-sokolova", "/trade/shipment/?id=SF-26-0412");
  await p.getByRole("button", { name: "Correct the details" }).click();
  await pickGoods(p, ["940549900000"]); // other lamps and fittings, added from the EAEU tariff
  ok(await p.locator("#cd-supplier").isEnabled(), "a supplier who hasn't sent anything yet can still be swapped");
  await p.getByRole("button", { name: "Save the corrections" }).click(); await p.waitForTimeout(400);
  s = await st();
  let f12 = s.shipments.find((x) => x.id === "SF-26-0412");
  ok(f12.lines.some((l) => l.hs === "940549900000") && JSON.stringify(f12.events).includes("Details corrected"), `goods corrected from the tariff and recorded (${f12.goods.en})`);
  await p.getByRole("button", { name: "Cancel the file" }).click();
  await p.fill("#cx-why", "Order cancelled by the supplier");
  await p.getByRole("dialog").getByRole("button", { name: "Cancel the file" }).click(); await p.waitForTimeout(500);
  s = await st();
  f12 = s.shipments.find((x) => x.id === "SF-26-0412");
  ok(!!f12.cancelled && s.requests.filter((r) => r.shipment === "SF-26-0412").every((r) => r.state === "done"), "file cancelled, its requests closed");
  ok(await p.getByText(/Cancelled on/).first().isVisible(), "the next step says it was cancelled");
  await as("admin", "sila", "p-grigorieva", "/request/?t=t-0412");
  ok(await p.getByText(/cancelled this shipment/).isVisible(), "the supplier's link says the shipment was cancelled");

  // M6: suspend a company; add a rule
  await as("admin", "sila", "p-grigorieva", "/admin/organisations/");
  await p.locator("tr", { hasText: "Dalprodukt" }).getByRole("button", { name: "Suspend" }).click();
  await p.fill("#o-why", "Commercial registration expired");
  await p.getByRole("dialog").getByRole("button", { name: "Suspend" }).click(); await p.waitForTimeout(400);
  ok(await p.locator("tr", { hasText: "Dalprodukt" }).getByText("Suspended").isVisible(), "company suspended");
  await as("trade", "dalprodukt", "p-slebedev", "/trade/");
  ok(await p.getByText("Your company's account is suspended").isVisible(), "its people see why and can't act");
  await as("admin", "sila", "p-grigorieva", "/admin/organisations/");
  await p.locator("tr", { hasText: "Dalprodukt" }).getByRole("button", { name: "Reinstate" }).click(); await p.waitForTimeout(300);
  s = await st();
  ok(!s.orgs.dalprodukt.suspended, "company reinstated");
  const before = s.rules.length;
  await as("admin", "sila", "p-grigorieva", "/admin/rules/");
  await p.getByRole("button", { name: "Add a rule" }).click();
  await p.fill("#ru-note", "Issued by the exporting country's food authority, dated before loading");
  await p.fill("#ru-source", "Rospotrebnadzor Circular 3/2026");
  await p.getByRole("dialog").getByRole("button", { name: "Add the rule" }).click(); await p.waitForTimeout(400);
  s = await st();
  ok(s.rules.length === before + 1 && s.rules[s.rules.length - 1].active, "rule added and on");

  // phone, Arabic: the new screens fit
  const ph = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); const q = await ph.newPage(); q.on("pageerror", (e) => errors.push(e.message));
  // a page that doesn't send a signed-in visitor on (the sign-in page does, racing the next navigation)
  await q.goto(base + "/verify/");
  for (const [lang, ws, org, person, url] of [["en", "broker", "tpartner", "p-orlov", "/broker/new/"], ["ar", "broker", "tpartner", "p-orlov", "/broker/new/?client=gorizont"], ["ar", "broker", "tpartner", "p-orlov", "/broker/"], ["en", "admin", "sila", "p-grigorieva", "/admin/rules/"], ["ar", "trade", "gorizont", "p-sokolova", "/trade/shipment/?id=SF-26-0377"], ["en", "trade", "gorizont", "p-sokolova", "/request/?t=t-0412"]]) {
    await q.evaluate(([lang, ws, org, person]) => { localStorage.setItem("lang", lang); localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws, org, person, exp: Date.now() + 36e5 })); }, [lang, ws, org, person]);
    await q.goto(base + url); await q.reload(); await q.waitForTimeout(900);
    ok(!(await q.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `phone ${lang} ${url}: no sideways overflow`);
    await q.screenshot({ path: `fixes/ph-${lang}-${url.replace(/[^a-z0-9]+/gi, "_")}.png`, fullPage: true });
  }
  console.log(out.join("\n")); console.log("errors:", errors.length ? errors : "none");
  await browser.close(); srv.close();
})();
