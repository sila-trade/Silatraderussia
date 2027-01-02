await go("I", "/trade/shipment/?id=SF-27-01003");
const t0 = await text("I");
const btn = P.I.getByRole("button", { name: /Отменить поставку|Отменить досье|Удалить/ }).first();
let dlg = "";
if (await btn.count()) { await btn.click(); await sleep(1200); dlg = (await text("I")).split("[dialog]").slice(1).join(" | "); }
return { head: t0.slice(0, 700), dlg: dlg.slice(0, 1200) };
