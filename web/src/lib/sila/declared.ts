import type { Shipment } from "./types";

// ---- the declaration's facts (docs/build/FACTS-PLAN.md): where it stands, and customs' side of the file. A reader takes
// the declaration's record from here for what it states (its numbers, who prepared and approved it, when)
/** The declaration's record. */
export const declarationOf = (s: Pick<Shipment, "declaration">) => s.declaration;
/** The valuation method the broker chose (графа 43), if it chose one (WL-10). */
export const chosenMethod = (s: Pick<Shipment, "declaration">) => s.declaration.method;
/**
 * The method of customs valuation the declaration states (графа 43): the broker's choice, else the transaction value,
 * the first, on a sale; goods sent free of charge have no sale to value (ТК ЕАЭС ст. 39 п. 1), so none until the
 * broker chooses one of the others (WL-10).
 */
export const valuationMethod = (s: Pick<Shipment, "declaration" | "payment">) => s.declaration.method ?? (s.payment === "ncv" ? undefined : 1);
/** Where the declaration stands: not prepared, prepared (a draft), approved, filed, audited, released. */
export const declStage = (s: Pick<Shipment, "declaration">) => s.declaration.state;
/** Still being prepared: not approved yet (not prepared, or a draft). */
export const beingPrepared = (s: Pick<Shipment, "declaration">) => s.declaration.state === "not_ready" || s.declaration.state === "draft";
/** Filed in the customs system (and on: audited, released). */
export const filedInCustoms = (s: Pick<Shipment, "declaration">) => ["filed", "audited", "released"].includes(s.declaration.state);
/** Customs released the goods, as the importer's side recorded it from the customs system: its record. */
export const releaseOf = (s: Pick<Shipment, "declaration">) => s.declaration.release;
/** Goods an agency refused: their re-export or destruction as recorded: its record. */
export const disposalOf = (s: Pick<Shipment, "declaration">) => s.declaration.disposal;
/** The filings that came to nothing before this one (refused, withdrawn, release refused), as recorded (QA WL-03). */
export const undoneFilings = (s: Pick<Shipment, "declaration">) => s.declaration.undone ?? [];
/** The goods' physical examination and its result, as recorded. */
export const examinationOf = (s: Pick<Shipment, "declaration">) => s.declaration.examination;
/** The duty customs asked, and whether it is paid. */
export const dutyOf = (s: Pick<Shipment, "declaration">) => s.declaration.duty;
export const dutyPaid = (s: Pick<Shipment, "declaration">) => !!s.declaration.duty?.paidAt;
/** Customs' side of the file: the importer's consent to share it before arrival, its reaching the post, customs' review,
 * questions, notes and views. */
export const customsSide = (s: Pick<Shipment, "customs">) => s.customs;
export const sharedWithCustoms = (s: Pick<Shipment, "customs">) => !!s.customs?.shared;
export const customsDeclined = (s: Pick<Shipment, "customs">) => !!s.customs?.declined;
export const sharesOnAccept = (s: Pick<Shipment, "customs">) => !!s.customs?.shareOnAccept;
export const reachedCustomsAt = (s: Pick<Shipment, "customs">) => s.customs?.reachedAt;
export const customsReview = (s: Pick<Shipment, "customs">) => s.customs?.reviewed;
/** Customs' review as its record (PP-01, filing.ts reviewRecord): its number, how many documents and checks it covered,
 * customs' questions open then; none for a mark recorded before it had a number. */
export const reviewRecordOf = (s: Pick<Shipment, "customs">) => {
  const r = s.customs?.reviewed;
  return r?.no ? { no: r.no, docs: r.docs?.length ?? 0, checks: r.checks ?? 0, remarks: r.remarks ?? 0 } : undefined;
};
export const customsQuestions = (s: Pick<Shipment, "customs">) => s.customs?.questions ?? [];
/** The file's documents released to parties by the importer (who, which documents, when). */
export const releasesOf = (s: Pick<Shipment, "releases">) => s.releases ?? [];
