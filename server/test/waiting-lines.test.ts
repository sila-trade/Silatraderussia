import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { clock, resetEnv, setEnv } from "@core/env";
import { planFor } from "@core/plan";
import { isLicensed } from "@core/roles";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Finding 70 (fix BB): a party that doesn't act reads whom the file waits for next. Under advance payment and a credit
// the seller's proforma comes first (TRADE-FLOWS S3); the forwarder read the importer's payment, or the credit, awaited
// while the importer itself waited for the proforma. (What the payment's own documents say stays the sale's: a party
// that doesn't see them reads the payment awaited until the seller confirms it.)

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
const words = { L: (x: { en: string }) => x.en, tx: (en: string) => en, lang: "en" as const };
const title = (id: string, org: string) => {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org && !x.left)!;
  return planFor(s, { ws: o.kind === "broker" ? "broker" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: isLicensed(p), st: v } as never, clock(), words as never)?.title;
};
const open = (payment: string) => {
  const id = COMMANDS.createShipment(st, { org: "gorizont", person: "p-sokolova" }, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB Ningbo", forwarder: "severput",
    codes: ["9405420039"], share: true, broker: "tpartner", payment, billKind: "paper", etd: "2026-10-20", eta: "2026-11-10" } as NewShipment) as string;
  COMMANDS.answerOrder(st, { org: "ningbo", person: "p-chen" }, id, true);
  return id;
};
const proforma = (id: string) => {
  const it = st.shipments.find((s) => s.id === id)!.checklist.find((i) => i.type === "PROFORMA")!;
  FORM.submitDocument(st, { org: "ningbo", person: "p-chen" }, id, it.key, { name: "pi.pdf", size: 1000, sha256: "a".repeat(64) }, "link", undefined,
    { number: "PI-1", currency: "USD", total: 1000, payBank: "ICBC", payBic: "ICBKCNBJGDG" } as never);
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("the forwarder reads who acts next", () => {
  it("advance payment: the proforma first, then the importer's payment", () => {
    const id = open("advance");
    expect(title(id, "severput")).toMatch(/^Waiting for Ningbo Everbright Lighting('s proforma invoice| to accept the order)$|^Book the carriage once the proforma invoice arrives$/);
    proforma(id);
    expect(title(id, "severput")).toBe("Waiting for Gorizont Trade's payment to Ningbo Everbright Lighting");
  });
  it("a letter of credit: the proforma first, then the credit", () => {
    const id = open("lc");
    expect(title(id, "severput")).toMatch(/^Waiting for Ningbo Everbright Lighting('s proforma invoice| to accept the order)$|^Book the carriage once the proforma invoice arrives$/);
    proforma(id);
    expect(title(id, "severput")).toBe("Waiting for the letter of credit");
  });
});
