// A Russian word in Latin letters, as Russian passports write it (ICAO Doc 9303, Приказ МИД России № 2113 / 889-ФЗ
// practice since 2010), and as older passports and foreign papers still write it (я ya, ю yu, й y, ъ omitted). One
// reading for every comparison of a Cyrillic name with a Latin one: screening (server/src/screening/match.ts) and the
// chain of carriers (road.ts partyKey). FD-02, FD-06.

const ICAO: Record<string, string> = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "i", к: "k", л: "l", м: "m",
  н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ъ: "ie", ы: "y", ь: "", э: "e", ю: "iu", я: "ia" };
const OLDER: Record<string, string> = { ...ICAO, й: "y", ъ: "", ю: "yu", я: "ya" };

const write = (w: string, table: Record<string, string>) => [...w.toLowerCase()].map((c) => table[c] ?? c).join("");
/** A word with Cyrillic letters in Latin, as a Russian passport writes it (ICAO 9303); any other word as it is. */
export const passportLatin = (w: string) => write(w, ICAO);
/** The Latin spellings a Russian word is written in: the passport's (ICAO 9303), then the older one where it differs. */
export const latinSpellings = (w: string): string[] => [...new Set([write(w, ICAO), write(w, OLDER)])];
/** Whether a word is in Cyrillic letters. */
export const isCyrillic = (w: string) => /^[а-яё]+$/i.test(w);
/** A company's name given in Cyrillic, in Latin letters as a Russian passport writes them, each letter's case kept and
 * the guillemets as English quotes: «Импорт Аудит Один» reads "Import Audit Odin" on an English page (audit R2-38). */
export const latinName = (w: string) => [...w].map((c) => {
  const l = c.toLowerCase(), m = ICAO[l];
  if (c === "«" || c === "»") return '"';
  return m === undefined ? c : c === l ? m : m.charAt(0).toUpperCase() + m.slice(1);
}).join("");
