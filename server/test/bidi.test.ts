import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { refParts } from "@core/bidi";

// what an Arabic screen sets apart left to right (bits.tsx WithRefs), and what it leaves to the reading order around it
const apart = (text: string, numbered?: boolean) => refParts(text, numbered).filter((p) => p.ltr).map((p) => `${p.ltr}:${p.text}`);

describe("Latin words in an Arabic sentence keep their order (phone pass, 9 Nov)", () => {
  it("a goods description of several words is set apart whole, not word by word", () => {
    // customs' anti-dumping signal read "cm 55 ,white ,china vitreous ,washbasins Ceramic" on Test
    const s = "Ceramic washbasins, vitreous china, white, 55 cm: رسم مكافحة الإغراق: 51% من القيمة (CIF) إضافة إلى الرسوم. نحو 2,641 د.ك";
    expect(apart(s)).toEqual(["phrase:Ceramic washbasins, vitreous china, white, 55 cm", "ref:CIF"]);
    expect(refParts(s).map((p) => p.text).join("")).toBe(s);
  });
  it("a company's name keeps its bracket", () => {
    expect(apart("اطلبوه من Foshan Hengli Sanitary Ware Co., Ltd. (Test) الآن")).toEqual(["phrase:Foshan Hengli Sanitary Ware Co., Ltd. (Test)"]);
  });
  it("references alone are as before: an e-mail, a code, a currency before its amount", () => {
    expect(apart("أُرسلت الدعوة إلى team+a6@sila.example.")).toEqual(["ref:team+a6@sila.example"]);
    expect(apart("الملف CL-2026-0871 مفتوح")).toEqual(["ref:CL-2026-0871"]);
    expect(apart("نحو USD 29,800 للبضاعة")).toEqual(["ref:USD"]);
    expect(apart("بلغت 60,480 أو 27%")).toEqual([]);
  });
  it("numbered: only what holds a reference with a number in it; a name without one is left to the reading order", () => {
    // the importer's next step read "y3 .Brokerage Co. W.L.L" on Test: only "y3" was set apart
    expect(apart("بانتظار قبول the Gulf of Finland Customs Brokerage Co. W.L.L. y3 للشحنة SF-26-01218", true)).toEqual(["phrase:the Gulf of Finland Customs Brokerage Co. W.L.L. y3", "ref:SF-26-01218"]);
    expect(apart("يعدّ the Gulf of Finland Customs Brokerage Co. W.L.L. البيان من المستندات", true)).toEqual([]);
    expect(apart("الاعتماد TD-26-0417 بمبلغ USD 29,800", true)).toEqual(["ref:TD-26-0417"]);
  });
  it("the screens use it, and only a single reference is kept on one line", () => {
    const bits = fs.readFileSync(path.join(import.meta.dirname, "../../web/src/components/sila/bits.tsx"), "utf8");
    expect(bits).toMatch(/refParts\(text, numbered\)\.map\(\(x, i\) => \(x\.ltr \? <bdi key=\{i\} dir="ltr" className=\{x\.ltr === "ref" \? "whitespace-nowrap" : undefined\}>/);
  });
});
