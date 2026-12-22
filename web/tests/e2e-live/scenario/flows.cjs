// The steps the scenario's files share, each through the screens the party itself uses: opening a file, a party abroad
// finishing sign-up from its link, a document printed (docs.cjs) and sent from a link or from the file, the importer's
// release to the parties, the declaration from the clerk's preparation to the release.
const { T, K, dutyOnSheet } = require("../ru.cjs");
const C = require("./cast.cjs");

function flows(k) {
  const { B, ok, PW, ctx, day, until, signHere, main, go, shot, seen, state, pickGoods, setDates } = k;
  const fileOf = (st, id) => st?.shipments?.find((x) => x.id === id);
  const item = (st, id, type) => fileOf(st, id)?.checklist.find((i) => i.type === type);
  let brokerSeat;

  /** the importer's colleague (or whoever) opens a file through the new-file steps; its id and the parties' links */
  async function openFile(p, f, opts) {
    // (the importer's own new shipment, or its broker's for it: /broker/new/?client=<id>)
    await go(p, opts.url ?? "/trade/new/", 1500);
    // (SHOTS_VIEW: each stage of the form as filled, for the walkthrough films)
    const snap = async (label) => { if (process.env.SHOTS_VIEW) { await p.waitForTimeout(300); await require("../shots.cjs").snap(p, `${opts.tag}: opening — ${label}`); } };
    await snap("start");
    // a supplier already on Sila is chosen by name; anyone else is new, with a link
    const origin = async () => {
      // a EAEU or Arab supplier's country isn't taken for the origin (that origin is a duty-free claim): the importer
      // states where the goods were made, as the pro forma does
      if (await p.locator("#origin").count() && !(await p.locator("#origin").inputValue())) await p.selectOption("#origin", f.lines?.[0]?.origin ?? f.supplier.country);
      // goods made in one country and shipped from another (made in Türkiye, sold from Belarus, where they were released):
      // where they ship from, asked where the two differ
      if (await p.locator("#leaves").count() && !(await p.locator("#leaves").inputValue())) await p.selectOption("#leaves", f.from ?? f.supplier.country);
    };
    if (opts.knownSupplier) await p.getByRole("button", { name: T(new RegExp(esc(f.supplier.name)))}).first().click();
    else {
      await p.getByRole("button", { name: T(/A new supplier/) }).click();
      await p.fill("#new-name", f.supplier.name); await p.fill("#new-email", f.supplier.email); await p.selectOption("#new-country", f.supplier.country);
    }
    await origin();
    await snap("supplier");
    await p.getByRole("button", { name: T(/^Continue/) }).click(); await p.waitForTimeout(400);
    // the goods: their lines in the EAEU tariff, as on the supplier's pro forma (or as the importer knows them)
    await pickGoods(p, opts.codes ?? f.lines.map((l) => l.hs), undefined, { listed: f.listed, device: f.device });
    await origin();
    // a deal in another currency than the rouble: the file's, as the pro forma states it
    if (f.currency && f.currency !== "RUB") { const cur = p.getByRole("combobox", { name: T(/^Currency$/) }); if (await cur.count()) await cur.first().selectOption(f.currency).catch(() => {}); }
    await snap("goods");
    await p.getByRole("button", { name: T(/^Continue/) }).click(); await p.waitForTimeout(400);
    // the deal, as on the pro forma: how the goods travel, the terms, how the supplier is paid (a bank works through the
    // link the importer sends it from the file)
    await p.getByRole("button", { name: T(opts.mode)}).click();
    await p.getByRole("button", { name: T(new RegExp(`^${opts.incoterm}`))}).first().click();
    await p.getByRole("button", { name: T(opts.payment)}).click();
    // a collection is against payment unless the parties agreed acceptance of a draft
    if (opts.collect === "da") await p.getByRole("button", { name: T(/^Against acceptance/) }).click();
    // by sea, the bill of lading the buyer and seller agreed on
    if (opts.bill) await p.getByRole("button", { name: T(opts.bill)}).click();
    // a paper bill no bank holds title through: surrendered at origin (a telex release), as agreed with the supplier
    if (opts.telex) await p.getByRole("button", { name: T(/^Telex release/) }).click();
    // by road, one multimodal bill from origin (by sea to a port abroad, then by truck) instead of the truck's own note
    if (opts.multimodal) await p.getByRole("button", { name: T(/^Multimodal bill of lading/) }).first().click();
    await snap("deal");
    await p.getByRole("button", { name: T(/^Continue/) }).click(); await p.waitForTimeout(400);
    // the transport: where it arrives (by sea, one of two ports) and the forwarder; where it leaves and when come with
    // the booking, set on the file once it is open
    const post = opts.post ?? "spb";
    if (await p.locator(`#post option[value=${post}]`).count()) await p.selectOption("#post", post);
    // the importer names its forwarder only where it books the transport (E and F terms)
    const ownFwd = (await p.locator("#forwarder").count()) > 0;
    if (f.forwarder && ownFwd && opts.knownForwarder) await p.selectOption("#forwarder", { label: f.forwarder.name });
    else if (f.forwarder && ownFwd) {
      await p.selectOption("#forwarder", "__new");
      await p.fill("#fwd-name", f.forwarder.name); await p.fill("#fwd-email", f.forwarder.email); await p.selectOption("#fwd-country", f.forwarder.country);
    }
    // the importer's last step: its broker
    const more = p.getByRole("button", { name: T(/^Continue/) });
    await snap("transport");
    if (await more.count()) { await more.click(); await p.waitForTimeout(400); }
    // documents good to add, not required, that the opener asks for too (the EAEU conformity inspection report)
    for (const name of opts.ask ?? []) {
      const tick = p.getByRole("checkbox", { name: T(new RegExp(name))});
      if (!(await tick.isVisible().catch(() => false))) await p.getByRole("button", { name: T(/^Show$/) }).click().catch(() => {});
      await tick.check();
    }
    await shot(p, `${opts.tag}-new-file-review`);
    await snap("review");
    await p.getByRole("button", { name: T(/^Open the file/) }).click();
    // a broker not yet appointed is signed for as the file opens; one appointed already takes it unsigned (the owner, 7 November)
    if (await p.getByLabel(T("Review and sign")).waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await signHere(p, PW);
    await p.waitForURL(/(trade\/shipment|broker\/file)/, { timeout: 15000 }); await p.waitForTimeout(1500);
    const id = new URL(p.url()).searchParams.get("id");
    await setDates(p, opts.etd.slice(0, 10), opts.eta.slice(0, 10));
    // under a letter of credit the supplier is asked for its proforma first; its forwarder once the credit is in
    const underCredit = /credit/i.test(String(opts.payment));
    let st = await until(p, (s) => s.shipments.some((x) => x.id === id) && s.requests.some((r) => r.shipment === id));
    // the supplier sends its proforma invoice first: it is asked for its shipping documents, and says who carries the goods,
    // once the proforma is in (TRADE-FLOWS S3–S4); paid in advance, the stage sends it itself, with its bank's details
    let theirs;
    // (a request another company sent shows its link blanked: the broker's view of its client's request to the supplier)
    const proTok = st.requests.find((r) => r.shipment === id && [st.orgs[r.to]?.name.en, st.orgs[r.to]?.name.ru].includes(f.supplier?.name))?.token
      || (f.supplier && opts.url?.includes("client=") ? await mailedToken(f.supplier.email, id) : undefined);
    if (proTok && opts.proforma !== false && !/advance/i.test(String(opts.payment))) {
      // (a cast that gives the goods in one line, and no buyer, is printed with the file's own)
      const buyer = st.orgs[fileOf(st, id)?.importer]?.name?.en ?? "The buyer";
      const g = { currency: "RUB", ...f, supplier: { addr: [], ...f.supplier }, incoterm: f.incoterm ?? opts.incoterm, importer: f.importer ?? { name: buyer, addr: ["Russia"] },
        lines: f.lines ?? [{ desc: f.desc ?? f.goods, hs: opts.codes?.[0] ?? f.hs, qty: f.packages ?? 100, unit: "pkg", price: 10, origin: f.supplier.country }] };
      await proforma(await k.page(f.supplier.email), proTok, g, opts.tag);
    }
    // the importer's own forwarder (F terms) is asked for its transport document once the proforma is in: its link is
    // read after it, from the importer's state
    if (f.forwarder && ownFwd && !underCredit && !/advance/i.test(String(opts.payment))) {
      const x = await until(p, (s) => s.requests.some((r) => r.shipment === id && r.token && [s.orgs[r.to]?.name.en, s.orgs[r.to]?.name.ru].includes(f.forwarder.name)), 20000);
      if (x) st = x;
    }
    // a link is its holder's and its sender's: the forwarder the supplier names has its link from the supplier, not the importer
    // (under C and D terms the supplier books the transport; under a credit, once the credit is in, and paid in advance,
    // once the money reached it: then its transport document is asked, and the stage names the forwarder itself)
    const later = underCredit || /advance/i.test(String(opts.payment));
    if (f.forwarder && !ownFwd && !later) ({ st, theirs } = await supplierForwarder(p, id, f, st.requests.find((r) => r.shipment === id && [st.orgs[r.to]?.name.en, st.orgs[r.to]?.name.ru].includes(f.supplier.name))?.token));
    const named = (n) => Object.values(st.orgs).find((o) => [o.name.en, o.name.ru].includes(n));
    const tok = (org) => st.requests.find((r) => r.shipment === id && r.to === org?.id)?.token || theirs?.requests.find((r) => r.shipment === id && r.to === org?.id)?.token;
    const sup = named(f.supplier.name), fwd = f.forwarder ? named(f.forwarder.name) : undefined;
    // the broker the importer asked to clear it answers next: accepted, the file is the broker's too, and goes on to
    // customs and the agencies as consented
    // (the seat is opened again once a file's windows are closed: the matrix closes each file's, the broker's among them)
    if (fileOf(st, id)?.awaitingBroker) { if (!brokerSeat || brokerSeat.isClosed()) brokerSeat = await k.as(C.BROKER.personEmail, /\/broker\//); await brokerAccepts(brokerSeat, id); }
    return { id, st, s: fileOf(st, id), sup, fwd, supTok: tok(sup), fwdTok: tok(fwd), tok };
  }

  /** the supplier books the transport (C and D terms): it names its forwarder from the transport document's row on its
   * link, with the forwarder's e-mail; the forwarder's link comes from the supplier */
  async function supplierForwarder(p, id, f, supTok) {
    // (a file the broker runs for a client off Sila asks the supplier in the client's name: its link is in the e-mail only)
    if (!supTok) supTok = await mailedToken(f.supplier.email, id);
    const sp = await k.page(f.supplier.email); sp.link = supTok;
    await viaLink(sp, supTok, f.supplier.email);
    await sp.getByRole("button", { name: T("Your forwarder") }).first().click();
    await sp.getByLabel(T("Forwarder's company name")).fill(f.forwarder.name); await sp.getByLabel(T("Its e-mail")).fill(f.forwarder.email);
    await sp.selectOption("#who-forwarder-country", f.forwarder.country ?? f.supplier.country);
    await sp.getByRole("button", { name: T(/^Ask (the shipping line|your forwarder|the owners or their agent) to (issue it in Sila|send it)$/) }).click(); await sp.waitForTimeout(1500);
    const st = await until(p, (s) => s.requests.some((r) => r.shipment === id && [s.orgs[r.to]?.name.en, s.orgs[r.to]?.name.ru].includes(f.forwarder.name)));
    const theirs = await until(sp, (s) => s.requests.filter((r) => r.shipment === id && r.token).length >= 2, 30000);
    ok(st.requests.some((r) => r.shipment === id && [st.orgs[r.to]?.name.en, st.orgs[r.to]?.name.ru].includes(f.forwarder.name)), `${f.supplier.name} books the transport: it names its forwarder, ${f.forwarder.name}, from its link`);
    const fwd = Object.values(st.orgs).find((o) => [o.name.en, o.name.ru].includes(f.forwarder.name));
    return { st, theirs, fwdTok: theirs?.requests.find((r) => r.shipment === id && r.to === fwd?.id)?.token ?? st.requests.find((r) => r.shipment === id && r.to === fwd?.id)?.token };
  }

  /** a party's link where only the e-mail carries it (a file the broker runs for a client off Sila) */
  async function mailedToken(email, id) {
    if (typeof k.mail !== "function") return undefined;
    // (the outbox sends a moment after the act: up to a minute)
    for (let i = 0; i < 3; i++) {
      const t = ((await k.mail(email, undefined, new RegExp(id)).catch(() => null))?.links ?? []).map((u) => { try { return new URL(u).searchParams.get("t"); } catch { return null; } }).find(Boolean);
      if (t) return t;
    }
    return undefined;
  }

  const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  /** the supplier's proforma invoice, from its link: the goods, the price, the Incoterm and the payment term */
  async function proforma(sp, token, f, tag) {
    const no = `PI-${tag.toUpperCase()}-2026`;
    return onLink(sp, token, "Proforma invoice", await k.pdf(`${tag}-proforma.pdf`, { ...C.invoice(f, { number: no, date: day(-7), payment: "As agreed on the order" }), title: "Proforma invoice" }),
      async (p) => {
        await invoiceFields(f, no, day(-7))(p);
        // a proforma states the seller's bank: the buyer pays, or the credit is advised, through it
        const b = f.supplier.bank ?? { name: `${f.supplier.name} bankers`, bic: "BANKXXYY", account: "" };
        for (const [sel, v] of [["#e-payBank", b.name], ["#e-payBic", b.bic], ["#e-payAccount", b.account]]) if (v && await p.locator(sel).count()) await p.fill(sel, v);
      }, f.supplier.contact, f.supplier.email);
  }

  /** open a party's request link; a company with its account on Sila signs in there and the link opens the file in it */
  async function viaLink(p, token, email) {
    await go(p, `/request/?t=${token}`);
    const signIn = p.getByRole("link", { name: T("Sign in") });
    if (T(/Open it in your Sila account/).test(await main(p)) && await signIn.count()) {
      await signIn.first().click(); await k.keycloak(p, email, PW);
      await p.waitForURL(/\/trade\/shipment\//, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1500);
    }
    await acceptOrder(p);
  }
  /** the supplier accepts the importer's order the first time it opens the file, before anything else on it */
  async function acceptOrder(p) {
    const accept = p.getByRole("button", { name: T(/^Accept the order$/) });
    // (the link's page renders after it loads: the order, where there is one, shows within moments)
    await accept.first().waitFor({ timeout: 6000 }).catch(() => {});
    if (!(await accept.count())) return;
    await accept.first().click(); await p.waitForTimeout(1500);
    ok(!(await accept.count()), "the supplier accepts the importer's order on its first visit to the file");
  }

  /** a party abroad finishes sign-up from its request link, signs in, and uploads its registry extract */
  async function claim(token, who, extract) {
    const p = await k.page(who.email); p.link = token;
    await go(p, `/request/?t=${token}`);
    // an account that is optional opens from its line first (the link's screen loads first)
    await p.getByLabel(T("Your name")).or(p.getByRole("button", { name: T("Create my account") })).first().waitFor({ timeout: 15000 }).catch(() => {});
    if (!(await p.getByLabel(T("Your name")).count())) { await p.getByRole("button", { name: T("Create my account") }).first().click(); await p.waitForTimeout(300); }
    await p.getByLabel(T("Your name")).fill(who.contact);
    await shot(p, `claim-${who.name.split(" ")[0]}`);
    await p.getByRole("button", { name: T(/^(Register|Create my account)$/) }).click(); await p.waitForTimeout(2000);
    ok(T(/Check your e-mail/).test(await main(p)), `${who.name} asks for its account from its link; Sila e-mails its contact`);
    // the account is set up from the e-mail, which proves the mailbox: holding the link doesn't
    const m = await k.mail(who.email, /account/i);
    ok(!!m?.link, `Sila e-mails ${who.name}'s contact the link that sets up its account (${m?.subject ?? "none"})`);
    await k.go(p, m.link, 1500);
    await p.fill("#password", PW); await p.fill("#again", PW);
    await p.getByRole("button", { name: T(/^Accept$/) }).click();
    await k.keycloak(p, who.email, PW); await p.waitForURL(/\/trade\//, { timeout: 20000 }); await p.waitForTimeout(800);
    // a supplier verifies itself through its checklist on the link instead of an extract on its papers
    if (!extract) { await go(p, `/request/?t=${token}`); return p; }
    await go(p, "/trade/papers/", 1500);
    await p.locator("main li").filter({ hasText: T("Trade-registry extract") }).getByRole("button", { name: T(/^Add$/) }).click(); await p.waitForTimeout(400);
    const spec = C.certificate(null, { title: extract.title, number: extract.number, date: extract.date, issuer: extract.issuer, issuerColor: "#334155",
      lines: [extract.place], text: `${who.name}, ${who.addr.join(", ")}, is registered under number ${extract.number}${extract.activity ? `, for ${extract.activity}` : ""}. Directors: ${who.contact}.`,
      table: { cols: [["Registered name", "l"], ["Number", "l"], ["Status", "l"]], rows: [[who.name, extract.number, "Active"]] } });
    await p.locator("input[type=file]").first().setInputFiles(await k.pdf(`extract-${who.name.split(" ")[0]}.pdf`, spec)); await p.waitForTimeout(1500);
    await p.fill("#e-number", extract.number);
    if (await p.locator("#e-issuingBody").count()) await p.fill("#e-issuingBody", extract.issuer);
    if (await p.locator("#e-validUntil").count()) await p.fill("#e-validUntil", day(330));
    await p.getByRole("button", { name: T(/^Sign and add$/) }).click(); await p.waitForTimeout(400);
    await signHere(p, PW);
    const viaLink = p.link; p.link = undefined;
    const has = await until(p, (st) => st.papers.some((x) => x.type === "EXTRACT" && st.docs[x.doc]?.file));
    ok(has.papers.some((x) => x.type === "EXTRACT" && has.docs[x.doc]?.file), `${who.name} uploads its registry extract from its own workspace, signed`);
    p.link = viaLink;
    return p;
  }

  /** the signing step: a member signs in again at Keycloak; someone on a link types their name */
  async function sign(p, typed) {
    const sd = p.getByLabel(T("Review and sign"));
    await sd.getByText(T(/^(Sign in again|Password confirmed at .+|Code confirmed at .+|Your full name|Your full name and the code Sila e-mailed)$/)).first().waitFor({ timeout: 10000 });
    await signHere(p, (await sd.locator("#sign-name").count()) ? typed : PW);
  }

  /** once a document is in, the row that asked for it stops asking */
  async function gone(p, row, before, ms = 15000) {
    const end = Date.now() + ms;
    while (Date.now() < end) { if ((await row.count()) < before) return true; await p.waitForTimeout(500); }
    return false;
  }

  /** the seller's bank, where the document asks it and the suite left it empty (the commercial invoice on open account,
   * the proforma paid in advance or under a credit: asksBank in components/sila/entry.tsx) */
  async function bankIfAsked(p) {
    for (const [id, v] of [["#e-payBank", "Bank of China, Zhongshan Branch"], ["#e-payBic", "BKCHCNBJ45A"], ["#e-payAccount", "7182 5560 3301 4497"]])
      if (await p.locator(id).count() && !(await p.locator(id).inputValue())) await p.fill(id, v);
  }

  /** a document on a request link: choose it, attach the printed PDF, state what it says, sign and send */
  async function onLink(p, token, name, pdf, fill, signer, email) {
    // (signing on a link asks the code Sila e-mails the company, read from this link's own state; a company with its
    // account on Sila signs in from the link, and the file opens in its account)
    p.link = token; await go(p, `/request/?t=${token}`);
    if (email && T(/Open it in your Sila account/).test(await main(p))) {
      const si = p.getByRole("link", { name: T("Sign in") });
      if (await si.count()) { await si.first().click(); await k.keycloak(p, email, PW); await p.waitForURL(/\/trade\/shipment\//, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1500); }
    }
    await acceptOrder(p);
    // (a party with its account on Sila is taken from its link to the file in its account, where the row says Submit)
    const row = p.locator("li").filter({ hasText: T(name)}).getByRole("button", { name: T(/^(Upload|Submit|Send a correction|Fix)$/) });
    if (!(await row.count())) return ok(false, `the link has no ${name.toLowerCase()} to send: ${await seen(p)}`);
    await row.first().click(); await p.waitForTimeout(500);
    await p.locator("input[type=file]").first().setInputFiles(pdf); await p.waitForTimeout(1500);
    await fill(p);
    await bankIfAsked(p);
    const b = p.getByRole("button", { name: T(/Sign and (send into the file|add)/) });
    if (await b.isDisabled()) return ok(false, `${name}: can't be signed: ${(await p.locator("[role=dialog]").innerText()).split("\n").slice(-5).join(" / ")}`);
    const before = await row.count();
    await b.click(); await p.waitForTimeout(400);
    await sign(p, signer);
    return ok(await gone(p, row, before), `${name} sent from the link, signed${(await row.count()) >= before ? `: the link still asks for it: ${await seen(p)}` : ""}`);
  }

  /** a document the party owes, from the file in its own workspace */
  async function onFile(p, base, id, name, pdf, fill, label) {
    await go(p, `${base}?id=${id}#documents`);
    const row = p.locator("li").filter({ hasText: T(name)}).getByRole("button", { name: T(/^(Submit|Send a correction|Upload)$/) });
    if (!(await row.count())) return ok(false, `${name}: no way to submit it on ${id} (${base}): ${(await p.locator("main li").allInnerTexts()).map((x) => x.split("\n")[0]).slice(0, 30).join(" / ")}`);
    await row.first().click(); await p.waitForTimeout(500);
    await p.locator("input[type=file]").first().setInputFiles(pdf); await p.waitForTimeout(1500);
    await fill(p);
    await bankIfAsked(p);
    const b = p.getByRole("button", { name: T(/Sign and (send into the file|add)/) });
    if (await b.isDisabled()) return ok(false, `${name}: can't be signed: ${(await p.locator("[role=dialog]").innerText()).split("\n").slice(-5).join(" / ")}`);
    const before = await row.count();
    await b.click(); await p.waitForTimeout(400);
    await signHere(p, PW);
    return ok(await gone(p, row, before), `${label ?? "it"} submits the ${name.toLowerCase()}, signed${(await row.count()) >= before ? `: the file still asks for it: ${await seen(p)}` : ""}`);
  }

  /** a certificate's fields: number, issuer, validity, date */
  const certFields = (number, issuer, valid, date) => async (p) => {
    await p.fill("#e-number", number);
    for (const [id, v] of [["#e-issuingBody", issuer], ["#e-validUntil", valid], ["#e-date", date]]) if (v && await p.locator(id).count()) await p.fill(id, v);
  };

  /** an invoice's fields, line by line */
  const invoiceFields = (f, number, date, currency) => async (p) => {
    await p.fill("#e-number", number); await p.fill("#e-date", date);
    if (await p.locator("#e-currency").count()) await p.locator("#e-currency").selectOption(currency ?? f.currency);
    if (await p.locator("#e-incoterm").count()) { const [rule, ...at] = f.incoterm.split(" "); await p.selectOption("#e-incoterm-rule", rule); await p.fill("#e-incoterm", at.join(" ")); }
    for (let i = 0; i < f.lines.length; i++) {
      if (i > 0 && !(await p.locator(`#l${i}-desc`).count())) await p.getByRole("button", { name: T(/Add a line/) }).click();
      const l = f.lines[i];
      await p.fill(`#l${i}-desc`, l.desc); if (await p.locator(`#l${i}-hs`).count()) await p.fill(`#l${i}-hs`, l.hs); await p.fill(`#l${i}-qty`, String(l.qty)); await p.fill(`#l${i}-unitPrice`, String(l.price));
      if (l.unit && (await p.locator(`#l${i}-unit`).count())) await p.fill(`#l${i}-unit`, l.unit);
      if (l.model && (await p.locator(`#l${i}-model`).count())) await p.fill(`#l${i}-model`, l.model);
      if (await p.locator(`#l${i}-origin`).count()) await p.locator(`#l${i}-origin`).selectOption(l.origin).catch(() => {});
    }
  };
  /** the certificate of origin's goods lines, as it lists them */
  const originLines = (f) => async (p) => {
    for (let i = 0; i < f.lines.length; i++) {
      const l = f.lines[i];
      if (i > 0 && !(await p.locator(`#l${i}-desc`).count())) await p.getByRole("button", { name: T(/Add a line/) }).click();
      await p.fill(`#l${i}-desc`, l.desc); if (await p.locator(`#l${i}-hs`).count()) await p.fill(`#l${i}-hs`, l.hs.slice(0, 6));
      if (await p.locator(`#l${i}-origin`).count()) await p.locator(`#l${i}-origin`).selectOption(l.origin);
    }
  };
  const packingFields = (f, number, date) => async (p) => {
    await p.fill("#e-number", number); await p.fill("#e-date", date);
    for (let i = 0; i < f.lines.length; i++) {
      const l = f.lines[i];
      if (i > 0 && !(await p.locator(`#l${i}-desc`).count())) await p.getByRole("button", { name: T(/Add a line/) }).click();
      await p.fill(`#l${i}-desc`, l.desc);
      await p.fill(`#l${i}-packages`, String(l.packages)); await p.fill(`#l${i}-netKg`, String(l.net)); await p.fill(`#l${i}-grossKg`, String(l.gross));
      for (const [id, v] of [[`#l${i}-batch`, l.batch], [`#l${i}-produced`, l.produced], [`#l${i}-expires`, l.expires]]) if (v && await p.locator(id).count()) await p.fill(id, v);
    }
  };

  /** the broker accepts a shipment its client asked it to clear (Requests): the file is the broker's from then on, and
   * the customs and agencies it was consented for see it */
  async function brokerAccepts(p, id) {
    await go(p, "/broker/requests/", 1500);
    // the broker finds the shipment by its number: the list is paged, and a busy desk's runs to more than one page
    // (stage 6 after the matrix: the request was on the second of 17)
    const box = p.getByPlaceholder(T("Search by file, goods or company"));
    await box.first().waitFor({ timeout: 20000 }).catch(() => {});
    if (await box.count()) await box.first().fill(id);
    const row = p.locator("li").filter({ hasText: T(id)});
    // (the list fills once the page has its state: a busy server takes a moment, and the row is waited for, not read early)
    await row.first().waitFor({ timeout: 20000 }).catch(() => {});
    if (!(await row.count())) { ok(false, `${id}: the broker has no request to answer: ${await seen(p)}`); return; }
    await row.getByRole("button", { name: T(/^Accept$/) }).click();
    const st = await until(p, (x) => !!fileOf(x, id));
    ok(!!fileOf(st, id), `${id}: the broker accepts the shipment from its requests; the file is on its desk`);
  }

  /** the importer sends what came in on, each document to the parties that use it (ADR 0014) */
  // eslint-disable-next-line no-unused-vars
  async function release(p, id, parties = []) {
    // first the importer's own documents the declaration is made from, as its checklist asks them (ТК ЕАЭС ст. 108): the
    // foreign trade contract, the conformity document a technical regulation asks, a permit that is the importer's
    {
      const st = await state(p), s = fileOf(st, id);
      for (const it of (s?.checklist ?? []).filter((i) => ["CONTRACT", "COC", "DOCONF", "TYPE", "SGR", "AGENCY", "IMPPERMIT", "REGCERT"].includes(i.type) && i.owner === s.importer && ["to_submit", "needs_correction"].includes(i.state))) {
        const number = { CONTRACT: `KT-${id}`, COC: "ЕАЭС RU С-DE.АД07.В.05518/26", DOCONF: "ЕАЭС N RU Д-DE.РА01.В.13018/26" }[it.type] ?? `${it.type}-${id}`;
        await onFile(p, "/trade/shipment/", id, it.label.en, await k.pdf(`${it.type.toLowerCase()}-${id}.pdf`, C.certificate(null, { title: it.label.en, number, date: day(-20), issuer: it.type === "CONTRACT" ? st.orgs[s.importer]?.name.en ?? "Importer" : "Accredited certification body RA.RU.11АД07", text: it.type === "CONTRACT" ? `Foreign trade contract ${number} with its specification.` : `Registered in the unified register of the EAEU: ${number}.` })), async (q) => {
          for (const [sel, v] of [["#e-number", number], ["#e-date", day(-20)], ["#e-validUntil", day(700)], ["#e-issuingBody", it.type === "CONTRACT" ? "" : "Accredited certification body RA.RU.11АД07"]]) if (v && await q.locator(sel).count() && !(await q.locator(sel).inputValue())) await q.fill(sel, v);
          if (await q.locator("#e-basis").count() && !(await q.locator("#e-basis").inputValue())) await q.selectOption("#e-basis", "own").catch(() => {});
          const models = (s.lines ?? []).map((l) => l.model).filter(Boolean);
          if (models.length && await q.locator("#c-models").count() && !(await q.locator("#c-models").inputValue())) await q.fill("#c-models", models.join(", "));
        }, "the importer");
      }
    }
    await go(p, `/trade/shipment/?id=${id}#documents`);
    // the file's page may still be loading on a busy server: wait for the button rather than read an empty page
    const open = p.getByRole("button", { name: T(/^Send documents$/) }).first();
    if (!(await open.waitFor({ timeout: 15000 }).then(() => true, () => false))) return true;
    await open.click();
    const dlg = p.getByRole("dialog");
    const next = dlg.getByRole("button", { name: T(/^Send$/) });
    await next.waitFor({ timeout: 10000 });
    if (await next.isDisabled()) { await dlg.getByRole("button", { name: T(/^Cancel$/) }).click(); return true; }
    await next.click();
    if (!(await dlg.waitFor({ state: "detached", timeout: 15000 }).then(() => true, () => false))) ok(false, `${id}: the documents were not sent: ${(await dlg.innerText().catch(() => "")).replace(/\n+/g, " / ").slice(0, 400)}`);
    await p.waitForTimeout(800);
    return true;
  }

  /** the clerk prepares the declaration, the authorised signatory approves it (signed): Sila's last step on the file */
  async function declare(clerk, brk, id) {
    await go(clerk, `/broker/declaration/?id=${id}`);
    const prep = clerk.getByRole("button", { name: T(/Prepare the declaration|Send to an authorised signatory to sign/) });
    if (await prep.count()) { await prep.click(); await clerk.waitForTimeout(1500); }
    await go(clerk, `/broker/declaration/?id=${id}`, 1500);
    ok(T(/Only an authorised signatory approves and signs it/).test(await main(clerk)), `${id}: the clerk prepares the declaration; only an authorised signatory can approve it`);
    await shot(clerk, `${id}-declaration-prepared`);
    await go(brk, `/broker/declaration/?id=${id}`);
    await brk.getByRole("button", { name: T(/Approve and sign/) }).click();
    await signHere(brk, PW, /Approve declaration/);
    await until(brk, (st) => fileOf(st, id)?.declaration.state === "approved");
    // the filing package to attach in the customs system: Sila's own PDF of the file, kept for its check report, verifiable
    await go(brk, `/broker/package/?id=${id}`, 1500);
    const [dl] = await Promise.all([brk.waitForEvent("download", { timeout: 60000 }).catch(() => null), brk.getByRole("button", { name: T(/Save as PDF/) }).click()]);
    const pkg = dl ? require("fs").readFileSync(await dl.path()) : Buffer.alloc(0);
    const seenPkg = await (await brk.request.get(`${B}/api/verify?q=${require("crypto").createHash("sha256").update(pkg).digest("hex")}`)).json().catch(() => ({}));
    ok(pkg.subarray(0, 5).toString() === "%PDF-" && seenPkg.by === "package", `${id}: the broker saves the filing package, Sila's PDF of the file, verifiable by its fingerprint (${seenPkg.package?.report ?? "not found"})`);
    await go(brk, `/broker/declaration/?id=${id}`, 1500);
    const duty = dutyOnSheet(await main(brk)), est = duty?.said;
    ok(T(/Approved\. File it in the customs system/).test(await main(brk)) && !(await brk.getByRole("button", { name: T(/Record the (declaration|result|release)/) }).count()),
      `${id}: approved and signed, Sila's last step; the broker files it in the customs system from the sheet (Sila's estimate ${est})`);
    await shot(brk, `${id}-declaration-approved`);
    return { est, rub: duty?.rub };
  }
  /** a step on the file page by its button, clicked once it shows (the page fills in a moment after it loads) */
  async function press(p, url, name, wait = 10000) {
    await go(p, url);
    const b = p.getByRole("button", { name: T(name) });
    await b.first().waitFor({ timeout: wait }).catch(() => {});
    if (!(await b.count())) return false;
    await b.first().click(); await p.waitForTimeout(1200);
    return true;
  }
  /** a message on the file, from its messages tab */
  async function message(p, url, text, to) {
    await go(p, url);
    // the conversation with that party, in the shipment's folder: each is private to the two sides
    if (to) { const who = p.locator("main [role=tab]").filter({ hasText: T(to)}).first(); if (await who.count()) { await who.click(); await p.waitForTimeout(600); } else ok(false, `no conversation with ${to} at ${url}`); }
    const box = p.locator("main textarea").first();
    if (!(await box.count())) return ok(false, `no message box at ${url}: ${await seen(p)}`);
    await box.fill(text);
    await p.getByRole("button", { name: T(/^Send$/) }).first().click(); await p.waitForTimeout(1200);
    return true;
  }

  return { fileOf, item, openFile, proforma, supplierForwarder, brokerAccepts, claim, sign, onLink, onFile, certFields, invoiceFields, packingFields, originLines, release, declare, press, message, state };
}

module.exports = { flows };
