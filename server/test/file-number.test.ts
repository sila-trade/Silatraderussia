import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// The demo numbers a new file as the server does: the next in the sequence after the highest the state holds, never a
// number made up when the one after the seed's is taken.

const AT = "2026-10-01T09:00:00.000Z";
const importer = { org: "gorizont", person: "p-sokolova" };
let st: State;
const num = (id: string) => Number(id.slice(6));
const open = (country: string) => COMMANDS.createShipment(st, importer, withProducts({ mode: "sea", country, post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg", payment: "open", billKind: "swb", share: true, codes: ["9403301100"] }) as never) as string;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); installServerEnv(); setEnv({ fabricate: false }); st = seed(AT); });

describe("a new file's number", () => {
  it("is the next after the highest on the state, file after file", () => {
    const top = Math.max(...st.shipments.map((s) => num(s.id)));
    const a = open("CN"), b = open("CN");
    expect([a, b].map(num)).toEqual([top + 1, top + 2]);
    expect(a).toMatch(/^SF-26-\d{4}$/);
  });
});
