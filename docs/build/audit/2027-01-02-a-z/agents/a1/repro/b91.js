const p = P.cli; await p.locator("[role=dialog] input[type=checkbox]").last().check().catch(() => {});
const popP = p.context().waitForEvent("page", { timeout: 8000 }).catch(() => null);
await p.locator("[role=dialog]").getByRole("button", { name: "Закрыть учетную запись" }).click();
const pop = await popP; if (pop) { await pop.waitForLoadState().catch(() => {}); if (await pop.locator("#password").count()) { await pop.fill("#password", "__CLI_PW__"); await pop.click("#kc-login"); } await sleep(4000); }
await sleep(3000);
const after = (await text("cli")).slice(0, 600), u = p.url();
await go("brk", "/broker/clients/"); const bt = await text("brk"); const j = bt.indexOf("Горизонт");
await go("col", "/workspaces/"); const ws = (await text("col")).slice(0, 600);
return { after, u, brk: j < 0 ? "(нет в списке)" : bt.slice(Math.max(0, j - 100), j + 200), ws };
