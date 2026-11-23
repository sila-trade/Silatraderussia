import type { Bi } from "../i18n";
import { DOC } from "./catalog";
import { matchesForWords } from "./count-words";
import type { Shipment, State } from "./types";
import { declarationOf } from "./engine";

// Looking a number up on a customs or agency desk (components/sila/lookup.tsx), as the screen matches it and as the
// server finds files at posts the desk doesn't hold (server: core/projection.ts, lookupFiles).

/** A number as a file's numbers are compared with it: lower case, without spaces. */
export const lookupKey = (q: string) => q.trim().toLowerCase().replace(/\s/g, "");

/** Whether a file carries the number: one of its own references, or the number of a document on it the viewer sees. */
export const carries = (st: Pick<State, "docs">, s: Shipment, k: string) =>
  !!k && [s.id, s.refs.invoice, s.refs.bl, s.refs.awb, s.refs.cmr, s.refs.do, s.refs.container, s.refs.plate, declarationOf(s).tempNo, declarationOf(s).finalNo, ...s.docs.map((id) => st.docs[id]?.number)]
    .some((x) => x?.toLowerCase().replace(/\s/g, "").includes(k));

/** The documents the viewer sees registered under the number, or with that fingerprint. */
export const registered = (st: Pick<State, "docs">, q: string) => {
  const k = q.trim().toLowerCase();
  return k ? Object.values(st.docs).filter((d) => d.number.toLowerCase() === k || d.fingerprint === k) : [];
};

/** The look-up page for a desk (lookup.tsx Lookup): the files it can see that carry the number, and the documents
 * registered under it, each viewable where its file was sent to the desk; said as the desk is (customs or an agency). */
export function lookupPage(st: State, visible: Shipment[], q: string, agency: boolean) {
  const k = q.trim().toLowerCase();
  if (!k) return undefined;
  const files = visible.filter((s) => carries(st, s, lookupKey(k)));
  const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });
  return {
    data: { files: files.map((s) => s.id) },
    title: matchesForWords(files.length, q),
    none: agency ? b("No file sent to you carries this number.", "لا يحمل أي ملف مرسل إليكم هذا الرقم.", "Ни одно направленное вам досье не имеет этого номера.") : b("No file sent to customs carries this number.", "لا يحمل أي ملف مرسل إلى الجمارك هذا الرقم.", "Ни одно направленное в таможню досье не имеет этого номера."),
    docs: registered(st, k).map((d) => ({
      data: { doc: d.id, open: visible.some((x) => x.id === d.shipment) || !d.shipment },
      name: DOC[d.type].name, from: st.orgs[d.submittedBy]?.short,
      closed: agency ? b("Genuine. File not sent to you", "أصلي، الملف غير مرسل إليكم", "Подлинный. Досье вам не направлялось") : b("Genuine. File not sent to customs", "أصلي، الملف غير مرسل إلى الجمارك", "Подлинный. Досье в таможню не направлялось"),
    })),
  };
}
