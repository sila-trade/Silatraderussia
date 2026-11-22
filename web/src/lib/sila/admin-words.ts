import { countOf, msg, renderBi, fragment } from "./msg";
import type { Bi } from "../i18n";

import { agenciesOn } from "./env";
import type { Org } from "./types";

import { ruOf } from "../i18n";
// What Sila's own admin pages say (app/admin): what waits for the reviewer, how documents were read, demo resets and
// suggestions, as functions of the counts (the owner, 5 November: every sentence a screen shows from data is a
// function in the core, the screens lay it out).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

export const verifyQueueWords = (n: number): Bi => renderBi(msg("admin.verifyQueue", { n: { n } }));
export const waitingSinceWords = (at: string): Bi => fragment(msg("admin.waitingSinceWords.1", { at: { date: at } }));
export const screeningToDecideWords = (n: number): Bi => renderBi(msg("admin.screeningToDecide", { n: { n } }));
export const sourceChangesWords = (n: number): Bi => renderBi(msg("admin.sourceChanges", { n: { n } }));
export const jobsBehindWords = (n: number): Bi => renderBi(msg("admin.jobsBehind", { n: { n } }));
export const sentToCustomsWords = (n: number): Bi => fragment(msg("admin.sentToCustomsWords.1", { n: { code: `${n}` } }));
export const clearAllFilesWords = (n: number): Bi => b(`Clear all ${countOf("file", n).en}?`, `مسح كل الملفات (${n})؟`, `Удалить все досье (${n})?`);
/** How the documents of a type were read: how many fields their senders kept as Sila read them. */
export const readAgreedWords = (docs: number, agreed: number, total: number): Bi => b(`${countOf("document", docs).en} · ${agreed} of ${countOf("field", total).en} as senders stated them`, `${countOf("document", docs).ar} · ${agreed} من ${countOf("field", total, "of").ar} كما ذكرها المرسلون`, `${ruOf(countOf("document", docs))} · ${agreed} из ${total} полей совпадают с указанным отправителями`);
export const handledByWords = (by?: string): Bi => b(`handled by ${by ?? "Sila"}`, `عالجها ${by ?? "صلة"}`, `обработано: ${by ?? "Sila"}`);

/** The organisations Sila's staff see listed and counted: none removed, and the agencies only while they work in Sila
 * (the overview counted them when they were off, 9 against the list's 7: audit 15 November, N13). */
export const listedOrgs = (orgs: Record<string, Org>): Org[] => Object.values(orgs).filter((o) => !o.removed && (o.kind !== "agency" || agenciesOn()));
