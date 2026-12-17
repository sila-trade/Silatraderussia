import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "../form";
import { isClosed } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { setRates } from "@core/tariff";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { withProducts } from "../products";

// A8-04 (regression of QA RC-05, part): goods of the Union from Kazakhstan. Besides the заявление о ввозе to the tax
// authority, the Russian party must file the статистическая форма учета перемещения товаров with customs, through the
// FCS's personal account, by the 10th working day of the month after it received the goods (ПП РФ № 891 от 19.06.2020,
// Правила п. 2, 7; КоАП ст. 19.7.13). Sila asks for no such form and closes the file once the заявление is in.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const actor = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left && st.people[p.id])!.id });
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const row = (id: string, t: string) => file(id).checklist.find((i) => i.type === t && !i.question);
const send = (id: string, t: string, fields: Record<string, unknown>) =>
  FORM.submitDocument(st, actor(row(id, t)!.owner), id, row(id, t)!.key, pdf(`${t}-${id}`), "link", undefined, fields as never);
const open = (country: string) => COMMANDS.createShipment(st, imp, withProducts({ mode: "rail", country, post: "moscow_rail",
  exporter: "ningbo", currency: "USD", incoterm: "CPT Moscow", codes: ["6109100000"], share: false, payment: "open", etd: "2026-10-05", eta: "2026-10-15" }) as never) as string;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); setRates({ USD: 80 }, { date: "2026-10-01", source: "Bank of Russia" }); });

describe("A8-04: a file of goods of the Union asks for the statistical form", () => {
  it("has a row for the статистическая форма учета перемещения товаров, and isn't done on the заявление alone", () => {
    const id = open("KZ");
    const rows = JSON.stringify(file(id).checklist);
    // the form, by its name or the decree that sets it
    expect(rows, "no row for the statistical form (ПП № 891)").toMatch(/статистическ|statistical form|891/i);
    send(id, "TAXAPP", { number: "1", date: "2026-10-01" });
    expect(isClosed(file(id)), "closed with the statistical form not filed").toBe(false);
  });
});
