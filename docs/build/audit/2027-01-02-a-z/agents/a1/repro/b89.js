const p = P.cli; await go("cli", "/trade/settings/"); const t = await text("cli"); const i = t.indexOf("Закрыть");
const card = t.slice(Math.max(0, i - 300), i + 400);
await p.getByRole("button", { name: /Закрыть учетную запись/ }).last().click(); await sleep(1200);
const d = (await text("cli")).split("[dialog]").slice(1).join("\n").slice(0, 1200);
const res = await signNow("cli", "__CLI_PW__");
await sleep(2500);
await go("brk", "/broker/clients/"); const bt = await text("brk"); const j = bt.indexOf("Горизонт");
await go("col", "/workspaces/"); const ws = (await text("col")).slice(0, 600);
return { card, d, res, u: p.url(), brk: j < 0 ? "(нет в списке)" : bt.slice(j - 100, j + 200), ws };
