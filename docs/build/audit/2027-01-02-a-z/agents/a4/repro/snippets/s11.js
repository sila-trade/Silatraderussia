const base = { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "RUB", incoterm: "FOB Ningbo", codes: ["9405420039"], share: false, payment: "open", billKind: "swb", etd: "2027-01-20T00:00:00.000Z", eta: "2027-02-20T00:00:00.000Z" };
const o = {};
o.noBal = await call("I", "createShipment", [{ ...base, value: 20_000_000, fee: 15000 }]);
const cr = await call("K", "recordClient", [{ name: "ООО «Т4 Северная Мануфактура»", inn: "5076182744", kpp: "507601001", ogrn: "1255076182745", address: "Московская обл., г. Тест, ул. Первая, 1", email: "t4-client@t4.az.test", contract: { no: "ТП-17/2026", on: "2026-12-01" } }]);
o.client = cr; const cid = JSON.parse(cr.body).result;
o.brokerOpens = await call("K", "createShipment", [{ ...base, importer: cid, value: 150000 }]);
o.brokerOpensFee = await call("K", "createShipment", [{ ...base, importer: cid, value: 150000, fee: 1000 }]);
await go("K", "/broker/"); o.kHome = (await text("K")).slice(0, 600);
return o;
