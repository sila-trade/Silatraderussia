const o = {};
o.leave = await cmd("cli", "closeAccount", []);
o.delRoute = await post("cli", "/api/auth/delete", {});
o.close = await cmd("cli", "closeCompany", []);
await sleep(2000);
await go("brk", "/broker/clients/"); const t = await text("brk"); const i = t.indexOf("Горизонт"); o.brk = t.slice(Math.max(0, i - 200), i + 300);
await go("col", "/workspaces/"); o.ws = (await text("col")).slice(0, 700);
await go("cli", "/trade/"); o.cli = (await text("cli")).slice(0, 500);
return o;
