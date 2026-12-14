// PS-01 repro (red while the defect stands): the summary specification opens in a Russian spreadsheet with its numbers as
// numbers and its codes as codes. The CSV it was saved as wrote decimals with a point ("1250.75"), which a Russian-locale
// spreadsheet reads as text, and the code as a bare digit string, so 0702000007 became the number 702000007. Fixed by
// saving it as an Excel workbook (summarySpecTable, written by xlsx-write.ts). Run: cd server && npx vitest run --dir <this folder> PS-01
import { expect, it } from "vitest";
import { SPEC_WIDTHS, summarySpecTable } from "@core/summary-spec";
import { xlsxOf } from "../../../../../../web/src/lib/xlsx-write";
import { workbookSheets } from "../../../../../../server/src/lib/xlsx";

const spec = {
  rows: [
    { invoice: "INV-1", date: "2026-12-01T00:00:00.000Z", desc: "Болты", hs: "7318158100", origin: "TR", qty: 12.5, unit: "kg", packages: 3, grossKg: 1250.75, netKg: 1200, value: 4500.5, currency: "EUR", item: 1 },
    { invoice: "INV-2", date: "2026-12-03T00:00:00.000Z", desc: "Томаты", hs: "0702000007", origin: "TR", qty: 1, unit: "kg", packages: 1, grossKg: 10.2, netKg: 10, value: 99.99, currency: "EUR", item: 2 },
  ],
  invoices: 2, packages: 4, grossKg: 1260.95, netKg: 1210, values: [{ currency: "EUR", value: 4600.49 }],
};
const cells = (row: number) => workbookSheets(Buffer.from(xlsxOf("Спецификация", summarySpecTable(spec), SPEC_WIDTHS)))[0].rows[row].cells;

it("decimals are numbers, whatever the locale", () => {
  const line = cells(1);
  for (const x of ["12.5", "1250.75", "4500.5"]) expect(line.find((c) => c.text === x), x).toMatchObject({ num: true });
});

it("a code with a leading zero stays a code (kept as text, not a number)", () => {
  expect(cells(2).find((c) => c.text === "0702000007")).toMatchObject({ num: false });
});
