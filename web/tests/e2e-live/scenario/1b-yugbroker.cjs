// Stage 1's last step on its own, for a database stage 1 left one step short: the client the broker invited signs the
// appointment the invitation proposed; the people are recorded for the next stages.
const { T, K } = require("../ru.cjs");
const { stage } = require("./kit.cjs");
const C = require("./cast.cjs");
stage("yugbroker", async (k) => {
  const { ok, ctx, until, signHere, go } = k;
  const fan = await k.as(C.MAYAK.personEmail, /\/trade\//);
  await go(fan, "/trade/partners/", 1500);
  const sign = fan.getByRole("button", { name: T(/^Sign the appointment$/) });
  if (await sign.count()) { await sign.first().click(); await signHere(fan, k.PW); }
  const act = await until(fan, (st) => st.mandates.some((x) => x.importer === ctx.orgs.yugbroker && x.state === "active"));
  ok(act.mandates.some((x) => x.importer === ctx.orgs.yugbroker && x.state === "active"), "the client signs the appointment the broker proposed");
  const fin = await k.state(k.admin);
  ctx.people = Object.fromEntries(Object.values(fin.people).filter((p) => !p.left).map((p) => [p.email, p.id]));
  ok(Object.keys(ctx.people).length > 15, `the parties: ${Object.values(fin.orgs).length} organisations, ${Object.keys(ctx.people).length} people`);
});
