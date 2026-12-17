// A8-08 (regression of CA-03): goods of Iran's origin by road at Verkhny Lars (the crossing faces Georgia: Iran has no
// land border with Russia, so the truck came through Azerbaijan, or Armenia and Georgia) claim the EAEU–Iran agreement's
// rate, and the origin claim marks direct consignment "ok" with no document of the route. The rollback 4cfd12ae stopped
// asking the documents of direct delivery under an agreement; the claim still says the condition is met, though the
// file's own post shows the goods crossed a third country (Соглашение о свободной торговле ЕАЭС — Иран, ст. 6.9).
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { originClaim } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { withProducts } from "../products";

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true }); st = seed(AT); });

describe("A8-08: direct consignment of Iran's goods arriving by road", () => {
  it("is not said to be met when the crossing faces another country", () => {
    const id = COMMANDS.createShipment(st, { org: "gorizont", person: "p-sokolova" }, withProducts({
      mode: "land", country: "IR", post: "verkhny_lars", exporter: "ningbo", currency: "USD", incoterm: "DAP Vladikavkaz",
      codes: ["0804100000"], share: true, broker: "tpartner", payment: "open",
    }) as never) as string;
    const claim = originClaim(st, st.shipments.find((s) => s.id === id)!)!;
    expect(claim.deal?.agreement).toBe("eaeu-ir-fta-2023");
    expect(claim.proofs.find((p) => p.key === "direct")?.state).not.toBe("ok");
  });
});
