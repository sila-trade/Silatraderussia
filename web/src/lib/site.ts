import {
  Anchor, Banknote, BarChart3, BriefcaseBusiness, Building2, CircleHelp, ClipboardCheck, Info, Landmark, type LucideIcon, Mail, Route, ShieldCheck, Ship, Truck,
} from "lucide-react";
import type { Tri } from "./i18n";
import { CONTACT } from "./sila/home";

// (the public site's own copy carries Russian too: it shows on the site's pages, never on the platform's)
const b = (en: string, ru?: string): Tri => ({ en, ...(ru ? { ru } : {}) });

export type NavItem = { href: string; icon: LucideIcon; title: Tri; desc: Tri };
export type NavMenu = { key: string; title: Tri; items: NavItem[] };

/** The public site's menus: what the platform does, who it is for (one page per kind of user), and the company. */
export const SITE_NAV: NavMenu[] = [
  {
    key: "platform", title: b("Platform", "Платформа"), items: [
      { href: "/platform/how-it-works/", icon: Route, title: b("How Sila works", "Как работает Sila"), desc: b("From the order to release", "От заказа до выпуска товаров") },
      { href: "/analytics/", icon: BarChart3, title: b("Analytics", "Аналитика"), desc: b("Foreign trade policy on evidence", "Внешнеторговая политика на основе данных") },
      { href: "/platform/ebl/", icon: Anchor, title: b("Electronic bills of lading", "Электронные коносаменты"), desc: b("Title that moves in the shipment file", "Право на груз переходит в досье поставки") },
      { href: "/platform/security/", icon: ShieldCheck, title: b("Records you can rely on", "Записи, которым можно доверять"), desc: b("Evidence no one can rewrite", "Записи, которые никто не может переписать") },
    ],
  },
  {
    key: "solutions", title: b("Who it's for", "Для кого"), items: [
      { href: "/solutions/importers/", icon: Building2, title: b("Importers", "Импортёры"), desc: b("Release without delays or storage charges", "Выпуск без простоев и платы за хранение") },
      { href: "/solutions/brokers/", icon: BriefcaseBusiness, title: b("Customs brokers", "Таможенные представители"), desc: b("Documents checked, declarations prepared", "Документы проверены, декларации подготовлены") },
      { href: "/solutions/government/", icon: Landmark, title: b("Customs", "Таможня"), desc: b("Risk and duty before arrival", "Риски и пошлины до прибытия") },
      { href: "/solutions/agencies/", icon: ClipboardCheck, title: b("Controlling bodies", "Контролирующие органы"), desc: b("Inspections planned before arrival", "Досмотр спланирован до прибытия") },
      { href: "/solutions/exporters/", icon: Ship, title: b("Exporters and suppliers", "Экспортёры и поставщики"), desc: b("Paid on time, no rejected documents", "Оплата вовремя, без отклонённых документов") },
      { href: "/solutions/logistics/", icon: Truck, title: b("Forwarders and shipping agents", "Экспедиторы и морские агенты"), desc: b("Clients' shipments on one screen", "Поставки клиентов на одном экране") },
      { href: "/solutions/banks/", icon: Banknote, title: b("Banks", "Банки"), desc: b("More trade financed, with less risk", "Больше финансирования при меньшем риске") },
    ],
  },
  {
    key: "company", title: b("Company", "Компания"), items: [
      { href: "/about/", icon: Info, title: b("About Sila", "О Sila"), desc: b("What we build, and the principles behind it", "Что мы создаём и на каких принципах") },
      { href: "/faq/", icon: CircleHelp, title: b("Questions and answers", "Вопросы и ответы"), desc: b("Answers for every party on a shipment", "Ответы для каждого участника поставки") },
      { href: "/contact/", icon: Mail, title: b("Contact", "Контакты"), desc: b("Talk to the Sila team", "Свяжитесь с командой Sila") },
    ],
  },
];

/**
 * What the site says about where Sila runs: only what holds today, the hosting's independent audits (the site's text
 * audit of 21 December: no data residency claimed while the platform runs abroad); no provider named and no certificate
 * Sila doesn't hold (the owner, 15 and 17 December).
 */
export const HOSTING = b(
  "Sila runs on hosting independently audited to SOC 2 Type II and ISO/IEC 27001.",
  "Sila работает на хостинге, прошедшем независимый аудит по SOC 2 Type II и ISO/IEC 27001.",
);

/** What the site says about price: nothing is promised; terms are agreed with each business. */
export const PRICING = b(
  "Pricing depends on your role and the shipments you handle. Talk to us and we'll set out the terms for your business.", "Стоимость зависит от вашей роли и объема поставок. Свяжитесь с нами, и мы предложим условия для вашей компании.",
);

export const CONTACT_EMAIL = CONTACT;
