import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { creditOf, payByOf } from "@core/bank";
import { amendmentCard } from "@core/bank-card";
import { canAnswerAmendment } from "@core/policy";
import { reusedHere } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { filingLeftOut } from "@core/filing";
import { planFor } from "@core/plan";
import { stepsOf } from "@core/process";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The owner's answers of 31 October to the questions from the runs of 30 October, each as practice runs it: the order
// before the proforma (2), the latest shipment date on the supplier's banner (5), a document used on another file
// replaced rather than corrected (9), what the filing package leaves out (10), the bank correcting its own upload of an
// amendment (12), a bank's request with a past day kept and flagged (15).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, supplier = { org: "ningbo", person: "p-chen" };
let st: State, now = Date.parse(AT);
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t && !i.part && !i.question)!;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const open = (more: Record<string, unknown> = {}) => COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD",
  incoterm: "CFR Saint Petersburg", codes: ["6907211000"], share: true, broker: "tpartner", payment: "open", billKind: "paper", etd: "2026-10-10", eta: "2026-10-30", ...more } as never) as string;
const words = { L: (x: { en: string }) => x.en, lang: "en" as const, tx: (en: string) => en };
const planOf = (org: string, id: string) => {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
  const me = { ws: o.kind === "broker" ? "broker" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
  return planFor(s, me, now, words as never)!;
};
const bankOn = (id: string) => {
  COMMANDS.shareWithBank(st, imp, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" }, [], [item(id, "LC").key]);
  const bank = file(id).bank!;
  return { bank, desk: { org: bank, person: Object.values(st.people).find((p) => p.org === bank)!.id } };
};
const lamp = { hs: "6907211000", desc: { en: "LED lamps", ar: "مصابيح" }, qty: 1000, unit: "pcs", unitPrice: 9, value: 9000, origin: "CN", packages: 50, netKg: 500, grossKg: 560 };

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); now = Date.parse(AT); setEnv({ fabricate: false, now: () => now }); st = seed(AT); });

describe("2. the purchase order comes first: the supplier accepts it, then sends its proforma (TRADE-FLOWS S2–S3)", () => {
  it("is the file's first step, under way until the supplier accepts it, and the importer waits for that", () => {
    const id = open();
    COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-orlov" }, id);
    COMMANDS.appointBroker(st, imp, "tpartner", true, id);
    // (the broker's appointment, signed as the file opened, is done before it: finished steps lead)
    const steps = stepsOf(file(id), now, true, st.bankSets ?? [], st.docs), keys = steps.map((x) => x.key);
    expect(steps.find((x) => x.state !== "done")).toMatchObject({ key: "order", who: ["ningbo"], state: "now" });
    expect(keys.indexOf("order")).toBeLessThan(keys.indexOf("proforma"));
    expect(stepsOf(file(open()), now, true, st.bankSets ?? [], st.docs)[0].key).toBe("order");
    const p = planOf("gorizont", id);
    expect(p.title).toMatch(/^Waiting for .+ to accept your order$/);
    expect(p.body).toMatch(/^Once it accepts, it sends the proforma invoice\. /);
    COMMANDS.answerOrder(st, supplier, id, true);
    expect(stepsOf(file(id), now, true, st.bankSets ?? [], st.docs).find((x) => x.key === "order")?.state).toBe("done");
    expect(planOf("gorizont", id).title).toMatch(/^Waiting for /);
  });

  it("taken as accepted with the supplier's first document", () => {
    const id = open();
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA").key, pdf("pi"), "link", undefined, { number: "PI-1", currency: "USD", lines: [{ ...lamp } as never] } as never);
    expect(stepsOf(file(id), now, true, st.bankSets ?? [], st.docs).find((x) => x.key === "order")?.state).toBe("done");
  });
});

describe("5. the supplier's banner under a credit names its latest shipment date before it ships (UCP 600 Art. 29(c))", () => {
  // (before it ships, only the credit's own days: its latest shipment date and its expiry. The last day to present runs
  // from the transport document's date, and isn't worked out from the day the file plans to ship: the owner, 15 November)
  it("ship by, and the credit's expiry; no day to present before the goods ship", () => {
    setEnv({ sandbox: true, fabricate: false, now: () => now });
    const id = open({ payment: "lc", incoterm: "CIF Saint Petersburg" });
    const { bank, desk } = bankOn(id);
    st.orgs[bank].verified = "verified";
    COMMANDS.answerOrder(st, supplier, id, true);
    FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc"), "link", undefined, { number: "STB-ILC-5", currency: "USD", total: 9000, latestShipment: "2026-10-20", validUntil: "2026-11-30" } as never);
    const body = planOf("ningbo", id).body;
    expect(body).toMatch(/Under credit STB-ILC-5, ship by 20 Oct 2026\. It expires on 30 Nov 2026\./);
    expect(body).not.toMatch(/present the documents by/);
  });
});

describe("9. a document already on another file is replaced by the one issued for this shipment, never corrected", () => {
  it("the supplier is asked for the one for this shipment; the importer still sees the check, customs the fact", () => {
    const one = open();
    now += 3_600_000; setEnv({ fabricate: false, now: () => now });
    const two = open();
    for (const id of [one, two]) FORM.submitDocument(st, supplier, id, item(id, "INV").key, pdf(`inv-${id}`), "link", undefined,
      { number: "NB-INV-77", currency: "USD", incoterm: "CFR Saint Petersburg", marks: "GULF / RUSSIA", lines: [{ ...lamp } as never] } as never);
    const c = file(two).checks.find((x) => x.key === "duplicate");
    expect(c?.state).toBe("fail");
    expect(c?.reused).toEqual([item(two, "INV").doc]);
    expect(reusedHere(file(two), item(two, "INV"))).toBe(true);
    expect(item(two, "INV").state).toBe("needs_correction");
    const p = planOf("ningbo", two);
    expect(p.title).toMatch(/^Send .+ issued for this shipment$/);
    expect(p.body).toMatch(/A document is issued for one shipment only, so send the one issued for this shipment\. The one you sent stays on the record\./);
  });
});

describe("10. the filing package says what its report leaves out", () => {
  it("a check not passed on a document the package doesn't carry is named with that document", () => {
    const id = open();
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA").key, pdf("pi"), "link", undefined, { number: "PI-1", currency: "USD", lines: [{ ...lamp } as never] } as never);
    const pf = item(id, "PROFORMA").doc!;
    file(id).checks.push({ key: "x-proforma", label: { en: "Something on the proforma", ar: "" }, state: "fail", detail: { en: "", ar: "" }, docs: [pf] });
    expect(filingLeftOut(st, file(id))).toEqual([expect.objectContaining({ label: expect.objectContaining({ en: "Something on the proforma" }), state: "fail", docs: expect.objectContaining({ en: "Proforma invoice" }) })]);
    // a passed one left out misleads no one
    file(id).checks.at(-1)!.state = "pass";
    expect(filingLeftOut(st, file(id))).toEqual([]);
  });
});

describe("12. the bank corrects its own upload of an amendment the beneficiary hasn't answered (same exchange logic)", () => {
  it("the same amendment sent again replaces the upload; a new one still waits for the answer (UCP 600 Art. 10)", () => {
    setEnv({ sandbox: true, fabricate: false, now: () => now });
    const id = open({ payment: "lc", incoterm: "CIF Saint Petersburg" });
    const { bank, desk } = bankOn(id);
    st.orgs[bank].verified = "verified";
    FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc"), "link", undefined, { number: "STB-ILC-6", currency: "USD", total: 46080 } as never);
    // entered wrongly: the increase taken as the amount
    FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc2"), "link", undefined, { number: "STB-ILC-6", currency: "USD", total: 720, amendment: "1" } as never);
    // a new amendment while it waits: refused
    expect(() => FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc3"), "link", undefined, { number: "STB-ILC-6", currency: "USD", total: 46800, amendment: "2" } as never))
      .toThrow(expect.objectContaining({ code: "amendment_open" }));
    // the same amendment again, as its paper says: taken, still pending, the first upload on the record
    const was = item(id, "LC").doc!;
    FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc4"), "link", undefined, { number: "STB-ILC-6", currency: "USD", total: 46800, amendment: "1" } as never);
    const now1 = st.docs[item(id, "LC").doc!];
    expect(now1.amendment).toEqual({ no: "1", state: "pending" });
    expect(now1.supersedes).toBe(was);
    expect(file(id).events.some((e) => /corrected its upload of amendment 1/.test(e.action.en))).toBe(true);
    expect(creditOf(st, file(id))?.amount).toBe(46080);
    // the supplier answers it as corrected: the first upload is no longer its to answer (D439)
    expect(amendmentCard(st, file(id), supplier)?.doc?.id).toBe(now1.id);
    expect(canAnswerAmendment(st, file(id), supplier, was)).toBe(false);
    expect(() => COMMANDS.answerAmendment(st, supplier, id, was, true)).toThrow();
    COMMANDS.answerAmendment(st, supplier, id, now1.id, true);
    expect(creditOf(st, file(id))?.amount).toBe(46800);
  });
});

describe("15. a bank's request with a day already past is kept as printed and said as passed", () => {
  it("in words", () => {
    expect(payByOf("2026-09-25T00:00:00.000Z").en).toMatch(/^ by 25 \S+ 2026, already passed$/);
    expect(payByOf("2026-10-20T00:00:00.000Z").en).not.toMatch(/passed/);
    expect(payByOf(undefined).en).toBe("");
  });
});
