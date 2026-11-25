// Every kind of party, one food import paid on open account, from an empty database: rice from India by sea. The
// supplier and its forwarder finish sign-up from their links and Sila verifies them, so the bill of lading is issued
// in Sila as an eBL to the importer's order: the supplier hands it over to the importer with its documents, whose broker
// surrenders it to the forwarder for the delivery order. Rospotrebnadzor checks the documents and plans its sample before
// arrival; the authorised signatory approves the declaration, Sila's last step. BASE=http://localhost:8080 node tests/e2e-live/everyone-ebl.cjs
const { start, acceptOrder } = require("./lib.cjs");
const { parties, PW } = require("./parties.cjs");

let t;
(async () => {
  t = await start();
  const { B, ok, page, main, signHere, until, day, openOnLink, send, release, giveChecklist, verifyApp, registerOnLink } = t;
  const { adm, brk, clerk, imp, col, brokerOrg } = await parties(t);

  // ================================================================ the file: rice from India, open account, a forwarder booked
  await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
  await col.getByRole("button", { name: /A new supplier/ }).click();
  await col.fill("#new-name", "Deccan Grain Exports Pvt. Ltd."); await col.fill("#new-email", "exports@deccangrain.example"); await col.selectOption("#new-country", "IN");
  await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
  await t.pickGoods(col, ["1006309809"]); // milled rice
  await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: /^Sea$/ }).click();
  await col.getByRole("button", { name: /^FOB/ }).click().catch(() => {});
  await col.getByRole("button", { name: /open account/i }).click();
  // the buyer and seller agreed on an eBL: whoever it passes through registers on Sila
  await col.getByRole("button", { name: /^Electronic bill of lading/ }).click();
  await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
  await col.selectOption("#post", "spb");
  await col.selectOption("#forwarder", "__new");
  await col.fill("#fwd-name", "Nhava Sheva Cargo Movers"); await col.fill("#fwd-email", "docs@nscargo.example"); await col.selectOption("#fwd-country", "IN");
  await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: /^Open the file/ }).click();
  // a broker not yet appointed is signed for as the file opens; one appointed already takes it unsigned (the owner, 7 November)
  if (await col.getByLabel("Review and sign").waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await signHere(col, PW.colleague, /^Sign appointment/);
  await col.waitForURL(/trade\/shipment/, { timeout: 15000 }); await col.waitForTimeout(1500);
  const fileId = new URL(col.url()).searchParams.get("id");
  // the broker takes the shipment on from its requests: each shipment is its to accept or decline
  await t.takeShipment(brk, fileId);
  await t.setDates(col, day(0), day(5));
  let opened = await until(col, (st) => st.shipments.some((x) => x.id === fileId) && st.requests.some((r) => r.shipment === fileId));
  const s0 = opened.shipments.find((x) => x.id === fileId);
  const orgNamed = (n) => Object.values(opened.orgs).find((o) => o.name.en.startsWith(n));
  const sup = orgNamed("Deccan Grain"), fwd = orgNamed("Nhava Sheva Cargo");
  const tok = (org) => opened.requests.find((r) => r.shipment === fileId && r.to === org?.id)?.token;
  ok(s0?.payment === "open" && s0?.billKind === "ebl" && s0?.forwarder === fwd?.id && !!tok(sup) && !tok(fwd), `the colleague opens the file (${fileId}): rice from India on open account, an eBL agreed, the forwarder named; the supplier asked for its proforma first, the forwarder once it is in`);
  await col.screenshot({ path: `${t.OUT}/ebl-1-file.png`, fullPage: true });

  // ================================================================ the forwarder finishes sign-up from its link; the supplier works from its own
  const FWD_PW = "nhava-cargo-2026-y";
  const claim = async (who, token, name, pw, email) => {
    const p = await page(who); p.link = token;
    await p.goto(`${B}/request/?t=${token}`); await p.waitForTimeout(1800);
    // an account that is optional opens from its line first
    if (!(await p.getByLabel("Your name").count())) { await p.getByRole("button", { name: "Create my account" }).first().click(); await p.waitForTimeout(300); }
    await p.getByLabel("Your name").fill(name);
    await p.getByRole("button", { name: /^(Register|Create my account)$/ }).click(); await p.waitForTimeout(2000);
    ok(/Check your e-mail/.test(await main(p)), `${who} asks for its account from its link; Sila e-mails its contact`);
    // the account is set up from the e-mail, which proves the mailbox: holding the link doesn't
    await p.goto(t.local(await t.mailTo(email))); await p.waitForTimeout(1200);
    await p.fill("#password", pw); await p.fill("#again", pw);
    await p.getByRole("button", { name: /^Accept$/ }).click();
    await t.keycloak(p, email, pw); await p.waitForURL(/\/trade\//, { timeout: 20000 }); await p.waitForTimeout(800);
    // its papers: a foreign company's registry extract, from its own workspace
    await p.goto(`${B}/trade/papers/`); await p.waitForTimeout(1500);
    await p.locator("main li").filter({ hasText: "Trade-registry extract" }).getByRole("button", { name: /^Add$/ }).click(); await p.waitForTimeout(400);
    await p.locator("input[type=file]").first().setInputFiles(t.file(`extract-${name.split(" ")[0]}.pdf`)); await p.waitForTimeout(1500);
    await p.fill("#e-number", `REG-${name.split(" ")[0].toUpperCase()}-2019-4471`);
    if (await p.locator("#e-validUntil").count()) await p.fill("#e-validUntil", day(300));
    await p.getByRole("button", { name: /^Sign and add$/ }).click(); await p.waitForTimeout(400);
    await signHere(p, pw);
    // its own view now, as a company on Sila (not the link's)
    const viaLink = p.link; p.link = undefined;
    const has = await until(p, (st) => st.papers.some((x) => x.type === "EXTRACT" && st.docs[x.doc]?.file));
    ok(has.papers.some((x) => x.type === "EXTRACT" && has.docs[x.doc]?.file), `${who} uploads its registry extract, signed`);
    p.link = viaLink;
    return p;
  };
  // the eBL agreed is issued to the supplier's order: the supplier registers from its link
  // before it does anything on the file, then works in its account (its link opens the file there)
  const SUP_PW = "deccan-grain-2026-z";
  const sp = await page("the supplier");
  await registerOnLink(sp, tok(sup), "Arvind Rao", SUP_PW, sup.email, "the supplier");
  // the deal first (TRADE-FLOWS S3): its proforma invoice, signed in its account; then the forwarder is asked to book
  await t.proformaOnLink(sp, tok(sup), SUP_PW, { number: "DGE-PI-26-0388", desc: "Basmati rice, 1121 sella, 25 kg bags", hs: "1006309809", qty: 38000, unitPrice: 1.12, origin: "IN", bank: "HDFC Bank", bic: "HDFCINBB" });
  opened = await until(col, (st) => st.requests.some((r) => r.shipment === fileId && r.to === fwd?.id));
  ok(!!tok(fwd), "the proforma in, the forwarder is asked for the transport document");
  const fw = await claim("the forwarder", tok(fwd), "Priya Nair", FWD_PW, fwd.email);
  // the supplier gives what Sila verifies a supplier on, from its link: its extract, who signs for it, and the account
  // it is paid to with its bank's letter, signed; then Sila's reviewer decides each application
  // (its link opens the file in its account now: it signs there with its own sign-in)
  ok(await giveChecklist(sp, `/request/?t=${tok(sup)}`, SUP_PW, { registryNo: "U15311MH2009PTC194471", authority: "Registrar of Companies, Mumbai", issued: day(-60),
    signatory: "Arvind Rao", title: "Director", iban: "50200041827316", bank: "HDFC Bank, HDFCINBB" }), "the supplier gives its registry extract, signatory and account in its account, signed");
  await verifyApp(adm, "Deccan Grain Exports Pvt. Ltd.", "Extract: CIN U15311MH2009PTC194471, wholesale of rice", "trader");
  await verifyApp(adm, "Nhava Sheva Cargo Movers", "Extract: REG-NHAVA-2019-4471, freight forwarding");
  const verified = await until(col, (st) => [sup.id, fwd.id].every((id) => st.orgs[id]?.verified === "verified"));
  ok([sup.id, fwd.id].every((id) => verified.orgs[id]?.verified === "verified"), "Sila verifies the supplier and the forwarder, signed");

  // ================================================================ the supplier's documents
  // a member of the supplier's company signs in again at Keycloak; on its link, it types the signer's name
  const sign = async (p, pw) => {
    const sd = p.getByLabel("Review and sign");
    await sd.getByText(/^(Sign in again|Password confirmed at .+|Your full name|Your full name and the code Sila e-mailed)$/).first().waitFor({ timeout: 10000 });
    await signHere(p, (await sd.locator("#sign-name").count()) ? "Arvind Rao" : pw);
  };
  const docOnLink = async (name, fill) => {
    if (!(await openOnLink(sp, tok(sup), name))) return ok(false, `the supplier's link has no ${name.toLowerCase()} to upload`);
    await fill();
    await t.bankIfAsked(sp);
    const b = sp.getByRole("button", { name: /Sign and (send into the file|add)/ });
    if (await b.isDisabled()) return ok(false, `${name}: can't be signed: ${(await sp.locator("[role=dialog]").innerText()).split("\n").slice(-4).join(" / ")}`);
    await b.click(); await sp.waitForTimeout(400); await sign(sp, SUP_PW);
    return ok(true, `the supplier sends the ${name.toLowerCase()}, signed`);
  };
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${tok(sup)}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  const asked = (await sp.locator("li").allInnerTexts()).map((x) => x.split("\n")[0]).filter(Boolean);
  // (no certificate of origin: rice from India needs none, the invoice stating its origin, ТК ЕАЭС ст. 29, Решение
  // Совета ЕЭК № 49 п. 23; графы 31, 35 и 38 ДТ, Решение КТС № 257)
  // (rice is under plant quarantine: the exporting country's phytosanitary certificate, Решение Совета ЕЭК № 157)
  ok(["Commercial invoice", "Phytosanitary certificate"].every((x) => asked.includes(x)) && !asked.includes("Certificate of origin") && !asked.includes("Health certificate"), `the supplier's link asks for its invoice and the phytosanitary certificate, and no certificate of origin (${asked.join(" / ")})`);
  await docOnLink("Commercial invoice", async () => {
    await sp.fill("#e-number", "DGE-INV-26-0388"); await sp.fill("#e-date", day(0)); await sp.selectOption("#e-currency", "USD");
    await sp.fill("#l0-desc", "Basmati rice, 1121 sella, 25 kg bags"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "1006309809"); await sp.fill("#l0-qty", "38000"); await sp.fill("#l0-unitPrice", "1.12");
    if (await sp.locator("#l0-origin").count()) await sp.locator("#l0-origin").selectOption("IN");
    await t.certifyOrigin(sp);
  });
  // (the packing list is asked once the invoice is in, where the invoice doesn't stand for it)
  const plOwed = (await until(col, (st) => st.shipments.find((x) => x.id === fileId)?.checklist.some((i) => i.type === "PL" && i.state !== "checked"), 6000))?.shipments.find((x) => x.id === fileId)?.checklist.some((i) => i.type === "PL" && i.state !== "checked");
  if (plOwed) await docOnLink("Packing list", async () => {
    await sp.fill("#e-number", "DGE-PL-26-0388"); await sp.fill("#e-date", day(0)); await sp.fill("#l0-desc", "Basmati rice, 1121 sella, 25 kg bags");
    await sp.fill("#l0-packages", "1520"); await sp.fill("#l0-netKg", "38000"); await sp.fill("#l0-grossKg", "38456");
    for (const [id, v] of [["#l0-batch", "DGE-B-2609-14"], ["#l0-produced", day(-20)], ["#l0-expires", day(700)]]) if (await sp.locator(id).count()) await sp.fill(id, v);
  });
  // the tariff names Rosselkhoznadzor's plant quarantine for rice: the phytosanitary certificate
  await docOnLink("Phytosanitary certificate", async () => {
    await sp.fill("#e-number", "PQ-MUM-26-77412");
    for (const [id, v] of [["#e-issuingBody", "Plant Quarantine Station, Mumbai"], ["#e-validUntil", day(60)], ["#e-date", day(0)]]) if (await sp.locator(id).count()) await sp.fill(id, v);
  });
  const sent = await until(col, (st) => ["PQ-MUM-26-77412", "DGE-INV-26-0388"].every((n) => Object.values(st.docs).some((d) => d.number === n)));
  const s1 = sent.shipments.find((x) => x.id === fileId);
  ok(["INV", "PHYTO"].every((ty) => s1.checklist.find((i) => i.type === ty)?.state === "checked") && s1.checklist.filter((i) => i.type === "PL").every((i) => i.state === "checked"), `the supplier's documents are in and checked (${s1.checklist.filter((i) => ["INV", "PL", "PHYTO"].includes(i.type)).map((i) => `${i.type} ${i.state}`).join(", ")})`);
  ok(!s1.checklist.some((i) => i.type === "IMPPERMIT"), "and no import permit is asked: Rosselkhoznadzor's permit is for live animals, their genetic material and feed (Положение, п. 6.1)");

  // ================================================================ the forwarder issues the bill of lading in Sila as an eBL
  await fw.goto("about:blank"); await fw.goto(`${B}/request/?t=${tok(fwd)}`); await fw.waitForTimeout(1800);
  // (a forwarder with its account on Sila issues it there)
  await fw.getByRole("link", { name: /^(Issue the bill of lading|Issue it in Sila|Issue the eBL in Sila)$/ }).click(); await fw.waitForURL(/request\/bl|trade\/bl/); await fw.waitForTimeout(1200);
  const blPage = fw.url();
  const fill = fw.getByRole("button", { name: /Fill in the form/ });
  if (await fill.count()) { await fill.click(); await fw.waitForTimeout(500); }
  // a full container of the supplier's own (FCL): not a share of a consolidation
  const shared = fw.locator("label").filter({ hasText: "Part of a shared container" }).locator("input[type=checkbox]");
  if (await shared.count() && await shared.isChecked()) { await shared.uncheck(); await fw.waitForTimeout(300); }
  // the form states no container until someone does: the forwarder adds its own
  if (!(await fw.locator("#bl-c0").count())) { await fw.getByRole("button", { name: "Add a container" }).click().catch(() => {}); await fw.waitForTimeout(300); }
  const blIds = await fw.locator("main input, main select, main textarea").evaluateAll((xs) => xs.map((x) => x.id).filter(Boolean));
  for (const [id, v] of [["#bl-number", "NSCM2609881"], ["#bl-booking", "NSCM-BK-9881"], ["#bl-vessel", "MAERSK KENSINGTON"], ["#bl-voyage", "641W"], ["#bl-p0", "1520"], ["#bl-w0", "38456"], ["#bl-m0", "46.2"], ["#bl-c0", "MRKU5308411"], ["#bl-s0", "IN7781204"]]) if (blIds.includes(id.slice(1))) await fw.fill(id, v); await t.blPort(fw, "Nhava Sheva");
  await fw.getByRole("button", { name: /Send to Deccan Grain/ }).click(); await fw.waitForTimeout(1500);
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${tok(sup)}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  await sp.getByRole("button", { name: "Approve the draft" }).click(); await sp.waitForTimeout(1200);
  await fw.goto("about:blank"); await fw.goto(blPage); await fw.waitForTimeout(1800);
  ok(!(await fw.locator("input[name=bl-kind]").first().isDisabled()), "with both companies verified, the eBL the file asks for can be issued");
  await fw.locator("label").filter({ hasText: "eBL to order" }).click();
  // a forwarder abroad names its agent at Saint Petersburg, who issues the delivery order there
  await fw.selectOption("#bl-agent", "__new"); await fw.fill("#bl-agent-name", "Baltic Gateway Shipping Agencies"); await fw.fill("#bl-agent-email", "do@nevagateway.example");
  const terms = fw.getByText("We accept Sila's eBL terms", { exact: false });
  if (await terms.count()) await terms.first().click();
  await fw.getByRole("button", { name: /Sign and issue/ }).click(); await fw.waitForTimeout(400);
  await sign(fw, FWD_PW);
  const issued = await until(col, (st) => Object.values(st.docs).some((d) => d.ebl && d.number === "NSCM2609881"), 20000);
  const ebl = Object.values(issued.docs).find((d) => d.ebl && d.number === "NSCM2609881");
  ok(ebl?.ebl?.state === "active" && ebl.ebl.holder === sup.id, `the forwarder issues the eBL in Sila, signed; the supplier holds title (${ebl?.ebl?.holder === sup.id ? "supplier" : ebl?.ebl?.holder})`);
  await fw.screenshot({ path: `${t.OUT}/ebl-2-issued.png`, fullPage: true });

  // paid on open account: the supplier endorses the eBL to the importer from its link
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${tok(sup)}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  const sTerms = sp.getByText("We accept Sila's eBL terms", { exact: false });
  if (await sTerms.count()) await sTerms.first().click();
  // (the eBL it holds opens as issued, with what its holder may ask of the issuer: D160)
  { await sp.locator("#ebl").getByRole("button", { name: /^View the eBL$/ }).click(); await sp.waitForTimeout(600);
    const dlg = sp.getByRole("dialog").last();
    ok(/NSCM2609881/.test(await dlg.innerText().catch(() => "")) && await dlg.getByRole("button", { name: /^Ask for an amendment$/ }).count() > 0,
      "the supplier opens the eBL it holds, as issued, and may ask its issuer for an amendment");
    await sp.keyboard.press("Escape"); await sp.waitForTimeout(400); }
  await sp.getByRole("button", { name: /^(Endorse|Hand over) to Baltika/ }).click(); await sp.waitForTimeout(400);
  await sign(sp, SUP_PW);
  const endorsed = await until(col, (st) => Object.values(st.docs).find((d) => d.number === "NSCM2609881")?.ebl?.holder !== sup.id, 20000);
  const e2 = Object.values(endorsed.docs).find((d) => d.number === "NSCM2609881");
  ok(e2?.ebl?.holder === endorsed.shipments.find((x) => x.id === fileId)?.importer && e2.ebl.steps.some((x) => x.kind === "endorsed"), "once paid, the supplier endorses the eBL to the importer, signed: title passes");
  // FOB: the sea freight to Russia is part of the customs value
  await t.freightOnLink(fw, tok(fwd), FWD_PW, { number: "NSCM-FI-26-9881", issuer: "Nhava Sheva Cargo Movers", currency: "USD", total: 1650 });

  // ================================================================ Rospotrebnadzor's desk before arrival; the importer's own; the releases from the agencies' systems
  // what came in, with the importer first: released to the broker, customs and Rospotrebnadzor, signed
  await release(col, PW.colleague, fileId, [/^Customs/]);
  const rel1 = await until(brk, (st) => !st.shipments.find((x) => x.id === fileId)?.checklist.some((i) => i.held));
  ok(!rel1.shipments.find((x) => x.id === fileId)?.checklist.some((i) => i.held), "the importer's colleague releases the supplier's documents and the eBL to the broker, customs and Rospotrebnadzor");
  const submitOwn = async (who, pw, base, name, fill) => {
    await who.goto(`${B}${base}?id=${fileId}#documents`); await who.waitForTimeout(1800);
    const row = who.locator("li").filter({ hasText: name }).getByRole("button", { name: /^(Submit|Send a correction|Upload)$/ });
    if (!(await row.count())) return ok(false, `${name}: no way to submit it on the file (${base})`);
    await row.first().click(); await who.waitForTimeout(500);
    await who.locator("input[type=file]").first().setInputFiles(t.file(`${name.replace(/\W+/g, "-")}.pdf`, name)); await who.waitForTimeout(1500);
    await fill(who);
    return ok(await send(who, pw, name), `${base.startsWith("/broker") ? "the broker" : "the importer"} submits the ${name.toLowerCase()}, signed`);
  };
  // the permit is decided in Rosselkhoznadzor's own system; the importer puts it on the file with its reference
  await submitOwn(col, PW.colleague, "/trade/shipment/", "Import permit (Rosselkhoznadzor)", async (w) => { await w.fill("#e-number", "RSN-PR-26-30417"); for (const [id, v] of [["#e-issuingBody", "Rosselkhoznadzor, plant resources"], ["#e-validUntil", day(30)], ["#e-date", day(0)]]) if (await w.locator(id).count()) await w.fill(id, v); });
  // the importer's own permit goes on to customs
  await release(col, PW.colleague, fileId, [/^Customs/]);


  // ================================================================ arrival: the notice, the charges, the eBL surrendered, the delivery order
  // the agent the forwarder named at Saint Petersburg sends the arrival notice and the delivery order, from its own link
  const named = await until(col, (st) => st.requests.some((r) => r.shipment === fileId && st.orgs[r.to]?.email === "do@nevagateway.example"));
  const agentReq = named.requests.find((r) => r.shipment === fileId && named.orgs[r.to]?.email === "do@nevagateway.example");
  ok(named.shipments.find((x) => x.id === fileId)?.agent === agentReq?.to, "the forwarder's agent at Saint Petersburg is the file's shipping agent, with its own request link");
  const ag = await page("agent");
  // the eBL is surrendered to it for the delivery order: it registers from its link first
  await registerOnLink(ag, agentReq?.token, "Konstantin Vasiliev", "gorizont-gateway-2026-q", "do@nevagateway.example", "the shipping agent");
  const fwdDoc = async (name, number, extra) => {
    await ag.goto("about:blank"); await ag.goto(`${B}/request/?t=${agentReq?.token}`); await ag.waitForTimeout(1800);
    const row = ag.locator("li").filter({ hasText: name }).getByRole("button", { name: /^(Upload|Send a correction)$/ });
    if (!(await row.count())) return ok(false, `the agent's link has no ${name.toLowerCase()} to send: ${(await main(ag)).split("\n").slice(0, 30).join(" / ")}`);
    await row.first().click(); await ag.waitForTimeout(500);
    await ag.locator("input[type=file]").first().setInputFiles(t.file(`${name.replace(/\W+/g, "-")}.pdf`, name)); await ag.waitForTimeout(1500);
    await ag.fill("#e-number", number);
    if (extra) await extra();
    const b = ag.getByRole("button", { name: /Sign and (send into the file|add)/ });
    if (await b.isDisabled()) return ok(false, `${name}: can't be signed: ${(await ag.locator("[role=dialog]").innerText()).split("\n").slice(-4).join(" / ")}`);
    await b.click(); await ag.waitForTimeout(400); await signHere(ag, "gorizont-gateway-2026-q");
    return ok(true, `the agent sends the ${name.toLowerCase()}, signed`);
  };
  // the vessel berths: the forwarder updates the arrival date on its link, and everyone on the file is told (the
  // delivery order, and the eBL surrendered for it, follow the arrival)
  await fw.goto("about:blank"); await fw.goto(`${B}/request/?t=${tok(fwd)}`); await fw.waitForTimeout(1800);
  await fw.getByLabel("New arrival date").fill(day(0));
  await fw.getByRole("button", { name: /^Update$/ }).click(); await fw.waitForTimeout(1500);
  const moscowDay = (iso) => (iso ? new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Moscow" }).format(new Date(iso)) : "");
  const moved = await until(col, (st) => moscowDay(st.shipments.find((x) => x.id === fileId)?.eta) === day(0));
  ok(moscowDay(moved.shipments.find((x) => x.id === fileId)?.eta) === day(0), "the forwarder updates the arrival date: the vessel berths today");
  // the importer holds the eBL: it surrenders it to the agent at Saint Petersburg for the delivery order
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  const surrender = col.getByRole("button", { name: /^Surrender to Baltic Gateway/ });
  await surrender.first().waitFor({ timeout: 10000 }).catch(() => {});
  ok(await surrender.count() > 0, `the importer's next step: surrender the eBL for delivery (${(await main(col)).split("\n").slice(8, 20).join(" / ")})`);
  if (await surrender.count()) { await surrender.first().click(); await col.waitForTimeout(400); await signHere(col, PW.colleague, "Surrender for delivery"); await col.waitForTimeout(1500); }
  const gone = await until(col, (st) => Object.values(st.docs).find((d) => d.number === "NSCM2609881")?.ebl?.state !== "active", 20000);
  const e3 = Object.values(gone.docs).find((d) => d.number === "NSCM2609881");
  ok(e3?.ebl?.state !== "active" && e3?.ebl?.steps.some((x) => x.kind === "surrendered"), `the importer surrenders the eBL to the agent (${e3?.ebl?.state})`);
  ok(await t.acceptSurrender(ag, agentReq?.token, "gorizont-gateway-2026-q"), "the agent accepts the surrender once its charges are settled, signed");
  const taken = await until(col, (st) => Object.values(st.docs).find((d) => d.number === "NSCM2609881")?.ebl?.state === "surrendered", 20000);
  ok(Object.values(taken.docs).find((d) => d.number === "NSCM2609881")?.ebl?.state === "surrendered", "the eBL is surrendered: title ends with the agent");
  await fwdDoc("Delivery order", "NSCM-DO-26-9881");
  const dod = await until(col, (st) => st.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "DO")?.state === "checked");
  ok(dod.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "DO")?.state === "checked", "the delivery order is in: the goods are here");

  // the delivery order and the importer's own, released to the broker and customs
  await release(col, PW.colleague, fileId, [/^Customs/]);
  // ================================================================ the declaration, no duty on rice: Sila's last step
  // everything the declaration is made from; Rospotrebnadzor's release follows it, in Rospotrebnadzor's own system
  const before = (i) => i.type !== "FOOD";
  const ready = await until(brk, (st) => st.shipments.find((x) => x.id === fileId)?.checklist.filter(before).every((i) => i.state === "checked"), 20000);
  const rs = ready.shipments.find((x) => x.id === fileId);
  ok(rs?.checklist.filter(before).every((i) => i.state === "checked"), `every document the declaration is made from is in and checked (${rs?.checklist.filter((i) => before(i) && i.state !== "checked").map((i) => `${i.type} ${i.state}`).join(", ") || "all"})`);
  await clerk.goto(`${B}/broker/declaration/?id=${fileId}`); await clerk.waitForTimeout(1800);
  await clerk.getByRole("button", { name: /Prepare the declaration|Send to an authorised signatory to sign/ }).click().catch(() => {}); await clerk.waitForTimeout(1500);
  // a flag on the file (a sender not yet verified, say) is shown first; the broker goes ahead past it
  { const anyway = clerk.getByRole("button", { name: /Prepare it anyway|Send it anyway/ }); if (await anyway.count()) { await anyway.click(); await clerk.waitForTimeout(1500); } }
  await brk.goto(`${B}/broker/declaration/?id=${fileId}`); await brk.waitForTimeout(1800);
  await brk.getByRole("button", { name: /Approve and sign/ }).click();
  await signHere(brk, PW.broker, /Approve declaration/);
  await until(brk, (st) => st.shipments.find((x) => x.id === fileId)?.declaration.state === "approved");
  await brk.goto(`${B}/broker/declaration/?id=${fileId}`); await brk.waitForTimeout(1500);
  ok(/Sila's duty estimate: (none, as the goods are duty-free|RUB.0\.00)/.test(await main(brk)), "Sila's duty estimate for rice is nil (0% in the EAEU tariff)");
  ok(!(await brk.getByRole("button", { name: /Record the (declaration|result|release)/ }).count()), "approved: the broker files it in the customs system; nothing to copy back");
  await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  await col.screenshot({ path: `${t.OUT}/ebl-4-done.png`, fullPage: true });
  // nothing more of the importer on Sila
  ok(/Mark the goods released once customs releases them/.test(await main(col)), "declared: its one step left is the importer marking the goods released");
  // filed in the customs system with its number: Sila's part of the file ends there (docs/build/MVP-PLAN.md §1)
  await t.filed(brk, fileId, "10216170/111026/0000731", imp);

  await t.finish();
})().catch(async (e) => { if (t) { console.log(t.out.join("\n")); } console.log("ERROR " + e.message); process.exit(1); });
