import { describe, expect, it } from "vitest";
import { readRows } from "../src/reader/rules";
import type { TextLine } from "../src/reader/text";

// A bill's consignee as the reader takes it: "to order" however a scan garbles it is read as TO ORDER, for the sender to
// confirm (below the confidence that fills a field silently); a named consignee, or "to the order of" a bank, as it reads.

const line = (y: number, words: [string, number, number][]): TextLine =>
  ({ page: 1, y, text: words.map((w) => w[0]).join(" "), words: words.map(([s, x0, x1]) => ({ s, x: x0, y, w: x1 - x0, h: 9 })) });
const consignee = (v: string) => readRows("transport", [line(720, [["Bill of lading no.", 46, 120]]), line(708, [["MEDU1234567", 46, 120]]),
  line(650, [["Consignee", 46, 100]]), line(638, [[v, 46, 220]])]).consigneeName;

describe("the consignee on a bill", () => {
  it("to order, as printed", () => {
    expect(consignee("TO ORDER")).toMatchObject({ value: "TO ORDER", confidence: expect.toSatisfy((x: number) => x > 0.7) });
    expect(consignee("To the order")).toMatchObject({ value: "TO ORDER" });
  });
  it("to order, garbled by a scan: read as TO ORDER, for the sender to confirm", () => {
    for (const v of ["T0 ORDER", "TO 0RDER", "TO ORDFR", "TO 0RDEP", "TO ORDE"]) {
      const c = consignee(v);
      expect(c?.value, v).toBe("TO ORDER");
      expect(c!.confidence, v).toBeLessThanOrEqual(0.7);
    }
  });
  it("a named consignee, or to the order of a bank, as it reads", () => {
    expect(consignee("Prostor Office Systems Co.")).toMatchObject({ value: "Prostor Office Systems Co." });
    expect(consignee("TO THE ORDER OF NATIONAL BANK OF RUSSIA")?.value).toBe("TO THE ORDER OF NATIONAL BANK OF RUSSIA");
    expect(consignee("TO OXFORD TRADING")?.value).toBe("TO OXFORD TRADING");
  });
});
