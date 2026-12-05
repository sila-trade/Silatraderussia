import { beforeEach, describe, expect, it } from "vitest";
import { billForm, CARRIAGE_TYPES, CONSIGNMENT_NOTES, DOC, eblBill } from "@core/catalog";
import { BANK_TYPES } from "@core/bank";
import { handable } from "@core/engine";
import { addsFor } from "@core/procedure";
import { resetEnv, setEnv } from "@core/env";
import { sheetRows } from "@core/filing";
import { seed } from "@core/seed";
import type { DocType, State } from "@core/types";

// The last facts written out by hand (the owner, 9 November): each now reads the catalogue's one list or function.

const AT = "2026-10-01T09:00:00.000Z";
const words = { L: (b: { en: string }) => b.en, tx: (en: string) => en, lang: "en" as const };
let st: State;
beforeEach(() => { resetEnv(); st = seed(AT); setEnv({ fabricate: false }); });

describe("the declaration sheet's certificates and permits", () => {
  it("list a certificate there (the control)", () => {
    const s = st.shipments.find((x) => x.broker && x.checklist.some((i) => i.doc))!;
    st.docs["D-COO-1"] = { ...st.docs[s.checklist.find((i) => i.doc)!.doc!], id: "D-COO-1", type: "COO", number: "COO-0001", version: 1 } as never;
    s.checklist.push({ key: "COO-x", type: "COO", label: DOC.COO.name, owner: s.exporter, due: AT, state: "approved", doc: "D-COO-1", addedBy: "party" } as never);
    // (each row reads its classifier code, then its number and date: box 44, DOP-01)
    expect(sheetRows(st, s, st.orgs[s.broker!], words).some((r) => String(r.v).includes("COO-0001") && r.group === "documents")).toBe(true);
  });
  // (box 44 lists the transport document as well, by its code: DOP-01, DT-08)
  it.each(["HBL", "HAWB", "BIMCO", "CIM"] as DocType[])("list a transport document (%s) there once", (type) => {
    const s = st.shipments.find((x) => x.broker && x.checklist.some((i) => i.doc))!;
    const id = `D-${type}-1`;
    st.docs[id] = { ...st.docs[s.checklist.find((i) => i.doc)!.doc!], id, type, number: `${type}-0001`, version: 1 } as never;
    s.checklist.push({ key: `${type}-x`, type, label: DOC[type].name, owner: s.exporter, due: AT, state: "approved", doc: id, addedBy: "party" } as never);
    const rows = sheetRows(st, s, st.orgs[s.broker!], words);
    expect(rows.filter((r) => String(r.v).includes(`${type}-0001`) && r.group === "documents")).toHaveLength(1);
  });
});

describe("the bill on an eBL file", () => {
  it("is the eBL, or the bill's row on a file whose bill is an eBL; never on a paper bill's file", () => {
    expect(eblBill({ billKind: "ebl" }, "BL")).toBe(true);
    expect(eblBill({ billKind: "paper" }, "EBL")).toBe(true);
    expect(eblBill({ billKind: "paper" }, "BL")).toBe(false);
    expect(eblBill({ billKind: "ebl" }, "INV")).toBe(false);
  });
  it("is never handed to someone to send, nor added for its issuer by the importer; on a paper bill's file it is", () => {
    const s = st.shipments.find((x) => x.broker && x.checklist.some((i) => i.type === "BL"))!;
    const bl = s.checklist.find((i) => i.type === "BL")!;
    const imp = { org: s.importer, person: Object.values(st.people).find((p) => p.org === s.importer)!.id };
    const paper = { ...s, billKind: "paper" as const }, ebl = { ...s, billKind: "ebl" as const };
    expect(handable(paper, bl)).toBe(true);
    expect(handable(ebl, bl)).toBe(false);
    expect(handable(ebl, { ...bl, type: "DO" })).toBe(false);
    const other = { ...bl, owner: s.exporter };
    expect(addsFor(st, ebl, imp, other)).toBe(false);
    expect(addsFor(st, ebl, imp, { ...other, type: "EBL" })).toBe(false);
  });
  it("reads by the form agreed on a sea file: a sea waybill, an eBL, else the paper bill; other documents as they are", () => {
    expect(billForm({ mode: "sea", billKind: "swb" }, "BL")).toBe("SWB");
    expect(billForm({ mode: "sea", billKind: "ebl" }, "BL")).toBe("EBL");
    expect(billForm({ mode: "sea", billKind: "paper" }, "BL")).toBe("BL");
    expect(billForm({ mode: "air", billKind: "ebl" }, "BL")).toBe("BL");
    expect(billForm({ mode: "sea", billKind: "ebl" }, "INV")).toBe("INV");
  });
  it("and the land's consignment notes are the road's and the rail's", () => {
    expect(CONSIGNMENT_NOTES).toEqual(["CMR", "CIM"]);
  });
});

describe("the documents offered for a bank's set", () => {
  it("hold every transport document, the charter-party bill among them (UCP 600 Arts. 19-25)", () => {
    for (const t of CARRIAGE_TYPES) expect(BANK_TYPES).toContain(t);
  });
});
