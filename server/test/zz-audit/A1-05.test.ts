import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { runChecks } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { wagonOk } from "../../src/reader/rules";
import { FORM } from "../form";
import { withProducts } from "../products";

// A1-05. A 1520 mm railway's wagon number is eight digits, the eighth the check digit of the seven before it (weights
// 2-1-2-1-2-1-2, the products' digits summed, the digit that makes the sum a multiple of ten: OSJD/UIC leaflet О 913,
// the 8-digit freight wagon numbering). The reader knows it (server/src/reader/rules.ts wagonOk); the file's own check
// of transport references (engine.ts runChecks, "references") only counts the eight digits ("needs source: the wagon
// number's check digit, QA DCT-09"), so a mistyped wagon on a rail consignment note passes, as a container would not.

const AT = "2026-12-01T09:00:00.000Z";
let st: State;
const supplier = { org: "ningbo", person: "p-chen" }, importer = { org: "gorizont", person: "p-sokolova" };
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("A1-05: a wagon number's check digit on the rail consignment note", () => {
  it("62847728 holds (the rule's own example), 62847720 was mistyped", () => {
    expect(wagonOk("62847728")).toBe(true);
    expect(wagonOk("62847720")).toBe(false);
  });

  it("the file's check says the mistyped wagon, as it says a mistyped container", () => {
    const id = COMMANDS.createShipment(st, importer, withProducts({ mode: "rail", country: "CN", post: "zabaikalsk", exporter: "ningbo", currency: "USD", incoterm: "CPT Zabaikalsk", payment: "open", share: true, codes: ["9405420039"] })) as string;
    const s = () => st.shipments.find((x) => x.id === id)!;
    const cim = s().checklist.find((i) => i.type === "CIM")!;
    FORM.submitDocument(st, supplier, id, cim.key, { name: "CIM.pdf", size: 1000 }, "link", { dates: { etd: "2026-11-20", eta: "2026-12-10" } } as never,
      { number: "SMGS-26-0047713", consignee: "gorizont", container: "62847720" } as never);
    const refs = runChecks(st, s()).find((c) => c.key === "references");
    expect(refs?.state).toBe("warn");
    expect(refs?.detail.en ?? "").toContain("62847720");
  });
});
