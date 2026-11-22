import { msg, renderBi, edged } from "./msg";
import type { Bi } from "../i18n";
import { fmtTime } from "../format";

// What signing says (sign-drawer.tsx, rulebook.tsx): how the signer was confirmed and until when, Kuwait Mobile ID's
// code, and the eBL Rulebook accepted with a signature, as functions (the owner, 5 November: every sentence a screen
// shows from data is a function in the core). Names come in as the reader's language shows them.

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

export const codeConfirmedWords = (at: string): Bi => b(`Code confirmed at ${fmtTime(at, "en")}`, `أُكّد الرمز عند ${fmtTime(at, "ar")}`, `Код подтвержден в ${fmtTime(at, "ru")}`);
export const passwordConfirmedWords = (at: string): Bi => b(`Password confirmed at ${fmtTime(at, "en")}`, `أُكّدت كلمة المرور عند ${fmtTime(at, "ar")}`, `Пароль подтвержден в ${fmtTime(at, "ru")}`);
/** Not asked again before a time (the code, masculine in Arabic; the password, feminine). */
export const notAskedUntilWords = (until: string, password = false): Bi => b(`Not asked again until ${fmtTime(until, "en")}`, `${password ? "لا تُطلب" : "لا يُطلب"} مجدداً قبل ${fmtTime(until, "ar")}`, `Не запрашивается повторно до ${fmtTime(until, "ru")}`);
export const codeSentToWords = (to: string): Bi => renderBi(msg("sign.codeSentToWords.1", { to: { code: `${to}` } }));
export const mobileIdCodeWords = (code: string | number): Bi => renderBi(msg("sign.mobileIdCodeWords.1", { code: { code: `${code}` } }));
/** The eBL Rulebook, accepted once for the company with a signature. */
export const rulebookAcceptWords = (version: string, org: string): Bi => edged(renderBi(msg("sign.rulebookAcceptWords.1", { version: { code: `${version}` }, same: { code: `${org}` } })), "", " ");
export const rulebookAcceptedWords = (version: string, org: string): Bi => renderBi(msg("sign.rulebookAcceptedWords.1", { version: { code: `${version}` }, same: { code: `${org}` } }));
