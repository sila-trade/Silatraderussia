import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { RULES } from "@core/catalog";
import { COMMANDS, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { seed } from "@core/seed";
import { ruOf } from "../../web/src/lib/i18n";
import { againstTerms } from "@core/bank";
import { sheetRows } from "@core/filing";
import { arrivalVessel, blComplete, originClaim, recheck } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { currencies, dutyEstimate, hasRate, setRates, toRub } from "@core/tariff";
import { valuationOf } from "@core/valuation";
import { cifUplift, signalsOf, weighedLines } from "@core/signals";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { scenarioState } from "../src/core/fixtures";
import { withProducts } from "./products";

// Fixed rules on what documents say, as the live runs found them wanting.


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

describe("amounts in roubles", () => {
  it("only at a rate there is: a currency without one gives no estimate and no comparison", () => {
    setRates({ USD: 0.3065, EUR: 0.335, JPY: 0.00205 }, { date: "2026-10-04", source: "Bank of Russia" });
    expect(hasRate("jpy")).toBe(true);
    expect(toRub(1000, "JPY")).toBeCloseTo(2.05, 5);
    expect(hasRate("XYZ")).toBe(false);
    expect(toRub(1000, "XYZ")).toBeNaN();
    const line = { hs: "9405420039", desc: { en: "LED panels" }, qty: 100, unit: "pcs", value: 1000, netKg: 50, grossKg: 60, origin: "CN" } as never;
    expect(dutyEstimate([line], { currency: "JPY" })).toMatchObject({ rated: true, rub: 0.205 });
    expect(dutyEstimate([line], { currency: "XYZ" })).toMatchObject({ rated: false });
    const table = { "940542-CN": { usdKg: 6.25, years: "2023–2025" } };
    expect(valuationOf(line, { currency: "USD" }, table)).toBeDefined();
    expect(valuationOf(line, { currency: "XYZ" }, table)).toBeUndefined();
    // the pickers offer them, the usual ones first
    expect(currencies().slice(0, 3)).toEqual(["RUB", "CNY", "INR"]);
    expect(currencies()).toContain("JPY");
  });
});

describe("a value against Russia's imports of the same product", () => {
  it("leaves out a country's price far from the world's: a few shipments of another product under the code", () => {
    setRates({ USD: 0.3065 }, { date: "2026-10-04", source: "Bank of Russia" });
    // feed pellets at USD 0.42 a kilo; Russia's imports of 2309.90 from Romania average USD 24.65 (a premix's few tonnes)
    const feed = { hs: "2309909609", desc: { en: "Feed pellets" }, qty: 60000, unit: "kg", value: 25200, netKg: 60000, grossKg: 60600, origin: "RO" } as never;
    const table = { "230990-RO": { usdKg: 24.65, years: "2023–2025" }, "230990-WLD": { usdKg: 0.96, years: "2023–2025" } };
    const v = valuationOf(feed, { currency: "USD" }, table)!;
    expect(v.world).toBe(true);
    expect(v.ratio).toBeCloseTo(0.4375, 3);
    // within three times the world's, the country's own price stands
    expect(valuationOf(feed, { currency: "USD" }, { ...table, "230990-RO": { usdKg: 1.5, years: "2023–2025" } })!.world).toBe(false);
  });

  it("is compared like for like: at its share of the CIF value, once the freight an FOB price leaves out is in", () => {
    setRates({ USD: 0.3065 }, { date: "2026-10-04", source: "Bank of Russia" });
    const line = { hs: "9405420039", desc: { en: "LED panels" }, qty: 100, unit: "pcs", value: 800, netKg: 200, grossKg: 220, origin: "CN" } as never;
    const table = { "940542-CN": { usdKg: 6.25, years: "2023–2025" } };
    // USD 4 a kilo FOB is 64% of a CIF benchmark; with the freight a quarter on top, USD 5 is 80%
    expect(valuationOf(line, { currency: "USD" }, table)!.ratio).toBeCloseTo(0.64, 2);
    expect(valuationOf(line, { currency: "USD", uplift: 1.25 }, table)!.ratio).toBeCloseTo(0.8, 2);
    // a file's invoice on FOB terms: nothing to compare until its freight invoice is in, then the freight counts
    const st = scenarioState("demo");
    const s = st.shipments.find((x) => x.id === "SF-26-0377")!;
    const inv = st.docs[s.checklist.find((i) => i.type === "INV")!.doc!];
    // on CFR terms the price carries the freight already
    // (each line's own: the freight is shared by gross weight, so the file's is the lines' mean by value, DT-02)
    const mean = () => { const up = cifUplift(st, s)!, ls = weighedLines(st, s); return up.reduce((a, u, i) => a + u * ls[i].value, 0) / ls.reduce((a, l) => a + l.value, 0); };
    expect(mean()).toBeCloseTo(1, 2);
    inv.incoterm = "FOB Ningbo";
    for (const id of s.docs) if (st.docs[id]?.type === "FREIGHT") delete st.docs[id];
    s.docs = s.docs.filter((id) => st.docs[id]);
    for (const i of s.checklist) if (i.type === "FREIGHT") delete i.doc;
    expect(cifUplift(st, s)).toBeUndefined();
    expect(signalsOf(st, s).some((x) => x.key.startsWith("valuation-"))).toBe(false);
    const amount = inv.total ?? (inv.lines ?? []).reduce((n, l) => n + l.value, 0);
    st.docs["D-FREIGHT-T"] = { ...inv, id: "D-FREIGHT-T", type: "FREIGHT", total: amount / 4, lines: undefined, incoterm: undefined } as never;
    s.docs.push("D-FREIGHT-T");
    expect(mean()).toBeCloseTo(1.25, 2);
  });
});

describe("the vessel the goods arrive on (QA CF-08)", () => {
  it("is the one the line's agent names on its delivery order, the goods transshipped onto it; else the bill's", () => {
    const bl = { id: "D-BL", type: "BL", vessel: "MSC AURORA", voyage: "FA642W", transshipAt: "Busan" };
    const file = { id: "SF-1", mode: "sea", checklist: [{ type: "BL", doc: "D-BL" }, { type: "DO", doc: "D-DO" }], docs: [], checks: [] } as never;
    expect(arrivalVessel({ docs: { "D-BL": bl } } as never, file)).toMatchObject({ vessel: "MSC AURORA", voyage: "FA642W", doc: bl });
    const order = { id: "D-DO", type: "DO", vessel: "SINOKOR VOSTOK", voyage: "2611N" };
    expect(arrivalVessel({ docs: { "D-BL": bl, "D-DO": order } } as never, file)).toMatchObject({ vessel: "SINOKOR VOSTOK", voyage: "2611N", doc: order });
    // (an order naming no vessel leaves the bill's)
    expect(arrivalVessel({ docs: { "D-BL": bl, "D-DO": { ...order, vessel: " " } } } as never, file)).toMatchObject({ vessel: "MSC AURORA", doc: bl });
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

describe("the tariff preference, proof by proof (EAEU Treaty Art. 36; Решение Совета ЕЭК № 60)", () => {
  // paint brushes (9603 40 100 0, 11% under the ЕТТ), on the developing countries' list: of Egypt, 75% of the rate on a
  // form A certificate from its authorised body, within 12 months of its issue, shipped straight from Egypt
  const AT = "2026-10-01T09:00:00.000Z";
  const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" };
  const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: [...n].map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
  const brushes = (origin = "EG", value = 10000) => ({ hs: "9603401000", desc: { en: "Paint brushes", ru: "Кисти малярные" }, unit: "PCE", origin, qty: 1000, unitPrice: value / 1000, value, netKg: 1800, grossKg: 2000, packages: 100 });
  const make = (o: { from?: string; value?: number; coo?: Record<string, unknown> | false; lines?: ReturnType<typeof brushes>[] } = {}) => {
    resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); installServerEnv(); loadTariffFile(tariffPath());
    const st = seed(AT);
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "EG", ...(o.from ? { from: o.from } : {}), post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: ["9603401000"], share: true, broker: "tpartner", payment: "open", billKind: "swb", eta: "2026-10-30T09:00:00.000Z" }) as NewShipment) as string;
    const s = st.shipments.find((x) => x.id === id)!;
    const item = (t: string) => s.checklist.find((i) => i.type === t && !i.part && !i.question)!;
    const lines = o.lines ?? [brushes("EG", o.value)];
    const total = lines.reduce((a, l) => a + l.value, 0);
    FORM.submitDocument(st, seller, id, item("INV").key, pdf(`INV-${id}`), "link", undefined, { number: `INV-${id}`, currency: "USD", incoterm: "CIF Saint Petersburg", total, grossKg: 2000, packages: 100, marks: "GULF / SPB", lines } as never);
    if (o.coo !== false) FORM.submitDocument(st, seller, id, item("COO").key, pdf(`COO-${id}`), "link", undefined,
      { number: `A-${id}`, date: "2026-09-20", form: "a", issuedIn: "EG", issuingBody: "General Organization for Export and Import Control", lines: [brushes("EG", o.value)], ...o.coo } as never);
    // (the transport document: loaded at Alexandria, not transshipped, which is what shows the goods came straight from Egypt)
    if (!o.from) {
      const bl = item("BL");
      for (const p of [seller, imp, { org: "tpartner", person: "p-orlov" }]) {
        try { FORM.submitDocument(st, p, id, bl.key, pdf(`BL-${id}`), "link", { dates: { etd: "2026-09-25", eta: "2026-10-30" } } as never,
          { number: "BL-1", date: "2026-09-25", onBoard: "2026-09-25", consignee: "gorizont", pol: "Alexandria", polCode: "EGALY", vessel: "X", voyage: "1", container: "MSKU1234565", packages: 100, grossKg: 2000 } as never); } catch { continue; }
        if (s.checklist.find((i) => i.key === bl.key)?.doc) break;
      }
    }
    return { st, s: st.shipments.find((x) => x.id === id)! };
  };
  const proof = (c: NonNullable<ReturnType<typeof originClaim>>, key: string) => c.proofs.find((p) => p.key === key)!;

  it("a certificate on form A from the country the goods are of, in time, the goods straight from it: the preference stands, its stake a quarter of the duty", () => {
    const { st, s } = make();
    const c = originClaim(st, s)!;
    expect([c.state, c.group, c.country]).toEqual(["pass", "developing", "EG"]);
    expect(c.proofs.map((p) => [p.key, p.state])).toEqual([["listed", "ok"], ["form", "ok"], ["issued", "ok"], ["valid", "ok"], ["direct", "ok"]]);
    expect(proof(c, "form").cite).toEqual([{ law: "eec-60-2018-current", art: "A1-24" }, { law: "eec-60-2018-current", art: "A1-32" }, { law: "eec-60-2018-current", art: "A1-39" }]);
    expect(c.goods[0].rate).toBe(2.75);
    expect(c.stake).toBe(Math.round(c.goods.reduce((a, g) => a + g.rub, 0)));
  });

  it("a general certificate doesn't back it: flagged with the duty at stake, the certificate never sent back", () => {
    const { st, s } = make({ coo: { form: "general" } });
    recheck(st, s);
    const c = s.checks.find((x) => x.key === "origin")!;
    expect(c.state).toBe("warn");
    expect(c.detail.en).toMatch(/^Tariff preference, 75% of the rate, claimed for goods of Egypt: paint brushes\. Not met: .*general certificate/);
    expect(ruOf(c.detail)).toMatch(/^Заявлена тарифная преференция \(75% ставки\), страна происхождения — Египет: кисти малярные\. Не выполнено:/);
    expect(s.checklist.find((i) => i.type === "COO")?.state).not.toBe("needs_correction");
    expect(signalsOf(st, s).find((x) => x.key === "check-origin")).toMatchObject({ level: "high", stake: expect.any(Number) });
    // the declaration sheet says the duty without the preference, as the file does
    const row = sheetRows(st, s, st.orgs[s.broker ?? "tpartner"], { L: (x: { en: string }) => x.en, tx: (en: string) => en, lang: "en" }).find((r) => r.k === "Duty, Sila's estimate");
    expect(row?.v).toMatch(/^About RUB\s.+: the tariff preference isn't borne out \(EAEU Common Customs Tariff as of .+\)$/);
  });

  it("the exporter's declaration of origin will do for a consignment of up to EUR 5,000, not above", () => {
    const small = make({ value: 4000, coo: { form: "declaration", issuingBody: undefined } });
    expect(proof(originClaim(small.st, small.s)!, "form")).toMatchObject({ state: "ok" });
    const big = make({ value: 20000, coo: { form: "declaration", issuingBody: undefined } });
    expect(proof(originClaim(big.st, big.s)!, "form")).toMatchObject({ state: "fails", detail: { en: expect.stringMatching(/above EUR 5,000 the preference needs a certificate on form A$/) } });
  });

  it("a document issued more than 12 months before the goods arrive fails; one issued elsewhere than the goods are of fails", () => {
    const old = make({ coo: { date: "2025-09-01" } });
    expect(proof(originClaim(old.st, old.s)!, "valid")).toMatchObject({ state: "fails", cite: [{ law: "eec-60-2018-current", art: "A1-29" }, { law: "eec-60-2018-current", art: "A1-35" }] });
    const abroad = make({ coo: { issuedIn: "AE" } });
    expect(proof(originClaim(abroad.st, abroad.s)!, "issued")).toMatchObject({ state: "fails" });
  });

  it("direct delivery cites the points of the Rules in force, as Decision No. 49 amended them, whose text speaks of the carriage (L3-05)", () => {
    const law = JSON.parse(readFileSync(path.join(__dirname, "../../web/public/law/eec-60-2018-current.json"), "utf8")) as { provisions: { id: string; text: { ru: string } }[] };
    const { st, s } = make();
    const direct = proof(originClaim(st, s)!, "direct");
    expect(direct.cite.map((c) => c.art)).toEqual(["A1-65", "A1-67", "A1-69"]);
    for (const c of direct.cite) {
      expect(c.law).toBe("eec-60-2018-current");
      expect(law.provisions.find((x) => x.id === c.art)?.text.ru, c.art).toMatch(/транспортировк|третьи[хм]? стран|таможенн\w+ контрол/i);
    }
    // (the rule's own source names the wording in force)
    expect(RULES.find((r) => r.id === "O-DIRECT")!.source.ru).toMatch(/№ 49/);
  });

  it("goods shipped from another country leave direct consignment to be shown by the transport documents", () => {
    const { st, s } = make({ from: "AE" });
    const c = originClaim(st, s)!;
    expect(proof(c, "direct")).toMatchObject({ state: "open", detail: { en: expect.stringMatching(/^Shipped from the United Arab Emirates: /) } });
    expect(c.state).toBe("warn");
  });

  it("a mixed consignment: goods of another user country the certificate leaves out are flagged, not sent back, and stay out of the claim", () => {
    const fans = { ...brushes("BD"), hs: "8414510000", desc: { en: "Table fans", ru: "Вентиляторы настольные" } };
    const { st, s } = make({ lines: [brushes("EG"), fans] });
    s.lines.push({ ...s.lines[0], hs: "8414510000", desc: fans.desc, origin: "BD" });
    recheck(st, s);
    const c = s.checks.find((x) => x.key === "origin")!;
    expect(c).toMatchObject({ state: "warn", detail: { en: expect.stringMatching(/^Table fans, of Bangladesh, isn't on the certificate of origin, form A: no document of origin on the file covers it/) } });
    expect(s.checklist.find((i) => i.type === "COO")?.state).not.toBe("needs_correction");
    expect(originClaim(st, s)!.lines.map((l) => l.origin)).toEqual(["EG"]);
  });

  it("no claim at all for goods of a country outside the system, or goods the list leaves out", () => {
    const cn = make({ coo: false, lines: [brushes("CN")] });
    expect(originClaim(cn.st, cn.s)).toBeUndefined();
    const heaters = make({ coo: false, lines: [{ ...brushes("EG"), hs: "8516101100" }] });
    expect(originClaim(heaters.st, heaters.s)).toBeUndefined();
  });
});

