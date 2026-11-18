import { describe, expect, it } from "vitest";
import { readRows, WAY, type Way } from "../src/reader/rules";
import type { TextLine } from "../src/reader/text";

// How sure the reader is of a value is how it was found (reader/rules.ts WAY, FACTS-PLAN step 7 part 6): printed with
// its label, or proved by a check of its own, as sure as its words; found any looser way (run on from its box, in a
// sentence, by where it stands on the page, added up), below the check bar, so its sender confirms it. Before 18
// November each rule set its own figure, and a currency taken from the € signs in a text, a port that ran on over three
// lines of its box, a country of issue found in a sentence and a ministry read off a letterhead all read as sure: none
// was marked for the sender to check, whatever a new document's layout had made of them.

/** the bar under which the sender confirms what was read (config.ts READER_CHECK_BELOW, its default) */
const BAR = 0.9;
const line = (y: number, words: [string, number, number][]): TextLine =>
  ({ page: 1, y, text: words.map((w) => w[0]).join("\t"), words: words.map(([s, x0, x1]) => ({ s, x: x0, y, w: x1 - x0, h: 9 })) });
const sure = (v?: { confidence: number }) => !!v && v.confidence >= BAR;

describe("how sure the reader is, by how it found a value", () => {
  it("a value in its box or proved by its own check reaches the bar; every looser way stays under it", () => {
    const tight: Way[] = ["box", "checked"];
    for (const [way, ceiling] of Object.entries(WAY) as [Way, number][]) expect(ceiling >= BAR, way).toBe(tight.includes(way));
  });

  it("a currency printed under its label is sure; one taken from the signs in the text is for the sender to confirm", () => {
    const boxed = readRows("invoice", [line(700, [["Currency", 46, 100]]), line(688, [["EUR", 46, 70]])]);
    expect(boxed.currency?.value).toBe("EUR");
    expect(sure(boxed.currency)).toBe(true);
    const signs = readRows("invoice", [line(700, [["Ceramic tiles 60x60, 1,200 m2 at € 9.50", 46, 300]]), line(688, [["Freight € 1,400.00, insurance € 120.00", 46, 300]])]);
    expect(signs.currency?.value).toBe("EUR");
    expect(sure(signs.currency)).toBe(false);
  });

  it("a port printed in its box is sure; one that runs on over the lines under it is for the sender to confirm", () => {
    const one = readRows("transport", [line(669, [["Port of loading", 340, 410]]), line(658, [["Ningbo, China (CNNGB)", 340, 425]])]);
    expect(sure(one.pol)).toBe(true);
    const ran = readRows("transport", [line(669, [["Port of loading", 340, 410]]), line(658, [["Duisburg by road to", 340, 425]]), line(648, [["Hamburg, by sea to", 340, 425]]), line(638, [["Dammam", 340, 425]])]);
    expect(ran.pol?.value).toMatch(/^Duisburg by road to Hamburg/);
    expect(sure(ran.pol)).toBe(false);
  });

  it("a country of issue under its label is sure; one found in a sentence is for the sender to confirm", () => {
    const boxed = readRows("origin", [line(700, [["Country of issue", 46, 140]]), line(688, [["Germany", 46, 100]])]);
    expect(boxed.issuedIn?.value).toBe("DE");
    expect(sure(boxed.issuedIn)).toBe(true);
    const said = readRows("origin", [line(700, [["This certificate was issued in Germany by the chamber named below.", 46, 400]])]);
    expect(said.issuedIn?.value).toBe("DE");
    expect(sure(said.issuedIn)).toBe(false);
  });

  it("an issuing authority read off the letterhead is for the sender to confirm", () => {
    const r = readRows("certificate", [line(780, [["Ministry of Agriculture, Fisheries and Water Resources", 46, 400]]), line(740, [["Phytosanitary certificate", 46, 250]])]);
    expect(r.issuingBody?.value).toMatch(/^Ministry of Agriculture/);
    expect(sure(r.issuingBody)).toBe(false);
  });

  it("a reference from a column of references under its label is one of a list, for the sender to confirm", () => {
    // (a trust receipt's documents released in trust, each by its number: none of them the receipt's own; manual run E7
    // read the invoice's under "Number" as the receipt's, sure)
    const r = readRows("paper", [line(562, [["Documents released in trust", 46, 200], ["Number", 400, 440]]),
      line(543, [["Commercial invoice", 46, 140], ["SKN/EXP/26/0711", 400, 480]]), line(524, [["Bill of lading", 46, 120], ["JGCL-TPP-061W-11427", 400, 500]]),
      line(505, [["Packing list", 46, 110], ["SKN/PL/26/0711", 400, 475]])]);
    expect(r.number?.value).toBe("SKN/EXP/26/0711");
    expect(sure(r.number)).toBe(false);
    // one reference under its label, nothing like it under that: the document's own, sure
    const one = readRows("paper", [line(562, [["Number", 400, 440]]), line(543, [["GB-TR-26-0418/R1", 400, 480]]), line(500, [["We acknowledge receipt of the documents.", 46, 300]])]);
    expect(sure(one.number)).toBe(true);
  });
});
