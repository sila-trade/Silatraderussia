const m = await mail("t4-broker@t4.az.test"); await go("brk", m.payload.data.url);
let u = P.brk.url();
if (/realms/.test(u)) { await P.brk.fill("#username","t4-broker@t4.az.test"); await P.brk.fill("#password","${PW_BRK}"); await P.brk.click("#kc-login"); await sleep(3000); }
return { u: P.brk.url(), t: (await text("brk")).slice(0, 700) };
