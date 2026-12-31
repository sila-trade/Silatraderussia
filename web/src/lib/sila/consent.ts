/**
 * The consent to the processing of personal data (152-ФЗ ст. 9): a document of its own (lib/legal.ts CONSENT, /consent/),
 * whose text is known by its day. A person gives it as they register their company, or as they accept an invitation or
 * claim their company's account from a request link (audit 3 BS-09), and it is kept on them with that day and the
 * version they agreed to.
 */
export const CONSENT_VERSION = "2026-12-31";

/** A person's consent given at a moment: the version of the text and when. */
export type Consent = { v: string; at: string };
export const consentGiven = (at: string): Consent => ({ v: CONSENT_VERSION, at });
