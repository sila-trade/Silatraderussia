await P.off.getByRole("button", { name: "Одобрить" }).first().click(); await sleep(1500);
const d = (await text("off")).split("[dialog]").slice(1).join("\n"); if (d) { await P.off.locator("[role=dialog]").getByRole("button").last().click(); await sleep(1500); }
return d.slice(0, 500);
