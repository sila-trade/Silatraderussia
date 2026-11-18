import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";

// Customs looks a file up by the numbers it already uses: the transport document's number, the truck's plate, the
// flight. They come from the transport document itself, whether or not the importer typed one when opening the file.

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const by = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });

beforeEach(() => { resetEnv(); st = seed(AT); setEnv({ fabricate: false }); });

describe("a transport document sent into a file", () => {
  it("gives the file its number and the truck's plate; a corrected one replaces them", () => {
    const s = file("SF-26-0389");
    const it = s.checklist.find((i) => i.type === "CMR")!;
    s.refs = { ...s.refs, cmr: undefined, plate: undefined };
    if (it.doc) { it.doc = undefined; it.state = "to_submit"; }
    FORM.submitDocument(st, by(it.owner), s.id, it.key, { name: "cmr.pdf", size: 1000 }, "link", undefined, { number: "CMR-26-7781", plate: "KSA 4410 TRD" });
    expect([file(s.id).refs.cmr, file(s.id).refs.plate]).toEqual(["CMR-26-7781", "KSA 4410 TRD"]);
    COMMANDS.returnItem(st, by(s.importer), s.id, it.key, { en: "Wrong number", ar: "الرقم خطأ" });
    FORM.submitDocument(st, by(it.owner), s.id, it.key, { name: "cmr2.pdf", size: 1000 }, "link", undefined, { number: "CMR-26-7782", plate: "KSA 4410 TRD" });
    expect(file(s.id).refs.cmr).toBe("CMR-26-7782");
  });

  it("keeps a number the importer gave that the document doesn't contradict", () => {
    const s = file("SF-26-0389");
    const it = s.checklist.find((i) => i.type === "CMR")!;
    s.refs = { ...s.refs, cmr: "CMR-FROM-IMPORTER" };
    if (it.doc) { it.doc = undefined; it.state = "to_submit"; }
    FORM.submitDocument(st, by(it.owner), s.id, it.key, { name: "cmr.pdf", size: 1000 }, "link", undefined, { number: "CMR-26-7781" });
    expect(file(s.id).refs.cmr).toBe("CMR-FROM-IMPORTER");
  });
});
