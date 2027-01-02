const o = {};
const imp = "org-py37n3cz3njd3m20", off = "org-s0enameypjrtheac";
o.row2 = await cmd("brk", "createShipment", [{ importer: imp, mode: "air", country: "CN", post: "airport", exporter: "org-hg4n1cb4x5f7vbm7", currency: "USD", incoterm: "FCA", codes: ["8517620009"], products: [{ hs: "8517620009", picks: ["none"] }], value: 43760, share: true, payment: "advance", autoRelease: true }]);
o.row9 = await cmd("brk", "createShipment", [{ importer: off, mode: "air", country: "DE", post: "airport", exporter: "org-krscqmxtcwpbe2pv", currency: "EUR", incoterm: "EXW", codes: ["9018908409"], products: [{ hs: "9018908409", picks: ["device"] }], value: 18400, share: false, payment: "open" }]);
return o;
