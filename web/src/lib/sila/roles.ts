import { ruOf } from "../i18n";
import type { Bi } from "../i18n";
import type { Me, Person, State, Ws } from "./types";

const b = (en: string, ru?: string): Bi => ({ en, ru });

/** A customs officer's position, chosen from the Service's own positions rather than typed (the owner, c42). */
export const CUSTOMS_POSITIONS: Record<string, Bi> = {
  head: b("Head of the customs post", "Начальник таможенного поста"),
  deputy: b("Deputy head of the customs post", "Заместитель начальника таможенного поста"),
  chief: b("Chief state customs inspector", "Главный государственный таможенный инспектор"),
  senior: b("Senior state customs inspector", "Старший государственный таможенный инспектор"),
  inspector: b("State customs inspector", "Государственный таможенный инспектор"),
};
/** The role a person is given: a customs position from its list, or the title as typed. */
export const roleOfTitle = (title: string, customs: boolean): Bi => (customs && CUSTOMS_POSITIONS[title]) || { en: title };

/**
 * What people can do. Sila is business to business: every account belongs to a registered company (or, for
 * customs, to a post), and everyone in it works all of its files. Two switches add to that: an admin adds and removes
 * people (at customs, the head of the post), and at a brokerage an authorised signatory approves declarations.
 */
export type Access = { member: { name: Bi; can: Bi }; admin: { name: Bi; can: Bi }; licensed?: { name: Bi; can: Bi };
  /** who signs for the company, where no switch in Sila says it (the owner, 21 December 2026) */
  signs?: { name: Bi; can: Bi };
  /** what can be done in Sila, as the team screen lists it, one line each (the owner, c31) */
  does?: Bi[] };

export const ACCESS: Record<Ws, Access> = {
  trade: {
    member: { name: b("Everyone", "Каждый сотрудник"), can: b("Opens shipment files, requests and checks documents, and messages the parties.", "Открывает досье поставок, запрашивает и проверяет документы, переписывается со сторонами.") },
    admin: { name: b("Admin", "Администратор"), can: b("Also adds and removes people.", "Также добавляет и удаляет сотрудников.") },
    signs: { name: b("Signature", "Подпись"), can: b("A person the company authorises signs.", "Подписывает уполномоченное лицо компании.") },
    does: [
      b("Open shipment files and invite the parties", "Открывать досье поставок и приглашать стороны"),
      b("Request, upload and check documents", "Запрашивать, загружать и проверять документы"),
      b("Sign documents: the person the company authorises", "Подписывать документы: уполномоченное лицо компании"),
      b("Message the parties", "Переписываться со сторонами"),
      b("Add and remove people: the admin only", "Добавлять и удалять сотрудников: только администратор"),
    ],
  },
  broker: {
    member: { name: b("Everyone", "Каждый сотрудник"), can: b("Works every client file: checks documents, prepares declaration sheets and records the customs system's number.", "Ведет все досье клиентов: проверяет документы, готовит проекты деклараций и записывает номер из таможенной системы.") },
    admin: { name: b("Admin", "Администратор"), can: b("Also adds and removes people.", "Также добавляет и удаляет сотрудников.") },
    licensed: { name: b("Authorised signatory", "Уполномоченный сотрудник"), can: b("Also approves declarations, under a power of attorney from the company that Sila checks.", "Также утверждает декларации по доверенности компании, проверенной Sila.") },
    does: [
      b("Open files for clients and invite the parties", "Открывать досье клиентов и приглашать стороны"),
      b("Upload and check documents", "Загружать и проверять документы"),
      b("Prepare the draft declaration", "Готовить проект ДТ"),
      b("Sign declarations: the authorised signatory only", "Подписывать ДТ: только уполномоченный сотрудник"),
      b("Answer customs' questions", "Отвечать на вопросы таможни"),
      b("Record the release", "Отмечать выпуск"),
      b("Add and remove people: the admin only", "Добавлять и удалять сотрудников: только администратор"),
    ],
  },
  customs: {
    member: { name: b("Officer", "Должностное лицо"), can: b("Reviews the files shared for the post and asks brokers.", "Рассматривает досье, направленные на пост, и задает вопросы таможенным представителям.") },
    admin: { name: b("Head of post", "Начальник поста"), can: b("Also assigns files to officers, sees the post's numbers and brief, and gives and removes officers' access. Appointed by the customs administration.", "Также распределяет досье между должностными лицами, видит показатели и сводку поста, предоставляет и отзывает доступ должностных лиц. Назначается таможенной администрацией.") },
  },
  agency: {
    member: { name: b("Inspector", "Инспектор"), can: b("Sees the shared files whose goods the agency approves, checks their certificates, plans sampling or inspection, records the agency's decisions and asks the broker.", "Видит досье, направленные органу, по товарам в его компетенции, проверяет их сертификаты, планирует отбор проб или досмотр, записывает решения органа и задает вопросы таможенному представителю.") },
    admin: { name: b("Head", "Руководитель"), can: b("Also adds and removes people.", "Также добавляет и удаляет сотрудников.") },
  },
  admin: {
    member: { name: b("Everyone", "Каждый сотрудник"), can: b("Reviews verifications and readings, and turns document rules on and off.", "Рассматривает проверки и прочтения, включает и выключает правила для документов.") },
    admin: { name: b("Admin", "Администратор"), can: b("Also adds and removes people.", "Также добавляет и удаляет сотрудников.") },
  },
};

/** Someone one can write to: in the company and signed in at least once, not only invited by a colleague, who has yet
 * to join (the owner, 21 December 2026, RA-166). */
export const hasJoined = (p?: Person) => !!p && !p.left && !p.invited;
export const isAdmin = (p?: Person) => !!p && !!p.admin && !p.left;
/** Approves declarations: holds a licence Sila has checked. */
export const isLicensed = (p?: Person) => !!p && !!p.licence && !p.checking && !p.left;
/** The number of a person's own power of attorney to sign declarations. The one who registered a brokerage signs as its
 * head, on the paper Sila checked with the company (its licence is the brokerage's register entry): none of their own. */
export const powerOfAttorney = (st: Pick<State, "orgs">, p: Person) => (p.licence && p.licence !== st.orgs[p.org]?.ids.brokerLicence ? p.licence : undefined);

/** Who works together: the company's people, or for customs the post's people (the pre-arrival desk has no post). */
export function teamOf(st: State, p: Pick<Person, "org" | "post">): Person[] {
  return Object.values(st.people).filter((x) => x.org === p.org && !x.left && x.post === p.post);
}

/** A person's access in words: "Admin · Authorised signatory", or the plain member name. */
export function accessOf(ws: Ws, p: Person): Bi {
  const a = ACCESS[ws];
  const parts = [p.admin ? a.admin.name : undefined, ws === "broker" && p.licence ? a.licensed?.name : undefined].filter(Boolean) as Bi[];
  if (!parts.length) return ws === "customs" ? a.member.name : b("Member", "Сотрудник");
  return { en: parts.map((x) => x.en).join(" · "), ru: parts.map((x) => ruOf(x)).join(" · ") };
}

/** Job title and access in one line, each word once: "Declarations · Admin", "Authorised signatory · Admin", "Member". */
export function titleOf(ws: Ws, p: Person): Bi {
  // customs titles already say it all ("Head · the Big Port of Saint Petersburg customs")
  if (ws === "customs" && p.role.en) return p.role;
  const parts = () => [...p.role.en.split(" · "), ...accessOf(ws, p).en.split(" · ")].map((x) => x.trim()).filter(Boolean);
  const en = parts();
  // a part said twice goes, by its English; so does a part an earlier one already says in more words ("Customs representative · Authorised signatory", "Head of
  // post · Head")
  const words = (x: string) => x.toLowerCase().split(/\s+/).filter(Boolean);
  const keep = en.map((x, i) => !en.slice(0, i).some((y) => words(x).every((w) => words(y).includes(w))));
  // "Member" only when there's nothing else to say
  const kept = keep.filter(Boolean).length;
  const pick = (xs: string[]) => xs.filter((x, i) => (xs.length === en.length ? keep[i] : true) && !(kept > 1 && x === "Member"));
  // (the Russian by the English's parts where they match one for one)
  const ru = [...(p.role.ru ?? p.role.en).split(" · "), ...ruOf(accessOf(ws, p)).split(" · ")].map((x) => x.trim()).filter(Boolean);
  const ruKept = ru.length === en.length ? ru.filter((_, i) => keep[i] && !(kept > 1 && en[i] === "Member")) : ru;
  return { en: pick(en).join(" · "), ru: ruKept.join(" · ") };
}

/**
 * The page of the companies a trading company works with (/trade/partners), as its menu and its heading name it: an
 * importer's partners and its broker; a supplier's buyers; a line's, an agent's or a forwarder's customers (a shipping
 * line read "Buyers and partners" in its menu and "Partners and broker" on the page, 7 November).
 */
export function partnersName(_org: { kind: string; profile?: string }): Bi {
  // (one name for every company, its broker and its customers among its partners: the owner, audit 3 US-13)
  return b("Partners", "Партнеры");
}

/**
 * The people a team card lists: the person's team, and for a head at a customs post also the officers at no post (those
 * who joined from a colleague's link, who may work at headquarters; Sila doesn't place them).
 */
export function teamShown(me: Pick<Me, "ws" | "admin" | "person" | "st" | "org">) {
  const unplaced = me.ws === "customs" && me.admin && me.person.post ? Object.values(me.st.people).filter((x) => x.org === me.org.id && !x.left && !x.post && !isAdmin(x)) : [];
  return [...teamOf(me.st, me.person), ...unplaced];
}
