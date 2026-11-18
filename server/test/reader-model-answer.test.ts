import { describe, expect, it } from "vitest";
import { readWithClaude } from "../src/reader/claude";
import { toolFor } from "../src/reader/fields";

// The model's answer at the reader's boundary (reader/claude.ts): a value it gives for a field the form has no field for
// is dropped, as the form drops one (autofill.tsx), and the rest of the reading stands. Before 18 November one such value
// threw the whole answer away, and the sender's Autofill fell back to the rules reader: when the packing list's own
// totals left its table (D880, the totals are its lines'), a model still giving them read nothing onto the form (release
// run 395, the reader suite).

const v = (value: unknown, confidence = 0.98) => ({ value, confidence, page: 1 });
const answering = (input: unknown) => (async (_url: string, init?: RequestInit) => {
  const b = JSON.parse(String(init?.body));
  return new Response(JSON.stringify({ model: "stand-in", content: [{ type: "tool_use", id: "t", name: b.tool_choice.name, input }] }), { status: 200, headers: { "content-type": "application/json" } });
}) as typeof fetch;
const cfg = { apiKey: "k", model: "m", baseUrl: "http://model.invalid", version: "v" };
const pdf = Buffer.from("%PDF-1.7\n");

describe("the model's answer, held to the form's fields", () => {
  it("a value for a field the form doesn't have is dropped; what the form has is kept", async () => {
    const props = Object.keys((toolFor("PL")!.input_schema as { properties: Record<string, unknown> }).properties);
    expect(props).not.toContain("grossKg");
    const r = await readWithClaude(cfg, "PL", pdf, "application/pdf", answering({
      number: v("NB-PL-0091"), date: v("2026-10-01"), grossKg: v(1000), packages: v(40),
      lines: [{ desc: v("LED panel lights"), grossKg: v(1000), packages: v(40, 0.55), colour: v("white") }],
    }));
    expect(r.reading.number?.value).toBe("NB-PL-0091");
    expect(r.reading.lines?.[0]?.grossKg?.value).toBe(1000);
    expect(r.reading.lines?.[0]?.packages).toEqual({ value: 40, confidence: 0.55, page: 1 });
    expect(Object.keys(r.reading).sort()).toEqual(["date", "lines", "number"]);
    expect(Object.keys(r.reading.lines![0]).sort()).toEqual(["desc", "grossKg", "packages"]);
  });

  it("a value of the wrong kind for a field the form has still fails the answer", async () => {
    await expect(readWithClaude(cfg, "PL", pdf, "application/pdf", answering({ number: "NB-PL-0091" }))).rejects.toThrow(/don't fit the form/);
  });
});
