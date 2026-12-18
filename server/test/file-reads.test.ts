import { describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { readOtherwiseBlock, readOtherwiseWords } from "@core/form-reading";
import { signalsOf } from "@core/signals";
import { scenarioState } from "../src/core/fixtures";
import { sureReads } from "../src/reader/fields";

// A document whose file reads, sure, otherwise than its sender stated (QA RD-02: a real CMR naming another company as the
// consignee passed the consignee check on the importer its form named). The owner: the checks stay on what the sender
// confirmed; a sure reading the sender stated otherwise is shown to the broker and customs, by a fixed rule in the core.
describe("a file that reads otherwise than its sender stated", () => {
  it("what the reader read sure of the compared fields is held against the form; customs and the broker see where they differ", () => {
    // only the fields the checks compare across the file, and only those read sure
    expect(sureReads({ consigneeName: { value: "Bosphorus Test Lojistik", confidence: 0.95 }, number: { value: "CMR-7", confidence: 0.95 }, packages: { value: 24, confidence: 0.85 }, date: { value: "2026-07-28", confidence: 1 }, marks: { value: "GORIZONT", confidence: 1 },
      lines: [{ hs: { value: "9405420039", confidence: 1 }, qty: { value: 5, confidence: 0.6 }, desc: { value: "Lamps", confidence: 1 } }] }, 0.9))
      .toEqual({ consigneeName: "Bosphorus Test Lojistik", number: "CMR-7", date: "2026-07-28", lines: [{ hs: "9405420039" }] });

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

    // the file's currency, total, terms and net weight read otherwise (A3-02), a goods line's code and amount by their place, and the
    // terms by their rule and place: "CFR Saint Petersburg" is what the form says, "CFR St. Petersburg" is the same place
    const inv = Object.values(st.docs).find((x) => x.type === "INV" && x.lines?.length)!;
    Object.assign(inv, { date: "2026-10-01", currency: "EUR", total: 2352, incoterm: "CFR Saint Petersburg", netKg: 150.5 });
    const line = inv.lines![0];
    COMMANDS.fileRead(st, null, inv.id, { date: "2026-10-01", currency: "eur", total: 2352.004, incoterm: "CFR St. Petersburg", netKg: 150.5, lines: [{ hs: line.hs, value: line.value }] });
    expect(inv.fileReads).toBeUndefined();
    // an invoice's six digits the line's code begins with are the same goods, less finely (RA file 9)
    COMMANDS.fileRead(st, null, inv.id, { lines: [{ hs: line.hs.slice(0, 6), value: line.value }] });
    expect(inv.fileReads).toBeUndefined();
    COMMANDS.fileRead(st, null, inv.id, { date: "2026-10-02", currency: "USD", total: 23520, incoterm: "FOB Ningbo", netKg: 160, lines: [{ hs: "0101010101", value: line.value + 1 }] });
    expect(inv.fileReads?.map((x) => x.field).sort()).toEqual(["currency", "date", "incoterm", "lines.0.hs", "lines.0.value", "netKg", "total"]);
    expect(readOtherwiseWords(inv).en).toMatch(/the terms of delivery FOB Ningbo/);
    expect(readOtherwiseWords(inv).en).toMatch(/line 1, the tariff code 0101010101/);
    // the same rule, another place: a different one
    COMMANDS.fileRead(st, null, inv.id, { incoterm: "CFR Novorossiysk" });
    expect(inv.fileReads?.map((x) => x.field)).toEqual(["incoterm"]);

    // read again as the form states it: the signal goes
    COMMANDS.fileRead(st, null, d.id, { consigneeName: importer });
    expect(signal()).toBeUndefined();
    // a bill "to order" names no consignee to hold against the form's (the form puts the shipper there)
    COMMANDS.fileRead(st, null, d.id, { consigneeName: "To order" });
    expect(signal()).toBeUndefined();
    expect(readOtherwiseBlock(st, s).shown).toBe(false);
  });
});
