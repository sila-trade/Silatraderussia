import { latinName } from "./translit";
import type { Bi } from "../i18n";
/**
 * Company legal forms: the one list every place that reads a company's name uses (the reader running a name on to its
 * form on the next line, the same company under two spellings, a company registered twice, screening's distinctive
 * words). Each is a word only ever part of a legal form, as its letters in lower case: "Co., Ltd." is co and ltd,
 * "W.L.L." wll, "S.A.S." sas, "A/S" as, "Sdn. Bhd." sdn and bhd; the Arabic abbreviations by their letters ("ذ.م.م").
 * Four lists kept apart each missed forms the others had: "Maison Lumière Cosmétiques SAS" read as "Maison Lumière"
 * (manual run 5, M65).
 */
export const LEGAL_FORMS: ReadonlySet<string> = new Set([
  // English-speaking, the Gulf and the free zones
  "co", "company", "companies", "corp", "corporation", "inc", "incorporated", "ltd", "limited", "llc", "llp", "lp", "plc",
  "wll", "spc", "kscc", "kscp", "ksc", "kpsc", "kcsc", "bsc", "bscc", "qsc", "qpsc", "qscc", "sae", "saog", "saoc", "pjsc", "psc", "jsc", "ojsc", "cjsc", "est", "establishment",
  "fze", "fzco", "fzc", "fz", "fzllc", "pvt", "private",
  // Russia and its neighbours, in Latin letters as a supplier abroad prints them, and in Cyrillic as the company does:
  // ООО, АО, ПАО, НАО, ОАО, ЗАО, ИП; Kazakhstan's ТОО, Kyrgyzstan's ОсОО, Belarus's ОДО and ЧУП, Uzbekistan's МЧЖ
  "ooo", "oao", "zao", "pao", "ao", "liability",
  "ооо", "оао", "зао", "пао", "ао", "нао", "ип", "ано", "нп", "гуп", "муп", "фгуп", "sia", "тоо", "осоо", "одо", "чуп", "мчж",
  // Europe
  "sa", "sas", "sasu", "sarl", "eurl", "srl", "spa", "sl", "slu", "bv", "nv", "ag", "se", "gmbh", "mbh", "kg", "ohg", "as",
  "asa", "ab", "oy", "oyj", "aps", "ltda", "cia", "aie", "gesellschaft", "beschrankter", "haftung", "aktiengesellschaft",
  "sociedad", "sociedade", "anonima", "anonyme", "societe", "limitada",
  // and Central and Eastern Europe's: Bulgaria's AD, EAD and EOOD, Hungary's Kft., the Czech and Slovak spol. s r.o.,
  // Poland's Sp. z o.o., Lithuania's UAB, Estonia's OÜ; as a Russian text writes a foreign company's (ГмбХ, Лтд., Инк.)
  "ad", "ead", "eood", "kft", "spol", "sro", "sp", "uab", "ou", "гмбх", "лтд", "инк", "аг", "еоод", "еад", "кфт", "срл", "сас", "ллс",
  // Turkey, China, Japan, South-East Asia
  "anonim", "sirketi", "sti", "şirketi", "şti", "aş", "youxian", "gongsi", "gufen", "kabushiki", "kaisha", "kk", "pte", "pty", "sdn", "bhd", "berhad",
  "tbk", "pt",
  // Arabic, as the reader finds it on a supplier's documents: ذ.م.م (limited liability), ش.م.ك (shareholding), ش.م.ك.ع, ش.م.ك.م, ش.ذ.م.م
  "ذ", "م", "ش", "ك", "ع", "ذم", "ذمم", "شمك", "شمكع", "شمكم",
]);

/** A word as the list keeps it: lower case, its stops, slashes and a closing comma dropped ("S.A.S." sas, "A/S" as). */
const asForm = (w: string) => w.toLowerCase().replace(/[./]/g, "").replace(/[,;:]+$/, "");
/** A word that is a legal form, or part of one. */
export const isLegalForm = (w: string) => LEGAL_FORMS.has(asForm(w));
/**
 * Whether a party is an individual entrepreneur (ИП) or other sole trader: its name is a person's name, so no source abroad
 * is asked for it (152-ФЗ ст. 12; A6-04). By its form ("ИП Иванов И. И.", "Иванов И. И. ИП", "IP Ivanov", "индивидуальный
 * предприниматель") or by its ОГРНИП, the 15 digits an entrepreneur's registration number has (a company's OGRN has 13).
 */
export function isSoleTrader(o: { name: { en: string; ru?: string }; ids?: { cr?: string } }): boolean {
  const form = /^\s*(?:ип|ip)(?=[\s«"“])|(?:^|\s)(?:ип|ip)\s*$|индивидуальн\p{L}* предпринимател|individual entrepreneur|sole (?:trader|proprietor)/iu;
  return [o.name.ru, o.name.en].some((n) => !!n && form.test(n)) || /^\d{15}$/.test((o.ids?.cr ?? "").replace(/\D/g, ""));
}

/** A name that ends in its legal form ("Maison Lumière Cosmétiques SAS", "Neva Bridge Co., Ltd."). */
export const endsInForm = (s: string) => { const w = s.trim().split(/\s+/); return w.length > 0 && isLegalForm(w[w.length - 1]); };
/** A legal form written out in words, as a Russian company's full name begins with it ("Общество с ограниченной
 *  ответственностью «Горизонт Трейд»") and its English rendering ends with it ("… Joint Stock Company"): words that
 *  are a form only together ("с", "общество", "stock"). */
export const FULL_FORMS = /(?<!\p{L})(?:(?:общество|товарищество|(?:частная акционерная )?компания) с (?:ограниченной|дополнительной) ответственностью|(?:(?:не)?публичное |закрытое |открытое )?акционерное общество|индивидуальный предприниматель|автономная некоммерческая организация|некоммерческое партнерство|(?:(?:федеральное )?государственное|муниципальное) унитарное предприятие|(?:(?:public|closed|open) )?joint[ -]stock company)(?!\p{L})/gu;
/** A name's words in lower case without its legal form or punctuation: "Gorizont Trade LLC", "ООО «Горизонт Трейд»"
 *  and "Общество с ограниченной ответственностью «Горизонт Трейд»" each give their name's own words. */
export const nameWords = (s: string): string[] =>
  s.toLowerCase().replace(/ё/g, "е").replace(/(?<=\p{L})[./](?=\p{L}(?:[./]|\b))/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").replace(FULL_FORMS, " ")
    .trim().split(/\s+/).filter((w) => w && !LEGAL_FORMS.has(w));

/** The legal forms a Russian company's full name opens with (FULL_FORMS), and the abbreviation its short name takes (ГК РФ ст. 54
 * п. 1, 66.3, 87, 96, 113; an individual entrepreneur, ст. 23). Longest first, so «Публичное акционерное общество»
 * isn't read as «Акционерное общество». */
const SHORT_FORMS: [string, string][] = [
  ["Федеральное государственное унитарное предприятие", "ФГУП"], ["Государственное унитарное предприятие", "ГУП"],
  ["Муниципальное унитарное предприятие", "МУП"], ["Общество с ограниченной ответственностью", "ООО"],
  ["Общество с дополнительной ответственностью", "ОДО"], ["Непубличное акционерное общество", "АО"],
  ["Публичное акционерное общество", "ПАО"], ["Закрытое акционерное общество", "ЗАО"],
  ["Открытое акционерное общество", "ОАО"], ["Акционерное общество", "АО"], ["Индивидуальный предприниматель", "ИП"],
];
/** A company's short name from its full legal name: the legal form abbreviated, the name itself as written
 * («Общество с ограниченной ответственностью «РА Импорт Три»» → ООО «РА Импорт Три»); a name with no Russian legal
 * form in front stays as it is (owner, 21 December 2026: a sentence reads «от ООО «…»», not the full name). */
export function shortNameOf(full: string): string {
  const x = full.trim().replace(/\s+/g, " ");
  for (const [form, abbr] of SHORT_FORMS) {
    if (x.length > form.length && x.slice(0, form.length).toLowerCase() === form.toLowerCase() && /\s/.test(x[form.length])) return `${abbr} ${x.slice(form.length).trim()}`;
  }
  return x;
}
/** The short name for a name in both languages. */
/** A company's full and short names, as Sila keeps them: a name given only in Cyrillic gets its English in Latin letters
 * (translit.ts latinName), its short name made from the Russian first ("OOO "Import Audit Odin""); one given in Latin
 * stays as given. Every company Sila records is named by this. */
export function partyNames(n: Bi): { name: Bi; short: Bi } {
  const cyr = /[А-Яа-яЁё]/.test(n.en) && !/[A-Za-z]/.test(n.en);
  if (!cyr) return { name: n, short: shortOf(n) };
  const ru = n.ru ?? n.en, sh = shortNameOf(ru);
  return { name: { en: latinName(ru), ru }, short: { en: latinName(sh), ru: sh } };
}
export const shortOf = (n: Bi): Bi => ({ ...n, en: shortNameOf(n.en), ...(n.ru ? { ru: shortNameOf(n.ru) } : {}) });
