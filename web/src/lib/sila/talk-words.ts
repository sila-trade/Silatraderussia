import { msg, renderBi, edged } from "./msg";
import type { Bi } from "../i18n";

// What a conversation about a file says (components/sila/messages.tsx): whom it is with, as functions of the people on
// it (the owner, 5 November: every sentence a screen shows from data is a function in the core). Names come in as the
// reader's language shows them.


/** The people at a company the reader can write to. */
export const peopleAtWords = (org: string): Bi => renderBi(msg("talkWords.peopleAtWords.1", { same: { code: `${org}` } }));
/** A conversation closed to new messages, or not started yet; and the box to write in. */
export const noMessagesWords = (to: string): Bi => renderBi(msg("talkWords.noMessagesWords.1", { to: { code: `${to}` } }));
export const startWithWords = (to: string): Bi => renderBi(msg("talkWords.startWithWords.1", { to: { code: `${to}` } }));
export const messageToWords = (to: string): Bi => renderBi(msg("talkWords.messageToWords.1", { to: { code: `${to}` } }));
/** A question to Sila asked from a file names it first. */
export const aboutFileWords = (id: string): Bi => edged(renderBi(msg("talkWords.aboutFileWords.1", { id: { code: `${id}` } })), "", " ");
