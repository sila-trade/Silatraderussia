import { describe, expect, it } from "vitest";
import type { Entered } from "@core/actions";
import { overLimit } from "@core/limits";
import { REGISTRY } from "../src/core/registry";

// Finding 66 (fix X): every count and range the server holds on a document's details beyond a field's length, the form
// says before signing, naming the field; at the limit, both take it. One value over each, then the limit itself.

const tx = (en: string) => en;
const fans = { hs: "8414510000", desc: { en: "Table fans" }, qty: 1, unit: "PCE", unitPrice: 1, value: 1, origin: "CN", packages: 1, grossKg: 1, netKg: 1 };
const server = (e: Partial<Entered>) => REGISTRY.submitDocument!.args.safeParse(["SF-26-0001", "k", { name: "d.pdf", size: 1000 }, "member", undefined, { number: "D-1", ...e }]).success;

const cases: [string, Partial<Entered>, Partial<Entered>, RegExp][] = [
  ["an invoice's lines", { lines: Array(501).fill(fans) }, { lines: Array(500).fill(fans) }, /up to 500 lines/],
  ["a line's packages, a whole number", { lines: [{ ...fans, packages: 2.5 }] }, { lines: [{ ...fans, packages: 2 }] }, /^Line 1: packages are a whole number/],
  ["the pallets, a whole number", { pallets: 2.5 }, { pallets: 2 }, /^The pallets are a whole number/],
  ["the packages, a whole number", { packages: 2.5 }, { packages: 2 }, /^The packages are a whole number/],
  ["the packages a certificate covers, a whole number", { covers: { packages: 2.5 } }, { covers: { packages: 2 } }, /^The packages it covers are a whole number/],
  ["a certificate's batch numbers", { covers: { batches: Array(501).fill("B1") } }, { covers: { batches: Array(500).fill("B1") } }, /up to 500 batch numbers/],
  ["a batch number's length", { covers: { batches: ["X".repeat(61)] } }, { covers: { batches: ["X".repeat(60)] } }, /A batch number is up to 60 characters/],
  ["the models", { covers: { models: Array(501).fill("M1") } }, { covers: { models: Array(500).fill("M1") } }, /up to 500 models/],
  ["a model's length", { covers: { models: ["X".repeat(121)] } }, { covers: { models: ["X".repeat(120)] } }, /A model is up to 120 characters/],
  ["an inspection report's test number", { ter: { number: "T".repeat(81), tested: "2026-10-01" } }, { ter: { number: "T".repeat(80), tested: "2026-10-01" } }, /test report's number is up to 80/],
  ["the documents a credit calls for", { calls: Array(41).fill("INV") }, { calls: Array(40).fill("INV") }, /up to 40 documents a credit calls for/],
  ["the credit's tolerance", { tolerance: 51 }, { tolerance: 50 }, /tolerance is 0% to 50%/],
  ["the period for presentation", { presentationDays: 366 }, { presentationDays: 365 }, /period for presentation is a whole number of days, 1 to 365/],
  ["an insurance cover", { cover: 99 }, { cover: 100 }, /cover is between 100% and 200%/],
];

describe("the form says each limit the server holds", () => {
  for (const [what, over, at, says] of cases) it(what, () => {
    expect(server(over)).toBe(false);
    expect(overLimit(over as Entered, tx)).toMatch(says);
    expect(server(at)).toBe(true);
    expect(overLimit(at as Entered, tx)).toBeNull();
  });
});

// what the screens send reaches the command: the line's day on board as it issues the eBL, the collecting bank's
// reference as it takes a collection on (R5, 4 November)
describe("the arguments the screens send", () => {
  it("the issue of a bill carries the day on board; a collection taken on carries the bank's reference", () => {
    expect(REGISTRY.issueBl!.args.safeParse(["SF-26-0001", "ebl", true, undefined, "2026-11-04T05:00:00.000Z"]).success).toBe(true);
    expect(REGISTRY.issueBl!.args.safeParse(["SF-26-0001", "ebl", true, undefined, "not a day"]).success).toBe(false);
    expect(REGISTRY.answerCollection!.args.safeParse(["SF-26-0001", true, "CBR-IC-26-1121"]).success).toBe(true);
  });
  // a day the calendar doesn't have, or a year no document names, is refused naming the field, never saved as another
  // day or left for the database to refuse (QA DR-02: 29 February 2027 and "Feb 30 2027" ended in a server error)
  it("a date is a day the calendar has, written as ISO 8601", () => {
    const dates = (eta: string) => REGISTRY.updateDates!.args.safeParse(["SF-26-0001", undefined, eta]);
    for (const ok of ["2028-02-29", "2027-03-01", "2026-11-04T05:00:00.000Z", "2026-11-04T08:00:00+03:00", "2026-11-04T05:00"]) expect(dates(ok).success, ok).toBe(true);
    for (const bad of ["2027-02-29", "2027-02-30", "Feb 30 2027", "2027-13-01", "275760-01-01", "2027-03-01T24:00:00Z", "1 March 2027"]) expect(dates(bad).success, bad).toBe(false);
    expect(dates("2027-02-29").error!.issues[0].path).toEqual([2]);
  });
});
