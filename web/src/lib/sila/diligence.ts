import { countOf, msg, renderBi, fragment } from "./msg";
import { type Bi, lowerFirst, ruOf } from "../i18n";
import { HOME as HOME_SITE } from "./home";
import { COUNTRY, DOC } from "./catalog";
import { alertsOf, usListsOf, usListsOnly } from "./kyb";
import type { DdCheck, DdKey, Org, PaperFinding } from "./types";

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

// Due diligence on every party, by one method (docs/adr/0021). The server makes the checks automatically the moment a
// party comes into play or changes, and every 30 days after; these are the fixed rules that turn what they found, and
// what Sila already holds (the sanctions alerts, the country, the bank account), into one risk and one level of
// diligence, and into what can't be right as given (`verdict`). The checks the rules make by themselves are in
// actions.ts (kybByRules); what every check found, with its weight, is on the party's application (review.ts), and
// Sila's reviewer decides it. A possible match on a list, or a person who may be politically exposed, is marked
// relevant or not by the reviewer.

/** The parties Sila checks: everyone that trades, carries, finances or clears. Government bodies and Sila are not. */
export const DD_KINDS: Org["kind"][] = ["trading", "broker", "carrier", "bank"];
export const checked = (o?: Org) => !!o && DD_KINDS.includes(o.kind);

export const DD_NAME: Record<DdKey, Bi> = {
  pep: b("Politically exposed people", "الأشخاص المعرّضون سياسياً", "Публичные должностные лица"),
  registry: b("Company registry", "سجل الشركة", "Реестр компаний"),
  ownership: b("Ownership", "الملكية", "Собственность"),
  media: b("Adverse media", "الأخبار السلبية", "Негативные публикации"),
  domain: b("E-mail address", "عنوان البريد", "Адрес электронной почты"),
  papers: b("Company papers", "أوراق الشركة", "Документы компании"),
};

/**
 * What a due diligence check found, in plain words for Sila's reviewer: what was found, item by item, and what it would
 * mean, so the call (a concern or not) needs no decoding. Fixed text by the check and what it recorded.
 */
export function findingOf(c: DdCheck, o?: Org): { title: Bi; lines: Bi[]; means?: Bi } {
  const domain = (o?.email ?? "").split("@")[1]?.toLowerCase() ?? "";
  if (c.key === "papers" && c.items?.length) {
    const named = (i: NonNullable<DdCheck["items"]>[number]): Bi => {
      const d = i.paper ? DOC[i.paper]?.name : undefined;
      return d ? b(i.label, `${d.ar}${i.label.slice(d.en.length)}`) : b(i.label, i.label);
    };
    const line = (i: NonNullable<DdCheck["items"]>[number]): Bi => {
      const n = named(i);
      if (i.finding === "made") return fragment(msg("diligence.findingOf.1", { n: { text: n } }));
      if (i.finding === "copied") return fragment(msg("diligence.findingOf.2", { n: { text: n } }));
      if (i.finding === "old") return fragment(msg("diligence.findingOf.3", { n: { text: n }, detail: { code: `${i.detail ?? ""}` } }));
      return fragment(msg("diligence.findingOf.4", { n: { text: n }, detail: { code: i.detail ? `${i.detail}` : "" } }));
    };
    return { title: b("Papers that may not be the company's own", "أوراق قد لا تكون أوراق الشركة نفسها", "Документы, которые могут не принадлежать компании"), lines: c.items.map(line),
      means: b("A company's papers are files issued to it and held by it. Ask it for its own before relying on them.", "أوراق الشركة ملفات صادرة لها وتحتفظ بها. اطلبوا منها أوراقها قبل الاعتماد عليها.", "Документы компании — это файлы, выданные ей и хранящиеся у нее. Прежде чем на них полагаться, запросите у нее собственные.") };
  }
  if (c.key === "domain" && c.state === "found") {
    if (c.freeMail) return { title: b("Writes from a free mail service", "تراسل من خدمة بريد مجانية", "Пишет с бесплатного почтового сервиса"), lines: [fragment(msg("diligence.findingOf.5", { domain: { code: `${domain}` } }))],
      means: b("The address doesn't show the company is who it says it is.", "لا يُثبت العنوان أن الشركة هي من تقول إنها هي.", "Адрес не подтверждает, что компания та, за кого себя выдает.") };
    if (c.reserved) return { title: b("E-mail address no company can hold", "عنوان بريد لا تملكه أي شركة", "Адрес, которым не может владеть ни одна компания"), lines: [fragment(msg("diligence.findingOf.6", { domain: { code: `${domain}` } }))],
      means: b("The address is made up.", "العنوان مختلق.", "Адрес выдуман.") };
    if (c.exists === false) return { title: b("E-mail domain doesn't exist", "نطاق البريد غير موجود", "Почтовый домен не существует"), lines: [fragment(msg("diligence.findingOf.7", { domain: { code: `${domain}` } }))],
      means: b("The address can't be the company's.", "لا يمكن أن يكون العنوان للشركة.", "Адрес не может принадлежать компании.") };
    if (c.throwaway) return { title: b("E-mail on a throwaway service", "بريد على خدمة مؤقتة", "Почта на одноразовом сервисе"), lines: [renderBi(msg("diligence.findingOf.8", { domain: { code: `${domain}` }, throwaway: { code: `${c.throwaway}` } }))],
      means: b("The address isn't a company's.", "العنوان ليس لشركة.", "Адрес не принадлежит компании.") };
    if (c.ageDays !== undefined) return { title: b("New e-mail domain", "نطاق بريد جديد", "Новый почтовый домен"), lines: [b(`${domain} was registered ${countOf("day", c.ageDays).en} ago`, `سُجّل ${domain} قبل ${countOf("day", c.ageDays, "of").ar}`, `${domain} зарегистрирован ${ruOf(countOf("day", c.ageDays))} назад`)],
      means: b("An established company's domain is usually years old; a new one is worth asking about.", "نطاق الشركة القائمة يكون عادةً قديماً بسنوات، والجديد يستحق السؤال عنه.", "Домену состоявшейся компании обычно несколько лет; о новом стоит спросить.") };
  }
  if (c.key === "pep" && c.state === "found") return { title: b("Someone at the company may hold public office", "قد يشغل شخص في الشركة منصباً عاماً", "Кто-то в компании может занимать государственную должность"), lines: [c.note],
    means: b("Compare the names and dates below. If it's the same person, it counts as a risk and enhanced checks apply.", "قارنوا الأسماء والتواريخ أدناه. إن كان الشخص نفسه، يُحتسب خطراً وتنطبق العناية المعزّزة.", "Сравните имена и даты ниже. Если это то же лицо, это считается риском и применяются усиленные проверки.") };
  if (c.key === "ownership" && c.state === "found") return { title: b("A parent company may be on a sanctions list", "قد تكون شركة أم في قائمة عقوبات", "Материнская компания может быть в санкционном списке"), lines: [c.note],
    means: b("Compare the names below with the listing. If it's the same company, it counts as a risk.", "قارنوا الأسماء أدناه بالإدراج. إن كانت الشركة نفسها، تُحتسب خطراً.", "Сравните наименования ниже с записью в списке. Если это та же компания, это считается риском.") };
  if (c.key === "media" && c.state === "found") return { title: b("News reports about the company", "أخبار عن الشركة", "Публикации в СМИ о компании"), lines: [c.note],
    means: b("Read the reports below. If they're about this company and concern crime or fraud, it counts as a risk.", "اقرؤوا الأخبار أدناه. إن كانت عن هذه الشركة وتتعلق بجريمة أو احتيال، تُحتسب خطراً.", "Прочитайте публикации ниже. Если они об этой компании и касаются преступлений или мошенничества, это считается риском.") };
  if (c.state === "failed") return { title: DD_NAME[c.key], lines: [c.note], means: b("The source couldn't be read this time; Sila tries again on its next round.", "تعذّرت قراءة المصدر هذه المرة، وتعيد صلة المحاولة في جولتها التالية.", "Источник на этот раз не удалось прочитать; Sila попробует снова в следующем цикле.") };
  return { title: DD_NAME[c.key], lines: [c.note] };
}

/**
 * Country risk, as reference data with its source and date. FATF updates its two public lists at each plenary
 * (February, June, October); its own site turns automated readers away, and HM Treasury republishes both lists in full
 * a few days later. The server reads that notice every day (server/src/reference/country-risk.ts) and puts the latest
 * lists here (`setCountryRisk`), on the server and, through each viewer's state, in the browser; until its first read,
 * the lists as this release carries them. Countries under a comprehensive embargo: the US Treasury's country programmes
 * (Cuba, Iran, North Korea); Iran and North Korea are under UN sanctions too.
 */
export type FatfLists = {
  /** the day FATF published them */
  asOf: string;
  source: Bi;
  /** high-risk jurisdictions subject to a call for action (Myanmar: a call to apply enhanced due diligence) */
  callForAction: readonly string[];
  /** jurisdictions under increased monitoring */
  monitored: readonly string[];
};
const SHIPPED: FatfLists = {
  asOf: "2026-06-19",
  source: b("FATF plenary of 17–19 June 2026", "اجتماع مجموعة العمل المالي 17–19 يونيو 2026", "Пленарное заседание ФАТФ 17–19 июня 2026 г."),
  callForAction: ["KP", "IR", "MM"],
  monitored: ["AO", "BO", "BA", "BG", "CM", "CI", "CD", "HT", "IQ", "KE", "KW", "LA", "LB", "MC", "NP", "PG", "SS", "SY", "VE", "VN", "VG", "YE"],
};
/** comprehensive embargo: the US Treasury's (OFAC) country programmes */
export const EMBARGO: readonly string[] = ["CU", "IR", "KP"];
let fatf: FatfLists = SHIPPED;
/** The FATF lists the rules weigh countries by now. */
export const fatfLists = () => fatf;
/** Put the latest lists read into the rules (none: back to the lists this release carries). */
export function setCountryRisk(lists?: FatfLists) { fatf = lists ?? SHIPPED; }
/** Sila's home jurisdiction: its own risk assessment covers it, so it isn't a factor on each party there. */
export const HOME = HOME_SITE.country;

export type CountryRisk = "embargo" | "callForAction" | "monitored";
export function countryRisk(code?: string): CountryRisk | undefined {
  const c = (code ?? "").toUpperCase();
  if (EMBARGO.includes(c)) return "embargo";
  if (fatf.callForAction.includes(c)) return "callForAction";
  if (c !== HOME && fatf.monitored.includes(c)) return "monitored";
  return undefined;
}
const countryName = (c: string) => COUNTRY[c] ?? b(c, c);
const RISK_TEXT: Record<CountryRisk, Bi> = {
  embargo: b("under a comprehensive embargo", "تحت حظر شامل", "под всеобъемлющим эмбарго"),
  callForAction: b("on FATF's list of high-risk jurisdictions", "على قائمة مجموعة العمل المالي للدول عالية المخاطر", "в списке юрисдикций высокого риска ФАТФ"),
  monitored: b("under FATF increased monitoring", "تحت المراقبة المعزّزة لمجموعة العمل المالي", "под усиленным мониторингом ФАТФ"),
};

/** IBAN lengths by country (SWIFT's IBAN registry), for the countries Sila's parties bank in most. */
const IBAN_LENGTH: Record<string, number> = {
  KW: 30, SA: 24, AE: 23, QA: 29, BH: 22, OM: 23, JO: 30, EG: 29, LB: 28, IQ: 23, TR: 26, PK: 24, GB: 22, DE: 22, FR: 27, IT: 27, ES: 24,
  NL: 18, BE: 16, CH: 21, AT: 20, PL: 28, PT: 25, GR: 27, IE: 22, SE: 24, DK: 18, NO: 15, FI: 18, CZ: 24, RO: 24, HU: 28, BG: 22, HR: 21, CY: 28,
  MT: 31, LU: 20, SI: 19, SK: 24, LT: 20, LV: 21, EE: 20, UA: 29, RU: 33, IL: 23, TN: 24, MA: 28, AZ: 28, GE: 22, KZ: 20, BR: 29, MU: 30, SC: 31,
};
const mod97 = (x: string) => {
  const digits = (x.slice(4) + x.slice(0, 4)).replace(/[A-Z]/g, (ch) => String(ch.charCodeAt(0) - 55));
  let r = 0;
  for (const d of digits) r = (r * 10 + Number(d)) % 97;
  return r === 1;
};
/**
 * An IBAN in a line of text, checked by its own digits (ISO 13616, mod 97): valid or not, and its country. Written in
 * groups of four or run together; its country's length decides where it ends (so a word after it isn't taken in).
 */
export function iban(text: string): { iban: string; country: string; valid: boolean } | undefined {
  const m = /\b([A-Z]{2}\d{2}(?:\s?[A-Z0-9]{1,4}){2,8})\b/.exec(text.toUpperCase());
  if (!m) return undefined;
  const all = m[1].replace(/\s/g, ""), country = all.slice(0, 2), want = IBAN_LENGTH[country];
  if (want) return all.length < want ? { iban: all, country, valid: false } : { iban: all.slice(0, want), country, valid: mod97(all.slice(0, want)) };
  // a country not in the table: the longest run that checks out, or the whole run if none does
  for (let n = Math.min(all.length, 34); n >= 15; n--) if (mod97(all.slice(0, n))) return { iban: all.slice(0, n), country, valid: true };
  return all.length >= 15 ? { iban: all, country, valid: false } : undefined;
}

/** The example IBANs SWIFT's IBAN registry publishes for each country: valid by their digits, and no one's account. */
const EXAMPLE_IBANS = new Set(("GB29NWBK60161331926819 GB82WEST12345698765432 DE89370400440532013000 SA0380000000608010167519 QA58DOHB00001234567890ABCDEFG "
  + "KW81CBKU0000000000001234560101 AE070331234567890123456 BH67BMAG00001299123456 OM810180000001299123456 JO94CBJO0010000000000131000302 "
  + "EG380019000500000000263180002 TR330006100519786457841326 FR1420041010050500013M02606 NL91ABNA0417164300 IT60X0542811101000000123456 "
  + "ES9121000418450200051332 CH9300762011623852957 LB62099900000001001901229114 IQ98NBIQ850123456789012 PK36SCBL0000001123456702 BE68539007547034 "
  + "AT611904300234573201 PL61109010140000071219812874 PT50000201231234567890154 IE29AIBK93115212345678 SE4550000000058398257466 DK5000400440116243 "
  + "NO9386011117947 FI2112345600000785 LU280019400644750000 GR1601101250000000012300695 CY17002001280000001200527600 MT84MALT011000012345MTLCAST001S "
  + "IL620108000000099999999 TN5910006035183598478831 MA64011519000001205000534921 AZ21NABZ00000000137010001944 GE29NB0000000101904917 KZ86125KZT5004100100 "
  + "BR1800360305000010009795493C1 MU17BOMM0101101030300200000MUR SC18SSCB11010000000000001497USD UA213223130000026007233566001 "
  + "RU0304452522540817810538091310419 CZ6508000000192000145399 RO49AAAA1B31007593840000 HU42117730161111101800000000 BG80BNBG96611020345678 "
  + "HR1210010051863000160 SI56263300012039086 SK3112000000198742637541 LT121000011101001000 LV80BANK0000435195001 EE382200221020145685").split(" "));

/** China's unified social credit code (GB 32100-2015): eighteen characters, the last a check on the other seventeen. */
const USCC_CHARS = "0123456789ABCDEFGHJKLMNPQRTUWXY";
const USCC_WEIGHTS = [1, 3, 9, 27, 19, 26, 16, 17, 20, 29, 25, 13, 8, 24, 10, 30, 28];
const uscc = (c: string) => {
  if (!/^[0-9A-HJ-NPQRTUWXY]{18}$/.test(c)) return false;
  let sum = 0;
  for (let i = 0; i < 17; i++) sum += USCC_CHARS.indexOf(c[i]) * USCC_WEIGHTS[i];
  return USCC_CHARS[(31 - (sum % 31)) % 31] === c[17];
};
/** The form a country's register gives its companies' numbers, where it has one fixed form (others: the register's own check). */
const REGISTRY_FORM: Record<string, { ok: (s: string) => boolean; what: Bi }> = {
  SA: { ok: (s) => /^[1-7]\d{9}$/.test(s), what: b("a Saudi commercial registration number (ten digits)", "رقم سجل تجاري سعودي (عشرة أرقام)", "номер коммерческой регистрации Саудовской Аравии (десять цифр)") },
  CN: { ok: uscc, what: b("a Chinese unified social credit code (eighteen characters, the last a check)", "رمز ائتمان اجتماعي موحّد صيني (ثمانية عشر حرفاً، آخرها للتحقق)", "единый код социального кредита Китая (восемнадцать знаков, последний — контрольный)") },
  GB: { ok: (s) => /^(\d{8}|[A-Z]{2}\d{6})$/.test(s), what: b("a UK company number (eight characters)", "رقم شركة بريطانية (ثمانية أحرف)", "номер компании в Великобритании (восемь знаков)") },
};
/** The registration number a supplier gave, against the form its country's register gives every company's number. */
export function registryProblem(given: string, country: string): Bi | undefined {
  const s = given.replace(/[\s-]/g, "").toUpperCase(), form = REGISTRY_FORM[country];
  if (!form || form.ok(s)) return undefined;
  return renderBi(msg("diligence.registryProblem.1", { trim: { code: `${given.trim()}` }, what: { text: form.what } }));
}

/**
 * The account a supplier's invoices are paid to, read by fixed rules: an IBAN, or any account where the banks use IBANs,
 * passes its own check digits whole; elsewhere (China, India, the United States…) it is the bank's account number, with
 * the bank's SWIFT code beside it.
 */
export function accountProblem(given: string, country: string): Bi | undefined {
  const s = given.replace(/[\s-]/g, "").toUpperCase();
  if (/^[A-Z]{2}\d{2}/.test(s) || IBAN_LENGTH[country]) {
    const a = iban(s);
    if (!a || !a.valid || a.iban !== s) return renderBi(msg("diligence.accountProblem.1", { same: { code: `${s}` } }));
    if (EXAMPLE_IBANS.has(s)) return renderBi(msg("diligence.accountProblem.2", { same: { code: `${s}` } }));
    return undefined;
  }
  if (!/^[A-Z0-9]{6,34}$/.test(s) || !/\d{6}/.test(s)) return renderBi(msg("diligence.accountProblem.3", { same: { code: `${s}` } }));
  return undefined;
}

/**
 * A bank's SWIFT code (BIC, ISO 9362) in what a supplier wrote beside its account: eight or eleven characters, written in
 * capitals, its fifth and sixth a country's code ("ICBKCNBJ", "ISBKTRISXXX"); the last one written, when there are two.
 */
export function bicOf(text?: string): { bic: string; country: string } | undefined {
  const all = [...(text ?? "").matchAll(/(?<![A-Za-z0-9])([A-Z]{4}([A-Z]{2})[A-Z0-9]{2}(?:[A-Z0-9]{3})?)(?![A-Za-z0-9])/g)].filter((m) => !!COUNTRY[m[2]]);
  const m = all[all.length - 1];
  return m ? { bic: m[1], country: m[2] } : undefined;
}

/**
 * Where the account a supplier gave is held, by fixed rules: an IBAN's own country, else its bank's SWIFT code's. A
 * problem when the two disagree, or when an account that isn't an IBAN comes without its bank's SWIFT code.
 */
export function accountOf(given: string, bank: string | undefined): { country?: string; bic?: string; problem?: Bi } {
  const s = given.replace(/[\s-]/g, "").toUpperCase(), form = /^[A-Z]{2}\d{2}/.test(s), a = form ? iban(s) : undefined, c = bicOf(bank);
  // an IBAN that fails its own digits: accountProblem says so
  if (form && !a?.valid) return {};
  if (a && c && c.country !== a.country)
    return { country: a.country, bic: c.bic, problem: renderBi(msg("diligence.accountOf.1", { bic: { code: `${c.bic}` }, country: { text: countryName(c.country) }, country2: { text: countryName(a.country) } })) };
  if (a) return { country: a.country, ...(c ? { bic: c.bic } : {}) };
  if (!c) return { problem: b("Give the bank's SWIFT code beside an account number that isn't an IBAN", "أدخلوا رمز سويفت البنك بجانب رقم حساب ليس رقم آيبان", "Укажите код SWIFT банка рядом с номером счета, который не является IBAN") };
  return { country: c.country, bic: c.bic };
}

/** Free mail services: a company that writes from one is a risk factor (a front company's mark). */
export const FREE_MAIL = new Set(("gmail.com googlemail.com yahoo.com yahoo.co.uk ymail.com hotmail.com outlook.com live.com msn.com aol.com icloud.com me.com "
  + "mail.com gmx.com gmx.de gmx.net web.de proton.me protonmail.com zoho.com yandex.com yandex.ru mail.ru inbox.ru bk.ru list.ru rambler.ru "
  + "163.com 126.com qq.com sina.com sohu.com yeah.net aliyun.com 139.com rediffmail.com tutanota.com").split(" "));
export const domainOf = (email: string) => email.trim().toLowerCase().split("@")[1] ?? "";

export type Risk = "low" | "medium" | "high";
export type DdLevel = "simplified" | "standard" | "enhanced";
export type Factor = { risk: "medium" | "high"; on: DdKey | "lists" | "country" | "bank"; text: Bi };

/** What the papers check found, as fixed rules: a file Sila made, or another company's, is no paper of the company's. */
const PAPER_FINDING: Record<PaperFinding, { fail: boolean }> = { made: { fail: true }, copied: { fail: true }, old: { fail: false } };
const lower = lowerFirst;
export function paperText(paper: keyof typeof DOC, finding: PaperFinding, detail = ""): Bi {
  // read by the company itself, its buyers and Sila's reviewer alike: about the paper given, not "its"
  const bare = (x: string) => x.replace(/\s*\([^)]*\)/g, "");
  const n = DOC[paper]?.name ? b(bare(DOC[paper].name.en), bare(DOC[paper].name.ar), bare(ruOf(DOC[paper].name))) : b(paper, paper);
  switch (finding) {
    case "made": return b(`The ${lower(n.en)} given is a file Sila made, not one its issuer issued`, `${n.ar}: الملف المقدَّم أنشأته صلة، لا جهة إصداره`, `Представленный документ «${ruOf(n)}» — файл, созданный Sila, а не выданный его эмитентом`);
    case "copied": return b(`The ${lower(n.en)} given is the same file another company gave Sila first`, `${n.ar}: الملف المقدَّم هو الملف نفسه الذي قدّمته شركة أخرى إلى صلة قبلها`, `Представленный документ «${ruOf(n)}» — тот же файл, который раньше представила Sila другая компания`);
    case "old": return b(`The ${lower(n.en)} given was issued more than six months ago${detail ? ` (${detail})` : ""}`, `${n.ar}: صدر الملف المقدَّم قبل أكثر من ستة أشهر${detail ? ` (${detail})` : ""}`, `Представленный документ «${ruOf(n)}» выдан более шести месяцев назад${detail ? ` (${detail})` : ""}`);
  }
}
/** The same, on the paper's own line (the registration review names the paper beside it). */
export function paperNote(finding: PaperFinding): Bi {
  switch (finding) {
    case "made": return b("A file Sila made, not one its issuer issued", "ملف أنشأته صلة، لا ملف أصدرته جهته", "Файл, созданный Sila, а не выданный его эмитентом");
    case "copied": return b("The same file another company gave Sila first", "الملف نفسه الذي قدّمته شركة أخرى إلى صلة قبلها", "Тот же файл, который раньше представила Sila другая компания");
    case "old": return b("Issued more than six months ago", "صدر قبل أكثر من ستة أشهر", "Выдан более шести месяцев назад");
  }
}
const domainFail = (o: Org, c: DdCheck): Bi => {
  const d = domainOf(o.email);
  return c.reserved ? renderBi(msg("diligence.domainFail.1", { d: { code: `${d}` } }))
    : c.throwaway ? renderBi(msg("diligence.domainFail.2", { d: { code: `${d}` }, throwaway: { code: `${c.throwaway}` } }))
    : renderBi(msg("diligence.domainFail.3", { d: { code: `${d}` } }));
};

/**
 * The fixed rules, as Sila's admin reads them: what weighs high on an application (it can't be right as given), what
 * passes a check by itself, and what weighs medium (it needs a look). None of them decides: Sila's reviewer decides
 * every application, with what they found beside it.
 */
export const RULES: { refuse: Bi[]; confirm: Bi[]; review: Bi[] } = {
  refuse: [
    b("An e-mail domain reserved for examples, one that doesn't exist, or one whose mail goes to a throwaway mail service", "نطاق بريد محجوز للأمثلة، أو غير موجود، أو يصل بريده إلى خدمة بريد مؤقت", "Почтовый домен, зарезервированный для примеров, несуществующий или с почтой на одноразовом сервисе"),
    b("Papers Sila made, or the same file another company gave first", "أوراق صنعتها صلة، أو الملف نفسه الذي قدّمته شركة أخرى أولاً", "Документы, созданные Sila, или тот же файл, который раньше представила другая компания"),
    b("A paper whose number isn't the one registered, or one out of date; a registration or licence another company on Sila holds", "ورقة رقمها غير المسجّل، أو منتهية؛ أو سجل أو رخصة تحملها شركة أخرى في صلة", "Документ с номером, не совпадающим с зарегистрированным, или просроченный; регистрация или лицензия, которую в Sila имеет другая компания"),
    b("A registration number not in its register's form (Saudi Arabia, China, the UK), or not on the registry extract given", "رقم تسجيل ليس بصيغة سجله (السعودية، الصين، المملكة المتحدة)، أو غير موجود في المستخرج المقدَّم", "Регистрационный номер не в формате реестра (Саудовская Аравия, Китай, Великобритания) или отсутствующий в представленной выписке из реестра"),
    b("An account number that fails its check digits, is SWIFT's example IBAN, or isn't on the bank's letter; a SWIFT code in another country than the IBAN", "رقم حساب لا تصح أرقام تحققه، أو هو رقم الآيبان المثال لدى سويفت، أو غير موجود في خطاب البنك؛ أو رمز سويفت في بلد غير بلد الآيبان", "Номер счета, не проходящий проверку контрольных цифр, являющийся примером IBAN от SWIFT или отсутствующий в письме банка; код SWIFT в другой стране, чем IBAN"),
    b("A bank account in a country under a comprehensive embargo", "حساب مصرفي في بلد تحت حظر شامل", "Банковский счет в стране под всеобъемлющим эмбарго"),
    b("A possible match on the UN, EU, UK or US SDN sanctions lists, or a politically exposed person acting for it", "تطابق محتمل في قوائم عقوبات الأمم المتحدة أو الاتحاد الأوروبي أو المملكة المتحدة أو قائمة SDN الأمريكية، أو شخص معرّض سياسياً يعمل لديها", "Возможное совпадение с санкционными списками ООН, ЕС, Великобритании или списком SDN США либо публичное должностное лицо, действующее от ее имени"),
  ],
  confirm: [
    b("Registry: the number a supplier gave is held by an active record at the Global LEI register under its name, or is a valid VAT number at the EU's VAT register (VIES) under its name, or is printed on the registry extract it gave with its name", "السجل: الرقم الذي قدّمه المورد يحمله سجل نشط في السجل العالمي لمعرّفات LEI باسمه، أو رقم ضريبي صالح في سجل ضريبة القيمة المضافة الأوروبي (VIES) باسمه، أو مطبوع في مستخرج السجل الذي قدّمه مع اسمه", "Реестр: номер, указанный поставщиком, принадлежит действующей записи в глобальном реестре LEI под его наименованием, или является действительным номером плательщика НДС в реестре НДС ЕС (VIES) под его наименованием, или напечатан в представленной им выписке из реестра с его наименованием"),
    b("Signatory: the person it gave is named on its registry extract and screened against the sanctions lists", "المفوض بالتوقيع: الشخص الذي قدّمه مذكور في مستخرج سجلها ومفحوص في قوائم العقوبات", "Подписант: указанное лицо названо в выписке из реестра и проверено по санкционным спискам"),
    b("Bank account, where one is given: the IBAN passes its check digits, or the account number comes with its bank's SWIFT code; the account and the company's name are on its bank's letter", "الحساب المصرفي، إن قُدّم: يجتاز الآيبان أرقام التحقق، أو يأتي رقم الحساب مع رمز سويفت البنك؛ والحساب واسم الشركة في خطاب بنكها", "Банковский счет, если указан: IBAN проходит проверку контрольных цифр или номер счета сопровождается кодом SWIFT банка; счет и наименование компании указаны в письме ее банка"),
    b("A Kuwaiti company's paper: its own file, the number it registered printed in its text, in date", "ورقة شركة كويتية: ملفها نفسه، والرقم الذي سجّلته مطبوع في نصها، وسارية", "Документ российской компании: ее собственный файл, зарегистрированный ею номер напечатан в тексте, срок действия не истек"),
  ],
  review: [
    b("A scan or a photo Sila can't read, or a file whose text doesn't carry the number: compared by eye", "صورة أو مسح ضوئي لا تقرؤه صلة، أو ملف لا يحمل نصه الرقم: يُقارن بالنظر", "Скан или фото, которые Sila не может прочитать, или файл, текст которого не содержит номера: сравнивается визуально"),
    b("A free mail service, or a domain registered in the last six months", "خدمة بريد مجانية، أو نطاق سُجّل في الأشهر الستة الأخيرة", "Бесплатный почтовый сервис или домен, зарегистрированный за последние шесть месяцев"),
    b("An LEI record under the registration number given but another name, or under its name but another number", "سجل LEI برقم التسجيل المقدَّم لكن باسم آخر، أو باسمها لكن برقم آخر", "Запись LEI под указанным регистрационным номером, но с другим наименованием, или под ее наименованием, но с другим номером"),
    b("A match on a US export-control or investment list (Entity List, CMIC list): it doesn't bar importing into Kuwait", "تطابق في قائمة أمريكية لضوابط التصدير أو الاستثمار (قائمة الكيانات، قائمة CMIC): لا تمنع الاستيراد إلى الكويت", "Совпадение со списком экспортного контроля или инвестиционных ограничений США (Entity List, список CMIC): оно не запрещает ввоз в Россию"),
    b("A country on FATF's lists", "بلد على قوائم مجموعة العمل المالي", "Страна из списков ФАТФ"),
    b("A registry extract older than six months; a signatory the extract doesn't name; no bank letter", "مستخرج سجل أقدم من ستة أشهر؛ أو مفوض لا يذكره المستخرج؛ أو لا خطاب بنكي", "Выписка из реестра старше шести месяцев; подписант, не названный в выписке; нет письма банка"),
  ],
};
/**
 * Where Sila's automatic checks leave a party, by fixed rules: what can't be so (`fail`: a domain no company can hold or
 * that doesn't exist, papers Sila made or another company's, a registration number not in its register's form, an
 * account number that fails its own digits or is SWIFT's example, a sanctions match a reviewer confirmed), which weighs
 * high for Sila's reviewer; and what the reviewer looks at (`review`). Neither decides anything.
 */
export function verdict(o?: Org): { fail: Bi[]; review: Bi[] } {
  const fail: Bi[] = [], review: Bi[] = [];
  if (!o || !checked(o)) return { fail, review };
  const dom = check(o, "domain");
  if (dom && !dismissed(dom) && (dom.reserved || dom.exists === false || dom.throwaway)) fail.push(domainFail(o, dom));
  const papers = check(o, "papers");
  if (!dismissed(papers)) for (const it of papers?.items ?? []) if (it.finding && it.paper && PAPER_FINDING[it.finding].fail) fail.push(paperText(it.paper, it.finding, it.detail));
  const given = givenProblems(o);
  if (given.registry) fail.push(given.registry);
  if (given.bank) fail.push(given.bank);
  if (alertsOf(o).some((a) => a.kind === "sanctions" && a.state === "confirmed" && !usListsOnly(a))) fail.push(b("A sanctions match Sila's reviewer confirmed", "تطابق في قائمة عقوبات أكّده مراجع صلة", "Совпадение с санкционным списком, подтвержденное проверяющим Sila"));
  const said = new Set(fail.map((x) => x.en));
  for (const x of riskOf(o)?.factors ?? []) if (!said.has(x.text.en)) { said.add(x.text.en); review.push(x.text); }
  return { fail, review };
}

/**
 * What can't be so in what a supplier gave, by the line it is about: a registration number not in its register's form;
 * an account number that fails its own digits or is SWIFT's example, a SWIFT code of a bank in another country than
 * the IBAN's, or an account in a country under a comprehensive embargo (no buyer in Kuwait may pay into it).
 */
export function givenProblems(o: Org): { registry?: Bi; bank?: Bi } {
  const g = o.kyb?.given;
  const registry = g?.registryNo ? registryProblem(g.registryNo, o.country) : undefined;
  const acct = g?.iban ? accountProblem(g.iban, o.country) : undefined;
  const at = g?.iban && !acct ? accountOf(g.iban, g.bank) : undefined;
  const embargo = at?.country && countryRisk(at.country) === "embargo"
    ? renderBi(msg("diligence.givenProblems.1", { country: { text: countryName(at.country) }, embargo: { text: RISK_TEXT.embargo } })) : undefined;
  const bank = acct ?? at?.problem ?? embargo;
  return { ...(registry ? { registry } : {}), ...(bank ? { bank } : {}) };
}

/** What an LEI record that isn't kept up says: the company no longer active, its LEI lapsed (not renewed) or retired. */
const LEI_STATUS: Record<string, Bi> = {
  LAPSED: b("lapsed (not renewed)", "منتهٍ لعدم التجديد", "истек (не продлен)"), RETIRED: b("retired", "متوقف", "прекращен"), ANNULLED: b("annulled", "ملغى", "аннулирован"),
  MERGED: b("merged into another", "مدموج في غيره", "присоединен к другому"), DUPLICATE: b("a duplicate", "مكرر", "дубликат"), INACTIVE: b("inactive", "غير نشطة", "неактивна"),
};
function leiState(entity?: string, registration?: string): Bi {
  const said = (x: string) => LEI_STATUS[x] ?? b(x.toLowerCase().replace(/_/g, " "), x);
  const parts: Bi[] = [];
  if (entity && entity !== "ACTIVE") parts.push(fragment(msg("diligence.leiState.1", { entity: { text: said(entity) } })));
  if (registration && !["ISSUED", "PENDING_TRANSFER", "PENDING_ARCHIVAL"].includes(registration)) parts.push(b(`its LEI is ${said(registration).en}`, `معرّف LEI الخاص بها ${said(registration).ar}`, `ее LEI: ${ruOf(said(registration))}`));
  const en = parts.map((p) => p.en).join("; "), ar = parts.map((p) => p.ar).join("؛ ");
  return b(en.charAt(0).toUpperCase() + en.slice(1), ar);
}

export const RISK_NAME: Record<Risk, Bi> = { low: b("Low risk", "مخاطر منخفضة", "Низкий риск"), medium: b("Medium risk", "مخاطر متوسطة", "Средний риск"), high: b("High risk", "مخاطر عالية", "Высокий риск") };
export const LEVEL_NAME: Record<DdLevel, Bi> = {
  simplified: b("Simplified diligence", "عناية مبسّطة", "Упрощенная проверка"),
  standard: b("Standard diligence", "عناية قياسية", "Стандартная проверка"),
  enhanced: b("Enhanced diligence", "عناية معزّزة", "Усиленная проверка"),
};
export const riskTone = (r: Risk) => (r === "high" ? "bad" : r === "medium" ? "warn" : "ok") as "bad" | "warn" | "ok";

const check = (o: Org, k: DdKey) => o.dd?.checks.find((c) => c.key === k);
/** A finding the reviewer hasn't looked at, or found relevant. */
const open = (c?: DdCheck) => c?.state === "found" && !c.review;
const relevant = (c?: DdCheck) => c?.state === "found" && c.review?.relevant === true;
/** a finding the reviewer found not relevant no longer counts */
const dismissed = (c?: DdCheck) => c?.review?.relevant === false;

/**
 * The party's risk and diligence level, from fixed rules on what screening and the checks found, each factor said in
 * a line (docs/adr/0021). Undefined for a party Sila doesn't check (customs, the agencies, Sila).
 */
export function riskOf(o?: Org): { risk: Risk; level: DdLevel; factors: Factor[] } | undefined {
  if (!o || !checked(o)) return undefined;
  const f: Factor[] = [];
  // the sanctions and restricted-party lists: an open or confirmed possible match
  for (const a of alertsOf(o).filter((x) => x.kind === "sanctions" && x.state !== "cleared")) {
    // the US export-control and investment lists: a risk, not a sanctions match (kyb.ts usListsOnly)
    const us = usListsOnly(a), on = us ? usListsOf(a) : undefined;
    f.push({ risk: "high", on: "lists", text: a.state === "open"
      ? (on ? renderBi(msg("diligence.riskOf.1", { on: { text: on } })) : b("A possible match on a sanctions list, not yet reviewed", "تطابق محتمل في قائمة عقوبات لم يُراجع بعد", "Возможное совпадение с санкционным списком, еще не рассмотрено"))
      : (on ? renderBi(msg("diligence.riskOf.2", { on: { text: on } })) : b("A sanctions match confirmed by Sila's reviewer", "تطابق في قائمة عقوبات أكّده مراجع صلة", "Совпадение с санкционным списком, подтвержденное проверяющим Sila")) });
  }
  // the company's own country
  const cr = countryRisk(o.country);
  if (cr) f.push({ risk: cr === "monitored" ? "medium" : "high", on: "country", text: b(`${countryName(o.country).en} is ${RISK_TEXT[cr].en}`, `${countryName(o.country).ar} ${RISK_TEXT[cr].ar}`, `${countryName(o.country).ru ?? countryName(o.country).en}: ${RISK_TEXT[cr].ru ?? RISK_TEXT[cr].en}`) });
  // the bank account on its record
  const acct = o.kyb && o.kyb.checks.bank.state !== "missing" ? iban(o.kyb.checks.bank.source.en) : undefined;
  if (acct && !acct.valid) f.push({ risk: "medium", on: "bank", text: renderBi(msg("diligence.riskOf.3", { iban: { code: `${acct.iban}` } })) });
  else if (acct) {
    const ar = countryRisk(acct.country);
    if (ar) f.push({ risk: ar === "monitored" ? "medium" : "high", on: "bank", text: b(`The bank account is in ${countryName(acct.country).en}, ${RISK_TEXT[ar].en}`, `الحساب المصرفي في ${countryName(acct.country).ar}، ${RISK_TEXT[ar].ar}`, `Банковский счет в стране «${ruOf(countryName(acct.country))}», ${ruOf(RISK_TEXT[ar])}`) });
    else if (o.country && acct.country !== o.country) f.push({ risk: "medium", on: "bank", text: renderBi(msg("diligence.riskOf.4", { country: { text: countryName(acct.country) } })) });
  }
  // politically exposed people
  const pep = check(o, "pep");
  if (open(pep)) f.push({ risk: "high", on: "pep", text: b("A possible politically exposed person acts for it, not yet reviewed", "شخص قد يكون معرّضاً سياسياً يعمل لديها، لم يُراجع بعد", "От ее имени действует возможное публичное должностное лицо, еще не рассмотрено") });
  else if (relevant(pep)) f.push({ risk: "high", on: "pep", text: b("A politically exposed person acts for it", "شخص معرّض سياسياً يعمل لديها", "От ее имени действует публичное должностное лицо") });
  // the registry: a record that isn't kept up
  const reg = check(o, "registry");
  if (reg?.lei && !dismissed(reg) && ((reg.entity && reg.entity !== "ACTIVE") || (reg.registration && !["ISSUED", "PENDING_TRANSFER", "PENDING_ARCHIVAL"].includes(reg.registration))))
    f.push({ risk: "medium", on: "registry", text: leiState(reg.entity, reg.registration) });
  // a record under the number it gave but another name, or under its name but another number
  else if (open(reg) || relevant(reg)) f.push({ risk: "medium", on: "registry", text: b("Its LEI record doesn't match the name or registration number it gave", "سجل LEI الخاص بها لا يطابق الاسم أو رقم التسجيل الذي قدّمته", "Ее запись LEI не совпадает с указанными наименованием или регистрационным номером") });
  // ownership: a parent on a list, or in a high-risk country
  const own = check(o, "ownership");
  if (open(own)) f.push({ risk: "high", on: "ownership", text: b("A parent company may be on a sanctions list, not yet reviewed", "قد تكون شركة أم في قائمة عقوبات، لم يُراجع بعد", "Материнская компания может быть в санкционном списке, еще не рассмотрено") });
  else if (relevant(own)) f.push({ risk: "high", on: "ownership", text: b("A parent company is on a sanctions list", "شركة أم في قائمة عقوبات", "Материнская компания в санкционном списке") });
  for (const c of new Set(own?.countries ?? [])) {
    const r = countryRisk(c);
    if (r) f.push({ risk: r === "monitored" ? "medium" : "high", on: "ownership", text: b(`A parent company is in ${countryName(c).en}, ${RISK_TEXT[r].en}`, `شركة أم في ${countryName(c).ar}، ${RISK_TEXT[r].ar}`, `Материнская компания в стране «${ruOf(countryName(c))}», ${ruOf(RISK_TEXT[r])}`) });
  }
  // the contact domain
  const dom = check(o, "domain");
  if (dismissed(dom)) { /* the reviewer looked: not a concern */ }
  else if (dom?.reserved || dom?.exists === false || dom?.throwaway) f.push({ risk: "high", on: "domain", text: domainFail(o, dom) });
  else if (dom?.freeMail) f.push({ risk: "medium", on: "domain", text: b("It writes from a free mail service, not a company domain", "تراسل من خدمة بريد مجانية لا من نطاق شركة", "Пишет с бесплатного почтового сервиса, а не с домена компании") });
  else if (dom?.ageDays !== undefined && dom.ageDays < 183) f.push({ risk: "medium", on: "domain", text: b(`Its e-mail domain was registered ${countOf("day", dom.ageDays).en} ago`, `سُجّل نطاق بريدها قبل ${countOf("day", dom.ageDays, "of").ar}`, `Ее почтовый домен зарегистрирован ${ruOf(countOf("day", dom.ageDays))} назад`) });

  // the papers it gave: each thing found on them
  const papers = check(o, "papers");
  if (!dismissed(papers)) for (const it of papers?.items ?? []) if (it.finding && it.paper)
    f.push({ risk: PAPER_FINDING[it.finding].fail ? "high" : "medium", on: "papers", text: paperText(it.paper, it.finding, it.detail) });

  const risk: Risk = f.some((x) => x.risk === "high") ? "high" : f.length ? "medium" : "low";
  // a bank with a kept-up LEI and nothing against it: simplified, as a regulated institution
  const level: DdLevel = risk === "high" ? "enhanced" : risk === "low" && o.kind === "bank" && reg?.lei && reg.entity === "ACTIVE" ? "simplified" : "standard";
  return { risk, level, factors: f.sort((x, y) => Number(y.risk === "high") - Number(x.risk === "high")) };
}

/** The findings waiting for Sila's reviewer, across every party. */
export const openFindings = (o: Org) => (o.dd?.checks ?? []).filter(open);

/** The same findings, item for item: a re-run that finds exactly what was reviewed keeps the review. */
export const findingKey = (c: Pick<DdCheck, "key" | "state" | "items">) => `${c.key}:${c.state}:${(c.items ?? []).map((i) => i.label).sort().join("|")}`;

/** What the level asks of Sila's reviewer, one line each. */
export const LEVEL_ASKS: Record<DdLevel, Bi[]> = {
  simplified: [b("Identity from the register; screened every day", "الهوية من السجل؛ فحص يومي", "Личность по реестру; ежедневная проверка")],
  standard: [b("Identity, signatory and bank account checked from the papers", "التحقق من الهوية والمفوض والحساب المصرفي من الأوراق", "Личность, подписант и банковский счет проверены по документам"), b("Screened every day; checks made again every 30 days", "فحص يومي؛ تُعاد الفحوص كل 30 يوماً", "Ежедневная проверка; повторные проверки каждые 30 дней")],
  enhanced: [
    b("Owners identified and screened", "تحديد المالكين وفحصهم", "Владельцы установлены и проверены"),
    b("Every finding reviewed, with reasons recorded", "مراجعة كل نتيجة مع تسجيل الأسباب", "Каждая находка рассмотрена, причины записаны"),
    b("Verified only by a reviewer's signed decision", "لا توثيق إلا بقرار موقّع من المراجع", "Подтверждается только подписанным решением проверяющего"),
  ],
};
