// Stage 7a, what the matrix's files need before they open: an agricultural and livestock trader and a medical supplies
// company register, upload their papers and are verified; each appoints the brokerage, which accepts. (The bodies their
// goods bring in decide in their own systems; the broker records their decisions from their notices.)
const { T, K } = require("../ru.cjs");
const { stage } = require("./kit.cjs");
const { onboard } = require("./onboard.cjs");
const C = require("./cast.cjs");
const M = require("./cast-matrix.cjs");

stage("matrix-setup", async (k) => {
  const { ok, ctx, until, go, main, seen } = k;
  const { register, papers, verify, appoint } = onboard(k);
  const adm = k.admin;

  // ---------------------------------------------------------------- two importers register, are verified, and appoint the brokerage
  for (const co of [M.RIMAL, M.SHIFA]) {
    const p = await register(co);
    await papers(p, co, "/trade");
    await verify(co.name);
    const v = await until(adm, (st) => Object.values(st.orgs).some((o) => o.name.en === co.name && o.verified === "verified"));
    ok(Object.values(v.orgs).some((o) => o.name.en === co.name && o.verified === "verified"), `Sila verifies ${co.name}`);
    await appoint(p, co.name);
  }
  const brk = await k.as(C.BROKER.personEmail, /\/broker\//);
  await go(brk, "/broker/requests/", 1500);
  for (let i = 0; i < 2 && await brk.getByRole("button", { name: T(/^Accept$/) }).count(); i++) { await brk.getByRole("button", { name: T(/^Accept$/) }).first().click(); await brk.waitForTimeout(1200); }
  const acc = await until(brk, (s) => [M.RIMAL, M.SHIFA].every((co) => s.mandates.some((m) => s.orgs[m.importer]?.name.en === co.name && m.state === "active")));
  ok([M.RIMAL, M.SHIFA].every((co) => acc.mandates.some((m) => acc.orgs[m.importer]?.name.en === co.name && m.state === "active")), `the brokerage accepts both appointments: ${await main(brk).then((t) => t.split("\n").slice(0, 3).join(" / "))}`);
  const fin = await k.state(adm);
  ctx.orgs = { ...(ctx.orgs ?? {}), rimal: Object.values(fin.orgs).find((o) => o.name.en === M.RIMAL.name)?.id, shifa: Object.values(fin.orgs).find((o) => o.name.en === M.SHIFA.name)?.id };
});
