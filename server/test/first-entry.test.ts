import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { dutyOnFiling, dutySaid } from "@core/filing";
import { govUses, CUSTOMS } from "@core/gov";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Foreign goods trucked in from another GCC state entered the customs union at that state's port, which cleared them and
// collected the duty for Kuwait's account, a copy of its declaration travelling with them under seal; or they crossed in
// transit, duty suspended, and are charged at the Kuwaiti border (GCC customs union; GCC Common Customs Law Arts. 69–73;
// docs/build/TRADE-FLOWS.md §10.10). At Abdali, facing Iraq, Kuwait is the first point of entry.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gulf", person: "p-fatima" }, seller = { org: "ningbo", person: "p-chen" };
const words = { L: (x: { en: string }) => x.en, tx: (en: string) => en, lang: "en" as const };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const open = (post: string, country = "TR") => COMMANDS.createShipment(st, imp, {
  mode: "land", country, post, exporter: "ningbo", currency: "USD", incoterm: `DAP ${post === "kani_kurgan" ? "Blagoveshchensk" : "Pogranichny"}`,
  codes: ["841451100001"], share: true, broker: "mirqab", payment: "open",
}) as string;
const entry = (id: string) => file(id).checklist.find((i) => i.type === "ENTRYDECL");

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ now: () => Date.parse(AT) }); st = seed(AT); });

describe("foreign goods by road from another GCC state", () => {
  it("asks the first point of entry's declaration at the Saudi-facing borders, not at Abdali nor for GCC goods", () => {
    expect(entry(open("pogranichny"))).toMatchObject({ due: "before_arrival" });
    expect(entry(open("verkhny_lars"))).toBeTruthy();
    // facing Iraq, Kuwait is the first point of entry; GCC goods move freely on their certificate of origin
    expect(entry(open("kani_kurgan"))).toBeUndefined();
    expect(entry(open("pogranichny", "SA"))).toBeUndefined();
    // customs uses it
    expect(govUses(st, CUSTOMS)).toContain("ENTRYDECL");
  });

  it("puts no duty on goods whose first point of entry collected it, and the usual duty on goods in transit", () => {
    const paid = open("pogranichny");
    FORM.submitDocument(st, seller, paid, entry(paid)!.key, pdf(`E-${paid}`), "link", undefined, { number: "SA-DMM-26-778812", issuedIn: "SA", issuingBody: "Dammam port customs", dutyPaid: true });
    expect(dutySaid(st, file(paid), words)).toBe("None, paid at the first point of entry, Saudi Arabia, declaration SA-DMM-26-778812");
    expect(dutyOnFiling(st, file(paid)).en).toMatch(/paid at the goods' first point of entry/);
    const transit = open("pogranichny");
    FORM.submitDocument(st, seller, transit, entry(transit)!.key, pdf(`T-${transit}`), "link", undefined, { number: "SA-TR-26-1102", issuedIn: "SA", dutyPaid: false });
    expect(dutySaid(st, file(transit), words) ?? "").not.toMatch(/first point of entry/);
  });
});

// By sea or air the same holds for foreign goods leaving from another GCC country: a seller's stock there entered the
// customs union at that country's port, and the seller that imported them holds the declaration (the owner, 31 October:
// 7). Shipped straight from where they were made, the GCC seller only sells them: nothing more is asked.
describe("foreign goods by sea or air from another GCC country", () => {
  const najd = { org: "najd", person: "p-qahtani" };
  const bySea = (more: Record<string, unknown> = {}) => COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "najd", currency: "USD",
    incoterm: "CFR Shuwaikh", codes: ["841451100001"], share: true, broker: "mirqab", payment: "open", billKind: "paper", ...more } as never) as string;
  const bill = (id: string) => file(id).checklist.find((i) => i.type === "BL")!;

  it("asks the seller for the declaration where the goods leave from its country, by sea and by air; not straight from China nor for GCC goods", () => {
    expect(entry(bySea({ from: "SA" }))).toMatchObject({ owner: "najd", rule: "M-ENTRY-GCC", due: "before_arrival" });
    expect(entry(COMMANDS.createShipment(st, imp, { mode: "air", country: "CN", from: "SA", post: "airport", exporter: "najd", currency: "USD", incoterm: "CPT Kuwait",
      codes: ["841451100001"], share: true, broker: "mirqab", payment: "open" } as never) as string)).toMatchObject({ owner: "najd" });
    expect(entry(bySea())).toBeUndefined();
    expect(entry(bySea({ country: "SA", from: undefined }))).toBeUndefined();
  });

  it("follows the bill's port of loading, looked up in the country its code names, and charges no duty paid at first entry", () => {
    const id = bySea();
    FORM.submitDocument(st, najd, id, bill(id).key, pdf(`B-${id}`), "link", undefined, { number: "DMM-KWI-26-0412", pol: "Ad Dammam, Saudi Arabia (SADMM)", polCode: "SADMM", consignee: "gulf" } as never);
    expect(file(id).origin).toMatchObject({ country: "CN", from: "SA", locode: "SADMM" });
    expect(entry(id)).toMatchObject({ owner: "najd", rule: "M-ENTRY-GCC" });
    expect(file(id).events.some((e) => /^Added for where the goods leave from: /.test(e.action.en))).toBe(true);
    FORM.submitDocument(st, najd, id, entry(id)!.key, pdf(`E-${id}`), "link", undefined, { number: "SA-DMM-26-55120", issuedIn: "SA", issuingBody: "Dammam port customs", dutyPaid: true } as never);
    expect(dutySaid(st, file(id), words)).toBe("None, paid at the first point of entry, Saudi Arabia, declaration SA-DMM-26-55120");
    // opened as from the seller's stock, the bill loading in China drops the declaration nobody sent yet
    const back = bySea({ from: "SA" });
    FORM.submitDocument(st, najd, back, bill(back).key, pdf(`B-${back}`), "link", undefined, { number: "SHA-KWI-26-0098", pol: "Shanghai", polCode: "CNSHA", consignee: "gulf" } as never);
    expect(entry(back)).toBeUndefined();
    // (a carrier's CNSHA is Shanghai's port, as it prints it, not the airport UN/LOCODE now gives the code)
    expect(st.docs[bill(back).doc!].pol?.en).toBe("Shanghai");
    expect(file(back).origin.from).toBeUndefined();
  });

  it("asks nothing of goods from a free zone there: they never entered the GCC, and Kuwait charges the duty", () => {
    // (GCC Secretariat, the customs union, item 4: imports from the free zones are imports from outside the GCC)
    const fz = bySea({ from: "SA", freeZone: true });
    expect(file(fz).origin).toMatchObject({ from: "SA", freeZone: true });
    expect(entry(fz)).toBeUndefined();
    // a seller registered in a free zone ships from it, whatever the opening said
    const jafza = COMMANDS.createShipment(st, imp, { mode: "sea", country: "TR", from: "AE", post: "spb", exporter: "jebel", currency: "USD", incoterm: "CFR Shuwaikh",
      codes: ["841810000000"], share: true, broker: "mirqab", payment: "open", billKind: "paper" } as never) as string;
    expect(file(jafza).origin.freeZone).toBe(true);
    expect(entry(jafza)).toBeUndefined();
    // the seeded file from Jebel Ali's free zone carries none either
    expect(entry("SF-26-0377")).toBeUndefined();
    // loaded in another country than the one the free zone was said of, the free zone goes with it
    FORM.submitDocument(st, najd, fz, bill(fz).key, pdf(`B-${fz}`), "link", undefined, { number: "AUH-KWI-26-0031", pol: "Khalifa Port (AEKHL)", polCode: "AEKHL", consignee: "gulf" } as never);
    expect(file(fz).origin).toMatchObject({ from: "AE" });
    expect(file(fz).origin.freeZone).toBeUndefined();
    expect(entry(fz)).toMatchObject({ rule: "M-ENTRY-GCC" });
  });
});

describe("the duty on a delivered duty paid (DDP) file", () => {
  it("still comes to the importer of record as the payment request, the supplier bearing it (Incoterms 2020 DDP A9)", () => {
    const ddp = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "DDP Kuwait",
      codes: ["841451100001"], share: true, broker: "mirqab", payment: "open", billKind: "swb" }) as string;
    expect(dutyOnFiling(st, file(ddp)).en).toBe("The duty payment request comes to you on Customs eServices; under DDP the supplier bears the duty.");
    const cif = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Shuwaikh",
      codes: ["841451100001"], share: true, broker: "mirqab", payment: "open", billKind: "swb" }) as string;
    expect(dutyOnFiling(st, file(cif)).en).not.toMatch(/DDP/);
  });
});
