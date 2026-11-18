import { msg, renderBi } from "./msg";
import type { Bi } from "../i18n";

// What the place picker says (place-picker.tsx): the places in a country, and none found (the owner, 5 November: every
// sentence a screen shows from data is a function in the core). The country comes in as the reader's language shows it.


export const placesInWords = (where: string): Bi => renderBi(msg("placeWords.placesInWords.1", { where: { code: `${where}` } }));
export const placeInWords = (where: string): Bi => renderBi(msg("placeWords.placeInWords.1", { where: { code: `${where}` } }));
export const noPlaceWords = (where: string): Bi => renderBi(msg("placeWords.noPlaceWords.1", { where: { code: `${where}` } }));
export const countryOfWords = (label: string): Bi => renderBi(msg("placeWords.countryOfWords.1", { same: { code: `${label}` } }));
