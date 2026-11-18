import {
  Anchor, Banknote, BriefcaseBusiness, Building2, CircleHelp, FileCheck2, FileStack, Info, Landmark, type LucideIcon, Mail, ShieldCheck, Ship, Truck,
} from "lucide-react";
import type { Tri } from "./i18n";
import { CONTACT } from "./sila/home";

// (the public site's own copy carries Russian too: it shows on the site's pages, never on the platform's)
const b = (en: string, ar: string, ru?: string): Tri => ({ en, ar, ...(ru ? { ru } : {}) });

export type NavItem = { href: string; icon: LucideIcon; title: Tri; desc: Tri };
export type NavMenu = { key: string; title: Tri; items: NavItem[] };

/** The public site's menus: what the platform does, who it is for (one page per kind of user), and the company. */
export const SITE_NAV: NavMenu[] = [
  {
    key: "platform", title: b("Platform", "المنصة", "Платформа"), items: [
      { href: "/platform/shipment-files/", icon: FileStack, title: b("Shipment files", "ملفات الشحنات", "Файлы поставок"), desc: b("One file per shipment, shared by every party", "ملف واحد لكل شحنة تعمل عليه كل الأطراف", "Один файл на каждую поставку, общий для всех участников") },
      { href: "/platform/checks/", icon: FileCheck2, title: b("Document checks", "فحص المستندات", "Проверка документов"), desc: b("Each document checked against the rest of the file", "كل مستند يُفحص مقابل بقية الملف", "Каждый документ сверяется с остальными документами файла") },
      { href: "/platform/ebl/", icon: Anchor, title: b("Electronic bills of lading", "سندات الشحن الإلكترونية", "Электронные коносаменты"), desc: b("Title passed by signature, across platforms", "الملكية تنتقل بالتوقيع وعبر المنصات", "Право собственности передаётся подписью, в том числе между платформами") },
      { href: "/platform/security/", icon: ShieldCheck, title: b("Security and trust", "الأمان والثقة", "Безопасность и доверие"), desc: b("Signed records anyone can verify", "سجلات موقّعة يمكن لأي شخص التحقق منها", "Подписанные записи, которые может проверить любой") },
    ],
  },
  {
    key: "solutions", title: b("Solutions", "الحلول", "Решения"), items: [
      { href: "/solutions/importers/", icon: Building2, title: b("Importers", "المستوردون", "Импортёры"), desc: b("Every shipment's documents in one file", "مستندات كل شحنة في ملف واحد", "Документы каждой поставки в одном файле") },
      { href: "/solutions/exporters/", icon: Ship, title: b("Exporters and suppliers", "المصدّرون والموردون", "Экспортёры и поставщики"), desc: b("What the destination requires, checked before you ship", "متطلبات بلد الوصول، تُفحص قبل الشحن", "Требования страны назначения проверяются до отгрузки") },
      { href: "/solutions/logistics/", icon: Truck, title: b("Forwarders and shipping agents", "وكلاء الشحن والوكلاء الملاحيون", "Экспедиторы и морские агенты"), desc: b("Transport documents and delivery orders in the file", "مستندات النقل وأذونات التسليم في الملف", "Транспортные документы и деливери-ордера в файле поставки") },
      { href: "/solutions/brokers/", icon: BriefcaseBusiness, title: b("Customs brokers", "المخلّصون الجمركيون", "Таможенные брокеры"), desc: b("Declarations from checked documents", "بيانات من مستندات مفحوصة", "Декларации на основе проверенных документов") },
      { href: "/solutions/banks/", icon: Banknote, title: b("Banks", "البنوك", "Банки"), desc: b("Documents signed at the source, sent by link", "مستندات موقّعة من مصدرها تُرسل برابط", "Документы, подписанные выдавшей их стороной, передаются по ссылке") },
      { href: "/solutions/government/", icon: Landmark, title: b("Customs and agencies", "الجمارك والجهات الحكومية", "Таможня и государственные органы"), desc: b("Shipment files reviewed before the goods arrive", "ملفات الشحنات تُراجع قبل وصول البضاعة", "Файлы поставок проверяются до прибытия товаров") },
    ],
  },
  {
    key: "company", title: b("Company", "الشركة", "Компания"), items: [
      { href: "/about/", icon: Info, title: b("About Sila", "عن صلة", "О Sila"), desc: b("What we build, and the principles behind it", "ما نبنيه والمبادئ التي يقوم عليها", "Что мы создаём и на каких принципах") },
      { href: "/faq/", icon: CircleHelp, title: b("Questions and answers", "أسئلة وأجوبة", "Вопросы и ответы"), desc: b("Answers for every party on a shipment", "أجوبة لكل أطراف الشحنة", "Ответы для каждого участника поставки") },
      { href: "/contact/", icon: Mail, title: b("Contact", "تواصلوا معنا", "Контакты"), desc: b("Talk to the Sila team", "تحدّثوا إلى فريق صلة", "Свяжитесь с командой Sila") },
    ],
  },
];

/** What the site says about price: nothing is promised; terms are agreed with each business. */
export const PRICING = b(
  "Pricing depends on your role and the shipments you handle. Talk to us and we'll set out the terms for your business.",
  "يعتمد السعر على دوركم والشحنات التي تتولونها. تواصلوا معنا لنعرض عليكم الشروط المناسبة لعملكم.", "Стоимость зависит от вашей роли и объёма поставок. Свяжитесь с нами, и мы предложим условия для вашей компании.",
);

export const CONTACT_EMAIL = CONTACT;
