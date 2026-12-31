import { homeDay } from "../format";
import { nextWorkingDay } from "./home";
import { clock } from "./env";
import type { Declaration, DeclState, DocType, Shipment } from "./types";
import type { Bi } from "../i18n";
import { CUSTOMS_POSTS } from "./customs-bodies";

// ---- the declaration's facts (docs/build/FACTS-PLAN.md): where it stands, and customs' side of the file. A reader takes
// the declaration's record from here for what it states (its numbers, who prepared and approved it, when)
/** The declaration's record. */
export const declarationOf = (s: Pick<Shipment, "declaration">) => s.declaration;
/** the number customs gave the declaration on filing, before its release number */
export const tempNoOf = (s: Pick<Shipment, "declaration">) => s.declaration.tempNo;
/** The day a customs number in the form code/DDMMYY/number states, "2026-11-29": none where the number isn't in the form
 * customs gives it, or names no real day. The record of customs' own, read, not checked (Приложение A п. 2). */
export function registeredOn(number?: string): string | undefined {
  const m = /^\d{8}\/(\d{2})(\d{2})(\d{2})\/\d{7}$/.exec((number ?? "").trim());
  if (!m) return undefined;
  // (a two-digit year: 70 to 99 the last century's, so "99" reads 1999, not a day 73 years to come)
  const [d, mo, y] = [Number(m[1]), Number(m[2]), (Number(m[3]) >= 70 ? 1900 : 2000) + Number(m[3])], t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? `${y}-${m[2]}-${m[1]}` : undefined;
}
/** A customs office's name in the classifier of customs bodies (КТО) by its eight-digit code, none for a code it doesn't
 * hold. (The classifier writes some names from a small letter: «таможенный пост Аэропорт Внуково (пассажирский)».) */
export function officeName(code: string): string | undefined {
  const name = CUSTOMS_POSTS[code];
  return name ? name[0].toUpperCase() + name.slice(1) : undefined;
}
/**
 * The customs post that registered a declaration: the code its registration number begins with (the post's eight digits
 * in the classifier of customs bodies, КТО) and the post's name there. Since 1 December 2025 customs' system gives an
 * electronic declaration to an electronic declaration centre itself (by the kind of transport, the goods, where the
 * declarant is registered for tax and the centres' load; приказ Минфина России от 08.04.2025 № 45н), so Sila names none
 * before the declaration is registered (decision В-24): none for a number not in the form customs gives it.
 */
export function registeringPost(number?: string): { code: string; name?: Bi } | undefined {
  if (!registeredOn(number)) return undefined;
  const code = number!.trim().slice(0, 8), named = officeName(code);
  return { code, ...(named ? { name: { en: named, ru: named } } : {}) };
}
/** The post that registered the file's declaration, by its number once it has one (registeringPost). */
/** The declaration's registration number: the one customs gave on release, else the one it registered it under. */
export const declarationNo = (s: Pick<Shipment, "declaration">) => (s.declaration.finalNo ?? s.declaration.tempNo)?.trim() || undefined;
export const registeringPostOf = (s: Pick<Shipment, "declaration">) => registeringPost(s.declaration.tempNo) ?? registeringPost(s.declaration.finalNo);
/** The day the declaration was registered, the day whose Bank of Russia rates its figures use (ТК ЕАЭС ст. 38 п. 8,
 * ст. 52 п. 6; RF-05): the one its number states, else the day the broker recorded it as filed; none before. Goods released
 * before their declaration take the rates of the day the application was registered (ст. 120 п. 18), which its number
 * states, else the release's, given within hours of it (п. 19, ст. 119). */
export const registeredDay = (s: Pick<Shipment, "declaration">) => {
  const r = s.declaration.release;
  if (r?.early) return registeredOn(r.ref) ?? homeDay(r.on);
  return s.declaration.filedAt ? registeredOn(s.declaration.tempNo) ?? registeredOn(s.declaration.finalNo) ?? homeDay(s.declaration.filedAt) : undefined;
};
/** The day the goods arrive as the file can tell it: the expected day, today until it is known. */
export const arrivesOn = (s: { eta?: string }) => homeDay(s.eta ?? clock());
/**
 * The day whose rates and measures apply (ТК ЕАЭС ст. 6 п. 1: those in force on the day the declaration is registered):
 * its day once it is, before it the later of today and the day the goods arrive. Sila invents no "planned filing day"
 * (the owner, 7 December 2026, В-03).
 */
export const ratesDay = (s: { eta?: string; declaration?: Pick<Declaration, "release" | "filedAt" | "tempNo" | "finalNo"> }) => {
  const filed = s.declaration ? registeredDay({ declaration: s.declaration as Declaration }) : undefined, arrives = arrivesOn(s), today = homeDay(clock());
  return filed ?? (arrives > today ? arrives : today);
};
/**
 * The day a document must be in force on (Решение Совета ЕЭК № 130, Порядок, п. 9): a certificate or declaration of
 * conformity, and a type approval, on the day the declaration is registered (ratesDay); any other certificate, the day
 * the goods arrive.
 */
export const validOn = (s: { eta?: string; declaration?: Pick<Declaration, "release" | "filedAt" | "tempNo" | "finalNo"> }, type: DocType) =>
  type === "COC" || type === "DOCONF" || type === "TYPE" ? ratesDay(s) : arrivesOn(s);
/** Released before the declaration was filed, on the declarant's application (ТК ЕАЭС ст. 120): what it was filed on. */
export const releasedEarly = (s: Pick<Shipment, "declaration">) => s.declaration.release?.early;
/** The declaration still owed on goods released before it, until it is filed (ТК ЕАЭС ст. 120 п. 16; QA WL-05). */
export const declarationOwed = (s: Pick<Shipment, "declaration">) => !!releasedEarly(s) && !filedInCustoms(s);
/** The last day to file the declaration on goods released before it: the 10th of the month after the release, or the
 * next working day where that is a day off (ТК ЕАЭС ст. 120 п. 16, ст. 4 п. 6); none for any other release. */
export function declarationDueBy(s: Pick<Shipment, "declaration">): string | undefined {
  const r = s.declaration.release;
  if (!r?.early) return undefined;
  const [y, m] = homeDay(r.on).split("-").map(Number), t = new Date(Date.UTC(m === 12 ? y + 1 : y, m === 12 ? 0 : m, 10));
  return nextWorkingDay(t.toISOString().slice(0, 10));
}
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
/** What the broker preparing the declaration stated itself where no document gives it (actions.ts stateDeclarationBoxes):
 * the customs office of entry (графа 29), the preliminary information's number by road (графа 44), and a line's litres. */
export const statedBoxes = (s: Pick<Shipment, "declaration">) => ({ entryPost: s.declaration?.entryPost?.trim() || undefined, preNo: s.declaration?.preNo?.trim() || undefined,
  // (and by rail across a break of gauge, the wagons the goods arrive in, box 18: filing.ts changesGauge)
  wagons: s.declaration?.wagons?.trim() || undefined,
  // (and a goods line's litres, where excise is due by the litre and no confirmed line gives them: by the line's number)
  litres: s.declaration?.litres ?? {},
  // (and an item's Russian description for box 31, where its documents give none: by the item's number)
  desc31: s.declaration?.desc31 ?? {} });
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
/** That customs called the goods' physical examination, as recorded (only that: its result is customs', audit 3 BC-09). */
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
/** What customs' review covers, as the file states it (ТК ЕАЭС ст. 108 п. 1): the goods' origin, the delivery terms, the
 * codes, the value, and the parties (supplier, forwarder, broker). */
export const reviewedAs = (s: Pick<Shipment, "origin" | "incoterm" | "lines" | "exporter" | "importer" | "forwarder" | "broker">): Record<string, string> => ({
  origin: `${s.origin.country}|${s.origin.from ?? ""}`, terms: s.incoterm, codes: s.lines.map((l) => l.hs).join(","), value: s.lines.map((l) => l.value).join(","),
  parties: [s.importer, s.exporter, s.forwarder ?? "", s.broker ?? ""].join("|"),
});
/** What of the particulars it covered has changed since customs reviewed the file, not said yet (`extra`: what the caller
 * knows changed, a new version of a document); none where the review has no record of them. */
export const reviewStale = (s: Pick<Shipment, "customs" | "origin" | "incoterm" | "lines" | "exporter" | "importer" | "forwarder" | "broker">, extra: string[] = []): string[] => {
  const r = s.customs?.reviewed;
  if (!r) return [];
  const now = reviewedAs(s), keys = [...Object.keys(now).filter((k) => !!r.as && now[k] !== r.as[k]), ...extra];
  return [...new Set(keys)].filter((k) => !r.changed?.keys.includes(k));
};
/** Customs' review stands: made, and none of what it covered has changed since. */
/** A review customs recorded in time, before the goods arrived (brief.ts counts them). */
export const reviewedInTime = (s: Pick<Shipment, "customs">) => !!s.customs?.reviewed && !s.customs.reviewed.late;
/** What changed on the file after customs' review, by its fields; undefined while the review stands or none was made. */
export const reviewChanges = (s: Pick<Shipment, "customs">) => s.customs?.reviewed?.changed?.keys;
/** The declaration nobody prepared on this file because the broker who had was replaced (actions.ts dropBrokersDraft, A7-02). */
export const draftDropped = (s: Pick<Shipment, "declaration">) => s.declaration.state === "not_ready" && !!s.declaration.droppedFrom;
export const reviewStands = (s: Pick<Shipment, "customs">) => !!s.customs?.reviewed && !s.customs.reviewed.changed;
/** Customs' review as its record (PP-01, filing.ts reviewRecord): its number, how many documents and checks it covered,
 * customs' questions open then; none for a mark recorded before it had a number. */
export const reviewRecordOf = (s: Pick<Shipment, "customs">) => {
  const r = s.customs?.reviewed;
  return r?.no ? { no: r.no, docs: r.docs?.length ?? 0, checks: r.checks ?? 0, remarks: r.remarks ?? 0 } : undefined;
};
export const customsQuestions = (s: Pick<Shipment, "customs">) => s.customs?.questions ?? [];
/** The file's documents released to parties by the importer (who, which documents, when). */
export const releasesOf = (s: Pick<Shipment, "releases">) => s.releases ?? [];
