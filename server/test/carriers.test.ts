import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { blDraft, deliveredAgainst, docOf, endorsedOnHandIn, tripFiles } from "@core/engine";
import { redirectTo, tripDocFor } from "@core/policy";
import type { Confirmed } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { planFor } from "@core/plan";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// The carrier's side as practice has it: a paper bill's originals travel by courier, through the banks, or are
// surrendered at origin (a telex release), as the file's terms have it, and the bill states how many were issued
// (UCP 600 Art. 20(a)(iv)); a
// straight bill is handed in by the consignee it names, unendorsed; by air the airline's cargo agent at the airport
// issues the delivery order, named as such; by land the truck delivers to the consignee, with no agent.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
const fwd = { org: "severput", person: "p-smirnov" };
const supplier = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); setEnv({ fabricate: false }); });

const open = (more: Record<string, unknown> = {}) => COMMANDS.createShipment(st, imp, withProducts({
  mode: "sea", country: "IN", post: "spb", exporter: "ningbo", forwarder: "severput", currency: "USD", incoterm: "FOB",
  codes: ["1006302100"], share: false, broker: "tpartner", payment: "open", billKind: "paper", ...more,
})) as string;
// the forwarder uploads the bill as it issued it: its number, its dates, and how many originals it issued
const uploaded = (id: string, originals?: Confirmed["originals"]) => {
  const it = file(id).checklist.find((i) => i.type === "BL")!;
  FORM.submitDocument(st, fwd, id, it.key, { name: "bl.pdf", size: 1000 }, "member",
    { originals, dates: { etd: "2026-09-30T06:00:00.000Z", eta: "2026-10-20T06:00:00.000Z" } }, { number: "WAF-26-0042" });
};

describe("a paper bill's originals", () => {
  it("state how many were issued, the full set", () => {
    const id = open();
    expect(() => uploaded(id, { issued: 12 })).toThrow(expect.objectContaining({ code: "bad_originals" }));
    uploaded(id, { issued: 2 });
    expect(file(id).originals).toEqual({ how: "courier", issued: 2 });
  });

  it("travel as the importer opened the file: through the banks under a collection, whatever the bill's sender says", () => {
    const id = open({ payment: "cad" });
    uploaded(id, { how: "telex", issued: 3 } as Confirmed["originals"]);
    expect(file(id).originals).toEqual({ how: "bank", issued: 3 });
  });

  it("surrendered at origin, as the importer agreed it at opening: the agent delivers on the origin office's word", () => {
    // only where no bank holds title through the bill
    for (const payment of ["cad", "lc"]) expect(() => open({ payment, telex: true })).toThrow(expect.objectContaining({ code: "telex_banks" }));
    expect(() => open({ billKind: "swb", telex: true })).toThrow(expect.objectContaining({ code: "telex_banks" }));
    const id = open({ telex: true });
    expect(file(id).originals?.how).toBe("telex");
    uploaded(id);
    expect(file(id).originals?.how).toBe("telex");
    expect(deliveredAgainst(file(id), st).en).toMatch(/telex release/);
    // a collection agreed later: the banks hold title through the bill, and the telex release lapses
    const later = open({ telex: true });
    COMMANDS.correctDetails(st, imp, later, { payment: "cad" });
    expect(file(later).originals).toBeUndefined();
    uploaded(later);
    expect(file(later).originals?.how).toBe("bank");
  });

  it("only an eBL is issued in Sila, by the line or the forwarder; a paper bill or a sea waybill is uploaded as issued", () => {
    for (const billKind of ["paper", "swb"]) {
      const id = open({ billKind });
      expect(() => COMMANDS.startBl(st, fwd, id, "form")).toThrow(expect.objectContaining({ code: "upload_only" }));
    }
    // an eBL agreed at opening or on a change: the forwarder starts it in Sila, and it is never uploaded
    const id = open();
    COMMANDS.correctDetails(st, imp, id, { billKind: "ebl" });
    const ebl = open({ billKind: "ebl" });
    for (const f of [id, ebl]) {
      const it = file(f).checklist.find((i) => i.type === "BL" || i.type === "EBL")!;
      expect(() => FORM.submitDocument(st, fwd, f, it.key, { name: "bl.pdf", size: 1000 }, "member", undefined, { number: "WAF-26-0042" })).toThrow(expect.objectContaining({ code: "ebl_in_sila" }));
      COMMANDS.startBl(st, fwd, f, "form");
      expect(file(f).bl).toMatchObject({ kind: "ebl", issuer: "severput" });
    }
    // the supplier names the line that carries the goods: it doesn't issue an eBL itself
    const cif = open({ billKind: "ebl", incoterm: "CIF", forwarder: undefined });
    expect(() => COMMANDS.startBl(st, supplier, cif, "form")).toThrow(expect.objectContaining({ code: "not_carrier" }));
  });

  it("a draft started in Sila before goes once the bill is uploaded", () => {
    const id = open();
    file(id).bl = { ...blDraft(st, file(id), "severput"), state: "draft" };
    uploaded(id, { issued: 3 });
    expect(file(id).bl).toBeUndefined();
    expect(file(id).checklist.find((i) => i.type === "BL")?.doc).toBeDefined();
  });
});

describe("the agent at arrival", () => {
  // (by air the airline's cargo agent issued a delivery order, as in the Gulf: at a Russian airport the terminal, a
  // temporary storage warehouse, hands the goods out on customs' electronic notice of their release once its charges are
  // paid, to the consignee on the air waybill or its representative; Moscow Cargo's rules for receiving cargo, 29 November)
  it("by air there is none: the airport terminal hands the goods out on customs' notice of their release", () => {
    const id = open({ mode: "air", post: "airport", forwarder: undefined, billKind: undefined, incoterm: "CPT" });
    expect(file(id).agent).toBeUndefined();
    expect(file(id).checklist.some((i) => i.type === "DO")).toBe(false);
    expect(() => COMMANDS.correctDetails(st, imp, id, { agent: { name: "Moscow Air Cargo Handling", email: "do@kach.example", country: "RU" } }))
      .toThrow(expect.objectContaining({ code: "no_agent_by_air" }));
  });

  it("nor for a forwarder's own air waybill: the terminal releases the goods, not the forwarder", () => {
    const id = open({ mode: "air", post: "airport", billKind: undefined, incoterm: "FCA" });
    expect(file(id).agent).toBeUndefined();
    expect(file(id).checklist.some((i) => i.type === "DO")).toBe(false);
  });

  it("by land there is none: the truck delivers to the consignee", () => {
    const id = open({ mode: "land", post: "verkhny_lars", country: "GE", forwarder: undefined, billKind: undefined, incoterm: "DAP" });
    expect(() => COMMANDS.correctDetails(st, imp, id, { agent: "gma" })).toThrow(expect.objectContaining({ code: "no_agent_by_land" }));
  });
});

describe("one truck for several buyers (QA RD-07)", () => {
  const broker = { org: "tpartner", person: "p-orlov" }, other = { org: "dalprodukt", person: "p-slebedev" };
  const WHEN = { dates: { etd: "2026-09-28T06:00:00.000Z", eta: "2026-10-03T06:00:00.000Z" } };
  // (a Russian plate typed in Cyrillic on one note and in Latin, with the trailer's, on another is the same truck)
  const road = (by: typeof imp, plate = "А417ВС 77") => {
    const id = COMMANDS.createShipment(st, by, withProducts({ mode: "land", country: "TR", post: "lvovsky", exporter: "ningbo", currency: "USD",
      incoterm: "DAP", codes: ["1006302100"], share: false, broker: "tpartner", payment: "open" }) as never) as string;
    COMMANDS.acceptShipment(st, broker, id);
    const cmr = file(id).checklist.find((i) => i.type === "CMR")!;
    FORM.submitDocument(st, supplier, id, cmr.key, { name: "cmr.pdf", size: 900 }, "member", WHEN,
      { number: `CMR-${id}`, plate, onBoard: "2026-09-28" });
    return id;
  };

  it("the posts a road file may be brought to: any until the goods arrive; after, only the one its CMR delivers at, for the importer's side", () => {
    const at = (eta: string, pod: string) => {
      const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "land", country: "TR", post: "lvovsky", exporter: "ningbo", currency: "USD",
        incoterm: "DAP", codes: ["1006302100"], share: false, broker: "tpartner", payment: "open" }) as never) as string;
      COMMANDS.acceptShipment(st, broker, id);
      const cmr = file(id).checklist.find((i) => i.type === "CMR")!;
      FORM.submitDocument(st, supplier, id, cmr.key, { name: "cmr.pdf", size: 900 }, "member", { dates: { etd: "2026-09-28T06:00:00.000Z", eta } },
        { number: `CMR-${id}`, plate: "А417ВС 77", onBoard: "2026-09-28", pod });
      return file(id);
    };
    setEnv({ now: () => Date.parse(AT) });
    const eta = "2026-10-20T06:00:00.000Z";
    const come = at(eta, "Pogranichny road crossing"), same = at(eta, "Lvovsky customs post, Moscow region");
    const before = redirectTo(st, come, imp);
    setEnv({ now: () => Date.parse("2026-10-21T09:00:00.000Z") });
    expect([before, redirectTo(st, come, imp), redirectTo(st, come, supplier), redirectTo(st, same, imp)]).toEqual(["any", ["pogranichny"], [], []]);
  });

  it("the truck's papers sent on one buyer's file serve the others on the same truck, each seeing only its own", () => {
    const a = road(imp), b = road(other, "A417BC77 / EK2205 50");
    expect(tripFiles(st, file(a)).map((s) => s.id)).toEqual([b]);
    const row = (id: string) => file(id).checklist.find((i) => i.type === "ENTRYDECL")!;
    FORM.submitDocument(st, broker, a, row(a).key, { name: "td.pdf", size: 900 }, "member", undefined, { number: "10216100/280926/0012345" });
    // the broker on both files takes the transit declaration over; neither importer reaches the other's file
    expect(tripDocFor(st, file(b), broker, row(b))?.file.id).toBe(a);
    expect(tripDocFor(st, file(b), other, row(b))).toBeUndefined();
    COMMANDS.takeTripDoc(st, broker, b, row(b).key);
    expect(docOf(st, file(b), "ENTRYDECL")?.number).toBe("10216100/280926/0012345");
    expect(tripDocFor(st, file(b), broker, row(b))).toBeUndefined();
    // a truck taken over on another day is another trip
    const c = road(imp);
    const cmr = file(c).checklist.find((i) => i.type === "CMR")!;
    FORM.submitDocument(st, supplier, c, cmr.key, { name: "cmr.pdf", size: 900 }, "member", WHEN,
      { number: `CMR-${c}`, plate: "А417ВС 77", onBoard: "2026-10-05" });
    expect(tripFiles(st, file(c)).map((s) => s.id)).toEqual([]);
  });
});

describe("the line that issues an eBL, before Sila has verified it", () => {
  const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
  const planOf = (org: string, id: string) => {
    const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id)!, p = Object.values(v.people).find((x) => x.org === org)!;
    return planFor(s, { ws: "trade", org: v.orgs[org], person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as never, Date.parse(AT), words as never);
  };
  it("registered from its link, gives its papers on its account, never on the supplier's verification form it has none of", () => {
    // (fridges run, 17 December: a line abroad that had registered was sent back to its link, which opened no form)
    const id = open({ billKind: "ebl" });
    COMMANDS.answerOrder(st, supplier, id, true);
    st.orgs.severput = { ...st.orgs.severput, verified: "unverified", kyb: undefined };
    st.requests.push({ ...st.requests.find((r) => r.shipment === id)!, id: "RQ-LINE", to: "severput", token: "tok-line" });
    expect(planOf("severput", id).primary).toMatchObject({ kind: "link", href: "/trade/papers/", label: "Give the papers" });
  });
});

describe("the original handed in for the delivery order", () => {
  // a bill to order passes by endorsement; a straight bill is handed in by the consignee it names, as it is (КТМ РФ
  // ст. 146, 148; audit R2-46); a sea waybill has no original
  it("is endorsed on a bill to order only", () => {
    const docs = { E1: { ebl: { form: "to_order" } }, E2: { ebl: { form: "straight" } } } as never;
    expect(endorsedOnHandIn({ docs }, { billKind: "paper", bl: { toOrder: true } as never })).toBe(true);
    expect(endorsedOnHandIn({ docs }, { billKind: "paper", bl: undefined })).toBe(true);
    expect(endorsedOnHandIn({ docs }, { billKind: "paper", bl: { toOrder: false } as never })).toBe(false);
    expect(endorsedOnHandIn({ docs }, { billKind: "ebl", bl: { toOrder: true, doc: "E2" } as never })).toBe(false);
    expect(endorsedOnHandIn({ docs }, { billKind: "ebl", bl: { toOrder: false, doc: "E1" } as never })).toBe(true);
    expect(endorsedOnHandIn({ docs }, { billKind: "swb", bl: undefined })).toBe(false);
  });
});
