import { COUNTS, kgPer, unitKey } from "./sila/units";
/** the platform's languages: Russian (the language it speaks first) and English */
export type Lang = "en" | "ru";
/** the public site's languages: the platform's own */
export type SiteLang = Lang;
/** A value's Russian, else its English: what a Russian sentence puts in where the English one puts `x.en`. */
export const ruOf = (x: { en: string; ru?: string }): string => x.ru ?? x.en;
/** A text in one language: its Russian where it has one, else its English (a text not yet in Russian reads in English). */
export const inLangOf = (x: { en: string; ru?: string }, lang: Lang): string => (lang === "ru" ? x.ru ?? x.en : x[lang]);
/** a text in the platform's languages: English and Russian (read as English where a text has none yet) */
export type Bi = { en: string; ru?: string };
/** a line of the public site's own copy, in Russian too where the site gives it */
export type Tri = Bi;

export const DICT = {
  // auth
  signIn: { en: "Sign in", ru: "Войти" },
  signInTitle: { en: "Sign in to your workspace", ru: "Вход в рабочее пространство" },
  signInSub: {
    en: "One secure sign-in for trading companies, customs brokers and customs officers.", ru: "Единый защищенный вход для торговых компаний, таможенных представителей и сотрудников таможни.",
  },
  username: { en: "Username", ru: "Имя пользователя" },
  password: { en: "Password", ru: "Пароль" },
  showPassword: { en: "Show password", ru: "Показать пароль" },
  hidePassword: { en: "Hide password", ru: "Скрыть пароль" },
  badCredentials: { en: "The username or password is incorrect.", ru: "Неверное имя пользователя или пароль." },
  loginDisabled: {
    en: "Sign-in is unavailable right now. Please try again later or contact us.", ru: "Вход сейчас недоступен. Попробуйте позже или свяжитесь с нами.",
  },
  or: { en: "or", ru: "или" },
  mobileId: { en: "Sign in with Gosuslugi (ESIA)", ru: "Войти через Госуслуги (ЕСИА)" },
  passkey: { en: "Use a passkey", ru: "Использовать ключ доступа" },
  comingSoon: { en: "Sign-in with Gosuslugi is coming soon", ru: "Вход через Госуслуги скоро появится" },
  passkeySoon: { en: "Passkeys are enabled per account", ru: "Ключи доступа включаются для каждой учетной записи" },
  verifyDoc: { en: "Verify a document", ru: "Проверить документ" },
  signOut: { en: "Sign out", ru: "Выйти" },

  // workspace chooser
  chooseWs: { en: "Choose a workspace", ru: "Выберите рабочее пространство" },
  chooseWsSub: {
    en: "In production each account opens its own workspace automatically. This demo account can open all four.", ru: "В рабочей системе каждая учетная запись автоматически открывает свое рабочее пространство. Эта демонстрационная учетная запись может открыть все четыре.",
  },
  wsCompany: { en: "Company workspace", ru: "Пространство компаний" },
  wsCompanyDesc: {
    en: "Importers, exporters and forwarders: open shipments, submit documents into the file, keep company papers.", ru: "Импортеры, экспортеры и экспедиторы: открывают поставки, представляют документы в досье, хранят документы компании.",
  },
  wsGov: { en: "Government workspace", ru: "Пространство госорганов" },
  wsGovDesc: {
    en: "Customs and other agencies: review pre-arrival filings, request information, verify documents and companies, monitor trade.", ru: "Таможня и другие органы: проверяют предварительную информацию, запрашивают сведения, проверяют документы и компании, отслеживают торговлю.",
  },
  wsAdmin: { en: "Platform operator", ru: "Оператор платформы" },
  wsAdminDesc: {
    en: "Back office: company verification, tenants, integrations, system health.", ru: "Бэк-офис: проверка компаний, арендаторы, интеграции, состояние системы.",
  },
  open: { en: "Open", ru: "Открыть" },
  switchWs: { en: "Switch workspace", ru: "Сменить рабочее пространство" },

  // company nav
  navDashboard: { en: "Dashboard", ru: "Сводка" },
  navEnvelopes: { en: "Envelopes", ru: "Конверты" },
  navInbox: { en: "Inbox", ru: "Входящие" },
  navDrafts: { en: "Drafts", ru: "Черновики" },
  navSent: { en: "Sent", ru: "Отправленные" },
  navArchive: { en: "Archive", ru: "Архив" },
  navEbl: { en: "Bills of lading", ru: "Коносаменты" },
  navFilings: { en: "Customs filings", ru: "Таможенные декларации" },
  navContacts: { en: "Contacts", ru: "Контакты" },
  navCompany: { en: "Company & users", ru: "Компания и пользователи" },
  navBilling: { en: "Billing", ru: "Оплата" },
  navApi: { en: "API & integrations", ru: "API и интеграции" },

  // gov nav
  navOverview: { en: "Overview", ru: "Обзор" },
  navQueue: { en: "Review queue", ru: "Очередь на проверку" },
  navAllFilings: { en: "All filings", ru: "Все декларации" },
  navCompanies: { en: "Registered companies", ru: "Зарегистрированные компании" },
  navStats: { en: "Trade statistics", ru: "Статистика торговли" },
  navVerify: { en: "Document verification", ru: "Проверка документов" },

  // admin nav
  navVerifications: { en: "Company verification", ru: "Проверка компаний" },
  navTenants: { en: "Tenants", ru: "Арендаторы" },
  navHealth: { en: "System health", ru: "Состояние системы" },

  // common
  search: { en: "Search", ru: "Поиск" },
  searchPh: { en: "Search documents, B/L numbers, companies…", ru: "Поиск документов, номеров коносаментов, компаний…" },
  newEnvelope: { en: "New envelope", ru: "Новый конверт" },
  newFiling: { en: "New filing", ru: "Новая декларация" },
  viewAll: { en: "View all", ru: "Показать все" },
  status: { en: "Status", ru: "Статус" },
  date: { en: "Date", ru: "Дата" },
  from: { en: "From", ru: "От" },
  to: { en: "To", ru: "Кому" },
  documents: { en: "Documents", ru: "Документы" },
  actions: { en: "Actions", ru: "Действия" },
  type: { en: "Type", ru: "Тип" },
  reference: { en: "Reference", ru: "Номер" },
  cancel: { en: "Cancel", ru: "Отмена" },
  back: { en: "Back", ru: "Назад" },
  next: { en: "Next", ru: "Далее" },
  close: { en: "Close", ru: "Закрыть" },
  download: { en: "Download PDF", ru: "Скачать PDF" },
  message: { en: "Message", ru: "Сообщение" },
  activity: { en: "Recent activity", ru: "Последние действия" },
  tasks: { en: "Needs your action", ru: "Требует ваших действий" },
  chainOfCustody: { en: "Chain of custody", ru: "Цепочка владения" },
  evidence: { en: "Evidence", ru: "Доказательства" },
  anchored: { en: "Anchored & time-stamped", ru: "Закреплено и снабжено меткой времени" },
  pendingAnchor: { en: "Awaiting next anchor batch", ru: "Ожидает следующего пакета закрепления" },
  holder: { en: "Holder", ru: "Держатель" },
  parties: { en: "Parties", ru: "Стороны" },
  shipper: { en: "Shipper", ru: "Грузоотправитель" },
  consignee: { en: "Consignee", ru: "Грузополучатель" },
  carrier: { en: "Carrier", ru: "Перевозчик" },
  vessel: { en: "Vessel / voyage", ru: "Судно / рейс" },
  route: { en: "Route", ru: "Маршрут" },
  units: { en: "units", ru: "ед." },

  // signing
  signAndSend: { en: "Sign & transfer", ru: "Подписать и передать" },
  signTitle: { en: "Review and sign", ru: "Проверка и подпись" },
  signIntro: {
    en: "You are signing exactly the details below. The transfer is final once signed.", ru: "Вы подписываете ровно те данные, что указаны ниже. После подписания передача окончательна.",
  },
  signWith: { en: "Sign with", ru: "Подписать с помощью" },
  signingPasskey: { en: "Passkey on this device", ru: "Ключ доступа на этом устройстве" },
  signingMobileId: { en: "Goskey (demonstration, connected later)", ru: "Госключ (демонстрация, подключение позже)" },
  confirmFinal: {
    en: "I understand that this action is final and will be recorded in the evidence ledger.", ru: "Я понимаю, что это действие окончательно и будет записано в реестр доказательств.",
  },
  sign: { en: "Sign", ru: "Подписать" },
  signing: { en: "Waiting for signature…", ru: "Ожидание подписи…" },
  signed: { en: "Signed and recorded", ru: "Подписано и записано" },
  price: { en: "Price", ru: "Цена" },
  whoPays: { en: "Who pays", ru: "Кто платит" },
  iPay: { en: "We pay", ru: "Платим мы" },
  recipientPays: { en: "Recipient pays", ru: "Платит получатель" },

  // gov
  decision: { en: "Decision", ru: "Решение" },
  accept: { en: "Accept", ru: "Принять" },
  requestInfo: { en: "Request information", ru: "Запросить сведения" },
  reject: { en: "Reject", ru: "Отклонить" },
  risk: { en: "Risk", ru: "Риск" },
  checks: { en: "Automated checks", ru: "Автоматические проверки" },
  importer: { en: "Importer", ru: "Импортер" },
  exporter: { en: "Exporter", ru: "Экспортер" },
  eta: { en: "ETA", ru: "Ожидаемое прибытие" },
  port: { en: "Port of entry", ru: "Пункт ввоза" },
  hs: { en: "HS codes", ru: "Коды ТН ВЭД" },
  value: { en: "Declared value", ru: "Заявленная стоимость" },
  officerNote: { en: "Note to the filer (optional)", ru: "Комментарий для декларанта (необязательно)" },
} satisfies Record<string, Bi>;

export type DictKey = keyof typeof DICT;

export function tr(lang: Lang, key: DictKey): string {
  return inLangOf(DICT[key], lang);
}

/** An English possessive: "Nevsky Shipping Agency'" but "Tamozhenny Partner's". */
export const owns = (name: string) => (/s$/i.test(name) ? `${name}'` : `${name}'s`);

/** A name inside an English sentence: "Certificate of conformity (EAEU)" → "certificate of conformity (EAEU)", acronyms kept. */
/** a name as it reads inside a sentence: lower case first, but never a proper name (a Russian or Eurasian certificate
 * keeps its capital, as an abbreviation and a Russian body's name do) */
// (a body's name keeps its capitals, before its initials or as the trade writes it alone: "Federal Customs Service
// (FCS) approval", "Rosselkhoznadzor import permit"; "Safety data sheet (SDS)" is no name)
const BODY = /^[A-Z][a-z]+(?: (?:of|and|for|the|[A-Z][a-z]+))* [A-Z][a-z]+ \([A-Z][A-Za-z]+\)/;
// (the article "A" before an abbreviation is a word like any other: "an EAEU certificate", never "Not shown: An EAEU
// certificate"; manual run 6, M86)
export const lowerFirst = (name: string) => ((/^[A-Z][a-z]/.test(name) || /^A\s/.test(name)) && !/^(Arab|Russia|Russian|Eurasian|Islamic|Gulf|European|Chinese|Indian|Saudi|Emirati|Turkish|Egyptian|Iraqi|Rosselkhoznadzor|Rospotrebnadzor|Roskomnadzor|Roszdravnadzor|Rosstandart|Rosaccreditation|Rosprirodnadzor|Rosgvardia|Minpromtorg|Minzdrav|Mintsifry)\b/.test(name) && !BODY.test(name) ? `${name.charAt(0).toLowerCase()}${name.slice(1)}` : name);
export const upperFirst = (s: string) => (s ? `${s.charAt(0).toUpperCase()}${s.slice(1)}` : s);
/**
 * A Russian common noun inside a sentence: lower case first ("коммерческий инвойс"), but never an abbreviation
 * ("ДТ", "ТН ВЭД"), a word with a capital inside it, or a name the trade writes with its capital ("Россельхознадзор").
 */
const RU_PROPER = /^(Россельхознадзор|Роспотребнадзор|Росаккредитаци|Росстандарт|Минпромторг|Минздрав|Росздравнадзор|Роскомнадзор|Минцифр|Росгварди|Росприроднадзор|Росфинмониторинг|Росалкогольтабакконтрол|Пробирн|МЧС|Минтранс|Минкультур|Банк России|Евразийск|Таможенн[а-я]* союз|Российск|Правительств|Федеральн[а-я]* таможенн|ФТС|ФНС|ЕАЭС|ЕЭК|Сила|Честный знак|Меркурий|Аргус|Россия|Китай|Индия|Турция|Казахстан|Беларусь)/;
export const lowerFirstRu = (name: string) => (/^[А-ЯЁ][а-яё]/.test(name) && !RU_PROPER.test(name) ? `${name.charAt(0).toLowerCase()}${name.slice(1)}` : name);
/**
 * A count's noun in Russian as the number takes it: one ("1 документ", also 21, 31…), few ("2 документа", 2–4 and
 * 22–24…) and many ("5 документов", 5–20, 11–14 and the rest). The forms are [one, few, many].
 */
export const ruN = (n: number, [one, few, many]: readonly [string, string, string]) => {
  const a = Math.abs(n) % 100, b = a % 10;
  return a >= 11 && a <= 14 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many;
};
/**
 * A list as one sentence says it, in both languages: "A, B and C", "A, B и C". `things`: the items are common nouns
 * (documents, goods, acts), so each after the first starts in lower case ("Commercial invoice, bill of lading", never
 * "…, Bill of lading": run K3's e-mails, 10 November); a company's or a person's name keeps its capital (leave
 * `things` off). `and: false`: a bare list, "A, B, C". Every list a sentence or a line holds is built here:
 * server/scripts/check-facts.mjs counts the ones joined by hand, which may only fall.
 */
export function listBi(xs: { en: string; ru?: string }[], o: ListHow = {}): { en: string; ru: string } {
  return { en: listIn(xs.map((x) => x.en), "en", o), ru: listIn(xs.map((x) => x.ru ?? x.en), "ru", o) };
}
type ListHow = { things?: boolean; and?: boolean; or?: boolean; serial?: boolean };
/**
 * The same list in one language, where a sentence is built one language at a time. `or`: "A, B or C", "A, B или C".
 * `serial`: a comma before the last too, where the items hold lists of their own ("A and B, C, and D"; in Russian "A и B; C и D").
 * `and: false` also lists the parts of one value (container numbers, tariff codes, file numbers): "A, B, C".
 */
export function listIn(xs: readonly unknown[], lang: Lang, o: ListHow = {}): string {
  // (each part as a join writes it: a number as its digits, nothing for a missing one)
  const ys = xs.map((x, i) => { const y = x === undefined || x === null ? "" : String(x); return i && o.things ? (lang === "en" ? lowerFirst(y) : lowerFirstRu(y)) : y; });
  if (o.and === false) return ys.join(", ");
  // (Russian puts no comma before its "и" or "или"; items that hold lists of their own are set apart by ";")
  if (lang === "ru") return ys.length < 2 ? ys.join("") : `${ys.slice(0, -1).join(o.serial ? "; " : ", ")} ${o.or ? "или" : "и"} ${ys[ys.length - 1]}`;
  return ys.length < 2 ? ys.join("") : `${ys.slice(0, -1).join(", ")}${o.serial ? "," : ""} ${o.or ? "or" : "and"} ${ys[ys.length - 1]}`;
}
/** A name as written, without the full stop it may end on (a tariff description), to put before a colon or a comma. */
export const noStop = (s: string) => s.replace(/\.\s*$/, "");
const UNIT_RU: Record<string, string> = { pcs: "шт.", pieces: "шт.", piece: "шт.", bags: "меш.", bag: "меш.", ctn: "кор.", cartons: "кор.", carton: "кор.", boxes: "ящ.", box: "ящ.",
  pallets: "палл.", pallet: "палл.", sets: "компл.", set: "компл.", m: "м", t: "т", kg: "кг" };
/** A count's Russian short name, by the tariff unit it measures in (units.ts COUNTS). */
const COUNT_RU: Record<string, string> = { unit: "шт.", litre: "л", "m²": "м²", "m³": "м³", metre: "м", carat: "кар", pairs: "пар", "1,000 kWh": "1000 кВт·ч" };
/** A unit of quantity in the reader's language, read as the tariff reads it: a weight (kgPer) or a count (COUNTS), the
 * UN/ECE Recommendation 20 codes invoices print among them (PCE, KGM, SET, MTR; RL-08); the supplier's own documents keep
 * theirs, and a unit neither reads stays as written. */
export const unitIn = (unit: string, lang: Lang) => {
  if (lang !== "ru") return unit;
  const named = UNIT_RU[unit] ?? UNIT_RU[unit.toLowerCase()];
  if (named) return named;
  const kg = kgPer(unit), count = Object.keys(COUNTS).find((k) => COUNTS[k].test(unitKey(unit)));
  return kg === 1 ? "кг" : kg === 1000 ? "т" : count ? COUNT_RU[count] ?? unit : unit;
};
/** A weight in kilograms, its number already formatted, in the reader's language: never a hand-written "kg" on a screen
 * (server/scripts/check-wording.mjs; manual run M36). */
export const kgIn = (n: string, lang: Lang) => `${n} ${unitIn("kg", lang)}`;

/** "1 day", "3 days". */
export const enDays = (n: number) => (n === 1 ? "1 day" : `${n} days`);
/** "1 document", "3 documents". */
export const enDocs = (n: number) => (n === 1 ? "1 document" : `${n} documents`);
/** Text as it is copied out of Sila (into the customs system, say): without any direction marks a pasted text carried. */
export const plainText = (s: string) => s.replace(/[\u200E\u200F\u2066-\u2069]/g, "");
/** A company's legal form where it leads its name ("ООО «Балтика Фудс Трейдинг»", "ПАО Сбербанк"). */
const LEGAL_FORM = /^(ООО|ОАО|ЗАО|ПАО|НАО|АО|ИП|ГУП|МУП|ФГУП|АНО)$/;
/** A name's initials for its avatar: the first letters of its first two words, without direction marks, quote marks or the
 * legal form that leads a company's name ("ООО «Балтика Фудс Трейдинг»": "БФ"). Every avatar takes its letters here. */
export const initialsOf = (name: string) => {
  const words = plainText(name).replace(/[«»"“”„]/g, " ").split(/\s+/).filter(Boolean);
  const own = words.slice(words.findIndex((w) => !LEGAL_FORM.test(w)) >>> 0);
  return (own.length ? own : words).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
};
/** A sentence that ends on a name ending in a full stop ("Pvt. Ltd.", "Co., Ltd.") keeps one full stop, not two. */
// (a stop after an amount whose currency ends in its own, "1 250 руб.", with a direction mark between them, is one stop too)
export const tidy = (s: string) => s.replace(/(?<!\.)\.([\u200e\u200f\u2066-\u2069]*)\.(?!\.)(?=[\s"'”)]|$)/g, ".$1").replace(/([.!?])(["'”»])\./g, "$1$2");

type Text = string | Bi | null | undefined | false;
/** Whether a row holds what was searched in any of its texts, a name in either of its languages (any case; an empty
 * search finds every row): a Russian admin finds "ПАО Сбербанк" by "Сбербанк". */
export function found(q: string, ...texts: Text[]) {
  const k = q.trim().toLowerCase();
  const said = (t: Text): string[] => (typeof t === "string" ? [t] : t ? [t.en, t.ru ?? ""] : []);
  return !k || texts.flatMap(said).some((t) => t.toLowerCase().includes(k));
}
