import { beforeAll, describe, expect, it } from "vitest";
import { approvedBody } from "@core/agency";
import { againstTerms } from "@core/bank";
import { RULES } from "@core/catalog";
import { sheetRows } from "@core/filing";
import { blComplete, originClaim, recheck, ruleApplies, itemFor } from "@core/engine";
import { resetEnv } from "@core/env";
import { currencies, dutyEstimate, hasRate, lineOf, setRates, tariffLines, toKwd } from "@core/tariff";
import { valuationOf } from "@core/valuation";
import { cifUplift, signalsOf } from "@core/signals";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { scenarioState } from "../src/core/fixtures";

// Fixed rules on what documents say, as the live runs found them wanting.

describe("PAI's approved inspection bodies", () => {
  it("are recognised by their name's words in the issuer's full legal name", () => {
    expect(approvedBody("SGS-CSTC Standards Technical Services, Shenzhen")).toBe("SGS");
    expect(approvedBody("Intertek Testing Services Shanghai")).toBe("Intertek");
    expect(approvedBody("TUV Rheinland (Shanghai) Co., Ltd.")).toBe("TÜV Rheinland");
    expect(approvedBody("TÜV SÜD Product Service GmbH")).toBe("TÜV SÜD");
    expect(approvedBody("Bureau Veritas Consumer Products Services")).toBe("Bureau Veritas");
  });
  it("and not by a name that only begins the same", () => {
    expect(approvedBody("SGSX Trading Ltd")).toBeUndefined();
    expect(approvedBody("Bureau of Veritas")).toBeUndefined();
    expect(approvedBody("")).toBeUndefined();
  });
});

describe("a bill of lading ready to send or issue", () => {
  const bl = { number: "OLKNB2604417", booking: "OLK-BK-260417", vessel: "MSC AURORA", voyage: "FA642W", pol: "Ningbo", onBoard: "2026-10-04T00:00:00.000Z", eta: "2026-10-28T00:00:00.000Z",
    goods: [{ desc: "LED panel lights", packages: 240 }], containers: [] as { no: string; seal: string }[] };
  it("has its number, booking, vessel, voyage, date and goods; a full container its number and seal", () => {
    // no containers is a shared one only when the issuer says so, never assumed from the gap
    expect(blComplete(bl as never)).toBe(false);
    expect(blComplete({ ...bl, shared: true } as never)).toBe(true);
    expect(blComplete({ ...bl, shared: true, containers: [{ no: "MSKU1234565", seal: "SL4417201" }] } as never)).toBe(false);
    expect(blComplete({ ...bl, shared: true, number: " " } as never)).toBe(false);
    expect(blComplete({ ...bl, shared: true, pol: "" } as never)).toBe(false);
    expect(blComplete({ ...bl, shared: true, goods: [] } as never)).toBe(false);
    expect(blComplete({ ...bl, shared: true, goods: [{ desc: "LED panel lights", packages: 0 }] } as never)).toBe(false);
    expect(blComplete({ ...bl, containers: [{ no: "MSKU1234565", seal: "" }] } as never)).toBe(false);
    expect(blComplete({ ...bl, containers: [{ no: "MSKU1234565", seal: "SL4417201" }] } as never)).toBe(true);
  });
});

describe("Kuwait's tariff, HS 2022", () => {
  beforeAll(() => { loadTariffFile(tariffPath()); });
  it("has the headings HS 2022 added, with the agencies KGAC configures for them", () => {
    for (const code of ["240411100000", "382759000005", "852411000000", "854911000000", "880621100000", "880730000002"]) expect(lineOf(code), code).toBeDefined();
    expect(lineOf("880621100000")?.agencies).toEqual([83]);
    expect(lineOf("880621900000")?.agencies).toEqual([13]);
  });
  it("so a drone with a camera needs the Interior Ministry's security systems approval and the Civil Aviation Authority's permit, from the importer before it ships", () => {
    const s = { mode: "air", origin: { country: "CN" }, category: "general", etd: "2026-10-10T00:00:00.000Z", eta: "2026-10-11T00:00:00.000Z", lines: [{ hs: "880621100000" }], importer: "imp", exporter: "exp", broker: "brk" } as never;
    const kw = tariffLines([{ hs: "880621100000" }]);
    expect(kw!.flatMap((l) => l.agencies)).toContain(83);
    const items = RULES.filter((r) => ruleApplies(r, s, kw)).map((r) => itemFor(r, s, kw));
    // (Decree-Law 89/2026, Art. 12: both, whatever the tariff names on the line)
    expect(items.find((i) => i.type === "AGENCY")).toMatchObject({ agencies: [13, 83], owner: "imp", due: "before_shipping" });
  });
});

describe("amounts in dinars", () => {
  it("only at a rate there is: a currency without one gives no estimate and no comparison", () => {
    setRates({ USD: 0.3065, EUR: 0.335, JPY: 0.00205 }, { date: "2026-10-04", source: "Central Bank of Kuwait" });
    expect(hasRate("jpy")).toBe(true);
    expect(toKwd(1000, "JPY")).toBeCloseTo(2.05, 5);
    expect(hasRate("XYZ")).toBe(false);
    expect(toKwd(1000, "XYZ")).toBeNaN();
    const line = { hs: "940542000000", desc: { en: "LED panels", ar: "" }, qty: 100, unit: "pcs", value: 1000, netKg: 50, grossKg: 60, origin: "CN" } as never;
    expect(dutyEstimate([line], { currency: "JPY" })).toMatchObject({ rated: true, kwd: 0.103 });
    expect(dutyEstimate([line], { currency: "XYZ" })).toMatchObject({ rated: false });
    const table = { "940542-CN": { usdKg: 6.25, years: "2023–2025" } };
    expect(valuationOf(line, { currency: "USD" }, table)).toBeDefined();
    expect(valuationOf(line, { currency: "XYZ" }, table)).toBeUndefined();
    // the pickers offer them, the usual ones first
    expect(currencies().slice(0, 3)).toEqual(["USD", "EUR", "KWD"]);
    expect(currencies()).toContain("JPY");
  });
});

describe("a value against Kuwait's imports of the same product", () => {
  it("leaves out a country's price far from the world's: a few shipments of another product under the code", () => {
    setRates({ USD: 0.3065 }, { date: "2026-10-04", source: "Central Bank of Kuwait" });
    // feed pellets at USD 0.42 a kilo; Kuwait's imports of 2309.90 from Romania average USD 24.65 (a premix's few tonnes)
    const feed = { hs: "230990949999", desc: { en: "Feed pellets", ar: "" }, qty: 60000, unit: "kg", value: 25200, netKg: 60000, grossKg: 60600, origin: "RO" } as never;
    const table = { "230990-RO": { usdKg: 24.65, years: "2023–2025" }, "230990-WLD": { usdKg: 0.96, years: "2023–2025" } };
    const v = valuationOf(feed, { currency: "USD" }, table)!;
    expect(v.world).toBe(true);
    expect(v.ratio).toBeCloseTo(0.4375, 3);
    // within three times the world's, the country's own price stands
    expect(valuationOf(feed, { currency: "USD" }, { ...table, "230990-RO": { usdKg: 1.5, years: "2023–2025" } })!.world).toBe(false);
  });

  it("is compared like for like: at its share of the CIF value, once the freight an FOB price leaves out is in", () => {
    setRates({ USD: 0.3065 }, { date: "2026-10-04", source: "Central Bank of Kuwait" });
    const line = { hs: "940542000000", desc: { en: "LED panels", ar: "" }, qty: 100, unit: "pcs", value: 800, netKg: 200, grossKg: 220, origin: "CN" } as never;
    const table = { "940542-CN": { usdKg: 6.25, years: "2023–2025" } };
    // USD 4 a kilo FOB is 64% of a CIF benchmark; with the freight a quarter on top, USD 5 is 80%
    expect(valuationOf(line, { currency: "USD" }, table)!.ratio).toBeCloseTo(0.64, 2);
    expect(valuationOf(line, { currency: "USD", uplift: 1.25 }, table)!.ratio).toBeCloseTo(0.8, 2);
    // a file's invoice on FOB terms: nothing to compare until its freight invoice is in, then the freight counts
    const st = scenarioState("demo");
    const s = st.shipments.find((x) => x.id === "SF-26-0377")!;
    const inv = st.docs[s.checklist.find((i) => i.type === "INV")!.doc!];
    // on CFR terms the price carries the freight already
    expect(cifUplift(st, s)).toBeCloseTo(1, 2);
    inv.incoterm = "FOB Ningbo";
    for (const id of s.docs) if (st.docs[id]?.type === "FREIGHT") delete st.docs[id];
    s.docs = s.docs.filter((id) => st.docs[id]);
    for (const i of s.checklist) if (i.type === "FREIGHT") delete i.doc;
    expect(cifUplift(st, s)).toBeUndefined();
    expect(signalsOf(st, s).some((x) => x.key.startsWith("valuation-"))).toBe(false);
    const amount = inv.total ?? (inv.lines ?? []).reduce((n, l) => n + l.value, 0);
    st.docs["D-FREIGHT-T"] = { ...inv, id: "D-FREIGHT-T", type: "FREIGHT", total: amount / 4, lines: undefined, incoterm: undefined } as never;
    s.docs.push("D-FREIGHT-T");
    expect(cifUplift(st, s)).toBeCloseTo(1.25, 2);
  });
});

describe("a credit's amount", () => {
  // the credit is the importer's copy of it, in the file: its number, amount and currency as stated
  const inv = { id: "D-INV", type: "INV", total: 23520, currency: "USD" };
  const lc = { id: "D-LC", type: "LC", number: "BB-ILC-1", total: 23520, currency: "USD" };
  const file = { id: "SF-1", currency: "USD", payment: "lc", checklist: [{ type: "INV", doc: "D-INV" }, { type: "LC", doc: "D-LC" }], docs: [], checks: [] } as never;
  it("the invoice is made out in the credit's currency, and within its amount (UCP 600 Art. 18 a)", () => {
    expect(againstTerms({ docs: { "D-INV": inv, "D-LC": lc } } as never, file).find((r) => r.label.en === "Amount")).toMatchObject({ ok: true, detail: { en: "Invoice USD 23,520; credit USD 23,520" } });
    expect(againstTerms({ docs: { "D-INV": { ...inv, currency: "EUR" }, "D-LC": lc } } as never, file).find((r) => r.label.en === "Amount"))
      .toMatchObject({ ok: false, detail: { en: "Invoice EUR 23,520. The credit is in USD, so the invoice must be in USD too" } });
    expect(againstTerms({ docs: { "D-INV": { ...inv, total: 24000 }, "D-LC": lc } } as never, file).find((r) => r.label.en === "Amount")).toMatchObject({ ok: false });
  });
});

describe("a duty-free origin through a free zone", () => {
  // the demo's desks: made in the UAE, sold and shipped by Jebel Ali Distribution from the Jebel Ali Free Zone, its
  // certificate naming Jebel Ali as the producer
  const desks = () => {
    resetEnv(); installServerEnv(); loadTariffFile(tariffPath());
    const st = scenarioState("demo");
    return { st, s: st.shipments.find((x) => x.id === "SF-26-0418")! };
  };
  // the claim is read proof by proof, as the rule lists them (GCC Unified Economic Agreement, Art. 3; Common Customs Law,
  // Art. 25, 85, 88): each proof shown, missing, open or failing, with its provision
  const proof = (c: NonNullable<ReturnType<typeof originClaim>>, key: string) => c.proofs.find((p) => p.key === key)!;
  it("fails when the producer is registered to trade goods, not make them", () => {
    const { st, s } = desks();
    const c = originClaim(st, s)!;
    expect(c.state).toBe("fail");
    expect(proof(c, "maker")).toMatchObject({ state: "fails", detail: { en: expect.stringMatching(/registered to trade goods/) }, cite: [{ law: "gcc-uea-1981", art: "3", item: "1" }] });
  });
  it("a claim the certificate doesn't back is flagged with the duty at stake, from the rule's parts; the certificate isn't sent back", () => {
    const { st, s } = desks();
    recheck(st, s);
    const c = s.checks.find((x) => x.key === "origin")!;
    expect(c.state).toBe("warn");
    expect(c.detail.en).toMatch(/^Claimed duty-free as GCC national products of the United Arab Emirates: .+\. Not met: .*GCC Unified Economic Agreement, Art\. 3\(1\)/);
    expect(s.checklist.find((i) => i.type === "COO")?.state).not.toBe("needs_correction");
    expect(signalsOf(st, s).find((x) => x.key === "check-origin")).toMatchObject({ level: "high", stake: expect.any(Number) });
    // the duty at stake is each line's duty at the tariff's rate
    const claim = originClaim(st, s)!;
    expect(claim.stake).toBe(Math.round(claim.goods.reduce((a, g) => a + g.kwd, 0)));
  });
  it("the declaration sheet shows the duty a failing claim leaves, as the file does, not none", () => {
    const { st, s } = desks();
    const claim = originClaim(st, s)!;
    const row = sheetRows(st, s, st.orgs[s.broker ?? "mirqab"], { L: (x: { en: string }) => x.en, tx: (en: string) => en, lang: "en" }).find((r) => r.k === "Duty, Sila's estimate");
    expect(row?.v).toMatch(/^About KWD\s.+: the duty-free claim isn't met$/);
    expect(claim.stake).toBeGreaterThan(0);
  });
  it("a producer Sila knows nothing of rests on its certificate: the issuing chamber vouches for it, nothing is asked", () => {
    const { st, s } = desks();
    for (const verified of ["pending", "verified"] as const) {
      st.orgs.jebel = { ...st.orgs.jebel, activity: undefined, freeZone: undefined, verified };
      const c = originClaim(st, s)!;
      expect(c.problems).toEqual([]);
      expect(c.proofs.find((p) => p.key === "maker")).toBeUndefined();
    }
  });
  it("a producer the certificate names that isn't a company on Sila is shown by its name, not as no producer", () => {
    const { st, s } = desks();
    const coo = st.docs[s.checklist.find((i) => i.type === "COO")!.doc!];
    st.orgs.jebel = { ...st.orgs.jebel, freeZone: undefined };
    Object.assign(coo, { producer: undefined, producerName: "Al-Kharj Dairy Industries Co." });
    expect(proof(originClaim(st, s)!, "producer")).toMatchObject({ state: "ok", detail: { en: "Al-Kharj Dairy Industries Co." } });
    expect(originClaim(st, s)!.problems).toEqual([]);
    coo.producerName = " ";
    expect(proof(originClaim(st, s)!, "producer")).toMatchObject({ state: "fails", detail: { en: "The certificate names no producer" } });
  });
  it("a mixed consignment's GCC certificate lists only the GCC goods: matched by goods, the rest flagged, not sent back", () => {
    const { st, s } = desks();
    const inv = st.docs[s.checklist.find((i) => i.type === "INV")!.doc!], coo = st.docs[s.checklist.find((i) => i.type === "COO")!.doc!];
    const eg = { ...s.lines[0], desc: { en: "Fresh tomatoes, grade 1", ar: "طماطم طازجة" }, hs: "070200000000", origin: "EG" };
    s.lines.push(eg);
    inv.lines = [...inv.lines!, eg];
    const pl = st.docs[s.checklist.find((i) => i.type === "PL")?.doc ?? ""];
    if (pl?.lines) pl.lines = [...pl.lines, eg];
    expect(coo.lines!.length).toBe(s.lines.length - 1);
    recheck(st, s);
    expect(s.checks.find((x) => x.key === "declared")?.detail.en ?? "").not.toMatch(/declares/);
    const c = s.checks.find((x) => x.key === "origin")!;
    expect(c).toMatchObject({ state: "warn", detail: { en: expect.stringMatching(/^Fresh tomatoes, grade 1, of Egypt, isn't on the GCC certificate: no certificate of origin on the file covers it \(duty-free under GAFTA needs an Arab certificate of origin\)/) } });
    expect(s.checklist.find((i) => i.type === "COO")?.state).not.toBe("needs_correction");
    // the GCC claim is the GCC goods' only
    expect(originClaim(st, s)!.lines.map((l) => l.origin)).not.toContain("EG");
  });
  it("a health certificate for other batches, or dated after the goods left, goes back to its sender and holds approval", () => {
    const { st, s } = desks();
    const pl = st.docs[s.checklist.find((i) => i.type === "PL")!.doc!];
    pl.lines = pl.lines!.map((l, i) => ({ ...l, batch: `PL-B-${i + 1}` }));
    st.docs["D-HC-T"] = { id: "D-HC-T", type: "HEALTH", number: "HC-1", date: "2026-10-19", submittedBy: s.exporter, at: "2026-10-19T08:00:00Z", covers: { batches: ["OTHER-9"] } } as never;
    const row = s.checklist.find((i) => i.type === "HEALTH");
    if (row) Object.assign(row, { state: "submitted", doc: "D-HC-T" });
    else s.checklist.push({ id: "it-hc", type: "HEALTH", owner: "exporter", state: "submitted", doc: "D-HC-T" } as never);
    s.etd = "2026-10-18";
    recheck(st, s);
    const c = s.checks.find((x) => x.key === "certificate-goods")!;
    expect(c.state).toBe("fail");
    // and the food batch it leaves out (MOH and PAFN match certificates to the packing list's batches)
    expect(c.detail.en).toMatch(/names batch OTHER-9, not on the packing list \(PL-B-1.*\); dated 19 Oct 2026, after the goods left on 18 Oct 2026; it doesn't name batch PL-B-2 on the packing list$/);
    expect(s.checklist.find((i) => i.type === "HEALTH")?.state).toBe("needs_correction");
    // the right one: dated before the goods left, for the batches shipped
    st.docs["D-HC-T"] = { ...st.docs["D-HC-T"], date: "2026-10-17", covers: { batches: ["PL-B-1", "PL-B-2"] } } as never;
    recheck(st, s);
    expect(s.checks.find((x) => x.key === "certificate-goods")?.state).toBe("pass");
  });
  it("fails for a factory registered to make goods inside the free zone too: what comes out of one is foreign", () => {
    const { st, s } = desks();
    st.orgs.jebel = { ...st.orgs.jebel, activity: "maker" };
    const c = originClaim(st, s)!;
    expect(c.state).toBe("fail");
    expect(c.proofs.filter((p) => p.state === "fails").map((p) => p.key)).toEqual(["zone"]);
    expect(proof(c, "zone")).toMatchObject({ detail: { en: expect.stringMatching(/Jebel Ali Free Zone/) }, cite: [{ law: "gcc-ccl", art: "85" }, { law: "gcc-ccl", art: "88" }] });
  });
});
