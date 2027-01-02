await party("joiner2"); await go("joiner2", "__LINK__"); const conf = (await text("joiner2")).slice(0, 500);
await go("off", "/customs/officers/"); const o = await text("off");
const i = o.indexOf("Белов");
return { conf, o: o.slice(Math.max(0, i - 300), i + 600) };
