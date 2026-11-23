import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { Doc, Mail, Notice, Shipment, State } from "@core/types";
import { leaks } from "@core/workflow/sees";
import { messageProblems } from "@core/workflow/messages";

// The guards every journey walk runs at each step (journeys.test.ts snapshot): they must catch what they are there
// for, or a clean walk proves nothing. Each is shown a planted defect and must name it.

const AT = "2026-10-01T09:00:00.000Z";
let st: State, s: Shipment;
const notice = (org: string, title: string, x: Partial<Notice> = {}): Notice =>
  ({ id: `N-${Math.random()}`, ws: "trade", org, at: AT, title: { en: title, ar: title }, body: { en: "", ar: "" }, href: `/shipment?id=${s.id}`, read: false, ...x });
const mail = (to: string, subject: string): Mail => ({ id: `M-${Math.random()}`, at: AT, to, email: `${to}@example.com`, shipment: s.id, subject: { en: subject, ar: subject } });

beforeEach(() => {
  resetEnv(); setEnv({ fabricate: false });
  st = seed(AT);
  const id = COMMANDS.createShipment(st, { org: "gorizont", person: "p-sokolova" }, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB", payment: "advance", billKind: "paper", share: false, codes: ["9403301100"] }) as string;
  s = st.shipments.find((x) => x.id === id)!;
});

describe("the routing guard (workflow/sees.ts)", () => {
  it("finds no leak on a file as Sila routes it, and names the one planted", () => {
    const pf = { id: "D-PF", type: "PROFORMA", shipment: s.id, number: "PF-1", issuer: "ningbo", submittedBy: "ningbo", person: "p-chen", at: AT, date: AT, version: 1, fingerprint: "x", source: "link", currency: "USD", total: 1000 } as Doc;
    st.docs[pf.id] = pf;
    s.docs.push(pf.id);
    s.line = "pearl";
    expect(leaks(st, s)).toEqual([]);
    // planted: the proforma made the line's draft bill, so the line sees the sale's offer
    s.bl = { doc: pf.id, shipper: "pearl" } as Shipment["bl"];
    expect(leaks(st, s)).toEqual([expect.objectContaining({ org: "pearl", doc: "D-PF", role: "carrier" })]);
  });
});

describe("the message guard (workflow/messages.ts)", () => {
  it("passes a step's single notice to a party on the file", () => {
    expect(messageProblems(st, s, [notice("ningbo", `Gulf sent you documents · ${s.id}`)], [mail("ningbo", `Documents for ${s.id}`)])).toEqual([]);
  });

  it("names news sent twice, to a company with no part, a per-file e-mail to customs, and a document the reader can't see", () => {
    const twice = notice("ningbo", `Something happened · ${s.id}`);
    const found = messageProblems(st, s, [twice, { ...twice, id: "N-2" }, notice("dalprodukt", `News · ${s.id}`), notice("ningbo", `Gulf sent you the commercial invoice · ${s.id}`)],
      [mail("fts", `File ${s.id}`), mail("mumbai", `File ${s.id}`)]);
    expect(found).toEqual(expect.arrayContaining([
      expect.stringMatching(/^told twice in one step: Something happened/),
      expect.stringMatching(/is told "News · .*" about a file it has no part in/),
      expect.stringMatching(/is e-mailed "File .*" about a file it has no part in/),
      expect.stringMatching(/is e-mailed "File .*" for one file/),
      expect.stringMatching(/is told "Gulf sent you the commercial invoice · .*" but sees no commercial invoice on the file/),
    ]));
    expect(found).toHaveLength(5);
  });

  it("names a notice or e-mail that names its own reader, but not a name inside a longer one", () => {
    const imp = st.orgs.gorizont.short.en, sup = st.orgs.ningbo.short.en;
    expect(messageProblems(st, s, [notice("gorizont", `${sup} sent its documents · ${s.id}`)], [mail("ningbo", `${imp} needs your invoice · ${s.id}`)])).toEqual([]);
    const found = messageProblems(st, s, [notice("ningbo", `Supplier: ${sup} · ${s.id}`)], [mail("gorizont", `Documents released to ${imp} · ${s.id}`)]);
    expect(found).toEqual([expect.stringMatching(/is named in a notice to it: "Supplier: /), expect.stringMatching(/is named in an e-mail to it: "Documents released to /)]);
    // (customs reads "Najm Customs Brokerage", a broker's name, not its own)
    st.orgs.najm = { ...st.orgs.tpartner, id: "najm", name: { en: "Najm Customs Brokerage", ar: "نجم للتخليص الجمركي" }, short: { en: "Najm Customs Brokerage", ar: "نجم للتخليص الجمركي" } };
    expect(messageProblems(st, s, [notice("fts", `Declaration approved · ${s.id}`, { body: { en: "Najm Customs Brokerage files it in the customs system", ar: "" } })], [])).toEqual([]);
  });
});
