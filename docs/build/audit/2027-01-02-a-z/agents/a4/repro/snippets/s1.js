const out = {};
for (const [who, pw] of [["imp", "${PW_IMP}"], ["brk", "${PW_BRK}"]]) {
  const addr = who === "imp" ? "t4-importer@t4.az.test" : "t4-broker@t4.az.test";
  const m = await mail(addr); const url = m.payload.data.url;
  await go(who, url); const t1 = (await text(who)).slice(0, 300);
  const u = await signIn(who, addr, pw); out[who] = { verifyPage: t1, after: u, page: (await text(who)).slice(0, 600) };
}
return out;
