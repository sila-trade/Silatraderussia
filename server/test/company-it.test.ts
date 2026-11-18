import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// A company is "it", in every sentence Sila writes (house style): the run of 10 November found the wizard's payment
// choices, the supplier hint, the broker's appointment and invitation lines and the ask-a-company note calling one
// "they" (RUN-PLAN D374). These are the turns that only ever speak of a company: whoever registers, is invited,
// appointed, told or sent a link on Sila is one. A person ("they sign for the company", "changed their e-mail") and
// documents ("they go to the bank") stay as they are.
const root = path.resolve(__dirname, "../..");
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []);
const COMPANY_THEY = [
  /\b(They|they) (get (a|one|their own)\b|receive a secure link|then send|send you|see only|accept or decline|invited you|registered|consent|may not have appointed|are your broker|sign your appointment|were told|are told, and choose)/,
  /\bTheir e-mail\b|\b(Their|their) (answer|appointment|shipments|files|company|invitation link|own link|own request)\b/,
  /\b(appoint|of) them (as your customs broker|is with)\b/,
  /\bonce they (register|accept)\b|\bwaiting for them to register\b|\bgoes to them once\b|\bsend them the link\b|\bsends? (it|them) to them\b/,
  // (and the supplier picker's "you've shipped with them": run K, 10 November)
  /\b(shipped|worked|traded) with them\b/,
  /\bdon't know them\b|\b[Ee]very shipment you give them\b|\bwhen they (answer|pass it on)\b|\bAsk them to\b|\bwaits for them\b|\b(is|are) with them now\b|\breach them from now\b/,
  // (and the file's supplier or forwarder that has sent documents: the importer's file details, 12 November, D494)
  /\b(They've|they've|They have|they have) already sent documents\b/,
  // (and never "who": "X, which asks its carrier", "Y, which now holds it")
  /\$\{[^}]*\.en\}, who (asks|now holds)\b/,
];
const sentences = (src: string) => [...src.matchAll(/\b(?:b|tx)\(\s*(`(?:[^`\\]|\\.)*`|"(?:[^"\\]|\\.)*")/g)]
  .flatMap((m) => m[1].slice(1, -1).split(/(?<=[.:;?])\s+/).map((x) => ({ x, line: src.slice(0, m.index).split("\n").length })));

describe("a company is it, never they (D374)", () => {
  it("the supplier's button names whom it asks for the transport document (D379)", async () => {
    const { issuerWords } = await import("@core/link-words");
    expect(issuerWords({}).ask("line", false)).toEqual({ en: "Ask the shipping line to send it", ar: "اطلبوا من الخط الملاحي إرساله" });
    expect(issuerWords({}).ask("forwarder", true).en).toBe("Ask your forwarder to issue it in Sila");
    expect(issuerWords({ bulk: true }).ask("line", false).en).toBe("Ask the owners or their agent to send it");
    // (and whoever the importer asks to arrange the clearance: D384)
    const { openingWords } = await import("@core/goods-words");
    expect(openingWords.askArrange("forwarder")).toEqual({ en: "Ask your forwarder to arrange it", ar: "اطلبوا من وكيل شحنكم ترتيبه" });
    expect(openingWords.askArrange("line").en).toBe("Ask the shipping line to arrange it");
  });

  it("no sentence on any screen, card, e-mail or notice calls a company they", () => {
    const found = [...walk(path.join(root, "web/src")), ...walk(path.join(root, "server/src"))].flatMap((f) => {
      const src = fs.readFileSync(f, "utf8");
      return sentences(src).filter(({ x }) => COMPANY_THEY.some((r) => r.test(x))).map(({ x, line }) => `${path.relative(root, f)}:${line}: ${x.slice(0, 120)}`);
    });
    expect(found).toEqual([]);
  });
});
