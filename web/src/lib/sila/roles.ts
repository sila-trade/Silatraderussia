import { ruOf } from "../i18n";
import type { Bi } from "../i18n";
import type { Me, Person, State, Ws } from "./types";

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/**
 * What people can do. Sila is business to business: every account belongs to a registered company (or, for
 * customs, to a post), and everyone in it works all of its files. Two switches add to that: an admin adds and removes
 * people (at customs, the head of the post), and at a brokerage a licensed broker approves declarations.
 */
export type Access = { member: { name: Bi; can: Bi }; admin: { name: Bi; can: Bi }; licensed?: { name: Bi; can: Bi } };

export const ACCESS: Record<Ws, Access> = {
  trade: {
    member: { name: b("Everyone", "الجميع", "Все"), can: b("Opens shipment files, requests and checks documents, and messages the parties.", "يفتح ملفات الشحن ويطلب المستندات ويراجعها ويراسل الأطراف.", "Открывает досье поставок, запрашивает и проверяет документы, переписывается со сторонами.") },
    admin: { name: b("Admin", "مسؤول", "Администратор"), can: b("Also adds and removes people.", "ويضيف الأشخاص ويزيلهم أيضاً.", "Также добавляет и удаляет сотрудников.") },
  },
  broker: {
    member: { name: b("Everyone", "الجميع", "Все"), can: b("Works every client file: checks documents, prepares declaration sheets and records the customs system's number.", "يعمل على كل ملفات العملاء: يراجع المستندات ويعدّ أوراق البيان ويسجّل رقم النظام الجمركي.", "Ведет все досье клиентов: проверяет документы, готовит листы деклараций и записывает номер из таможенной системы.") },
    admin: { name: b("Admin", "مسؤول", "Администратор"), can: b("Also adds and removes people.", "ويضيف الأشخاص ويزيلهم أيضاً.", "Также добавляет и удаляет сотрудников.") },
    licensed: { name: b("Licensed broker", "مخلّص مرخّص", "Уполномоченный сотрудник"), can: b("Also approves declarations. Needs their own customs broker licence, which Sila checks.", "ويعتمد البيانات أيضاً، ويلزمه رخصة تخليص جمركي باسمه تتحقق منها صلة.", "Также утверждает декларации. Нужны собственные полномочия, которые проверяет Sila.") },
  },
  customs: {
    member: { name: b("Officer", "موظف جمركي", "Должностное лицо"), can: b("Looks up and verifies, reviews the files shared for the post, asks brokers.", "يبحث ويتحقق ويراجع الملفات المرسلة إلى المركز ويسأل المخلّصين.", "Проверяет и сверяет, рассматривает досье, направленные на пост, задает вопросы таможенным представителям.") },
    admin: { name: b("Head of post", "رئيس المركز", "Начальник поста"), can: b("Also signs the post's document rules and notice, assigns files to officers, sees the post's numbers and brief, and gives and removes officers' access. Appointed by the customs administration.", "ويوقّع قواعد المستندات والإشعار المسبق للمركز، ويُسند الملفات إلى الموظفين، ويطّلع على أرقام المركز وتقريره، ويمنح صلاحيات الموظفين ويلغيها. وتعيّنه إدارة الجمارك.", "Также подписывает правила поста для документов и срок уведомления, распределяет досье между должностными лицами, видит показатели и сводку поста, предоставляет и отзывает доступ должностных лиц. Назначается таможенной администрацией.") },
  },
  agency: {
    member: { name: b("Inspector", "مفتش", "Инспектор"), can: b("Sees the shared files whose goods the agency approves, checks their certificates, plans sampling or inspection, records the agency's decisions and asks the broker.", "يطّلع على الملفات المرسلة التي تعتمد الجهة بضائعها، ويراجع شهاداتها، ويخطط للعينات أو المعاينة، ويسجّل قرارات الجهة، ويسأل المخلّص.", "Видит направленные досье на товары, которые разрешает орган, проверяет их сертификаты, планирует отбор проб или досмотр, записывает решения органа и задает вопросы таможенному представителю.") },
    admin: { name: b("Head", "رئيس", "Руководитель"), can: b("Also adds and removes people.", "ويضيف الأشخاص ويزيلهم أيضاً.", "Также добавляет и удаляет сотрудников.") },
  },
  admin: {
    member: { name: b("Everyone", "الجميع", "Все"), can: b("Reviews verifications and readings, and turns document rules on and off.", "يراجع التوثيقات والقراءات ويفعّل قواعد المستندات ويوقفها.", "Рассматривает проверки и прочтения, включает и выключает правила для документов.") },
    admin: { name: b("Admin", "مسؤول", "Администратор"), can: b("Also adds and removes people.", "ويضيف الأشخاص ويزيلهم أيضاً.", "Также добавляет и удаляет сотрудников.") },
  },
};

export const isAdmin = (p?: Person) => !!p && !!p.admin && !p.left;
/** Approves declarations: holds a licence Sila has checked. */
export const isLicensed = (p?: Person) => !!p && !!p.licence && !p.checking && !p.left;

/** Who works together: the company's people, or for customs the post's people (the pre-arrival desk has no post). */
export function teamOf(st: State, p: Pick<Person, "org" | "post">): Person[] {
  return Object.values(st.people).filter((x) => x.org === p.org && !x.left && x.post === p.post);
}

/** A person's access in words: "Admin · Licensed broker", or the plain member name. */
export function accessOf(ws: Ws, p: Person): Bi {
  const a = ACCESS[ws];
  const parts = [p.admin ? a.admin.name : undefined, ws === "broker" && p.licence ? a.licensed?.name : undefined].filter(Boolean) as Bi[];
  if (!parts.length) return ws === "customs" ? a.member.name : b("Member", "عضو", "Сотрудник");
  return { en: parts.map((x) => x.en).join(" · "), ar: parts.map((x) => x.ar).join(" · "), ru: parts.map((x) => ruOf(x)).join(" · ") };
}

/** Job title and access in one line, each word once: "Declarations · Admin", "Licensed broker · Admin", "Member". */
export function titleOf(ws: Ws, p: Person): Bi {
  // customs titles already say it all ("Head · the Big Port of Saint Petersburg customs")
  if (ws === "customs" && p.role.en) return p.role;
  const parts = (lang: "en" | "ar") => [...p.role[lang].split(" · "), ...accessOf(ws, p)[lang].split(" · ")].map((x) => x.trim()).filter(Boolean);
  const en = parts("en"), ar = parts("ar");
  // a part said twice goes, by its English: the Arabic may differ in gender ("رئيسة" and "رئيس" are one "Head"); so
  // does a part an earlier one already says in more words ("Licensed customs broker · Licensed broker", "Head of
  // post · Head")
  const words = (x: string) => x.toLowerCase().split(/\s+/).filter(Boolean);
  const keep = en.map((x, i) => !en.slice(0, i).some((y) => words(x).every((w) => words(y).includes(w))));
  // "Member" only when there's nothing else to say
  const kept = keep.filter(Boolean).length;
  const pick = (xs: string[], lang: "en" | "ar") => xs.filter((x, i) => (xs.length === en.length ? keep[i] : true) && !(kept > 1 && x === (lang === "en" ? "Member" : "عضو")));
  // (the Russian by the English's parts where they match one for one)
  const ru = [...(p.role.ru ?? p.role.en).split(" · "), ...ruOf(accessOf(ws, p)).split(" · ")].map((x) => x.trim()).filter(Boolean);
  const ruKept = ru.length === en.length ? ru.filter((_, i) => keep[i] && !(kept > 1 && en[i] === "Member")) : ru;
  return { en: pick(en, "en").join(" · "), ar: pick(ar, "ar").join(" · "), ru: ruKept.join(" · ") };
}

/**
 * The page of the companies a trading company works with (/trade/partners), as its menu and its heading name it: an
 * importer's partners and its broker; a supplier's buyers; a line's, an agent's or a forwarder's customers (a shipping
 * line read "Buyers and partners" in its menu and "Partners and broker" on the page, 7 November).
 */
export function partnersName(org: { kind: string; profile?: string }): Bi {
  if (org.profile === "importer") return b("Partners and broker", "الشركاء والمخلّص", "Партнеры и таможенный представитель");
  if (org.kind === "carrier" || org.profile === "forwarder") return b("Customers and partners", "العملاء والشركاء", "Клиенты и партнеры");
  return b("Buyers and partners", "المشترون والشركاء", "Покупатели и партнеры");
}

/**
 * The people a team card lists: the person's team, and for a head at a customs post also the officers at no post (those
 * who joined from a colleague's link, who may work at headquarters; Sila doesn't place them).
 */
export function teamShown(me: Pick<Me, "ws" | "admin" | "person" | "st" | "org">) {
  const unplaced = me.ws === "customs" && me.admin && me.person.post ? Object.values(me.st.people).filter((x) => x.org === me.org.id && !x.left && !x.post && !isAdmin(x)) : [];
  return [...teamOf(me.st, me.person), ...unplaced];
}
