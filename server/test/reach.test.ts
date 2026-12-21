import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { originClaim } from "@core/engine";
import { nowIso, resetEnv, setEnv } from "@core/env";
import { agencySees, atAgency, atCustoms, customsSees, releaseTargets } from "@core/policy";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { invoiceIn, toRelease } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { rulesCoo } from "./coo";
import { withProducts } from "./products";

// When a file reaches customs and the agencies. The importer's consent is given at opening; the file reaches the post
// with the supplier's invoice and packing list, and each agency whose goods it is when the goods ship, its documents are
// all in and checked, or its days before arrival come (desk-timing.test.ts). Until then no desk lists it and nobody
// there is told. And goods re-exported from a EAEU state (Spanish salmon from Dammam) are not a
// CIS free-trade origin claim: no CT-1 certificate is asked for, and the certificate the Dammam chamber issues for them passes. (Goods
// of Spanish origin need no certificate at all, the invoice stating the origin, ТК ЕАЭС ст. 29, Решение Совета ЕЭК № 49
// п. 23: the
// importer asks for one where these tests send it.)

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, supplier = { org: "ningbo", person: "p-chen" };
// (Faroese salmon: an origin the food embargo doesn't name, law-bars.test.ts)
const SALMON = { mode: "sea" as const, country: "FO", from: "SA", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Big Port of Saint Petersburg", codes: ["0303110000"], payment: "open" as const, billKind: "swb" as const };
let st: State;
// the broker takes on the shipment its client asked it to clear
const take = (id: string) => { const s = st.shipments.find((x) => x.id === id)!; if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, { org: s.awaitingBroker, person: Object.values(st.people).find((p) => p.org === s.awaitingBroker && !p.left)!.id }, id); return id; };
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const seat = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org)!.id });
const line = { desc: { en: "Sockeye salmon (red salmon), frozen" }, hs: "0303110000", qty: 2000, unit: "kg", unitPrice: 10, value: 20000, origin: "FO", packages: 200, netKg: 2000, grossKg: 2160 };
const askCoo = (id: string) => rulesCoo(st, id);
const send = (id: string, type: string, entered: Record<string, unknown>) => {
  const it = file(id).checklist.find((i) => i.type === type)!;
  FORM.submitDocument(st, supplier, id, it.key, { name: `${type}.pdf`, size: 1000 }, "link", undefined, { number: `${type}-1`, date: "2026-10-01", ...entered });
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
// (the agencies' own acts, built for when they act on Sila: env.ts agenciesAct; the MVP has them view only)
beforeEach(() => { resetEnv(); setEnv({ agenciesAct: true }); st = seed(AT); });

describe("when a file reaches customs and the agencies", () => {
  it("consent at opening tells nobody: no desk lists the file, no officer or agency is notified", () => {
    const notices = st.notices.length, mails = st.mails.length;
    const id = take(COMMANDS.createShipment(st, imp, withProducts({ ...SALMON, share: true, broker: "tpartner" })) as string);
    expect(file(id).customs.shared).toBe(true);
    expect(atCustoms(file(id))).toBe(false);
    expect(customsSees(st, seat("fts"), file(id))).toBe(false);
    expect(agencySees(st, seat("rsn"), file(id))).toBe(false);
    const fresh = st.notices.slice(0, st.notices.length - notices).concat();
    expect(fresh.filter((n) => n.ws === "customs" || n.ws === "agency")).toHaveLength(0);
    expect(st.mails.slice(0, st.mails.length - mails).filter((m) => m.to === "fts" || m.to === "rsn")).toHaveLength(0);
  });

  it("before the supplier's invoice and packing list, nothing goes to customs or the agencies, by hand or automatically", () => {
    const id = take(COMMANDS.createShipment(st, imp, withProducts({ ...SALMON, share: true, broker: "tpartner" })) as string);
    askCoo(id);
    send(id, "COO", { issuedIn: "SA", issuingBody: "Asharqia Chamber", form: "general", lines: [{ ...line, hs: "030311" }] });
    expect(invoiceIn(file(id))).toBe(false);
    expect(releaseTargets(st, imp, file(id))).not.toContain("fts");
    expect(toRelease(st, file(id)).flatMap((x) => x.to)).not.toContain("fts");
    const coo = file(id).checklist.find((i) => i.type === "COO")!.doc!;
    expect(() => COMMANDS.releaseDocuments(st, imp, id, ["fts"], [coo])).toThrow(/with the supplier's invoice/);
    // the invoice alone isn't the commercial set
    send(id, "INV", { currency: "USD", incoterm: "CIF Big Port of Saint Petersburg", total: 20000, lines: [line] });
    expect(() => COMMANDS.releaseDocuments(st, imp, id, ["fts"], [coo])).toThrow(/with the supplier's invoice/);
    expect(atCustoms(file(id))).toBe(false);
  });

  it("the invoice and packing list sent on reach the post, the shipped goods the food agency, with one notice each; later documents add none", () => {
    // (agencies on Sila: a later stage, off in the MVP)
    setEnv({ agencies: true, afterFiling: true });
    const id = take(COMMANDS.createShipment(st, imp, withProducts({ ...SALMON, share: true, broker: "tpartner" })) as string);
    send(id, "INV", { currency: "USD", incoterm: "CIF Big Port of Saint Petersburg", total: 20000, lines: [line] });
    send(id, "PL", { lines: [{ ...line, batch: "ES-VGO-2609-041", produced: "2026-09-18", expires: "2028-09-17" }] });
    expect(invoiceIn(file(id))).toBe(true);
    const plan = toRelease(st, file(id));
    expect(plan.flatMap((x) => x.to)).toContain("fts");
    expect(plan.flatMap((x) => x.to)).not.toContain("rsn");
    const notices = st.notices.length;
    COMMANDS.setDistribution(st, imp, id, true);
    expect(atCustoms(file(id))).toBe(true);
    expect(atAgency(file(id), "rsn")).toBe(false);
    expect(customsSees(st, seat("fts"), file(id))).toBe(true);
    // the sea waybill: the goods shipped, and the food agency gets the file
    send(id, "BL", {});
    expect(atAgency(file(id), "rsn")).toBe(true);
    expect(agencySees(st, seat("rsn"), file(id))).toBe(true);
    const fresh = () => st.notices.slice(0, st.notices.length - notices);
    expect(fresh().filter((n) => n.org === "fts").map((n) => n.title.en)).toEqual(["New file sent in"]);
    expect(fresh().filter((n) => n.org === "rsn").map((n) => n.title.en)).toEqual([expect.stringMatching(/^New file for you/)]);
    askCoo(id);
    const after = st.notices.length;
    send(id, "COO", { issuedIn: "SA", issuingBody: "Asharqia Chamber", form: "general", legalised: true, lines: [{ ...line, hs: "030311" }] });
    expect(st.notices.slice(0, st.notices.length - after).filter((n) => n.org === "fts" || n.org === "rsn")).toHaveLength(0);
  });

  it("customs and the agencies are never e-mailed about a file: it is on their desk; only the officer who asked hears the answer", () => {
    // (agencies on Sila: a later stage, off in the MVP)
    setEnv({ agencies: true, afterFiling: true });
    const id = take(COMMANDS.createShipment(st, imp, withProducts({ ...SALMON, share: true, broker: "tpartner", eta: new Date(Date.parse(nowIso()) + 2 * 864e5).toISOString().slice(0, 10) })) as string);
    for (const p of ["p-ivanova", "p-vasiliev", "p-petrov", "p-belova", "p-pkuznetsov"]) COMMANDS.setDigest(st, { org: st.people[p].org, person: p }, true);
    COMMANDS.setPostConfig(st, { org: "fts", person: "p-petrov" }, "spb", { notice: 5 });
    const mails = st.mails.length;
    send(id, "INV", { currency: "USD", incoterm: "CIF Big Port of Saint Petersburg", total: 20000, lines: [line] });
    send(id, "PL", { lines: [{ ...line, batch: "ES-VGO-2609-041", produced: "2026-09-18", expires: "2028-09-17" }] });
    // (arriving in two days: within the food agency's five, so it gets the file now)
    COMMANDS.setDistribution(st, imp, id, true);
    expect(atCustoms(file(id)) && atAgency(file(id), "rsn")).toBe(true);
    const gov = () => st.mails.slice(0, st.mails.length - mails).filter((m) => m.to === "fts" || m.to === "rsn");
    expect(gov()).toHaveLength(0);
    expect(st.notices.filter((n) => (n.org === "fts" || n.org === "rsn") && n.href.includes(id)).every((n) => n.desk)).toBe(true);
    // the day's e-mail: the head's count of files arriving within the post's notice, never the file itself
    COMMANDS.sendDigests(st, { org: "sila", person: "p-grigorieva" });
    expect(gov().flatMap((m) => [m.subject.en, ...(m.lines ?? []).map((l) => l.en)]).join(" | ")).not.toContain(id);
    expect(gov().some((m) => m.person === "p-petrov" && (m.lines ?? []).some((l) => /arriving at Big Port of Saint Petersburg/.test(l.en)))).toBe(true);
    // the question's answer goes to the one officer who asked, at customs and at the food authority
    const before = st.mails.length;
    COMMANDS.askQuestion(st, { org: "fts", person: "p-vasiliev" }, id, { en: "Which vessel carries it?" });
    COMMANDS.askQuestion(st, { org: "rsn", person: "p-pkuznetsov" }, id, { en: "Which plant packed it?" });
    for (const q of file(id).customs.questions) COMMANDS.answerQuestion(st, imp, id, q.id, { en: "Answered" });
    // (on the officer's desk, and in the day's e-mail: the owner, 21 December)
    expect(st.mails.slice(0, st.mails.length - before).filter((m) => m.to === "fts" || m.to === "rsn")).toEqual([]);
    const told = st.notices.filter((n) => (n.org === "fts" || n.org === "rsn") && n.shipment === id && !!n.person);
    expect([...new Set(told.map((n) => n.person))].sort()).toEqual(["p-pkuznetsov", "p-vasiliev"]);
  });

  it("goods re-exported from another country are no claim to the tariff preference", () => {
    const id = take(COMMANDS.createShipment(st, imp, withProducts({ ...SALMON, share: true, broker: "tpartner" })) as string);
    expect(file(id).checklist.some((i) => i.rule === "O-COO-A")).toBe(false);
    send(id, "INV", { currency: "USD", incoterm: "CIF Big Port of Saint Petersburg", total: 20000, lines: [line] });
    askCoo(id);
    send(id, "COO", { issuedIn: "SA", issuingBody: "Asharqia Chamber", form: "general", legalised: true, lines: [{ ...line, hs: "030311" }] });
    expect(file(id).checklist.some((i) => i.rule === "O-COO-A")).toBe(false);
    expect(originClaim(st, file(id))).toBeUndefined();
    const origin = file(id).checks.find((c) => c.key === "origin")!;
    expect(origin.state).toBe("pass");
    expect(origin.detail?.en).toMatch(/Faroe Islands on the file, the invoice and the certificate .*shipped from Saudi Arabia/);
  });
});
