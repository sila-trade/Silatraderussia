import {
  Banknote, BarChart3, BriefcaseBusiness, Building2, CircleHelp, ClipboardCheck, Info, Landmark, type LucideIcon, Mail, Route, ShieldCheck, Truck,
} from "lucide-react";
import type { Tri } from "./i18n";
import { CONTACT } from "./sila/home";

// (the public site's own copy carries Russian too: it shows on the site's pages, never on the platform's)
const b = (en: string, ru?: string): Tri => ({ en, ...(ru ? { ru } : {}) });

export type NavItem = { href: string; icon: LucideIcon; title: Tri; desc: Tri };
export type NavMenu = { key: string; title: Tri; items: NavItem[] };

/**
 * The public site's menus: the platform (how the ecosystem works, its analytics, its records), who it is for (one page per
 * kind of user), and the company.
 */
export const SITE_NAV: NavMenu[] = [
  {
    key: "platform", title: b("Platform", "Платформа"), items: [
      { href: "/platform/how-it-works/", icon: Route, title: b("How Sila works", "Как работает Sila"), desc: b("From the order to release", "От заказа до выпуска товаров") },
      { href: "/analytics/", icon: BarChart3, title: b("Analytics", "Аналитика"), desc: b("Foreign trade for the state and business", "Внешняя торговля для государства и бизнеса") },
      { href: "/platform/security/", icon: ShieldCheck, title: b("Records you can rely on", "Записи, которым можно доверять"), desc: b("Signature, log and blockchain", "Подпись, журнал и блокчейн") },
    ],
  },
  {
    key: "solutions", title: b("Applications", "Применения"), items: [
      { href: "/solutions/government/", icon: Landmark, title: b("Customs", "Таможня"), desc: b("Files and risks before arrival", "Досье и риски до прибытия") },
      { href: "/solutions/agencies/", icon: ClipboardCheck, title: b("Controlling bodies", "Контролирующие органы"), desc: b("The law's requirements before arrival", "Требования закона до прибытия") },
      { href: "/solutions/importers/", icon: Building2, title: b("Importers", "Импортеры"), desc: b("Requirements before buying, checks before arrival", "Требования до покупки, проверка до прибытия") },
      { href: "/solutions/brokers/", icon: BriefcaseBusiness, title: b("Customs brokers", "Таможенные представители"), desc: b("Declarations from verified data", "Декларация по проверенным данным") },
      { href: "/solutions/suppliers/", icon: Truck, title: b("Suppliers and carriers", "Поставщики и перевозчики"), desc: b("Documents straight into the buyer's file", "Документы прямо в досье покупателя") },
      { href: "/solutions/banks/", icon: Banknote, title: b("Banks", "Банки"), desc: b("Credits and collections on verified documents", "Аккредитивы и инкассо по проверенным документам") },
    ],
  },
  {
    key: "company", title: b("Company", "Компания"), items: [
      { href: "/about/", icon: Info, title: b("About Sila", "О Sila"), desc: b("Who we are and how we work", "Кто мы и как работаем") },
      { href: "/faq/", icon: CircleHelp, title: b("Questions and answers", "Вопросы и ответы"), desc: b("Short answers for every party", "Короткие ответы для всех участников") },
      { href: "/contact/", icon: Mail, title: b("Contact", "Контакты"), desc: b("Talk to the Sila team", "Свяжитесь с командой Sila") },
    ],
  },
];

/**
 * Where Sila keeps data, one text for the FAQ, the security page and the privacy policy (audit 14.12, PS-06): the personal
 * data of participants in Russia on servers in Russia (152-ФЗ, ст. 18 ч. 5). The public site names no test sandbox, no
 * provider and no certificate Sila doesn't hold (the owner, 15 and 17 December).
 */
export const HOSTING = b(
  "The personal data of participants in Russia is stored on servers in Russia, as Federal Law No. 152-FZ requires, and is not passed to services abroad.",
  "Персональные данные участников из России хранятся на серверах в России, как требует Федеральный закон № 152-ФЗ, и не передаются сервисам за рубежом.",
);

/** What the site says about price: nothing is promised; terms are agreed with each business. */
export const PRICING = b(
  "Pricing depends on your role and the shipments you handle. Talk to us and we'll set out the terms for your business.", "Стоимость зависит от вашей роли и объема поставок. Свяжитесь с нами, и мы предложим условия для вашей компании.",
);

export const CONTACT_EMAIL = CONTACT;
