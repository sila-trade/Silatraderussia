import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { factsOf, recheck } from "@core/engine";
import { docFields } from "@core/doc-fields";
import { requirementsAt } from "@core/regulation";
import { tariffLines } from "@core/tariff";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// A body whose registration, licence or document of conformity the goods need has no desk on Sila: the importer
// obtains it in the body's own system and puts it on the file, and Sila checks it against the consignment (in force on
// arrival). Where the EAEU's single list names the goods only in part (a licence of the Ministry of Industry and Trade,
// the FSB's notification on encryption), Sila can't tell from the code whether the goods are the ones it names: the
// requirement stands on the file as a condition, never asked of everyone.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
const day = (n: number) => new Date(Date.parse(AT) + n * 86_400_000).toISOString();
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const open = (codes: string[]) => COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
  codes, payment: "open", billKind: "paper", etd: day(10), eta: day(30), share: false }) as string;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("a body's registration or document of conformity is a document the importer puts on the file", () => {
  it("medicines: the registration certificate, the importer's, before the goods ship", () => {
    const it = file(open(["3004900008"])).checklist.find((i) => i.type === "REGCERT")!;
    expect(it).toMatchObject({ owner: "gorizont", due: "before_shipping", rule: "G-REGCERT" });
  });

  it("LED lamps: the certificate of conformity, before the declaration; one that runs out before the goods arrive is no certificate for them", () => {
    const id = open(["9405420039"]);
    const it = file(id).checklist.find((i) => i.type === "COC")!;
    expect(it).toMatchObject({ owner: "gorizont", due: "before_declaration", rule: "G-COC" });
    FORM.submitDocument(st, imp, id, it.key, { name: "coc.pdf", size: 1000 }, "member", undefined, { number: "ЕАЭС RU С-CN.АБ12.В.01234/26", validUntil: day(20).slice(0, 10), issuingBody: "An accredited certification body" });
    const s = file(id);
    recheck(st, s);
    expect(s.checks.find((c) => c.key === "validity")).toMatchObject({ state: "fail" });
    // one for serial production runs five years at most, unless its technical regulation says otherwise (Решение Коллегии
    // ЕЭК № 44, пп. 79, 112): one dated to run twenty is flagged, never held (QA DOP-03)
    const coc = st.docs[file(id).checklist.find((i) => i.type === "COC")!.doc!];
    coc.date = AT; coc.validUntil = "2046-10-01";
    recheck(st, s);
    expect(s.checks.find((c) => c.key === "validity")).toMatchObject({ state: "warn", docs: [coc.id] });
    expect(s.checks.find((c) => c.key === "validity")!.detail.en).toMatch(/runs to .*2046.*more than five years after its issue/);
    coc.validUntil = "2031-10-01";
    recheck(st, s);
    expect(s.checks.find((c) => c.key === "validity")).toMatchObject({ state: "pass" });
    // its applicant, as the document names it: the importer, or the goods' maker or its authorised representative; any
    // other is flagged, never held (Решение Совета ЕЭК № 130, п. 10; QA DOP-02)
    expect(docFields("COC").map((r) => r.key)).toContain("applicant");
    coc.applicant = "Kolos Foods Co.";
    recheck(st, s);
    expect(s.checks.find((c) => c.key === "applicant")).toMatchObject({ state: "warn", docs: [coc.id] });
    expect(s.checks.find((c) => c.key === "applicant")!.detail.en).toMatch(/applicant Kolos Foods Co\. is neither the importer .+ nor the goods' maker/);
    coc.applicant = `${st.orgs.gorizont.name.en.toUpperCase()} LLC`;
    recheck(st, s);
    expect(s.checks.find((c) => c.key === "applicant")).toMatchObject({ state: "pass" });
    expect(s.checklist.find((i) => i.type === "COC")!.state).not.toBe("needs_correction");
  });

  it("goods no body's document is asked of need none on the file", () => {
    const s = file(open(["6907211000"]));
    expect(s.checklist.some((i) => ["REGCERT", "COC", "DOCONF", "SGR", "TYPE", "AGENCY"].includes(i.type))).toBe(false);
  });
});

describe("a licence the single list sets on goods it names only in part", () => {
  it("smartphones: the FSB's notification on encryption and Roskomnadzor's conclusion apply as the bodies' lists say, never asked", () => {
    const s = file(open(["8517130000"]));
    expect(s.checklist.some((i) => i.type === "AGENCY")).toBe(false);
    const lines = tariffLines(s.lines)!;
    const fsb = requirementsAt("ru-fsb", lines, factsOf(s)).map((x) => x.r), rkn = requirementsAt("ru-rkn", lines, factsOf(s)).map((x) => x.r);
    expect(fsb.map((r) => r.id)).toEqual(["encryption"]);
    expect(rkn.map((r) => r.id)).toEqual(["radio"]);
    for (const r of [...fsb, ...rkn]) expect([r.id, !!r.onList, !!r.ask]).toEqual([r.id, true, false]);
  });
});
