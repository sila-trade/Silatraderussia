import {
  Anchor, Banknote, BriefcaseBusiness, Building2, CircleHelp, FileCheck2, FileStack, Info, Landmark, type LucideIcon, Mail, ShieldCheck, Ship, Truck,
} from "lucide-react";
import type { Tri } from "./i18n";
import { SANDBOX_BUILD } from "./mode";
import { CONTACT } from "./sila/home";

// (the public site's own copy carries Russian too: it shows on the site's pages, never on the platform's)
const b = (en: string, ru?: string): Tri => ({ en, ...(ru ? { ru } : {}) });

export type NavItem = { href: string; icon: LucideIcon; title: Tri; desc: Tri };
export type NavMenu = { key: string; title: Tri; items: NavItem[] };

/** The public site's menus: what the platform does, who it is for (one page per kind of user), and the company. */
export const SITE_NAV: NavMenu[] = [
  {
    key: "platform", title: b("Platform", "Платформа"), items: [
      { href: "/platform/shipment-files/", icon: FileStack, title: b("Shipment files", "Досье поставок"), desc: b("One file per shipment, shared by every party", "Одно досье на каждую поставку, общее для всех участников") },
      { href: "/platform/checks/", icon: FileCheck2, title: b("Document checks", "Проверка документов"), desc: b("Each document checked against the rest of the file", "Каждый документ сверяется с остальными документами досье") },
      { href: "/platform/ebl/", icon: Anchor, title: b("Electronic bills of lading", "Электронные коносаменты"), desc: b("Title passed by signature, across platforms", "Права на груз передаются подписью, в том числе между платформами") },
      { href: "/platform/security/", icon: ShieldCheck, title: b("Security and trust", "Безопасность и доверие"), desc: b("Signed records anyone can verify", "Подписанные записи, которые может проверить любой") },
    ],
  },
  {
    key: "solutions", title: b("Solutions", "Решения"), items: [
      { href: "/solutions/importers/", icon: Building2, title: b("Importers", "Импортеры"), desc: b("Every shipment's documents in one file", "Документы каждой поставки в одном досье") },
      { href: "/solutions/exporters/", icon: Ship, title: b("Exporters and suppliers", "Экспортеры и поставщики"), desc: b("What the destination requires, checked before you ship", "Требования страны назначения проверяются до отгрузки") },
      { href: "/solutions/logistics/", icon: Truck, title: b("Forwarders and shipping agents", "Экспедиторы и морские агенты"), desc: b("Transport documents and delivery orders in the file", "Транспортные документы и деливери-ордера в досье поставки") },
      { href: "/solutions/brokers/", icon: BriefcaseBusiness, title: b("Customs brokers", "Таможенные представители"), desc: b("Declarations from checked documents", "Декларации на основе проверенных документов") },
      { href: "/solutions/banks/", icon: Banknote, title: b("Banks", "Банки"), desc: b("Documents signed at the source, sent by link", "Документы, подписанные выдавшей их стороной, передаются по ссылке") },
      { href: "/solutions/government/", icon: Landmark, title: b("Customs", "Таможня"), desc: b("Shipment files reviewed before the goods arrive", "Досье поставок проверяются до прибытия товаров") },
    ],
  },
  {
    key: "company", title: b("Company", "Компания"), items: [
      { href: "/about/", icon: Info, title: b("About Sila", "О Sila"), desc: b("What we build, and the principles behind it", "Что мы создаем и на каких принципах") },
      { href: "/faq/", icon: CircleHelp, title: b("Questions and answers", "Вопросы и ответы"), desc: b("Answers for every party on a shipment", "Ответы для каждого участника поставки") },
      { href: "/contact/", icon: Mail, title: b("Contact", "Контакты"), desc: b("Talk to the Sila team", "Свяжитесь с командой Sila") },
    ],
  },
];

/**
 * Where Sila keeps data, one text for the FAQ, the security page and the privacy policy (audit 14.12, PS-06): the personal
 * data of participants in Russia on servers in Russia (152-ФЗ, ст. 18 ч. 5); a sandbox build adds the test sandbox, which takes test
 * addresses only and holds no real company's data, on audited hosting abroad (SR-01).
 */
export const HOSTING = b(
  "Sila keeps the personal data of participants in Russia on servers in Russia, as Federal Law No. 152-FZ requires, and does not pass it to services abroad. Sila's own ISO 27001 certification is in progress; its certificate will be published once held." + (SANDBOX_BUILD ? " The test sandbox takes test addresses only and holds no real company's data; it runs on hosting independently audited to SOC 2 Type II and ISO/IEC 27001 (Render for the application, Neon for the database)." : ""),
  "Sila хранит персональные данные участников в России на серверах в России, как требует Федеральный закон № 152-ФЗ, и не передает их сервисам за рубежом. Собственная сертификация Sila по ISO 27001 в процессе; сертификат будет опубликован после получения." + (SANDBOX_BUILD ? " Тестовая песочница принимает только тестовые адреса и не содержит данных реальных компаний; она работает на хостинге, прошедшем независимый аудит по SOC 2 Type II и ISO/IEC 27001 (Render для приложения, Neon для базы данных)." : ""),
);

/** What the site says about price: nothing is promised; terms are agreed with each business. */
export const PRICING = b(
  "Pricing depends on your role and the shipments you handle. Talk to us and we'll set out the terms for your business.", "Стоимость зависит от вашей роли и объема поставок. Свяжитесь с нами, и мы предложим условия для вашей компании.",
);

export const CONTACT_EMAIL = CONTACT;
