// Stage 5c, a repeat order: Kolos orders more basmati from Shree Annapurna, shipped again with Westcoast. Both
// signed up on the first order, so the file names them as they are on Sila (no new records), and each is e-mailed the
// link to its part of this file. The forwarder drafts the bill of lading in Sila, the supplier approves the draft, the
// forwarder issues it as an eBL to order; paid, the supplier transfers it to Kolos, which asks for an amendment
// (its broker as notify party) that the forwarder reissues. Kolos's bank, financing this order against the
// documents, wants paper originals: Kolos asks for paper instead of the eBL.
const { T, K, xbutton } = require("../ru.cjs");
const { stage } = require("./kit.cjs");
const { flows } = require("./flows.cjs");
const C = require("./cast.cjs");

stage("repeat", async (k) => {
  const { ok, ctx, day, until, signHere, main, go, shot, seen, mail } = k;
  const F = flows(k);
  const f = { ...C.RICE, vessel: "NEVA CRESCENT", voyage: "212W", container: "WCFU7720415", seal: "IN8821177", bl: "WCFF2610214", booking: "WCFF-BK-0214", marks: "KOLOS / SVO / SF2" };
  const col = await k.as(C.KOLOS.colleague.email, /\/trade\//);
  const imp = await k.as(C.KOLOS.personEmail, /\/trade\//);

  // ---------------------------------------------------------------- the file, with the supplier and forwarder already on Sila
  const before = await k.state(col);
  const count = (st, n) => Object.values(st.orgs).filter((o) => [o.name.en, o.name.ru].includes(n)).length;
  const o = await F.openFile(col, f, { knownSupplier: true, knownForwarder: true, payment: /open account/i, bill: /^Electronic bill of lading/, mode: /^Sea$/, etd: day(0), eta: day(16), incoterm: "CFR", tag: "repeat" });
  const id = o.id; ctx.repeat = { id };
  const st0 = await k.state(col);
  ok(!!id && o.s?.exporter === ctx.rice?.sup && o.s?.forwarder === ctx.rice?.fwd, `${C.KOLOS.colleague.name} opens ${id}, a repeat order: the same supplier and forwarder, chosen from those it has shipped with`);
  ok(count(st0, f.supplier.name) === count(before, f.supplier.name) && count(st0, f.forwarder.name) === count(before, f.forwarder.name), "no new records: each company is on Sila once");

  // each is e-mailed the link to its part of this file
  const sm = await mail(f.supplier.email, new RegExp(id)), fm = await mail(f.forwarder.email, new RegExp(id));
  ok(!!sm?.link && !!fm?.link, `the supplier and the forwarder are each e-mailed the link to this file (${sm?.subject ?? "none"} / ${fm?.subject ?? "none"})`);
  // both have their accounts on Sila (from the first file): their e-mails carry the file's address, and their links
  // (each in its own account) open the file there
  const sp = await k.as(f.supplier.email, /\/trade\//);
  const fw = await k.as(f.forwarder.email, /\/trade\//);
  const tokOf = async (p, org) => (await until(p, (st) => st.requests.some((r) => r.shipment === id && r.to === org && r.token))).requests.find((r) => r.shipment === id && r.to === org)?.token;
  const supTok = await tokOf(sp, ctx.rice?.sup), fwTok = await tokOf(fw, ctx.rice?.fwd);
  sp.link = supTok; fw.link = fwTok;
  // a link held by a company with its account opens the file there
  const open = async (p, t) => { await go(p, `/request/?t=${t}`); await p.waitForURL(/\/trade\/shipment\//, { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(1500); };
  await open(sp, supTok);
  { const m = await main(sp), g = F.fileOf(st0, id)?.goods; ok(!T(/Verify your company \(optional\)/).test(m) && [g?.ru, g?.en].filter(Boolean).some((x) => m.includes(x)), "the supplier's link knows it is verified: nothing asked again"); }
  await shot(sp, "repeat-supplier-link");

  // ---------------------------------------------------------------- the eBL: drafted, approved, issued to order
  await open(fw, fwTok);
  const issueLink = fw.getByRole("link", { name: T(/^(Issue the bill of lading|Issue it in Sila|Issue the eBL in Sila)$/) });
  if (await issueLink.count()) {
    await issueLink.click(); await fw.waitForURL(/(request|trade)\/bl/); await fw.waitForTimeout(1200);
    const fillForm = fw.getByRole("button", { name: T(/Fill in the form/) });
    if (await fillForm.count()) { await fillForm.click(); await fw.waitForTimeout(500); }
    const sharedBox = fw.locator("label").filter({ hasText: T("Part of a shared container") }).locator("input[type=checkbox]");
    if (await sharedBox.count() && await sharedBox.isChecked()) { await sharedBox.uncheck(); await fw.waitForTimeout(300); }
    // the form states no container until someone does (the packing list may): the forwarder adds its own
    if (!(await fw.locator("#bl-c0").count())) { await fw.getByRole("button", { name: T("Add a container") }).click().catch(() => {}); await fw.waitForTimeout(300); }
    const ids = await fw.locator("main input, main select, main textarea").evaluateAll((xs) => xs.map((x) => x.id).filter(Boolean));
    for (const [sel, v] of [["#bl-number", f.bl], ["#bl-booking", f.booking], ["#bl-vessel", f.vessel], ["#bl-voyage", f.voyage], ["#bl-p0", "960"], ["#bl-w0", "24288"], ["#bl-m0", "28.4"], ["#bl-c0", f.container], ["#bl-s0", f.seal], ["#bl-marks", f.marks]]) if (ids.includes(sel.slice(1))) await fw.fill(sel, v); await k.blPort(fw, f.pol);
    await fw.getByRole("button", { name: T(/Send to Shree Annapurna/) }).click(); await fw.waitForTimeout(1500);
    const sent = await until(col, (st) => F.fileOf(st, id)?.bl?.state === "checking");
    ok(F.fileOf(sent, id)?.bl?.state === "checking", "the forwarder drafts the bill of lading in Sila and sends it to the supplier to check");
    await open(sp, supTok);
    const approve = sp.getByRole("button", { name: T("Approve the draft") });
    if (await approve.count()) {
      await approve.click(); await sp.waitForTimeout(1200);
      const ap = await until(col, (st) => F.fileOf(st, id)?.bl?.state === "approved");
      ok(F.fileOf(ap, id)?.bl?.state === "approved", "the supplier approves the draft");
    } else ok(false, `no draft for the supplier to approve: ${await seen(sp, 30)}`);
    await go(fw, `/request/bl/?t=${fwTok}`);
    await fw.locator("label").filter({ hasText: T("Electronic bill of lading (eBL)") }).click();
    // the agent at Saint Petersburg, the one it named on the first file: from the list where Sila's directory has it, else by
    // its name and e-mail again (the same company: each is on Sila once)
    if (await fw.locator("#bl-agent").count() && !(await fw.locator("#bl-agent").inputValue())) {
      const v = await fw.locator("#bl-agent option").filter({ hasText: /Нева Бридж/ }).first().getAttribute("value").catch(() => null);
      if (v) await fw.selectOption("#bl-agent", v);
      else { await fw.selectOption("#bl-agent", "__new"); await fw.fill("#bl-agent-name", f.agent.name); await fw.fill("#bl-agent-email", f.agent.email); }
    }
    const terms = fw.getByText(T("We accept Sila's eBL terms"), { exact: false });
    if (await terms.count()) await terms.first().click();
    await fw.getByRole("button", { name: T(/Sign and issue/) }).click(); await fw.waitForTimeout(400);
    await F.sign(fw, f.forwarder.contact);
    const issued = await until(col, (st) => Object.values(st.docs).some((d) => d.ebl && d.number === f.bl), 20000);
    const ebl = Object.values(issued.docs).find((d) => d.ebl && d.number === f.bl);
    ok(ebl?.ebl?.state === "active" && ebl.ebl.holder === ctx.rice?.sup, `the forwarder issues the eBL ${f.bl} to order, signed; the supplier holds title`);
  } else ok(false, `the forwarder's link has no way to issue the bill of lading: ${await seen(fw, 30)}`);

  // ---------------------------------------------------------------- paid: the supplier transfers it to Kolos
  await open(sp, supTok);
  const transfer = sp.getByRole("button", { name: T(/^(Endorse|Hand over) to Колос/) });
  if (await transfer.count() && await transfer.isEnabled()) {
    await transfer.click(); await sp.waitForTimeout(400);
    await F.sign(sp, f.supplier.contact);
    const moved = await until(col, (st) => Object.values(st.docs).find((d) => d.number === f.bl)?.ebl?.holder === ctx.orgs?.kolos, 20000);
    ok(Object.values(moved.docs).find((d) => d.number === f.bl)?.ebl?.holder === ctx.orgs?.kolos, "paid, the supplier endorses the eBL to Kolos, signed: title passes");
  } else ok(false, `the supplier can't transfer the eBL: ${await seen(sp, 30)}`);

  // ---------------------------------------------------------------- the holder asks for an amendment: its broker as notify party
  const openBl = async () => {
    await go(imp, `/trade/shipment/?id=${id}#documents`, 2000);
    const show = imp.getByText(T("Show", { exact: true }), { exact: true });
    if (await show.count()) { await show.first().click(); await imp.waitForTimeout(300); }
    const view = imp.getByText(T(f.bl)).first().locator(`xpath=ancestor::*[${xbutton("View")}][1]`).getByRole("button", { name: T("View") });
    if (!(await view.count())) return null;
    await view.first().click(); await imp.waitForTimeout(900);
    return imp.locator("[role=dialog]");
  };
  let dlg = await openBl();
  const askAmend = dlg?.getByRole("button", { name: T("Ask for an amendment") });
  if (askAmend && await askAmend.count()) {
    await askAmend.click(); await imp.waitForTimeout(300);
    await dlg.locator("textarea").last().fill("Уведомляемая сторона: наш таможенный представитель, ООО «Мытищи Таможенное Оформление».");
    await dlg.getByRole("button", { name: T("Send to the issuer") }).click(); await imp.waitForTimeout(1200);
    const am = await until(col, (st) => !!F.fileOf(st, id)?.bl?.amend);
    ok(!!F.fileOf(am, id)?.bl?.amend, "Kolos, holding the eBL, asks the forwarder for an amendment: its broker as notify party");
    await go(fw, `/request/bl/?t=${fwTok}`);
    ok(T(/asked for this change: "Notify party: our broker/).test(await main(fw)), "the forwarder's link shows the amendment asked");
    const notify = fw.locator("#bl-notify");
    if (await notify.count()) await notify.selectOption({ label: C.BROKER.name });
    const reissue = fw.getByRole("button", { name: T(/^Reissue as version \d/) });
    if (await reissue.count() && await reissue.isEnabled()) {
      await reissue.click(); await fw.waitForTimeout(400);
      await F.sign(fw, f.forwarder.contact);
      const re = await until(col, (st) => F.fileOf(st, id)?.bl?.state === "issued" && F.fileOf(st, id)?.bl?.version > 1, 20000);
      const d = Object.values(re.docs).find((x) => x.number === f.bl);
      ok(F.fileOf(re, id)?.bl?.notify === ctx.orgs?.broker && d?.version > 1 && d.ebl?.holder === ctx.orgs?.kolos && d.ebl.state === "active",
        `the forwarder reissues the eBL as version ${d?.version}, signed: the same eBL, still held by Kolos, the broker its notify party`);
    } else ok(false, `the forwarder can't reissue the amended eBL: ${await seen(fw, 30)}`);
  } else ok(false, `Kolos has no way to ask for an amendment: ${dlg ? (await dlg.innerText()).split("\n").slice(0, 25).join(" / ") : await seen(imp, 30)}`);

  // ---------------------------------------------------------------- Kolos's bank wants paper: the eBL is switched to paper
  dlg = await openBl();
  if (dlg) {
    const paper = dlg.getByRole("button", { name: T("Ask for paper originals instead") });
    if (await paper.count()) {
      await shot(imp, "repeat-ebl-held");
      await paper.click(); await imp.waitForTimeout(400);
      await signHere(imp, k.PW, /Ask for paper originals/);
      // (as DCSA's surrender for a switch to paper: the request goes to the eBL's issuer, which issues the originals)
      const asked = await until(imp, (st) => Object.values(st.docs).find((d) => d.number === f.bl)?.ebl?.state === "surrendering", 20000);
      const a = Object.values(asked.docs).find((x) => x.number === f.bl);
      ok(a?.ebl?.state === "surrendering" && a.ebl.steps.some((x) => x.kind === "paper"), `Kolos asks ${f.forwarder.name} for paper originals instead, signed (${a?.ebl?.state})`);
      await go(fw, `/request/?t=${fwTok}`, 2000);
      const issue = fw.getByRole("button", { name: T(/^Issue paper originals$/) });
      if (await issue.count()) {
        await issue.first().click(); await fw.waitForTimeout(400);
        await signHere(fw, k.PW, "Sign and send");
      } else ok(false, `the forwarder isn't asked for the paper originals: ${await seen(fw, 30)}`);
      const sw = await until(imp, (st) => Object.values(st.docs).find((d) => d.number === f.bl)?.ebl?.state === "paper", 20000);
      const d = Object.values(sw.docs).find((x) => x.number === f.bl);
      ok(d?.ebl?.state === "paper", `${f.forwarder.name}, which issued the eBL, issues paper originals instead, signed: the eBL is switched to paper (${d?.ebl?.state})`);
      await go(imp, `/trade/shipment/?id=${id}#history`, 2000);
      // (the history opens over the file)
      const hist = imp.getByRole("dialog");
      const ht = await hist.count() ? await hist.first().innerText() : await main(imp);
      ok(T(/took the eBL back (and issues paper originals|; paper originals follow)/).test(ht), `the file's history records the change of medium: the line took the eBL back and issues paper originals (${ht.split("\n").filter((l) => /eBL/.test(l)).join(" / ")})`);
      await shot(imp, "repeat-history");
    } else ok(false, `no way to ask for paper originals: ${(await dlg.innerText()).split("\n").slice(0, 25).join(" / ")}`);
  } else ok(false, `Kolos can't open the eBL on the file: ${await seen(imp, 30)}`);
});
