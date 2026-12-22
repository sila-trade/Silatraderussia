import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM, dtNo } from "./form";
import { bankCalls, answersCall, dueFrom, titleNextNow } from "@core/bank";
import { draftCheckWords } from "@core/link-words";
import { eblCardWords, setStandingWords } from "@core/bank-words";
import { presentedCard } from "@core/bank-card";
import { resetEnv, setEnv } from "@core/env";
import { isOpen, plainError } from "@core/engine";
import { linksInStep, pageNames, pageThings, partyFilePage, stepsLead } from "@core/file-page";
import { declarationSheetPage } from "@core/declaration-page";
import { sheetRows, sheetSource } from "@core/filing";
import { docOn } from "@core/catalog";
import { heldWords } from "@core/declaration-card";
import { approveBlockers } from "@core/procedure";
import { blocker } from "@core/refuse";
import { isLicensed } from "@core/roles";
import { metaLine, pageSeen, stepSeen } from "@core/page";
import { planBi } from "@core/plan";
import { viewFor } from "@core/view";
import { dayRepeated, saidTwiceOnPage } from "@core/workflow/text-props";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// The collecting bank's page as data (file-page.ts): while its lead step is the collection's step in hand, the list
// leads the page with it and nothing above names that step again; finished, the lead says its part is done, never its
// last act a second time (RUN-PLAN D425, found by the walks' file-page check).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, supplier = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t);
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const eta = new Date(Date.parse(AT) + 20 * 86_400_000).toISOString(), etd = new Date(Date.parse(AT) + 2 * 86_400_000).toISOString();

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

/** The collecting bank's page, as the bank reads it now, in both languages. */
function bankPage(id: string, bank: string) {
  const v = viewFor(st, bank), p = Object.values(v.people).find((x) => x.org === bank)!, s = v.shipments.find((x) => x.id === id)!;
  const me = { ws: "trade", org: v.orgs[bank], person: p, actor: { org: bank, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planBi>[1];
  const lead = planBi(s, me, Date.parse(AT));
  const page = partyFilePage(v, s, bank, me.actor, lead);
  const names = pageNames(st, s);
  return { lead, led: stepsLead(v, s, bank, me.actor, lead.step), page, twice: (["en"] as const).map((l) => saidTwiceOnPage(pageSeen(page, l), names, pageThings(s))).filter(Boolean) };
}

describe("the collecting bank's page says its step once", () => {
  it("against acceptance: present, the draft to fall due, remit, and its part done", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: ["1006302100"], share: true, broker: "tpartner", payment: "cad", collection: "da", billKind: "swb" }) as never) as string;
    const s0 = file(id);
    if (s0.awaitingBroker && s0.brokerAskedAt) COMMANDS.acceptShipment(st, { org: s0.awaitingBroker, person: Object.values(st.people).find((p) => p.org === s0.awaitingBroker && !p.left)!.id }, id);
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA")!.key, pdf("PROFORMA"), "link", undefined, { number: "PI-1", date: AT.slice(0, 10), currency: "USD", total: 30000 } as never);
    COMMANDS.nameBank(st, imp, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" });
    const bank = file(id).bank!;
    st.orgs[bank].verified = "verified";
    const desk = { org: bank, person: Object.values(st.people).find((p) => p.org === bank)!.id };
    COMMANDS.setCollectionTerms(st, supplier, id, { account: "IN12 3456", charges: "drawer", protest: false, onUnpaid: "hold", tenor: { days: 60, from: "sight" } } as never);
    COMMANDS.answerCollection(st, desk, id, true, "STB-COL-2");
    const calls = bankCalls(st, file(id));
    // (twice: a packing list is asked once the invoice is in, where it gives no packages or weights)
    for (let pass = 0; pass < 2; pass++) for (const i of file(id).checklist.filter((x) => (bankCalls(st, file(id)).some((t) => answersCall(t, x.type)) || x.type === "BOE") && isOpen(x) && !x.doc && x.owner === "ningbo"))
      FORM.submitDocument(st, supplier, id, i.key, pdf(i.type), "link", { dates: { etd, eta } } as never, { number: `${i.type}-1`, currency: "USD", total: 30000, ...(i.type === "BL" ? { consignee: "gorizont" } : {}), ...(i.type === "HEALTH" ? { verifyRef: "V-1" } : {}) } as never);
    for (const i of file(id).checklist.filter((x) => calls.some((t) => answersCall(t, x.type)) && x.state === "needs_correction")) { i.state = "checked"; delete i.reason; }
    file(id).checks = file(id).checks.filter((c) => c.state !== "fail");
    // (complete as they come in, they went to the bank on their own: presented by hand only where they did not)
    if (!(st.bankSets ?? []).some((x) => x.shipment === id && x.presentedAt)) COMMANDS.presentAsTheyAre(st, supplier, id);
    const set = (st.bankSets ?? []).find((x) => x.shipment === id)!;
    COMMANDS.receiveOriginals(st, desk, id, set.id, "IN-1");

    // to present: the list leads with its present step, the lead's lines open it
    let p = bankPage(id, bank);
    expect(p.lead.step).toBe("present");
    expect(p.led).toBe(true);
    expect(p.page.find((b) => b.id === "the step leading the page")!.shown).toBe(false);
    expect(p.twice).toEqual([]);

    // accepted: the draft's maturity is the step in hand; nothing above repeats the acceptance
    const d = dueFrom(st, set);
    COMMANDS.sendAdvice(st, desk, id, set.id, undefined, { number: "STB-P-2", currency: (d?.currency ?? "USD").toUpperCase(), total: d?.total ?? 30000 } as never);
    COMMANDS.recordBankAct(st, desk, id, set.id, "accepted", "STB-A-2", "", [], { maturity: new Date(Date.parse(AT) + 60 * 86_400_000).toISOString() } as never);
    p = bankPage(id, bank);
    expect(p.lead.step).toBe("draft");
    expect(p.led).toBe(true);
    expect(p.twice).toEqual([]);

    // paid at maturity: the remittance is the step in hand
    setEnv({ now: () => Date.parse(AT) + 61 * 86_400_000 });
    COMMANDS.recordBankAct(st, desk, id, set.id, "paid", "STB-PD-2");
    p = bankPage(id, bank);
    expect(p.lead.step).toBe("remit");
    expect(p.led).toBe(true);
    expect(p.twice).toEqual([]);

    // remitted: the lead says the bank's part is done, the list says each act with its reference
    COMMANDS.recordBankAct(st, desk, id, set.id, "remitted", "STB-REM-2");
    p = bankPage(id, bank);
    expect(p.lead.title.en).toBe("Your part on this file is done");
    expect(p.twice).toEqual([]);
  });

  it("the originals on their way: the step in hand says what to do once, the form under it its fields alone (D448, run L5 on Test)", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: ["1006302100"], share: true, broker: "tpartner", payment: "cad", collection: "dp", billKind: "paper" }) as never) as string;
    const s0 = file(id);
    if (s0.awaitingBroker && s0.brokerAskedAt) COMMANDS.acceptShipment(st, { org: s0.awaitingBroker, person: Object.values(st.people).find((p) => p.org === s0.awaitingBroker && !p.left)!.id }, id);
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA")!.key, pdf("PROFORMA"), "link", undefined, { number: "PI-1", date: AT.slice(0, 10), currency: "USD", total: 30000 } as never);
    COMMANDS.nameBank(st, imp, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" });
    const bank = file(id).bank!;
    st.orgs[bank].verified = "verified";
    const desk = { org: bank, person: Object.values(st.people).find((p) => p.org === bank)!.id };
    COMMANDS.setCollectionTerms(st, supplier, id, { account: "IN12 3456", charges: "drawer", protest: false, onUnpaid: "hold" } as never);
    COMMANDS.answerCollection(st, desk, id, true, "STB-COL-5");
    const calls = bankCalls(st, file(id));
    // (twice: a packing list is asked once the invoice is in, where it gives no packages or weights)
    for (let pass = 0; pass < 2; pass++) for (const i of file(id).checklist.filter((x) => (bankCalls(st, file(id)).some((t) => answersCall(t, x.type)) || x.type === "BOE") && isOpen(x) && !x.doc && x.owner === "ningbo"))
      FORM.submitDocument(st, supplier, id, i.key, pdf(i.type), "link", { dates: { etd, eta } } as never, { number: `${i.type}-1`, currency: "USD", total: 30000, ...(i.type === "BL" ? { consignee: "gorizont" } : {}), ...(i.type === "HEALTH" ? { verifyRef: "V-1" } : {}) } as never);
    for (const i of file(id).checklist.filter((x) => calls.some((t) => answersCall(t, x.type)) && x.state === "needs_correction")) { i.state = "checked"; delete i.reason; }
    file(id).checks = file(id).checks.filter((c) => c.state !== "fail");
    // (complete as they come in, they went to the bank on their own: presented by hand only where they did not)
    if (!(st.bankSets ?? []).some((x) => x.shipment === id && x.presentedAt)) COMMANDS.presentAsTheyAre(st, supplier, id);
    const set = (st.bankSets ?? []).find((x) => x.shipment === id)!;
    COMMANDS.sendSetOriginals(st, supplier, id, set.id, "DHL Express", "1234567890");

    const p = bankPage(id, bank);
    expect(p.lead.step).toBe("docs");
    expect(p.lead.title.en).toBe("Record the originals received");
    expect(p.led).toBe(true);
    // (the form drew "Record the originals received" and "Then present them to the importer" again under the step)
    const docs = p.page.flatMap((b) => b.steps ?? []).find((x) => x.key === "docs")!;
    expect(docs.state).toBe("current");
    expect(docs.text!.map((x) => x.en).join(" ")).not.toMatch(/Record the originals received|Then present them to the importer/);
    expect(p.twice).toEqual([]);
    // (its form records them: the lead's "Open the documents" stays off the step, D449)
    expect(docs.form).toBe(true);
    expect(p.lead.links.length).toBeGreaterThan(0);
    expect(docs.links).toEqual([]);

    // received: the step in hand uploads the request for payment, and offers no second way to it ("Send the request
    // for payment" under "Upload the request", D449)
    COMMANDS.receiveOriginals(st, desk, id, set.id, "STB-RCV-5");
    const q = bankPage(id, bank), present = q.page.flatMap((b) => b.steps ?? []).find((x) => x.key === "present")!;
    expect(q.lead.step).toBe("present");
    expect(present.state).toBe("current");
    expect(present.form).toBe(true);
    expect(present.links).toEqual([]);
    expect(q.twice).toEqual([]);
    // (a link that takes the act elsewhere stays, the eBL passed on the titles page; only the set's own page goes, D456)
    expect(linksInStep(true, ["/trade/#titles", "/trade/set/?id=SF-1&set=BDS-1#advice"])).toEqual(["/trade/#titles"]);
    expect(linksInStep(undefined, ["/trade/set/?id=SF-1&set=BDS-1"])).toEqual(["/trade/set/?id=SF-1&set=BDS-1"]);
    // (the finished step says the bank's own receipt, its reference and day, not only when Sila sent the scans: D450)
    const got = q.page.flatMap((b) => b.steps ?? []).find((x) => x.key === "docs")!;
    expect(got.state).toBe("done");
    expect(got.meta?.ref).toBe("STB-RCV-5");
    expect(got.meta?.at).toBeTruthy();
  });
});

describe("the delivery order on a paper bill, the documents released through the bank", () => {
  it("the broker reads it is collected against an original endorsed by the importer, once the declaration is filed (D451, run L5 on Test)", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: ["1006302100"], share: true, broker: "tpartner", payment: "cad", collection: "dp", billKind: "paper" }) as never) as string;
    const s0 = file(id);
    if (s0.awaitingBroker && s0.brokerAskedAt) COMMANDS.acceptShipment(st, { org: s0.awaitingBroker, person: Object.values(st.people).find((p) => p.org === s0.awaitingBroker && !p.left)!.id }, id);
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA")!.key, pdf("PROFORMA"), "link", undefined, { number: "PI-1", date: AT.slice(0, 10), currency: "USD", total: 30000 } as never);
    COMMANDS.nameBank(st, imp, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" });
    const bank = file(id).bank!;
    st.orgs[bank].verified = "verified";
    const desk = { org: bank, person: Object.values(st.people).find((p) => p.org === bank)!.id };
    COMMANDS.setCollectionTerms(st, supplier, id, { account: "IN12 3456", charges: "drawer", protest: false, onUnpaid: "hold" } as never);
    COMMANDS.answerCollection(st, desk, id, true, "STB-COL-6");
    const calls = bankCalls(st, file(id));
    // (twice: a packing list is asked once the invoice is in, where it gives no packages or weights)
    for (let pass = 0; pass < 2; pass++) for (const i of file(id).checklist.filter((x) => (bankCalls(st, file(id)).some((t) => answersCall(t, x.type)) || x.type === "BOE") && isOpen(x) && !x.doc && x.owner === "ningbo"))
      FORM.submitDocument(st, supplier, id, i.key, pdf(i.type), "link", { dates: { etd, eta } } as never, { number: `${i.type}-1`, currency: "USD", total: 30000, ...(i.type === "BL" ? { consignee: "gorizont" } : {}), ...(i.type === "HEALTH" ? { verifyRef: "V-1" } : {}) } as never);
    for (const i of file(id).checklist.filter((x) => calls.some((t) => answersCall(t, x.type)) && x.state === "needs_correction")) { i.state = "checked"; delete i.reason; }
    file(id).checks = file(id).checks.filter((c) => c.state !== "fail");
    // (complete as they come in, they went to the bank on their own: presented by hand only where they did not)
    if (!(st.bankSets ?? []).some((x) => x.shipment === id && x.presentedAt)) COMMANDS.presentAsTheyAre(st, supplier, id);
    const set = (st.bankSets ?? []).find((x) => x.shipment === id)!;
    COMMANDS.sendSetOriginals(st, supplier, id, set.id, "DHL Express", "1234567890");
    COMMANDS.receiveOriginals(st, desk, id, set.id, "STB-RCV-6");
    const d = dueFrom(st, set);
    COMMANDS.sendAdvice(st, desk, id, set.id, undefined, { number: "STB-P-6", currency: (d?.currency ?? "USD").toUpperCase(), total: d?.total ?? 30000 } as never);
    COMMANDS.recordBankAct(st, desk, id, set.id, "released", "STB-PAY-6");
    // arrived, the delivery order due: no shipping agent on Sila issues it, the broker adds it as the agent gave it
    // (the importer's own papers in, and its documents sent on to the parties that use them)
    for (const i of file(id).checklist.filter((x) => x.owner === "gorizont" && isOpen(x))) i.state = "checked";
    COMMANDS.releaseDocuments(st, imp, id, [file(id).broker!, "fts"], file(id).checklist.filter((i) => i.doc).map((i) => i.doc!));
    const later = Date.parse(eta) + 86_400_000;
    setEnv({ now: () => later });
    const leadOf = (org: string) => {
      const v = viewFor(st, org), p = Object.values(v.people).find((x) => x.org === org && !x.left)!, s = v.shipments.find((x) => x.id === id)!;
      const me = { ws: org === s.broker ? "broker" : "trade", org: v.orgs[org], person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planBi>[1];
      return planBi(s, me, later);
    };
    const dlv = file(id).checklist.find((x) => x.type === "DO")!;
    expect(isOpen(dlv)).toBe(true);
    // (the declaration doesn't wait for the order, ТК ЕАЭС ст. 104, 114: filed first, the order then collects the goods)
    Object.assign(file(id).declaration, { state: "approved", approvedAt: new Date(later).toISOString() });
    COMMANDS.recordFiled(st, { org: file(id).broker!, person: Object.values(st.people).find((p) => p.org === file(id).broker && !p.left)!.id }, id, dtNo(file(id), "0012346"));
    const broker = leadOf(file(id).broker!);
    // (the importer that endorses the bill named once, D500)
    // (no shipping agent on Sila: the broker adds the order as the agent gave it, issued against an original endorsed by
    // the importer)
    expect(broker.title.en).toMatch(/^Add the delivery order from /);
    expect(broker.body.en).toMatch(/as you received it\. It is issued against an original bill of lading endorsed by [^,]+, which has the original bills of lading\./);
    expect(broker.body.ru).toMatch(/^Морской агент выдает его .+ с индоссаментом /);
  });
});

describe("what a page's checks read", () => {
  it("who does a step names parties: never compared with the page's sentences (the full walk, 11 November)", () => {
    const b = (en: string) => ({ en });
    const seen = pageSeen([
      { id: "lead", shown: true, title: b("Add the delivery order from the airline's cargo agent"), line: b("It releases the goods to you.") },
      { id: "guide", shown: true, steps: [{ key: "arrival", name: b("Arrival"), done: b("Arrived"), state: "current", by: b("By the airline's cargo agent"), text: [], always: true }] },
    ], "en");
    expect(seen.find((x) => x.where === "guide: arrival: by")).toMatchObject({ named: true, lines: [] });
    expect(saidTwiceOnPage(seen, [])).toBeUndefined();
  });
});

describe("a finished step's line", () => {
  it("what it ended as, its reference, its day, then what goes with it, one way everywhere (page.ts metaLine)", () => {
    const day = (iso: string) => iso.slice(0, 10);
    expect(metaLine({ status: { en: "Returned unpaid" }, ref: "QB-R-1", at: "2026-11-11T09:00:00.000Z", extra: { en: "matures 10 Jan 2027" } }, "en", day))
      .toBe("Returned unpaid · QB-R-1 · 2026-11-11 · matures 10 Jan 2027");
  });
});

describe("the broker's declaration sheet as data", () => {
  it("each step says its own part, the approval its signer and day on one line, and nothing twice in either language", () => {
    const s = st.shipments.find((x) => !!x.broker && x.declaration.state === "approved" && !!x.declaration.approvedBy)!;
    const who = Object.values(st.people).find((p) => p.org === s.broker && isLicensed(p))!;
    const page = declarationSheetPage(st, s, { org: s.broker!, person: who.id });
    const steps = page.find((x) => x.id === "the declaration's steps")!.steps!;
    expect(steps.map((x) => [x.key, x.state])).toEqual([["sign", "done"], ["file", "current"], ["release", "later"]]);
    const signer = st.people[s.declaration.approvedBy!].name;
    expect(metaLine(steps[0].meta!, "en", (iso) => iso.slice(0, 10))).toBe(`${signer.en} · ${s.declaration.approvedAt!.slice(0, 10)}`);
    // (the step in hand: key the values, the attestation first; the release's hint said once, while it is ahead)
    // (no attestation of the invoice by a ministry before the declaration: Russia's, not the EAEU's)
    expect(steps[1].text!.map((x) => x.en)).toEqual([expect.stringMatching(/^In the customs system, key the values below and attach the filing package\./)]);
    expect(stepSeen(steps[2]).line).toEqual([steps[2].hint]);
    const names = pageNames(st, s);
    for (const lang of ["en"] as const) expect(saidTwiceOnPage(pageSeen(page, lang), names, pageThings(s))).toBeUndefined();
  });
});

describe("the declaration sheet once the goods are released (manual run E1 again)", () => {
  it("the release says who marked it, the day and the customs reference on one line, as finished work does", () => {
    const s = st.shipments.find((x) => !!x.broker && x.declaration.state === "approved" && !!x.declaration.approvedBy)!;
    const who = Object.values(st.people).find((p) => p.org === s.broker && isLicensed(p))!;
    s.declaration = { ...s.declaration, state: "filed", tempNo: "10228020/171126/0458213", filedAt: "2026-11-17T09:00:00.000Z",
      release: { ref: "RL-26-0458213", on: "2026-11-17", by: who.id, org: s.importer, at: "2026-11-17T10:00:00.000Z" } };
    const steps = declarationSheetPage(st, s, { org: s.broker!, person: who.id }).find((x) => x.id === "the declaration's steps")!.steps!;
    const release = steps.find((x) => x.key === "release")!;
    expect(release.state).toBe("done");
    expect(metaLine(release.meta!, "en", (iso) => iso.slice(0, 10))).toBe(`${st.orgs[s.importer].short.en} · RL-26-0458213 · 2026-11-17`);
  });
});

describe("a failing check on the declaration sheet", () => {
  it("is said once, in what is still open: never again under the signing step or in the filing package (D433)", () => {
    const s = st.shipments.find((x) => !!x.broker && x.declaration.state === "not_ready" && Object.values(st.people).some((p) => p.org === x.broker && isLicensed(p)))!;
    const who = Object.values(st.people).find((p) => p.org === s.broker && isLicensed(p))!;
    s.checklist = s.checklist.map((i) => ({ ...i, state: "checked", reason: undefined, held: undefined }));
    const bar = { en: "The invoice's lines add up to 41 200.00, not the 42 100.00 it totals" };
    s.checks = [...s.checks.filter((c) => c.key !== "math"), { key: "math", label: { en: "Invoice arithmetic" }, state: "fail", detail: bar, docs: [] }];
    expect(plainError(s.checks[s.checks.length - 1])).toBe(true);
    const page = declarationSheetPage(st, s, { org: s.broker!, person: who.id });
    for (const lang of ["en"] as const) {
      const said = pageSeen(page, lang).flatMap((x) => [x.heading ?? "", ...x.lines]).filter((x) => x.includes(bar[lang]));
      expect(said).toHaveLength(1);
      expect(saidTwiceOnPage(pageSeen(page, lang), pageNames(st, s), pageThings(s))).toBeUndefined();
    }
    expect(page.find((x) => x.id === "still open")!.rows!.map((r) => r.heading.en)).toContain(bar.en);
  });
});

describe("what holds the signing, on the declaration sheet (D466, release run 353's walks)", () => {
  it("several documents still to come: each one's fact, and what to do said once", () => {
    const one = (doc: string, ar: string) => ({ ...blocker("missing", `Ningbo Everbright Lighting hasn't sent the ${doc} yet. Approve the declaration once it is in`, `لم يرسل نينغبو ${ar} بعد. ويُعتمد البيان بعد ورودها`),
      fact: { en: `Ningbo Everbright Lighting hasn't sent the ${doc} yet` } });
    const two = heldWords([one("certificate of conformity", "شهادة المطابقة"), one("commercial invoice", "الفاتورة التجارية")]);
    expect(two.map((x) => x.en)).toEqual(["Ningbo Everbright Lighting hasn't sent the certificate of conformity yet", "Ningbo Everbright Lighting hasn't sent the commercial invoice yet", "Approve the declaration once these are in"]);
    for (const lang of ["en"] as const) expect(two.filter((x) => /once it is in|بعد ورودها$/.test(x[lang]))).toHaveLength(0);
    // (one alone keeps its reason, what to do with it)
    expect(heldWords([one("commercial invoice", "الفاتورة التجارية")]).map((x) => x.en)).toEqual(["Ningbo Everbright Lighting hasn't sent the commercial invoice yet. Approve the declaration once it is in"]);
  });
  it("a document the importer added, which signing doesn't wait for, never says to approve once it is in", () => {
    // (the commercial invoice, as if the importer had added it: not in yet)
    const s = st.shipments.find((x) => !!x.broker && x.checklist.some((i) => i.type === "INV" && !!i.rule) && Object.values(st.people).some((p) => p.org === x.broker && isLicensed(p)))!;
    const it = s.checklist.find((i) => i.type === "INV" && !!i.rule)!;
    const f = { ...s, declaration: { ...s.declaration, state: "draft" as const }, asked: [...(s.asked ?? []), it.rule!],
      checklist: s.checklist.map((i) => (i === it ? { ...i, state: "to_submit" as const, doc: undefined, held: undefined } : i)) };
    const who = Object.values(st.people).find((p) => p.org === s.broker && isLicensed(p))!;
    const mine = approveBlockers(st, f, { org: s.broker!, person: who.id }).filter((x) => x.on === it.key);
    expect(mine.length).toBeGreaterThan(0);
    for (const x of mine) { expect(x.flag).toBe(true); expect(x.reason.en).not.toMatch(/Approve the declaration/); }
  });
});

describe("the declaration sheet while only the delivery order holds the signing (D471, run L10 on Test)", () => {
  it("the steps' line never waits on the delivery order: the declaration is filed without it (ТК ЕАЭС ст. 104, 114)", () => {
    const s = st.shipments.find((x) => !!x.broker && x.mode === "sea" && x.checklist.some((i) => i.type === "DO") && Object.values(st.people).some((p) => p.org === x.broker && isLicensed(p)))!;
    const who = Object.values(st.people).find((p) => p.org === s.broker && isLicensed(p))!;
    s.declaration = { ...s.declaration, state: "not_ready" };
    s.checks = s.checks.map((c) => ({ ...c, state: "pass" as const }));
    s.checklist = s.checklist.map((i) => (i.type === "DO" ? { ...i, state: "to_submit" as const, doc: undefined } : { ...i, state: "checked" as const, reason: undefined, held: undefined }));
    expect(isOpen(s.checklist.find((i) => i.type === "DO")!)).toBe(true);
    const page = declarationSheetPage(st, s, { org: s.broker!, person: who.id });
    const steps = page.find((x) => x.id === "the declaration's steps")!;
    const said = [steps.line?.en ?? "", ...steps.steps!.flatMap((x) => (x.text ?? []).map((t) => t.en))].join(" | ");
    expect(said).not.toMatch(/delivery order/);
  });
  it("a row of the values never names its own document as its source", () => {
    const words = { L: (x: { en: string }) => x.en, tx: (en: string) => en, lang: "en" as const };
    const rowsOf = (s: (typeof st.shipments)[number]) => sheetRows(st, s, st.orgs[s.broker!], words as unknown as Parameters<typeof sheetRows>[3]);
    // (a certificate's own row: its number, the certificate named by the row's heading)
    const ownOf = (x: (typeof st.shipments)[number], r: ReturnType<typeof rowsOf>[number]) => !!r.from && docOn(x, r.from.type, "short").en.toLowerCase() === r.k.toLowerCase();
    const s = st.shipments.find((x) => !!x.broker && rowsOf(x).some((r) => ownOf(x, r)) && rowsOf(x).some((r) => !!r.from && !ownOf(x, r)))!;
    const rows = rowsOf(s), own = rows.filter((r) => ownOf(s, r));
    expect(own.length).toBeGreaterThan(0);
    for (const r of own) expect(sheetSource(s, r, words.L)).toBeUndefined();
    // (a value read from another document still names it)
    const other = rows.filter((r) => !!r.from && !own.includes(r));
    expect(other.length).toBeGreaterThan(0);
    for (const r of other) expect(sheetSource(s, r, words.L)).toMatch(new RegExp(`^${docOn(s, r.from!.type, "short").en}`));
  });
});

describe("what the page measure counts as one word", () => {
  it("a document's name is a word of its own: two documents still to come are two sentences, one said twice is a repeat", () => {
    const things = ["The delivery order", "the delivery order", "The commercial invoice", "the commercial invoice"];
    const page = (a: string, b: string) => [{ where: "one", heading: undefined, lines: [a] }, { where: "two", heading: undefined, lines: [b] }];
    expect(saidTwiceOnPage(page("The delivery order isn't in yet.", "The commercial invoice isn't in yet (Ningbo Everbright Lighting)"), ["Ningbo Everbright Lighting"], things)).toBeUndefined();
    expect(saidTwiceOnPage(page("The delivery order isn't in yet.", "The delivery order isn't in yet (Nevsky Shipping Agency)"), ["Nevsky Shipping Agency"], things)).toBeDefined();
  });
});

describe("the seller's page while an amendment to its credit waits", () => {
  it("the lead points to the amendment and leaves the card to say what it is: nothing said twice (D440, run L1 on Test)", () => {
    setEnv({ sandbox: true, fabricate: false });
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: ["1006302100"], share: true, broker: "tpartner", payment: "lc", billKind: "swb" }) as never) as string;
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA")!.key, pdf("pi"), "link", undefined, { number: "PI-1", date: AT.slice(0, 10), currency: "USD", total: 30000 } as never);
    COMMANDS.shareWithBank(st, imp, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" }, [], [item(id, "LC")!.key]);
    const bank = file(id).bank!;
    st.orgs[bank].verified = "verified";
    const desk = { org: bank, person: Object.values(st.people).find((p) => p.org === bank)!.id };
    FORM.submitDocument(st, desk, id, item(id, "LC")!.key, pdf("lc"), "link", undefined, { number: "STB-ILC-9", currency: "USD", total: 30000, calls: ["INV"] } as never);
    FORM.submitDocument(st, desk, id, item(id, "LC")!.key, pdf("lc2"), "link", undefined, { number: "STB-ILC-9", currency: "USD", total: 30000, calls: ["INV", "BL"], amendment: "1" } as never);
    const v = viewFor(st, "ningbo"), s = v.shipments.find((x) => x.id === id)!;
    const me = { ws: "trade", org: v.orgs.ningbo, person: v.people["p-chen"], actor: supplier, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planBi>[1];
    const lead = planBi(s, me, Date.parse(AT));
    expect(lead.title.en).toMatch(/^Accept or reject amendment 1 to credit STB-ILC-9/);
    const page = partyFilePage(v, s, "ningbo", supplier, lead);
    expect(page.find((x) => x.id === "the amendment to answer")?.shown).toBe(true);
    for (const lang of ["en"] as const) expect(saidTwiceOnPage(pageSeen(page, lang), pageNames(st, s), pageThings(s))).toBeUndefined();
  });
  it("the row names who sent the document back, the lead leaving the reason to it (D457, the live suite \"defects\")", () => {
    setEnv({ sandbox: true, fabricate: false });
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
      codes: ["7323930000"], share: true, broker: "tpartner", payment: "open", billKind: "swb" }) as never) as string;
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA")!.key, pdf("pi"), "link", undefined, { number: "PI-1", date: AT.slice(0, 10), currency: "USD", total: 30900 } as never);
    COMMANDS.returnItem(st, imp, id, item(id, "PROFORMA")!.key, { en: "The proforma invoice doesn't give the terms of payment we agreed on the order." });
    const v = viewFor(st, "ningbo"), s = v.shipments.find((x) => x.id === id)!;
    const me = { ws: "trade", org: v.orgs.ningbo, person: v.people["p-chen"], actor: supplier, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planBi>[1];
    const lead = planBi(s, me, Date.parse(AT)), page = partyFilePage(v, s, "ningbo", supplier, lead, Date.parse(AT));
    const said = (lang: "en") => pageSeen(page, lang).flatMap((x) => [x.heading ?? "", ...x.lines]).join(" | ");
    expect(said("en")).toMatch(/Gorizont Trade asked for the correction: The proforma invoice doesn't give the terms of payment we agreed on the order\./);
    for (const lang of ["en"] as const) expect(saidTwiceOnPage(pageSeen(page, lang), pageNames(st, s), pageThings(s))).toBeUndefined();
  });
});

describe("a day said once in a block", () => {
  it("the supplier's lead under a credit gives the last day to present once, with the credit (D441, run L1 on Test)", () => {
    setEnv({ sandbox: true, fabricate: false });
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: ["1006302100"], share: true, broker: "tpartner", payment: "lc", billKind: "swb" }) as never) as string;
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA")!.key, pdf("pi"), "link", undefined, { number: "PI-1", date: AT.slice(0, 10), currency: "USD", total: 30000 } as never);
    COMMANDS.shareWithBank(st, imp, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" }, [], [item(id, "LC")!.key]);
    const bank = file(id).bank!;
    st.orgs[bank].verified = "verified";
    const desk = { org: bank, person: Object.values(st.people).find((p) => p.org === bank)!.id };
    // (to ship by 15 October, valid to 20 November: before it ships, the lead gives the credit's own two days, each once)
    FORM.submitDocument(st, desk, id, item(id, "LC")!.key, pdf("lc"), "link", undefined, { number: "STB-ILC-10", currency: "USD", total: 30000, calls: ["INV", "BL"],
      latestShipment: "2026-10-15", presentationDays: 21, validUntil: "2026-11-20" } as never);
    const v = viewFor(st, "ningbo"), s = v.shipments.find((x) => x.id === id)!;
    const me = { ws: "trade", org: v.orgs.ningbo, person: v.people["p-chen"], actor: supplier, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planBi>[1];
    const lead = planBi(s, me, Date.parse(AT));
    expect(lead.body.en).toMatch(/ship by 15 Oct 2026\. It expires on 20 Nov 2026\./);
    const page = partyFilePage(v, s, "ningbo", supplier, lead);
    for (const lang of ["en"] as const) for (const it of pageSeen(page, lang)) expect(dayRepeated(it)).toBeUndefined();
  });
  it("one day given twice in a block is caught, in either language; two days, or one, are not", () => {
    expect(dayRepeated({ lines: ["Due 16 Dec 2026, in 35 days. Present the documents by 16 Dec 2026."] })).toMatch(/16 Dec 2026 twice/);
    expect(dayRepeated({ heading: "Ship by 25 Nov 2026", lines: ["Present the documents by 16 Dec 2026."] })).toBeUndefined();
    expect(dayRepeated({ lines: ["Срок 16 декабря 2026.", "Представьте документы до 16 декабря 2026."] })).toMatch(/twice/);
  });
  it("two things that happened on one day each say it: only a deadline said twice is caught (D454, the full walks)", () => {
    expect(dayRepeated({ heading: "Record the originals received", lines: ["Ningbo sent the originals by DHL on 1 Oct 2026. Record them here.", "Sila sent them on 1 Oct 2026, when the last listed document came in."] })).toBeUndefined();
    expect(dayRepeated({ lines: ["Gorizont Trade applied for it and needs it by 11 Oct 2026, for the goods to ship on 11 Oct 2026."] })).toBeUndefined();
    expect(dayRepeated({ lines: ["3 documents · Presented to you on 1 Oct 2026. Originals sent by DHL on 1 Oct 2026"] })).toBeUndefined();
    expect(dayRepeated({ lines: ["Поставщик отправил оригиналы 1 октября 2026.", "Представлены вам 1 октября 2026"] })).toBeUndefined();
    expect(dayRepeated({ lines: ["It must ship by 15 Oct 2026. Ship by 15 Oct 2026."] })).toMatch(/15 Oct 2026 twice/);
  });
});

describe("the seller's page with its documents held before presenting", () => {
  it("the lead says where they stand; the card says what Sila found and what the seller may do, once (D443, run L1 on Test)", () => {
    setEnv({ sandbox: true, fabricate: false });
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
      codes: ["6302600000"], share: true, broker: "tpartner", payment: "lc", billKind: "swb" }) as never) as string;
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA")!.key, pdf("pi"), "link", undefined, { number: "PI-1", date: AT.slice(0, 10), currency: "USD", total: 30000 } as never);
    COMMANDS.shareWithBank(st, imp, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" }, [], [item(id, "LC")!.key]);
    const bank = file(id).bank!;
    st.orgs[bank].verified = "verified";
    const desk = { org: bank, person: Object.values(st.people).find((p) => p.org === bank)!.id };
    FORM.submitDocument(st, desk, id, item(id, "LC")!.key, pdf("lc"), "link", undefined, { number: "STB-ILC-11", currency: "USD", total: 30000, calls: ["INV", "BL"] } as never);
    // (the invoice made out to another buyer than the credit's applicant: held by Sila's check before presenting)
    const line = { desc: { en: "Cotton towels" }, hs: "6302600000", origin: "IN", qty: 1000, unit: "pcs", unitPrice: 30, value: 30000, packages: 100, netKg: 900, grossKg: 1000 };
    FORM.submitDocument(st, supplier, id, item(id, "INV")!.key, pdf("inv"), "link", undefined, { number: "INV-1", date: AT.slice(0, 10), currency: "USD", total: 30000, incoterm: "CFR Saint Petersburg",
      buyerName: "Someone Else Trading Co.", marks: "GULF / RUSSIA / 1-100", lines: [line] } as never);
    for (const i of file(id).checklist.filter((x) => isOpen(x) && x.owner === "ningbo" && !x.doc))
      FORM.submitDocument(st, supplier, id, i.key, pdf(i.type), "link", { dates: { etd, eta } } as never, { number: `${i.type}-1`, date: AT.slice(0, 10), currency: "USD", total: 30000, ...(i.type === "BL" || i.type === "SWB" ? { consignee: "gorizont" } : {}) } as never);
    const v = viewFor(st, "ningbo"), s = v.shipments.find((x) => x.id === id)!;
    const me = { ws: "trade", org: v.orgs.ningbo, person: v.people["p-chen"], actor: supplier, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planBi>[1];
    const lead = planBi(s, me, Date.parse(AT));
    expect(lead.title.en).toMatch(/^Sila found a problem before presenting/);
    const page = partyFilePage(v, s, "ningbo", supplier, lead, Date.parse(AT));
    const card = page.find((x) => x.id === "the documents for the bank")!;
    expect(card.shown).toBe(true);
    expect(card.rows?.length).toBeGreaterThan(0);
    for (const lang of ["en"] as const) expect(saidTwiceOnPage(pageSeen(page, lang), pageNames(st, s), pageThings(s))).toBeUndefined();
    // (what Sila found said by the lead, never again as the card's line: "Held: Sila found problems …", run L12, D475)
    expect(card.line).toBeUndefined();
    expect(pageSeen(page, "en").flatMap((x) => [x.heading ?? "", ...x.lines]).join("\n").match(/Sila found/g)).toHaveLength(1);
  });
});

describe("the seller's eBL card while it goes with the documents to the bank (D475, run L12 on Test)", () => {
  it("the card leaves to its step under it where the eBL goes and how", () => {
    const s = st.shipments.find((x) => x.payment === "lc" && !!x.bank && x.mode === "sea")!;
    const doc = { id: "d-ebl", type: "BL", ebl: { state: "active", holder: s.exporter, form: "order", steps: [] } } as never;
    expect(eblCardWords(st, s, doc, s.exporter)!.sub?.en).toBe("Pass it to the bank with the documents.");
    expect(eblCardWords(st, s, doc, s.exporter, s.bank!)!.sub).toBeUndefined();
  });
});

describe("a set presented to the bank while the eBL is still to reach it (D476, run L12 on Test)", () => {
  it("the bank reads the wait once, by the set's status; the seller reads that the bank receives it once the eBL reaches it", () => {
    const s = st.shipments.find((x) => x.payment === "lc" && !!x.bank && x.mode === "sea")!;
    const bank = s.bank!;
    st.docs["d-ebl-x"] = { id: "d-ebl-x", type: "BL", shipment: s.id, version: 1, ebl: { state: "active", holder: s.exporter, form: "order", steps: [] } } as never;
    s.docs = [...s.docs, "d-ebl-x"];
    const set = { id: "BDS-X", shipment: s.id, org: s.exporter, to: bank, presentedAt: AT, docs: ["d-ebl-x"] } as never;
    st.bankSets = [...(st.bankSets ?? []).filter((x) => x.shipment !== s.id), set];
    const row = presentedCard(st, s, bank)!.sets[0];
    expect(row.todo?.en).toBe("Waiting for the eBL");
    for (const l of ["en"] as const) expect(row.standing[l]).not.toMatch(/Received once|reaches it|تُعدّ مستلمة/);
    expect(setStandingWords(st, s, set, s.exporter).en).toMatch(/\. Received once the eBL reaches it$/);
  });
});

describe("the bank holding the eBL before its decision on the documents (D477, run L12 on Test)", () => {
  it("puts no step on the eBL forward, and refuses one, until it has honoured or refused the documents", () => {
    const s = st.shipments.find((x) => x.payment === "lc" && !!x.bank && x.mode === "sea")!;
    const bank = s.bank!, desk = { org: bank, person: Object.values(st.people).find((p) => p.org === bank)!.id };
    st.orgs[bank].verified = "verified"; st.orgs[s.importer].verified = "verified";
    st.docs["d-ebl-y"] = { id: "d-ebl-y", type: "BL", shipment: s.id, version: 1, consignee: bank, ebl: { state: "active", holder: bank, form: "order", carrier: "pearl", steps: [{ at: AT, kind: "endorsed", by: s.exporter, to: bank, person: "p-chen" }] } } as never;
    s.docs = [...s.docs, "d-ebl-y"]; s.billKind = "ebl";
    const set = { id: "BDS-Y", shipment: s.id, org: s.exporter, to: bank, presentedAt: AT, received: AT, docs: ["d-ebl-y"], acts: [] as { kind: string; at: string; by: string }[] };
    st.bankSets = [...(st.bankSets ?? []).filter((x) => x.shipment !== s.id), set as never];
    const e = st.docs["d-ebl-y"].ebl!;
    expect(titleNextNow(st, s, e, bank)).toEqual([]);
    expect(() => COMMANDS.transferEbl(st, desk, s.id, "d-ebl-y", s.importer, "", "", true)).toThrow();
    expect(st.docs["d-ebl-y"].ebl!.holder).toBe(bank);
    // (and its card says nothing of passing it on or returning it: D480)
    const doc = st.docs["d-ebl-y"];
    expect(eblCardWords(st, s, doc, bank)!.sub).toBeUndefined();
    // (honoured, it endorses the eBL to the buyer, and is never told it may return it, UCP 600 Art. 15)
    set.acts.push({ kind: "complying", at: AT, by: desk.person });
    expect(titleNextNow(st, s, e, bank).map((x) => x.to)).toContain(s.importer);
    expect(eblCardWords(st, s, doc, bank)!.sub?.en).toBe("Pass it on under your own reference.");
    // (refused, it returns it)
    set.acts = [{ kind: "discrepant", at: AT, by: desk.person }];
    expect(eblCardWords(st, s, doc, bank)!.sub?.en).toBe("Return it to whoever presented it, under your own reference.");
  });
});

describe("the draft eBL against the shipper's own documents (D478, every eBL walk)", () => {
  it("says the draft's figures once, then what each of the shipper's documents states", () => {
    const s = st.shipments.find((x) => x.mode === "sea" && x.exporter === "ningbo" && !x.cancelled && !x.bl)!;
    s.billKind = "ebl";
    const line = Object.values(st.orgs).find((o) => o.kind === "carrier")!.id;
    s.bl = { state: "checking", shipper: s.exporter, issuer: line, goods: [{ packages: 20, grossKg: 220 }], version: 1, notes: [] } as never;
    for (const [t, id] of [["INV", "d-inv-z"], ["PL", "d-pl-z"]] as const) {
      st.docs[id] = { id, type: t, shipment: s.id, version: 1, number: `${t}-5`, submittedBy: s.exporter, packages: 10, grossKg: 110 } as never;
      const it = s.checklist.find((i) => i.type === t); if (it) it.doc = id; else s.checklist.push({ key: `k-${t}`, type: t, owner: s.exporter, state: "checked", doc: id } as never);
    }
    const w = draftCheckWords(st, s, s.exporter)!;
    expect(w.differs).toHaveLength(1);
    expect(w.differs[0].en).toMatch(/^The draft states 20 packages and 220 kg gross, where your /);
    for (const l of ["en"] as const) expect(w.differs[0][l].match(/draft states|تذكر المسودة/g)).toHaveLength(1);
  });
});

describe("the shipper's page with the draft eBL to check (D473, run L12 on Test)", () => {
  it("the lead says to check it and from whom; the card under it is the draft, named as the eBL", () => {
    const s = st.shipments.find((x) => x.mode === "sea" && x.exporter === "ningbo" && !x.cancelled && !x.bl)!;
    s.billKind = "ebl";
    const line = Object.values(st.orgs).find((o) => o.kind === "carrier")!.id;
    s.bl = { state: "checking", shipper: s.exporter, issuer: line, goods: [], version: 1, notes: [] } as never;
    // (a draft eBL is drafted once the deal stands: the supplier accepted the order)
    s.order = { org: s.exporter, answer: "accepted", at: AT, by: supplier.person, sent: true } as never;
    const { lead, page, twice } = bankPage(s.id, s.exporter);
    expect(lead.title.en).toMatch(/^Check the draft eBL from /);
    const card = page.find((x) => x.id === "the draft eBL to check");
    expect(card?.shown).toBe(true);
    // (the card is the draft, named as the eBL; under the lead that says to check it, the page says its heading once)
    const model = (card!.card as { title: { en: string; ru: string } }).title;
    expect([model.en, model.ru]).toEqual(["The draft eBL", "Проект электронного коносамента"]);
    expect(card!.title).toBeUndefined();
    for (const l of ["en", "ru"] as const) { expect(model[l]).not.toMatch(/bill of lading$|^Check|^Проверьте/); expect(card!.line![l]).not.toContain(st.orgs[line].short[l]); }
    expect(twice).toEqual([]);
  });
});

describe("the credit's bank before anything is presented to it (D472, run L12 on Test)", () => {
  it("its lead leaves how the documents reach it to the card that lists them", () => {
    setEnv({ sandbox: true, fabricate: false });
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
      codes: ["6302600000"], share: true, broker: "tpartner", payment: "lc", billKind: "paper" }) as never) as string;
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA")!.key, pdf("pi"), "link", undefined, { number: "PI-1", date: AT.slice(0, 10), currency: "USD", total: 30000 } as never);
    COMMANDS.shareWithBank(st, imp, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" }, [], [item(id, "LC")!.key]);
    const bank = file(id).bank!;
    st.orgs[bank].verified = "verified";
    const desk = { org: bank, person: Object.values(st.people).find((p) => p.org === bank)!.id };
    FORM.submitDocument(st, desk, id, item(id, "LC")!.key, pdf("lc"), "link", undefined, { number: "STB-ILC-12", currency: "USD", total: 30000, calls: ["INV", "BL"] } as never);
    const { lead, page, twice } = bankPage(id, bank);
    const card = page.find((x) => x.id === "the documents coming to the bank");
    expect(card?.shown).toBe(true);
    expect(card!.line!.en).toMatch(/^0 of 2 in\. .+ documents reach you as each comes in\. With the last, they are presented to you/);
    expect(lead.body?.en ?? "").not.toMatch(/presented|as each comes in/);
    expect(twice).toEqual([]);
  });
});

describe("the credit's bank's page, each stage", () => {
  it("its lead and its sets card say each thing once, from the presentation to the release (run L1 on Test)", () => {
    setEnv({ sandbox: true, fabricate: false });
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
      codes: ["6302600000"], share: true, broker: "tpartner", payment: "lc", billKind: "paper" }) as never) as string;
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA")!.key, pdf("pi"), "link", undefined, { number: "PI-1", date: AT.slice(0, 10), currency: "USD", total: 30000 } as never);
    COMMANDS.shareWithBank(st, imp, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" }, [], [item(id, "LC")!.key]);
    const bank = file(id).bank!;
    st.orgs[bank].verified = "verified";
    const desk = { org: bank, person: Object.values(st.people).find((p) => p.org === bank)!.id };
    FORM.submitDocument(st, desk, id, item(id, "LC")!.key, pdf("lc"), "link", undefined, { number: "STB-ILC-12", currency: "USD", total: 30000, calls: ["INV", "BL"] } as never);
    const line = { desc: { en: "Cotton towels" }, hs: "6302600000", origin: "IN", qty: 1000, unit: "pcs", unitPrice: 30, value: 30000, packages: 100, netKg: 900, grossKg: 1000 };
    FORM.submitDocument(st, supplier, id, item(id, "INV")!.key, pdf("inv"), "link", undefined, { number: "INV-1", date: AT.slice(0, 10), currency: "USD", total: 30000, incoterm: "CFR Saint Petersburg",
      marks: "GULF / RUSSIA / 1-100", lines: [line] } as never);
    for (const i of file(id).checklist.filter((x) => isOpen(x) && x.owner === "ningbo" && !x.doc))
      FORM.submitDocument(st, supplier, id, i.key, pdf(i.type), "link", { dates: { etd, eta } } as never, { number: `${i.type}-1`, date: AT.slice(0, 10), currency: "USD", total: 30000, ...(i.type === "BL" || i.type === "SWB" ? { consignee: "gorizont" } : {}) } as never);
    file(id).checks = file(id).checks.filter((c) => c.state !== "fail");
    if (!(st.bankSets ?? []).some((x) => x.shipment === id && x.presentedAt)) COMMANDS.presentAsTheyAre(st, supplier, id);
    const seen: string[] = [];
    const look = (when: string) => {
      const { page, twice } = bankPage(id, bank);
      expect(page.find((x) => x.id === "the sets at the bank")?.shown, when).toBe(true);
      seen.push(when);
      expect(twice, when).toEqual([]);
    };
    look("presented, the originals to come");
    const set = (st.bankSets ?? []).find((x) => x.shipment === id && x.presentedAt)!.id;
    COMMANDS.sendSetOriginals(st, supplier, id, set, "DHL Express", "1234567890");
    look("originals sent");
    COMMANDS.receiveOriginals(st, desk, id, set, "STB-RCV-1");
    look("originals received");
    for (const [kind, ref] of [["complying", "STB-EX-1"], ["released", "STB-REL-1"]] as const) {
      COMMANDS.recordBankAct(st, desk, id, set, kind, ref);
      look(kind);
    }
    expect(seen).toContain("released");
    // (its part done, the lead says so; the release, its reference and day, are on its set's row: D446)
    const { lead, page } = bankPage(id, bank);
    expect(lead.title.en).toBe("Your part on this file is done");
    expect(pageSeen(page, "en").find((x) => x.where === "the sets at the bank: 1")?.lines[0]).toMatch(/Documents released to the importer/);
  });
});

describe("the credit's bank's page once it refused and returned the documents (run 355)", () => {
  it("its lead says what may still come, never the act its set's row says (D470), and the importer's page says each thing once", () => {
    setEnv({ sandbox: true, fabricate: false });
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
      codes: ["6302600000"], share: true, broker: "tpartner", payment: "lc", billKind: "swb" }) as never) as string;
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA")!.key, pdf("pi"), "link", undefined, { number: "PI-1", date: AT.slice(0, 10), currency: "USD", total: 30000 } as never);
    COMMANDS.shareWithBank(st, imp, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" }, [], [item(id, "LC")!.key]);
    const bank = file(id).bank!;
    st.orgs[bank].verified = "verified";
    const desk = { org: bank, person: Object.values(st.people).find((p) => p.org === bank)!.id };
    FORM.submitDocument(st, desk, id, item(id, "LC")!.key, pdf("lc"), "link", undefined, { number: "STB-ILC-13", currency: "USD", total: 30000, calls: ["INV", "BL"] } as never);
    const line = { desc: { en: "Cotton towels" }, hs: "6302600000", origin: "IN", qty: 1000, unit: "pcs", unitPrice: 30, value: 30000, packages: 100, netKg: 900, grossKg: 1000 };
    FORM.submitDocument(st, supplier, id, item(id, "INV")!.key, pdf("inv"), "link", undefined, { number: "INV-1", date: AT.slice(0, 10), currency: "USD", total: 30000, incoterm: "CFR Saint Petersburg",
      marks: "GULF / RUSSIA / 1-100", lines: [line] } as never);
    for (const i of file(id).checklist.filter((x) => isOpen(x) && x.owner === "ningbo" && !x.doc))
      FORM.submitDocument(st, supplier, id, i.key, pdf(i.type), "link", { dates: { etd, eta } } as never, { number: `${i.type}-1`, date: AT.slice(0, 10), currency: "USD", total: 30000, ...(i.type === "BL" || i.type === "SWB" ? { consignee: "gorizont" } : {}) } as never);
    file(id).checks = file(id).checks.filter((c) => c.state !== "fail");
    if (!(st.bankSets ?? []).some((x) => x.shipment === id && x.presentedAt)) COMMANDS.presentAsTheyAre(st, supplier, id);
    const set = (st.bankSets ?? []).find((x) => x.shipment === id && x.presentedAt)!.id;
    if (!(st.bankSets ?? []).find((x) => x.id === set)!.received) { COMMANDS.sendSetOriginals(st, supplier, id, set, "DHL Express", "1234567890"); COMMANDS.receiveOriginals(st, desk, id, set, "STB-RCV-2"); }
    COMMANDS.recordBankAct(st, desk, id, set, "discrepant", "STB-D-1", "Invoice description differs from the credit", [], { disposal: "returning" });
    // (the importer's page, said once in each language: text-props.test.ts holds its Arabic step, D469)
    const vi = viewFor(st, "gorizont"), si = vi.shipments.find((x) => x.id === id)!;
    const mi = { ws: "trade", org: vi.orgs.gorizont, person: vi.people["p-sokolova"], actor: imp, admin: true, licensed: true, st: vi } as unknown as Parameters<typeof planBi>[1];
    const li = planBi(si, mi, Date.parse(AT)), pi = partyFilePage(vi, si, "gorizont", imp, li, Date.parse(AT));
    for (const lang of ["en"] as const) expect(saidTwiceOnPage(pageSeen(pi, lang), pageNames(st, si), pageThings(si)), lang).toBeUndefined();
    COMMANDS.recordBankAct(st, desk, id, set, "returned", "STB-R-1");
    const { lead, page, twice } = bankPage(id, bank);
    expect(pageSeen(page, "en").find((x) => x.where === "the sets at the bank: 1")?.lines[0]).toMatch(/Documents returned to the presenter · STB-R-1/);
    expect(lead.title.en).not.toMatch(/returned/i);
    expect(`${lead.title.en} ${lead.body.en}`).toMatch(/may present corrected documents/);
    expect(twice).toEqual([]);
  });
});

describe("the supplier's page with a document to correct", () => {
  it("the reason is said once: on the document's row, the lead saying what to do (run L4 on Test)", () => {
    setEnv({ sandbox: true, fabricate: false });
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
      codes: ["7323930000"], share: true, broker: "tpartner", payment: "open", billKind: "swb" }) as never) as string;
    if (item(id, "PROFORMA")) FORM.submitDocument(st, supplier, id, item(id, "PROFORMA")!.key, pdf("pi"), "link", undefined, { number: "PI-1", date: AT.slice(0, 10), currency: "USD", total: 30900 } as never);
    const lines = [{ desc: { en: "Cooking pot set" }, hs: "7323930000", origin: "CN", qty: 1200, unit: "sets", unitPrice: 14.5, value: 17400, packages: 200, netKg: 4800, grossKg: 5300 },
      { desc: { en: "Frying pan" }, hs: "7323930000", origin: "CN", qty: 2000, unit: "pcs", unitPrice: 6.8, value: 16300, packages: 120, netKg: 2600, grossKg: 2900 }];
    FORM.submitDocument(st, supplier, id, item(id, "INV")!.key, pdf("inv"), "link", undefined, { number: "INV-1", date: AT.slice(0, 10), currency: "USD", total: 33700, incoterm: "CFR Saint Petersburg",
      marks: "GULF / RUSSIA / 1-320", lines } as never);
    expect(item(id, "INV")!.state).toBe("needs_correction");
    const v = viewFor(st, "ningbo"), s = v.shipments.find((x) => x.id === id)!;
    const me = { ws: "trade", org: v.orgs.ningbo, person: v.people["p-chen"], actor: supplier, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planBi>[1];
    const lead = planBi(s, me, Date.parse(AT));
    const page = partyFilePage(v, s, "ningbo", supplier, lead, Date.parse(AT));
    // (the row says why, as the screen draws it under the document; the lead says what to do: D447)
    const row = pageSeen(page, "en").find((x) => x.heading === "Commercial invoice" && x.where.startsWith("what it is asked for"));
    expect(row?.lines.some((l) => /2,000 × 6\.8 is 13,600/.test(l))).toBe(true);
    expect(lead.body.en).not.toMatch(/13,600/);
    // (and the importer's file, where the supplier's step lists the invoice)
    const vi = viewFor(st, "gorizont"), si = vi.shipments.find((x) => x.id === id)!;
    const mi = { ws: "trade", org: vi.orgs.gorizont, person: vi.people["p-sokolova"], actor: imp, admin: true, licensed: true, st: vi } as unknown as Parameters<typeof planBi>[1];
    const li = planBi(si, mi, Date.parse(AT)), pi = partyFilePage(vi, si, "gorizont", imp, li, Date.parse(AT));
    for (const lang of ["en"] as const) expect(saidTwiceOnPage(pageSeen(pi, lang), pageNames(st, si), pageThings(si))).toBeUndefined();
    for (const lang of ["en"] as const) expect(saidTwiceOnPage(pageSeen(page, lang), pageNames(st, s), pageThings(s))).toBeUndefined();
  });
});
