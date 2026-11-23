import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { applyCredit, COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { homeDay } from "../../web/src/lib/format";
import { kgIn, unitIn } from "../../web/src/lib/i18n";
import { asksLineCode, entryMissing, entryProblem, startEntry, toOrderOffered } from "@core/entry-rules";
import { makers, packedLines, sheetDuty, sheetRows, sheetSource } from "@core/filing";
import { banksToName, blDraft, brokersToName, goodToAdd, goodsLines, runChecks } from "@core/engine";
import { docNamed, docOn, entryKind } from "@core/catalog";
import { surrenderTitle } from "@core/acts-words";
import { fileFacts } from "../src/mail/templates";
import { checklistCard } from "@core/checklist-card";
import { roleOn } from "@core/parties-card";
import { roleIn } from "@core/inbox";
import { signalsOf } from "@core/signals";
import { overviewWords } from "@core/file-words";
import { ownFilePage } from "@core/own-page";
import { askedWords, cancelledLinkSub, linkHeadWords } from "@core/link-words";
import { planFor } from "@core/plan";
import { guideItemLine } from "@core/guide-words";
import { viewFor } from "@core/view";
import { canUndoReview } from "@core/policy";
import { collectionInstructionCard, orderAnswerCard } from "@core/party-cards";
import { collectionCard } from "@core/bank-card";
import { collectionStepsWords } from "@core/bank-words";
import { forwarderAsks, issuerOf, openedSinceAsked, supplierChoices, UNNAMED_AGENT } from "@core/engine";
import { openingWords } from "@core/goods-words";
import { askedBrief } from "@core/view";
import { briefCard } from "@core/requests-card";
import { stepsOf } from "@core/process";
import { payBankLabels, standsInBlock } from "@core/entry-words";
import { emptyForm, wizardModel } from "@core/wizard-page";
import { extrasFor, fileRoleOf } from "@core/library";

import { partyFilePage } from "@core/file-page";
import { antiDumping, antiDumpingSaid } from "@core/regulation/antidumping";
import { bankEmailDomain } from "@core/banks";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Fixes from the by-hand runs of 12 and 13 November on Test (M1 to M12: every configuration, banks, lines,
// forwarders and the customs posts acting), each held here (docs/build/RUN-PLAN.md, D506 on).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const actor = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
const tx = (en: string) => en;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t);
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
/** a document sent into its row by the company the row asks it of */
const send = (id: string, t: string, fields: Record<string, unknown>) => {
  const it = item(id, t)!;
  FORM.submitDocument(st, actor(it.owner), id, it.key, pdf(`${t}-${id}`), "link", undefined, fields as never);
};
const line = (l: Record<string, unknown>) => ({ desc: { en: "Ordinary Portland cement CEM I 42.5 N, in bulk", ar: "أسمنت بورتلاند" }, hs: "2523290000", qty: 0, unit: "pcs", unitPrice: 0, value: 0, netKg: 0, grossKg: 0, packages: 0, origin: "IR", ...l });
const open = (more: Record<string, unknown> = {}) => {
  const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
    codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "swb", ...more }) as string;
  const s = file(id);
  if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, actor(s.awaitingBroker), id);
  return id;
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

describe("the declaration at the first point of entry says nothing of the duty until its sender does (D506, M11 F109)", () => {
  it("a new form leaves the duty unanswered, and signing waits for the answer", () => {
    const e = { ...startEntry("ENTRYDECL", file("SF-26-0389"), st), number: "DMM-26-T-3116045", issuedIn: "SA", issuingBody: "King Abdulaziz Port customs, Dammam" };
    expect(e.dutyPaid).toBeUndefined();
    expect(entryProblem("ENTRYDECL", e, tx)).toMatch(/^Say whether the duty was paid there or the goods passed in transit/);
    expect(entryMissing("ENTRYDECL", e)).toContain("dutyPaid");
    // either answer signs: paid there, or carried on in transit under seal (Russia then collects it)
    expect(entryProblem("ENTRYDECL", { ...e, dutyPaid: false }, tx)).toBeNull();
    expect(entryProblem("ENTRYDECL", { ...e, dutyPaid: true }, tx)).toBeNull();
    expect(entryMissing("ENTRYDECL", { ...e, dutyPaid: false })).not.toContain("dutyPaid");
  });
});

describe("goods in bulk are weighed on the declaration and in its check (D507, M10 F113)", () => {
  it("each line's weight is the weight certificate's, and the weights check compares it with the bill", () => {
    const id = open({ country: "IR", post: "novorossiysk", incoterm: "CFR Novorossiysk", codes: ["2523290000"], payment: "advance", billKind: "paper", bulk: true, etd: "2026-09-28", eta: "2026-10-20" });
    send(id, "INV", { number: "HCC-CI-1405-3116", date: "2026-09-30", currency: "USD", incoterm: "CFR Port of Novorossiysk", lines: [line({ qty: 25000, unit: "tne", unitPrice: 46, value: 1_150_000 })] });
    send(id, "WEIGHT", { number: "SGS-BND-DS-26-3116", date: "2026-09-30", lines: [line({ netKg: 25_012_400, grossKg: 25_012_400 })], netKg: 25_012_400, grossKg: 25_012_400 });
    send(id, "BL", { number: "GP2611-BND-01", date: "2026-09-30", vessel: "MV Gulf Pioneer", voyage: "GP-2611", consignee: "gorizont", grossKg: 25_012_400, charterParty: "2026-09-02" });
    const p = packedLines(st, file(id), goodsLines(st, file(id)));
    expect(p.lines[0]).toMatchObject({ packages: 0, netKg: 25_012_400, grossKg: 25_012_400 });
    expect(p.total).toMatchObject({ netKg: 25_012_400, grossKg: 25_012_400 });
    const w = file(id).checks.find((c) => c.key === "weights")!;
    expect(w.state).toBe("pass");
    expect(w.detail.en).toMatch(/25,012,400 kg/);
  });
  it("without a weight certificate, a line counted in tonnes weighs its quantity", () => {
    const id = open({ country: "IR", post: "novorossiysk", incoterm: "CFR Novorossiysk", codes: ["2523290000"], payment: "advance", billKind: "paper", bulk: true, etd: "2026-09-28", eta: "2026-10-20" });
    send(id, "INV", { number: "HCC-CI-1405-3117", date: "2026-09-30", currency: "USD", incoterm: "CFR Port of Novorossiysk", lines: [line({ qty: 25000, unit: "tne", unitPrice: 46, value: 1_150_000 })] });
    expect(packedLines(st, file(id), goodsLines(st, file(id))).lines[0]).toMatchObject({ netKg: 25_000_000, grossKg: 25_000_000 });
    // and the check says what a bulk file still needs, not a packing list it never has
    expect(file(id).checks.find((c) => c.key === "weights")?.detail.en).toBe("Needs the weight certificate and the transport document");
  });
});

describe("customs' anti-dumping signal counts every line the measure covers (D508, M8 F90)", () => {
  it("two lines under one code: both named, the duty on both", () => {
    const id = open({ codes: ["7607119000", "7607119000"], currency: "RUB" });
    const foil = (desc: string, value: number) => ({ desc: { en: desc, ar: desc }, hs: "7607119000", qty: 10, unit: "kg", unitPrice: value / 10, value, netKg: 100, grossKg: 110, packages: 1, origin: "CN" });
    send(id, "INV", { number: "CZ-1", date: "2026-09-30", currency: "RUB", incoterm: "CIF Saint Petersburg", lines: [foil("Household aluminium foil", 1000), foil("Container foil", 500)] });
    const sig = signalsOf(st, file(id)).filter((x) => x.key.startsWith("antidumping-"));
    expect(sig).toHaveLength(1);
    expect(sig[0].text.en).toMatch(/^Household aluminium foil and container foil: anti-dumping duty: 20\.24% /);
    // 20.24% of the customs value of both lines, RUB 1,500
    expect(sig[0].text.en).toMatch(/\. About RUB 304$/);
  });
;
});

describe("the declaration sheet names every supplier's invoice (D509, M8 F117)", () => {
  it("two suppliers: both exporters, the invoices together as the source, both suppliers' marks", () => {
    const id = open({ incoterm: "FOB Ningbo", billKind: "paper", etd: "2026-09-28", eta: "2026-10-20" });
    COMMANDS.addInvoice(st, imp, id, { name: "Foshan Gaoming Tiles", email: "export@gaoming.example", country: "CN" });
    const inv = (n: number) => file(id).checklist.find((i) => i.type === "INV" && (i.part ?? 1) === n && !i.question)!;
    const lamp = (value: number) => ({ desc: { en: "LED panel lights", ar: "LED panel lights" }, hs: "9405420039", qty: 100, unit: "pce", unitPrice: value / 100, value, netKg: 500, grossKg: 550, packages: 50, origin: "CN" });
    FORM.submitDocument(st, actor(inv(1).owner), id, inv(1).key, pdf("inv1"), "link", undefined, { number: "CZFX-CI-26-3116", date: "2026-09-30", currency: "USD", incoterm: "FOB Ningbo", marks: "HTI-CZ-1/50", packages: 50, grossKg: 550, netKg: 500, lines: [lamp(20000)] } as never);
    FORM.submitDocument(st, actor(inv(2).owner), id, inv(2).key, pdf("inv2"), "link", undefined, { number: "FSGM-26-3116", date: "2026-09-30", currency: "USD", incoterm: "FOB Ningbo", marks: "HTI-FS-1/50", packages: 50, grossKg: 550, netKg: 500, lines: [lamp(23400)] } as never);
    const L = (x: { en: string }) => x.en;
    const rows = sheetRows(st, file(id), st.orgs.tpartner, { L, tx, lang: "en" } as never);
    const row = (k: string) => rows.find((r) => r.k === k)!;
    expect(row("Exporter").v).toMatch(/^Ningbo .+ · China; Foshan Gaoming Tiles · China$/);
    expect(sheetSource(file(id), row("Invoice value"), L)).toBe("Invoices");
    expect(row("Marks and numbers").v).toBe("HTI-CZ-1/50, HTI-FS-1/50");
  });
});

describe("the key facts say where the originals are, as every screen does (D510, M9 F36)", () => {
  it("with the importer once received, handed to the agent once the delivery order is in", () => {
    const id = open({ billKind: "paper", etd: "2026-09-28", eta: "2026-10-20" });
    send(id, "BL", { number: "HLCUMUN2611316", date: "2026-09-28", vessel: "Hapag Al Zubarah", voyage: "2646W", consignee: "gorizont", originals: 3 });
    file(id).eta = "2026-09-30T09:00:00.000Z";
    file(id).originals = { how: "courier", issued: 3, receivedAt: AT };
    expect(overviewWords(st, file(id), "gorizont").originals?.en).toBe("With you · 3 issued");
    expect(overviewWords(st, file(id), "tpartner").originals?.en).toMatch(/^With .+ · 3 issued$/);
    send(id, "DO", { number: "DO-1", date: "2026-09-30" });
    expect(overviewWords(st, file(id), "gorizont").originals?.en).toMatch(/^One handed to .+ · 3 issued$/);
  });
});

describe("the officer's review mark is taken back only before the declaration is filed (D511, M5/M10 F59)", () => {
  it("offered the same day, not once filed or released", () => {
    const id = open();
    const officer = { org: "fts", person: "p-spb" };
    file(id).customs.reviewed = { by: officer.person, at: AT } as never;
    expect(canUndoReview(file(id), officer)).toBe(true);
    file(id).declaration.tempNo = "SHW/2026/IM/0127201";
    expect(canUndoReview(file(id), officer)).toBe(false);
  });
});

describe("a measure that sets one rate for an origin says so, and asks no certificate to name the producer (D512, M10 F102)", () => {
  it("Azerbaijani aluminium strip: one rate, no certificate of origin; Chinese welded pipes: the named producers' rates, the certificate asked", () => {
    expect(antiDumpingSaid(antiDumping("7606122008", "AZ", ["Азералюминиум"], "2026-10-01")!).en).toMatch(/16\.18% of the customs value on top of the import duty, the one rate for every producer from this origin, but for the kinds of alloys 5182 and 3104 its annex 2 leaves out \(EEC Board Decision 115\/2020\)$/);
    const strip = open({ country: "AZ", codes: ["7606122008"] });
    // (the certificate is "good to add" where naming the producer can lower the rate)
    expect(goodToAdd(st, file(strip)).some((x) => x.type === "COO")).toBe(false);
    const pipes = open({ codes: ["7306402009"] });
    expect(goodToAdd(st, file(pipes)).some((x) => x.type === "COO")).toBe(true);
    expect(antiDumpingSaid(antiDumping("7306402009", "CN", [], "2026-10-01")!).en).toMatch(/the rate for producers the decision doesn't name/);
  });
});


describe("a sea waybill's consignee is never offered as the shipper's order (D513, M8 F89)", () => {
  it("a bill of lading can be to order, a sea waybill names its consignee", () => {
    expect(toOrderOffered("BL", { billKind: "paper" })).toBe(true);
    expect(toOrderOffered("BL", { billKind: "swb" })).toBe(false);
    expect(toOrderOffered("AWB", { billKind: undefined })).toBe(false);
  });
});

describe("an insurance certificate's voyage by land ends at a Russian border post (D514, M11 F108)", () => {
  it("Pogranichny road crossing is a place the voyage can end at, though no UN/LOCODE lists it", () => {
    const e = { number: "ALZ-26-3116", pol: "Hamburg", polCode: "DEHAM", pod: "Pogranichny road crossing", currency: "EUR", total: 204600 };
    expect(entryProblem("INSCERT", e, tx)).toBeNull();
    // a place typed but not picked still waits for a pick
    expect(entryProblem("INSCERT", { ...e, pod: "Nuwaiseb" }, tx)).toBe("Pick the places of the voyage from the list.");
  });
});

describe("Sila's reviewer opens the account of a bank named by e-mail, its contact named on the link (D516, M6 F68)", () => {
  it("the bank's link desk is given its seat, though it named itself when it signed", () => {
    const id = open({ payment: "lc" });
    COMMANDS.shareWithBank(st, imp, id, { name: "Sila Test Bank", email: "tf@silatestbank.example", country: "RU" }, [], [item(id, "LC")!.key]);
    const bank = file(id).bank!;
    const desk = Object.values(st.people).find((p) => p.org === bank)!;
    // (signing an act on its link it gave its name: no longer an unnamed mailbox)
    desk.name = { en: "Rania Haddad", ar: "Rania Haddad" }; delete desk.unnamed;
    st.orgs[bank].member = true;
    expect(() => COMMANDS.addPersonAt(st, { org: "sila", person: "p-grigorieva" }, bank, { name: "Rania Haddad", email: "tf@silatestbank.example" } as never)).not.toThrow();
    expect(Object.values(st.people).filter((p) => p.org === bank && !p.left && p.email === "tf@silatestbank.example")).toHaveLength(1);
    expect(st.people[desk.id].invited).toBeTruthy();
  });
});

describe("the bank that declined a file's collection isn't offered for it again (D517, M9 F98)", () => {
  it("named and declined: gone from the list for this file, still there for others", () => {
    const id = open({ payment: "cad", billKind: "paper", etd: "2026-09-28", eta: "2026-10-20" });
    COMMANDS.nameBank(st, imp, id, { name: "Sila Test Bank", email: "tf@silatestbank.example", country: "RU" });
    const bank = file(id).bank!;
    expect(banksToName(st, "gorizont", file(id))).toContain(bank);
    file(id).collecting = { org: bank, answer: "declined", at: AT, by: "p-x", ref: "", reason: "interest term" };
    expect(banksToName(st, "gorizont", file(id))).not.toContain(bank);
    expect(banksToName(st, "gorizont")).toContain(bank);
  });
});

describe("a declined collection: the supplier hears the bank's reason, and its instruction waits for the next bank (D518, M9 F96)", () => {
  it("the reason in the supplier's notice; the instruction not said to have gone", () => {
    const id = open({ payment: "cad", collection: "dp", billKind: "paper", etd: "2026-09-28", eta: "2026-10-20" });
    COMMANDS.nameBank(st, imp, id, "severny");
    file(id).collectionTerms = { account: "TR330006100519786457841326", charges: "drawer", protest: false, onUnpaid: "hold", at: AT } as never;
    COMMANDS.answerCollection(st, actor("severny"), id, false, "QB-9", "We don't take collections on this route");
    expect(JSON.stringify([st.notices, st.mails])).toContain("Its reason: We don't take collections on this route. Your documents go to the bank");
    const sub = collectionInstructionCard(st, file(id), actor("ningbo"))!.sub!.en;
    expect(sub).not.toMatch(/went with your documents/);
    expect(sub).toMatch(/goes with your documents to the bank .* names next/);
  });
});

describe("the collecting bank sees the seller's collection instruction before it agrees to handle the collection (D520, M9 F94)", () => {
  it("its terms and other instructions under the bank's steps, on its page as the walks read it", () => {
    const id = open({ payment: "cad", collection: "dp", billKind: "paper", etd: "2026-09-28", eta: "2026-10-20" });
    COMMANDS.nameBank(st, imp, id, "severny");
    file(id).collectionTerms = { account: "TR330006100519786457841326", charges: "drawee", protest: false, onUnpaid: "return", other: "Interest at 12% a year from presentation.", at: AT } as never;
    const m = collectionCard(st, file(id), "severny", actor("severny"))!;
    expect(m.answerCollection).toBeTruthy();
    expect(m.terms.map((r) => r.heading.en)).toEqual(["Collection instruction", "Other instructions"]);
    expect(m.terms[0].line!.en).toMatch(/^Proceeds to TR330006100519786457841326\. Charges for the importer\. If unpaid, return the documents\./);
    expect(m.terms[1].line!.en).toBe("Interest at 12% a year from presentation.");
    const page = partyFilePage(st, file(id), "severny", actor("severny"));
    expect(page.find((x) => x.id === "the collection's steps")?.rows?.[0].heading.en).toBe("Collection instruction");
  });
});

describe("a bank that declined a collection keeps its own record of the answer (D522, M9 F97)", () => {
  it("its activity holds its reference and its reason", () => {
    const id = open({ payment: "cad", collection: "dp", billKind: "paper", etd: "2026-09-28", eta: "2026-10-20" });
    COMMANDS.nameBank(st, imp, id, "severny");
    COMMANDS.answerCollection(st, actor("severny"), id, false, "QB-9", "We don't take collections on this route.");
    expect(st.audit.some((x) => x.org === "severny" && x.what.en === `Declined the collection on ${id} (QB-9): We don't take collections on this route`)).toBe(true);
  });
});

describe("naming a licensed bank asks for an address at its domain before it is sent (D523, M6 F3)", () => {
  it("the form's rule and the command's are one: a gmail address waits, the bank's own goes", () => {
    expect(bankEmailDomain(st.orgs, "Gazprombank", "trade.finance@gmail.com")).toBe("gazprombank.ru");
    expect(bankEmailDomain(st.orgs, "Gazprombank", "tf@gazprombank.ru")).toBeUndefined();
    expect(bankEmailDomain(st.orgs, "Sila Test Bank", "tf@gmail.com")).toBeUndefined();
    const id = open({ payment: "cad", collection: "dp", billKind: "paper", etd: "2026-09-28", eta: "2026-10-20" });
    expect(() => COMMANDS.nameBank(st, imp, id, { name: "Gazprombank", email: "trade.finance@gmail.com", country: "RU" })).toThrow(/gazprombank\.ru/);
  });
});

describe("a link opened before another document was asked on it isn't said to be opened for it (D524, M5 F35, M8 F56)", () => {
  it("opened, then asked more: not opened since; opened again: opened", () => {
    // (a seeded file under way whose supplier's link is open: the first where what it is asked now isn't held back)
    setEnv({ now: () => Date.parse(AT) + 3_600_000 });
    const r = st.requests.filter((x) => x.state === "open" && !x.until && st.shipments.some((s) => s.id === x.shipment && s.exporter === x.to && !s.cancelled)).find((x) => {
      if (!x.opened) x.opened = AT;
      const n = x.keys.length;
      try { COMMANDS.askDocument(st, actor(file(x.shipment).importer), x.shipment, "EXPDEC" as never, x.to); } catch { return false; }
      return x.keys.length > n;
    })!;
    const sup = r.to;
    expect(r.lastAsked, JSON.stringify(r)).toBe(new Date(Date.parse(AT) + 3_600_000).toISOString());
    expect(openedSinceAsked(r)).toBe(false);
    setEnv({ now: () => Date.parse(AT) + 7_200_000 });
    COMMANDS.openedLink(st, actor(sup), r.token);
    expect(openedSinceAsked(r)).toBe(true);
  });
});

describe("a set Sila sent for the seller says who signed each document (D525, M5 F33)", () => {
  it("the carrier's bill among them: each by the company that issued it, not the seller", () => {
    const id = open({ payment: "cad", collection: "dp", billKind: "paper", etd: "2026-09-28", eta: "2026-10-20" });
    COMMANDS.nameBank(st, imp, id, "severny");
    const mine = Object.values(st.docs).find((d) => d.submittedBy === "ningbo") ?? Object.values(st.docs)[0];
    const theirs = Object.values(st.docs).find((d) => d.submittedBy && d.submittedBy !== "ningbo")!;
    st.bankSets = [...(st.bankSets ?? []), { id: "BS-T1", shipment: id, org: "ningbo", to: "severny", docs: [mine.id, theirs.id], at: AT, presentedAt: AT, auto: true } as never];
    expect(collectionStepsWords(st, file(id), "severny")!.sentBy!.en).toMatch(/each signed by the company that issued it\.$/);
    st.bankSets = st.bankSets.map((x) => x.id === "BS-T1" ? { ...x, docs: Object.values(st.docs).filter((d) => d.submittedBy === "ningbo").slice(0, 2).map((d) => d.id) } : x);
    expect(collectionStepsWords(st, file(id), "severny")!.sentBy!.en).toMatch(/each signed by the seller\.$/);
  });
});

describe("under a credit the bill is due by the latest shipment date, not the last day to present (D526, M1 F12, M6 F65)", () => {
  it("the transport document's row takes the credit's latest shipment date", () => {
    const s = file("SF-26-0415"), row = (t: string) => s.checklist.find((i) => i.type === t)!;
    const bl = row("BL");
    bl.state = "to_submit"; delete bl.doc; bl.owner = s.exporter; delete s.eta; delete s.etd;
    st.docs[row("LC").doc!].latestShipment = "2026-10-05T06:00:00.000Z";
    applyCredit(st, s);
    // (without the latest shipment date it stood at the last day to present, 26 October)
    expect(homeDay(bl.dueAt!)).toBe("2026-10-05");
  });
});

describe("a notice that asks for documents names each, as its e-mail says they are above (D527, M4 F41/F42)", () => {
  it("the importer's forwarder is asked for its transport document by name; the freight invoice follows the loading", () => {
    const id = open({ incoterm: "FOB Ningbo", forwarder: "severput", payment: "open" });
    COMMANDS.answerOrder(st, actor("ningbo"), id, true);
    const proforma = item(id, "PROFORMA");
    if (proforma && !proforma.doc) send(id, "PROFORMA", { number: "PF-26-1", total: 1000, currency: "USD" });
    const asked = st.mails.filter((m) => m.to === "severput" && m.shipment === id && /needs \d+ documents?/.test(m.subject.en));
    expect(asked.length).toBeGreaterThan(0);
    for (const m of asked) {
      const n = Number(m.subject.en.match(/needs (\d+) document/)![1]);
      expect(m.lines?.map((x) => x.en)).toHaveLength(n);
      expect(m.lines?.map((x) => x.en).join()).not.toMatch(/Freight invoice/);
    }
  });
  it("the supplier, once its proforma is in, is told each document still to send by name (manual run 2, 15 November)", () => {
    const id = open({ incoterm: "FOB Ningbo", forwarder: "severput", payment: "open" });
    COMMANDS.answerOrder(st, actor("ningbo"), id, true);
    if (item(id, "PROFORMA") && !item(id, "PROFORMA")!.doc) send(id, "PROFORMA", { number: "PF-26-3", total: 1000, currency: "USD" });
    const m = st.mails.find((x) => x.to === "ningbo" && x.shipment === id && /has your proforma/.test(x.subject.en))!;
    const n = Number(m.body!.en.match(/^(\d+) documents? to send/)![1]);
    expect(m.lines?.map((x) => x.en)).toHaveLength(n);
    expect(m.lines?.map((x) => x.en)).toContain("Commercial invoice");
  });
});

describe("who issues a row is said one way by every reader (engine.ts issuerOf; manual run 1, M3)", () => {
  it("before an agent is named, the broker's preview names the shipping agent for the delivery order, as the steps do", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
      codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "paper" }) as string;
    const s = file(id), dO = s.checklist.find((i) => i.type === "DO")!;
    expect(s.agent).toBeUndefined();
    expect(issuerOf(s, dO)).toBe(UNNAMED_AGENT);
    const brief = askedBrief(st, s);
    const entry = brief.docs!.find((d) => d.items.some((x) => x.en === "Delivery order"))!;
    expect(entry.owner).toBe(UNNAMED_AGENT);
    expect(entry.who?.en).toBe("Shipping agent");
    expect(briefCard(st, brief, Date.parse(AT)).docs.find((d) => d.data.owner === UNNAMED_AGENT)?.who.en).toBe("Shipping agent");
    // and the importer's steps give the arrival to the same party
    expect(stepsOf(s, Date.parse(AT), true, [], st.docs).find((x) => x.key === "arrival")?.who).toEqual([UNNAMED_AGENT]);
  });
});

describe("what the importer's forwarder is asked for is said as it is asked (engine.ts forwarderAsks; manual run 2)", () => {
  // the wizard's "what happens" sentence and the file's own request to the forwarder, both from the one rule: a
  // forwarder in Russia is the file's agent and issues the delivery order; one abroad leaves it to the agent its bill names
  const ask = (id: string, org: string) => st.requests.find((r) => r.shipment === id && r.to === org)?.keys.map((k) => file(id).checklist.find((i) => i.key === k)!.label.en) ?? [];
  const sup = () => supplierChoices(st, "gorizont").find((o) => o.id === "ningbo")!.id;
  it.each([["in Russia", "RU"], ["abroad", "AE"]])("a forwarder %s: the wizard names what the file asks of it once the proforma is in", (_, country) => {
    const fwd = country === "RU" ? "severput" : COMMANDS.inviteOrg(st, imp, "Gulfstream Freight FZE", "AE", "ops@nevastream.ae", "forwarder") as string;
    const f = { ...emptyForm(), exporter: sup(), codes: ["9405420039"], mode: "sea" as const, incoterm: "FOB", payment: "open" as const, bill: "paper" as const, post: "spb", forwarder: fwd };
    const m = wizardModel(st, "gorizont", f, "");
    const id = open({ incoterm: "FOB Ningbo", forwarder: fwd, payment: "open", billKind: "paper" });
    COMMANDS.answerOrder(st, actor("ningbo"), id, true);
    if (item(id, "PROFORMA") && !item(id, "PROFORMA")!.doc) send(id, "PROFORMA", { number: "PF-26-3", total: 1000, currency: "USD" });
    const asked = ask(id, fwd);
    expect(asked).toEqual(forwarderAsks(file(id)).map((i) => i.label.en));
    expect(asked).toEqual(country === "RU" ? ["Bill of lading", "Delivery order"] : ["Bill of lading"]);
    const said = openingWords.forwarderAsked("X", m.fwdAsk!, "open").en;
    expect(said).toBe(`The forwarder, X, is asked for ${asked.map((a) => `the ${a.toLowerCase()}`).join(" and ")} once the supplier's proforma invoice is in, and for its freight invoice once the goods are loaded.`);
  });
});

describe("a party's role on the file is named one way on every page (parties-card.ts roleOn; manual run 2)", () => {
  it("a forwarder in Russia that is also the agent at arrival: one role, the same in the inbox", () => {
    const id = open({ incoterm: "FOB Ningbo", forwarder: "severput", payment: "open", billKind: "paper" });
    const s = file(id);
    expect(s.agent).toBe("severput");
    expect(roleOn(st, s, "severput").en).toBe("Forwarder and agent at the port");
    for (const o of [s.importer, s.exporter, s.broker!, "severput"]) expect(roleIn(st, "gorizont", s, o)).toEqual(roleOn(st, s, o));
  });
  it("the line the supplier names is the shipping line, also while it is asked for the delivery order (manual run 3, D625)", () => {
    const id = open({ incoterm: "CIF Big Port of Saint Petersburg", payment: "open", billKind: "paper" });
    const line = Object.values(st.orgs).find((o) => o.kind === "carrier")!.id;
    const s = { ...file(id), line, agent: line };
    expect(roleOn(st, s, line).en).toBe("Shipping line");
    expect(roleOn(st, { ...s, line: undefined }, line).en).not.toBe("Shipping line");
  });
});

describe("a forwarder that declined: the importer names another in a form of that one field (D528, M4 F42)", () => {
  it("the lead opens the details form on the forwarder alone", () => {
    const id = open({ incoterm: "FOB Ningbo", forwarder: "severput", payment: "open" });
    COMMANDS.answerOrder(st, actor("ningbo"), id, true);
    if (item(id, "PROFORMA") && !item(id, "PROFORMA")!.doc) send(id, "PROFORMA", { number: "PF-26-2", total: 1000, currency: "USD" });
    COMMANDS.declineRequest(st, actor("severput"), id, "We have no space on that sailing");
    const v = viewFor(st, "gorizont"), me = { ws: "trade", org: v.orgs.gorizont, person: v.people["p-sokolova"], actor: imp, admin: true, licensed: true, st: v };
    const p = planFor(v.shipments.find((x) => x.id === id)!, me as never, Date.parse(AT), { L: (x: { en: string }) => x.en, lang: "en", tx } as never);
    expect(p.primary).toMatchObject({ kind: "details", label: "Name another forwarder", only: "forwarder" });
  });
});

describe("the broker appointment a standing one covers isn't shown as the importer's to send (D529, M5/M6 F48)", () => {
  it("before the broker accepts, its row says the standing appointment covers it", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "swb" }) as string;
    if (!st.mandates.some((m) => m.importer === "gorizont" && m.broker === "tpartner" && m.state === "active"))
      st.mandates.push({ id: "MD-T1", importer: "gorizont", broker: "tpartner", state: "active", from: AT } as never);
    const row = item(id, "MANDATE")!;
    expect(row.doc).toBeUndefined();
    const line = guideItemLine(st, file(id), row, "gorizont", { who: ["tpartner"], when: undefined } as never, Date.parse(AT));
    expect(line?.en).toMatch(/^Covered by your appointment of [^:]+$/);
  });
});

describe("the party naming the broker sees the importer's appointed brokerages first, marked (D530, M5 F47)", () => {
  it("an appointed brokerage leads the list and is marked", () => {
    const other = Object.values(st.orgs).filter((o) => o.kind === "broker" && o.member && !o.removed && !o.suspended).map((o) => o.id).filter((x) => x !== "tpartner");
    const last = other[other.length - 1] ?? "tpartner";
    st.mandates = st.mandates.filter((m) => m.importer !== "gorizont");
    st.mandates.push({ id: "MD-T2", importer: "gorizont", broker: last, state: "active", from: AT } as never);
    const list = brokersToName(st, { importer: "gorizont" });
    expect(list[0]).toMatchObject({ org: { id: last }, appointed: true });
    expect(list.filter((x) => x.appointed)).toHaveLength(1);
  });
});

describe("the party the importer left the clearance to reads which broker it named (D531, M5 F51)", () => {
  it("its page's head says it named the brokerage, and when", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: ["9405420039"], share: true, payment: "open", billKind: "swb", clearance: { as: "forwarder", org: "severput" } } as never) as string;
    COMMANDS.nameBroker(st, actor("severput"), id, "tpartner");
    const head = linkHeadWords(st, file(id), st.orgs.severput, { now: Date.parse(AT) });
    expect(head.named?.en).toMatch(/^You named .+ to clear it · /);
  });
});

describe("a forwarder's link keeps its title as its documents come in; a shipping agent's is titled by the delivery order (manual run 5, M70)", () => {
  it("titles by what is asked of the party, sent or not", () => {
    const id = open({ incoterm: "FCA Paris", payment: "open", billKind: "swb" });
    const s = file(id);
    s.agent = "severput";
    s.checklist = s.checklist.filter((i) => i.owner !== "severput");
    const ask = (type: string, doc?: string) => s.checklist.push({ key: type, type, owner: "severput", state: doc ? "submitted" : "to_submit", label: { en: type, ar: type }, ...(doc ? { doc } : {}) } as never);
    // (the forwarder: its waybill and freight invoice in, the delivery order left)
    ask("AWB", "d1"); ask("FREIGHT", "d2"); ask("DO");
    expect(linkHeadWords(st, s, st.orgs.severput, { now: Date.parse(AT) }).title.en).toMatch(/^Documents for /);
    // (a shipping agent asked only for the delivery order)
    s.checklist = s.checklist.filter((i) => i.owner !== "severput"); ask("DO");
    expect(linkHeadWords(st, s, st.orgs.severput, { now: Date.parse(AT) }).title.en).toBe("The delivery order");
  });
});

describe("a line the shipper named deals with the shipper: its lead offers to message it, not the importer (D532, M6 F64)", () => {
  it("the line's lead names the shipper as whom to message", () => {
    // (an eBL, which the line issues in Sila once it registers: its lead offers whom to message)
    const id = open({ incoterm: "CIF Saint Petersburg", billKind: "ebl", payment: "open" });
    COMMANDS.answerOrder(st, actor("ningbo"), id, true);
    if (item(id, "PROFORMA") && !item(id, "PROFORMA")!.doc) send(id, "PROFORMA", { number: "PF-26-3", total: 1000, currency: "USD" });
    delete st.orgs.pearl.kyb; st.orgs.pearl.member = false; st.orgs.pearl.verified = "unverified" as never;
    COMMANDS.askLine(st, actor("ningbo"), id, "pearl");
    const v = viewFor(st, "pearl"), p0 = Object.values(v.people).find((p) => p.org === "pearl")!;
    const me = { ws: "trade", org: v.orgs.pearl, person: p0, actor: { org: "pearl", person: p0.id }, admin: true, licensed: true, st: v };
    const p = planFor(v.shipments.find((x) => x.id === id)!, me as never, Date.parse(AT), { L: (x: { en: string }) => x.en, lang: "en", tx } as never);
    const acts = [p.primary, p.secondary].filter(Boolean) as { kind: string; org?: string }[];
    const msg = acts.find((x) => x.kind === "message");
    if (msg) expect(msg.org).toBe("ningbo");
    expect(acts.some((x) => x.kind === "message" && x.org === "gorizont")).toBe(false);
  });
});

describe("registered from its link, the password e-mail is the party's step, never \"Register\" again (D533, M6 F66/F70)", () => {
  it("the line's lead reads the password e-mail once the claim is sent", () => {
    const id = open({ incoterm: "CIF Saint Petersburg", billKind: "ebl", payment: "open" });
    COMMANDS.answerOrder(st, actor("ningbo"), id, true);
    if (item(id, "PROFORMA") && !item(id, "PROFORMA")!.doc) send(id, "PROFORMA", { number: "PF-26-4", total: 1000, currency: "USD" });
    delete st.orgs.pearl.kyb; st.orgs.pearl.member = false; st.orgs.pearl.verified = "unverified" as never;
    COMMANDS.askLine(st, actor("ningbo"), id, "pearl");
    const v = viewFor(st, "pearl"), p0 = Object.values(v.people).find((p) => p.org === "pearl")!;
    const me = { ws: "trade", org: v.orgs.pearl, person: p0, actor: { org: "pearl", person: p0.id }, admin: true, licensed: true, st: v, claimSent: true };
    const p = planFor(v.shipments.find((x) => x.id === id)!, me as never, Date.parse(AT), { L: (x: { en: string }) => x.en, lang: "en", tx } as never);
    expect(p.title).toBe("Set your password from Sila's e-mail");
    expect(JSON.stringify(p)).not.toMatch(/#register/);
  });
});

describe("a corrected document sent on to a party that had the first version says it replaces it, and what changed (D534, M8 F110)", () => {
  it("the broker hears the corrected invoice, with what changed", () => {
    const id = open({ autoRelease: true });
    COMMANDS.answerOrder(st, actor("ningbo"), id, true);
    if (item(id, "PROFORMA") && !item(id, "PROFORMA")!.doc) send(id, "PROFORMA", { number: "PF-26-5", total: 1000, currency: "USD" });
    const inv = (total: number) => ({ number: "INV-26-9", date: AT.slice(0, 10), currency: "USD", total, incoterm: "CIF Saint Petersburg", lines: [line({ hs: "9405420039", qty: 10, unit: "pcs", unitPrice: total / 10, value: total, origin: "CN" })] });
    send(id, "INV", inv(1000));
    st.mails = [];
    // (the supplier sends it again, corrected: a new version)
    FORM.submitDocument(st, actor("ningbo"), id, item(id, "INV")!.key, pdf("inv-2"), "link", undefined, inv(900) as never);
    const toBroker = st.mails.filter((m) => m.to === "tpartner" && m.shipment === id);
    expect(toBroker.some((m) => /sent you the corrected commercial invoice/.test(m.subject.en) && /replaces the one you have/.test(m.body?.en ?? ""))).toBe(true);
  });
});

describe("a cancelled file's link says who cancelled it, when and why (D535, M8 F111)", () => {
  it("the sentence the server answers the link with", () => {
    const id = open();
    COMMANDS.cancelShipment(st, imp, id, "The buyer's order was withdrawn.");
    const sub = cancelledLinkSub(st.orgs.gorizont.short, file(id))!;
    expect(sub.en).toMatch(/^Gorizont .* cancelled this shipment on .+: The buyer's order was withdrawn\. Nothing more is needed from you for it\.$/);
    // (and the importer's own file lists no steps to come under it)
    expect(ownFilePage(st, file(id), "gorizont", imp).overview.find((x) => x.id === "how this import goes")?.shown).toBe(false);
  });
});

describe("the invoice form's certificate of origin and packing list block promises only what the invoice can stand in for (D537, M10 F11)", () => {
  it("a packing list the credit calls for shows as needed, and the block's title and line follow its rows", () => {
    const s = file("SF-26-0415"), row = (t: string) => s.checklist.find((i) => i.type === t)!;
    const lc = st.docs[row("LC").doc!];
    const pl = row("PL"); delete pl.doc; pl.state = "to_submit";
    const value = { lines: [{ hs: "8418102001", qty: 10, unit: "pcs", unitPrice: 100, value: 1000 }] } as never;
    // no credit terms on it yet: the invoice can stand in for either
    expect(standsInBlock(st, s, value)).toMatchObject({ title: { en: "Certificate of origin and packing list" }, line: { en: "The invoice can stand in for either (EAEU Customs Code, Art. 108)." } });
    // the credit calls for a packing list: the invoice stands in only for the certificate of origin
    lc.calls = ["INV", "PL", "BL"]; applyCredit(st, s);
    const both = standsInBlock(st, s, value)!;
    expect(both.line!.en).toBe("The invoice can stand in for the certificate of origin (EAEU Customs Code, Art. 108).");
    expect(both.rows.map((r) => `${r.name.en} · ${r.says.en}`)).toEqual(["Certificate of origin · Needed, unless every line above gives its origin.", "Packing list · Needed: the letter of credit calls for it."]);
    // it calls for both: the certificate is the credit's, and the packing list's row stands alone, promising nothing
    lc.calls = ["INV", "PL", "COO", "BL"]; applyCredit(st, s);
    const one = standsInBlock(st, s, value)!;
    expect(one.title.en).toBe("Packing list");
    expect(one.line).toBeUndefined();
    expect(one.rows.map((r) => r.says.en)).toEqual(["Needed: the letter of credit calls for it."]);
  });
});

describe("a supplier's order shows its own goods, and the whole shipment's approximate value only when it is the only supplier (D538, M8 F75)", () => {
  it("supplier A's order on a two-supplier file names its goods alone, with no value", () => {
    const two = open({ codes: ["9405420039"], value: 52000, others: [{ exporter: "jebel", codes: ["9503001001"], origin: "CN" }] });
    const card = orderAnswerCard(st, file(two));
    expect(card.goods.lines.map((l) => l.code)).toEqual(["9405 42 003 9"]);
    expect(card.rows.some((r) => r.label.en === "Approximate value")).toBe(false);
    const one = open({ codes: ["9405420039"], value: 52000 });
    expect(orderAnswerCard(st, file(one)).rows.find((r) => r.label.en === "Approximate value")?.value?.en).toBe("USD 52,000");
  });
});

describe("a second supplier's documents are its own commercial invoice and packing list, never \"Commercial invoice 2\" (D539, M8 F76)", () => {
  it("on the file and in the new-file form's list, by their plain names; the form lists each supplier's packing list alike", () => {
    const id = open({ codes: ["9405420039"], others: [{ exporter: "jebel", codes: ["9503001001"], origin: "CN" }] });
    const theirs = file(id).checklist.filter((i) => i.owner === "jebel");
    expect(theirs.map((i) => i.label.en)).toEqual(["Commercial invoice"]);
    // its invoice gives no packages: its packing list is asked, by its name
    send(id, "INV", { number: "NB-1", date: "2026-09-30", currency: "USD", incoterm: "FOB Ningbo", lines: [line({ hs: "9405420039", qty: 10, unit: "pcs", unitPrice: 10, value: 100, origin: "CN" })] });
    const inv2 = file(id).checklist.find((i) => i.type === "INV" && i.owner === "jebel")!;
    FORM.submitDocument(st, actor("jebel"), id, inv2.key, pdf("INV-jebel"), "link", undefined, { number: "JB-1", date: "2026-09-30", currency: "USD", incoterm: "FOB Ningbo", lines: [line({ hs: "9503001001", qty: 10, unit: "pcs", unitPrice: 10, value: 100, origin: "CN" })] } as never);
    expect(file(id).checklist.filter((i) => i.owner === "jebel" && i.type === "PL").map((i) => i.label.en)).toEqual(["Packing list"]);
    // the new-file form, two suppliers: each one's invoice and packing list, by their names
    const f = { ...emptyForm(), exporter: "ningbo", codes: ["9405420039"], mode: "sea" as const, incoterm: "FOB", payment: "open" as const, bill: "swb", post: "spb",
      others: [{ exporter: "jebel", newName: "", newEmail: "", newCountry: "", codes: ["9503001001"], origin: "CN" }] };
    const m = wizardModel(st, "gorizont", f as never, "");
    const of = (owner: string) => m.checklist.filter((i) => i.owner === owner && ["INV", "PL"].includes(i.type)).map((i) => i.label.en);
    expect(of("__other_0")).toEqual(of("ningbo"));
    expect(of("__other_0")).toEqual(["Commercial invoice", "Packing list"]);
  });
});

describe("a second supplier's invoice form calls the bank its own, as the first's does (D540, M8 F77)", () => {
  it("\"Your bank\" to either supplier, \"Seller's bank\" to anyone else", () => {
    const id = open({ codes: ["9405420039"], others: [{ exporter: "jebel", codes: ["9503001001"], origin: "CN" }] });
    expect(payBankLabels(file(id), "ningbo").bank.en).toBe("Your bank");
    expect(payBankLabels(file(id), "jebel")).toMatchObject({ bank: { en: "Your bank" }, account: { en: "Your account number or IBAN" } });
    expect(payBankLabels(file(id), "gorizont").bank.en).toBe("Seller's bank");
  });
});

describe("each supplier adds its own certificate of origin, and each line's anti-dumping rate turns on its own supplier's certificate (D541, M8 F78, F79, F83)", () => {
  it("the second supplier adds a certificate naming its producer; its pipes take the named producer's rate, the first supplier's goods their own", () => {
    const id = open({ codes: ["9405420039"], others: [{ exporter: "jebel", codes: ["7306402009"], origin: "CN" }] });
    // the second supplier adds documents as a supplier, the certificate of origin among them
    expect(fileRoleOf(file(id), "jebel")).toBe("exporter");
    expect(extrasFor(file(id), "exporter", Date.parse(AT)).some((e) => e.type === "COO")).toBe(true);
    const inv2 = file(id).checklist.find((i) => i.type === "INV" && i.owner === "jebel")!;
    FORM.submitDocument(st, actor("jebel"), id, inv2.key, pdf("INV-jebel"), "link", undefined, { number: "JB-1", date: "2026-09-30", currency: "USD", incoterm: "FOB Ningbo",
      lines: [line({ hs: "7306402009", desc: { en: "Welded stainless steel tubes", ar: "أنابيب" }, qty: 1000, unit: "kg", unitPrice: 8, value: 8000, origin: "CN" })] } as never);
    const at = () => goodsLines(st, file(id)).findIndex((l) => l.hs.startsWith("7306")), tiles = () => goodsLines(st, file(id))[at()];
    // before its certificate: its own name, never the first supplier's
    expect(makers(st, file(id))(tiles(), at()).names).toEqual(["Jebel Ali Distribution FZE"]);
    FORM.addDocument(st, actor("jebel"), id, "COO", pdf("COO-jebel"), { number: "CCPIT-26-1", date: "2026-09-30", form: "general", issuedIn: "CN", producerName: "Foshan Vinmay Stainless Steel Co., Ltd." } as never);
    const who = makers(st, file(id))(tiles(), at());
    expect(who.names[0]).toBe("Foshan Vinmay Stainless Steel Co., Ltd.");
    expect(antiDumping(tiles().hs, "CN", who.names, who.day)!.rate).toBe(14.62);
    // the first supplier's lines keep the first supplier, its certificate being none of theirs
    const k = goodsLines(st, file(id)).findIndex((l) => l.hs.startsWith("9405"));
    expect(makers(st, file(id))(goodsLines(st, file(id))[k], k).names).toEqual([st.orgs.ningbo.name.en]);
    // and, both invoices in, the duty estimate charges the pipes the named producer's rate
    send(id, "INV", { number: "NB-1", date: "2026-09-30", currency: "USD", incoterm: "FOB Ningbo", lines: [line({ hs: "9405420039", qty: 10, unit: "pcs", unitPrice: 10, value: 100, origin: "CN" })] });
    expect(sheetDuty(st, file(id)).each[at()].antiDumping?.rate).toBe(14.62);
  });
});

describe("a document good to add is asked of each supplier whose goods call for it, until each has sent one (D542, M8 F85)", () => {
  it("the certificate of origin names both suppliers; one drops off once it sends its certificate", () => {
    const id = open({ codes: ["7607119000"], others: [{ exporter: "jebel", codes: ["7306402009"], origin: "CN" }] });
    const asks = () => { const c = checklistCard(st, file(id), "gorizont", Date.parse(AT)); return Object.fromEntries(c.data.extra.map((r, k) => [r.type, c.asks[k]?.en])); };
    const both = `Ask ${st.orgs.ningbo.short.en} and ${st.orgs.jebel.short.en} for it, each for its own goods`;
    expect(asks()).toMatchObject({ COO: both });
    FORM.addDocument(st, actor("jebel"), id, "COO", pdf("COO-jebel"), { number: "CCPIT-26-1", date: "2026-09-30", form: "general", issuedIn: "CN", producerName: "Foshan Vinmay Stainless Steel Co., Ltd." } as never);
    expect(asks().COO).toBe(`Ask ${st.orgs.ningbo.short.en} for it`);
    FORM.addDocument(st, actor("ningbo"), id, "COO", pdf("COO-ningbo"), { number: "CCPIT-26-2", date: "2026-09-30", form: "general", issuedIn: "CN" } as never);
    expect(goodToAdd(st, file(id)).some((r) => r.type === "COO")).toBe(false);
  });
});

describe("the invoice form asks every line's code alike once it lists more lines than the file has codes (D543, M8 F80)", () => {
  it("two lines under the file's one code: both ask it; one line under its own code: none", () => {
    const sinks = "6910100000";
    expect([0, 1].map((i) => asksLineCode("INV", [sinks], [{ hs: sinks }, { hs: sinks }], i))).toEqual([true, true]);
    expect(asksLineCode("INV", [sinks], [{ hs: sinks }], 0)).toBe(false);
    // (a different heading from the file's still asks; a proforma lists bare lines, never codes)
    expect(asksLineCode("INV", [sinks], [{ hs: "6907221000" }], 0)).toBe(true);
    expect(asksLineCode("PROFORMA", [], [{ hs: "" }], 0)).toBe(false);
  });
});

describe("two tariff names are set apart, never run on (D544, M8 F81)", () => {
  it("sinks and tiles: each by its own name, joined once", () => {
    const id = open({ codes: ["6910100000"], others: [{ exporter: "jebel", codes: ["6907221000"], origin: "CN" }] });
    expect(file(id).goods.ru).toMatch(/^Раковины, умывальники.* и плиты/);
    expect(file(id).goods.ru!.split(" и плиты").length).toBe(2);
  });
});

describe("a second supplier asked for a document is told its own goods, and is listed as a supplier (D545, M8 F82)", () => {
  it("the ask names the tiles alone; the request's list reads it as \"Supplier\"", () => {
    const id = open({ codes: ["6910100000"], others: [{ exporter: "jebel", codes: ["6907221000"], origin: "CN" }] });
    COMMANDS.askDocument(st, imp, id, "COO", "jebel");
    const told = st.notices.filter((n) => n.org === "jebel" && /asks you for a document/.test(n.title.en)).pop()!;
    // (the document alone; its own goods are its e-mail's box, never the other supplier's: D895)
    expect(told.body.en).toBe("Certificate of origin");
    expect(fileFacts(st.docs, file(id), "jebel").goods.en).toMatch(/^Плиты/);
    expect(fileFacts(st.docs, file(id), "jebel").goods.en).not.toMatch(/раковины/i);
    expect(roleOn(st, file(id), "jebel").en).toBe("Supplier");
  });
});

describe("the importer's forwarder gives every supplier delivering to the sailing the booking, not the first alone (D546, M8 F87)", () => {
  it("its \"Book the carriage\" lead names both suppliers", () => {
    const id = open({ incoterm: "FOB Ningbo", forwarder: "severput", codes: ["6910100000"], others: [{ exporter: "jebel", codes: ["6907221000"], origin: "CN" }] });
    COMMANDS.answerOrder(st, actor("ningbo"), id, true);
    if (item(id, "PROFORMA") && !item(id, "PROFORMA")!.doc) send(id, "PROFORMA", { number: "PF-26-4", total: 1000, currency: "USD" });
    const v = viewFor(st, "severput"), p0 = Object.values(v.people).find((p) => p.org === "severput")!;
    const me = { ws: "trade", org: v.orgs.severput, person: p0, actor: { org: "severput", person: p0.id }, admin: true, licensed: true, st: v };
    const p = planFor(v.shipments.find((x) => x.id === id)!, me as never, Date.parse(AT), { L: (x: { en: string }) => x.en, lang: "en", tx } as never);
    expect(p.title).toBe("Book the carriage");
    expect(p.body).toContain(`Give ${st.orgs.ningbo.short.en} and ${st.orgs.jebel.short.en} the vessel`);
  });
});

describe("a document dated after today says the date stops the signing (D547, M8 F84)", () => {
  it("the form's line under a certificate dated ahead names what to correct", () => {
    const e = { number: "CCPIT-26-9", date: "2026-10-05", form: "general", issuedIn: "CN", issuingBody: "CCPIT" };
    expect(entryProblem("COO", e as never, tx)).toBe("The document is dated after today: correct the date to sign it.");
  });
});

describe("a broker's client card names what is still needed, never \"nothing outstanding\" beside its own to-do (D622, manual run 2 M23)", () => {
  it("with no document missing it says only the open files; with some missing it counts them", async () => {
    const { clientCardWords } = await import("@core/requests-words");
    const none = clientCardWords({ open: 1, past: 0, outstanding: 0, now: Date.parse("2026-11-15T12:00:00Z") });
    expect(none.open.en).toBe("1 open file");
    expect(none.outstanding).toBeUndefined();
    const some = clientCardWords({ open: 2, past: 0, outstanding: 3, now: Date.parse("2026-11-15T12:00:00Z") });
    expect(some.outstanding?.en).toBe("3 documents still needed");
  });
});

describe("a brokerage invited by e-mail is waited on to register first, on the lead as in the steps (D626, manual run 3)", () => {
  it("the importer's lead says it is to register, never that the appointment is in its requests", () => {
    const id = open({ broker: undefined, codes: ["6907211000"] });
    COMMANDS.appointBrokerByEmail(st, imp, "office@newbrokerage.example", true, id);
    COMMANDS.answerOrder(st, actor("ningbo"), id, true);
    const v = viewFor(st, "gorizont"), me = { ws: "trade", org: v.orgs.gorizont, person: v.people["p-sokolova"], actor: imp, admin: true, licensed: true, st: v };
    const p = planFor(v.shipments.find((x) => x.id === id)!, me as never, Date.parse(AT), { L: (x: { en: string }) => x.en, lang: "en", tx } as never);
    expect(p.title).toBe("Waiting for office@newbrokerage.example to register on Sila");
    expect(p.body).toBe("Sila e-mailed it your invitation. Once it registers and accepts, it becomes the file's broker.");
  });
});

describe("a certificate of origin's issuer is asked as its form has it (D629, manual run 3)", () => {
  it("a certificate on form A's issuer is the authorised body, a declaration of origin's the exporter, a general one's a chamber or authority", async () => {
    const { originIssuerLabel } = await import("@core/entry-ui");
    expect(originIssuerLabel("a").ru).toBe("Выдан (уполномоченный орган)");
    expect(originIssuerLabel("declaration").ru).toBe("Оформлена (производитель, продавец или отправитель)");
    // a general certificate: a chamber or a government authority, as its country has it (manual run 14, M156)
    expect(originIssuerLabel("general").en).toBe("Issued by (the chamber or authority)");
    expect(originIssuerLabel("general").ar).toBe("الجهة المصدرة (الغرفة أو الجهة المختصة)");
    expect(originIssuerLabel(undefined).en).toBe("Issued by (the chamber or authority)");
  });
});

describe("a weight and a quantity's unit in the reader's language (M36)", () => {
  it("says kilograms and the invoice's common unit words in Arabic, never a hand-written kg", () => {
    expect(kgIn("14,300", "ar")).toBe("14,300 كغ");
    expect(kgIn("14,300", "en")).toBe("14,300 kg");
    expect(unitIn("cartons", "ar")).toBe("كرتونة");
    expect(unitIn("Cartons", "ar")).toBe("كرتونة");
    // a unit Sila doesn't know stays as the document gives it
    expect(unitIn("punnets", "ar")).toBe("punnets");
  });
});

describe("the count of what is asked of a party holds for every item its list carries (M38, manual run 4)", () => {
  it("never says to upload: an eBL the line issues counts among them", () => {
    const st = { orgs: {} } as never, s = { importer: "imp", billKind: "ebl" } as never, org = { kind: "supplier" } as never;
    const counts = [
      askedWords(st, s, org, { items: 4, left: 2, fixes: 0, now: 0 }),
      askedWords(st, s, org, { items: 4, left: 2, fixes: 0, oneDue: "2026-11-20", dueCount: 1, now: 0 }),
      askedWords(st, s, org, { items: 4, left: 3, fixes: 1, now: 0 }),
    ];
    for (const { sub } of counts) {
      expect(sub!.en).toMatch(/not submitted yet/);
      expect(sub!.en).not.toMatch(/upload/);
      expect(sub!.ar).toMatch(/لم تُقدَّم بعد/);
      expect(sub!.ar).not.toMatch(/الرفع/);
    }
  });
});

describe("the audit names a company once while no one at it has been named (M41, manual run 4)", () => {
  it("a supplier answering its order from its link, before anyone gives a name, is the company alone", () => {
    const id = open();
    const by = actor("ningbo");
    st.people[by.person].unnamed = true;
    COMMANDS.answerOrder(st, by, id, true);
    const who = st.audit.find((a) => /order/i.test(a.what.en))!.who;
    expect(who.en).toBe(st.orgs.ningbo.short.en);
    expect(who.ar).toBe(st.orgs.ningbo.short.ar);
    // (once named, the person and the company)
    delete st.people[by.person].unnamed;
    COMMANDS.answerOrder(st, by, open(), true);
    expect(st.audit.find((a) => /order/i.test(a.what.en))!.who.en).toMatch(/\(.+\)$/);
  });
});

describe("a draft bill takes the marks the shipper's own papers print (M42, manual run 4)", () => {
  it("from its invoice, as it takes its goods, packages and weights; none when its papers state none", () => {
    const id = open({ billKind: "ebl" });
    expect(blDraft(st, file(id), "severput").marks).toBe("");
    send(id, "INV", { number: "NK-CI-1", date: "2026-09-30", currency: "USD", incoterm: "CIF Saint Petersburg", marks: " BAYAN / RUSSIA / NK-1 / 1-310 ",
      lines: [line({ qty: 2400, unit: "pcs", unitPrice: 38.5, value: 92_400, packages: 240, grossKg: 2640, netKg: 2160, origin: "CN" })] });
    const d = blDraft(st, file(id), "severput");
    expect(d.marks).toBe("BAYAN / RUSSIA / NK-1 / 1-310");
    expect(d.goods[0]).toMatchObject({ packages: 240, grossKg: 2640 });
  });
});

describe("a container number typed on the bill's form that fails its check digit is said beside it (M43, manual run 4)", () => {
  it("names the digit it should have; says nothing of a right number or one still being typed", async () => {
    const { containerSlip } = await import("@core/engine");
    expect(containerSlip("FPCU4011048")!.en).toMatch(/check digit should be 9/);
    expect(containerSlip("fpcu 401104-8")!.ar).toMatch(/9/);
    expect(containerSlip("FPCU4011049")).toBeUndefined();
    expect(containerSlip("FPCU40110")).toBeUndefined();
  });
});

describe("the issuer is told the eBL is ready to issue only once both companies are verified (M44, manual run 4)", () => {
  it("the draft approved while the shipper is still being verified says so; its verification tells the issuer to issue now", () => {
    const id = open({ billKind: "ebl" });
    const sup = actor("ningbo"), line = actor("pearl");
    if (!file(id).order) COMMANDS.answerOrder(st, sup, id, true);
    COMMANDS.askLine(st, sup, id, "pearl");
    COMMANDS.startBl(st, line, id, "form");
    COMMANDS.saveBl(st, line, id, { number: "FPCL-1", booking: "BK-1", vessel: "FORMOSA HARMONY", voyage: "026W", pol: "Kaohsiung", onBoard: AT, eta: "2026-10-25T00:00:00.000Z",
      goods: [{ desc: "Wi-Fi routers", packages: 240, kind: "cartons", grossKg: 2640, cbm: 18, hs: "851762" }], containers: [{ no: "FPCU4011049", seal: "S1" }] } as never);
    COMMANDS.sendBlForCheck(st, line, id);
    st.orgs.ningbo.verified = "unverified";
    COMMANDS.answerBl(st, sup, id, true);
    const toLine = () => st.mails.filter((m) => m.to === "pearl" && m.shipment === id);
    expect(toLine()[0].body!.en).toMatch(/^Issued once Sila has verified .+: Sila tells you when\.$/);
    expect(toLine()[0].body!.en).not.toMatch(/Ready to issue/);
    // (Sila verifies the shipper from what it gave on its link: the line hears it can issue now)
    const pdfA = (name: string) => ({ name, size: 48_000, sha256: "a".repeat(63) + name.length.toString(16).slice(-1), mime: "application/pdf" });
    COMMANDS.giveKyb(st, sup, { registryNo: "91330212MA2H000006", authority: "Ningbo Administration for Market Regulation", signatory: "Chen Wei", title: "Legal representative" }, pdfA("extract.pdf"));
    COMMANDS.diligenced(st, null, "ningbo", { checks: [{ key: "papers", state: "clear", at: AT, source: { en: "", ar: "" }, note: { en: "", ar: "" }, read: [] }], extract: { read: true, number: true, name: true, signatory: true } } as never);
    const before = toLine().length;
    const app = st.verifications.find((v) => v.org === "ningbo" && !v.person && v.state === "pending_review")!;
    COMMANDS.decideVerification(st, { org: "sila", person: "p-grigorieva" }, app.id, true, "", "maker");
    expect(toLine().length).toBe(before + 1);
    expect(toLine()[0].subject.en).toMatch(/Ready to issue the eBL/);
    expect(toLine()[0].body!.en).toMatch(/^Sila has verified .+: issue the eBL now\.$/);
  });
});

describe("a company's registry extract given on its link is read into the verification form, as its papers are (M45, manual run 4)", () => {
  it("lays the number, the registry and the date the reader stated over the form; nothing it didn't", async () => {
    const { extractFields } = await import("@core/kyb");
    expect(extractFields({ number: " 24561738 ", issuingBody: "Department of Commerce, Ministry of Economic Affairs", date: "2026-10-02T00:00:00.000Z" }))
      .toEqual({ registryNo: "24561738", authority: "Department of Commerce, Ministry of Economic Affairs", issued: "2026-10-02" });
    expect(extractFields({ number: "24561738", issuingBody: "" })).toEqual({ registryNo: "24561738" });
    expect(extractFields(undefined)).toEqual({});
  });
});

describe("a file whose eBL Sila issued is an eBL file whether or not its documents are read (M47, manual run 4)", () => {
  it("its holder, on its link, is never told it needs no account", async () => {
    const { worksWithoutAccount } = await import("@core/policy");
    const { eblFile } = await import("@core/bills");
    const id = open({ billKind: "ebl" });
    const sup = actor("ningbo"), line = actor("pearl");
    if (!file(id).order) COMMANDS.answerOrder(st, sup, id, true);
    COMMANDS.askLine(st, sup, id, "pearl");
    COMMANDS.startBl(st, line, id, "form");
    COMMANDS.saveBl(st, line, id, { number: "FPCL-2", booking: "BK-2", vessel: "FORMOSA HARMONY", voyage: "026W", pol: "Kaohsiung", onBoard: AT, eta: "2026-10-25T00:00:00.000Z",
      goods: [{ desc: "Wi-Fi routers", packages: 240, kind: "cartons", grossKg: 2640, cbm: 18, hs: "851762" }], containers: [{ no: "FPCU4011049", seal: "S1" }] } as never);
    COMMANDS.sendBlForCheck(st, line, id);
    COMMANDS.answerBl(st, sup, id, true);
    COMMANDS.issueBl(st, line, id, "ebl", true);
    const s = file(id);
    expect(eblFile(st, s)).toBe(true);
    expect(eblFile({ docs: {} }, s)).toBe(true);
    expect(worksWithoutAccount({ id: "ningbo", member: false }, s)).toBe(false);
  });
});

describe("a straight eBL's form names the act its holder's button does (M49, manual run 4)", () => {
  it("transfer, in the issuer's choice of form and on the holder's button, in both languages", async () => {
    const { blKinds } = await import("@core/bl-page");
    const { titleStepWords } = await import("@core/bank-words");
    const hint = blKinds({ payment: "open", exporter: "ningbo" } as never, false).ebl.hint;
    const doc = { number: "FPCL-1", ebl: { form: "straight" } } as never;
    const btn = titleStepWords({ orgs: st.orgs, docs: {} }, doc, { kind: "transfer", to: "gorizont" }).button;
    expect(btn.en).toMatch(/^Transfer to /);
    expect(hint.en).toMatch(/passes on by transfer in Sila/);
    expect(hint.en).not.toMatch(/hand-over/);
    expect(btn.ar).toMatch(/^نقل إلى/);
    expect(hint.ar).toMatch(/ينتقل بالنقل/);
  });
});

describe("a body's spelled-out name reads with its article in running text (M50, manual run 4)", () => {
  it("'apply to the Federal Customs Service of Russia (FCS)'; a label or 'its FCS form' as written", async () => {
    const { spellOut } = await import("@core/spell");
    expect(spellOut("You apply to FCS with the manufacturer's test reports.")).toBe("You apply to the Federal Customs Service of Russia (FCS) with the manufacturer's test reports.");
    expect(spellOut("FCS Order No. 1192")).toBe("Federal Customs Service of Russia (FCS) Order No. 1192");
    expect(spellOut("Ask the FCS office")).toBe("Ask the Federal Customs Service of Russia (FCS) office");
    expect(spellOut("its FCS form")).toBe("its Federal Customs Service of Russia (FCS) form");
    expect(spellOut("Approved by FCS")).toBe("Approved by the Federal Customs Service of Russia (FCS)");
  });
});

describe("an empty list of what is asked says no documents, not nothing, as the party may still be asked to act (M52, manual run 4)", () => {
  it("never 'Nothing asked of you yet' beside a lead asking the party to act", () => {
    const { sub } = askedWords({ orgs: {} } as never, { importer: "imp" } as never, { kind: "carrier" } as never, { items: 0, left: 0, fixes: 0, now: 0 });
    expect(sub!.en).toBe("No documents asked of you");
    expect(sub!.ar).toBe("لا مستندات مطلوبة منكم");
  });
});

describe("a file's checks name its documents, never count them, as each viewer's list holds only what it was given (M54, manual run 4)", () => {
  it("every seeded file's signatures and certificates checks say no number of documents, and list each certificate", () => {
    let seen = 0;
    // every certificate on a file in force to the end of next year, so each file with two or more passes
    for (const d of Object.values(st.docs)) if (entryKind(d.type) === "certificate") d.validUntil = "2027-12-31";
    for (const s of st.shipments) {
      for (const c of runChecks(st, s)) {
        if (c.key !== "issuer" && c.key !== "validity") continue;
        expect(c.detail.en).not.toMatch(/\b\d+ (?:documents?|certificates?)\b/);
        expect(c.detail.ar).not.toMatch(/(?:مستندان|\d+ مستندات|شهادتان)/);
        if (c.key === "validity" && c.state === "pass") for (const d of c.docs) { expect(c.detail.en).toContain(st.docs[d].number); seen++; }
      }
    }
    expect(seen).toBeGreaterThan(1);
  });
});

describe("an agency's approval goes by the agency its row names on every screen, never 'Agency approval' (M55, manual run 4)", () => {
  const moi = { en: "Approval from the Ministry of Information, Engineering Affairs Sector", ar: "موافقة وزارة الإعلام – قطاع الشؤون الهندسية" };
  const caa = { en: "Approval from the Directorate General of Civil Aviation", ar: "موافقة الإدارة العامة للطيران المدني" };
  const row = (label: typeof moi, doc: string) => ({ type: "AGENCY" as const, rule: "G-AGENCY", label, doc });
  it("one agency: its approval is named so wherever the file names the type", () => {
    const s = { mode: "sea" as const, billKind: "ebl" as const, checklist: [row(moi, "D1")] };
    expect(docOn(s, "AGENCY", "short")).toEqual(moi);
    expect(docOn(s, "AGENCY")).toEqual(moi);
    expect(docNamed(s, { id: "D1", type: "AGENCY" }, "short")).toEqual(moi);
  });
  it("two agencies: each document by its own row, the type by neither", () => {
    const s = { mode: "air" as const, checklist: [row(moi, "D1"), row(caa, "D2")] };
    expect(docOn(s, "AGENCY", "short").en).toBe("Agency approval");
    expect(docNamed(s, { id: "D1", type: "AGENCY" }, "short")).toEqual(moi);
    expect(docNamed(s, { id: "D2", type: "AGENCY" }, "short")).toEqual(caa);
    // any other document by its type, as before
    expect(docNamed(s, { id: "D3", type: "TYPE" }, "short").en).toBe("Type approval");
  });
});

describe("the eBL's surrender is titled by the eBL's number, as the answer to it is (M58, manual run 4)", () => {
  it("'Surrender eBL … for delivery', never 'the eBL for SF-… for delivery'", () => {
    expect(surrenderTitle({ number: "FPCL26KHH01104" })).toEqual({ en: "Surrender eBL FPCL26KHH01104 for delivery", ar: "تسليم سند الشحن FPCL26KHH01104 لاستلام البضاعة" });
    expect(surrenderTitle({ number: "FPCL26KHH01104" }).en).not.toMatch(/for .+ for delivery/);
  });
});
