import { countOf, msg, renderBi, fragment, edged } from "./msg";
import { type Bi, owns, listIn, ruOf } from "../i18n";
import { fmtDate } from "../format";
import { regimeOf } from "./agency";
import { POSTS } from "./catalog";
import { PARTY, roleOf } from "./parties";
import type { Me } from "./types";
import { CONTACT } from "./home";

// What registering, joining and running a team say (register, accept, join, join-link, team, close-account,
// finish-registering, admin/organisations, customs/officers): invitations, links, people and their access, as functions
// of who reads them (the owner, 5 November: every sentence a screen shows from data is a function in the core, the
// screens lay it out). Names come in as the reader's language shows them.

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });
const day = (iso: string) => b(fmtDate(iso, "en"), fmtDate(iso, "ar"), fmtDate(iso, "ru"));
const list = (xs: string[]) => b(listIn(xs, "en", { and: false }), listIn(xs, "ar", { and: false }), listIn(xs, "ru", { and: false }));

// registering
/** The password still too short, as typed. */
export const passwordShortWords = (n: number): Bi => fragment(msg("orgWords.top.1", { n: { code: `${n}` } }));
/** A broker invited an importer, to be appointed by it. */
export const invitedToAppointWords = (broker: string): Bi => fragment(msg("orgWords.top.2", { broker: { code: `${broker}` } }));
/** An importer invited a brokerage it names (the demo's invitation). */
export const invitedBrokerageWords = (importer: string, brokerage: string, importerShort: string): Bi => b(`${importer} invited ${brokerage} to Sila as its customs broker. Register your brokerage. ${importerShort} then signs your appointment.`, `دعا المستورد ${importer} ${brokerage} إلى صلة مخلّصاً جمركياً له. سجّلوا مكتبكم، ثم يوقّع المستورد تفويضكم.`, `${importer} пригласила ${brokerage} в Sila как своего таможенного представителя. Зарегистрируйте свою организацию. Затем ${importerShort} подпишет ваше назначение.`);
/** An importer appointed a brokerage already: the appointment waits for its answer. */
export const appointedYouWords = (importer: string): Bi => fragment(msg("orgWords.top.3", { importer: { code: `${importer}` } }));
/** An importer invited a brokerage: it signs the appointment once the brokerage registers. */
export const invitedYouAsBrokerWords = (importer: string): Bi => fragment(msg("orgWords.top.4", { importer: { code: `${importer}` } }));
/** The confirmation link sent on registering, and the papers that follow it. */
export const confirmLinkSentWords = (email: string): Bi => renderBi(msg("orgWords.top.5", { email: { code: `${email}` } }));
export const passwordForWords = (email?: string): Bi => b(`For signing in as ${email || "the person above"}. At least 12 characters.`, `للدخول باسم ${email || "الشخص أعلاه"}. 12 حرفاً على الأقل.`, `Для входа как ${email || "указанное выше лицо"}. Не менее 12 символов.`);
export const stillNeededWords = (items: string[]): Bi => renderBi(msg("orgWords.top.6", { items: { text: list(items) } }));
/** The company's papers, given once, and what they open: verification for an eBL, the clients' files, every shipment. */
export const papersOnceWords = (kind: string, org: string): Bi => kind === "bank" || kind === "carrier"
  ? b(`${owns(org)} papers, given once. Sila verifies your company from them: an eBL passes only between verified companies.`, `أوراق ${org}، تُقدَّم مرة واحدة. توثّق صلة شركتكم منها: لا ينتقل سند الشحن الإلكتروني إلا بين شركات موثّقة.`, `Документы компании ${org}, представляемые один раз. По ним Sila проверяет вашу компанию: электронный коносамент передается только между проверенными компаниями.`)
  : kind === "broker" ? b(`${owns(org)} papers, given once. Your clients' appointments and files reach you once they are in.`, `أوراق ${org}، تُقدَّم مرة واحدة. تصلكم تفويضات عملائكم وملفاتهم بعد إضافتها.`, `Документы компании ${org}, представляемые один раз. Назначения и досье ваших клиентов поступают к вам после их представления.`)
  : b(`${owns(org)} papers, given once. Every shipment, your broker and customs use them from your account.`, `أوراق ${org}، تُقدَّم مرة واحدة. تستخدمها كل شحنة ومخلّصكم والجمارك من حسابكم.`, `Документы компании ${org}, представляемые один раз. Их используют из вашей учетной записи каждая поставка, ваш таможенный представитель и таможня.`);

// invitations and links to join
/** An invitation to a company: join it, add it to an existing account, or set a password. */
export const joinOrgWords = (org: string): Bi => renderBi(msg("orgWords.top.7", { same: { code: `${org}` } }));
export const existingAccountWords = (email: string): Bi => fragment(msg("orgWords.top.8", { email: { code: `${email}` } }));
export const setPasswordForWords = (email: string): Bi => renderBi(msg("orgWords.top.9", { email: { code: `${email}` } }));
/** Asking to join from a colleague's link: the link sent to confirm, the addresses it takes, until when it works. */
export const askToJoinWords = (org: string): Bi => renderBi(msg("orgWords.top.10", { same: { code: `${org}` } }));
export const openWithinWords = (email: string): Bi => renderBi(msg("orgWords.top.11", { email: { code: `${email}` } }));
export const addressesAtWords = (domain: string): Bi => renderBi(msg("orgWords.top.12", { domain: { code: `${domain}` } }));
export const linkWorksUntilWords = (until: string): Bi => renderBi(msg("orgWords.top.13", { until: { text: day(until) } }));
/** A link to join, as its makers see it: open until a day (for one domain), or none yet. */
export const joinLinkWords = (where: string, link?: { until: string; domain?: string }): Bi => link
  ? renderBi(msg("orgWords.joinLinkWords.1", { where: { code: `${where}` }, until: { text: day(link.until) }, domain: { code: link.domain ? `${link.domain}` : "" } }))
  : renderBi(msg("orgWords.top.14", { where: { code: `${where}` } }));
export const joinShareWords = (where: string, url: string) => ({ title: renderBi(msg("orgWords.top.7", { same: { code: `${where}` } })), chat: renderBi(msg("orgWords.top.16", { where: { code: `${where}` }, url: { code: `${url}` } })) });
/** Someone who asked to join: when, and from whose link. */
export const askedJoinWords = (at: string, from?: "you" | string): Bi => {
  const by = from === "you" ? b(" · from your link", " · من رابطكم", " · по вашей ссылке") : from ? edged(fragment(msg("orgWords.askedJoinWords.1", { from: { code: `${from}` } })), " ", "") : b("", "");
  return fragment(msg("orgWords.top.18", { at: { text: day(at) }, by: { text: by } }));
};
export const sentToWords = (to: string[]): Bi => renderBi(msg("orgWords.top.19", { to: { text: list(to) } }));
export const invitationSentWords = (to: string): Bi => renderBi(msg("orgWords.top.20", { to: { code: `${to}` } }));

// people and access
/** A post's officers, as its head sees them; heads are the customs administration's to appoint. */
export const officersAtWords = (post?: string, unplaced = false): Bi => b(`The officers at ${post ?? "your post"}${unplaced ? ", and those at no post" : ""}. Give or remove their access. Heads of post are appointed by the customs administration.`,
  `موظفو ${post ?? "مركزكم"}${unplaced ? "، ومن ليسوا في مركز" : ""}. امنحوا صلاحياتهم أو ألغوها، وتعيّن إدارة الجمارك رؤساء المراكز.`, `Должностные лица: ${post ?? "ваш пост"}${unplaced ? ", а также не закрепленные за постом" : ""}. Предоставляйте или отзывайте их доступ. Начальников постов назначает таможенная администрация.`);
export const isAdminWords = (person: string): Bi => fragment(msg("orgWords.top.21", { person: { code: `${person}` } }));
export const isLicensedWords = (person: string): Bi => fragment(msg("orgWords.top.22", { person: { code: `${person}` } }));
/** Questions before acting on someone or a company. */
export const removeWho = (who: string): Bi => renderBi(msg("orgWords.top.23", { who: { code: `${who}` } }));
export const refuseWho = (who: string): Bi => renderBi(msg("orgWords.top.24", { who: { code: `${who}` } }));
export const editWho = (who: string): Bi => renderBi(msg("orgWords.top.25", { who: { code: `${who}` } }));
export const suspendWho = (who: string): Bi => renderBi(msg("orgWords.top.26", { who: { code: `${who}` } }));
export const addPersonAtWords = (org: string): Bi => renderBi(msg("orgWords.top.27", { same: { code: `${org}` } }));
export const removeFromSilaWords = (org: string): Bi => renderBi(msg("orgWords.top.28", { same: { code: `${org}` } }));
export const whyDeletedWords = (person: string): Bi => renderBi(msg("orgWords.top.29", { person: { code: `${person}` } }));
/** A company in the admin's list: the files it is on and its people. */
export const orgCountsWords = (files?: number, people?: number): Bi => b(`${files !== undefined ? ` · ${countOf("file", files).en}` : ""}${people !== undefined ? ` · ${countOf("person", people).en}` : ""}`,
  `${files !== undefined ? ` · ${countOf("file", files).ar}` : ""}${people !== undefined ? ` · ${countOf("person", people).ar}` : ""}`, `${files !== undefined ? ` · ${ruOf(countOf("file", files))}` : ""}${people !== undefined ? ` · ${ruOf(countOf("person", people))}` : ""}`);
/** Closing a company's account: everyone loses access; its declared and cancelled files stay. */
export const closeAccountWords = (org: string): Bi => renderBi(msg("orgWords.top.30", { same: { code: `${org}` } }));
export const closeTitleWords = (org: string): Bi => renderBi(msg("orgWords.top.31", { same: { code: `${org}` } }));
/** A post's log of every file sent and view; an officer's counts. */
export const postLogWords = (post: string): Bi => fragment(msg("orgWords.top.32", { post: { code: `${post}` } }));
export const officerCountsWords = (views: number, reviews: number, questions: number): Bi[] => [
  countOf("view", views),
  countOf("review", reviews),
  countOf("question", questions),
];

/** Adding the first person at a company opens its account. */
export const opensAccountWords = (org: Bi): Bi => edged(fragment(msg("orgWords.opensAccountWords.1", { v: { text: org, owns: true } })), " ", "");
/** Signing a brokerage's appointment. */
export const signAppointmentWords = (broker: string): Bi => b(`Sign ${owns(broker)} appointment as your customs broker`, `وقّعوا تفويض ${broker} مخلّصاً جمركياً لكم`, `Подписать назначение компании ${broker} вашим таможенным представителем`);
/** A broker the importer invited or appointed, until it registers; then, on Sila, its appointment to sign. */
export const invitedOnWords = (at: string): Bi => renderBi(msg("orgWords.top.34", { at: { text: day(at) } }));
export const appointmentSignedOnWords = (at: string): Bi => renderBi(msg("orgWords.top.35", { at: { text: day(at) } }));
export const onSilaSignWords = (broker: string): Bi => fragment(msg("orgWords.top.36", { broker: { code: `${broker}` } }));
export const invitationEmailedWords = (broker: string): Bi => renderBi(msg("orgWords.top.37", { broker: { code: `${broker}` } }));
/** A brokerage's conversation with a client, each message tied to its file. */
export const conversationWithWords = (org: string): Bi => renderBi(msg("orgWords.top.38", { same: { code: `${org}` } }));
/** A company's e-mail, and a person's address moved or back. */
export const orgEmailWords = (org: string): Bi => b(`${owns(org)} e-mail`, `بريد ${org}`, `Адрес электронной почты компании ${org}`);
export const accountBackWords = (email: string): Bi => renderBi(msg("orgWords.top.39", { email: { code: `${email}` } }));
export const emailNowWords = (email: string): Bi => renderBi(msg("orgWords.top.40", { email: { code: `${email}` } }));
/** A post's settings, and its morning e-mail. */
export const postSettingsWords = (post: string): Bi => fragment(msg("orgWords.top.41", { post: { code: `${post}` } }));
export const morningMailWords = (post: string): Bi => renderBi(msg("orgWords.top.42", { post: { code: `${post}` } }));
/** Papers turned down with a note: the note, then what to do. */
export const papersTurnedWords = (note?: string): Bi => {
  const n = note ? `${note.replace(/[.\s]+$/, "")}. ` : "";
  return fragment(msg("orgWords.top.43", { n: { code: `${n}` }, cONTACT: { code: `${CONTACT}` } }));
};
/** Errors the server explains in its own words. */
export const weakPasswordWords = (detail: string, ar?: string): Bi => b(`Choose a stronger password: ${detail}.`, `اختاروا كلمة مرور أقوى: ${ar ?? "لا تقبلها قواعد كلمات المرور"}.`, `Выберите более надежный пароль: ${detail}.`);
export const domainOnlyWords = (detail: string): Bi => b(`${detail}.`, "لا يقبل هذا الرابط إلا عناوين نطاق الجهة.", "Эта ссылка принимает только адреса домена организации.");
/** Naming the broker for a shipment: one appointed already takes it on accepting; one new is appointed first. */
/** A brokerage in the supplier's list that the importer appointed already (name-broker.tsx). */
export const appointedByWords = (importer: string): Bi => fragment(msg("orgWords.top.44", { importer: { code: `${importer}` } }));
export const nameBrokerForWords = (id: string): Bi => renderBi(msg("lead.planOf.71", { file: { code: `${id}` } }));
export const brokerageTakesWords = (importer: string): Bi => renderBi(msg("orgWords.top.46", { importer: { code: `${importer}` } }));

/** What a seat is, under its company's name in the workspace's header (components/shell.tsx): an importer and whether
 * it is verified, a brokerage by its licence, a customs officer by their post, an agency by its desk, any other trade
 * company by its role. */
export function seatWords(me: Pick<Me, "ws" | "org" | "person">): Bi {
  return me.ws === "trade" && me.org.profile === "importer" ? (me.org.verified === "verified" ? b("Importer · verified", "مستورد · موثّق", "Импортер · проверен") : PARTY.importer.name)
    : me.ws === "broker" ? b(me.org.ids.brokerLicence ? `Broker licence ${me.org.ids.brokerLicence}` : "Licensed brokerage", me.org.ids.brokerLicence ? `رخصة تخليص ${me.org.ids.brokerLicence}` : "مكتب تخليص مرخّص",
      me.org.ids.brokerLicence ? `Реестр таможенных представителей · ${me.org.ids.brokerLicence}` : "Таможенный представитель")
    : me.ws === "customs" ? (me.person.post ? b(`${POSTS[me.person.post].name.en} customs`, `جمارك ${POSTS[me.person.post].name.ar}`, `${ruOf(POSTS[me.person.post].customs)}`) : b("Pre-arrival desk · all posts", "مكتب ما قبل الوصول · كل المراكز", "Проверка до прибытия · все посты"))
    : me.ws === "agency" ? (regimeOf(me.org)?.desk ?? me.org.short)
    // a supplier, a forwarder, a bank, a shipping line or a ship agent in the trade workspace: what it is, named as on its seat
    : me.ws === "trade" ? (() => { const r = roleOf(me.org); return r ? PARTY[r].name : b("", ""); })()
    : b("Platform operator", "مشغّل المنصة", "Оператор платформы");
}
