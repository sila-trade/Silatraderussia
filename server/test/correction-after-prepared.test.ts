import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { Shipment, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Finding 69 (fix AA): the file's details corrected after the broker prepared the declaration. What the declaration
// states changed, so it is prepared again from the corrected file: back to be prepared, said in the history and to the
// broker.

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
const prepared = () => st.shipments.find((s) => s.declaration.state === "draft" && s.broker && !s.cancelled && st.orgs[s.importer]?.kind === "trading")!;
const as = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("a correction after the declaration was prepared", () => {
  it("the origin corrected: the declaration goes back to be prepared, the broker told", () => {
    const s: Shipment = prepared();
    expect(s).toBeTruthy();
    const other = s.origin.country === "VN" ? "IN" : "VN";
    COMMANDS.correctDetails(st, as(s.importer), s.id, { origin: other });
    const now = st.shipments.find((x) => x.id === s.id)!;
    expect(now.declaration.state).toBe("not_ready");
    expect(now.declaration.preparedBy).toBeUndefined();
    expect(now.events.some((e) => e.action.en === "The declaration is to be prepared again: the file's details changed after it was prepared")).toBe(true);
    const told = st.notices.find((n) => n.org === s.broker && /corrected the shipment's details · /.test(n.title.en));
    expect(told?.body.en).toMatch(/Declaration: prepared → to prepare again, from the corrected file/);
  });
});
