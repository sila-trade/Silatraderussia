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
 * The public site's menus, as the business plan tells it: what Sila gives the state, what it gives business (one page per
 * kind of user), how the platform works, and the company (the owner, 17 December).
 */
export const SITE_NAV: NavMenu[] = [
  {
    key: "state", title: b("For the state", "Для государства"), items: [
      { href: "/solutions/government/", icon: Landmark, title: b("Customs", "Таможня"), desc: b("Consignments and risks before the goods arrive", "Партии и риски до прибытия товаров") },
      { href: "/solutions/agencies/", icon: ClipboardCheck, title: b("Controlling bodies", "Контролирующие органы"), desc: b("Control planned while the goods are on the way", "Контроль планируется, пока товар в пути") },
      { href: "/analytics/", icon: BarChart3, title: b("Analytics", "Аналитика"), desc: b("Data on all imports, for decisions", "Данные по всему импорту для решений") },
    ],
  },
  {
    key: "business", title: b("For business", "Для бизнеса"), items: [
      { href: "/solutions/importers/", icon: Building2, title: b("Importers", "Импортеры"), desc: b("Documents checked before the goods arrive", "Документы проверены до прибытия товаров") },
      { href: "/solutions/brokers/", icon: BriefcaseBusiness, title: b("Customs brokers", "Таможенные представители"), desc: b("Declarations from verified data", "Декларация по проверенным данным") },
      { href: "/solutions/suppliers/", icon: Truck, title: b("Suppliers and carriers", "Поставщики и перевозчики"), desc: b("Each document sent once", "Каждый документ отправляется один раз") },
      { href: "/solutions/banks/", icon: Banknote, title: b("Banks", "Банки"), desc: b("Credits and collections on one verified set", "Аккредитивы и инкассо по одному комплекту") },
    ],
  },
  {
    key: "platform", title: b("Platform", "Платформа"), items: [
      { href: "/platform/how-it-works/", icon: Route, title: b("How Sila works", "Как работает Sila"), desc: b("From the order to release", "От заказа до выпуска товаров") },
      { href: "/platform/security/", icon: ShieldCheck, title: b("Records you can rely on", "Записи, которым можно доверять"), desc: b("Signed, kept and unchangeable", "Подписаны, сохранены и не изменяются") },
    ],
  },
  {
    key: "company", title: b("Company", "Компания"), items: [
      { href: "/about/", icon: Info, title: b("About Sila", "О Sila"), desc: b("Who we are and how we work", "Кто мы и как работаем") },
      { href: "/faq/", icon: CircleHelp, title: b("Questions and answers", "Вопросы и ответы"), desc: b("Answers for every party to a deal", "Ответы для каждого участника сделки") },
      { href: "/contact/", icon: Mail, title: b("Contact", "Контакты"), desc: b("Talk to the Sila team", "Свяжитесь с командой Sila") },
    ],
  },
];

/**
 * Where Sila keeps data, one text for the FAQ, the security page and the privacy policy (audit 14.12, PS-06): the personal
 * data of participants in Russia on servers in Russia (152-ФЗ, ст. 18 ч. 5); the test sandbox, which takes test
 * addresses only and holds no real company's data, on audited hosting abroad (SR-01).
 */
export const HOSTING = b(
  "Sila keeps the personal data of participants in Russia on servers in Russia, as Federal Law No. 152-FZ requires, and does not pass it to services abroad. The test sandbox takes test addresses only, holds no real company's data and runs on separate, independently audited hosting.",
  "Sila хранит персональные данные участников в России на серверах в России, как требует Федеральный закон № 152-ФЗ, и не передает их сервисам за рубежом. Тестовая песочница принимает только тестовые адреса, не содержит данных реальных компаний и работает на отдельном хостинге, прошедшем независимый аудит.",
);

/** What the site says about price: nothing is promised; terms are agreed with each business. */
export const PRICING = b(
  "Pricing depends on your role and the shipments you handle. Talk to us and we'll set out the terms for your business.", "Стоимость зависит от вашей роли и объема поставок. Свяжитесь с нами, и мы предложим условия для вашей компании.",
);

export const CONTACT_EMAIL = CONTACT;
