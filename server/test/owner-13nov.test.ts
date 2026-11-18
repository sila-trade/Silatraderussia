import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { docOn } from "@core/catalog";
import { startEntry } from "@core/entry-rules";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The owner's answers of 13 November to the questions from the by-hand runs M1-M11 (docs/build/RUN-PLAN.md D585 on).

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const actor = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t && !i.question)!;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

describe("the first point of entry's declaration is named by what it states (owner, 13 November, Q6)", () => {
  it("goods that passed on in transit under seal come under a transit declaration; duty paid there, the first entry's", () => {
    const id = COMMANDS.createShipment(st, { org: "gulf", person: "p-fatima" }, { mode: "land", country: "CN", post: "nuwaiseeb", exporter: "ningbo", currency: "USD", incoterm: "CPT Nuwaiseeb",
      codes: ["940542000000"], share: true, broker: "mirqab", payment: "open", multimodal: true } as never) as string;
    const s0 = file(id);
    if (s0.awaitingBroker && s0.brokerAskedAt) COMMANDS.acceptShipment(st, actor(s0.awaitingBroker), id);
    const send = (dutyPaid: boolean, n: string) => {
      const e = { ...startEntry("ENTRYDECL", file(id), st), number: n, date: "2026-09-28", issuedIn: "SA", issuingBody: "King Abdulaziz Port customs, Dammam", dutyPaid };
      FORM.submitDocument(st, actor(item(id, "ENTRYDECL").owner), id, item(id, "ENTRYDECL").key, pdf(n), "link", undefined, e as never);
    };
    expect(docOn(file(id), "ENTRYDECL").en).toBe("Customs declaration at the first point of entry");
    send(false, "DMM-26-T-3116045");
    expect(item(id, "ENTRYDECL").label).toEqual({ en: "Transit declaration", ar: "بيان العبور" });
    expect(docOn(file(id), "ENTRYDECL").en).toBe("Transit declaration");
    // a corrected one that shows the duty paid there names itself back
    send(true, "DMM-26-I-3116046");
    expect(item(id, "ENTRYDECL").label.en).toBe("Customs declaration at the first point of entry");
    expect(file(id).transit).toBeUndefined();
  });
});

describe("the goods' English name is read whole on the file's own page (owner, 13 November, Q5)", () => {
  it("lists keep the short name; the file's title has it whole", () => {
    const id = COMMANDS.createShipment(st, { org: "gulf", person: "p-fatima" }, { mode: "sea", country: "CN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "CIF Shuwaikh",
      codes: ["940511000000"], share: true, broker: "mirqab", payment: "open", billKind: "swb" } as never) as string;
    const s = file(id);
    expect(s.goods.en).toMatch(/…$/);
    expect(s.goodsWhole?.en).toMatch(/^Chandeliers and other electric ceiling or wall lighting fittings/);
    expect(s.goodsWhole?.en).not.toMatch(/…$/);
    expect(s.goodsWhole?.ar).toBe(s.goods.ar);
  });
});

describe("goods consigned to the collecting bank after the documents went back unpaid (owner, 13 November, Q1; F39, F40)", () => {
  it("the seller instructs the bank on them, the bank releases where it names, and the file stays open until it does", async () => {
    const { dueFrom } = await import("@core/bank");
    const { goodsAtBankWords } = await import("@core/bank-words");
    const { closeOf } = await import("@core/file-words");
    const { planFor } = await import("@core/plan");
    const { viewFor } = await import("@core/view");
    resetEnv(); st = seed(AT);
    const FILE = "SF-26-0415", seller = { org: "siam", person: "p-somchai" }, bank = { org: "qibla", person: "p-dalal" }, imp = actor("kap");
    const words = { L: (x: { en: string }) => x.en, lang: "en" as const, tx: (en: string) => en };
    const planOf = (org: string) => {
      const v = viewFor(st, org), s = v.shipments.find((x) => x.id === FILE)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
      return planFor(s, { ws: "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as never, Date.parse(AT), words as never);
    };
    const itemOf = (t: string) => file(FILE).checklist.find((i) => i.type === t)!;
    Object.assign(file(FILE), { payment: "cad", collection: "dp", collecting: undefined, order: { org: "siam", answer: "accepted", at: AT, by: "p-somchai" }, bankHold: { bank: "qibla" } });
    for (const r of st.reviews) if (r.shipment === FILE) r.state = "done" as never;
    COMMANDS.answerCollection(st, bank, FILE, true, "QB-COL");
    COMMANDS.setCollectionTerms(st, seller, FILE, { account: "TH12", charges: "drawer", protest: true, onUnpaid: "protest" });
    const set = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, set, "");
    COMMANDS.receiveOriginals(st, bank, FILE, set, "QB-IN");
    const x = (st.bankSets ?? []).find((y) => y.id === set)!, d = dueFrom(st, x);
    COMMANDS.sendAdvice(st, bank, FILE, set, undefined, { number: "PAY-1", currency: (d?.currency ?? "USD").toUpperCase(), total: d?.total ?? 1000 });
    COMMANDS.recordBankAct(st, bank, FILE, set, "unpaid", "QB-UNP");
    COMMANDS.recordBankAct(st, bank, FILE, set, "returned", "QB-PRT");
    // the seller reads that the bank holds the goods for it, and is asked to instruct it
    const p0 = planOf("siam")!;
    expect(p0.tone).toBe("do");
    expect(p0.body).toMatch(/The goods are consigned to the bank, which holds them at your disposal\. Instruct it to release them to Kuwait Auto Parts if it pays after all, or to another party you name, or to keep them\.$/);
    expect(p0.primary).toMatchObject({ kind: "goodsInstruction", label: "Instruct the bank on the goods" });
    // the file can't be closed from under the bank
    expect(closeOf(st, file(FILE), imp).goods).toBe("qibla");
    expect(() => COMMANDS.cancelShipment(st, imp, FILE, "Sale off")).toThrow(/Qibla Bank holds the goods consigned to it: the file stays open until it records them released/);
    // only the seller instructs, and names the party
    expect(() => COMMANDS.instructBankOnGoods(st, imp, FILE, "keep")).toThrow(/Only the seller instructs/);
    expect(() => COMMANDS.instructBankOnGoods(st, seller, FILE, "release", " ")).toThrow(/Name the party/);
    COMMANDS.instructBankOnGoods(st, seller, FILE, "release", "Al Rawdah Foods, Kuwait");
    expect(planOf("siam")?.body).toMatch(/You instructed the bank on .+ to release the goods consigned to it to Al Rawdah Foods, Kuwait\. It records the release here\.$/);
    expect(planOf("siam")?.secondary).toMatchObject({ kind: "goodsInstruction", label: "Change your instruction" });
    // the bank's lead follows the instruction
    expect(planOf("qibla")).toMatchObject({ tone: "do", title: "Release the goods to Al Rawdah Foods, Kuwait" });
    expect(planOf("qibla")?.body).toMatch(/^Siam Tyre Industry instructed you on .+ to release them to Al Rawdah Foods, Kuwait\. Record it with your reference\.$/);
    const w = goodsAtBankWords(st, file(FILE), "qibla", { can: true })!;
    expect(w.body?.en).toMatch(/^Siam Tyre Industry instructed you on .+ to release the goods to Al Rawdah Foods, Kuwait\. You endorse the bill of lading to it, and record it under your reference\.$/);
    expect(w.instructedTo).toBe("Al Rawdah Foods, Kuwait");
    // the bank releases them there; the hold ends
    COMMANDS.releaseGoods(st, bank, FILE, "QB-REL-9", "Al Rawdah Foods, Kuwait");
    expect(file(FILE).bankHold?.released).toMatchObject({ ref: "QB-REL-9", to: "Al Rawdah Foods, Kuwait" });
    expect(closeOf(st, file(FILE), imp).goods).toBeUndefined();
    expect(() => COMMANDS.instructBankOnGoods(st, seller, FILE, "keep")).toThrow(/Only the seller instructs/);
  });
});

describe("a document the importer asked for goes on like its others, where customs or the broker use it (owner, 13 November, Q3; F86)", () => {
  it("sent automatically to customs and the broker; never offered to another supplier", async () => {
    const { releasePlan, seesDoc } = await import("@core/view");
    const { shareTargets } = await import("@core/policy");
    const imp = { org: "gulf", person: "p-fatima" };
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "CIF Shuwaikh",
      codes: ["940542000000"], share: true, broker: "mirqab", payment: "open", billKind: "swb", autoRelease: true } as never) as string;
    const s0 = file(id);
    if (s0.awaitingBroker && s0.brokerAskedAt) COMMANDS.acceptShipment(st, actor(s0.awaitingBroker), id);
    COMMANDS.addInvoice(st, imp, id, { name: "Foshan Gaoming Tiles", email: "export@gaoming.example", country: "CN" });
    const other = file(id).suppliers!.find((o) => o !== "ningbo")!;
    // the importer asks its first supplier for a certificate of origin the file's rules don't ask (customs uses one)
    expect(file(id).checklist.some((i) => i.type === "COO" && i.owner === "ningbo")).toBe(false);
    COMMANDS.askDocument(st, imp, id, "COO", "ningbo");
    const ask = file(id).checklist.find((i) => i.type === "COO" && i.owner === "ningbo" && i.asker === "gulf")!;
    expect(ask).toBeTruthy();
    // its share options never name the other supplier
    expect(shareTargets(st, file(id), actor("ningbo"), ask)).not.toContain(other);
    FORM.submitDocument(st, actor("ningbo"), id, ask.key, pdf("coo-ningbo"), "link", undefined, { number: "CCPIT-26-3116", date: "2026-09-29", issuedIn: "CN", issuingBody: "CCPIT Ningbo", form: "general", lines: [] } as never);
    const doc = file(id).checklist.find((i) => i.key === ask.key)!.doc!;
    // sent on automatically, as the importer's other documents are: the broker and customs see it
    const { usersOf, CUSTOMS } = await import("@core/view");
    expect(releasePlan(st, file(id))?.plan.find((x) => x.doc === doc)).toBeUndefined();
    expect(seesDoc(st, file(id), "mirqab", doc)).toBe(true);
    // customs uses it: it goes there with the commercial set, as the importer's other documents do
    expect(usersOf(st, file(id), "COO", doc)).toContain(CUSTOMS);
    expect(seesDoc(st, file(id), other, doc)).toBe(false);
  });
});

describe("commercial samples of no commercial value up to SAR 5,000: the declaration claims their exemption (owner, 13 November, Q4; F74)", () => {
  it("claimed under the limit, with the duty it would lift; not over it", async () => {
    const { dutySaid, samplesClaim, sheetRows } = await import("@core/filing");
    const { setRates } = await import("@core/tariff");
    // (the Central Bank of Kuwait's rates, as the server loads them; the riyal's is what the limit is converted at)
    setRates({ USD: 0.307, SAR: 0.0818 }, { date: "2026-09-30", source: "Central Bank of Kuwait" });
    const W = { L: (x: { en: string }) => x.en, tx: (en: string) => en, lang: "en" as const };
    const samples = (value: number) => {
      const id = COMMANDS.createShipment(st, { org: "gulf", person: "p-fatima" }, { mode: "air", country: "CN", post: "airport", exporter: "ningbo", currency: "USD", incoterm: "CPT Kuwait Airport",
        codes: ["940542000000"], share: true, broker: "mirqab", payment: "ncv" } as never) as string;
      const s0 = file(id);
      if (s0.awaitingBroker && s0.brokerAskedAt) COMMANDS.acceptShipment(st, actor(s0.awaitingBroker), id);
      FORM.submitDocument(st, actor(item(id, "INV").owner), id, item(id, "INV").key, pdf(`inv-${value}`), "link", undefined, { number: `PI-${value}`, date: "2026-09-29", currency: "USD", incoterm: "CPT Kuwait Airport",
        lines: [{ desc: { en: "LED panel lights, samples", ar: "ألواح إنارة LED، عينات" }, hs: "940542000000", qty: 4, unit: "pce", unitPrice: value / 4, value, netKg: 8, grossKg: 10, packages: 1, origin: "CN" }] } as never);
      return id;
    };
    const under = samples(300);
    expect(samplesClaim(st, file(under))).toBeTruthy();
    expect(dutySaid(st, file(under), W as never)).toMatch(/^None if customs grants the commercial samples exemption \(GCC Common Customs Law Art\. 104 bis\)\. KWD.+ otherwise$/);
    expect(sheetRows(st, file(under), st.orgs.mirqab, W as never).find((r) => r.k === "Exemption claimed")?.v).toBe("Commercial samples, value up to SAR 5,000 (GCC Common Customs Law Art. 104 bis)");
    const over = samples(2000);
    expect(samplesClaim(st, file(over))).toBeUndefined();
    expect(sheetRows(st, file(over), st.orgs.mirqab, W as never).some((r) => r.k === "Exemption claimed")).toBe(false);
  });
});
