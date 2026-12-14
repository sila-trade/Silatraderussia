// PS: the summary specification as Sila saves it (summary-spec.ts summarySpecCsv) and as the goods card shows it.
import { summarySpec, summarySpecCsv } from "../web/src/lib/sila/summary-spec";
const docs: any = {
  d1: { id: "d1", type: "INV", number: "INV-1", date: "2026-12-01T00:00:00.000Z", currency: "EUR", lines: [{ desc: { en: "Bolts", ru: "Болты" }, hs: "7318158100", qty: 12.5, unit: "kg", packages: 3, grossKg: 1250.75, value: 4500.5 }] },
  d2: { id: "d2", type: "INV", number: "INV-2", date: "2026-12-03T00:00:00.000Z", currency: "EUR", lines: [{ desc: { en: "Nuts", ru: "Гайки" }, hs: "0702000007", qty: 1, unit: "pcs", packages: 1, grossKg: 10.2, value: 99.99 }] },
};
const s: any = { id: "SF-26-9999", currency: "EUR", checklist: [{ key: "INV", type: "INV", doc: "d1", status: "accepted" }, { key: "INV-2", type: "INV", doc: "d2", part: 2, status: "accepted" }] };
const spec = summarySpec({ docs } as any, s);
console.log(spec ? summarySpecCsv(spec) : "no spec (partDocs did not find the invoices)");
