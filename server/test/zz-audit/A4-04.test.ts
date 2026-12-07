// A4-04 (audit, 7 Dec 2026): the officer's request for the export declaration (customs-card.ts exportCard.ask), sent to
// the importer's side as the question's text, is a sentence built by hand outside the message catalogue, with the
// country in the nominative after «в»: «…поданную в Индия, с ее номером».
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { exportCard } from "@core/customs-card";
import { atCustoms } from "@core/policy";
import { installServerEnv } from "../../src/core/env";

const AT = "2026-11-01T09:00:00.000Z";
let st: State;
beforeAll(() => { installServerEnv(); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("A4-04 the export declaration ask reads as Russian", () => {
  it("names the country of export in the prepositional case", () => {
    const ask = (id: string) => exportCard(st, st.shipments.find((s) => s.id === id)!, "customs").ask?.ru ?? "";
    expect(st.shipments.filter(atCustoms).length).toBeGreaterThan(0);
    expect(ask("SF-26-0398")).toContain("поданную в Индии,");
    expect(ask("SF-26-0389")).toContain("поданную в Турции,");
    expect(ask("SF-26-0361")).toContain("поданную в Китае,");
  });
});
