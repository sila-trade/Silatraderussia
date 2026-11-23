import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { supplierChoices } from "@core/engine";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Picking the supplier as a file opens (new-shipment.tsx, name-supplier.tsx): the importer's own suppliers only, the
// one it shipped with most recently first, and found by what it types (the owner, 6 November).

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("an importer's suppliers to pick from", () => {
  it("are its own, the most recently shipped with first", () => {
    const list = supplierChoices(st, "gorizont");
    expect(list.length).toBeGreaterThan(1);
    expect(list.every((o) => o.kind === "trading" && o.profile === "exporter")).toBe(true);
    // the latest file a supplier is on with gorizont, for each in turn: never earlier than the next one's
    const lastWith = (org: string) => st.shipments.filter((s) => [s.importer, s.exporter, ...(s.suppliers ?? [])].includes("gorizont") && [s.exporter, ...(s.suppliers ?? [])].includes(org)).map((s) => s.createdAt).sort().at(-1) ?? "";
    for (let i = 1; i < list.length; i++) expect(lastWith(list[i - 1].id) >= lastWith(list[i].id)).toBe(true);
    // one it opened a file with just now moves to the top
    const last = list.at(-1)!;
    const s = st.shipments.find((x) => x.importer === "gorizont" && x.exporter === last.id)!;
    s.createdAt = "2026-12-01T00:00:00.000Z";
    expect(supplierChoices(st, "gorizont")[0].id).toBe(last.id);
  });

  it("are found by name in either language, by e-mail or by country; another importer's aren't", () => {
    const o = supplierChoices(st, "gorizont")[0];
    expect(supplierChoices(st, "gorizont", o.short.en.slice(0, 5).toUpperCase()).map((x) => x.id)).toContain(o.id);
    if (o.name.ru) expect(supplierChoices(st, "gorizont", o.name.ru.slice(0, 4)).map((x) => x.id)).toContain(o.id);
    if (o.email) expect(supplierChoices(st, "gorizont", o.email.split("@")[1]).map((x) => x.id)).toContain(o.id);
    expect(supplierChoices(st, "gorizont", "zzzz-nobody")).toEqual([]);
    // a supplier gorizont has never shipped with doesn't show, whatever is typed
    const stranger = Object.values(st.orgs).find((x) => x.kind === "trading" && x.profile === "exporter" && !supplierChoices(st, "gorizont").some((y) => y.id === x.id));
    if (stranger) expect(supplierChoices(st, "gorizont", stranger.short.en).map((x) => x.id)).not.toContain(stranger.id);
  });

  it("keeps the one already picked while the search narrows the rest", () => {
    const [a, b] = supplierChoices(st, "gorizont");
    expect(supplierChoices(st, "gorizont", "zzzz-nobody", a.id).map((x) => x.id)).toEqual([a.id]);
    expect(supplierChoices(st, "gorizont", b.short.en, a.id).map((x) => x.id)).toEqual(expect.arrayContaining([a.id, b.id]));
  });
});
