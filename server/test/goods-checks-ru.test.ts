import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { POSTS, VET_POSTS } from "@core/catalog";
import { recheck } from "@core/engine";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
import type { ChecklistItem, Doc, DocType, Shipment, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The rules on the goods' own papers, checked for the trade before the goods reach the border, on Russia's goods: the
// veterinary certificate for the consignment's batches (Решение КТС № 317, п. 3.8, 6.3), food of animal origin in date
// on arrival (ТР ТС 021/2011), a certificate of analysis for each batch, medicines on an invoice naming their maker and
// each batch's dates (Federal Law No. 61-FZ, Art. 47, 50), radio-electronic means on the type approval for their models
// (Решение Коллегии ЕЭК № 30), an advance paid into the proforma's account, live animals through a post with
// veterinary control. The demo's files carry none of these goods: each test gives one of its files the goods and the
// papers, and reads the check.

const AT = "2026-10-01T09:00:00.000Z";
// (the spices by air: every document in)
const FILE = "SF-26-0398";
let st: State;
const file = () => st.shipments.find((x) => x.id === FILE)!;
const docIn = (s: Shipment, type: DocType) => st.docs[s.checklist.find((i) => i.type === type)!.doc!] as Doc;
const checkOf = (s: Shipment, key: string) => { recheck(st, s); return s.checks.find((c) => c.key === key); };
const row = (s: Shipment, type: DocType) => s.checklist.find((i) => i.type === type)!;
/** The file's goods: each line's code on the file, the invoice and the packing list. */
const goods = (s: Shipment, hs: string[], x: { model?: string[] } = {}) => {
  s.lines = hs.map((h, i) => ({ ...(s.lines[i] ?? s.lines[0]), hs: h, ...(x.model ? { model: x.model[i] } : {}) }));
  for (const t of ["INV", "PL"] as DocType[]) {
    const d = docIn(s, t);
    d.lines = hs.map((h, i) => ({ ...(d.lines?.[i] ?? d.lines![0]), hs: h, ...(x.model ? { model: x.model[i] } : {}) }));
  }
};
/** A document sent into the file, on a row of its own. */
const attach = (s: Shipment, type: DocType, doc: Partial<Doc>): Doc => {
  const id = `d-${type.toLowerCase()}-test`;
  const d = { id, type, number: `${type}-26-0101`, uploadedAt: AT, ...doc } as Doc;
  st.docs[id] = d;
  const like = row(s, "PL");
  s.checklist.push({ ...like, key: `${type.toLowerCase()}-test`, type, doc: id, state: "checked", addedBy: "rules" } as ChecklistItem);
  return d;
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("food of animal origin: the veterinary certificate and the shelf life", () => {
  // frozen pollock fillets, under veterinary control and food (ТР ТС 021/2011)
  const fish = () => {
    const s = file();
    goods(s, ["0304750000"]);
    const pl = docIn(s, "PL");
    pl.lines = pl.lines!.slice(0, 1).map((l) => ({ ...l, batch: "PF-2609", produced: "2026-08-20", expires: "2027-08-20" }));
    s.etd = "2026-09-25T00:00:00.000Z";
    s.eta = "2026-10-20T00:00:00.000Z";
    return s;
  };

  it("a veterinary certificate for the batch shipped, issued after it was made and before it left, is for these goods", () => {
    const s = fish();
    attach(s, "VET", { date: "2026-09-22", produced: "2026-08-20", covers: { batches: ["PF-2609"] } });
    const c = checkOf(s, "certificate-goods")!;
    expect(c.state).toBe("pass");
    expect(c.label.en).toBe("Veterinary certificate is for these goods");
  });

  it("one naming a batch the packing list doesn't ship, or issued after the goods left, goes back to its sender", () => {
    const s = fish();
    attach(s, "VET", { date: "2026-09-28", covers: { batches: ["PF-2601"] } });
    const c = checkOf(s, "certificate-goods")!;
    expect(c.state).toBe("fail");
    expect(c.detail.en).toMatch(/names batch PF-2601, while the packing list has batch PF-2609/);
    expect(c.detail.en).toMatch(/28 Sept? 2026/);
    expect(row(s, "VET").state).toBe("needs_correction");
  });

  it("one dated before the goods were made is no certificate for them", () => {
    const s = fish();
    attach(s, "VET", { date: "2026-08-10", covers: { batches: ["PF-2609"] } });
    const c = checkOf(s, "certificate-goods")!;
    expect(c.state).toBe("fail");
    expect(c.detail.en).toMatch(/10 Aug 2026, before the goods were made \(20 Aug 2026\)/);
  });

  it("fish in date on arrival passes; fish that runs out by then goes back to the seller on its packing list", () => {
    const s = fish();
    expect(checkOf(s, "shelf-life")?.state).toBe("pass");
    docIn(s, "PL").lines![0].expires = "2026-10-15";
    const c = checkOf(s, "shelf-life")!;
    expect(c.state).toBe("fail");
    expect(c.detail.en).toMatch(/runs out on 15 Oct 2026, by the time it arrives/);
    expect(row(s, "PL").state).toBe("needs_correction");
  });

  it("a packing list without the expiry date goes back too: the shelf life is checked against it (ТР ТС 021/2011)", () => {
    const s = fish();
    delete docIn(s, "PL").lines![0].expires;
    const c = checkOf(s, "shelf-life")!;
    expect(c.state).toBe("fail");
    expect(c.detail.en).toMatch(/The packing list gives no expiry date for .*: the shelf life of each food item on arrival is checked against it \(.*021\/2011.*\)/);
    expect(c.detail.ru).toMatch(/ТР ТС 021\/2011/);
  });

  it("spices aren't food of animal origin: no shelf-life check without expiry dates to read", () => {
    expect(checkOf(file(), "shelf-life")).toBeUndefined();
  });
});

describe("a certificate of analysis for each batch", () => {
  it("every batch shipped has one naming it; a batch without one, or one naming a batch not shipped, fails", () => {
    const s = file();
    const pl = docIn(s, "PL");
    pl.lines = pl.lines!.map((l, i) => ({ ...l, batch: `SP-${i + 1}` }));
    const coa = attach(s, "COA", { date: "2026-09-15", covers: { batches: pl.lines.map((l) => l.batch!) } });
    expect(checkOf(s, "analysis-batches")?.state).toBe("pass");
    coa.covers = { batches: ["SP-1", "SP-9"] };
    const c = checkOf(s, "analysis-batches")!;
    expect(c.state).toBe("fail");
    if (pl.lines.length > 1) expect(c.detail.en).toMatch(/SP-2 on the packing list has no certificate of analysis/);
    expect(c.detail.en).toMatch(/names batch SP-9, not on the packing list/);
  });
});

describe("medicines (Federal Law No. 61-FZ)", () => {
  it("the invoice names the maker and each batch's dates; one without them is flagged", () => {
    const s = file();
    goods(s, ["3004100001"]);
    const inv = docIn(s, "INV");
    inv.producerName = "Zhejiang Huahai Pharmaceutical Co., Ltd.";
    inv.lines = inv.lines!.slice(0, 1).map((l) => ({ ...l, batch: "HH-26091", produced: "2026-07-01", expires: "2028-07-01" }));
    const ok = checkOf(s, "invoice-maker")!;
    expect(ok.state).toBe("pass");
    expect(ok.detail.en).toMatch(/Zhejiang Huahai/);
    delete inv.producerName; delete inv.lines[0].expires;
    const c = checkOf(s, "invoice-maker")!;
    expect(c.state).toBe("warn");
    expect(c.detail.en).toMatch(/the maker/);
  });
});

describe("vehicles and radio-electronic means: the type approval (ТР ТС 018/2011, пп. 7, 8)", () => {
  it("a radio-electronic model is not matched against a vehicle's type approval", () => {
    const s = file();
    goods(s, ["8517620009"], { model: ["RT-AX58"] });
    attach(s, "TYPE", { date: "2026-06-01", validUntil: "2029-06-01", covers: { models: ["OTHER"] } });
    expect(checkOf(s, "type-approval")).toBeUndefined();
  });

  it("the type approval covers the vehicle models invoiced; a model it doesn't name fails", () => {
    const s = file();
    goods(s, ["8703231900", "8703231900"], { model: ["RT-AX58", "RT-AX88"] });
    const t = attach(s, "TYPE", { date: "2026-06-01", validUntil: "2029-06-01", covers: { models: ["RT-AX58", "RT-AX88"] } });
    expect(checkOf(s, "type-approval")?.state).toBe("pass");
    t.covers = { models: ["RT-AX58"] };
    const c = checkOf(s, "type-approval")!;
    expect(c.state).toBe("fail");
    expect(c.detail.en).toMatch(/RT-AX88/);
    // a line the invoice gives no model for can't be compared: it is said, never passed unseen
    t.covers = { models: ["RT-AX58", "RT-AX88"] };
    for (const l of [...(docIn(s, "INV").lines ?? []), ...s.lines]) if (l.model === "RT-AX88") delete l.model;
    const u = checkOf(s, "type-approval")!;
    expect(u.state).toBe("warn");
    expect(u.detail.en).toMatch(/line 2/);
  });
});

describe("paid in advance", () => {
  it("the transfer went in the proforma's currency into its account; another account is flagged for both parties", () => {
    const s = file();
    s.payment = "advance";
    attach(s, "PROFORMA", { date: "2026-09-01", currency: "USD", total: 12000, payAccount: "CN12 3456 7890" });
    const tf = attach(s, "SETTLE", { date: "2026-09-05", currency: "USD", total: 12000, payAccount: "CN12 3456 7890" });
    expect(checkOf(s, "transfer")?.state).toBe("pass");
    tf.payAccount = "HK99 0000 1111";
    const c = checkOf(s, "transfer")!;
    expect(c.state).toBe("warn");
    expect(c.detail.en).toMatch(/HK99 0000 1111/);
  });
});

describe("live animals (Решение КТС № 317)", () => {
  it("enter only through a post Rosselkhoznadzor's list gives veterinary control, whoever carries it out; a post inland is flagged, goods of the Union come to no post", () => {
    // (the list's border posts Sila serves: its own service's, and the free port of Vladivostok's and Order 1255-р's, customs' officials')
    for (const p of ["naushki", "derbent", "zabaikalsk", "astrakhan", "grodekovo", "yarag_kazmalyar", "olya", "makhachkala", "adler", "nizhny_zaramag"]) expect(VET_POSTS, p).toContain(p);
    expect(["vladivostok", "pogranichny", "grodekovo", "zabaikalsk", "naushki", "yarag_kazmalyar"].map((p) => POSTS[p].sanitary)).toEqual(Array(6).fill("fts"));
    expect(POSTS.spb.sanitary).toBe("fsvps");
    expect(VET_POSTS).not.toContain("moscow_rail");
    const s = file();
    goods(s, ["0102291000"]);
    expect(checkOf(s, "entry")).toBeUndefined();
    s.post = "moscow_rail";
    const c = checkOf(s, "entry")!;
    expect(c.state).toBe("fail");
    expect(c.detail.en).toMatch(/veterinary control/);
    s.post = "";
    expect(checkOf(s, "entry")).toBeUndefined();
  });
});
