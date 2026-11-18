import { describe, expect, it } from "vitest";
import { questionTexts } from "@core/catalog";
import { seed } from "@core/seed";
import type { Question } from "@core/types";

// The officers' and brokers' questions lists are searched by what a question is about and what was said on it: the
// file, its goods and invoice, the document asked about by either of its names, the question, its answer and the
// replies after it, in English and Arabic.

const st = seed("2026-10-01T09:00:00.000Z");
const s = st.shipments.find((x) => x.mode === "sea" && x.billKind === "swb") ?? st.shipments[0];
const q: Question = { id: "q-1", by: "p-officer", at: "2026-10-01T09:00:00.000Z", state: "answered", type: "BL",
  text: { en: "Confirm the freight paid", ar: "أكدوا أجرة الشحن المدفوعة" },
  answer: { text: { en: "Paid at origin", ar: "دُفعت في بلد الشحن" }, by: "p-broker", at: "2026-10-01T10:00:00.000Z" },
  thread: [{ by: "p-officer", org: "customs", at: "2026-10-01T11:00:00.000Z", text: { en: "Send the freight receipt", ar: "أرسلوا إيصال الشحن" } }] };
const finds = (k: string) => questionTexts(s, q).some((t) => typeof t === "string" && t.toLowerCase().includes(k.toLowerCase()));

describe("a question is found", () => {
  it("by its file, goods and invoice", () => {
    expect(finds(s.id)).toBe(true);
    expect(finds(s.goods.en.split(" ")[0])).toBe(true);
    if (s.refs.invoice) expect(finds(s.refs.invoice)).toBe(true);
  });
  it("by the document it asks about, as the file names it", () => {
    expect(finds(s.billKind === "swb" ? "waybill" : "bill of lading")).toBe(true);
  });
  it("by its words, its answer and the replies after it, in either language", () => {
    for (const k of ["freight paid", "Paid at origin", "freight receipt", "أجرة الشحن", "دُفعت", "إيصال الشحن"]) expect(finds(k), k).toBe(true);
    expect(finds("insurance certificate")).toBe(false);
  });
});
