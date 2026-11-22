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

// When a file reaches customs and the agencies. The importer's consent is given at opening; the file reaches the post
// with the supplier's invoice and packing list, and each agency whose goods it is when the goods ship, its documents are
// all in and checked, or its days before arrival come (desk-timing.test.ts). Until then no desk lists it and nobody
// there is told. And goods re-exported from a GCC state (Spanish salmon from Dammam) are not a
// GCC origin claim: no GCC certificate is asked for, and the certificate the Dammam chamber issues for them passes. (Goods
// of Spanish origin need no certificate at all, the invoice stating the origin, Customs Instruction 43/2024: the
// importer asks for one where these tests send it.)

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gulf", person: "p-fatima" }, supplier = { org: "ningbo", person: "p-chen" };
const SALMON = { mode: "sea" as const, country: "ES", from: "SA", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Big Port of Saint Petersburg", codes: ["030311000000"], payment: "open" as const, billKind: "swb" as const };
let st: State;
// the broker takes on the shipment its client asked it to clear
const take = (id: string) => { const s = st.shipments.find((x) => x.id === id)!; if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, { org: s.awaitingBroker, person: Object.values(st.people).find((p) => p.org === s.awaitingBroker && !p.left)!.id }, id); return id; };
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const seat = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org)!.id });
const line = { desc: { en: "Sockeye salmon (red salmon), frozen", ar: "سلمون أحمر مجمد" }, hs: "030311000000", qty: 2000, unit: "kg", unitPrice: 10, value: 20000, origin: "ES", packages: 200, netKg: 2000, grossKg: 2160 };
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
    const id = take(COMMANDS.createShipment(st, imp, { ...SALMON, share: true, broker: "mirqab" }) as string);
    expect(file(id).customs.shared).toBe(true);
    expect(atCustoms(file(id))).toBe(false);
    expect(customsSees(st, seat("kgac"), file(id))).toBe(false);
    expect(agencySees(st, seat("pafn"), file(id))).toBe(false);
    const fresh = st.notices.slice(0, st.notices.length - notices).concat();
    expect(fresh.filter((n) => n.ws === "customs" || n.ws === "agency")).toHaveLength(0);
    expect(st.mails.slice(0, st.mails.length - mails).filter((m) => m.to === "kgac" || m.to === "pafn")).toHaveLength(0);
  });

  it("before the supplier's invoice and packing list, nothing goes to customs or the agencies, by hand or automatically", () => {
    const id = take(COMMANDS.createShipment(st, imp, { ...SALMON, share: true, broker: "mirqab" }) as string);
    askCoo(id);
    send(id, "COO", { issuedIn: "SA", issuingBody: "Asharqia Chamber", form: "general", lines: [{ ...line, hs: "030311" }] });
    expect(invoiceIn(file(id))).toBe(false);
    expect(releaseTargets(st, imp, file(id))).not.toContain("kgac");
    expect(toRelease(st, file(id)).flatMap((x) => x.to)).not.toContain("kgac");
    const coo = file(id).checklist.find((i) => i.type === "COO")!.doc!;
    expect(() => COMMANDS.releaseDocuments(st, imp, id, ["kgac"], [coo])).toThrow(/with the supplier's invoice and packing list/);
    // the invoice alone isn't the commercial set
    send(id, "INV", { currency: "USD", incoterm: "CIF Big Port of Saint Petersburg", total: 20000, lines: [line] });
    expect(() => COMMANDS.releaseDocuments(st, imp, id, ["kgac"], [coo])).toThrow(/with the supplier's invoice and packing list/);
    expect(atCustoms(file(id))).toBe(false);
  });

  it("the invoice and packing list sent on reach the post, the shipped goods the food agency, with one notice each; later documents add none", () => {
    // (agencies on Sila: a later stage, off in the MVP)
    setEnv({ agencies: true, afterFiling: true });
    const id = take(COMMANDS.createShipment(st, imp, { ...SALMON, share: true, broker: "mirqab" }) as string);
    send(id, "INV", { currency: "USD", incoterm: "CIF Big Port of Saint Petersburg", total: 20000, lines: [line] });
    send(id, "PL", { lines: [{ ...line, batch: "ES-VGO-2609-041", produced: "2026-09-18", expires: "2028-09-17" }] });
    expect(invoiceIn(file(id))).toBe(true);
    const plan = toRelease(st, file(id));
    expect(plan.flatMap((x) => x.to)).toContain("kgac");
    expect(plan.flatMap((x) => x.to)).not.toContain("pafn");
    const notices = st.notices.length;
    COMMANDS.setDistribution(st, imp, id, true);
    expect(atCustoms(file(id))).toBe(true);
    expect(atAgency(file(id), "pafn")).toBe(false);
    expect(customsSees(st, seat("kgac"), file(id))).toBe(true);
    // the sea waybill: the goods shipped, and the food agency gets the file
    send(id, "BL", {});
    expect(atAgency(file(id), "pafn")).toBe(true);
    expect(agencySees(st, seat("pafn"), file(id))).toBe(true);
    const fresh = () => st.notices.slice(0, st.notices.length - notices);
    expect(fresh().filter((n) => n.org === "kgac").map((n) => n.title.en)).toEqual(["New file sent in"]);
    expect(fresh().filter((n) => n.org === "pafn").map((n) => n.title.en)).toEqual([expect.stringMatching(/^New file for you/)]);
    askCoo(id);
    const after = st.notices.length;
    send(id, "COO", { issuedIn: "SA", issuingBody: "Asharqia Chamber", form: "general", legalised: true, lines: [{ ...line, hs: "030311" }] });
    expect(st.notices.slice(0, st.notices.length - after).filter((n) => n.org === "kgac" || n.org === "pafn")).toHaveLength(0);
  });

  it("customs and the agencies are never e-mailed about a file: it is on their desk; only the officer who asked hears the answer", () => {
    // (agencies on Sila: a later stage, off in the MVP)
    setEnv({ agencies: true, afterFiling: true });
    const id = take(COMMANDS.createShipment(st, imp, { ...SALMON, share: true, broker: "mirqab", eta: new Date(Date.parse(nowIso()) + 2 * 864e5).toISOString().slice(0, 10) }) as string);
    for (const p of ["p-noura", "p-enezi", "p-fahad", "p-dana", "p-ahmad"]) COMMANDS.setDigest(st, { org: st.people[p].org, person: p }, true);
    COMMANDS.setPostConfig(st, { org: "kgac", person: "p-fahad" }, "spb", { notice: 5 });
    const mails = st.mails.length;
    send(id, "INV", { currency: "USD", incoterm: "CIF Big Port of Saint Petersburg", total: 20000, lines: [line] });
    send(id, "PL", { lines: [{ ...line, batch: "ES-VGO-2609-041", produced: "2026-09-18", expires: "2028-09-17" }] });
    // (arriving in two days: within the food agency's five, so it gets the file now)
    COMMANDS.setDistribution(st, imp, id, true);
    expect(atCustoms(file(id)) && atAgency(file(id), "pafn")).toBe(true);
    const gov = () => st.mails.slice(0, st.mails.length - mails).filter((m) => m.to === "kgac" || m.to === "pafn");
    expect(gov()).toHaveLength(0);
    expect(st.notices.filter((n) => (n.org === "kgac" || n.org === "pafn") && n.href.includes(id)).every((n) => n.desk)).toBe(true);
    // the day's e-mail: the head's count of files arriving within the post's notice, never the file itself
    COMMANDS.sendDigests(st, { org: "sila", person: "p-mariam" });
    expect(gov().flatMap((m) => [m.subject.en, ...(m.lines ?? []).map((l) => l.en)]).join(" | ")).not.toContain(id);
    expect(gov().some((m) => m.person === "p-fahad" && (m.lines ?? []).some((l) => /arriving at Big Port of Saint Petersburg/.test(l.en)))).toBe(true);
    // the question's answer goes to the one officer who asked, at customs and at the food authority
    const before = st.mails.length;
    COMMANDS.askQuestion(st, { org: "kgac", person: "p-enezi" }, id, { en: "Which vessel carries it?", ar: "ما السفينة التي تنقلها؟" });
    COMMANDS.askQuestion(st, { org: "pafn", person: "p-ahmad" }, id, { en: "Which plant packed it?", ar: "أي مصنع عبّأها؟" });
    for (const q of file(id).customs.questions) COMMANDS.answerQuestion(st, imp, id, q.id, { en: "Answered", ar: "أُجيب" });
    const told = st.mails.slice(0, st.mails.length - before).filter((m) => m.to === "kgac" || m.to === "pafn");
    expect(told.map((m) => m.person).sort()).toEqual(["p-ahmad", "p-enezi"]);
  });

  it("re-exported goods from a GCC state are not a GCC origin claim", () => {
    const id = take(COMMANDS.createShipment(st, imp, { ...SALMON, share: true, broker: "mirqab" }) as string);
    expect(file(id).checklist.some((i) => i.rule === "O-COO-GCC")).toBe(false);
    send(id, "INV", { currency: "USD", incoterm: "CIF Big Port of Saint Petersburg", total: 20000, lines: [line] });
    askCoo(id);
    send(id, "COO", { issuedIn: "SA", issuingBody: "Asharqia Chamber", form: "general", legalised: true, lines: [{ ...line, hs: "030311" }] });
    expect(file(id).checklist.some((i) => i.rule === "O-COO-GCC")).toBe(false);
    expect(originClaim(st, file(id))).toBeUndefined();
    const origin = file(id).checks.find((c) => c.key === "origin")!;
    expect(origin.state).toBe("pass");
    expect(origin.detail?.en).toMatch(/Spain on the file, the invoice and the certificate .*shipped from Saudi Arabia/);
  });
});
