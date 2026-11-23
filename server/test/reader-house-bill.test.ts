import { describe, expect, it } from "vitest";
import { readRows } from "../src/reader/rules";
import type { TextLine } from "../src/reader/text";

// A forwarder's house bill of lading as the reader takes it (B2, 8 Nov: under FCA the buyer's forwarder issued its own
// bill): its number under "House B/L no.", and its port of loading where it also prints the place it took the goods in.

const line = (y: number, words: [string, number, number][]): TextLine =>
  ({ page: 1, y, text: words.map((w) => w[0]).join("\t"), words: words.map(([s, x0, x1]) => ({ s, x: x0, y, w: x1 - x0, h: 9 })) });
const bill = () => readRows("transport", [
  line(698, [["House B/L no.", 46, 130], ["Shipped on board", 200, 290], ["Freight", 340, 380], ["Originals issued", 440, 520]]),
  line(686, [["GLF-NGB-26-0441", 46, 140], ["2026-11-07", 200, 260], ["Collect", 340, 380], ["3 (three)", 440, 490]]),
  line(669, [["Vessel / voyage", 46, 130], ["Place of receipt", 200, 290], ["Port of loading", 340, 410], ["Port of discharge", 450, 530]]),
  line(658, [["GULF PEARL 118W", 46, 140], ["Ningbo CFS", 200, 260], ["Ningbo, China (CNNGB)", 340, 425], ["Port of Novorossiysk, Russia (RUNVS)", 450, 560]]),
]);

describe("a forwarder's house bill of lading", () => {
  it("reads its number under House B/L no.", () => {
    expect(bill().number?.value).toBe("GLF-NGB-26-0441");
  });
  it("loads at its port of loading, not the place it took the goods in", () => {
    expect(bill().pol?.value).toBe("Ningbo, China (CNNGB)");
  });
  it("with only a place of receipt, that place still stands for the loading", () => {
    const r = readRows("transport", [line(669, [["Place of receipt", 200, 290]]), line(658, [["Ningbo CFS", 200, 260]])]);
    expect(r.pol?.value).toBe("Ningbo CFS");
  });
});

// A multimodal bill to a border post through a EAEU port (manual run 8, M121): its form asks the place of delivery, the
// border post the goods come in at, which the bill prints beside the port its sea leg discharges at.
describe("a multimodal bill of lading", () => {
  const fbl = (delivery: boolean) => readRows("transport", [
    line(669, [["Port of loading", 46, 130], ["Port of discharge", 200, 290], ["Place of delivery", 380, 470]]),
    line(658, [["Shekou, China", 46, 120], ["Dammam (King Abdulaziz Port), Saudi Arabia", 200, 370], ["Pogranichny road crossing post, Russia", 380, 520]]),
  ], undefined, [], delivery);
  it("is delivered at its place of delivery, not the port its sea leg discharges at", () => {
    expect(fbl(true).pod?.value).toBe("Pogranichny road crossing post, Russia");
    expect(fbl(true).pol?.value).toBe("Shekou, China");
  });
  it("a bill whose carriage ends at the port keeps its port of discharge", () => {
    expect(fbl(false).pod?.value).toBe("Dammam (King Abdulaziz Port), Saudi Arabia");
  });
});

// A proforma's anti-fraud note (manual run 9, M131): "Our bank details are given only on this proforma and never change
// by e-mail. Please call us…" is a sentence, not the label "Our bank" and a bank's name; the seller's bank is the one
// its box names, or none read for the sender to type.
describe("a proforma's note about its bank details", () => {
  const note = (text: string) => line(300, [[text, 46, 560]]);
  it("reads no bank from the note", () => {
    const r = readRows("invoice", [note("Our bank details are given only on this proforma and never change by e-mail. Please call us before paying to any")]);
    expect(r.payBank).toBeUndefined();
    const one = readRows("invoice", [note("Our bank details never change by e-mail")]);
    expect(one.payBank).toBeUndefined();
  });
  it("still reads the bank its box names, with the note beside it", () => {
    const r = readRows("invoice", [
      line(420, [["Bank details", 46, 120]]),
      line(408, [["Anatolia Trade Bank, Kayseri Commercial Branch", 46, 260]]),
      line(396, [["SWIFT ANTBTRIS", 46, 120]]),
      note("Our bank details are given only on this proforma and never change by e-mail. Please call us before paying to any"),
    ]);
    expect(r.payBank?.value).toBe("Anatolia Trade Bank, Kayseri Commercial Branch");
  });
  it("a bank named after its label in a run of words is still read", () => {
    const r = readRows("invoice", [note("Beneficiary bank Anatolia Trade Bank, Kayseri")]);
    expect(r.payBank?.value).toBe("Anatolia Trade Bank, Kayseri");
  });
});
