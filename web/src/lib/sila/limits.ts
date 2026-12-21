import { counted, msg, inLang } from "./msg";
import type { Entered } from "./actions";
import { ENTERED_LIMITS, LINE_MAX } from "./types";

/** The counts and ranges Sila takes beyond a field's length (ENTERED_LIMITS), as the server holds them, each said with
 *  its field before signing (the server's refusal reads only that something isn't in the form it expects). */
export function overLimit(e: Entered, tx: (en: string, ru?: string) => string): string | null {
  const L = ENTERED_LIMITS;
  if ((e.lines?.length ?? 0) > L.lines) return inLang(tx, msg("limits.overLimit.1", { lines: { code: `${L.lines}` } }));
  const bad = (e.lines ?? []).findIndex((l) => l.packages !== undefined && !Number.isInteger(l.packages));
  if (bad >= 0) return inLang(tx, msg("limits.overLimit.2", { bad: { code: `${bad + 1}` } }));
  if (e.pallets !== undefined && !Number.isInteger(e.pallets)) return tx("The pallets are a whole number.", "Количество поддонов — целое число.");
  if (e.packages !== undefined && !Number.isInteger(e.packages)) return tx("The packages are a whole number.", "Количество мест — целое число.");
  const c = e.covers;
  if (c?.packages !== undefined && !Number.isInteger(c.packages)) return tx("The packages it covers are a whole number.", "Количество мест, на которое он распространяется, — целое число.");
  if ((c?.batches?.length ?? 0) > L.batches) return inLang(tx, msg("limits.overLimit.3", { batches: { code: `${L.batches}` } }));
  const longBatch = c?.batches?.find((x) => x.length > LINE_MAX.batch);
  if (longBatch) return inLang(tx, msg("limits.overLimit.4", { count: counted("character", LINE_MAX.batch), slice: { code: `${longBatch.slice(0, 20)}` } }));
  if ((c?.models?.length ?? 0) > L.models) return inLang(tx, msg("limits.overLimit.5", { models: { code: `${L.models}` } }));
  const longModel = c?.models?.find((x) => x.length > LINE_MAX.model);
  if (longModel) return inLang(tx, msg("limits.overLimit.6", { count: counted("character", LINE_MAX.model), slice: { code: `${longModel.slice(0, 20)}` } }));
  if ((e.ter?.number?.length ?? 0) > L.terNumber) return inLang(tx, msg("limits.overLimit.7", { count: counted("character", L.terNumber) }));
  if ((e.calls?.length ?? 0) > L.calls) return inLang(tx, msg("limits.overLimit.8", { count: counted("document", L.calls) }));
  if (e.cover !== undefined && (e.cover < L.coverMin || e.cover > L.coverMax)) return inLang(tx, msg("limits.overLimit.9", { coverMin: { code: `${L.coverMin}` }, coverMax: { code: `${L.coverMax}` } }));
  if (e.presentationDays !== undefined && (!Number.isInteger(e.presentationDays) || e.presentationDays < L.presentationMin || e.presentationDays > L.presentationMax))
    return inLang(tx, msg("limits.overLimit.10", { presentationMin: { code: `${L.presentationMin}` }, presentationMax: { code: `${L.presentationMax}` } }));
  if (e.tolerance !== undefined && (e.tolerance < 0 || e.tolerance > L.toleranceMax)) return inLang(tx, msg("limits.overLimit.11", { toleranceMax: { code: `${L.toleranceMax}` } }));
  return null;
}

