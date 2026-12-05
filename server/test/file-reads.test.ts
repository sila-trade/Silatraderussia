import { describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { readOtherwiseBlock } from "@core/form-reading";
import { signalsOf } from "@core/signals";
import { scenarioState } from "../src/core/fixtures";
import { sureReads } from "../src/reader/fields";

// A document whose file reads, sure, otherwise than its sender stated (QA RD-02: a real CMR naming another company as the
// consignee passed the consignee check on the importer its form named). The owner: the checks stay on what the sender
// confirmed; a sure reading the sender stated otherwise is shown to the broker and customs, by a fixed rule in the core.
describe("a file that reads otherwise than its sender stated", () => {
  it("what the reader read sure of the compared fields is held against the form; customs and the broker see where they differ", () => {
    // only the fields the checks compare across the file, and only those read sure
    expect(sureReads({ consigneeName: { value: "Bosphorus Test Lojistik", confidence: 0.95 }, number: { value: "CMR-7", confidence: 0.95 }, packages: { value: 24, confidence: 0.85 }, date: { value: "2026-07-28", confidence: 1 } }, 0.9))
      .toEqual({ consigneeName: "Bosphorus Test Lojistik", number: "CMR-7" });

    const st = scenarioState("demo");
    const s = st.shipments[0];
    const d = s.checklist.map((i) => (i.doc ? st.docs[i.doc] : undefined)).find((x) => !!x)!;
    d.consignee = s.importer;
    const importer = st.orgs[s.importer].name.en;
    const signal = () => signalsOf(st, s).find((x) => x.key === `fileread-${d.id}`);

    // the file names the importer and the number the form states (in other spacing): nothing to show
    COMMANDS.fileRead(st, null, d.id, { consigneeName: importer, number: ` ${d.number.toLowerCase()} ` });
    expect(d.fileReads).toBeUndefined();
    expect(signal()).toBeUndefined();

    // the file names a company that isn't on the file, and other packages: customs sees both, the checks unchanged
    const checks = JSON.stringify(s.checks);
    COMMANDS.fileRead(st, null, d.id, { consigneeName: "Bosphorus Test Lojistik", packages: (d.packages ?? 0) + 7 });
    expect(d.fileReads?.map((x) => x.field).sort()).toEqual(d.packages ? ["consigneeName", "packages"] : ["consigneeName"]);
    expect(signal()).toMatchObject({ level: "medium" });
    expect(signal()!.text.ru).toMatch(/получатель Bosphorus Test Lojistik/);
    expect(JSON.stringify(s.checks)).toBe(checks);
    // the broker, on the file's documents
    expect(readOtherwiseBlock(st, s)).toMatchObject({ shown: true, rows: [{ heading: expect.anything() }] });
    expect(readOtherwiseBlock(st, s).rows![0].more![0].ru).toMatch(/получатель Bosphorus Test Lojistik/);

    // read again as the form states it: the signal goes
    COMMANDS.fileRead(st, null, d.id, { consigneeName: importer });
    expect(signal()).toBeUndefined();
    // a bill "to order" names no consignee to hold against the form's (the form puts the shipper there)
    COMMANDS.fileRead(st, null, d.id, { consigneeName: "To order" });
    expect(signal()).toBeUndefined();
    expect(readOtherwiseBlock(st, s).shown).toBe(false);
  });
});
