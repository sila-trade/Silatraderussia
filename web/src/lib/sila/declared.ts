import { homeDay } from "../format";
import type { Declaration, DeclState, Shipment } from "./types";

// ---- the declaration's facts (docs/build/FACTS-PLAN.md): where it stands, and customs' side of the file. A reader takes
// the declaration's record from here for what it states (its numbers, who prepared and approved it, when)
/** The declaration's record. */
export const declarationOf = (s: Pick<Shipment, "declaration">) => s.declaration;
/** The day the broker recorded the declaration as filed, the day whose Bank of Russia rates its figures use (ТК ЕАЭС ст. 38 п. 8,
 * ст. 52 п. 6; RF-05); none before. */
export const registeredDay = (s: Pick<Shipment, "declaration">) => (s.declaration.filedAt ? homeDay(s.declaration.filedAt) : undefined);
/** What each consignment's declaration records on its own (QA CF-07); the rest (what customs decided on the goods, the
 * filing package) is the file's. */
export const OWN_DT: readonly (keyof Declaration)[] = ["state", "preparedBy", "preparedAt", "approvedBy", "approvedAt", "tempNo", "filedAt", "finalNo", "outcome", "auditedAt", "method", "undone"];
export const ownDeclaration = (d: Declaration) => Object.fromEntries(OWN_DT.map((k) => [k, d[k]]).filter(([, x]) => x !== undefined)) as Declaration;
const STAGES: DeclState[] = ["not_ready", "draft", "approved", "filed", "audited", "released"];
/** How far a declaration is: its stage's place among them, the least advanced first. */
export const declAdvance = (d: Pick<Declaration, "state">) => STAGES.indexOf(d.state);
/** A consignment's declaration, by its consignor, with the file's own records: of a file with none of the consignments'
 * own yet (one prepared, approved or filed as one before they were declared each on its own), the file's is each one's. */
export const consignmentDeclaration = (s: Pick<Shipment, "declaration" | "declarations">, consignor: string): Declaration =>
  ({ ...filesOwn(s.declaration), ...ownDeclaration(s.declarations?.[consignor] ?? (s.declarations ? { state: "not_ready" } : s.declaration)) });
/** What a declaration records for the whole file (OWN_DT). */
const filesOwn = (d: Declaration) => Object.fromEntries(Object.entries(d).filter(([k]) => !OWN_DT.includes(k as keyof Declaration))) as Omit<Declaration, "state">;
/**
 * The file's declaration from its consignments' (QA CF-07): the least advanced one's own record (the file is declared,
 * filed or released once every one is), the latest of those at that stage, with the file's own records.
 */
export const fileDeclaration = (file: Declaration, each: Declaration[]): Declaration => {
  const last = (d: Declaration) => d.filedAt ?? d.approvedAt ?? d.preparedAt ?? "";
  const behind = [...each].sort((x, y) => declAdvance(x) - declAdvance(y) || last(y).localeCompare(last(x)))[0];
  return behind ? { ...filesOwn(file), ...ownDeclaration(behind) } : file;
};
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
