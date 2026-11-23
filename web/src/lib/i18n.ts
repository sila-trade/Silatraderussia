/** the platform's languages: English, Arabic (kept by the shared code) and Russian (the language this deployment speaks) */
export type Lang = "en" | "ar" | "ru";
/** the public site's languages: the platform's own */
export type SiteLang = Lang;
/** A value's Russian, else its English: what a Russian sentence puts in where the English one puts `x.en`. */
export const ruOf = (x: { en: string; ru?: string }): string => x.ru ?? x.en;
/** A text in one language: its Russian where it has one, else its English (a text not yet in Russian reads in English). */
export const inLangOf = (x: { en: string; ar: string; ru?: string }, lang: Lang): string => (lang === "ru" ? x.ru ?? x.en : x[lang]);
/** a text in the platform's languages: English, Arabic and, for the Russian deployment, Russian (read as English where
 * a text has none yet) */
export type Bi = { en: string; ar: string; ru?: string };
/** a line of the public site's own copy, in Russian too where the site gives it */
export type Tri = Bi;

export const DICT = {
  // auth
  signIn: { en: "Sign in", ar: "تسجيل الدخول", ru: "Войти" },
  signInTitle: { en: "Sign in to your workspace", ar: "سجّلوا الدخول إلى مساحة عملكم", ru: "Вход в рабочее пространство" },
  signInSub: {
    en: "One secure sign-in for trading companies, customs brokers and customs officers.",
    ar: "تسجيل دخول آمن واحد للشركات التجارية والمخلّصين الجمركيين وموظفي الجمارك.", ru: "Единый защищенный вход для торговых компаний, таможенных представителей и сотрудников таможни.",
  },
  username: { en: "Username", ar: "اسم المستخدم", ru: "Имя пользователя" },
  password: { en: "Password", ar: "كلمة المرور", ru: "Пароль" },
  showPassword: { en: "Show password", ar: "إظهار كلمة المرور", ru: "Показать пароль" },
  hidePassword: { en: "Hide password", ar: "إخفاء كلمة المرور", ru: "Скрыть пароль" },
  badCredentials: { en: "The username or password is incorrect.", ar: "اسم المستخدم أو كلمة المرور غير صحيحة.", ru: "Неверное имя пользователя или пароль." },
  loginDisabled: {
    en: "Sign-in is unavailable right now. Please try again later or contact us.",
    ar: "تسجيل الدخول غير متاح حالياً. حاولوا لاحقاً أو تواصلوا معنا.", ru: "Вход сейчас недоступен. Попробуйте позже или свяжитесь с нами.",
  },
  or: { en: "or", ar: "أو", ru: "или" },
  mobileId: { en: "Sign in with Gosuslugi (ESIA)", ar: "الدخول عبر بوابة الخدمات الحكومية", ru: "Войти через Госуслуги (ЕСИА)" },
  passkey: { en: "Use a passkey", ar: "استخدام مفتاح المرور", ru: "Использовать ключ доступа" },
  comingSoon: { en: "Sign-in with Gosuslugi is coming soon", ar: "تسجيل الدخول عبر بوابة الخدمات الحكومية قريباً", ru: "Вход через Госуслуги скоро появится" },
  passkeySoon: { en: "Passkeys are enabled per account", ar: "تُفعَّل مفاتيح المرور لكل حساب", ru: "Ключи доступа включаются для каждой учетной записи" },
  verifyDoc: { en: "Verify a document", ar: "التحقق من مستند", ru: "Проверить документ" },
  signOut: { en: "Sign out", ar: "تسجيل الخروج", ru: "Выйти" },
  language: { en: "العربية", ar: "English", ru: "English" },

  // workspace chooser
  chooseWs: { en: "Choose a workspace", ar: "اختاروا مساحة العمل", ru: "Выберите рабочее пространство" },
  chooseWsSub: {
    en: "In production each account opens its own workspace automatically. This demo account can open all four.",
    ar: "في النظام الفعلي يفتح كل حساب مساحة عمله تلقائياً. هذا الحساب التجريبي يستطيع فتح المساحات الأربع.", ru: "В рабочей системе каждая учетная запись автоматически открывает свое рабочее пространство. Эта демонстрационная учетная запись может открыть все четыре.",
  },
  wsCompany: { en: "Company workspace", ar: "مساحة الشركات", ru: "Пространство компаний" },
  wsCompanyDesc: {
    en: "Importers, exporters and forwarders: open shipments, submit documents into the file, keep company papers.",
    ar: "المستوردون والمصدّرون ووكلاء الشحن: فتح الشحنات وتقديم المستندات إلى الملف وحفظ أوراق الشركة.", ru: "Импортеры, экспортеры и экспедиторы: открывают поставки, представляют документы в досье, хранят документы компании.",
  },
  wsGov: { en: "Government workspace", ar: "مساحة الجهات الحكومية", ru: "Пространство госорганов" },
  wsGovDesc: {
    en: "Customs and other agencies: review pre-arrival filings, request information, verify documents and companies, monitor trade.",
    ar: "الجمارك والجهات الأخرى: مراجعة البيانات المسبقة، طلب المعلومات، التحقق من المستندات والشركات، ومتابعة التجارة.", ru: "Таможня и другие органы: проверяют предварительную информацию, запрашивают сведения, проверяют документы и компании, отслеживают торговлю.",
  },
  wsAdmin: { en: "Platform operator", ar: "مشغّل المنصة", ru: "Оператор платформы" },
  wsAdminDesc: {
    en: "Back office: company verification, tenants, integrations, system health.",
    ar: "المكتب الخلفي: التحقق من الشركات، الجهات المستضيفة، التكاملات، وحالة النظام.", ru: "Бэк-офис: проверка компаний, арендаторы, интеграции, состояние системы.",
  },
  open: { en: "Open", ar: "فتح", ru: "Открыть" },
  switchWs: { en: "Switch workspace", ar: "تبديل مساحة العمل", ru: "Сменить рабочее пространство" },

  // company nav
  navDashboard: { en: "Dashboard", ar: "لوحة المعلومات", ru: "Сводка" },
  navEnvelopes: { en: "Envelopes", ar: "المظاريف", ru: "Конверты" },
  navInbox: { en: "Inbox", ar: "الوارد", ru: "Входящие" },
  navDrafts: { en: "Drafts", ar: "المسودات", ru: "Черновики" },
  navSent: { en: "Sent", ar: "المرسل", ru: "Отправленные" },
  navArchive: { en: "Archive", ar: "الأرشيف", ru: "Архив" },
  navEbl: { en: "Bills of lading", ar: "سندات الشحن", ru: "Коносаменты" },
  navFilings: { en: "Customs filings", ar: "البيانات الجمركية", ru: "Таможенные декларации" },
  navContacts: { en: "Contacts", ar: "جهات الاتصال", ru: "Контакты" },
  navCompany: { en: "Company & users", ar: "الشركة والمستخدمون", ru: "Компания и пользователи" },
  navBilling: { en: "Billing", ar: "الفوترة", ru: "Оплата" },
  navApi: { en: "API & integrations", ar: "الواجهات والتكاملات", ru: "API и интеграции" },

  // gov nav
  navOverview: { en: "Overview", ar: "نظرة عامة", ru: "Обзор" },
  navQueue: { en: "Review queue", ar: "قائمة المراجعة", ru: "Очередь на проверку" },
  navAllFilings: { en: "All filings", ar: "جميع البيانات", ru: "Все декларации" },
  navCompanies: { en: "Registered companies", ar: "الشركات المسجلة", ru: "Зарегистрированные компании" },
  navStats: { en: "Trade statistics", ar: "إحصاءات التجارة", ru: "Статистика торговли" },
  navVerify: { en: "Document verification", ar: "التحقق من المستندات", ru: "Проверка документов" },

  // admin nav
  navVerifications: { en: "Company verification", ar: "التحقق من الشركات", ru: "Проверка компаний" },
  navTenants: { en: "Tenants", ar: "الجهات المستضيفة", ru: "Арендаторы" },
  navHealth: { en: "System health", ar: "حالة النظام", ru: "Состояние системы" },

  // common
  search: { en: "Search", ar: "بحث", ru: "Поиск" },
  searchPh: { en: "Search documents, B/L numbers, companies…", ar: "ابحثوا عن مستندات، أرقام سندات شحن، شركات…", ru: "Поиск документов, номеров коносаментов, компаний…" },
  newEnvelope: { en: "New envelope", ar: "مظروف جديد", ru: "Новый конверт" },
  newFiling: { en: "New filing", ar: "بيان جديد", ru: "Новая декларация" },
  viewAll: { en: "View all", ar: "عرض الكل", ru: "Показать все" },
  status: { en: "Status", ar: "الحالة", ru: "Статус" },
  date: { en: "Date", ar: "التاريخ", ru: "Дата" },
  from: { en: "From", ar: "من", ru: "От" },
  to: { en: "To", ar: "إلى", ru: "Кому" },
  documents: { en: "Documents", ar: "المستندات", ru: "Документы" },
  actions: { en: "Actions", ar: "الإجراءات", ru: "Действия" },
  type: { en: "Type", ar: "النوع", ru: "Тип" },
  reference: { en: "Reference", ar: "المرجع", ru: "Номер" },
  cancel: { en: "Cancel", ar: "إلغاء", ru: "Отмена" },
  back: { en: "Back", ar: "رجوع", ru: "Назад" },
  next: { en: "Next", ar: "التالي", ru: "Далее" },
  close: { en: "Close", ar: "إغلاق", ru: "Закрыть" },
  download: { en: "Download PDF", ar: "تنزيل PDF", ru: "Скачать PDF" },
  message: { en: "Message", ar: "الرسالة", ru: "Сообщение" },
  activity: { en: "Recent activity", ar: "آخر النشاطات", ru: "Последние действия" },
  tasks: { en: "Needs your action", ar: "بانتظار إجراء منكم", ru: "Требует ваших действий" },
  chainOfCustody: { en: "Chain of custody", ar: "سلسلة الحيازة", ru: "Цепочка владения" },
  evidence: { en: "Evidence", ar: "الأدلة", ru: "Доказательства" },
  anchored: { en: "Anchored & time-stamped", ar: "مثبّت ومختوم زمنياً", ru: "Закреплено и снабжено меткой времени" },
  pendingAnchor: { en: "Awaiting next anchor batch", ar: "بانتظار دفعة التثبيت التالية", ru: "Ожидает следующего пакета закрепления" },
  holder: { en: "Holder", ar: "الحامل", ru: "Держатель" },
  parties: { en: "Parties", ar: "الأطراف", ru: "Стороны" },
  shipper: { en: "Shipper", ar: "الشاحن", ru: "Грузоотправитель" },
  consignee: { en: "Consignee", ar: "المرسل إليه", ru: "Грузополучатель" },
  carrier: { en: "Carrier", ar: "الناقل", ru: "Перевозчик" },
  vessel: { en: "Vessel / voyage", ar: "السفينة / الرحلة", ru: "Судно / рейс" },
  route: { en: "Route", ar: "المسار", ru: "Маршрут" },
  units: { en: "units", ar: "وحدة", ru: "ед." },

  // signing
  signAndSend: { en: "Sign & transfer", ar: "توقيع ونقل", ru: "Подписать и передать" },
  signTitle: { en: "Review and sign", ar: "المراجعة والتوقيع", ru: "Проверка и подпись" },
  signIntro: {
    en: "You are signing exactly the details below. The transfer is final once signed.",
    ar: "أنتم توقّعون على التفاصيل أدناه تماماً. يصبح النقل نهائياً بعد التوقيع.", ru: "Вы подписываете ровно те данные, что указаны ниже. После подписания передача окончательна.",
  },
  signWith: { en: "Sign with", ar: "التوقيع بواسطة", ru: "Подписать с помощью" },
  signingPasskey: { en: "Passkey on this device", ar: "مفتاح المرور على هذا الجهاز", ru: "Ключ доступа на этом устройстве" },
  signingMobileId: { en: "Goskey (qualified electronic signature)", ar: "تطبيق المفتاح الحكومي (توقيع إلكتروني معتمد)", ru: "Госключ (квалифицированная электронная подпись)" },
  confirmFinal: {
    en: "I understand that this action is final and will be recorded in the evidence ledger.",
    ar: "أفهم أن هذا الإجراء نهائي وسيُسجَّل في سجل الأدلة.", ru: "Я понимаю, что это действие окончательно и будет записано в реестр доказательств.",
  },
  sign: { en: "Sign", ar: "توقيع", ru: "Подписать" },
  signing: { en: "Waiting for signature…", ar: "بانتظار التوقيع…", ru: "Ожидание подписи…" },
  signed: { en: "Signed and recorded", ar: "تم التوقيع والتسجيل", ru: "Подписано и записано" },
  price: { en: "Price", ar: "السعر", ru: "Цена" },
  whoPays: { en: "Who pays", ar: "من يدفع", ru: "Кто платит" },
  iPay: { en: "We pay", ar: "ندفع نحن", ru: "Платим мы" },
  recipientPays: { en: "Recipient pays", ar: "يدفع المستلم", ru: "Платит получатель" },

  // gov
  decision: { en: "Decision", ar: "القرار", ru: "Решение" },
  accept: { en: "Accept", ar: "قبول", ru: "Принять" },
  requestInfo: { en: "Request information", ar: "طلب معلومات", ru: "Запросить сведения" },
  reject: { en: "Reject", ar: "رفض", ru: "Отклонить" },
  risk: { en: "Risk", ar: "المخاطر", ru: "Риск" },
  checks: { en: "Automated checks", ar: "الفحوصات الآلية", ru: "Автоматические проверки" },
  importer: { en: "Importer", ar: "المستورد", ru: "Импортер" },
  exporter: { en: "Exporter", ar: "المصدّر", ru: "Экспортер" },
  eta: { en: "ETA", ar: "موعد الوصول", ru: "Ожидаемое прибытие" },
  port: { en: "Port of entry", ar: "منفذ الدخول", ru: "Пункт ввоза" },
  hs: { en: "HS codes", ar: "رموز النظام المنسق", ru: "Коды ТН ВЭД" },
  value: { en: "Declared value", ar: "القيمة المصرح بها", ru: "Заявленная стоимость" },
  officerNote: { en: "Note to the filer (optional)", ar: "ملاحظة لمقدم البيان (اختياري)", ru: "Комментарий для декларанта (необязательно)" },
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
 * A list as one sentence says it, in both languages: "A, B and C", "A وB وC". `things`: the items are common nouns
 * (documents, goods, acts), so each after the first starts in lower case ("Commercial invoice, bill of lading", never
 * "…, Bill of lading": run K3's e-mails, 10 November); a company's or a person's name keeps its capital (leave
 * `things` off). `and: false`: a bare list, "A, B, C" ("A، B، C"). Every list a sentence or a line holds is built here:
 * server/scripts/check-facts.mjs counts the ones joined by hand, which may only fall.
 */
export function listBi(xs: { en: string; ar: string; ru?: string }[], o: ListHow = {}): { en: string; ar: string; ru: string } {
  return { en: listIn(xs.map((x) => x.en), "en", o), ar: listIn(xs.map((x) => x.ar), "ar", o), ru: listIn(xs.map((x) => x.ru ?? x.en), "ru", o) };
}
type ListHow = { things?: boolean; and?: boolean; or?: boolean; serial?: boolean };
/**
 * The same list in one language, where a sentence is built one language at a time. `or`: "A, B or C", "A أو B أو C".
 * `serial`: a comma before the last too, where the items hold lists of their own ("A and B, C, and D"; "…، وD").
 * `and: false` also lists the parts of one value (container numbers, tariff codes, file numbers): "A, B, C".
 */
export function listIn(xs: readonly unknown[], lang: Lang, o: ListHow = {}): string {
  // (each part as a join writes it: a number as its digits, nothing for a missing one)
  const ys = xs.map((x, i) => { const y = x === undefined || x === null ? "" : String(x); return i && o.things ? (lang === "en" ? lowerFirst(y) : lang === "ru" ? lowerFirstRu(y) : y) : y; });
  if (o.and === false) return ys.join(lang === "ar" ? "، " : ", ");
  if (lang === "ar") return o.or ? ys.join(" أو ") : o.serial ? ys.join("، و") : ys.join(" و");
  // (Russian puts no comma before its "и" or "или"; items that hold lists of their own are set apart by ";")
  if (lang === "ru") return ys.length < 2 ? ys.join("") : `${ys.slice(0, -1).join(o.serial ? "; " : ", ")} ${o.or ? "или" : "и"} ${ys[ys.length - 1]}`;
  return ys.length < 2 ? ys.join("") : `${ys.slice(0, -1).join(", ")}${o.serial ? "," : ""} ${o.or ? "or" : "and"} ${ys[ys.length - 1]}`;
}
/** A name as written, without the full stop it may end on (a tariff description), to put before a colon or a comma. */
export const noStop = (s: string) => s.replace(/\.\s*$/, "");
/** "for" in Arabic before a noun: "للاعتماد" before the article, "لميناء" before an Arabic word, "لـVolga" before a Latin name. */
export const arFor = (x: string) => (x.startsWith("ال") ? `لل${x.slice(2)}` : /^[\u0600-\u06ff]/.test(x) ? `ل${x}` : `لـ${x}`);

const PLACE_AR: Record<string, string> = { "Saint Petersburg": "سانت بطرسبرغ", Novorossiysk: "نوفوروسيسك", Vladivostok: "فلاديفوستوك", Moscow: "موسكو", Sheremetyevo: "شيريميتيفو", Pogranichny: "بوغرانيتشني", "Kani-Kurgan": "كاني-كورغان", "Verkhny Lars": "فيرخني لارس", Russia: "روسيا" };
/** Terms of sale with a Russian place in Arabic ("CFR Saint Petersburg" → "CFR سانت بطرسبرغ"); foreign places stay as written. */
const PLACES_AR: [RegExp, string][] = [
  [/\bBig Port of Saint Petersburg\b/g, "ميناء سانت بطرسبرغ الكبير"], [/\bNovorossiysk Port\b/g, "ميناء نوفوروسيسك"], [/\bSheremetyevo( Airport)?\b/g, "مطار شيريميتيفو"],
  [/\bPogranichny road crossing\b/gi, "منفذ بوغرانيتشني البري"], [/\bKani-Kurgan road crossing\b/gi, "منفذ كاني-كورغان البري"], [/\bVerkhny Lars road crossing\b/gi, "منفذ فيرخني لارس البري"],
];
// (every Russian place the list names in Arabic, from the list itself: a place left in Latin on the Arabic facts, D490)
const PLACE_WORD = new RegExp(`\\b(${Object.keys(PLACE_AR).sort((a, z) => z.length - a.length).join("|")})\\b`, "g");
// (all or nothing: a place goes into Arabic only when every word of it has its Arabic name, its commas then Arabic too;
// else it stays as the contract writes it, manual run 6, M98)
export const termsIn = (terms: string, lang: Lang) => {
  if (lang !== "ar") return terms;
  const ar = PLACES_AR.reduce((t, [re, x]) => t.replace(re, x), terms).replace(PLACE_WORD, (m) => PLACE_AR[m]);
  const place = ar.replace(/^[A-Z]{3}\s+/, "");
  return /\p{Script=Latin}/u.test(place) ? terms : ar.replace(/,\s*/g, "، ");
};
const UNIT_AR: Record<string, string> = { pcs: "قطعة", pieces: "قطعة", piece: "قطعة", bags: "كيس", bag: "كيس", ctn: "كرتونة", cartons: "كرتونة", carton: "كرتونة", boxes: "صندوق", box: "صندوق",
  pallets: "منصة", pallet: "منصة", sets: "طقم", m: "م", t: "طن", kg: "كغ" };
const UNIT_RU: Record<string, string> = { pcs: "шт.", pieces: "шт.", piece: "шт.", bags: "меш.", bag: "меш.", ctn: "кор.", cartons: "кор.", carton: "кор.", boxes: "ящ.", box: "ящ.",
  pallets: "палл.", pallet: "палл.", sets: "компл.", m: "м", t: "т", kg: "кг" };
/** A unit of quantity in the reader's language; the supplier's own documents keep theirs. */
export const unitIn = (unit: string, lang: Lang) => (lang === "ar" ? UNIT_AR[unit] ?? UNIT_AR[unit.toLowerCase()] ?? unit : lang === "ru" ? UNIT_RU[unit] ?? UNIT_RU[unit.toLowerCase()] ?? unit : unit);
/** A weight in kilograms, its number already formatted, in the reader's language: never a hand-written "kg" on a screen
 * (server/scripts/check-wording.mjs; manual run M36). */
export const kgIn = (n: string, lang: Lang) => `${n} ${unitIn("kg", lang)}`;

/**
 * A count in Arabic as the number takes it: one and two have their own words, three to ten the plural, eleven to
 * ninety-nine the singular ("3 ملفات", "11 ملفاً", "100 ملف"). The forms are [one, two, plural, singular after
 * eleven], each with the word's adjectives and in the sentence's case ("ملفين" after a preposition).
 */
export function arN(n: number, [one, two, few, many]: readonly [string, string, string, string]) {
  if (n === 1) return one;
  if (n === 2) return two;
  const r = n % 100;
  if (n === 0 || (r >= 3 && r <= 10)) return `${n} ${few}`;
  return `${n} ${r >= 11 ? many : many.replace(/اً(?=\s|$)/g, "")}`;
}
/** "n documents" in Arabic, as a subject or a label ("مستندان"). */
export const arDocs = (n: number) => arN(n, ["مستند واحد", "مستندان", "مستندات", "مستنداً"]);
/** "n overdue documents", as a subject ("3 مستندات متأخرة"). */
export const arLateDocs = (n: number) => arN(n, ["مستند متأخر", "مستندان متأخران", "مستندات متأخرة", "مستنداً متأخراً"]);
/**
 * A document's Arabic name is feminine by its first word: one ending in ة ("شهادة المنشأ", "الفاتورة التجارية"), or a
 * plural of things ("تعليمات الشحن"); the verb before or after it agrees ("قُدّمت شهادة المنشأ", "قُدّم إذن التسليم").
 */
export const arFem = (name: string) => { const w = name.trim().split(/\s+/)[0]?.replace(/^ال/, "") ?? ""; return /ة$/.test(w) || ["تعليمات", "سجلات", "شروط"].includes(w); };
/** "n documents" after a preposition ("بانتظار مستندين"), or as a verb's object ("تطلب مستنداً واحداً"). */
export const arDocsOf = (n: number, object = false) => arN(n, [object ? "مستنداً واحداً" : "مستند واحد", "مستندين", "مستندات", "مستنداً"]);
/** "n files" in Arabic, as a subject or a label. */
export const arFiles = (n: number) => arN(n, ["ملف واحد", "ملفان", "ملفات", "ملفاً"]);
/** "n files" after a preposition ("في ملفين"). */
export const arFilesOf = (n: number) => arN(n, ["ملف واحد", "ملفين", "ملفات", "ملفاً"]);
/** "n open files", as a label. */
export const arOpenFiles = (n: number) => arN(n, ["ملف مفتوح واحد", "ملفان مفتوحان", "ملفات مفتوحة", "ملفاً مفتوحاً"]);
/** "n days", as a label. */
export const arDays = (n: number) => arN(n, ["يوم واحد", "يومان", "أيام", "يوماً"]);
/** "n days" after a preposition or a word it belongs to ("بعد يومين", "إشعار يومين"). */
export const arDaysOf = (n: number) => arN(n, ["يوم واحد", "يومين", "أيام", "يوماً"]);
/** "1 day", "3 days". */
export const enDays = (n: number) => (n === 1 ? "1 day" : `${n} days`);
/** "1 document", "3 documents". */
export const enDocs = (n: number) => (n === 1 ? "1 document" : `${n} documents`);
/** "n problems", as a subject or a label. */
export const arProblems = (n: number) => arN(n, ["مشكلة واحدة", "مشكلتان", "مشكلات", "مشكلة"]);
/** "n steps", as a subject or a label. */
export const arSteps = (n: number) => arN(n, ["خطوة واحدة", "خطوتان", "خطوات", "خطوة"]);
/**
 * Latin company names that end in a full stop ("Rawabi Office Systems Co."), set apart in Arabic text as one unit
 * (Unicode's first-strong isolate) so the stop stays at the name's end: left bare in a right-to-left line, the bidi
 * algorithm moves it to the name's far side (".Rawabi Office Systems Co"). The names are the companies in the screen's
 * state (setLatinNames), so a sentence's own full stop is never touched.
 */
let latinNames: RegExp | null = null;
let latinKey = "";
export function setLatinNames(names: string[]) {
  const own = [...new Set(names.filter((n) => /[A-Za-z]/.test(n) && !/[\u0600-\u06FF]/.test(n) && n.endsWith(".")))].sort((a, b) => b.length - a.length);
  const key = own.join("\n");
  if (key === latinKey) return;
  latinKey = key;
  latinNames = own.length ? new RegExp(`(?<!\u2068)(?:${own.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "g") : null;
}
/** Latin text set apart from an Arabic sentence's direction (U+2068 … U+2069): its own punctuation stays at its end. */
export const isolate = (x: string) => `\u2068${x}\u2069`;
/**
 * A Latin run whose last mark (its full stop, its closing bracket) stands right before Arabic punctuation ("Ningbo
 * Everbright Lighting Co., Ltd.؛", "Gorizont Trade (Russia)؟"): no sentence ends there, so the mark is the run's own, and
 * drawn by the Arabic around it it lands on the run's far side. Every Arabic text the screens show passes here
 * (isolateNames), so a name typed in a form, not yet a company on Sila, is set apart wherever a sentence puts it: the
 * wizard's new supplier read its stop on the far side (run 1 of the manual runs, 15 November) in the sentences that
 * didn't set it apart themselves.
 */
const stopBeforeArabicMark = /(?<![\u2068A-Za-z0-9&'’.()\-])([A-Za-z][A-Za-z0-9&'’.,()\- ]*[A-Za-z][.)])(?=\s?[\u060C\u061B\u061F·])/g;
export const isolateNames = (s: string) => {
  if (!s) return rtlBeforeNumbers(s);
  const named = latinNames ? s.replace(latinNames, (m) => `\u2068${m}\u2069`) : s;
  return rtlBeforeNumbers(named.replace(stopBeforeArabicMark, "\u2068$1\u2069"));
};
/**
 * A Latin name or a reference followed by " · " and a number in Arabic text ("Kirill Morozov · 15 نوفمبر 2026"): a
 * right-to-left mark before the separator, so the number reads with the Arabic after it. Left bare, the bidi algorithm
 * runs the number on with the Latin before it and the line reads "15 · Kirill Morozov نوفمبر 2026" (audit 15
 * November, N10).
 */
export const rtlBeforeNumbers = (s: string) => (s && /[\u0600-\u06FF]/.test(s) ? s.replace(/([A-Za-z0-9.)\u2069])( · )(?=\d)/g, "$1\u200F$2") : s);
/**
 * One side of a change in Arabic, "from ← to", set apart as one right-to-left unit (Unicode's right-to-left isolate):
 * two Latin values joined by the arrow ("CIF Saint Petersburg ← CFR Saint Petersburg") are otherwise laid out left to right,
 * the arrow then pointing from the new value to the old; and a value that opens in Latin keeps its order inside ("CIF
 * ميناء الشويخ", which a first-strong isolate would lay out as "ميناء الشويخ CIF").
 */
export const side = (x: string) => `\u2067${x}\u2069`;
/** Text as it is copied out of Sila (into the customs system, say): without the marks that only set its direction on screen. */
export const plainText = (s: string) => s.replace(/[\u200E\u200F\u2066-\u2069]/g, "");
/** A name's initials for its avatar: the first letters of its first two words, without the marks that set a Latin name
 * apart on an Arabic screen ("\u2068Ningbo Everbright…" is "NE", never "E"; manual run 1, round 2: R1-F4); with
 * `article`, a leading "Al-" or "ال" left out. Every avatar takes its letters here. */
export const initialsOf = (name: string, article = false) =>
  plainText(name).split(/\s+/).map((w) => (article ? w.replace(/^(Al-|ال)/, "") : w)).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
/** A sentence that ends on a name ending in a full stop ("Pvt. Ltd.", "Co., Ltd.") keeps one full stop, not two. */
// (in Arabic the preposition لـ before the article joins it: "لـالأفق" is written "للأفق")
// (a stop after an amount whose currency ends in its own, "1 250 руб.", with a direction mark between them, is one stop too)
export const tidy = (s: string) => s.replace(/(?<!\.)\.([\u200e\u200f\u2066-\u2069]*)\.(?!\.)(?=[\s"'”)]|$)/g, ".$1").replace(/([.!?؟])(["'”»])\./g, "$1$2").replace(/لـال/g, "لل").replace(/لـ(?=[\u0621-\u064a])/g, "ل");
