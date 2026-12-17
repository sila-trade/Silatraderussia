import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { planFor } from "@core/plan";
import { addsFor } from "@core/procedure";
import { seed } from "@core/seed";
import { ENTERED_MAX, type State } from "@core/types";
import { viewFor } from "@core/view";
import type { Bi } from "../../web/src/lib/i18n";
import { REGISTRY } from "../src/core/registry";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { flightsIn } from "../src/reader/fields";
import { withProducts } from "./products";

// The owner's run on hosted, 29 October (Vas & co buying routers from Tawfiq & co by air): an appointment named on a file
// and never signed went on asking to be signed after the file was gone (1); the importer couldn't add the supplier's
// pro-forma it had (2); the supplier was asked for its pro-forma before it had read and accepted the order (3, 4); a
// flight read as the whole routing was longer than the server takes, and the save failed with no field named (8).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" };
const EN = { L: (b: Bi) => b.en, lang: "en" as const, tx: (en: string) => en };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
// a file with no broker yet: the importer names one on it
const open = (more: Record<string, unknown> = {}) => COMMANDS.createShipment(st, imp, withProducts({ mode: "air", country: "CN", post: "airport", exporter: "ningbo", currency: "USD",
  incoterm: "CPT Sheremetyevo Airport", codes: ["8517620003"], share: true, payment: "open", ...more })) as string;
const unsigned = () => st.mandates.filter((m) => m.importer === "gorizont" && m.broker === "deklarant");
const planOf = (org: string, id: string) => {
  const v = viewFor(st, org), p = Object.values(v.people).find((x) => x.org === org)!;
  const me = { ws: "trade", org: v.orgs[org], person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
  return planFor(v.shipments.find((s) => s.id === id)!, me, Date.parse(AT), EN);
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("an appointment named on a file and never signed (1)", () => {
  it("goes with the file when it is cancelled", () => {
    const id = open();
    COMMANDS.inviteBroker(st, imp, "", "ops@deklarant-servis.ru", id);
    expect(unsigned()).toEqual([expect.objectContaining({ state: "pending", file: id })]);
    COMMANDS.cancelShipment(st, imp, id, "Not going ahead");
    expect(unsigned()).toEqual([]);
  });

  it("goes with the file when it is deleted", () => {
    const id = open();
    COMMANDS.inviteBroker(st, imp, "", "ops@deklarant-servis.ru", id);
    COMMANDS.deleteShipment(st, imp, id);
    expect(unsigned()).toEqual([]);
  });

  it("stays while another of the importer's files waits for the broker", () => {
    const a = open(), b = open();
    COMMANDS.inviteBroker(st, imp, "", "ops@deklarant-servis.ru", a);
    COMMANDS.inviteBroker(st, imp, "", "ops@deklarant-servis.ru", b);
    COMMANDS.cancelShipment(st, imp, a, "Not going ahead");
    expect(unsigned()).toHaveLength(1);
    expect(file(b).awaitingBroker).toBe("deklarant");
  });

  it("one named without a file stays when a file is cancelled, and the importer withdraws it", () => {
    COMMANDS.inviteBroker(st, imp, "", "ops@deklarant-servis.ru");
    COMMANDS.cancelShipment(st, imp, open(), "Not going ahead");
    expect(unsigned()).toHaveLength(1);
    // never signed: withdrawn, not ended
    COMMANDS.endMandate(st, imp, unsigned()[0].id);
    expect(unsigned()).toEqual([]);
  });

  it("the server loads the importer's appointments and its waiting files for a cancellation and a deletion", () => {
    for (const [name, args] of [["cancelShipment", ["SF-1", "why"]], ["deleteShipment", ["SF-1"]]] as const) {
      const need = REGISTRY[name]!.need(args as never, { org: "gorizont", person: "p-sokolova" } as never);
      expect(need.mandatesOf).toEqual(["gorizont"]);
      expect(need.filesWhere?.some((w) => w.where.includes("awaiting_broker"))).toBe(true);
    }
  });
});

describe("the supplier's pro-forma (2)", () => {
  it("the importer may add it as received outside Sila", () => {
    const s = file(open());
    expect(addsFor(st, s, imp, s.checklist.find((i) => i.type === "PROFORMA")!)).toBe(true);
  });
});

describe("the order, before anything the supplier sends (3, 4)", () => {
  it("the supplier's step is the order, read and answered on its file, until it accepts", () => {
    const id = open();
    const p = planOf("ningbo", id);
    expect(p.title).toMatch(/^Accept or decline .* order$/);
    expect(p.primary).toMatchObject({ kind: "link", href: "#order" });
    COMMANDS.answerOrder(st, seller, id, true);
    expect(planOf("ningbo", id).title).toBe("Send your proforma invoice");
  });
});

describe("a flight read as the whole routing (8)", () => {
  it("is read as its flight numbers", () => {
    expect(flightsIn("SZX–D O H QR 8711 / 2 10-17, D O H–SVO QR 1076 / 2026-10-18")).toBe("QR 8711, QR 1076");
    expect(flightsIn("RUH–SVO SV 1504 / 2026-10-17")).toBe("SV 1504");
    expect(flightsIn("EK 857")).toBe("EK 857");
    // nothing that names a flight: as read
    expect(flightsIn("by the first available flight")).toBe("by the first available flight");
  });

  it("the server takes a flight of two legs, as long as the form does", () => {
    expect(ENTERED_MAX.flight).toBeGreaterThanOrEqual(80);
    const args = (flight: string) => ["SF-1", "AWB", { name: "a.pdf", size: 1 }, "link", undefined, { number: "065-44710282", flight }];
    expect(REGISTRY.submitDocument!.args.safeParse(args("RUH–DOH QR 1153 / 2026-10-17, DOH–SVO QR 1076 / 2026-10-18")).success).toBe(true);
    expect(REGISTRY.submitDocument!.args.safeParse(args("x".repeat(ENTERED_MAX.flight + 1))).success).toBe(false);
  });
});
