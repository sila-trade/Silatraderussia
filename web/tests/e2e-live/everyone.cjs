// Every kind of party, one import from start to end, from an empty database (parties.cjs brings everyone in). The
// importer's colleague opens a sea file paid by letter of credit, with a supplier and a forwarder abroad, neither on
// Sila. The supplier sends its documents; the forwarder drafts the house bill in Sila, the supplier approves it, and it
// is issued on paper (a credit's bill travels through the banks); the importer asks its bank for the credit through a
// link, the bank uploads it there, and the importer shares the shipping documents with it; the forwarder, as the agent at Saint Petersburg, sends the delivery order; the clerk prepares and the authorised signatory
// signs the declaration, Sila's last step; customs sees it. Each party works on its own screens.
// BASE=http://localhost:8080 node tests/e2e-live/everyone.cjs
const { T, K } = require("./ru.cjs");
const { start } = require("./lib.cjs");
const { parties, PW, handToClerk } = require("./parties.cjs");

const moscowDay = (iso) => (iso ? new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Moscow" }).format(new Date(iso)) : "");

let t;
(async () => {
  t = await start();
  const { B, ok, page, main, signHere, until, signIn, accept, register, papers, day, release, state } = t;
  const { adm, head, desk, officer, brk, clerk, imp, col, brokerOrg } = await parties(t);
  await adm.screenshot({ path: `${t.OUT}/everyone-1-people.png`, fullPage: true });

  // ================================================================ Part 2: the file, and the supplier's documents
  // the colleague opens it: LED panels from China by sea, paid by letter of credit, with a forwarder booked
  const { openOnLink, send } = t;
  await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
  await col.getByRole("button", { name: T(/A new supplier/) }).click();
  await col.fill("#new-name", "Ningbo Brightway Lighting Co., Ltd."); await col.fill("#new-email", "export@brightway.example"); await col.selectOption("#new-country", "CN");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await t.pickGoods(col, ["9405420039"]); // LED luminaires
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^Sea$/) }).click();
  await col.selectOption("#post", "spb");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^FOB/) }).click().catch(() => {});
  await col.getByRole("button", { name: T(/Letter of credit/) }).click();
  // the buyer and seller agreed on a paper bill: everyone works from links
  await col.getByRole("button", { name: T(/^Paper bill of lading/) }).click();
  await col.selectOption("#forwarder", "__new");
  await col.fill("#fwd-name", "Ningbo Ocean Link Logistics"); await col.fill("#fwd-email", "ops@oceanlink.example"); await col.selectOption("#fwd-country", "CN");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^Open the file/) }).click();
  // a broker not yet appointed is signed for as the file opens; one appointed already takes it unsigned (the owner, 7 November)
  if (await col.getByLabel(T("Review and sign")).waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await signHere(col, PW.colleague, /^Sign appointment/);
  await col.waitForURL(/trade\/shipment/, { timeout: 15000 }); await col.waitForTimeout(1500);
  const fileId = new URL(col.url()).searchParams.get("id");
  // the broker takes the shipment on from its requests: each shipment is its to accept or decline
  await t.takeShipment(brk, fileId);
  await t.setDates(col, day(0), day(14));
  // under a credit the supplier is asked for its proforma first; the forwarder, once the credit is in (it sets what it issues)
  const opened = await until(col, (st) => st.shipments.some((x) => x.id === fileId) && st.requests.some((r) => r.shipment === fileId));
  const s0 = opened.shipments.find((x) => x.id === fileId);
  const orgNamed = (n) => Object.values(opened.orgs).find((o) => (o.name.en.startsWith(n) || (o.name.ru ?? "").startsWith(n)));
  const sup = orgNamed("Ningbo Brightway"), fwd = orgNamed("Ningbo Ocean Link");
  let asked = opened;
  const tok = (org) => asked.requests.find((r) => r.shipment === fileId && r.to === org?.id)?.token;
  ok(/^SF-\d{2}-\d{5}$/.test(fileId ?? "") && s0?.payment === "lc" && s0?.checklist.some((i) => i.type === "LC" && i.owner === s0.importer) && s0?.forwarder === fwd?.id, `the colleague opens the file (${fileId}): paid by letter of credit, the credit on the importer's checklist, the forwarder named`);
  ok(!!tok(sup) && !tok(fwd), "the supplier gets its request link for the proforma invoice; the forwarder waits for the credit");
  await col.screenshot({ path: `${t.OUT}/everyone-2-file.png`, fullPage: true });

  // the importer asks its bank for the credit, through a link: Sila e-mails Банк «Санкт-Петербург», which uploads it there
  await t.shareWithBank(col, PW.colleague, fileId, { name: "Банк «Санкт-Петербург»", email: "tradefinance@bspb.example", ask: ["Letter of credit"] });
  // (a bank not on Sila isn't e-mailed by Sila: the importer sends it the link from the file)
  const bankUrl = await t.bankLink(col, fileId, "tradefinance@bspb.example");
  ok(!!bankUrl && !(await t.mailTo("tradefinance@bspb.example")), "the importer has its bank's link to send it; Sila doesn't e-mail a bank that isn't on Sila");
  const bk = await page("bank"); bk.link = bankUrl ? new URL(t.local(bankUrl)).searchParams.get("t") : undefined;
  if (bk.link) await t.creditOnLink(bk, bk.link, "Григорий Громов", { number: "BB-ILC-26-004417", date: day(-2), bank: "ПАО «Банк «Санкт-Петербург»»", currency: "RUB", amount: 1881600, latest: day(10), expiry: day(30),
    calls: ["Commercial invoice", "Packing list", "Certificate of origin", "Bill of lading"] });
  const credited = await until(col, (st) => !!st.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "LC")?.doc);
  const lcDoc = credited.docs[credited.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "LC")?.doc];
  const bank = Object.values(credited.orgs).find((o) => o.kind === "bank" && o.email === "tradefinance@bspb.example");
  ok(lcDoc?.number === "BB-ILC-26-004417" && lcDoc?.total === 1881600 && !!lcDoc?.validUntil && lcDoc?.calls?.length === 4 && lcDoc?.submittedBy === bank?.id, `the bank uploads the credit from its link: ${lcDoc?.number} for ${lcDoc?.currency} ${lcDoc?.total}, the four documents it calls for`);
  await bk.screenshot({ path: `${t.OUT}/everyone-2b-bank.png`, fullPage: true });
  asked = await until(col, (st) => st.requests.some((r) => r.shipment === fileId && r.to === fwd?.id));
  ok(!!tok(sup) && !!tok(fwd), "the credit in, the supplier and the forwarder each have their own request link");

  // the supplier's documents, from its link, signed with its name
  const sp = await page("supplier"); sp.link = tok(sup);
  // a supplier abroad reads its link in English: the language menu offers it beside Russian, which comes first, and the
  // device keeps the choice; back to Russian, the walk goes on as written (tests/e2e-live/ru.cjs)
  {
    const choose = async (from, to) => {
      await sp.getByRole("button", { name: from }).first().click(); await sp.waitForTimeout(300);
      await sp.locator(`[role=listbox] button[lang=${to}]`).click(); await sp.waitForTimeout(800);
    };
    await sp.goto(`${B}/request/?t=${tok(sup)}`); await sp.waitForTimeout(2000);
    const before = await main(sp);
    await choose(/^Язык: Русский$/, "en");
    await sp.reload(); await sp.waitForTimeout(2000);
    const english = await main(sp), lang = await sp.evaluate(() => document.documentElement.lang);
    ok(/Коммерческий инвойс/.test(before) && /Commercial invoice/.test(english) && !/Коммерческий инвойс/.test(english) && lang === "en",
      `the supplier's link opens in Russian; its language menu turns it to English, and the device keeps it (${lang}: ${english.split("\n").slice(0, 6).join(" / ")})`);
    await choose(/^Language: English$/, "ru");
  }
  if (await openOnLink(sp, tok(sup), "Commercial invoice")) {
    await sp.fill("#e-number", "BW-INV-26-0117"); await sp.fill("#e-date", day(0)); await sp.selectOption("#e-currency", "RUB");
    await sp.fill("#l0-desc", "LED panel lights 600x600 mm, 40 W"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "9405420039"); await sp.fill("#l0-qty", "2400"); await sp.fill("#l0-unitPrice", "784");
    if (await sp.locator("#l0-origin").count()) await sp.locator("#l0-origin").selectOption("CN").catch(() => sp.fill("#l0-origin", "CN"));
    await t.certifyOrigin(sp);
    // under a credit, the invoice states it, as the bank will check
    if (await sp.locator("#e-creditRef").count()) await sp.fill("#e-creditRef", "BB-ILC-26-004417");
    // and the terms of delivery the file is opened on (Incoterms 2020)
    await t.terms(sp, "FOB", "Ningbo");
    ok(await send(sp, "Wang Lei", "the invoice"), "the supplier sends the commercial invoice");
  } else ok(false, "the supplier's link has no invoice to upload");
  if (await openOnLink(sp, tok(sup), "Packing list")) {
    await sp.fill("#e-number", "BW-PL-26-0117"); await sp.fill("#e-date", day(0));
    await sp.fill("#l0-desc", "LED panel lights 600x600 mm, 40 W"); await sp.fill("#l0-packages", "240"); await sp.fill("#l0-netKg", "6240"); await sp.fill("#l0-grossKg", "6860");
    ok(await send(sp, "Wang Lei", "the packing list"), "the packing list");
  } else ok(false, "the supplier's link has no packing list to upload");
  if (await openOnLink(sp, tok(sup), "Certificate of origin")) {
    await sp.fill("#e-number", "CCPIT-NB-26-77310"); await sp.selectOption("#e-issuedIn", "CN");
    if (await sp.locator("#e-issuingBody").count()) await sp.fill("#e-issuingBody", "CCPIT Ningbo");
    await sp.fill("#l0-desc", "LED panel lights 600x600 mm, 40 W"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "940542"); await sp.selectOption("#l0-origin", "CN");
    ok(await send(sp, "Wang Lei", "the certificate of origin"), "the certificate of origin");
  } else ok(false, "the supplier's link has no certificate of origin to upload");
  const sent = await until(col, (st) => ["BW-INV-26-0117", "BW-PL-26-0117", "CCPIT-NB-26-77310"].every((n) => Object.values(st.docs).some((d) => d.number === n)));
  const s1 = sent.shipments.find((x) => x.id === fileId);
  ok(["INV", "PL", "COO"].every((ty) => s1.checklist.find((i) => i.type === ty)?.state === "checked"), `the supplier's three documents are in and checked (${s1.checklist.filter((i) => ["INV", "PL", "COO"].includes(i.type)).map((i) => `${i.type} ${i.state}`).join(", ")})`);
  // the broker appointed on the file has what it declares from as it comes in (the owner, 21 December 2026; audit
  // R2-43); customs sees them once the importer releases them
  const brk0 = await until(brk, (st) => ["BW-INV-26-0117", "BW-PL-26-0117"].every((n) => Object.values(st.docs ?? {}).some((d) => d.number === n)));
  ok(["BW-INV-26-0117", "BW-PL-26-0117"].every((n) => Object.values(brk0?.docs ?? {}).some((d) => d.number === n)), "the broker has the invoice and packing list as they come in");
  await release(col, PW.colleague, fileId, [/^Customs/]);
  // (the certificate of origin only the credit calls for goes to the bank alone: the invoice certifies the origin,
  // ТК ЕАЭС ст. 29, Решение Совета ЕЭК № 49 п. 23; manual run M1, D504)
  const forBroker = ["BW-INV-26-0117", "BW-PL-26-0117"];
  const rel1 = await until(brk, (st) => forBroker.every((n) => Object.values(st.docs).some((d) => d.number === n)));
  ok(forBroker.every((n) => Object.values(rel1.docs).some((d) => d.number === n)) && !Object.values(rel1.docs).some((d) => d.number === "CCPIT-NB-26-77310"),
    `the importer's colleague releases them to the broker and customs at Saint Petersburg, signed: the broker sees the invoice and the packing list, with the importer's contract and declaration of conformity, not the certificate of origin only the credit calls for (${Object.values(rel1?.docs ?? {}).map((d) => d.number).filter(Boolean).join(", ")})`);

  // ================================================================ Part 3: the forwarder sends the bill of lading it issued on paper,
  // from its link: to the order of the issuing bank, its agent at Saint Petersburg named for the delivery order
  const fw = await page("forwarder"); fw.link = tok(fwd);
  const bankOf = (await state(col)).shipments.find((x) => x.id === fileId)?.bank;
  if (await openOnLink(fw, tok(fwd), "Bill of lading")) {
    for (const [sel, v] of [["#e-number", "OLKNB2604417"], ["#e-date", day(0)], ["#e-vessel", "MSC AURORA"], ["#e-voyage", "FA642W"], ["#e-container", "OOLU7745121"], ["#e-packages", "240"], ["#e-grossKg", "6860"]]) if (await fw.locator(sel).count()) await fw.fill(sel, v);
    if (await fw.locator("#e-pol").count() && !(await fw.locator("#e-pol").inputValue()).trim()) await t.pickPort(fw, "Ningbo").catch(() => {});
    if (await fw.locator("#e-pod").count()) await fw.selectOption("#e-pod", "spb").catch(() => {});
    if (await fw.locator("#e-consignee").count() && bankOf) await fw.selectOption("#e-consignee", bankOf).catch(() => {});
    if (await fw.locator("#sail-agent").count()) { await fw.selectOption("#sail-agent", "__new"); await fw.fill("#sail-agent-name", "ООО «Оушен Линк Балтик»"); await fw.fill("#sail-agent-email", "do@oceanlink.example"); }
    await fw.screenshot({ path: `${t.OUT}/everyone-3-bl.png`, fullPage: true });
    ok(await send(fw, "Li Ming", "the bill of lading"), "the forwarder sends the bill of lading it issued on paper, signed");
  } else ok(false, `the forwarder's link has no bill of lading: ${(await main(fw)).split("\n").slice(0, 30).join(" / ")}`);
  const issued = await until(col, (st) => { const x = st.shipments.find((y) => y.id === fileId); return x?.checklist.find((i) => i.type === "BL")?.state === "checked" && !!x.originals; }, 30000);
  const s2 = issued.shipments.find((x) => x.id === fileId), bl = issued.docs[s2.checklist.find((i) => i.type === "BL")?.doc];
  ok(bl?.number === "OLKNB2604417" && s2.originals?.how === "bank" && s2.checklist.find((i) => i.type === "BL")?.state === "checked", `the bill of lading is on the file, its originals through the banks (${bl?.number}, originals ${s2.originals?.how})`);

  // ================================================================ Part 4: the documents the credit calls for reach the issuing bank as they come in,
  // and with the last of them they are presented to it in the seller's name: nothing for the importer to send
  await bk.goto("about:blank"); await bk.goto(t.local(bankUrl)); await bk.waitForTimeout(2000);
  const bkText = await main(bk);
  // (the page's title: the importer's name, then the credit; the lead: the originals awaited, the bank's five banking
  // days, c55)
  ok(new RegExp(`:\\s+${T("Letter of credit", { exact: true }).source.slice(1, -1)}`, "i").test(bkText) && T(/The original documents are awaited/).test(bkText) && /BB-ILC-26-004417/.test(bkText) && T(/Presented under the credit/).test(bkText), `the issuing bank has the four documents the credit calls for, presented with the last of them (${bkText.split("\n").slice(0, 40).join(" / ")})`);
  await bk.screenshot({ path: `${t.OUT}/everyone-5-bank.png`, fullPage: true });
  // the bank takes in the originals, finds the presentation complying, and, once the importer has settled, releases the
  // documents to it: the broker declares from them, so the declaration is approved only after this
  {
    await bk.locator("main a").filter({ hasText: T(/^BDS-/) }).first().click(); await bk.waitForTimeout(1800);
    await bk.locator("input[id^=or-]").first().fill("BB-IN-4417");
    await bk.getByRole("button", { name: T(/^Record them received$/) }).first().click();
    await until(bk, (st) => st.bankSets?.some((x) => x.shipment === fileId && x.received?.ref === "BB-IN-4417"));
    await bk.reload(); await bk.waitForTimeout(1800);
    const actOn = async (ref, kind) => {
      // (its decision on the presentation is its own: nothing is chosen for it)
      if (kind === "complying") {
        ok(!(await bk.locator("input[name^=act-]:checked").count()), "the bank's decision on the presentation starts with nothing chosen for it");
        await bk.locator("label").filter({ hasText: T(/^They comply: honour/) }).first().click();
      }
      await bk.locator("input[id^=ref-]").first().fill(ref);
      await bk.getByRole("button", { name: T(/^Review and sign$/) }).first().click();
      await signHere(bk, "Григорий Громов");
      return until(bk, (st) => st.bankSets?.some((x) => x.shipment === fileId && x.acts?.some((a) => a.kind === kind && a.ref === ref)));
    };
    const honoured = await actOn("BB-C-4417", "complying");
    ok(honoured?.bankSets?.some((x) => x.shipment === fileId && x.acts?.some((a) => a.kind === "complying")), "the issuing bank takes in the originals and finds the presentation complying, under its reference");
    await bk.reload(); await bk.waitForTimeout(1800);
    const freed = await actOn("BB-R-4417", "released");
    ok(freed?.bankSets?.some((x) => x.shipment === fileId && x.acts?.some((a) => a.kind === "released")), "settled, the bank releases the documents to the importer, under its reference");
  }

  // ================================================================ Part 5: the importer's papers are its account's
  {
    // (the company's papers are its account's: none is asked on the file)
    const papers = ["CR", "SIG", "AUTH", "EXTRACT"];
    const asked = (await t.state(col)).shipments.find((x) => x.id === fileId)?.checklist.filter((i) => papers.includes(i.type)).map((i) => i.type) ?? [];
    ok(asked.length === 0, `the file asks for none of the company's papers ${asked.join(", ")}`);
  }
  // the bill of lading and the signature authentication, released to the broker and customs
  await release(imp, PW.imp, fileId, [/^Customs/]);
  const rel2 = await until(brk, (st) => Object.values(st.docs).some((d) => d.number === "OLKNB2604417"));
  ok(Object.values(rel2.docs).some((d) => d.number === "OLKNB2604417"), "the importer releases the bill of lading and its own documents to the broker and customs");

  // ================================================================ Part 6: arrival, the agent's charges, the original, the delivery order
  // the agent the forwarder named at Saint Petersburg issues the arrival notice and the delivery order, from its own link
  const named = await until(col, (st) => st.requests.some((r) => r.shipment === fileId && st.orgs[r.to]?.email === "do@oceanlink.example"));
  const agentReq = named.requests.find((r) => r.shipment === fileId && named.orgs[r.to]?.email === "do@oceanlink.example");
  ok(named.shipments.find((x) => x.id === fileId)?.agent === agentReq?.to, "the forwarder's agent at Saint Petersburg is the file's shipping agent, with its own request link");
  // the agent works from its own link, in its own browser
  const ag = await page("agent"); ag.link = agentReq?.token;
  const fwdDoc = async (name, number, extra) => {
    await ag.goto("about:blank"); await ag.goto(`${B}/request/?t=${agentReq?.token}`); await ag.waitForTimeout(1800);
    const row = ag.locator("li").filter({ hasText: T(name)}).getByRole("button", { name: T(/^(Upload|Send a correction)$/) });
    if (!(await row.count())) return ok(false, `the agent's link has no ${name.toLowerCase()} to send: ${(await main(ag)).split("\n").slice(0, 30).join(" / ")}`);
    await row.first().click(); await ag.waitForTimeout(500);
    await ag.locator("input[type=file]").first().setInputFiles(t.file(`${name.replace(/\W+/g, "-")}.pdf`, name)); await ag.waitForTimeout(1500);
    await ag.fill("#e-number", number);
    if (extra) await extra();
    return ok(await send(ag, "Filipp Gusev", name), `the agent sends the ${name.toLowerCase()}, signed`);
  };
  // the vessel berths: the forwarder updates the arrival date on its link, and everyone on the file is told (the
  // delivery order follows the arrival)
  await fw.goto("about:blank"); await fw.goto(`${B}/request/?t=${tok(fwd)}`); await fw.waitForTimeout(1800);
  await fw.getByLabel(T("New arrival date")).fill(day(0));
  await fw.getByRole("button", { name: T(/^Update$/) }).click(); await fw.waitForTimeout(1500);
  const moved = await until(col, (st) => moscowDay(st.shipments.find((x) => x.id === fileId)?.eta) === day(0));
  ok(moscowDay(moved.shipments.find((x) => x.id === fileId)?.eta) === day(0), "the forwarder updates the arrival date: the vessel berths today");
  // FOB: the freight to Russia is part of the customs value, so the forwarder sends its freight invoice from its link
  await fw.goto("about:blank"); await fw.goto(`${B}/request/?t=${tok(fwd)}`); await fw.waitForTimeout(1800);
  { const row = fw.locator("li").filter({ hasText: T("Freight invoice") }).getByRole("button", { name: T(/^(Upload|Send a correction)$/) });
    if (!(await row.count())) ok(false, `the forwarder's link has no freight invoice to send: ${(await main(fw)).split("\n").slice(0, 30).join(" / ")}`);
    else {
      await row.first().click(); await fw.waitForTimeout(500);
      await fw.locator("input[type=file]").first().setInputFiles(t.file("Freight-invoice.pdf", "Freight invoice")); await fw.waitForTimeout(1500);
      await fw.fill("#e-number", "OLK-FI-26-0417");
      if (await fw.locator("#e-issuingBody").count()) await fw.fill("#e-issuingBody", "Ningbo Ocean Link Logistics");
      await fw.selectOption("#e-currency", "RUB");
      await fw.fill("#e-total", "148000");
      ok(await send(fw, "Li Ming", "Freight invoice"), "the forwarder sends its freight invoice, signed (FOB: the freight is part of the customs value)");
    }
  }
  // nothing at the port is copied into Sila: the agent issues the delivery order once its charges are settled
  await fwdDoc("Delivery order", "OLK-DO-26-0417");
  const dod = await until(col, (st) => st.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "DO")?.state === "checked");
  ok(dod.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "DO")?.state === "checked", "the delivery order is in");
  // the importer's next step names what came in; it sends the delivery order on
  await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  ok(T(/Ready to declare/).test(await main(col)), `the importer's next step: send what came in on (${(await main(col)).split("\n").slice(0, 6).join(" / ")})`);
  await release(col, PW.colleague, fileId, [/^Customs/]);

  // ================================================================ Part 7: the clerk prepares, the authorised signatory approves
  // everything the declaration is made from (the conformity certificate's own system holds it, and it isn't on the file)
  const before = (i) => i.type !== "COC";
  const ready = await until(brk, (st) => st.shipments.find((x) => x.id === fileId)?.checklist.filter(before).every((i) => i.state === "checked"), 20000);
  const rs = ready.shipments.find((x) => x.id === fileId);
  ok(rs?.checklist.filter(before).every((i) => i.state === "checked"), `every document the declaration is made from is in and checked (${rs?.checklist.filter((i) => before(i) && i.state !== "checked").map((i) => `${i.type} ${i.state}`).join(", ") || "all"})`);
  await handToClerk(t, brk, fileId);
  await clerk.goto(`${B}/broker/declaration/?id=${fileId}`); await clerk.waitForTimeout(1800);
  const prep = clerk.getByRole("button", { name: T(/Prepare the declaration|Send to an authorised signatory to sign/) });
  if (await prep.count()) { await prep.click(); await clerk.waitForTimeout(1500); }
  // a flag on the file (a sender not yet verified, say) is shown first; the broker goes ahead past it
  { const anyway = clerk.getByRole("button", { name: T(/Send it anyway/) }); if (await anyway.count()) { await anyway.click(); await clerk.waitForTimeout(1500); } }
  await clerk.goto(`${B}/broker/declaration/?id=${fileId}`); await clerk.waitForTimeout(1500);
  const clerkView = await main(clerk);
  ok(T(/Only an authorised signatory approves it/).test(clerkView) && !(await clerk.getByRole("button", { name: T(/^Approve the declaration$/) }).count()), "the clerk prepares the declaration; only an authorised signatory can approve it");
  await brk.goto(`${B}/broker/declaration/?id=${fileId}`); await brk.waitForTimeout(1800);
  await t.approveDeclaration(brk);
  await signHere(brk, PW.broker, /Approve declaration/);
  const appr = await until(brk, (st) => st.shipments.find((x) => x.id === fileId)?.declaration.state === "approved");
  const d1 = appr.shipments.find((x) => x.id === fileId)?.declaration;
  ok(d1?.state === "approved" && d1.preparedBy !== d1.approvedBy, `the authorised signatory approves it, signed (prepared by ${appr.people[d1?.preparedBy]?.name.en}, approved by ${appr.people[d1?.approvedBy]?.name.en})`);
  // Sila's part ends with the approval: the broker files it in the customs system from the sheet; nothing is copied back
  await brk.goto(`${B}/broker/declaration/?id=${fileId}`); await brk.waitForTimeout(1500);
  ok(T(/Approved\. File it in the customs system/).test(await main(brk)) && !(await brk.getByRole("button", { name: T(/Record the (declaration|result|release)/) }).count()), "approved: the broker files it in the customs system from the sheet, nothing to copy back");
  await brk.screenshot({ path: `${t.OUT}/everyone-8-declaration.png`, fullPage: true });

  // ================================================================ Part 8: customs sees the declared file; the importer is done
  for (const [who, label] of [[officer, "the officer at the post"], [desk, "the pre-arrival desk"], [head, "the head of the post"]]) {
    await who.goto(`${B}/customs/pack/?id=${fileId}`); await who.waitForTimeout(2200);
    const pack = await main(who);
    ok((pack.includes(fileId) || T(/Светильник|светильник|LED panel lights|Luminaires/).test(pack)) && T(/Approved/).test(pack), `customs sees the declared file: ${label}`);
  }
  await officer.screenshot({ path: `${t.OUT}/everyone-9-customs.png`, fullPage: true });
  await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  await col.screenshot({ path: `${t.OUT}/everyone-10-done.png`, fullPage: true });
  const fin = await main(col);
  // (the payment under the credit is the banks' to settle)
  ok(T(/Mark the goods released once customs releases them/).test(fin), "declared: its one step left is the importer marking the goods released");
  // filed in the customs system with its number: Sila's part of the file ends there (docs/build/MVP-PLAN.md §1)
  await t.filed(brk, fileId, "10228020/DDMMYY/0000417", imp);

  module.exports.ctx = { adm, head, desk, officer, brk, clerk, imp, col, sp, fw, brokerOrg, sup, fwd, bank, fileId, tok, day, main };
  await t.finish();
})().catch(async (e) => { if (t) { console.log(t.out.join("\n")); } console.log("ERROR " + e.message + ((e.stack ?? "").match(/[\w-]+\.cjs:\d+/) ? ` (at ${(e.stack ?? "").match(/[\w-]+\.cjs:\d+/g).join(" < ")})` : "")); process.exit(1); });
