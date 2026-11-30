import {
  Anchor, Banknote, BriefcaseBusiness, Building2, CircleHelp, FileCheck2, FileStack, Info, Landmark, type LucideIcon, Mail, ShieldCheck, Ship, Truck,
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
      { href: "/solutions/government/", icon: Landmark, title: b("Customs and agencies", "Таможня и государственные органы"), desc: b("Shipment files reviewed before the goods arrive", "Досье поставок проверяются до прибытия товаров") },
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

/** What the site says about price: nothing is promised; terms are agreed with each business. */
export const PRICING = b(
  "Pricing depends on your role and the shipments you handle. Talk to us and we'll set out the terms for your business.", "Стоимость зависит от вашей роли и объема поставок. Свяжитесь с нами, и мы предложим условия для вашей компании.",
);

export const CONTACT_EMAIL = CONTACT;
