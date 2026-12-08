import { onList } from "./lists";

// Radio-electronic means built into other goods (section 2.16 of the Unified list, its note 2: the permit procedure applies to
// those built into or part of goods "regardless of the goods' code"). Goods whose own code the list doesn't name but that
// carry one are named here (an unmanned aircraft always has its radio link); a line is read for it by the words its
// invoice states of the goods, never by a question to the importer.

/** The goods that are not radio-electronic means by their code but carry built-in ones: unmanned aircraft. */
export const BUILT_IN_RADIO = ["8806"];
/** What an invoice line says of a built-in transmitter: a radio, a transmitter, a radio channel, FPV, a frequency. */
const WORDS = /radio|transmitter|радио|передатчик|телеметр|\bfpv\b|\d\s?(?:ghz|mhz|ггц|мгц)/i;

/**
 * Whether a goods line carries a built-in radio transmitter: its code is of goods that do and what the invoice states of it
 * (description, model, characteristics) names one.
 * shortcut: an invoice that names none passes a drone unasked; upgrade with the importer's statement, as for medical devices.
 */
export const builtInRadio = (code: string, ...texts: (string | undefined)[]): boolean => onList(BUILT_IN_RADIO, code) && WORDS.test(texts.join(" "));
