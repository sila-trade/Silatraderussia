const seller = { name: "ООО «Т4 Сила Операции»", inn: "7709998127", kpp: "770901001", ogrn: "1237700123451", address: "г. Москва, ул. Тестовая, д. 1", bik: "044599123", bank: "АО «Т4 Тестовый расчетный банк»", account: "40702810300000012345", corrAccount: "30101810600000000123", head: "Генеральный директор Петров П. П.", accountant: "Иванова И. И." };
const out = {};
const fetchPdf = async (id, f) => { const b64 = await P.I.evaluate(async (id) => { const r = await fetch(`/api/billing/invoices/${id}/pdf`); const a = new Uint8Array(await r.arrayBuffer()); let s = ""; for (const x of a) s += String.fromCharCode(x); return r.status + ":" + r.headers.get("content-type") + ":" + btoa(s); }, id); const [st, ct, data] = b64.split(":"); require("fs").writeFileSync(f, Buffer.from(data, "base64")); return st + " " + ct; };
out.osn22 = await fetchPdf("INV-8TKWF4NV21WRVST0", "/tmp/claude-0/s/147744282917/scratchpad/az/runs/t4/pdf/inv-osn22-1000.pdf");
out.osn22big = await fetchPdf("INV-SDRXYDBARG70PDWM", "/tmp/claude-0/s/147744282917/scratchpad/az/runs/t4/pdf/inv-osn22-250000.pdf");
for (const [vat, rub] of [["usn5", 1234], ["usn7", 21001], ["none", 1000]]) {
  await call("S", "saveSeller", [{ ...seller, vat }]);
  const r = await call("I", "requestInvoice", [rub]); const id = JSON.parse(r.body).result;
  out[vat] = [id, await fetchPdf(id, `/tmp/claude-0/s/147744282917/scratchpad/az/runs/t4/pdf/inv-${vat}-${rub}.pdf`)];
}
await call("S", "saveSeller", [{ ...seller, vat: "osn22" }]);
// another company's invoice: the broker and the second importer
out.other = await P.I.evaluate(async () => (await fetch("/api/billing/invoices/INV-NOPE/pdf")).status);
return out;
