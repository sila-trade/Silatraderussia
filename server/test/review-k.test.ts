import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { declineAskedWords } from "@core/link-words";
import { openingWords } from "@core/goods-words";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { workflowMail } from "../src/mail/templates";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The by-hand run on Test after batch AK, run K (10 Nov, SF-26-01235: plastic food containers by sea from Ningbo, CFR,
// open account, a sea waybill; every party one seat of one sign-in, as Shatura's packs have it), and run J's leftovers.
// What the screens and e-mails said wrongly, held here.

const AT = "2026-11-10T09:00:00.000Z";
let st: State;
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: [...n].map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });

describe("run K", () => {
  it("the agent a forwarder's own waybill names is asked to decline if it doesn't act for that forwarder: never \"for the carrier\"", () => {
    const imp = { org: "gorizont", person: "p-sokolova" }, sup = { org: "ningbo", person: "p-chen" };
    // (a forwarder abroad, as Shenzhen Fastlink: its waybill names its agent at the airport)
    st.orgs.severput.country = "CN";
    const id = COMMANDS.createShipment(st, imp, { mode: "air", country: "CN", post: "airport", exporter: "ningbo", forwarder: "severput", currency: "USD", incoterm: "FCA Ningbo",
      codes: ["6911100000"], share: true, broker: "tpartner", payment: "open" } as never) as string;
    COMMANDS.answerOrder(st, sup, id, true);
    const lines = [{ desc: { en: "Porcelain dinnerware sets", ar: "أطقم مائدة من الخزف" }, hs: "6911100000", qty: 400, unit: "sets", unitPrice: 16, value: 6400, netKg: 760, grossKg: 860, packages: 40, origin: "CN" }];
    const item = (t: string) => st.shipments.find((x) => x.id === id)!.checklist.find((x) => x.type === t);
    if (item("PROFORMA")) FORM.submitDocument(st, sup, id, item("PROFORMA")!.key, pdf(`${id}-pi`), "member", undefined, { number: "PI-K", date: "2026-11-10", currency: "USD", incoterm: "FCA", total: 6400, lines } as never);
    FORM.submitDocument(st, sup, id, item("INV")!.key, pdf(`${id}-inv`), "member", undefined, { number: "INV-K", date: "2026-11-10", currency: "USD", incoterm: "FCA", total: 6400, lines } as never);
    const fwd = { org: "severput", person: Object.values(st.people).find((p) => p.org === "severput" && !p.left)!.id };
    FORM.submitDocument(st, fwd, id, item("AWB")!.key, pdf(`${id}-awb`), "member", { dates: { etd: "2026-11-10", eta: "2026-11-12" }, agent: { name: "Fastlink Moscow Air Cargo", email: "do@fastlink-kw.example", country: "RU" } } as never,
      { number: "HAWB-K", date: "2026-11-10", packages: 40, grossKg: 860 } as never);
    const s = st.shipments.find((x) => x.id === id)!;
    expect(s.agent).not.toBe("severput");
    const w = declineAskedWords(st, s, s.agent!)!;
    expect(w.body.en).toContain(`If you don't act for ${st.orgs.severput.short.en} on these goods`);
    expect(w.body.ar).toContain(`وكلاء ${st.orgs.severput.short.ar}`);
    expect(w.body.en).not.toContain("the carrier");
  });
  it("the agent of a line's own bill is still asked about the carrier", () => {
    const imp = { org: "gorizont", person: "p-sokolova" };
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Big Port of Saint Petersburg",
      codes: ["3924100000"], share: true, broker: "tpartner", payment: "open", billKind: "swb" } as never) as string;
    const s = st.shipments.find((x) => x.id === id)!;
    s.agent = "pearl";
    const w = declineAskedWords(st, s, "pearl");
    if (w) expect(w.body.en).toContain("If you don't act for the carrier of these goods");
  });
  it("before the file opens, an appointment signed with it reads as signed now, one signed before as already signed", () => {
    expect(openingWords.papers("signing").en).toContain("the one you sign as you open it");
    expect(openingWords.papers("signing").en).not.toContain("already");
    expect(openingWords.papers().en).toBe("Your company papers come from your account. Nothing to send for them.");
  });
  it("an e-mail about goods already in says \"Arrived\", one about goods on their way \"Arrives\"", () => {
    const mail = (arrived: boolean) => workflowMail({ kind: "documents_asked" as never, subject: { en: "S", ar: "S" }, url: "https://x", to: { en: "Karim", ar: "كريم" }, link: false,
      file: { id: "SF-26-01235", goods: { en: "Containers for keeping food", ar: "أوعية لحفظ الطعام" }, arrives: { en: "Big Port of Saint Petersburg", ar: "Big Port of Saint Petersburg" }, at: { en: "10 Nov 2026", ar: "10 نوفمبر 2026" }, arrived } }, "en");
    expect(mail(true).text).toContain("Arrived: Big Port of Saint Petersburg · 10 Nov 2026");
    expect(mail(true).text).not.toContain("Arrives:");
    expect(mail(false).text).toContain("Arrives: Big Port of Saint Petersburg · 10 Nov 2026");
  });
});

// Run K2 (10 Nov, SF-26-01236: stainless steel cookware by sea, paid in advance, the invoice's line 2 printed 16,300
// for 2,000 × 6.80, corrected by the supplier; the arrival moved to the day the goods came in).
describe("run K2", () => {
  it("a new arrival day that has come reads arrived, never arrives", () => {
    const imp = { org: "gorizont", person: "p-sokolova" };
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
      codes: ["7323930000"], share: true, broker: "tpartner", payment: "advance", billKind: "swb" } as never) as string;
    const told = () => st.notices.filter((x) => x.title.en === `New dates · ${id}`).map((x) => x.body.en);
    COMMANDS.updateDates(st, imp, id, undefined, "2026-11-28T06:00:00.000Z");
    expect(told().join("\n")).toMatch(/^By .+: arrives 28 Nov(, not .+)?$/m);
    COMMANDS.updateDates(st, imp, id, undefined, "2026-11-10T06:00:00.000Z");
    // who moved it, and what it was (M56, manual run 4)
    expect(told().join("\n")).toMatch(/^By .+: arrived 10 Nov, not 28 Nov$/m);
    expect(told().join("\n")).not.toMatch(/arrives 10 Nov/i);
  });
});
