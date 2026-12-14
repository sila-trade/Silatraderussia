// PS-01 repro (red while the defect stands): the summary specification saved as CSV opens in a Russian spreadsheet with
// its numbers as numbers and its codes as codes. Today the decimals are written with a point ("1250.75"), which a
// Russian-locale spreadsheet reads as text, and the code is a bare digit string, so 0702000007 becomes the number
// 702000007. Run: cd server && npx vitest run --dir <this folder> PS-01
import { expect, it } from "vitest";
import { summarySpecCsv } from "@core/summary-spec";

const spec = {
  rows: [
    { invoice: "INV-1", date: "2026-12-01T00:00:00.000Z", desc: "Болты", hs: "7318158100", qty: 12.5, unit: "kg", packages: 3, grossKg: 1250.75, value: 4500.5, currency: "EUR" },
    { invoice: "INV-2", date: "2026-12-03T00:00:00.000Z", desc: "Томаты", hs: "0702000007", qty: 1, unit: "kg", packages: 1, grossKg: 10.2, value: 99.99, currency: "EUR" },
  ],
  invoices: 2, packages: 4, grossKg: 1260.95, values: [{ currency: "EUR", value: 4600.49 }],
};

it("decimals carry the Russian comma", () => {
  const line = summarySpecCsv(spec).split("\n")[1].split(";");
  expect(line[5]).toBe("12,5");
  expect(line[8]).toBe("1250,75");
  expect(line[9]).toBe("4500,5");
});

it("a code with a leading zero stays a code (kept as text, not a bare number)", () => {
  const cell = summarySpecCsv(spec).split("\n")[2].split(";")[4];
  expect(cell).not.toMatch(/^0\d{9}$/);
  expect(cell).toContain("0702000007");
});
