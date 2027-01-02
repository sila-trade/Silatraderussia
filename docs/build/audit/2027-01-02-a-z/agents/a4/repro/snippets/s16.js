await go("B", "/trade/shipment/?id=SF-26-0415"); await sleep(1500);
const t = (await text("B")).slice(0, 2500);
await shot("B", "t4-bank-file-SF-26-0415");
return { u: P.B.url(), t };
