const q = await party("joiner"); await go("joiner", "__LINK__"); const t0 = (await text("joiner")).slice(0, 1200);
const ins = await q.locator("main input, main select").evaluateAll(xs => xs.map(x => `${x.id}[${x.type}]`));
return { t0, ins };
