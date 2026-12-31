import { DOC_GROUPS } from "./catalog";
import { asksCorrected, CHECK, isDeclared, plainError } from "./engine";
import { rowDocId, sentBack } from "./rows";
import type { Check, Shipment, State } from "./types";

// ---- what the file's checks leave open (docs/build/FACTS-PLAN.md, step 3): one list, each finding with who settles it
// and whether it holds the authorised signatory's approval. Every reader takes it from here: the importer's step (plan.ts),
// the broker's signing step (procedure.ts approveBlockers), what a party has to do on the file (checklist-card.ts) and
// the morning e-mail (actions.ts sendDigests), so a finding added to the checks reaches all of them by itself. Two did
// not: the invoice's origin and its prices reached the importer's step, each by hand, and the codes that differ from
// the file's reached neither the importer's step nor the signing step (manual run E1, D797, D798).

/** A finding of the file's checks that someone settles. */
export type Flag = {
  check: Check;
  /**
   * `error`: a plain error (engine.ts plainError), which holds the approval until it is put right. `price`: the invoice's
   * prices against the proforma, the importer's to confirm or have corrected. `difference`: a document that differs from
   * the file where the importer (and its broker) says which is right: the invoice's origin, a code. `reference`: a
   * transport reference that fails its own check digit, its sender's to correct.
   */
  kind: "error" | "price" | "difference" | "reference";
  /** Holds the authorised signatory's approval of the declaration until it is settled. */
  holds: boolean;
  /** The company that settles it: the sender of the document it is on, or the importer where it decides. */
  settles: string;
};

/** The sender of the document a check is about, where one of the file's rows holds it. */
const senderOf = (s: Pick<Shipment, "checklist">, c: Check) => s.checklist.find((it) => !!rowDocId(it) && c.docs.includes(rowDocId(it)!))?.owner;

/**
 * A document the check is about is back with its sender for correction: what the check found waits for the corrected
 * version, whose checks say it again if it still holds (manual run E1 again: the importer was asked to confirm the
 * invoice's prices and to correct the file's origin while the same invoice, sent back as one issued for another file,
 * read "nothing for you to do until it is corrected").
 */
const awaitsCorrection = (s: Pick<Shipment, "checklist">, c: Check) => s.checklist.some((it) => sentBack(it) && !!rowDocId(it) && c.docs.includes(rowDocId(it)!));

/**
 * A failed check on a document a body's decision rests on (the veterinary, phytosanitary or health certificate, the
 * import permit, the certificate of conformity: DOC_GROUPS.coversGoods): it is the document the body checks the goods
 * against, so the step that uses it, the declaration's signing, waits until it is put right (the owner, c66). A bar on
 * the goods is never one (plainError).
 */
const onBodysDocument = (st: Pick<State, "docs">, c: Check) => c.state === "fail" && !c.bars
  && c.docs.some((id) => (DOC_GROUPS.coversGoods as readonly string[]).includes(st.docs[id]?.type ?? ""));

/** What the file's checks leave open, in the order a reader says them: what holds first, then the importer's decisions. */
export function flagsOnFile(st: Pick<State, "docs">, s: Pick<Shipment, "checks" | "checklist" | "importer" | "declaration">): Flag[] {
  const out: Flag[] = [];
  for (const c of s.checks) if (plainError(c) || onBodysDocument(st, c)) out.push({ check: c, kind: "error", holds: true, settles: senderOf(s, c) ?? s.importer });
  // (a decision on a document back with its sender waits for the corrected version: awaitsCorrection)
  const open = s.checks.filter((c) => !awaitsCorrection(s, c));
  for (const c of open) if (c.key === CHECK.proforma && c.state === "warn") out.push({ check: c, kind: "price", holds: false, settles: s.importer });
  // (the origin before the codes: the order the importer's step and the signing step said them in)
  // (a difference is the importer's and its broker's decision until the authorised signatory approves the declaration, which
  // states the file's origin and codes: the decision is taken then, and the file's codes no longer change. Manual run E1
  // again: filed with the broker's code, the importer's step still read "correct the file's")
  const differ = isDeclared(s) ? [] : open.filter((c) => asksCorrected(st, c)).sort((a, b) => Number(a.key !== CHECK.origin) - Number(b.key !== CHECK.origin));
  for (const c of differ) out.push({ check: c, kind: "difference", holds: false, settles: s.importer });
  for (const c of open) if (c.key === CHECK.references && c.state === "warn") out.push({ check: c, kind: "reference", holds: false, settles: senderOf(s, c) ?? s.importer });
  return out;
}

/** What a company settles of them. */
export const flagsFor = (st: Pick<State, "docs">, s: Pick<Shipment, "checks" | "checklist" | "importer" | "declaration">, org: string) =>
  flagsOnFile(st, s).filter((f) => f.settles === org);
