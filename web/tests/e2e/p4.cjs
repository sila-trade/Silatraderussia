// From the supplier's documents to the declaration, on the demo file with a paper bill of lading: the shipping agent
// issues the delivery order on its link, the broker prepares and the licensed broker approves, Sila's last step.
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"), OUT = "p4";
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".mp4": "video/mp4" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errs = [];
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(B + "/login/"); await p.evaluate(() => localStorage.removeItem("sila_state"));
  const as = async (ws, org, person) => { await p.evaluate(([ws, org, person]) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws, org, person, exp: Date.now() + 36e5 })), [ws, org, person]); };
  const st = () => p.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
  const ship = async () => (await st()).shipments.find((s) => s.id === "SF-26-0412");
  const item = async (type) => (await ship()).checklist.find((i) => i.type === type);
  const sign = async (confirm) => { const d = p.getByLabel("Review and sign"); await d.locator("input[type=checkbox]").check(); await d.getByRole("button", { name: confirm }).click(); await p.waitForTimeout(3300); };
  const shot = async (n, full = true) => { await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/${n}.png`, fullPage: full }); };
  // a row by its own title, as written: another row's note can name it in a sentence ("the packing list says…")
  const rowBtn = (label, name) => p.locator("li", { hasText: new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) }).getByRole("button", { name }).first();
  const up = async (label, btn = /^(Upload|Fix|Submit)$/) => {
    await rowBtn(label, btn).click();
    await p.getByRole("button", { name: /Use an example document/ }).click();
    await p.getByRole("button", { name: "Sign and send into the file" }).click({ timeout: 5000 });
    await sign("Sign and send");
  };
  const card = async () => (await p.locator("section[aria-label='Next step']").innerText()).replace(/\n+/g, " | ");
  const next = (name) => p.locator("section[aria-label='Next step']").getByRole("button", { name });
  const open = async (ws, org, person, url) => { await as(ws, org, person); await p.goto(B + url, { waitUntil: "networkidle" }); await p.reload({ waitUntil: "networkidle" }); };
  try {
    // the ship is two days out; the supplier's documents and the paper bill of lading are in
    await open("trade", "gorizont", "p-sokolova", "/trade/shipment/?id=SF-26-0412");
    await p.getByRole("button", { name: "Change dates" }).click();
    await p.locator("input[type=date]").nth(0).fill(new Date(Date.now() - 10 * 864e5).toISOString().slice(0, 10));
    await p.locator("input[type=date]").nth(1).fill(new Date(Date.now() + 3 * 3600e3 + 2 * 864e5).toISOString().slice(0, 10));
    await p.getByRole("button", { name: "Save the new dates" }).click(); await p.waitForTimeout(400);
    await p.goto(B + "/request/?t=t-0412", { waitUntil: "networkidle" });
    await up("Commercial invoice"); await up("Packing list"); await up("Commercial invoice"); await up("Packing list"); await up("Certificate of origin"); await up("Bill of lading");
    // the EAEU conformity inspection report is on the same request: the supplier owes it too
    ok((await st()).requests.find((r) => r.token === "t-0412").keys.includes("KTIR"), "the supplier's request asks for the inspection report with the rest");
    await up("Technical inspection report");
    ok((await item("KTIR")).state === "checked", "inspection report in");
    // Minpromtorg's certificate of conformity follows in its own system after the declaration: not on Sila's checklist
    ok(!(await item("COC")), "no certificate of conformity on the checklist");
    ok((await item("BL")).state === "checked" && !(await st()).docs[(await item("BL")).doc].ebl, "paper bill of lading in");
    const send = async () => { // what came in reaches the importer first: it sends it on to the parties that use it
      const go = p.locator("section[aria-label='Next step']").getByRole("button", { name: "Send", exact: true });
      if (await go.count()) { await go.first().click(); await p.waitForTimeout(800); }
    };
    await open("trade", "gorizont", "p-sokolova", "/trade/shipment/?id=SF-26-0412"); await send();

    // nothing at the port is copied into Sila: the importer waits on the agent for the delivery order, which it issues
    // once the goods arrive (two days out, it is the next document)
    let c = await card(); console.log("IMPORTER waits:", c);
    ok(/^Next: the delivery order/.test(c) && /Gulf Maritime Agencies issues it into this file when the goods arrive/.test(c) && /original bill of lading/.test(c) && !(await next(/Mark /).count()), "the importer waits on the agent; nothing to mark");
    await open("broker", "tpartner", "p-orlov", "/broker/file/?id=SF-26-0412");
    c = await card(); console.log("BROKER waits:", c);
    ok(!/Pay .* charges|Hand in an original/.test(c) && !(await next(/Mark /).count()), "the broker isn't asked to record charges or originals");

    // the shipping agent's link: the delivery order, and the arrival date it can move
    await p.goto(B + "/request/?t=t-0412-a", { waitUntil: "networkidle" }); await shot("agent-link-before");
    ok(!(await p.locator("li", { hasText: "Arrival notice" }).count()), "the agent isn't asked for an arrival notice");
    const etaBefore = (await ship()).eta;
    await p.locator("input[aria-label='New arrival date']").fill(new Date(new Date(etaBefore).getTime() + 3 * 3600e3 - 864e5).toISOString().slice(0, 10));
    await p.getByRole("button", { name: "Update" }).click(); await p.waitForTimeout(400);
    ok(Math.round((new Date((await ship()).eta) - new Date(etaBefore)) / 864e5) === -1, "the agent moved the arrival a day forward from its link");
    await up("Delivery order");
    ok((await item("DO")).state === "checked", "delivery order in");
    ok((await st()).requests.find((r) => r.token === "t-0412-a").state === "done", "agent's request closed");
    await open("trade", "gorizont", "p-sokolova", "/trade/shipment/?id=SF-26-0412"); await send();

    // declare: prepare, approve; Sila's part ends there
    await open("broker", "tpartner", "p-orlov", "/broker/declaration/?id=SF-26-0412");
    await p.getByRole("button", { name: "Prepare the declaration" }).click(); await p.waitForTimeout(500);
    const goAhead = p.getByRole("alertdialog").getByRole("button", { name: /anyway/ });
    if (await goAhead.count()) { await goAhead.click(); await p.waitForTimeout(500); }
    await p.getByRole("button", { name: "Approve and sign" }).click(); await p.waitForTimeout(500);
    { const d = p.getByLabel("Review and sign"); await d.locator("input[type=checkbox]").check(); await d.getByRole("button", { name: "Approve declaration" }).click(); await p.waitForTimeout(3300); }
    await shot("sheet-approved");
    const s = await ship(); ok(s.declaration.state === "approved" && s.declaration.approvedBy === "p-orlov", "approved by the licensed broker");
    ok(await p.locator("#filed-no").count() === 1 && !(await p.getByRole("button", { name: /Record the (result|release)/ }).count()), "only the customs system's number is asked after the approval");
    await open("trade", "gorizont", "p-sokolova", "/trade/shipment/?id=SF-26-0412");
    c = await card(); console.log("IMPORTER done:", c);
    // (Minpromtorg decides on the lamps in its own system: the card names it instead)
    ok(/^(Declared|Declaration approved)/.test(c) && /Nothing more is needed from you on Sila|decides (on the declaration )?in its own system/.test(c) && !(await next(/./).count()), "declared: nothing more is asked of the importer");
    await shot("importer-done");
    // the overview drops it: Sila's part is done
    await p.goto(B + "/trade/", { waitUntil: "networkidle" });
    ok(!(await p.locator("main").innerText()).includes("LED lamps and lighting fittings"), "the declared file leaves the overview");
  } catch (e) { console.log("ERROR", e.message.split("\n")[0]); await p.screenshot({ path: `${OUT}/error.png`, fullPage: true }); }
  ok(errs.length === 0, `no page errors ${errs.slice(0, 2).join(" | ")}`);
  console.log(out.join("\n"));
  await browser.close(); srv.close();
})();
