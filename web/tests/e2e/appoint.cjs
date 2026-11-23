// Each shipment is its own matter. The importer invites its broker on a new shipment, and another one on a second
// shipment: each waits for its own. Once they register, each shipment's line on the importer's home is confirming its
// broker; it opens the shipment on its broker choice (the client's brokerages listed), and signing hands them that
// shipment, and only that one.
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const { finishRegistering } = require("./registering.cjs");
const { pickGoods, transport, DESKS, CHAIRS } = require("./goods.cjs");
const ROOT = process.env.ROOT || path.resolve(__dirname, "../../out"), OUT = path.join(__dirname, "out", "appoint");
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errs = [];
  const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  p.on("pageerror", (e) => errs.push(e.message));
  const as = (ws, org, person) => p.evaluate((s) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ...s, exp: Date.now() + 36e5 })), { ws, org, person });
  const st = () => p.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
  const sign = async (confirm) => { const d = p.getByLabel("Review and sign"); await d.locator("input[type=checkbox]").check(); await d.getByRole("button", { name: confirm }).click(); await p.waitForTimeout(3300); };
  try {
    await p.goto(B + "/login/"); await p.evaluate(() => { localStorage.clear(); localStorage.setItem("lang", "en"); });
    await as("trade", "gorizont", "p-sokolova");
    // a file opened with the broker invited on the way
    const open = async (supplier, email, goods, broker) => {
      await p.goto(B + "/trade/new/", { waitUntil: "networkidle" });
      const cont = p.getByRole("button", { name: "Continue" });
      await p.getByRole("button", { name: /A new supplier/ }).click();
      await p.fill("#new-name", supplier); await p.fill("#new-email", email); await p.locator("#new-country").selectOption("CN");
      await cont.click(); await pickGoods(p, [goods]); await cont.click();
      await transport(p, "Foshan", { term: /^FOB/, payment: /^Open account/ }); await cont.click();
      await broker();
      await p.getByRole("button", { name: /^Open the file/ }).click(); await p.waitForURL(/trade\/shipment/); await p.waitForTimeout(800);
      return new URL(p.url()).searchParams.get("id");
    };
    const file = await open("Foshan Office Furniture Co.", "sales@foshanoffice.cn", DESKS, async () => {
      await p.getByRole("button", { name: /^Add (my|another) broker/ }).click();
      await p.fill("#ib-name", "Kolpino Clearing"); await p.fill("#ib-email", "ops@kolpino-clearing.example");
    });
    let s = await st();
    const broker = Object.values(s.orgs).find((o) => o.name.en === "Kolpino Clearing");
    ok(s.shipments.find((x) => x.id === file)?.awaitingBroker === broker?.id, "the shipment waits for the invited broker");
    // a second shipment, other goods, its broker chosen on the shipment: another brokerage, invited for it
    const file2 = await open("Ningbo Seating Co.", "sales@ningboseating.cn", CHAIRS, () => p.getByRole("button", { name: /^Choose later/ }).click());
    s = await st();
    ok(s.shipments.find((x) => x.id === file2)?.goods.en !== s.shipments.find((x) => x.id === file)?.goods.en, "each shipment is named from its own goods");
    await p.getByRole("button", { name: "Choose the broker" }).first().click(); await p.waitForTimeout(300);
    const modal = p.getByRole("dialog");
    ok(/Kolpino Clearing/.test(await modal.innerText()), "the shipment's shortlist has the brokerage the client invited before");
    await modal.getByRole("button", { name: /^Add (my|another) broker/ }).click();
    await p.fill("#bm-name", "Pushkino Clearing"); await p.fill("#bm-email", "desk@pushkino-clearing.example");
    await modal.getByRole("button", { name: "Add the broker" }).click(); await p.waitForTimeout(500);
    ok((await modal.getByRole("link", { name: "WhatsApp" }).getAttribute("href")).includes("register%2F%3Finvite%3D") && await modal.getByRole("button", { name: "Copy link" }).isVisible(), "invited from the shipment: its link to send as well");
    await modal.getByRole("button", { name: "Done" }).click(); await p.waitForTimeout(300);
    s = await st();
    const broker2 = Object.values(s.orgs).find((o) => o.name.en === "Pushkino Clearing");
    ok(s.shipments.find((x) => x.id === file2)?.awaitingBroker === broker2?.id, "invited from the second shipment: that shipment waits for them");
    ok(s.shipments.find((x) => x.id === file)?.awaitingBroker === broker.id, "and the first still waits for its own");
    ok(!/confirm the broker/i.test(await p.locator("main").innerText()), "nothing to confirm before they register");
    // both brokerages register from their invitations
    const register = async (id, cr, lic, name, email) => {
      await p.goto(B + `/register/?invite=${id}`, { waitUntil: "networkidle" });
      for (const [f, v] of [["#r-cr", cr], ["#r-licence", lic], ["#r-city", "Block 4, Street 2, Kolpino"], ["#r-person", name], ["#r-personEmail", email]]) await p.fill(f, v);
      await p.getByRole("button", { name: "Register and start" }).click(); await p.waitForTimeout(800);
      // registering's second step: the brokerage's papers
      await finishRegistering(p);
    };
    await register(broker.id, "CR 771020", "CB-2026-771", "Yuri Alekseev", "yousef@kolpino-clearing.example");
    await register(broker2.id, "CR 771021", "CB-2026-772", "Semyon Vasiliev", "salem@pushkino-clearing.example");
    // the importer's home: one line per shipment, to confirm its broker
    await as("trade", "gorizont", "p-sokolova");
    // the appointment on the shipment's documents: the importer signs it in Sila, never uploads it
    await p.goto(B + `/trade/shipment/?id=${file}`, { waitUntil: "networkidle" }); await p.waitForTimeout(600);
    await p.getByRole("tab", { name: /Documents/ }).click(); await p.waitForTimeout(300);
    const mrow = p.locator("li").filter({ has: p.getByRole("button", { name: "Broker appointment", exact: true }) }).first();
    const mtext = await mrow.innerText();
    ok(/Kolpino Clearing is on Sila: sign their appointment/.test(mtext) && await mrow.getByRole("button", { name: "Sign the appointment" }).isVisible() && !/Submit/.test(mtext), `the appointment's line: theirs to sign, nothing to upload (${mtext.replace(/\s+/g, " ").slice(0, 120)})`);
    await mrow.getByRole("button", { name: "Broker appointment", exact: true }).click(); await p.waitForTimeout(300);
    const msheet = await p.getByRole("dialog").innerText();
    ok(/Your step: sign Kolpino Clearing's appointment/.test(msheet) && /They accept or decline this shipment in Sila/.test(msheet) && !(await p.getByRole("dialog").getByRole("button", { name: "Submit" }).count()), "its sheet: sign it, the broker accepts or declines it; no upload");
    await p.screenshot({ path: path.join(OUT, "mandate-sheet.png") });
    await p.keyboard.press("Escape"); await p.waitForTimeout(300);
    // Sila verifies Kolpino Clearing: it sees the invitation as a request waiting for the client's signature, not as a client
    const verifyBroker = async (name) => {
      await as("admin", "sila", "p-grigorieva"); await p.goto(B + "/admin/verifications/", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
      { const card = p.getByText(name).first().locator("xpath=ancestor::*[.//button[normalize-space()='Verify']][1]"); for (let i = 0; i < 12 && await card.getByRole("button", { name: "Checked with the issuer" }).count(); i++) { await card.getByRole("button", { name: "Checked with the issuer" }).first().click(); await p.waitForTimeout(400); } await card.getByRole("button", { name: "Verify", exact: true }).click(); await p.waitForTimeout(300); }
      await p.getByRole("dialog").getByRole("button", { name: "Verify", exact: true }).click(); await p.waitForTimeout(500);
    };
    await verifyBroker("Kolpino Clearing");
    s = await st();
    await as("broker", broker.id, Object.values(s.people).find((x) => x.org === broker.id).id);
    await p.goto(B + "/broker/requests/", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
    const inv = await p.locator("main").innerText();
    ok(/Waiting for the client's signature/.test(inv) && /Gorizont/.test(inv) && !(await p.getByRole("button", { name: "Accept" }).count()), `the broker's requests: the invitation waits for the client's signature, nothing to answer yet (${inv.replace(/\s+/g, " ").slice(0, 200)})`);
    await p.goto(B + "/broker/clients/", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
    ok(!/Gorizont/.test(await p.locator("main").innerText()), "and it isn't a client yet");
    await as("trade", "gorizont", "p-sokolova");
    const home = async () => { await p.goto(B + "/trade/", { waitUntil: "networkidle" }); await p.waitForTimeout(500); };
    await home();
    const row = (f) => p.locator("li").filter({ hasText: `Your turn: confirm the broker for shipment ${f}` }).first();
    ok(await row(file).isVisible() && await row(file2).isVisible(), "home: each shipment has its line to confirm its broker");
    ok(!(await p.getByText("as your customs broker").count()), "home: no line for a broker apart from its shipment");
    ok(!(await p.getByText(/choose the broker for shipment/i).count()), "home: no shipment asks to choose a broker again");
    await p.screenshot({ path: path.join(OUT, "home.png") });
    // the shipment's number opens it
    await row(file).getByText(file, { exact: true }).click(); await p.waitForURL(new RegExp(`id=${file}`)); await p.waitForTimeout(500);
    ok(new URL(p.url()).searchParams.get("id") === file, "the shipment's number on its line opens that shipment");
    await home();
    // confirmed on the second shipment: its broker is chosen already, the signature names that shipment alone
    await row(file2).getByRole("link", { name: /Confirm the broker/ }).click(); await p.waitForURL(new RegExp(file2)); await p.waitForTimeout(800);
    ok(await p.getByRole("heading", { name: `Your turn: confirm the broker for shipment ${file2}` }).isVisible(), "the shipment: confirming its broker is its next step");
    const chooser = p.getByRole("dialog");
    ok(/Pushkino Clearing/.test(await chooser.innerText()) && /Kolpino Clearing/.test(await chooser.innerText()), "the shipment opens on its broker choice, the client's brokerages listed");
    await p.screenshot({ path: path.join(OUT, "file.png") });
    await chooser.getByRole("button", { name: "Sign the appointment" }).click(); await p.waitForTimeout(300);
    const drawer = await p.getByLabel("Review and sign").innerText();
    ok(drawer.includes(file2) && drawer.includes("Pushkino Clearing") && !drawer.includes(file), "the appointment names this shipment and its broker");
    await sign("Sign appointment");
    s = await st();
    ok(!s.shipments.find((x) => x.id === file2)?.broker && s.shipments.find((x) => x.id === file2)?.awaitingBroker === broker2.id
      && s.mandates.find((m) => m.importer === "gorizont" && m.broker === broker2.id)?.state === "requested", "signed: the second shipment waits for its broker's answer");
    const supplier2 = s.shipments.find((x) => x.id === file2).exporter;
    ok(!s.mails.some((m) => m.to === supplier2 && /Details corrected/.test(m.subject.en)), "the supplier isn't told whom the importer chose as broker");
    const toBroker = s.mails.filter((m) => m.to === broker2.id && /asks you|appointed|Details corrected/i.test(m.subject.en));
    ok(toBroker.length === 1 && /asks you to be its customs broker/.test(toBroker[0].subject.en) && (toBroker[0].lines ?? []).some((l) => l.en.includes(file2)), `the broker gets one e-mail for it, naming the shipment (${toBroker.map((m) => m.subject.en).join(" | ")})`);
    await p.reload({ waitUntil: "networkidle" }); await p.waitForTimeout(600);
    ok(await p.getByText("Pushkino Clearing, asked: the file goes to them once they accept").isVisible(), "the shipment: asked, it goes to the broker once they accept");
    await p.getByRole("tab", { name: /Documents/ }).click(); await p.waitForTimeout(300);
    ok(/waiting for Pushkino Clearing to accept/.test(await p.locator("li").filter({ has: p.getByRole("button", { name: "Broker appointment", exact: true }) }).first().innerText()), "its documents: the appointment signed, waiting for the broker to accept");
    await p.getByRole("tab", { name: /Overview/ }).click(); await p.waitForTimeout(300);
    // a party on the shipment opens to its profile
    await p.getByRole("button", { name: "Ningbo Seating Co.", exact: true }).first().click(); await p.waitForTimeout(300);
    const prof = await p.getByRole("dialog").innerText();
    ok(/Supplier/.test(prof) && /Not yet: works from the links Sila e-mails/.test(prof) && /Sila e-mails/.test(prof) && /sales@ningboseating\.cn/.test(prof) && /Change e-mail/.test(prof), "the supplier's profile: its role, not on Sila, the address Sila writes to, to correct");
    // corrected: nothing goes out by itself; asked, the request goes again for this shipment alone
    const sentBefore = (await st()).mails.filter((m) => m.to === supplier2).length;
    await p.getByRole("dialog").getByRole("button", { name: "Change e-mail" }).click(); await p.waitForTimeout(200);
    await p.getByRole("dialog").locator("input[type=email]").fill("orders@ningboseating.cn");
    await p.getByRole("dialog").getByRole("button", { name: "Save" }).click(); await p.waitForTimeout(500);
    ok((await st()).mails.filter((m) => m.to === supplier2).length === sentBefore, "a corrected address sends nothing by itself");
    await p.getByRole("dialog").getByRole("button", { name: "Send the request again" }).click(); await p.waitForTimeout(500);
    const again = (await st()).mails.filter((m) => m.to === supplier2).slice(0, (await st()).mails.filter((m) => m.to === supplier2).length - sentBefore);
    ok(again.length === 1 && again[0].shipment === file2 && again[0].email === "orders@ningboseating.cn", `asked, this shipment's request goes again to the new address (${again.map((m) => `${m.shipment} ${m.email}`).join(", ")})`);
    await p.keyboard.press("Escape"); await p.waitForTimeout(300);
    ok(!s.shipments.find((x) => x.id === file)?.broker && s.shipments.find((x) => x.id === file)?.awaitingBroker === broker.id, "the first still waits for its own");
    // and the first, the same way
    await home();
    await row(file).getByRole("link", { name: /Confirm the broker/ }).click(); await p.waitForURL(new RegExp(file)); await p.waitForTimeout(800);
    await p.getByRole("dialog").getByRole("button", { name: "Sign the appointment" }).click(); await p.waitForTimeout(300); await sign("Sign appointment");
    s = await st();
    ok(s.mandates.filter((m) => m.importer === "gorizont" && [broker.id, broker2.id].includes(m.broker) && m.state === "requested").length === 2, "signed: both appointments wait for the brokers' answers");
    await home();
    ok(!(await p.getByText(/confirm the broker for shipment/i).count()), "nothing left to confirm");
    // Sila verifies the other brokerage: until then it answers nothing
    await verifyBroker("Pushkino Clearing");
    s = await st();
    ok(s.orgs[broker.id].verified === "verified" && s.orgs[broker2.id].verified === "verified", "Sila verified both brokerages");
    // the brokerages answer in their requests
    const personOf = (org) => Object.values(s.people).find((x) => x.org === org).id;
    await as("broker", broker2.id, personOf(broker2.id));
    await p.goto(B + "/broker/", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
    ok(await p.getByText("Gorizont Trading asks you to be its customs broker").first().isVisible(), "the broker's desk: the request to answer");
    await p.goto(B + "/broker/requests/", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
    const req = await p.locator("main").innerText();
    ok(req.includes(file2) && /Office chairs|chairs/i.test(req) && /Ningbo Seating/.test(req), "requests: the appointment with the shipment it was signed for, what it is and from whom");
    await p.screenshot({ path: path.join(OUT, "requests.png") });
    // the shipment in brief, before answering: who, the route, the goods, the documents and who sends each
    await p.getByRole("button", { name: new RegExp(file2) }).first().click(); await p.waitForTimeout(400);
    const brief = await p.getByRole("dialog").innerText();
    ok(/Client\s+Gorizont Trading/.test(brief) && /Supplier\s+Ningbo Seating/.test(brief) && /Route/.test(brief) && /Goods/.test(brief) && /Documents, and who sends them/.test(brief) && /You get them once you accept/.test(brief), `requests: the shipment in brief, from its title (${brief.replace(/\s+/g, " ").slice(0, 160)})`);
    await p.screenshot({ path: path.join(OUT, "request-brief.png") });
    await p.keyboard.press("Escape"); await p.waitForTimeout(300);
    await p.getByRole("button", { name: "Accept" }).click(); await p.waitForTimeout(500);
    s = await st();
    ok(s.mandates.find((m) => m.importer === "gorizont" && m.broker === broker2.id)?.state === "active" && s.shipments.find((x) => x.id === file2)?.broker === broker2.id, "accepted: the appointment is in force and the shipment is theirs");
    ok(s.notices.some((n) => n.org === "gorizont" && /Pushkino Clearing accepted your appointment/.test(n.title.en)), "the client is told");
    await as("broker", broker.id, personOf(broker.id));
    await p.goto(B + "/broker/requests/", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
    await p.getByRole("button", { name: "Decline" }).click(); await p.waitForTimeout(200);
    await p.getByRole("dialog").locator("textarea").fill("No capacity this month");
    await p.getByRole("dialog").getByRole("button", { name: "Decline" }).click(); await p.waitForTimeout(500);
    s = await st();
    ok(s.mandates.find((m) => m.importer === "gorizont" && m.broker === broker.id)?.state === "ended" && !s.shipments.find((x) => x.id === file)?.awaitingBroker, "declined: the appointment ends and the shipment has no broker");
    const told = s.notices.find((n) => n.org === "gorizont" && /Kolpino Clearing declined your appointment/.test(n.title.en));
    ok(!!told && told.body.en.includes(file) && told.body.en.includes("No capacity this month"), "the client is told, with the shipment and the reason");
    await as("trade", "gorizont", "p-sokolova");
    await home();
    ok(await row(file).isVisible() === false && await p.getByText(`Your turn: choose the broker for shipment ${file}`).first().isVisible(), "the client chooses another broker for that shipment");
    // the accepted broker on its shipment opens to its profile
    await p.goto(B + `/trade/shipment/?id=${file2}`, { waitUntil: "networkidle" }); await p.waitForTimeout(600);
    await p.getByRole("button", { name: "Pushkino Clearing", exact: true }).first().click(); await p.waitForTimeout(300);
    const bprof = await p.getByRole("dialog").innerText();
    ok(/Customs broker/.test(bprof) && /Semyon Vasiliev/.test(bprof) && /salem@pushkino-clearing\.example/.test(bprof), "the broker's profile: who Sila e-mails there");
    await p.screenshot({ path: path.join(OUT, "party.png") });
  } catch (e) { ok(false, "ERROR " + e.message); await p.screenshot({ path: path.join(OUT, "error.png") }).catch(() => {}); }
  console.log(out.join("\n")); console.log(errs.length ? "errors: " + errs.join(" | ") : "errors: none");
  await browser.close(); srv.close();
  process.exit(out.some((l) => l.startsWith("FAIL")) ? 1 : 0);
})();
