import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { DOC, docAs, docOn } from "@core/catalog";
import { ruOf } from "../../web/src/lib/i18n";
import { canReclassify } from "@core/policy";
import { isDeclared, originWaitWords, reasonNow, recheck, runChecks } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { ChecklistItem, Shipment, State } from "@core/types";
import { planFor } from "@core/plan";
import { askedBrief, goodsSeen, viewFor } from "@core/view";
import { goodsName, lineOf } from "@core/tariff";
import { keyFor, pinKey } from "../../web/src/lib/live/keys";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The by-hand run on Test after batch AD, run D (10 Nov, SF-26-01229: reservoirs from Saudi Arabia by road through
// Pogranichny, DAP, open account, a new supplier by its link). What the screens did wrongly, held here; the walks hold the
// document names on every party's screens at every step.

const AT = "2026-11-09T09:00:00.000Z";
let st: State;
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

const pref = (): Shipment => {
  const s = st.shipments[0];
  const coo = { id: "c-1", type: "COO", owner: s.exporter, rule: "O-COO-A" } as unknown as ChecklistItem;
  return { ...s, checklist: [...s.checklist.filter((i) => i.type !== "COO"), coo] };
};

describe("run E", () => {
  it("a file line that isn't one of the EAEU tariff holds the declaration, and nothing goes back to the supplier (D345)", () => {
    const s = st.shipments.find((x) => runChecks(st, x).find((c) => c.key === "hs")?.state === "pass")!;
    const bad = { ...s, lines: s.lines.map((l, i) => (i === 0 ? { ...l, hs: "9999999999", estimate: undefined } : l)) };
    const c = runChecks(st, bad).find((x) => x.key === "hs")!;
    expect(c.state).toBe("fail");
    expect(c.docs).toEqual([]);
    expect(c.detail.en).toMatch(/^9999999999 on the file isn't a line of the EAEU tariff: correct the file's goods/);
  });

  it("the supplier's invoice isn't sent back for the file's own line: the check names no document, and nothing goes back (D350)", () => {
    const s = st.shipments.find((x) => runChecks(st, x).find((c) => c.key === "hs")?.state === "pass" && x.checklist.some((i) => i.type === "INV" && !!i.doc))!;
    s.lines = s.lines.map((l, i) => (i === 0 ? { ...l, hs: "9999999999", estimate: undefined } : l));
    recheck(st, s);
    const inv = s.checklist.find((i) => i.type === "INV" && !!i.doc)!;
    expect(s.checks.find((c) => c.key === "hs")!.state).toBe("fail");
    expect(inv.state).not.toBe("needs_correction");
    expect(reasonNow(inv)).toBeUndefined();
  });
});

describe("run E on batch AD", () => {
  const step = (s: Shipment, org: string) => {
    const v = viewFor(st, org), o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org && !x.left)!;
    return planFor(v.shipments.find((x) => x.id === s.id)!, { ws: o.kind === "broker" ? "broker" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as never,
      Date.parse(AT), { L: (x: { en: string }) => x.en, lang: "en", tx: (en: string) => en } as never);
  };
  it("a file line that isn't one of Russia's leads the importer's step to correct the file, and its broker waits on it (D351)", () => {
    // (a file with nothing else open, so this alone leads)
    const s = st.shipments.find((x) => !!x.broker && !isDeclared(x) && x.checklist.some((i) => i.type === "INV" && !!i.doc) && !x.checklist.some((i) => i.state === "needs_correction") && runChecks(st, x).every((c) => c.state !== "fail"))!;
    s.lines = s.lines.map((l, i) => (i === 0 ? { ...l, hs: "9403209999", estimate: undefined } : l));
    recheck(st, s);
    const imp = step(s, s.importer);
    expect(imp.tone).toBe("fix");
    expect(imp.title).toBe("Correct the file's details");
    expect(imp.body).toMatch(/^9403209999 on the file isn't a line of the EAEU tariff/);
    expect(imp.primary?.kind).toBe("details");
    const brk = step(s, s.broker!);
    expect(brk.tone).toBe("wait");
    expect(brk.title, JSON.stringify(brk)).toBe(`Waiting for ${st.orgs[s.importer].short.en} to correct the file`);
  });
});

describe("the broker gives the goods their codes (the owner, 10 Nov)", () => {
  // (a file with nothing else open, its supplier's invoice listing the goods)
  const clean = () => {
    const s = st.shipments.find((x) => !!x.broker && !isDeclared(x) && x.checklist.some((i) => i.type === "INV" && !!i.doc) && !x.checklist.some((i) => i.state === "needs_correction") && runChecks(st, x).every((c) => c.state !== "fail"))!;
    const inv = st.docs[s.checklist.find((i) => i.type === "INV" && !!i.doc)!.doc!];
    inv.lines ??= s.lines.map((l) => ({ ...l }));
    return s;
  };
  const as = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
  it("the file's broker changes a line's code, its own classification, confirmed by it; nothing else of the file (D354)", () => {
    const s = clean(), broker = as(s.broker!);
    expect(canReclassify(st, s, broker)).toBe(true);
    const codes = s.lines.map((l) => l.hs);
    const next = [...codes]; next[0] = codes[0] === "9403208009" ? "9403202009" : "9403208009";
    COMMANDS.correctDetails(st, broker, s.id, { codes: next });
    const f = st.shipments.find((x) => x.id === s.id)!;
    expect(f.lines[0].hs).toBe(next[0]);
    expect(f.codes?.by).toBe(broker.person);
    // anything more than the codes is the importer's
    expect(() => COMMANDS.correctDetails(st, broker, s.id, { codes, payment: "open" })).toThrow();
  });
  it("before the supplier's invoice lists the goods, a code is the order's: never the broker's to change (D354)", () => {
    const s = clean();
    const noInvoice = { ...s, checklist: s.checklist.map((i) => (i.type === "INV" ? { ...i, doc: undefined } : i)) };
    expect(canReclassify(st, noInvoice, as(s.broker!))).toBe(false);
    expect(canReclassify(st, s, as(s.exporter))).toBe(false);
  });
  it("a file line outside the EAEU tariff: the broker's step is to correct the codes, or ask the importer (D354)", () => {
    const s = clean();
    s.lines = s.lines.map((l, i) => (i === 0 ? { ...l, hs: "9403209999", estimate: undefined } : l));
    recheck(st, s);
    const v = viewFor(st, s.broker!), o = v.orgs[s.broker!], p = Object.values(v.people).find((x) => x.org === s.broker && !x.left)!;
    const plan = planFor(v.shipments.find((x) => x.id === s.id)!, { ws: "broker", org: o, person: p, actor: { org: s.broker!, person: p.id }, admin: true, licensed: true, st: v } as never,
      Date.parse(AT), { L: (x: { en: string }) => x.en, lang: "en", tx: (en: string) => en } as never);
    expect(plan.tone).toBe("fix");
    expect(plan.title).toBe("Correct the goods' codes");
    expect(plan.primary?.kind).toBe("details");
    expect(plan.secondary?.kind).toBe("message");
  });
});

describe("run E, the goods a brokerage reads", () => {
  it("the request a client's brokerage answers names the goods as the file opened, as its file does until the invoice is sent on (D352)", () => {
    const s = st.shipments.find((x) => x.checklist.some((i) => i.type === "INV" && !!i.doc))!;
    const opened = [{ ...s.lines[0], hs: "9403202009", desc: { en: "Fixed shelves" } }];
    Object.assign(s, { opened, goods: { en: "Fixed shelves for shops and metal furniture n.e.s" } });
    const seen = goodsSeen(s, false);
    expect(seen.lines).toEqual(opened);
    expect(seen.goods.en).not.toBe(s.goods.en);
    expect(askedBrief(st, s).goods).toEqual(seen.goods);
    expect(askedBrief(st, s).lines?.map((l) => l.hs)).toEqual(["9403202009"]);
    // whoever sees the invoice reads its goods
    expect(goodsSeen(s, true).goods).toEqual(s.goods);
  });

  it("a goods name is the Commission's words; two read together (D353)", () => {
    expect(goodsName([lineOf("9403208009")!]).ru).toBe("Мебель металлическая прочая");
    expect(goodsName([lineOf("9403208009")!, lineOf("9403202009")!]).ru).toMatch(/^Мебель металлическая прочая и /);
  });
});

describe("run D", () => {
  it("the same act pressed twice running goes once: the second press carries the first one's key (D336)", () => {
    const args = [{ mode: "land", codes: ["3925100000"], exporter: "o-1" }];
    const a = keyFor("createShipment", args, 1_000);
    expect(keyFor("createShipment", args, 2_500)).toBe(a);
    // another act between them, or seconds later: a new act
    keyFor("inviteOrg", ["Qassim"], 3_000);
    expect(keyFor("createShipment", args, 3_500)).not.toBe(a);
    const b = keyFor("createShipment", args, 4_000);
    expect(keyFor("createShipment", args, 10_000)).not.toBe(b);
    // the same act with other details is another act
    expect(keyFor("createShipment", [{ ...args[0], codes: ["3925909999"] }], 10_500)).not.toBe(keyFor("createShipment", args, 10_400));
    // a draft's own key (the same in every tab holding the draft) goes with its open, once (LB-18)
    pinKey("createShipment", "draft-one");
    expect(keyFor("inviteOrg", ["Qassim"], 20_000)).not.toBe("draft-one");
    expect(keyFor("createShipment", [{ ...args[0], exporter: "o-2" }], 20_100)).toBe("draft-one");
    expect(keyFor("createShipment", args, 30_000)).not.toBe("draft-one");
  });

  it("a file claiming the tariff preference names its document of origin the certificate on form A everywhere, until another form is sent (D337)", () => {
    const s = pref();
    expect(ruOf(docOn(s, "COO"))).toBe("Сертификат о происхождении товара формы «А»");
    expect(ruOf(docAs(s, undefined, "COO"))).toBe("Сертификат о происхождении товара формы «А»");
    // the copy as it is: a general certificate, or the exporter's declaration of origin, sent where form A was asked
    expect(docAs(s, { type: "COO", form: "general" }).en).toBe(DOC.COO.name.en);
    expect(docAs(s, { type: "COO" }).en).toBe(DOC.COO.name.en);
    expect(ruOf(docAs(s, { type: "COO", form: "declaration" }))).toBe("Декларация о происхождении товара");
    expect(ruOf(docAs(s, { type: "COO", form: "a" }))).toBe("Сертификат о происхождении товара формы «А»");
    // the origin check and customs' origin card wait for it by that name
    expect(ruOf(originWaitWords(s, true, true))).toBe("Ожидаются инвойс и сертификат о происхождении товара формы «А»");
    expect(ruOf(originWaitWords(s, false, true))).toBe("Ожидается сертификат о происхождении товара формы «А»");
    // two rules asking it in two ways: its plain name
    const both = { ...s, checklist: [...s.checklist, { id: "c-2", type: "COO", rule: "O-COO-INV" } as unknown as ChecklistItem] };
    expect(docOn(both, "COO").en).toBe(DOC.COO.name.en);
  });
});
