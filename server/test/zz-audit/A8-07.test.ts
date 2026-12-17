// A8-07 (regression of RL-09): a contract on Incoterms 2010 terms can't be opened as a file. The EAEU classifier of
// delivery terms for box 20 (Решение КТС № 378, приложение 13, в ред. Решения Коллегии ЕЭК № 154 от 24.11.2020) keeps
// DAT beside DPU, and ICC lets parties keep contracting on Incoterms 2010; Sila refuses "DAT …" with incoterm_rule and has
// no field for the edition, so the broker's box 20 can only show DPU or DAP, not the contract's term.
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { withProducts } from "../products";

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true }); st = seed(AT); });

describe("A8-07: a file on the contract's Incoterms 2010 term", () => {
  it("opens with DAT, the term box 20's classifier keeps, and keeps it", () => {
    const open = () => COMMANDS.createShipment(st, { org: "gorizont", person: "p-sokolova" }, withProducts({
      mode: "land", country: "TR", post: "lvovsky", exporter: "ningbo", currency: "USD", incoterm: "DAT Moscow (Incoterms 2010)",
      codes: ["6403999800"], share: true, broker: "tpartner", payment: "open",
    }) as never) as string;
    expect(open).not.toThrow();
    const id = st.shipments.at(0)!.id;
    expect(st.shipments.find((s) => s.id === id)!.incoterm).toMatch(/^DAT Moscow/);
  });
});
