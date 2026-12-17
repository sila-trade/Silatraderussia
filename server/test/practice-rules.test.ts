import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { runChecks } from "@core/engine";
import { planFor } from "@core/plan";
import { viewFor } from "@core/view";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { Doc, DocType, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// The owner's practice questions of 20 Oct, decided from the trade's practice: paid in advance, the importer's
// transfer is checked against the proforma (amount, currency, account), a flag only.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State, n = 0;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const open = (x: Record<string, unknown>) => COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB", payment: "open", billKind: "paper", share: false, ...x })) as string;
// a document on the file as its sender stated it: the checks read what the file holds
const put = (id: string, type: DocType, fields: Partial<Doc>) => {
  const s = file(id), d = { id: `D-${type}-${++n}`, type, shipment: id, number: `${type}-${n}`, issuer: "ningbo", submittedBy: "ningbo", person: "p-chen", at: AT, date: AT, version: 1, fingerprint: "x", source: "link", ...fields } as Doc;
  st.docs[d.id] = d;
  const it = s.checklist.find((i) => i.type === type);
  if (it) { it.doc = d.id; it.state = "checked"; } else s.docs.push(d.id);
  return d;
};
const check = (id: string, key: string) => runChecks(st, file(id)).find((c) => c.key === key);

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ now: () => Date.parse(AT) }); st = seed(AT); });

describe("paid in advance: the importer's transfer against the proforma", () => {
  it("flags a transfer to another account than the proforma's, or in another currency; never holds, and says nothing of the amount", () => {
    const id = open({ codes: ["6907211000"], payment: "advance" });
    put(id, "PROFORMA", { currency: "USD", total: 10000, payAccount: "DE89 3704 0044 0532 0130 00" });
    // part of the price, which is the sale's own terms: Sila holds no figure and judges none (the owner, 1 November)
    const tf = put(id, "SETTLE", { currency: "USD", total: 3000, payAccount: "DE89370400440532013000" });
    expect(check(id, "transfer")).toMatchObject({ state: "pass" });
    expect(check(id, "transfer")!.detail.en).not.toMatch(/10,000|short/);
    // paid into another account than the proforma's: the mark of a diverted payment
    tf.payAccount = "GB33BUKB20201555555555";
    expect(check(id, "transfer")!.detail.en).toMatch(/went to account GB33BUKB20201555555555, not the proforma's/);
    expect(check(id, "transfer")!.state).toBe("warn");
    // in another currency than the proforma asks
    tf.payAccount = "DE89370400440532013000"; tf.currency = "EUR";
    expect(check(id, "transfer")!.detail.en).toBe("The transfer is in EUR, but the proforma asks USD");
    expect(check(id, "transfer")!.state).toBe("warn");
  });

  it("the importer reads it on its own lead too, while its broker hasn't accepted yet: its money may have gone where a forged e-mail sent it (B4 by hand on Test, 8 November)", () => {
    const id = open({ codes: ["6907211000"], payment: "advance", broker: "tpartner" });
    put(id, "PROFORMA", { currency: "USD", total: 12610, payAccount: "50200071234561" });
    put(id, "SETTLE", { currency: "USD", total: 12610, payAccount: "91802004567812" });
    file(id).checks = runChecks(st, file(id));
    const v = viewFor(st, "gorizont"), s = v.shipments.find((x) => x.id === id)!, p = Object.values(v.people).find((x) => x.org === "gorizont")!;
    const plan = planFor(s, { ws: "trade", org: v.orgs.gorizont, person: p, actor: imp, admin: true, licensed: false, st: v } as never, Date.now(), { L: (x: { en: string }) => x.en, lang: "en", tx: (en: string) => en } as never);
    const said = [plan.title, plan.body].map(String).join(" | ");
    expect(said).toMatch(/Waiting for .+ to confirm your payment arrived/);
    expect(said).toMatch(/It went to account 91802004567812, not the proforma's 50200071234561\. .+ has your bank's transfer confirmation/);
  });
});
