import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM, saleIn } from "./form";
import { standsCard } from "@core/customs-card";
import { resetEnv, setEnv } from "@core/env";
import { stepsOf } from "@core/process";
import { releasedDocWords } from "@core/link-words";
import { creditOf } from "@core/bank";
import { foldersOf } from "@core/inbox";
import { fmtDate } from "../../web/src/lib/format";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// The by-hand review on Test after batch AC (9 Nov, run A, SF-26-01225: open account by sea on a sea waybill, the
// importer sending each document on by hand). What the screens read wrongly, held here.

const AT = "2026-10-01T09:00:00.000Z", HOUR = 3_600_000;
const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" }, broker = { org: "tpartner", person: "p-orlov" };
let st: State, now = Date.parse(AT);
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t)!;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const send = (id: string, t: string, by = seller, extra: Record<string, unknown> = {}) =>
  FORM.submitDocument(st, by, id, item(id, t).key, pdf(`${t}-${id}`), "link", undefined, { number: `${t}-1`, currency: "USD", total: 18_400, ...extra });

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); now = Date.parse(AT); setEnv({ fabricate: false, sandbox: true, now: () => now }); st = seed(AT); });

const SHELVES = { hs: "9403202009", desc: { en: "Fixed steel shelving units for shops" }, qty: 400, unit: "PCE", unitPrice: 46, value: 18_400, origin: "CN", packages: 160, grossKg: 9600, netKg: 8960 };
/** Run A's file: shipping the day it opens, so the supplier's documents fall due before it accepts the order. */
function runA() {
  const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
    codes: [SHELVES.hs], share: false, broker: "tpartner", payment: "open", billKind: "swb", etd: "2026-10-01", eta: "2026-10-20" })) as string;
  COMMANDS.appointBroker(st, imp, "tpartner", true, id);
  COMMANDS.acceptShipment(st, broker, id);
  now += 6 * HOUR;
  COMMANDS.answerOrder(st, seller, id, true);
  now += HOUR;
  send(id, "PROFORMA");
  // (each line with its origin, packages and weights, and the marks: no packing list or certificate of origin asked)
  send(id, "INV", seller, { incoterm: "CFR Saint Petersburg", marks: "KHIMKI HOME / RUSSIA / 1-160", lines: [SHELVES] });
  return id;
}

describe("review after batch AC, run A", () => {
  it("to the broker as to the importer, the order comes before the supplier's documents (D312)", () => {
    const id = runA();
    const v = viewFor(st, "tpartner"), s = v.shipments.find((x) => x.id === id)!;
    // (the broker has the supplier's documents as they come in: the owner, 21 December 2026, R2-43)
    expect(s.checklist.filter((i) => i.type === "INV" && i.doc).every((i) => !!v.docs[i.doc!])).toBe(true);
    const keys = stepsOf(s, now, true, [], v.docs).map((x) => x.key);
    expect(keys.indexOf("order")).toBeGreaterThanOrEqual(0);
    expect(keys.indexOf("order")).toBeLessThan(keys.indexOf("supplier"));
    // and the importer, who holds them, reads the same order
    const mine = viewFor(st, "gorizont"), f = mine.shipments.find((x) => x.id === id)!;
    const own = stepsOf(f, now, true, [], mine.docs).map((x) => x.key);
    expect(own.indexOf("order")).toBeLessThan(own.indexOf("supplier"));
  });

  it("the loading reads the same day to the importer and to its broker, the day the goods went on board (run L3 on Test, D445)", () => {
    const id = runA();
    // (the waybill comes in days after the goods went on board on 1 October; the importer sends it on by hand later)
    now += 5 * 24 * HOUR;
    const t = file(id).checklist.find((i) => ["BL", "SWB"].includes(i.type))!.type;
    send(id, t, seller, { consignee: "gorizont", date: "2026-10-01" });
    const day = (org: string) => { const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id)!; return stepsOf(s, now, true, [], v.docs).find((x) => x.key === "shipping"); };
    const mine = day("gorizont"), theirs = day("tpartner");
    expect(mine?.state).toBe("done");
    expect(mine?.when?.slice(0, 10)).toBe(theirs?.when?.slice(0, 10));
    expect(mine?.when?.slice(0, 10)).toBe(file(id).etd?.slice(0, 10));
  });

  it("customs' card, once the importer marks the goods released, no longer says the broker files it (D311)", () => {
    const id = runA();
    const s = file(id);
    s.declaration = { ...s.declaration, state: "approved", approvedAt: new Date(now).toISOString(), approvedBy: "p-orlov" };
    const before = standsCard(st, s, { org: "customs-spb", person: "" } as never);
    expect(before.after?.en).toMatch(/files it in the customs system/);
    s.declaration = { ...s.declaration, release: { on: "2026-10-01", by: "p-sokolova", org: "gorizont", at: new Date(now).toISOString(), ref: "SHW/2026/IM/0001" } };
    const after = standsCard(st, s, { org: "customs-spb", person: "" } as never);
    expect(after.title.en).toBe("Released · SHW/2026/IM/0001");
    expect(after.after).toBeUndefined();
  });

  it("a document passed on is dated by its issuer, and the day it came reads as sent, never as the day it was issued (run B, D316)", () => {
    const id = runA();
    const d = st.docs[item(id, "PROFORMA").doc!];
    const later = new Date(now + 26 * HOUR).toISOString();
    // (the supplier's proforma, as the importer passed it to its bank a day later)
    const w = releasedDocWords(st, file(id), { ...d, date: "2026-10-01" }, "gorizont", later);
    expect(w.line.en).toBe(`issued by Ningbo Everbright Lighting on ${fmtDate("2026-10-01", "en")} · sent ${fmtDate(later, "en")}`);
    // (a document its sender issued itself: the day it was sent, said as that)
    expect(releasedDocWords(st, file(id), d, "ningbo", later).line.en).toBe(`sent ${fmtDate(later, "en")}`);
  });

  it("a credit its bank sent in names that bank as the bank names itself, not as the credit printed it (run B, D318)", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: [SHELVES.hs], share: true, broker: "tpartner", payment: "lc", billKind: "paper" })) as string;
    saleIn(st, id);
    COMMANDS.shareWithBank(st, imp, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" }, [], [item(id, "LC").key]);
    const bank = file(id).bank!;
    st.orgs[bank].verified = "verified";
    st.orgs[bank].name = { en: "Sila Test Bank" };
    const desk = { org: bank, person: Object.values(st.people).find((p) => p.org === bank)!.id };
    FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc-b"), "link", undefined, { number: "STB-ILC-26-1226", currency: "USD", total: 26_400, issuingBody: "Sila Test Bank" });
    expect(creditOf(st, file(id))?.bank).toEqual({ en: "Sila Test Bank" });
    // (a credit the importer uploaded, its bank not on Sila: as the credit prints it)
    expect(creditOf({ docs: st.docs, orgs: st.orgs }, { ...file(id), bank: undefined })?.bank).toEqual({ en: "Sila Test Bank" });
  });

  it("a file closed by its declaration still opens its folder from its own page's Messages (run B, D320)", () => {
    const id = runA();
    const s = file(id);
    s.declaration = { ...s.declaration, state: "filed", approvedAt: new Date(now).toISOString(), approvedBy: "p-orlov" };
    const me = { st, org: st.orgs.gorizont };
    // (in the list, a closed file with no conversation is put away)
    expect(foldersOf(me).some((f) => f.id === id)).toBe(false);
    // (asked for by its page, its folder opens with the file's parties)
    const f = foldersOf(me, undefined, id).find((x) => x.id === id);
    expect(f?.parties.map((o) => o.id)).toEqual(expect.arrayContaining(["ningbo", "tpartner"]));
  });
});
